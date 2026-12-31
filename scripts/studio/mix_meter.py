#!/usr/bin/env python3
"""Measure the audio contract of a rendered studio tutorial.

The checker intentionally uses decoded audio rather than container metadata.  It
therefore catches an offset introduced while muxing, a missing score, and a
disabled narration ducking pass.  The command writes a report for content
failures and exits non-zero only for malformed inputs or unavailable tooling.
"""

from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
from pathlib import Path
from typing import Any

import numpy as np
from scipy.signal import correlate, correlation_lags


SAMPLE_RATE = 16_000
FPS = 30
FRAME_LIMIT_MS = 1000 / FPS
WINDOW_SEC = 1.5
HOP_SEC = 0.25
MIN_RMS = 1.0e-5
MUSIC_MIN_RMS = 2.0e-4
MIN_REFERENCE_CORRELATION = 0.35
MIN_DUCK_DB = 2.0


class MixMeterError(RuntimeError):
    pass


def _read_json(path: Path, label: str) -> dict[str, Any]:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise MixMeterError(f"invalid {label}: {path}") from exc
    if not isinstance(value, dict):
        raise MixMeterError(f"{label} must be an object: {path}")
    return value


def _run(command: list[str]) -> bytes:
    try:
        result = subprocess.run(command, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    except FileNotFoundError as exc:
        raise MixMeterError(f"required executable is unavailable: {command[0]}") from exc
    except subprocess.CalledProcessError as exc:
        detail = (exc.stderr or b"").decode(errors="replace").strip()
        raise MixMeterError(f"audio decode failed: {detail[-500:]}") from exc
    return result.stdout


def _decode(path: Path, *, start: float = 0, duration: float | None = None, loop: bool = False) -> np.ndarray:
    if not path.is_file():
        raise MixMeterError(f"audio file not found: {path}")
    args = ["ffmpeg", "-nostdin", "-v", "error"]
    if loop:
        args.extend(["-stream_loop", "-1"])
    args.extend(["-ss", f"{max(0.0, start):.6f}", "-i", str(path)])
    if duration is not None:
        args.extend(["-t", f"{max(0.0, duration):.6f}"])
    args.extend(["-ac", "1", "-ar", str(SAMPLE_RATE), "-f", "f32le", "pipe:1"])
    raw = _run(args)
    if len(raw) % 4:
        raise MixMeterError(f"decoder returned an incomplete sample for {path}")
    audio = np.frombuffer(raw, dtype="<f4").astype(np.float32, copy=False)
    if audio.size < SAMPLE_RATE // 10:
        raise MixMeterError(f"audio is too short: {path}")
    if not np.all(np.isfinite(audio)):
        raise MixMeterError(f"audio contains non-finite samples: {path}")
    return audio


def _duration(path: Path) -> float:
    raw = _run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", str(path)])
    try:
        value = float(json.loads(raw.decode())["format"]["duration"])
    except (KeyError, TypeError, ValueError, json.JSONDecodeError) as exc:
        raise MixMeterError(f"ffprobe did not return a duration for {path}") from exc
    if not math.isfinite(value) or value <= 0:
        raise MixMeterError(f"invalid duration for {path}")
    return value


def _rms(values: np.ndarray) -> float:
    if not values.size:
        return 0.0
    return float(np.sqrt(np.mean(np.square(values, dtype=np.float64))))


def _windows(signal: np.ndarray, count: int = 3) -> list[tuple[int, int]]:
    size = max(1, int(WINDOW_SEC * SAMPLE_RATE))
    if signal.size < size:
        return []
    hop = max(1, int(HOP_SEC * SAMPLE_RATE))
    active: list[tuple[float, int]] = []
    for start in range(0, signal.size - size + 1, hop):
        active.append((_rms(signal[start : start + size]), start))
    active = [(rms, start) for rms, start in active if rms > MIN_RMS]
    if not active:
        return []
    selected: list[tuple[int, int]] = []
    thirds = np.linspace(0, signal.size - size, count + 1, dtype=int)
    for index in range(count):
        lo, hi = int(thirds[index]), int(thirds[index + 1])
        candidates = [(rms, start) for rms, start in active if lo <= start <= hi]
        if candidates:
            _, start = max(candidates)
            selected.append((start, start + size))
    if len(selected) < count:
        for _, start in sorted(active, reverse=True):
            if all(abs(start - other) >= size // 2 for other, _ in selected):
                selected.append((start, start + size))
            if len(selected) == count:
                break
    return sorted(selected[:count])


def _lag_ms(expected: np.ndarray, actual: np.ndarray) -> tuple[float, float]:
    length = min(expected.size, actual.size)
    if length < SAMPLE_RATE // 2:
        raise MixMeterError("audio window is too short for sync measurement")
    expected = expected[:length].astype(np.float64, copy=False)
    actual = actual[:length].astype(np.float64, copy=False)
    expected -= expected.mean()
    actual -= actual.mean()
    denom = np.linalg.norm(expected) * np.linalg.norm(actual)
    if denom <= 1.0e-12:
        raise MixMeterError("audio window has no measurable energy")
    corr = correlate(actual, expected, mode="full", method="fft")
    lags = correlation_lags(actual.size, expected.size, mode="full")
    limit = int(0.5 * SAMPLE_RATE)
    keep = np.abs(lags) <= limit
    index = int(np.argmax(corr[keep]))
    lag = int(lags[keep][index])
    peak = float(corr[keep][index] / denom)
    return lag * 1000 / SAMPLE_RATE, peak


def _sync(expected: np.ndarray, actual: np.ndarray) -> dict[str, Any]:
    duration_delta = abs(expected.size - actual.size) / SAMPLE_RATE
    windows = _windows(expected)
    if len(windows) < 3:
        return {"passed": False, "reason": "fewer than three active narration windows", "windows": [],
                "expectedDurationSec": round(expected.size / SAMPLE_RATE, 4),
                "actualDurationSec": round(actual.size / SAMPLE_RATE, 4),
                "durationDeltaSec": round(duration_delta, 4)}
    records = []
    for start, end in windows:
        lag, confidence = _lag_ms(expected[start:end], actual[start:end])
        records.append({
            "fromSec": round(start / SAMPLE_RATE, 3),
            "toSec": round(end / SAMPLE_RATE, 3),
            "offsetMs": round(lag, 3),
            "confidence": round(confidence, 5),
            "passed": abs(lag) <= FRAME_LIMIT_MS + 1e-6 and confidence >= 0.80,
        })
    return {
        "passed": all(item["passed"] for item in records) and duration_delta <= 0.10,
        "windows": records,
        "expectedDurationSec": round(expected.size / SAMPLE_RATE, 4),
        "actualDurationSec": round(actual.size / SAMPLE_RATE, 4),
        "durationDeltaSec": round(duration_delta, 4),
    }


def _music_spec(meta: dict[str, Any]) -> tuple[str, bool]:
    spec = meta.get("musicSpec")
    if not isinstance(spec, dict):
        raise MixMeterError("mix.meta.json is missing musicSpec")
    mode = spec.get("mode")
    if not isinstance(mode, str):
        raise MixMeterError("mix.meta.json musicSpec.mode is missing")
    return mode, mode != "none"


def _reference_music(meta: dict[str, Any], duration: float) -> np.ndarray | None:
    spec = meta["musicSpec"]
    mode = spec["mode"]
    if mode == "none":
        return None
    ref = np.zeros(max(1, int(round(duration * SAMPLE_RATE))), dtype=np.float32)
    segments = spec.get("segments") if mode in {"segments", "beat-segments"} else None
    if not segments:
        source = spec.get("path")
        if not isinstance(source, str) or not source:
            return None
        source_path = Path(source)
        source_audio = _decode(source_path, duration=duration, loop=True).copy()
        source_audio = source_audio[: ref.size]
        source_audio *= 10 ** (-19.0 / 20)
        fade_in = min(int(1.5 * SAMPLE_RATE), source_audio.size)
        fade_out = min(int(2.5 * SAMPLE_RATE), source_audio.size)
        if fade_in:
            source_audio[:fade_in] *= np.linspace(0, 1, fade_in, dtype=np.float32)
        if fade_out:
            source_audio[-fade_out:] *= np.linspace(1, 0, fade_out, dtype=np.float32)
        ref[: source_audio.size] = source_audio
        return ref
    for segment in segments:
        if not isinstance(segment, dict) or not isinstance(segment.get("path"), str):
            continue
        from_sec = float(segment.get("fromSec", 0))
        to_sec = float(segment.get("toSec", duration))
        if to_sec <= from_sec or from_sec >= duration:
            continue
        length = min(ref.size - int(round(from_sec * SAMPLE_RATE)), int(round((to_sec - from_sec) * SAMPLE_RATE)))
        if length <= 0:
            continue
        source_start = float(segment.get("sourceStartSec", 0))
        source = _decode(Path(segment["path"]), start=source_start, duration=length / SAMPLE_RATE, loop=True)
        source = source[:length]
        gain = float(segment.get("gainDb", -19.0))
        source = source * (10 ** (gain / 20))
        fade_in = min(int(round(float(segment.get("fadeInSec", 0)) * SAMPLE_RATE)), length)
        fade_out = min(int(round(float(segment.get("fadeOutSec", 0)) * SAMPLE_RATE)), length)
        if fade_in:
            source[:fade_in] *= np.linspace(0, 1, fade_in, dtype=np.float32)
        if fade_out:
            source[-fade_out:] *= np.linspace(1, 0, fade_out, dtype=np.float32)
        start = max(0, int(round(from_sec * SAMPLE_RATE)))
        ref[start : start + source.size] += source
    return ref


def _rms_windows(values: np.ndarray, window: int) -> np.ndarray:
    if values.size < window:
        return np.empty(0, dtype=np.float64)
    return np.asarray([_rms(values[i : i + window]) for i in range(0, values.size - window + 1, window)], dtype=np.float64)


def _window_correlations(reference: np.ndarray, residual: np.ndarray, window: int) -> np.ndarray:
    values: list[float] = []
    for start in range(0, min(reference.size, residual.size) - window + 1, window):
        left = reference[start : start + window].astype(np.float64, copy=False)
        right = residual[start : start + window].astype(np.float64, copy=False)
        if _rms(left) <= MIN_RMS or _rms(right) <= MIN_RMS:
            continue
        left -= left.mean()
        right -= right.mean()
        denominator = np.linalg.norm(left) * np.linalg.norm(right)
        if denominator > 1.0e-12:
            values.append(float(np.dot(left, right) / denominator))
    return np.asarray(values, dtype=np.float64)


def _measure_music(raw: np.ndarray, narration: np.ndarray, foley: np.ndarray, meta: dict[str, Any]) -> dict[str, Any]:
    length = min(raw.size, narration.size, foley.size)
    raw, narration, foley = raw[:length], narration[:length], foley[:length]
    spec = meta["musicSpec"]
    mode, requested = _music_spec(meta)
    if not requested:
        return {"mode": mode, "requested": False, "present": False, "passed": True, "reason": "music mode is none"}
    residual = raw - narration - 0.85 * foley
    expected = _reference_music(meta, length / SAMPLE_RATE)
    segments = spec.get("segments") if isinstance(spec, dict) else None
    measurable = mode not in {"beat-segments"} and not (mode == "segments" and (not isinstance(segments, list) or len(segments) != 1))
    duck_requested = spec.get("duckByNarration", True) is not False
    residual_rms = _rms(residual)
    coverage = float(np.mean(np.abs(residual) > max(MIN_RMS, residual_rms * 0.08)))
    result: dict[str, Any] = {
        "mode": mode,
        "requested": True,
        "duckRequested": duck_requested,
        "duckingMeasured": False,
        "ducking": "disabled" if not duck_requested else ("unmeasured" if not measurable else "pending"),
        "present": bool(residual_rms > MUSIC_MIN_RMS and coverage > 0.20),
        "residualRms": round(residual_rms, 7),
        "nonZeroCoverage": round(coverage, 5),
        "referenceAvailable": expected is not None,
    }
    reasons: list[str] = []
    if not result["present"]:
        reasons.append("requested music is absent from audio_raw_mix.wav")
    if not duck_requested:
        reasons.append("narration ducking is disabled for a spoken tutorial")
    if not measurable:
        result["ducking"] = "unmeasured"
        reasons.append("ducking measurement is unavailable for multi-segment or synthesized music")
    elif expected is not None:
        size = min(expected.size, residual.size)
        window = int(0.25 * SAMPLE_RATE)
        ref_rms = _rms_windows(expected[:size], window)
        out_rms = _rms_windows(residual[:size], window)
        speech_rms = _rms_windows(narration[:size], window)
        active = speech_rms > max(MIN_RMS, float(np.percentile(speech_rms, 45))) if speech_rms.size else np.zeros(0, dtype=bool)
        valid = (ref_rms > MIN_RMS) & (out_rms > MIN_RMS)
        if np.any(valid):
            attenuation = 20 * np.log10(np.maximum(ref_rms[valid], MIN_RMS) / np.maximum(out_rms[valid], MIN_RMS))
            active_valid = active[: valid.size] & valid
            active_duck = attenuation[active_valid[valid]] if np.any(active_valid) else np.empty(0)
            result["medianExtraDuckDb"] = round(float(np.median(active_duck)) if active_duck.size else 0.0, 3)
            active_music = out_rms[active_valid]
            active_voice = speech_rms[: valid.size][active_valid]
            result["musicToNarrationDb"] = round(float(np.median(20 * np.log10(np.maximum(active_music, MIN_RMS) / np.maximum(active_voice, MIN_RMS)))) if active_music.size else float("-inf"), 3)
            result["activeWindows"] = int(np.sum(active_valid))
            result["referenceCoverage"] = round(float(np.mean(ref_rms > MIN_RMS)), 5)
            correlations = _window_correlations(expected[:size], residual[:size], int(0.5 * SAMPLE_RATE))
            result["referenceCorrelation"] = round(float(np.median(correlations)) if correlations.size else 0.0, 5)
            result["duckingMeasured"] = bool(active_duck.size >= 3 and correlations.size >= 3)
            if result["duckingMeasured"]:
                result["ducking"] = "measured"
            if result["referenceCoverage"] < 0.50:
                reasons.append("music reference covers less than half of the film")
            if result["referenceCorrelation"] < MIN_REFERENCE_CORRELATION:
                reasons.append("music reference and mixed residual do not match in local windows")
            if not result["duckingMeasured"]:
                reasons.append("fewer than three measurable narration ducking windows")
            elif result["medianExtraDuckDb"] < MIN_DUCK_DB:
                reasons.append(f"narration ducking is only {result['medianExtraDuckDb']:.2f} dB, below {MIN_DUCK_DB:.1f} dB")
        else:
            reasons.append("music reference has no measurable overlap with the mixed residual")
    else:
        result["ducking"] = "unmeasured"
        reasons.append("music reference is unavailable for ducking measurement")
    result["passed"] = not reasons
    if reasons:
        result["reasons"] = reasons
    return result


def measure(film: Path, video: Path) -> dict[str, Any]:
    meta = _read_json(film / "mix.meta.json", "mix metadata")
    for name in ("audio_mix.wav", "audio_raw_mix.wav", "audio_narration.wav", "audio_foley.wav"):
        if not (film / name).is_file():
            raise MixMeterError(f"missing mix input: {film / name}")
    expected = _decode(film / "audio_mix.wav")
    actual = _decode(video)
    narration = _decode(film / "audio_narration.wav")
    raw = _decode(film / "audio_raw_mix.wav")
    foley = _decode(film / "audio_foley.wav")
    sync = _sync(expected, actual)
    music = _measure_music(raw, narration, foley, meta)
    result = {
        "version": 1,
        "sampleRate": SAMPLE_RATE,
        "passed": bool(sync["passed"] and music["passed"]),
        "sync": sync,
        "music": music,
    }
    reasons = []
    if not sync["passed"]:
        reasons.append("final video audio is not aligned with audio_mix.wav")
        if sync.get("durationDeltaSec", 0) > 0.10:
            reasons.append("final video audio duration differs by more than 100 ms")
    reasons.extend(music.get("reasons", []))
    if reasons:
        result["reasons"] = reasons
    return result


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--film", required=True, type=Path)
    parser.add_argument("--video", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args(argv)
    try:
        report = measure(args.film, args.video)
    except MixMeterError as exc:
        print(f"mix_meter: {exc}", file=sys.stderr)
        return 2
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({"passed": report["passed"], "sync": report["sync"]["passed"], "music": report["music"]["passed"]}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
