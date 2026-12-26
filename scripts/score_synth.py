#!/usr/bin/env python3
"""Deterministic 48kHz stereo multi-era leitmotif synthesizer for beat-anchored scores."""
import argparse
import hashlib
import json
import math
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, lfilter

SR = 48000
BPM = 108.0
BEAT_SEC = 60.0 / BPM
EIGHTH_SEC = BEAT_SEC * 0.5
BAR_SEC = BEAT_SEC * 4.0

# 8-bar D Dorian / D Pentatonic motif (MIDI note numbers, None = rest)
# 16 eighth-notes per 2-bar phrase -> 64 eighth-notes across 8 bars
MELODY_MIDI = [
    # Bar 1-2: Rising theme
    62, None, 65, 67, 69, None, 72, None,
    69, None, 67, 65, 62, None, 64, None,
    # Bar 3-4: Answering lift
    65, None, 69, 72, 74, None, 72, 69,
    67, None, 65, 64, 62, None, None, None,
    # Bar 5-6: Upper register call
    74, None, 72, 69, 72, None, 69, 67,
    65, None, 67, 69, 64, None, 62, None,
    # Bar 7-8: Cadential turn
    65, 67, 69, None, 72, None, 69, 67,
    64, None, 62, None, 62, None, None, None,
]

# Sleek commercial sizzle syncopated fifth/ninth rhythmic hook (no folk scale runs)
SIZZLE_HOOK_MIDI = [
    62, None, None, 69, None, None, 74, None,
    62, None, None, 72, None, 69, None, None,
    65, None, None, 72, None, None, 74, None,
    64, None, None, 69, None, 67, None, None,
]

BASS_BARS_MIDI = [38, 46, 48, 45, 43, 45, 38, 45]  # D2, Bb2, C3, A2, G2, A2, D2, A2
CHORD_BARS_MIDI = [
    (50, 53, 57),  # Dm
    (46, 50, 53),  # Bb
    (48, 52, 55),  # C
    (45, 48, 52),  # Am
    (43, 46, 50),  # Gm
    (45, 48, 53),  # Dm/A
    (50, 53, 57),  # Dm
    (45, 52, 57),  # A7sus4
]

VALID_ERAS = {
    "prologue",
    "ancient",
    "ink",
    "shadow",
    "woodblock",
    "noir",
    "chiptune",
    "code",
    "sizzle",
    "finale",
}


