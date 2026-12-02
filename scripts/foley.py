#!/usr/bin/env python3
"""Deterministic procedural foley synthesizer driven by Remotion manifest events."""
import argparse
import hashlib
import json
import math
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, lfilter

SR = 48000


def _bp(x: np.ndarray, lo: float, hi: float, order: int = 2) -> np.ndarray:
    nyq = SR * 0.5
    lo_n = max(1e-4, min(0.95, lo / nyq))
    hi_n = max(lo_n + 1e-4, min(0.99, hi / nyq))
    b, a = butter(order, [lo_n, hi_n], btype="band")
    return lfilter(b, a, x)


def _lp(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    nyq = SR * 0.5
    wn = max(1e-4, min(0.99, cutoff / nyq))
    b, a = butter(order, wn, btype="low")
    return lfilter(b, a, x)


def _hp(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    nyq = SR * 0.5
    wn = max(1e-4, min(0.99, cutoff / nyq))
    b, a = butter(order, wn, btype="high")
    return lfilter(b, a, x)


def _fade(x: np.ndarray, fi_s: float = 0.005, fo_s: float = 0.015) -> np.ndarray:
    y = x.copy()
    fi = min(len(y) // 3, int(fi_s * SR))
    fo = min(len(y) // 2, int(fo_s * SR))
    if fi > 1:
        y[:fi] *= np.linspace(0.0, 1.0, fi)
    if fo > 1:
        y[-fo:] *= np.linspace(1.0, 0.0, fo)
    return y


def _synth_event(ev: dict, style: str, rng: np.random.Generator) -> np.ndarray:
    etype = str(ev.get("type", "")).strip()
    dur = float(ev.get("duration") or 0.0)
    pitch = float(ev.get("pitch") or 1.0)

    if etype in ("chalk_stroke", "pen_stroke", "brush_stroke", "sand_trace"):
        d = max(0.06, min(1.5, dur if dur > 0 else 0.16))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        noise = rng.standard_normal(n)
        if etype == "chalk_stroke":
            grain = _bp(noise, 1400 * pitch, 5200 * pitch)
            grit = _bp(np.maximum(0.0, rng.standard_normal(n)), 2400, 7200) * 0.35
            squeak = np.sin(2 * np.pi * (2350 * pitch) * t) * np.exp(-t * 18) * 0.06
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.75
            sig = (grain * 0.75 + grit + squeak) * env * 0.28
        elif etype == "pen_stroke":
            grain = _bp(noise, 2200 * pitch, 7000 * pitch)
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.6
            sig = grain * env * 0.16
        elif etype == "brush_stroke":
            grain = _bp(noise, 380 * pitch, 1900 * pitch)
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.9
            sig = grain * env * 0.22
        else:  # sand_trace
            grain = _bp(noise, 900 * pitch, 4800 * pitch)
            sig = grain * (np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7) * 0.24
        return _fade(sig, 0.004, 0.012)

    if etype in ("chalk_tap", "chalk_tick", "click", "tick", "key_tap", "stamp"):
        d = max(0.04, min(0.45, dur if dur > 0 else (0.14 if etype == "stamp" else 0.07)))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        if etype == "chalk_tap" or etype == "chalk_tick":
            body = np.sin(2 * np.pi * (620 * pitch) * t) * np.exp(-t * 55)
            snap = _bp(rng.standard_normal(n), 1800, 6200) * np.exp(-t * 75)
            sig = (body * 0.55 + snap * 0.45) * 0.35
        elif etype in ("click", "tick", "key_tap"):
            f0 = 1650 * pitch if etype == "click" else 1100 * pitch
            body = np.sin(2 * np.pi * f0 * t) * np.exp(-t * 95)
            snap = _hp(rng.standard_normal(n), 2800) * np.exp(-t * 120)
            sig = (body * 0.5 + snap * 0.5) * 0.34
        else:  # stamp
            thud = np.sin(2 * np.pi * (115 * np.exp(-t * 14)) * t) * np.exp(-t * 20)
            paper = _bp(rng.standard_normal(n), 500, 2400) * np.exp(-t * 42)
            sig = (thud * 0.8 + paper * 0.35) * 0.48
        return _fade(sig, 0.001, 0.008)

    if etype in ("chalk_wipe", "sand_sweep", "sand_pour", "sand_sift", "sand_blow", "scroll_unroll", "paper_tear", "paper_flip", "band_wipe", "whoosh", "page_turn", "tape_pull"):
        d = max(0.12, min(2.0, dur if dur > 0 else 0.42))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        noise = rng.standard_normal(n)
        if etype == "chalk_wipe":
            filt = _bp(noise, 320, 1700)
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.8
            sig = filt * env * 0.38
        elif etype in ("sand_sweep", "sand_pour"):
            filt = _bp(noise, 1100, 6200)
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7
            sig = filt * env * 0.34
        elif etype == "sand_sift":
            grain_env = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 11 * t))
            filt = _bp(noise, 2600, 7800)
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.65
            sig = filt * grain_env * env * 0.26
        elif etype == "sand_blow":
            air = _bp(noise, 450, 2100) * 0.65
            grains = _bp(rng.standard_normal(n), 2800, 7400) * 0.45 * np.clip(t / d, 0.1, 1.0)
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.9
            sig = (air + grains) * env * 0.36
        elif etype == "scroll_unroll":
            silk = _bp(noise, 700, 3200) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.75
            dowel = np.sin(2 * np.pi * 145 * t) * np.exp(-np.maximum(0.0, t - d * 0.75) * 32) * (t >= d * 0.75) * 0.3
            sig = (silk * 0.72 + dowel) * 0.32
        elif etype == "tape_pull":
            rip = _bp(noise, 1800, 6800) * (0.55 + 0.45 * (np.sin(2 * np.pi * 38 * t) > 0))
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.55
            sig = rip * env * 0.34
        elif etype in ("paper_tear", "paper_flip", "page_turn"):
            hi = _bp(noise, 1200, 5600)
            crackle = (np.abs(rng.standard_normal(n)) > 2.3).astype(np.float64) * 0.5
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.75
            sig = (hi * 0.7 + _bp(crackle, 1500, 6500)) * env * 0.32
        else:  # band_wipe / whoosh
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.1
            low = _bp(noise, 220, 1200)
            air = _bp(noise, 900, 3400) * np.clip(t / d, 0, 1)
            sig = (low * 0.65 + air * 0.45) * env * 0.42
        return _fade(sig, 0.008, 0.02)

    if etype in ("panel_slide", "roll"):
        d = max(0.18, min(2.0, dur if dur > 0 else 0.55))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        rumble = _bp(rng.standard_normal(n), 95, 420) * np.sin(np.pi * np.clip(t / d, 0, 1))
        stop_t = np.maximum(0.0, t - (d - 0.06))
        stop_hit = np.where(t >= d - 0.06, np.sin(2 * np.pi * 130 * stop_t) * np.exp(-stop_t * 40), 0.0)
        sig = (rumble * 0.55 + stop_hit * 0.45) * 0.42
        return _fade(sig, 0.01, 0.02)

    if etype in ("slam", "thud", "hit"):
        d = max(0.12, min(0.8, dur if dur > 0 else 0.24))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        freq = 145 * np.exp(-t * 16) + 42
        phase = 2 * np.pi * np.cumsum(freq) / SR
        sub = np.sin(phase) * np.exp(-t * 13)
        transient = _bp(rng.standard_normal(n), 450, 2800) * np.exp(-t * 48)
        sig = (sub * 0.85 + transient * 0.45) * 0.55
        return _fade(sig, 0.001, 0.02)

    if etype in ("bell", "chime", "ding"):
        d = max(0.4, min(2.5, dur if dur > 0 else 1.2))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        base = 880 * pitch
        sig = (
            np.sin(2 * np.pi * base * t) * np.exp(-t * 3.2) * 0.5
            + np.sin(2 * np.pi * base * 2.01 * t) * np.exp(-t * 5.0) * 0.25
            + np.sin(2 * np.pi * base * 2.98 * t) * np.exp(-t * 7.5) * 0.12
        ) * 0.28
        return _fade(sig, 0.002, 0.05)

    if etype in ("crt_hum", "glitch", "beep", "power_off", "pop", "swipe", "ink_bloom", "degauss", "data_pulse"):
        d = max(0.08, min(1.0, dur if dur > 0 else 0.2))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        if etype == "beep":
            sig = np.sin(2 * np.pi * (1046 * pitch) * t) * np.exp(-t * 12) * 0.24
        elif etype == "data_pulse":
            sig = (np.sin(2 * np.pi * (920 * pitch) * t) * 0.65 + np.sin(2 * np.pi * (1840 * pitch) * t) * 0.3) * np.exp(-t * 18) * 0.24
        elif etype == "degauss":
            coil = np.sin(2 * np.pi * 60 * t) * np.exp(-t * 4.5) * 0.55
            spring = np.sin(2 * np.pi * (240 * np.exp(-t * 6) + 95) * t) * np.exp(-t * 7.5) * 0.35
            sig = (coil + spring) * 0.48
        elif etype == "power_off":
            f = 1800 * np.exp(-t * 8) + 90
            sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6) * 0.3
        elif etype == "glitch":
            noise = _bp(rng.standard_normal(n), 600, 6800)
            chop = (np.sin(2 * np.pi * 45 * t) > 0).astype(np.float64)
            sig = noise * chop * np.sin(np.pi * np.clip(t / d, 0, 1)) * 0.3
        elif etype == "ink_bloom":
            sig = _lp(rng.standard_normal(n), 750) * np.sin(np.pi * np.clip(t / d, 0, 1)) * 0.25
        elif etype == "crt_hum":
            phase = 2 * np.pi * 60 * pitch * t
            sig = 0.16 * (np.sin(phase) + 0.32 * np.sin(2 * phase) + 0.13 * np.sin(3 * phase))
        elif etype == "pop":
            # A falling resonant pitch as the initial pressure pulse dissipates.
            phase = 2 * np.pi * pitch * (230 * t + 4 * (1 - np.exp(-70 * t)))
            sig = 0.46 * np.sin(phase) * np.exp(-48 * t)
        else:  # swipe
            noise = rng.standard_normal(n)
            progress = t / d
            low = _bp(noise, 300 * pitch, 1500 * pitch)
            high = _bp(noise, 1800 * pitch, 6500 * pitch)
            sig = 0.36 * ((1 - progress) * low + progress * high) * np.sin(np.pi * progress)
        return _fade(sig, 0.002, 0.015)

    raise ValueError(f"Unsupported foley event type '{etype}' for style '{style}'")


def synthesize_foley(
    events: list, duration_sec: float | None, style: str, out_wav: Path,
    meta_path: Path | None = None, seed: int = 2026, *, total_frames: int | None = None, fps: float = 30,
) -> dict:
    if not math.isfinite(fps) or fps <= 0:
        raise ValueError("fps must be finite and positive")
    if total_frames is None:
        if duration_sec is None or not math.isfinite(duration_sec) or duration_sec <= 0:
            raise ValueError("duration must be finite and positive")
        frames = duration_sec * fps
        total_frames = round(frames)
        if not math.isclose(frames, total_frames, abs_tol=1e-8, rel_tol=0):
            raise ValueError("duration must align to a whole frame")
    elif duration_sec is not None:
        raise ValueError("specify either frames or duration")
    if type(total_frames) is not int or total_frames < 1:
        raise ValueError("frames must be a positive integer")
    total_samples = round(total_frames * SR / fps)
    buf = np.zeros((total_samples, 2), dtype=np.float64)
    rendered = 0

    for idx, ev in enumerate(events):
        frame = ev.get("frame")
        if type(frame) not in (int, float) or not 1 <= frame <= total_frames or frame != int(frame):
            raise ValueError(f"Invalid frame {frame} for event {idx} ({ev.get('type')}), expected 1..{total_frames}")
        frame = int(frame)
        for name in ("gain", "pan", "duration", "pitch"):
            if name in ev and (type(ev[name]) not in (int, float) or not math.isfinite(ev[name])):
                raise ValueError(f"Invalid {name} for event {idx} ({ev.get('type')})")
        gain = ev.get("gain", 0.7)
        pan = max(-1.0, min(1.0, ev.get("pan", 0.0)))
        ev_seed = (seed * 1315423911 + idx * 1009 + frame * 97) & 0xFFFFFFFF
        rng = np.random.default_rng(ev_seed)
        mono = _synth_event(ev, style, rng) * gain

        start = round((frame - 1) * SR / fps)
        end = min(total_samples, start + len(mono))
        seg = mono[: end - start]
        l_gain = math.cos((pan + 1.0) * math.pi * 0.25)
        r_gain = math.sin((pan + 1.0) * math.pi * 0.25)
        buf[start:end, 0] += seg * l_gain
        buf[start:end, 1] += seg * r_gain
        rendered += 1

    # Soft peak safety limit at -1.5 dBFS
    peak = float(np.max(np.abs(buf))) if len(buf) else 0.0
    if peak > 0.84:
        buf *= 0.84 / peak

    pcm = np.clip(np.round(buf * 32767.0), -32768, 32767).astype("<i2")
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    digest = hashlib.sha256(out_wav.read_bytes()).hexdigest()
    meta = {
        "style": style,
        "durationSec": total_frames / fps,
        "frames": total_frames,
        "fps": fps,
        "inputEvents": len(events),
        "renderedEvents": rendered,
        "sha256": digest,
    }
    if meta_path is not None:
        meta_path.write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    return meta


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--events", required=True)
    length = ap.add_mutually_exclusive_group(required=True)
    length.add_argument("--frames", type=int)
    length.add_argument("--duration", type=float)
    ap.add_argument("--fps", type=float, default=30)
    ap.add_argument("--style", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--meta", required=False)
    ap.add_argument("--seed", type=int, default=2026)
    args = ap.parse_args()

    events = json.loads(Path(args.events).read_text(encoding="utf-8"))
    if not isinstance(events, list):
        raise SystemExit("events.json must be a JSON array")
    meta = synthesize_foley(
        events,
        args.duration,
        args.style,
        Path(args.out),
        Path(args.meta) if args.meta else None,
        args.seed, total_frames=args.frames, fps=args.fps,
    )
    print(f"[foley.py] rendered={meta['renderedEvents']} sha256={meta['sha256'][:12]} -> {args.out}")


if __name__ == "__main__":
    main()
