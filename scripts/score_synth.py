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
        if role == "melody":
            sig = np.sin(2 * np.pi * hz * t) + 0.35 * np.sin(4 * np.pi * hz * t) + 0.1 * np.sin(6 * np.pi * hz * t)
            return _lp(sig, 1800.0) * env_att * np.exp(-3.8 * t) * 0.45
        sig = np.sin(2 * np.pi * hz * t) + 0.25 * np.sin(4 * np.pi * hz * t)
        return _lp(sig, 900.0) * env_att * np.exp(-1.5 * t) * 0.26

    if era == "ancient":
        if role == "melody":
            pluck = _karplus_pluck(hz, n, seed, brightness=0.30, damping=0.992)
            return _lp(pluck, 1350.0) * env_att * np.exp(-1.9 * t) * 1.15
        if role == "perc":
            sweep = 96.0 * np.exp(-16.0 * t) + 52.0
            phase = 2 * np.pi * np.cumsum(sweep) / SR
            return np.sin(phase) * np.exp(-12.0 * t) * 0.95
        return _lp(_karplus_pluck(hz, n, seed + 7, brightness=0.20, damping=0.994), 900.0) * env_att * np.exp(-1.2 * t) * 0.72

    if era == "ink":
        if role == "melody":
            vib = 1.0 + 0.004 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1.0, t / 0.15)
            pluck = _karplus_pluck(hz, n, seed, brightness=0.62, damping=0.995)
            flute = np.sin(2 * np.pi * np.cumsum(hz * vib) / SR) * 0.22 * np.minimum(1.0, t / 0.08)
            return (pluck * 0.65 + flute) * np.exp(-1.9 * t) * 0.52
        return (np.sin(2 * np.pi * hz * t) + 0.25 * np.sin(4 * np.pi * hz * t)) * np.minimum(1.0, t / 0.18) * np.exp(-0.9 * t) * 0.24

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
            pluck = _karplus_pluck(hz, n, seed, brightness=0.72, damping=0.990)
            rng = np.random.default_rng(seed + 13)
            pick = _bp(rng.standard_normal(n), 1100.0, 2800.0) * np.exp(-60.0 * t) * 0.30
            return _lp(pluck * 0.85 + pick, 3200.0) * np.exp(-2.6 * t) * 1.25
        if role == "perc":
            return np.sin(2 * np.pi * 1050.0 * t) * np.exp(-38.0 * t) * 0.55
        return _lp(_karplus_pluck(hz, n, seed + 3, brightness=0.50, damping=0.992), 1800.0) * np.exp(-2.0 * t) * 0.65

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

    # finale
    if role == "melody":
        sig = (
            0.5 * np.sin(2 * np.pi * hz * t)
            + 0.3 * np.sin(2 * np.pi * hz * 1.004 * t)
            + 0.25 * np.sin(4 * np.pi * hz * t)
            + 0.12 * np.sin(6 * np.pi * hz * t)
        )
        return _lp(sig, 3800.0) * np.minimum(1.0, t / 0.045) * np.exp(-1.3 * t) * 0.44
    if role == "perc":
        sweep = 82.0 * np.exp(-14.0 * t) + 44.0
        return np.sin(2 * np.pi * np.cumsum(sweep) / SR) * np.exp(-9.0 * t) * 0.42
    pad = (
        0.5 * np.sin(2 * np.pi * hz * t)
        + 0.35 * np.sin(2 * np.pi * hz * 0.996 * t)
        + 0.25 * np.sin(4 * np.pi * hz * t)
    )
    return _lp(pad, 1900.0) * np.minimum(1.0, t / 0.10) * np.exp(-0.7 * t) * 0.28