def _midi_hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def _lp(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    wn = max(1e-4, min(0.99, cutoff / (SR * 0.5)))
    b, a = butter(order, wn, btype="low")
    return lfilter(b, a, x)


def _hp(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    wn = max(1e-4, min(0.99, cutoff / (SR * 0.5)))
    b, a = butter(order, wn, btype="high")
    return lfilter(b, a, x)


def _bp(x: np.ndarray, lo: float, hi: float, order: int = 2) -> np.ndarray:
    nyq = SR * 0.5
    lo_n = max(1e-4, min(0.94, lo / nyq))
    hi_n = max(lo_n + 1e-4, min(0.99, hi / nyq))
    b, a = butter(order, [lo_n, hi_n], btype="band")
    return lfilter(b, a, x)


def _comb_iir(x: np.ndarray, delay_samples: int, feedback: float) -> np.ndarray:
    if len(x) <= delay_samples or delay_samples < 1:
        return np.zeros_like(x)
    b = np.zeros(delay_samples + 1, dtype=np.float64)
    a = np.zeros(delay_samples + 1, dtype=np.float64)
    b[delay_samples] = 1.0
    a[0] = 1.0
    a[delay_samples] = -feedback
    return lfilter(b, a, x)


def _allpass_iir(x: np.ndarray, delay_samples: int, gain: float = 0.5) -> np.ndarray:
    if len(x) <= delay_samples or delay_samples < 1:
        return x
    b = np.zeros(delay_samples + 1, dtype=np.float64)
    a = np.zeros(delay_samples + 1, dtype=np.float64)
    b[0] = -gain
    b[delay_samples] = 1.0
    a[0] = 1.0
    a[delay_samples] = -gain
    return lfilter(b, a, x)


def _stereo_hall_reverb(
    buf_l: np.ndarray,
    buf_r: np.ndarray,
    feedback: float = 0.72,
    damp_hz: float = 2400.0,
    wet: float = 0.32,
) -> np.ndarray:
    if wet <= 0.001 or len(buf_l) < 64:
        return np.stack([buf_l, buf_r], axis=1)
    src_l = _hp(buf_l * 0.7 + buf_r * 0.3, 95.0)
    src_r = _hp(buf_r * 0.7 + buf_l * 0.3, 95.0)
    combs_l = sum(_comb_iir(src_l, d, feedback) for d in (1423, 1697, 1979, 2267)) * 0.25
    combs_r = sum(_comb_iir(src_r, d, feedback) for d in (1487, 1747, 2029, 2311)) * 0.25
    diff_l = _allpass_iir(_allpass_iir(_lp(combs_l, damp_hz), 347, 0.5), 113, 0.5)
    diff_r = _allpass_iir(_allpass_iir(_lp(combs_r, damp_hz), 379, 0.5), 127, 0.5)
    dry = 1.0 - wet * 0.28
    return np.stack([buf_l * dry + diff_l * wet, buf_r * dry + diff_r * wet], axis=1)


def _bowed_strings(
    hz: float,
    t: np.ndarray,
    harmonics: int = 7,
    detune_cents: tuple[float, ...] = (-4.5, 0.0, 4.7),
    seed: int = 17,
) -> np.ndarray:
    out = np.zeros_like(t)
    nyq_guard = SR * 0.42
    upper_bloom = 1.0 - np.exp(-t / 0.14)
    for p_idx, cents in enumerate(detune_cents):
        f0 = hz * (2.0 ** (cents / 1200.0))
        vib_rate = 4.15 + (p_idx % 5) * 0.24
        vib_phase = (seed * 0.37 + p_idx * 1.91) % (2.0 * math.pi)
        vib = 1.0 + 0.0021 * np.sin(2 * np.pi * vib_rate * t + vib_phase) * np.minimum(1.0, t / 0.26)
        inst_phase = 2 * np.pi * np.cumsum(f0 * vib) / SR
        for k in range(1, harmonics + 1):
            if f0 * k >= nyq_guard:
                break
            phi_k = (seed * 0.53 + p_idx * 1.73 + k * 2.39) % (2.0 * math.pi)
            env_k = upper_bloom if k >= 3 else 1.0
            out += env_k * np.sin(k * inst_phase + phi_k) / (k ** 1.92)
    return out / max(1, len(detune_cents))


def _karplus_pluck(freq: float, length: int, seed: int, brightness: float = 0.5, damping: float = 0.994) -> np.ndarray:
    period = max(2, int(round(SR / max(30.0, freq))))
    rng = np.random.default_rng(seed)
    buf = rng.uniform(-1.0, 1.0, period).astype(np.float64)
    if brightness < 0.95:
        alpha = max(0.05, brightness)
        for i in range(1, period):
            buf[i] = alpha * buf[i] + (1.0 - alpha) * buf[i - 1]
    out = np.empty(length, dtype=np.float64)
    idx = 0
    prev = buf[-1]
    for i in range(length):
        cur = buf[idx]
        out[i] = cur
        nxt = damping * 0.5 * (cur + prev)
        prev = cur
        buf[idx] = nxt
        idx = (idx + 1) % period
    return out


def _add_voice(buf_l: np.ndarray, buf_r: np.ndarray, start_idx: int, sig: np.ndarray, pan: float = 0.0, gain: float = 1.0) -> None:
    if start_idx >= len(buf_l) or len(sig) == 0:
        return
    offset = max(0, -start_idx)
    dst_start = max(0, start_idx)
    avail = min(len(sig) - offset, len(buf_l) - dst_start)
    if avail <= 0:
        return
    chunk = sig[offset : offset + avail] * gain
    angle = (np.clip(pan, -1.0, 1.0) + 1.0) * (math.pi * 0.25)
    buf_l[dst_start : dst_start + avail] += chunk * math.cos(angle)
    buf_r[dst_start : dst_start + avail] += chunk * math.sin(angle)


def _synth_note(era: str, role: str, hz: float, dur_s: float, seed: int) -> np.ndarray:
    n = max(64, int(round(dur_s * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    att = min(0.015, dur_s * 0.1)
    env_att = np.minimum(1.0, t / max(1e-4, att))

    if era == "prologue":
        swell = 1.0 - np.exp(-t / 0.065)
        if role == "melody":
            bell_tone = (
                0.68 * np.sin(2 * np.pi * hz * t)
                + 0.24 * np.sin(2 * np.pi * (hz * 2.002) * t) * np.exp(-2.4 * t)
                + 0.09 * np.sin(2 * np.pi * (hz * 3.0) * t) * np.exp(-4.0 * t)
            )
            return _lp(bell_tone, 1750.0) * swell * np.exp(-1.85 * t) * 0.46
        pad = _bowed_strings(hz, t, harmonics=5, detune_cents=(-5.0, 0.0, 5.2), seed=seed + 5)
        return _lp(pad, 920.0) * (1.0 - np.exp(-t / 0.16)) * np.exp(-0.85 * t) * 0.26

    if era == "ancient":
        if role == "melody":
            p1 = _karplus_pluck(hz, n, seed, brightness=0.34, damping=0.9965)
            p2 = _karplus_pluck(hz * 1.0016, n, seed + 19, brightness=0.28, damping=0.9962)
            pluck = 0.62 * p1 + 0.38 * p2
            body = _bp(pluck, 150.0, 580.0) * 0.48
            return _lp(pluck + body, 1380.0) * env_att * np.exp(-1.05 * t) * 1.02
        if role == "perc":
            rng = np.random.default_rng(seed)
            sweep = 64.0 * np.exp(-9.0 * t) + 42.0
            phase = 2 * np.pi * np.cumsum(sweep) / SR
            thud = _lp(rng.standard_normal(n), 210.0) * np.exp(-26.0 * t) * 0.32
            return (_lp(np.sin(phase), 160.0) * np.exp(-7.5 * t) * 0.65 + thud) * 0.58
        p_low = _karplus_pluck(hz, n, seed + 7, brightness=0.24, damping=0.997)
        warm_drone = np.sin(2 * np.pi * hz * t) * (1.0 - np.exp(-t / 0.18)) * 0.24
        return _lp(p_low * 0.72 + warm_drone, 880.0) * env_att * np.exp(-0.82 * t) * 0.68

    if era == "ink":
        if role == "melody":
            rng = np.random.default_rng(seed + 31)
            vib = 1.0 + 0.0045 * np.sin(2 * np.pi * 5.0 * t) * np.minimum(1.0, t / 0.24)
            ph = 2 * np.pi * np.cumsum(hz * vib) / SR
            breath_env = (1.0 - np.exp(-t / 0.085)) * np.exp(-1.18 * t)
            xiao = (0.72 * np.sin(ph) + 0.26 * np.sin(2 * ph) + 0.11 * np.sin(3 * ph)) * breath_env
            chiff = _bp(rng.standard_normal(n), max(260.0, hz * 1.3), min(3600.0, hz * 2.9)) * np.exp(-16.0 * t) * 0.075
            zheng = _karplus_pluck(hz, n, seed, brightness=0.46, damping=0.9965) * np.exp(-1.35 * t) * 0.36
            return _lp(xiao * 0.56 + zheng + chiff, 2650.0) * 0.66
        silk = _bowed_strings(hz, t, harmonics=5, detune_cents=(-4.2, 0.0, 4.4), seed=seed + 9)
        return _lp(silk, 1150.0) * (1.0 - np.exp(-t / 0.22)) * np.exp(-0.72 * t) * 0.25

    if era == "shadow":
        if role == "melody":
            partials = [(1.0, 1.0, 2.8), (2.76, 0.48, 4.5), (4.12, 0.22, 6.2)]
            sig = sum(amp * np.sin(2 * np.pi * hz * ratio * t) * np.exp(-decay * t) for ratio, amp, decay in partials)
            return sig * env_att * 0.42
        if role == "perc":
            rng = np.random.default_rng(seed)
            click = _bp(rng.standard_normal(n), 850.0, 2200.0) * np.exp(-42.0 * t)
            body = np.sin(2 * np.pi * 780.0 * t) * np.exp(-34.0 * t)
            return (click * 0.5 + body * 0.45) * 0.55
        return (np.sin(2 * np.pi * hz * t) + 0.35 * np.sin(2 * np.pi * hz * 2.0 * t)) * np.exp(-1.4 * t) * 0.24

    if era == "woodblock":
        if role == "melody":
            pluck = _karplus_pluck(hz, n, seed, brightness=0.56, damping=0.9925)
            marimba = (
                0.44 * np.sin(2 * np.pi * hz * t) * np.exp(-3.2 * t)
                + 0.12 * np.sin(2 * np.pi * (hz * 3.98) * t) * np.exp(-11.0 * t)
            )
            return _lp(pluck * 0.56 + marimba, 2450.0) * env_att * np.exp(-2.1 * t) * 0.88
        if role == "perc":
            wood = (
                0.72 * np.sin(2 * np.pi * 760.0 * t) * np.exp(-42.0 * t)
                + 0.28 * np.sin(2 * np.pi * 1190.0 * t) * np.exp(-58.0 * t)
            )
            return wood * env_att * 0.36
        low_pluck = _karplus_pluck(hz, n, seed + 3, brightness=0.40, damping=0.994)
        warm_fund = 0.32 * np.sin(2 * np.pi * hz * t) * np.exp(-1.9 * t)
        return _lp(low_pluck * 0.62 + warm_fund, 1350.0) * env_att * np.exp(-1.7 * t) * 0.56

    if era == "noir":
        if role == "melody":
            detune = 1.0035
            sig = (
                0.6 * np.sin(2 * np.pi * hz * t)
                + 0.4 * np.sin(2 * np.pi * hz * detune * t)
                + 0.28 * np.sin(4 * np.pi * hz * t)
                + 0.14 * np.sin(6 * np.pi * hz * t)
            )
            return _lp(sig, 2600.0) * env_att * np.exp(-3.2 * t) * 0.44
        if role == "perc":
            rng = np.random.default_rng(seed)
            return _hp(rng.standard_normal(n), 2800.0) * np.exp(-24.0 * t) * 0.18
        sig = np.sin(2 * np.pi * hz * t) + 0.45 * np.sin(4 * np.pi * hz * t)
        return _lp(sig, 750.0) * env_att * np.exp(-2.1 * t) * 0.32

    if era == "chiptune":
        if role == "melody":
            phase = (hz * t) % 1.0
            pulse = np.where(phase < 0.25, 1.0, -1.0)
            return _lp(pulse, 6200.0) * env_att * np.exp(-3.0 * t) * 0.28
        if role == "perc":
            rng = np.random.default_rng(seed)
            return _hp(rng.standard_normal(n), 3200.0) * np.exp(-55.0 * t) * 0.25
        phase = (hz * t) % 1.0
        tri = 1.0 - 4.0 * np.abs(phase - 0.5)
        return tri * env_att * np.exp(-1.5 * t) * 0.28

    if era == "code":
        if role == "melody":
            mod_idx = 2.6 * np.exp(-6.0 * t) + 0.35
            sig = np.sin(2 * np.pi * hz * t + mod_idx * np.sin(2 * np.pi * (hz * 2.0) * t))
            return sig * env_att * np.exp(-4.0 * t) * 0.42
        if role == "perc":
            sweep = 110.0 * np.exp(-28.0 * t) + 46.0
            return np.sin(2 * np.pi * np.cumsum(sweep) / SR) * np.exp(-18.0 * t) * 0.36
        pad = 0.5 * np.sin(2 * np.pi * hz * t) + 0.3 * np.sin(2 * np.pi * (hz * 1.004) * t) + 0.2 * np.sin(4 * np.pi * hz * t)
        return _lp(pad, 1500.0) * np.minimum(1.0, t / 0.12) * np.exp(-1.0 * t) * 0.25

    if era == "sizzle":
        if role == "melody":
            mod_idx = 1.25 * np.exp(-14.0 * t) + 0.12
            pluck = np.sin(2 * np.pi * hz * t + mod_idx * np.sin(2 * np.pi * hz * t))
            sub_oct = 0.35 * np.sin(2 * np.pi * (hz * 0.5) * t) * np.exp(-5.5 * t)
            return _lp(pluck + sub_oct, 2450.0) * env_att * np.exp(-6.2 * t) * 0.38
        if role == "perc":
            rng = np.random.default_rng(seed)
            kind = seed % 4
            if kind == 0:  # Deep punchy 4-on-the-floor electronic kick (beats 1 & 3)
                sweep = 168.0 * np.exp(-38.0 * t) + 46.0
                body = np.sin(2 * np.pi * np.cumsum(sweep) / SR) * np.exp(-11.5 * t)
                sub = np.sin(2 * np.pi * 49.0 * t) * np.exp(-13.0 * t) * 0.38
                click = _bp(rng.standard_normal(n), 900.0, 2900.0) * np.exp(-110.0 * t) * 0.22
                return (body * 0.96 + sub + click) * 0.84
            if kind == 2:  # Punchy kick + crisp layered commercial clap/snare (beats 2 & 4)
                sweep = 156.0 * np.exp(-36.0 * t) + 47.0
                kick = np.sin(2 * np.pi * np.cumsum(sweep) / SR) * np.exp(-12.5 * t) * 0.78
                clap_env = np.exp(-30.0 * np.maximum(0.0, t - 0.008)) + 0.45 * np.exp(-48.0 * t)
                snap = _bp(rng.standard_normal(n), 1050.0, 4200.0) * clap_env * 0.44
                tone = np.sin(2 * np.pi * 195.0 * t) * np.exp(-28.0 * t) * 0.20
                return (kick + snap + tone) * 0.82
            # Off-beat 8th closed hat + subtle 16th ghost shaker for driving commercial momentum
            hat = _hp(rng.standard_normal(n), 5800.0) * np.exp(-52.0 * t) * 0.28
            ghost_t = np.maximum(0.0, t - (EIGHTH_SEC * 0.5))
            ghost_mask = (t >= (EIGHTH_SEC * 0.5)).astype(np.float64)
            ghost = _hp(rng.standard_normal(n), 6800.0) * ghost_mask * np.exp(-75.0 * ghost_t) * 0.14
            return hat + ghost
        if role == "bass":
            saw_like = (
                0.78 * np.sin(2 * np.pi * hz * t)
                + 0.36 * np.sin(2 * np.pi * (hz * 2.0) * t)
                + 0.16 * np.sin(2 * np.pi * (hz * 3.0) * t)
            )
            duck = 1.0 - 0.52 * np.exp(-18.0 * t)
            return _lp(saw_like, 460.0) * env_att * duck * np.exp(-2.4 * t) * 0.72
        glass = (
            0.56 * np.sin(2 * np.pi * hz * t)
            + 0.32 * np.sin(2 * np.pi * (hz * 1.003) * t)
            + 0.16 * np.sin(2 * np.pi * (hz * 2.0) * t) * np.exp(-4.0 * t)
        )
        return _lp(glass, 2100.0) * env_att * np.exp(-2.6 * t) * 0.32

    # finale
    if role == "melody":
        strings = _bowed_strings(hz, t, harmonics=6, detune_cents=(-5.4, -2.0, 0.0, 2.1, 5.6), seed=seed)
        chime = 0.14 * np.sin(2 * np.pi * (hz * 2.0) * t) * np.exp(-2.8 * t)
        swell = (1.0 - np.exp(-t / 0.11)) * np.exp(-0.78 * t)
        return (_lp(strings, 1880.0) + chime) * swell * 0.44
    if role == "perc":
        rng = np.random.default_rng(seed)
        sweep = 66.0 * np.exp(-8.5 * t) + 43.0
        timp = np.sin(2 * np.pi * np.cumsum(sweep) / SR) * np.exp(-6.8 * t)
        mallet = _lp(rng.standard_normal(n), 280.0) * np.exp(-30.0 * t) * 0.20
        return _lp(timp + mallet, 240.0) * 0.38
    pad = _bowed_strings(hz, t, harmonics=5, detune_cents=(-5.0, -1.5, 1.7, 5.1), seed=seed + 11)
    return _lp(pad, 1360.0) * (1.0 - np.exp(-t / 0.22)) * np.exp(-0.54 * t) * 0.26


def _synth_cadence_voice(era: str, role: str, hz: float, dur_s: float, seed: int) -> np.ndarray:
    """Dedicated sustained cadential voice so final tonic chords bloom and decay naturally across 1.4-2.2s."""
    n = max(64, int(round(dur_s * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    att = np.minimum(1.0, t / 0.018)
    if era == "sizzle":
        if role == "bass":
            sub = 0.80 * np.sin(2 * np.pi * hz * t) + 0.28 * np.sin(2 * np.pi * (hz * 2.0) * t) * np.exp(-1.8 * t)
            return _lp(sub, 360.0) * att * np.exp(-1.25 * t) * 0.62
        warm_pad = (
            0.54 * np.sin(2 * np.pi * hz * t)
            + 0.32 * np.sin(2 * np.pi * (hz * 1.003) * t)
            + 0.20 * np.sin(2 * np.pi * (hz * 0.997) * t)
            + 0.16 * np.sin(2 * np.pi * (hz * 2.0) * t) * np.exp(-2.3 * t)
        )
        return _lp(warm_pad, 2200.0) * (1.0 - np.exp(-t / 0.045)) * np.exp(-1.18 * t) * 0.36
    if era in ("ancient", "ink", "woodblock"):
        pluck = _karplus_pluck(hz, n, seed, brightness=0.36, damping=0.9975)
        silk = _bowed_strings(hz, t, harmonics=4, detune_cents=(-3.8, 0.0, 4.0), seed=seed)
        warm = _lp(pluck * 0.56 + silk * 0.44, 1550.0)
        return warm * att * np.exp(-0.92 * t) * (0.56 if role == "melody" else 0.40)
    # finale / prologue / orchestral warm ensemble sustain
    strings = _bowed_strings(hz, t, harmonics=5, detune_cents=(-5.2, -1.8, 0.0, 1.9, 5.4), seed=seed)
    bell = (0.14 if role == "melody" else 0.05) * np.sin(2 * np.pi * hz * t) * np.exp(-1.55 * t)
    return (_lp(strings, 1680.0) + bell) * (1.0 - np.exp(-t / 0.10)) * np.exp(-0.88 * t) * (0.42 if role == "melody" else 0.25)


def render_era_window(
    era: str,
    start_sec: float,
    end_sec: float,
    total_sec: float,
    is_final: bool = False,
) -> np.ndarray:
    if era not in VALID_ERAS:
        raise ValueError(f"Unknown synth era '{era}'; expected one of {sorted(VALID_ERAS)}")
    win_start_idx = max(0, int(round(start_sec * SR)))
    win_end_idx = min(int(round(total_sec * SR)), int(round(end_sec * SR)))
    n = max(1, win_end_idx - win_start_idx)
    buf_l = np.zeros(n, dtype=np.float64)
    buf_r = np.zeros(n, dtype=np.float64)

    seg_dur = max(0.0, end_sec - start_sec)
    cadence_step: int | None = None
    if is_final and seg_dur >= 1.6 and end_sec >= total_sec - 0.05:
        tail_hold_sec = min(1.85, max(1.25, seg_dur * 0.42))
        min_cad_sec = start_sec + min(0.75, seg_dur * 0.28)
        max_cad_sec = total_sec - min(1.15, seg_dur * 0.36)
        target_cad_sec = max(min_cad_sec, min(max_cad_sec, total_sec - tail_hold_sec))
        q_step = max(4, int(round(target_cad_sec / (EIGHTH_SEC * 4.0))) * 4)
        q_sec = q_step * EIGHTH_SEC
        if min_cad_sec - 0.18 <= q_sec <= max_cad_sec + 0.18:
            cadence_step = q_step
        else:
            cadence_step = max(2, int(round(target_cad_sec / (EIGHTH_SEC * 2.0))) * 2)

    first_eighth = max(0, int(math.floor((start_sec - 1.6) / EIGHTH_SEC)))
    last_eighth = int(math.ceil(end_sec / EIGHTH_SEC))

    for step in range(first_eighth, last_eighth + 1):
        if cadence_step is not None and step > cadence_step:
            break
        t_step = step * EIGHTH_SEC
        abs_idx = int(round(t_step * SR)) - win_start_idx
        bar_idx = (step // 8) % 8
        in_bar = step % 8
        phrase_swell = 0.80 + 0.20 * math.sin(((step % 32) / 32.0) * math.pi)
        metric_vel = 1.0 if in_bar == 0 else (0.90 if in_bar == 4 else (0.82 if in_bar % 2 == 0 else 0.74))

        # Final tonic cadence landing: resolve harmony & melody cleanly onto D tonic and let ring out naturally
        if cadence_step is not None and step == cadence_step:
            ring_dur = max(1.45, min(2.8, total_sec - t_step))
            tonic_mel = _synth_cadence_voice(era, "melody", _midi_hz(62), ring_dur, 7000 + step)
            _add_voice(buf_l, buf_r, abs_idx, tonic_mel, pan=0.0, gain=0.88)
            if era in ("finale", "ink", "prologue", "sizzle", "ancient"):
                upper_oct = _synth_cadence_voice(era, "melody", _midi_hz(74), ring_dur * 0.96, 7100 + step)
                _add_voice(buf_l, buf_r, abs_idx, upper_oct, pan=0.14, gain=0.36)
            bass_sig = _synth_cadence_voice(era, "bass", _midi_hz(38), ring_dur, 7200 + step)
            _add_voice(buf_l, buf_r, abs_idx, bass_sig, pan=0.0, gain=0.76)
            roll_samples = int(0.045 * SR) if era in ("ancient", "ink", "woodblock") else 0
            voicing = (50, 57, 64) if era == "sizzle" else (50, 57, 62)
            for c_idx, cm in enumerate(voicing):
                csig = _synth_cadence_voice(era, "chord", _midi_hz(cm), ring_dur * 0.98, 7300 + step + c_idx)
                _add_voice(
                    buf_l,
                    buf_r,
                    abs_idx + c_idx * roll_samples,
                    csig,
                    pan=(-0.36 + c_idx * 0.36),
                    gain=0.48,
                )
            if era in ("ancient", "finale", "sizzle"):
                psig = _synth_note(era, "perc", 100.0, 0.42, 7400)
                _add_voice(buf_l, buf_r, abs_idx, psig, pan=0.0, gain=0.58 if era == "sizzle" else 0.40)
            continue

        # Smooth cadential turn right before final tonic arrival (avoid busy eighth-note chatter on cadence_step - 1)
        if cadence_step is not None and step == cadence_step - 1 and era != "sizzle":
            continue

        # Melody (eighth-note grid with natural ring & phrased dynamics)
        if cadence_step is not None and era != "sizzle" and (cadence_step - step) == 3:
            midi: int | None = None
        elif cadence_step is not None and step == cadence_step - 2:
            midi = 69 if era in ("ink", "ancient", "shadow", "sizzle") else 64
        elif era == "sizzle":
            midi = SIZZLE_HOOK_MIDI[step % len(SIZZLE_HOOK_MIDI)]
        else:
            midi = MELODY_MIDI[step % len(MELODY_MIDI)]
        if midi is not None:
            if era in ("ancient", "ink", "finale", "prologue"):
                dur = 1.35 if era in ("finale", "ink") else 1.20
            elif era == "sizzle":
                dur = 0.36
            else:
                dur = 0.56
            if cadence_step is not None:
                dur = min(dur, max(0.38, (cadence_step - step) * EIGHTH_SEC + 0.28))
            hz = _midi_hz(midi)
            sig = _synth_note(era, "melody", hz, dur, 1000 + step)
            pan = 0.18 * math.sin(step * 0.7)
            mel_gain = 0.52 if era == "sizzle" else 0.84
            _add_voice(buf_l, buf_r, abs_idx, sig, pan=pan, gain=mel_gain * phrase_swell * metric_vel)

        near_cadence = cadence_step is not None and (cadence_step - step) <= (1 if era == "sizzle" else 3)

        # Driving commercial sizzle groove vs traditional bar-based eras
        if era == "sizzle":
            bass_midi = BASS_BARS_MIDI[bar_idx]
            bass_hz = _midi_hz(bass_midi)
            if in_bar in (0, 2, 3, 4, 6) and not near_cadence:
                bsig = _synth_note("sizzle", "bass", bass_hz, EIGHTH_SEC * (1.75 if in_bar % 2 == 0 else 0.95), 2000 + step)
                _add_voice(buf_l, buf_r, abs_idx, bsig, pan=0.0, gain=0.92 if in_bar in (0, 4) else 0.74)
            if in_bar in (0, 3, 6) and not near_cadence:
                # Sleek modern sus2/fifth open voicings (root, fifth, ninth) instead of folk triads
                stab_voicing = (bass_midi + 12, bass_midi + 19, bass_midi + 26)
                for c_idx, cm in enumerate(stab_voicing):
                    csig = _synth_note("sizzle", "chord", _midi_hz(cm), EIGHTH_SEC * 1.75, 3000 + step + c_idx)
                    _add_voice(buf_l, buf_r, abs_idx, csig, pan=(-0.34 + c_idx * 0.34), gain=0.38)
            psig = _synth_note("sizzle", "perc", 100.0, EIGHTH_SEC * 1.05, 5000 + in_bar + (step // 8) * 16)
            _add_voice(buf_l, buf_r, abs_idx, psig, pan=(0.10 if in_bar % 2 else 0.0), gain=0.96)
            continue

        # Bass & chords on beat subdivisions (soft rolled arpeggio for Eastern plucked eras)
        if in_bar == 0 and not near_cadence:
            bass_hz = _midi_hz(BASS_BARS_MIDI[bar_idx])
            max_bar_dur = (
                min(BAR_SEC * 0.96, max(0.5, (cadence_step - step) * EIGHTH_SEC))
                if cadence_step is not None
                else BAR_SEC * 0.96
            )
            sig = _synth_note(era, "bass", bass_hz, max_bar_dur, 2000 + step)
            _add_voice(buf_l, buf_r, abs_idx, sig, pan=0.0, gain=0.74 * phrase_swell)
            roll_samples = int(0.055 * SR) if era in ("ancient", "ink") else 0
            for c_idx, cm in enumerate(CHORD_BARS_MIDI[bar_idx]):
                csig = _synth_note(era, "chord", _midi_hz(cm), max_bar_dur * 0.98, 3000 + step + c_idx)
                _add_voice(
                    buf_l,
                    buf_r,
                    abs_idx + c_idx * roll_samples,
                    csig,
                    pan=(-0.38 + c_idx * 0.38),
                    gain=0.44 * phrase_swell,
                )
        elif in_bar in (3, 6) and era in ("ancient", "ink") and not near_cadence:
            chord = CHORD_BARS_MIDI[bar_idx]
            arp_midi = chord[(in_bar // 3) % len(chord)] + 12
            sig = _synth_note("ancient", "chord", _midi_hz(arp_midi), EIGHTH_SEC * 2.4, 4200 + step)
            _add_voice(buf_l, buf_r, abs_idx, sig, pan=-0.28 if in_bar == 3 else 0.28, gain=0.28 * phrase_swell)
        elif in_bar in (2, 4, 6) and not near_cadence:
            if era in ("noir", "chiptune", "code", "woodblock"):
                chord = CHORD_BARS_MIDI[bar_idx]
                arp_midi = chord[(in_bar // 2) % len(chord)] + (12 if era == "code" else 0)
                sig = _synth_note(era, "chord", _midi_hz(arp_midi), EIGHTH_SEC * 1.4, 4000 + step)
                _add_voice(buf_l, buf_r, abs_idx, pan=-0.25 if in_bar == 2 else 0.25, sig=sig, gain=0.38)

        # Percussion / pulse (Eastern & orchestral eras breathe on bar downbeats instead of 2-beat techno kicks)
        if not near_cadence:
            if era in ("ancient", "finale"):
                if in_bar == 0:
                    psig = _synth_note(era, "perc", 100.0, 0.34, 5000 + step)
                    _add_voice(buf_l, buf_r, abs_idx, psig, pan=0.0, gain=0.44 * phrase_swell)
            elif era not in ("ink", "prologue"):
                if in_bar in (0, 4) or (in_bar in (2, 6) and era in ("shadow", "chiptune", "woodblock", "code")):
                    psig = _synth_note(era, "perc", 100.0, 0.18, 5000 + step)
                    _add_voice(buf_l, buf_r, abs_idx, psig, pan=0.08 if in_bar % 4 else 0.0, gain=0.52)

    if era == "chiptune":
        reverb_cfg = (0.38, 4200.0, 0.08)
    elif era == "sizzle":
        reverb_cfg = (0.52, 3400.0, 0.18)
    elif era in ("ancient", "ink", "prologue", "finale"):
        reverb_cfg = (0.74, 2300.0, 0.36)
    else:
        reverb_cfg = (0.58, 2600.0, 0.22)
    return _stereo_hall_reverb(buf_l, buf_r, *reverb_cfg)


def _segment_metrics(stereo: np.ndarray) -> tuple[float, float]:
    if len(stereo) == 0:
        return -96.0, 0.0
    mono = stereo.mean(axis=1)
    rms = float(np.sqrt(np.mean(mono ** 2)))
    rms_db = 20.0 * math.log10(max(1e-7, rms))
    n_fft = min(len(mono), 16384)
    if n_fft < 64:
        return rms_db, 0.0
    win = np.hanning(n_fft)
    spec = np.abs(np.fft.rfft(mono[:n_fft] * win))
    freqs = np.fft.rfftfreq(n_fft, 1.0 / SR)
    total = float(np.sum(spec))
    centroid = float(np.sum(freqs * spec) / total) if total > 1e-9 else 0.0
    return round(rms_db, 2), round(centroid, 1)


def synthesize_score(spec: dict, total_frames: int, fps: int, out_wav: Path, meta_out: Path | None = None) -> dict:
    if fps <= 0 or total_frames <= 0:
        raise ValueError("fps and total_frames must be positive")
    total_samples = int(round((total_frames * SR) / fps))
    total_sec = total_samples / SR
    segments = spec.get("segments", [])
    if not segments:
        raise ValueError("score_synth requires non-empty segments")

    mix = np.zeros((total_samples, 2), dtype=np.float64)
    telemetry = []

    for idx, seg in enumerate(segments):
        track = str(seg["track"])
        era = track.split(":", 1)[1].strip() if ":" in track else track.strip()
        from_sec = float(seg["fromSec"])
        to_sec = float(seg.get("toSec", total_sec))
        xfade = float(seg.get("crossfadeSec", 0.6))
        gain_db = float(seg.get("gainDb", 0.0))
        gain_lin = 10.0 ** (gain_db / 20.0)

        half_xfade = min(xfade * 0.5, max(0.0, (to_sec - from_sec) * 0.35))
        ext_start = max(0.0, from_sec - (half_xfade if idx > 0 else 0.0))
        ext_end = min(total_sec, to_sec + (half_xfade if idx + 1 < len(segments) else 0.0))

        start_idx = max(0, int(round(ext_start * SR)))
        end_idx = min(total_samples, int(round(ext_end * SR)))
        if end_idx <= start_idx:
            continue

        is_final_seg = idx + 1 == len(segments)
        rendered = render_era_window(era, start_idx / SR, end_idx / SR, total_sec, is_final=is_final_seg)
        seg_len = min(len(rendered), end_idx - start_idx)
        rendered = rendered[:seg_len] * gain_lin

        # Equal-power cosine crossfade weights + smooth natural tail decay on final cadence
        weights = np.ones(seg_len, dtype=np.float64)
        if idx > 0 and half_xfade > 0.005:
            fi_len = min(seg_len, int(round(half_xfade * 2.0 * SR)))
            if fi_len > 1:
                theta = np.linspace(0.0, math.pi * 0.5, fi_len)
                weights[:fi_len] *= np.sin(theta)
        elif idx == 0:
            fi_len = min(seg_len, int(round(0.22 * SR)))
            if fi_len > 1:
                weights[:fi_len] *= np.sin(np.linspace(0.0, math.pi * 0.5, fi_len))

        if idx + 1 < len(segments) and half_xfade > 0.005:
            fo_len = min(seg_len, int(round(half_xfade * 2.0 * SR)))
            if fo_len > 1:
                theta = np.linspace(0.0, math.pi * 0.5, fo_len)
                weights[-fo_len:] *= np.cos(theta)
        elif is_final_seg:
            tail_sec = min(0.92, max(0.36, (to_sec - from_sec) * 0.28))
            fo_len = min(seg_len, int(round(tail_sec * SR)))
            if fo_len > 1:
                u = np.linspace(0.0, 1.0, fo_len)
                weights[-fo_len:] *= (0.5 + 0.5 * np.cos(math.pi * u)) ** 1.20

        rendered *= weights[:, None]
        mix[start_idx : start_idx + seg_len] += rendered

        core_start = max(0, int(round(from_sec * SR)) - start_idx)
        core_end = min(seg_len, int(round(to_sec * SR)) - start_idx)
        rms_db, centroid = _segment_metrics(rendered[core_start:core_end])
        telemetry.append({
            "beatId": seg.get("beatId", f"B{idx + 1}"),
            "track": track,
            "era": era,
            "fromSec": round(from_sec, 3),
            "toSec": round(to_sec, 3),
            "rmsDb": rms_db,
            "spectralCentroidHz": centroid,
        })

    # Gentle soft limiter to guarantee headroom before ffmpeg loudnorm
    peak = float(np.max(np.abs(mix)))
    if peak > 0.88:
        mix = np.tanh(mix / peak * 1.15) * (0.88 / math.tanh(1.15))

    pcm16 = np.clip(np.round(mix * 32767.0), -32768, 32767).astype("<i2")
    raw_bytes = pcm16.tobytes()
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(raw_bytes)

    meta = {
        "fps": fps,
        "totalFrames": total_frames,
        "sampleRate": SR,
        "bpm": BPM,
        "sha256": hashlib.sha256(raw_bytes).hexdigest(),
        "segments": telemetry,
    }
    if meta_out is not None:
        meta_out.parent.mkdir(parents=True, exist_ok=True)
        meta_out.write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    return meta


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--spec", required=True)
    parser.add_argument("--frames", required=True, type=int)
    parser.add_argument("--fps", default=30, type=int)
    parser.add_argument("--out", required=True)
    parser.add_argument("--meta")
    args = parser.parse_args()
    spec = json.loads(Path(args.spec).read_text(encoding="utf-8"))
    meta = synthesize_score(
        spec,
        args.frames,
        args.fps,
        Path(args.out),
        Path(args.meta) if args.meta else None,
    )
    print(f"[score_synth] segments={len(meta['segments'])} sha={meta['sha256'][:12]} -> {args.out}")


if __name__ == "__main__":
    main()
