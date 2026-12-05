#!/usr/bin/env python3
"""Extract one track record compatible with assets/audio/bgm/beat_grid.json."""
import argparse
import hashlib
import json
import os
from pathlib import Path

from audio_project import atomic_target
import numpy as np


def extract_grid(audio, librosa):
    with audio.open('rb') as stream:
        sha256 = hashlib.file_digest(stream, 'sha256').hexdigest()
    samples, sr = librosa.load(str(audio), sr=22050, mono=True)
    if not samples.size or not np.isfinite(samples).all():
        raise ValueError('Audio is empty or contains nonfinite samples')
    duration = len(samples) / sr
    hop = 512
    onset = librosa.onset.onset_strength(y=samples, sr=sr, hop_length=hop)
    tempo, frames = librosa.beat.beat_track(onset_envelope=onset, sr=sr, hop_length=hop)
    bpm = float(np.asarray(tempo).item())
    times = librosa.frames_to_time(frames, sr=sr, hop_length=hop)
    frames = frames[times < duration]
    times = times[times < duration]
    intervals = np.diff(times)
    reliable = False
    downbeats = []
    if len(times) >= 8 and bpm > 0:
        period = np.median(intervals)
        reliable = bool(np.mean(np.abs(intervals - period) <= period * .20) >= .80)
        # Estimate the bar phase from accents across complete four-beat bars.
        accents = np.maximum.reduce([onset[np.clip(frames + offset, 0, len(onset)-1)] for offset in (-1, 0, 1)])
        bars = accents[:len(accents) // 4 * 4].reshape(-1, 4)
        phase = int(np.median(bars / np.maximum(bars.max(axis=1, keepdims=True), 1e-9), axis=0).argmax())
        downbeats = times[phase::4].round(4).tolist()
    return {
        'file': audio.name, 'sha256': sha256, 'duration_s': round(duration, 3), 'bpm': round(bpm, 2),
        'reliable': reliable, 'beats_s': times.round(4).tolist(), 'downbeats_s': downbeats,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--audio', required=True, type=Path)
    parser.add_argument('--out', required=True, type=Path)
    args = parser.parse_args()

    try:
        import librosa
    except ModuleNotFoundError as exc:
        if exc.name != 'librosa':
            raise
        venv_py = 'template/.venv/Scripts/python.exe' if os.name == 'nt' else 'template/.venv/bin/python'
        raise SystemExit('librosa is not installed in template/.venv. Install on-demand with: '
                         f'uv pip install --python {venv_py} librosa') from None
    try:
        if args.audio.resolve() == args.out.resolve():
            raise ValueError('Output must differ from input audio')
        grid = extract_grid(args.audio, librosa)
        args.out.parent.mkdir(parents=True, exist_ok=True)
        with atomic_target(args.out) as tmp:
            tmp.write_text(json.dumps(grid, indent=2, allow_nan=False) + '\n', encoding='utf-8')
    except (OSError, ValueError) as exc:
        raise SystemExit(f'[beat_grid] {exc}') from None


if __name__ == '__main__':
    main()
