from __future__ import annotations

import importlib.util
import json
import shutil
import subprocess
import tempfile
import unittest
import wave
from pathlib import Path

import numpy as np


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "studio" / "mix_meter.py"
spec = importlib.util.spec_from_file_location("mix_meter", SCRIPT)
assert spec and spec.loader
mix_meter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mix_meter)


def write_wav(path: Path, data: np.ndarray, rate: int = 16_000) -> None:
    pcm = np.clip(data, -0.95, 0.95)
    pcm = (pcm * 32767).astype("<i2")
    with wave.open(str(path), "wb") as stream:
        stream.setnchannels(1)
        stream.setsampwidth(2)
        stream.setframerate(rate)
        stream.writeframes(pcm.tobytes())


class MixMeterTests(unittest.TestCase):
    def setUp(self) -> None:
        if shutil.which("ffmpeg") is None:
            self.skipTest("ffmpeg is required")
        self.root = Path(tempfile.mkdtemp(prefix="mix-meter-"))
        self.film = self.root / "film"
        self.film.mkdir()
        rate = mix_meter.SAMPLE_RATE
        time = np.arange(rate * 4, dtype=np.float32) / rate
        narration = 0.20 * np.sin(2 * np.pi * (440 * time + 35 * time**2)) + 0.09 * np.sin(2 * np.pi * (710 * time + 23 * time**2))
        foley = 0.025 * np.sin(2 * np.pi * 1200 * time)
        source = 0.42 * np.sin(2 * np.pi * 220 * time + 0.2 * np.sin(2 * np.pi * 0.5 * time))
        fade = np.ones_like(time)
        fade[: int(1.5 * rate)] *= np.linspace(0, 1, int(1.5 * rate), dtype=np.float32)
        fade[-int(2.5 * rate) :] *= np.linspace(1, 0, int(2.5 * rate), dtype=np.float32)
        music = source * 10 ** (-19 / 20) * 10 ** (-8 / 20) * fade
        self.narration = narration.astype(np.float32)
        self.foley = foley.astype(np.float32)
        self.source = source.astype(np.float32)
        self.mix = (narration + 0.85 * foley + music).astype(np.float32)
        write_wav(self.film / "audio_narration.wav", self.narration)
        write_wav(self.film / "audio_foley.wav", self.foley)
        write_wav(self.film / "audio_raw_mix.wav", self.mix)
        write_wav(self.film / "audio_mix.wav", self.mix)
        self.source_path = self.film / "source.wav"
        write_wav(self.source_path, self.source)
        (self.film / "mix.meta.json").write_text(
            json.dumps({"musicSpec": {"mode": "file", "path": str(self.source_path)}}),
            encoding="utf-8",
        )

    def tearDown(self) -> None:
        shutil.rmtree(self.root, ignore_errors=True)

    def render(self, audio: Path, output: Path, offset: float = 0.0) -> None:
        command = [
            "ffmpeg", "-nostdin", "-v", "error", "-y",
            "-f", "lavfi", "-i", "color=c=black:s=320x180:r=30:d=4",
        ]
        if offset:
            command.extend(["-itsoffset", str(offset)])
        command.extend([
            "-i", str(audio), "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", str(output),
        ])
        subprocess.run(command, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    def test_passes_for_a_muxed_mix_and_reports_ducking_measurement(self) -> None:
        video = self.root / "good.mp4"
        self.render(self.film / "audio_mix.wav", video)
        report = mix_meter.measure(self.film, video)
        self.assertTrue(report["passed"], report)
        self.assertTrue(report["sync"]["passed"], report)
        self.assertEqual(len(report["sync"]["windows"]), 3)
        self.assertTrue(report["music"]["present"])
        self.assertTrue(report["music"]["referenceAvailable"])
        self.assertIn("medianExtraDuckDb", report["music"])
        self.assertGreaterEqual(report["music"]["medianExtraDuckDb"], 2.0)
        self.assertIn("musicToNarrationDb", report["music"])

    def test_fails_when_final_video_audio_is_shifted(self) -> None:
        video = self.root / "shifted.mp4"
        self.render(self.film / "audio_mix.wav", video, offset=0.16)
        report = mix_meter.measure(self.film, video)
        self.assertFalse(report["passed"])
        self.assertFalse(report["sync"]["passed"])
        self.assertTrue(any("aligned" in reason for reason in report["reasons"]))

    def test_explicit_none_is_not_reported_as_measured_music(self) -> None:
        raw = (self.narration + 0.85 * self.foley).astype(np.float32)
        write_wav(self.film / "audio_raw_mix.wav", raw)
        write_wav(self.film / "audio_mix.wav", raw)
        (self.film / "mix.meta.json").write_text(
            json.dumps({"musicSpec": {"mode": "none"}}), encoding="utf-8"
        )
        video = self.root / "none.mp4"
        self.render(self.film / "audio_mix.wav", video)
        report = mix_meter.measure(self.film, video)
        self.assertTrue(report["passed"], report)
        self.assertFalse(report["music"]["requested"])
        self.assertFalse(report["music"]["present"])
        self.assertIn("reason", report["music"])

    def test_requested_music_without_a_residual_fails(self) -> None:
        raw = (self.narration + 0.85 * self.foley).astype(np.float32)
        write_wav(self.film / "audio_raw_mix.wav", raw)
        write_wav(self.film / "audio_mix.wav", raw)
        video = self.root / "missing-music.mp4"
        self.render(self.film / "audio_mix.wav", video)
        report = mix_meter.measure(self.film, video)
        self.assertFalse(report["passed"])
        self.assertFalse(report["music"]["present"])
        self.assertTrue(any("absent" in reason for reason in report["reasons"]))

    def test_single_segment_ducking_is_measured(self) -> None:
        raw = (self.narration + 0.85 * self.foley + self.source * 10 ** (-12 / 20) * 10 ** (-7 / 20)).astype(np.float32)
        write_wav(self.film / "audio_raw_mix.wav", raw)
        write_wav(self.film / "audio_mix.wav", raw)
        (self.film / "mix.meta.json").write_text(json.dumps({
            "musicSpec": {"mode": "segments", "duckByNarration": True, "segments": [{
                "path": str(self.source_path), "fromSec": 0, "toSec": 4, "sourceStartSec": 0,
                "fadeInSec": 0, "fadeOutSec": 0, "gainDb": -12,
            }]},
        }), encoding="utf-8")
        video = self.root / "segments.mp4"
        self.render(self.film / "audio_mix.wav", video)
        report = mix_meter.measure(self.film, video)
        self.assertTrue(report["passed"], report)
        self.assertTrue(report["music"]["duckingMeasured"], report)
        self.assertGreaterEqual(report["music"]["medianExtraDuckDb"], 2.0)
        self.assertGreater(report["music"]["referenceCorrelation"], 0.35)

    def test_single_segment_with_ducking_disabled_is_rejected(self) -> None:
        (self.film / "mix.meta.json").write_text(json.dumps({
            "musicSpec": {"mode": "segments", "duckByNarration": False, "segments": [{
                "path": str(self.source_path), "fromSec": 0, "toSec": 4, "sourceStartSec": 0,
                "fadeInSec": 0, "fadeOutSec": 0, "gainDb": -19,
            }]},
        }), encoding="utf-8")
        video = self.root / "no-duck.mp4"
        self.render(self.film / "audio_mix.wav", video)
        report = mix_meter.measure(self.film, video)
        self.assertFalse(report["passed"])
        self.assertFalse(report["music"]["duckRequested"])
        self.assertTrue(any("disabled" in reason for reason in report["reasons"]))

    def test_wrong_reference_track_is_rejected_by_local_correlation(self) -> None:
        wrong = self.film / "wrong.wav"
        time = np.arange(mix_meter.SAMPLE_RATE * 4, dtype=np.float32) / mix_meter.SAMPLE_RATE
        write_wav(wrong, 0.42 * np.sin(2 * np.pi * 330 * time))
        (self.film / "mix.meta.json").write_text(json.dumps({
            "musicSpec": {"mode": "file", "path": str(wrong)},
        }), encoding="utf-8")
        video = self.root / "wrong-reference.mp4"
        self.render(self.film / "audio_mix.wav", video)
        report = mix_meter.measure(self.film, video)
        self.assertFalse(report["passed"])
        self.assertTrue(any("do not match" in reason for reason in report["reasons"]))

    def test_stereo_master_from_mono_voice_keeps_music_measurement(self) -> None:
        for name in ("audio_narration.wav", "audio_foley.wav", "audio_raw_mix.wav", "audio_mix.wav"):
            source = self.film / name
            stereo = self.film / ("stereo-" + name)
            subprocess.run([
                "ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(source),
                "-ac", "2", "-ar", str(mix_meter.SAMPLE_RATE), "-c:a", "pcm_s16le", str(stereo),
            ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            stereo.replace(source)
        video = self.root / "stereo.mp4"
        self.render(self.film / "audio_mix.wav", video)
        report = mix_meter.measure(self.film, video)
        self.assertTrue(report["passed"], report)
        self.assertIn("musicToNarrationDb", report["music"])

    def test_auto_music_loops_short_source_with_the_runtime_gain(self) -> None:
        short = self.film / "short-auto.wav"
        short_source = self.source[: int(0.65 * mix_meter.SAMPLE_RATE)]
        write_wav(short, short_source)
        looped = np.resize(short_source, self.narration.size)
        fade = np.ones_like(looped)
        fade[: int(1.5 * mix_meter.SAMPLE_RATE)] *= np.linspace(0, 1, int(1.5 * mix_meter.SAMPLE_RATE), dtype=np.float32)
        fade[-int(2.5 * mix_meter.SAMPLE_RATE) :] *= np.linspace(1, 0, int(2.5 * mix_meter.SAMPLE_RATE), dtype=np.float32)
        raw = self.narration + 0.85 * self.foley + looped * 10 ** (-19 / 20) * 10 ** (-8 / 20) * fade
        write_wav(self.film / "audio_raw_mix.wav", raw)
        write_wav(self.film / "audio_mix.wav", raw)
        (self.film / "mix.meta.json").write_text(json.dumps({
            "musicSpec": {"mode": "auto", "path": str(short)},
        }), encoding="utf-8")
        video = self.root / "auto-loop.mp4"
        self.render(self.film / "audio_mix.wav", video)
        report = mix_meter.measure(self.film, video)
        self.assertTrue(report["passed"], report)
        self.assertGreater(report["music"]["referenceCorrelation"], 0.35)

    def test_multi_segment_score_is_explicitly_unmeasured(self) -> None:
        (self.film / "mix.meta.json").write_text(json.dumps({
            "musicSpec": {"mode": "segments", "duckByNarration": True, "segments": [
                {"path": str(self.source_path), "fromSec": 0, "toSec": 2, "gainDb": -12},
                {"path": str(self.source_path), "fromSec": 2, "toSec": 4, "gainDb": -12},
            ]},
        }), encoding="utf-8")
        video = self.root / "multi-segment.mp4"
        self.render(self.film / "audio_mix.wav", video)
        report = mix_meter.measure(self.film, video)
        self.assertFalse(report["passed"])
        self.assertEqual(report["music"]["ducking"], "unmeasured")
        self.assertTrue(any("unavailable" in reason for reason in report["reasons"]))


if __name__ == "__main__":
    unittest.main()