def render_era_window(era: str, start_sec: float, end_sec: float, total_sec: float) -> np.ndarray:
    if era not in VALID_ERAS:
        raise ValueError(f"Unknown synth era '{era}'; expected one of {sorted(VALID_ERAS)}")
    win_start_idx = max(0, int(round(start_sec * SR)))
    win_end_idx = min(int(round(total_sec * SR)), int(round(end_sec * SR)))
    n = max(1, win_end_idx - win_start_idx)
    buf_l = np.zeros(n, dtype=np.float64)
    buf_r = np.zeros(n, dtype=np.float64)

    first_eighth = max(0, int(math.floor((start_sec - 0.8) / EIGHTH_SEC)))
    last_eighth = int(math.ceil(end_sec / EIGHTH_SEC))

    for step in range(first_eighth, last_eighth + 1):
        t_step = step * EIGHTH_SEC
        abs_idx = int(round(t_step * SR)) - win_start_idx
        bar_idx = (step // 8) % 8
        in_bar = step % 8

        # Melody (eighth-note grid)
        midi = MELODY_MIDI[step % len(MELODY_MIDI)]
        if midi is not None:
            dur = 0.85 if era in ("finale", "ink") else 0.52
            hz = _midi_hz(midi)
            sig = _synth_note(era, "melody", hz, dur, 1000 + step)
            pan = 0.18 * math.sin(step * 0.7)
            _add_voice(buf_l, buf_r, abs_idx, sig, pan=pan, gain=0.95)

        # Bass & chords on beat subdivisions
        if in_bar == 0:
            bass_hz = _midi_hz(BASS_BARS_MIDI[bar_idx])
            sig = _synth_note(era, "bass", bass_hz, BAR_SEC * 0.92, 2000 + step)
            _add_voice(buf_l, buf_r, abs_idx, sig, pan=0.0, gain=0.78)
            for c_idx, cm in enumerate(CHORD_BARS_MIDI[bar_idx]):
                csig = _synth_note(era, "chord", _midi_hz(cm), BAR_SEC * 0.88, 3000 + step + c_idx)
                _add_voice(buf_l, buf_r, abs_idx, csig, pan=(-0.35 + c_idx * 0.35), gain=0.45)
        elif in_bar in (2, 4, 6):
            if era in ("noir", "chiptune", "code", "woodblock"):
                chord = CHORD_BARS_MIDI[bar_idx]
                arp_midi = chord[(in_bar // 2) % len(chord)] + (12 if era == "code" else 0)
                sig = _synth_note(era, "chord", _midi_hz(arp_midi), EIGHTH_SEC * 1.4, 4000 + step)
                _add_voice(buf_l, buf_r, abs_idx, sig, pan=-0.25 if in_bar == 2 else 0.25, gain=0.42)

        # Percussion / pulse
        if in_bar in (0, 4) or (in_bar in (2, 6) and era in ("shadow", "chiptune", "woodblock", "code")):
            psig = _synth_note(era, "perc", 100.0, 0.18, 5000 + step)
            _add_voice(buf_l, buf_r, abs_idx, psig, pan=0.08 if in_bar % 4 else 0.0, gain=0.6)

    # Subtle deterministic stereo room delay
    delay_l = int(0.019 * SR)
    delay_r = int(0.031 * SR)
    wet_l = np.zeros_like(buf_l)
    wet_r = np.zeros_like(buf_r)
    if n > delay_l:
        wet_l[delay_l:] = buf_r[:-delay_l] * 0.18
    if n > delay_r:
        wet_r[delay_r:] = buf_l[:-delay_r] * 0.18
    return np.stack([buf_l + wet_l, buf_r + wet_r], axis=1)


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

        rendered = render_era_window(era, start_idx / SR, end_idx / SR, total_sec)
        seg_len = min(len(rendered), end_idx - start_idx)
        rendered = rendered[:seg_len] * gain_lin

        # Equal-power cosine crossfade weights
        weights = np.ones(seg_len, dtype=np.float64)
        if idx > 0 and half_xfade > 0.005:
            fi_len = min(seg_len, int(round(half_xfade * 2.0 * SR)))
            if fi_len > 1:
                theta = np.linspace(0.0, math.pi * 0.5, fi_len)
                weights[:fi_len] *= np.sin(theta)
        elif idx == 0:
            fi_len = min(seg_len, int(round(0.25 * SR)))
            if fi_len > 1:
                weights[:fi_len] *= np.sin(np.linspace(0.0, math.pi * 0.5, fi_len))

        if idx + 1 < len(segments) and half_xfade > 0.005:
            fo_len = min(seg_len, int(round(half_xfade * 2.0 * SR)))
            if fo_len > 1:
                theta = np.linspace(0.0, math.pi * 0.5, fo_len)
                weights[-fo_len:] *= np.cos(theta)
        elif idx + 1 == len(segments):
            fo_len = min(seg_len, int(round(1.2 * SR)))
            if fo_len > 1:
                weights[-fo_len:] *= np.cos(np.linspace(0.0, math.pi * 0.5, fo_len))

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
