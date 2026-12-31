#!/usr/bin/env python3
"""Measure audio/video alignment in selected presenter windows.

The checker uses the Oxford SyncNet v2 weights that were already validated for
the studio-host reference.  It deliberately refuses an unverified model pair
and reports an inconclusive window as a failure.  A positive offset means that
the matching audio embedding occurs later than the video embedding, so audio
would need to move earlier in the mix.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
import subprocess
import sys
from typing import Any


FPS = 30
MODEL_SOURCE_SHA256 = "41b85aed0006546cb2d6dc9180c5bc3dac737ab80eff643022e397a349c30c22"
MODEL_CHECKPOINT_SHA256 = "961e8696f888fce4f3f3a6c3d5b3267cf5b343100b238e79b2659bff2c605442"
SYNC_STEP_MS = 10
MAX_ABS_OFFSET_MS = 100
MIN_CONTRAST = 2.0
MIN_DURATION_SEC = 2.0
MIN_VIDEO_FRAMES = 32
MIN_AUDIO_RMS = 1.0e-4


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def _number(value: Any, label: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{label} must be numeric")
    result = float(value)
    if not math.isfinite(result):
        raise ValueError(f"{label} must be finite")
    return result


def validate_windows(raw: Any) -> list[dict[str, Any]]:
    """Validate 1-based inclusive 30fps windows without importing ML packages."""
    if not isinstance(raw, list) or not raw:
        raise ValueError("windows must be a non-empty array")
    result: list[dict[str, Any]] = []
    seen: set[str] = set()
    for index, item in enumerate(raw):
        if not isinstance(item, dict):
            raise ValueError(f"windows[{index}] must be an object")
        ident = item.get("id")
        if not isinstance(ident, str) or not ident.strip() or ident in seen:
            raise ValueError(f"windows[{index}].id must be a unique non-empty string")
        seen.add(ident)
        start = _number(item.get("from"), f"windows[{index}].from")
        end = _number(item.get("to"), f"windows[{index}].to")
        if start != int(start) or end != int(end) or start < 1 or end < start:
            raise ValueError(f"windows[{index}] must use increasing 1-based integer frame bounds")
        crop = item.get("crop")
        if not isinstance(crop, list) or len(crop) != 4:
            raise ValueError(f"windows[{index}].crop must be [x,y,width,height]")
        numbers = [_number(v, f"windows[{index}].crop[{i}]") for i, v in enumerate(crop)]
        if any(v != int(v) for v in numbers) or numbers[0] < 0 or numbers[1] < 0 or numbers[2] < 2 or numbers[3] < 2:
            raise ValueError(f"windows[{index}].crop must contain non-negative integer x/y and positive size")
        duration = (end - start + 1) / FPS
        result.append({"id": ident, "from": int(start), "to": int(end), "crop": [int(v) for v in numbers], "durationSec": duration})
    return result


def _run(args: list[str], *, input_bytes: bytes | None = None) -> bytes:
    try:
        return subprocess.check_output(args, input=input_bytes, stderr=subprocess.PIPE)
    except FileNotFoundError as exc:
        raise RuntimeError(f"required executable is unavailable: {args[0]}") from exc
    except subprocess.CalledProcessError as exc:
        detail = exc.stderr.decode("utf-8", "replace").strip()
        raise RuntimeError(f"command failed ({args[0]}): {detail[-500:]}") from exc


def _probe(path: Path) -> dict[str, Any]:
    raw = _run(["ffprobe", "-v", "error", "-of", "json", "-show_streams", "-show_format", str(path)])
    try:
        data = json.loads(raw)
        video = next(stream for stream in data["streams"] if stream.get("codec_type") == "video")
        audio = next(stream for stream in data["streams"] if stream.get("codec_type") == "audio")
        num, den = (int(v) for v in video["r_frame_rate"].split("/"))
        fps = num / den
        duration = float(video.get("duration") or data["format"]["duration"])
        return {"width": int(video["width"]), "height": int(video["height"]), "fps": fps, "durationSec": duration, "hasAudio": bool(audio)}
    except (KeyError, StopIteration, TypeError, ValueError, ZeroDivisionError) as exc:
        raise RuntimeError(f"cannot read media metadata for {path}") from exc


def _decode_window(video: Path, window: dict[str, Any], probe: dict[str, Any]) -> tuple[Any, Any]:
    x, y, width, height = window["crop"]
    if x + width > probe["width"] or y + height > probe["height"]:
        raise ValueError(f"{window['id']} crop is outside the video frame")
    start = (window["from"] - 1) / FPS
    duration = window["durationSec"]
    video_raw = _run([
        "ffmpeg", "-nostdin", "-v", "error", "-ss", f"{start:.9f}", "-t", f"{duration:.9f}", "-i", str(video),
        "-an", "-vf", f"fps=25,crop={width}:{height}:{x}:{y},scale=224:224:flags=lanczos",
        "-pix_fmt", "bgr24", "-f", "rawvideo", "pipe:1",
    ])
    audio_raw = _run([
        "ffmpeg", "-nostdin", "-v", "error", "-ss", f"{start:.9f}", "-t", f"{duration:.9f}", "-i", str(video),
        "-vn", "-ar", "16000", "-ac", "1", "-f", "s16le", "pipe:1",
    ])
    import numpy as np
    frame_count = len(video_raw) // (224 * 224 * 3)
    sample_count = len(audio_raw) // 2
    if frame_count < MIN_VIDEO_FRAMES or sample_count < 16000:
        raise ValueError(f"{window['id']} is too short after decode ({frame_count} video frames)")
    frames = np.frombuffer(video_raw[: frame_count * 224 * 224 * 3], dtype=np.uint8).reshape(frame_count, 224, 224, 3)
    audio = np.frombuffer(audio_raw[: sample_count * 2], dtype="<i2")
    if float(np.sqrt(np.mean((audio.astype(np.float32) / 32768.0) ** 2))) < MIN_AUDIO_RMS:
        raise ValueError(f"{window['id']} audio is silent")
    return frames, audio


def _load_model(model_dir: Path):
    source_file = model_dir / "SyncNetModel.py"
    checkpoint = model_dir / "syncnet_v2.model"
    if not source_file.is_file() or not checkpoint.is_file():
        raise FileNotFoundError("model-dir must contain SyncNetModel.py and syncnet_v2.model")
    source_hash = _sha256(source_file)
    checkpoint_hash = _sha256(checkpoint)
    if source_hash != MODEL_SOURCE_SHA256:
        raise ValueError(f"SyncNetModel.py SHA-256 mismatch: {source_hash}")
    if checkpoint_hash != MODEL_CHECKPOINT_SHA256:
        raise ValueError(f"syncnet_v2.model SHA-256 mismatch: {checkpoint_hash}")
    try:
        import torch
        import numpy as np
        import python_speech_features as psf
    except ImportError as exc:
        raise RuntimeError("lip meter requires torch and python_speech_features in its dedicated uv environment") from exc
    scope: dict[str, Any] = {"__name__": "SyncNetModel"}
    exec(compile(source_file.read_text("utf-8"), str(source_file), "exec"), scope)
    if not callable(scope.get("S")):
        raise RuntimeError("SyncNetModel.py did not define S")
    net = scope["S"]().cpu()
    net.load_state_dict(torch.load(checkpoint, map_location="cpu", weights_only=True))
    net.eval()
    return net, torch, np, psf, source_hash, checkpoint_hash


def _measure(frames: Any, audio: Any, net: Any, torch: Any, np: Any, psf: Any) -> dict[str, Any]:
    samples = psf.mfcc(audio, 16000)
    frame_tensor = torch.from_numpy(frames.copy()).permute(0, 3, 1, 2).unfold(0, 5, 1).permute(0, 1, 4, 2, 3)
    units = torch.from_numpy(samples).float().unfold(0, 20, 1).unsqueeze(1)
    with torch.inference_mode():
        visual = torch.cat([net.forward_lip(batch.float().contiguous()) for batch in frame_tensor.split(16)], 0)
        speech = torch.cat([net.forward_aud(batch.contiguous()) for batch in units.split(96)], 0)
    steps = np.arange(-56, 57)
    upper = min(len(visual) - 15, (len(speech) - 58) // 4)
    indices = np.arange(15, upper)
    if len(indices) < 3:
        raise ValueError("decoded window has insufficient SyncNet overlap")
    time = (indices + 2) / 25
    values = np.stack([torch.norm(visual[indices] - speech[indices * 4 + lag], dim=1).numpy() for lag in steps], axis=1)
    smooth = values.mean(axis=0)
    peak = int(smooth.argmin())
    offset = int(steps[peak]) * SYNC_STEP_MS
    contrast = float(np.median(smooth) - smooth[peak])
    distance = float(smooth[peak])
    confidence = max(0.0, min(1.0, contrast / 8.0))
    passed = abs(offset) <= MAX_ABS_OFFSET_MS and contrast >= MIN_CONTRAST
    reasons: list[str] = []
    if abs(offset) > MAX_ABS_OFFSET_MS:
        reasons.append(f"offset exceeds {MAX_ABS_OFFSET_MS} ms")
    if contrast < MIN_CONTRAST:
        reasons.append(f"low SyncNet contrast ({contrast:.2f} < {MIN_CONTRAST:.2f})")
    return {"offsetMs": offset, "confidence": round(confidence, 4), "contrast": round(contrast, 3), "distance": round(distance, 3), "passed": passed, "reasons": reasons}


def _read_windows(path: Path) -> Any:
    try:
        return json.loads(path.read_text("utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"invalid windows JSON: {path}") from exc


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="measure SyncNet lip-sync alignment in selected 30fps windows")
    parser.add_argument("--model-dir", required=True, type=Path)
    parser.add_argument("--video", required=True, type=Path)
    parser.add_argument("--windows", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args(argv)
    windows = validate_windows(_read_windows(args.windows))
    probe = _probe(args.video)
    if not probe["hasAudio"]:
        raise ValueError("video has no audio stream")
    if abs(probe["fps"] - FPS) > 0.01:
        raise ValueError(f"video must be 30fps, found {probe['fps']:.6g}")
    for window in windows:
        if window["to"] / FPS > probe["durationSec"] + 0.05:
            raise ValueError(f"{window['id']} extends beyond video duration")
    net, torch, np, psf, source_hash, checkpoint_hash = _load_model(args.model_dir)
    records: list[dict[str, Any]] = []
    for window in windows:
        try:
            frames, audio = _decode_window(args.video, window, probe)
            measurement = _measure(frames, audio, net, torch, np, psf)
            records.append({"id": window["id"], "from": window["from"], "to": window["to"], "crop": window["crop"], **measurement})
        except (RuntimeError, ValueError) as exc:
            records.append({"id": window["id"], "from": window["from"], "to": window["to"], "crop": window["crop"], "offsetMs": None, "confidence": 0.0, "passed": False, "reasons": [str(exc)]})
    output = {"version": 1, "fps": FPS, "offsetMeaning": "positive means audio lags video and should move earlier", "model": {"sourceSha256": source_hash, "checkpointSha256": checkpoint_hash}, "windows": records, "passed": bool(records) and all(record["passed"] for record in records)}
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", "utf-8")
    print(json.dumps({"passed": output["passed"], "windows": [(r["id"], r["offsetMs"], r["confidence"], r["passed"]) for r in records]}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (FileNotFoundError, RuntimeError, ValueError) as exc:
        print(f"lip_meter: {exc}", file=sys.stderr)
        raise SystemExit(1)
