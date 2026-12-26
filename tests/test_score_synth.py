import json
import sys
import tempfile
import unittest
import wave
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from score_synth import SR, VALID_ERAS, synthesize_score


class TestScoreSynth(unittest.TestCase):
    def test_determinism_sample_count_and_distinct_era_centroids(self):
        spec = {
            "segments": [
                {"beatId": "B1", "track": "synth:ancient", "fromSec": 0.0, "toSec": 4.0, "crossfadeSec": 0.5, "gainDb": 0},
                {"beatId": "B2", "track": "synth:ink", "fromSec": 4.0, "toSec": 8.0, "crossfadeSec": 0.5, "gainDb": 0},
                {"beatId": "B3", "track": "synth:chiptune", "fromSec": 8.0, "toSec": 12.0, "crossfadeSec": 0.5, "gainDb": 0},
                {"beatId": "B4", "track": "synth:finale", "fromSec": 12.0, "toSec": 16.0, "crossfadeSec": 0.5, "gainDb": 0},
            ]
        }
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            wav_a = tmp_dir / "a.wav"
            wav_b = tmp_dir / "b.wav"
            meta_a = tmp_dir / "a.json"
            meta_b = tmp_dir / "b.json"

            m1 = synthesize_score(spec, total_frames=480, fps=30, out_wav=wav_a, meta_out=meta_a)
            m2 = synthesize_score(spec, total_frames=480, fps=30, out_wav=wav_b, meta_out=meta_b)

            self.assertEqual(m1["sha256"], m2["sha256"])
            self.assertEqual(wav_a.read_bytes(), wav_b.read_bytes())
            self.assertEqual(len(m1["segments"]), 4)

            with wave.open(str(wav_a), "rb") as wf:
                self.assertEqual(wf.getnchannels(), 2)
                self.assertEqual(wf.getframerate(), SR)
                self.assertEqual(wf.getnframes(), 480 * (SR // 30))
                pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype="<i2").reshape(-1, 2)
                self.assertGreater(np.max(np.abs(pcm)), 1500)
                self.assertLessEqual(np.max(np.abs(pcm)), 32767)

            centroids = [s["spectralCentroidHz"] for s in m1["segments"]]
            # Chiptune pulse wave must be significantly brighter than ancient plucked bone harp
            self.assertGreater(centroids[2], centroids[0] * 1.4)
            for seg in m1["segments"]:
                self.assertGreater(seg["rmsDb"], -35.0)

    def test_all_era_presets_render_and_unknown_fails_fast(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            segments = [
                {"beatId": f"B{i+1}", "track": f"synth:{era}", "fromSec": i * 2.0, "toSec": (i + 1) * 2.0, "crossfadeSec": 0.4}
                for i, era in enumerate(sorted(VALID_ERAS))
            ]
            total_frames = len(segments) * 60
            out = tmp_dir / "all.wav"
            meta = synthesize_score({"segments": segments}, total_frames=total_frames, fps=30, out_wav=out, meta_out=tmp_dir / "all.json")
            self.assertEqual(len(meta["segments"]), len(VALID_ERAS))
            with self.assertRaises(ValueError):
                synthesize_score(
                    {"segments": [{"beatId": "B1", "track": "synth:nonexistent_era", "fromSec": 0.0, "toSec": 2.0}]},
                    total_frames=60,
                    fps=30,
                    out_wav=tmp_dir / "bad.wav",
                )

    def test_final_segment_resolves_to_natural_cadence_decay_at_12s_and_18s(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            for final_track in ("synth:finale", "synth:sizzle"):
                for total_sec, third_from in ((12.0, 8.0), (18.0, 12.0)):
                    spec = {
                        "segments": [
                            {"beatId": "B1", "track": "synth:woodblock", "fromSec": 0.0, "toSec": third_from * 0.5, "crossfadeSec": 0.5},
                            {"beatId": "B2", "track": "synth:ink", "fromSec": third_from * 0.5, "toSec": third_from, "crossfadeSec": 0.5},
                            {"beatId": "B3", "track": final_track, "fromSec": third_from, "toSec": total_sec, "crossfadeSec": 0.5},
                        ]
                    }
                    wav_path = tmp_dir / f"cad_{final_track.split(':')[1]}_{int(total_sec)}.wav"
                    synthesize_score(spec, total_frames=int(total_sec * 30), fps=30, out_wav=wav_path)
                    with wave.open(str(wav_path), "rb") as wf:
                        pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype="<i2").reshape(-1, 2).astype(np.float64) / 32767.0
                    mono = pcm.mean(axis=1)
                    body_rms = float(np.sqrt(np.mean(mono[int((third_from + 0.4) * SR) : int((total_sec - 1.5) * SR)] ** 2)))
                    tail_mid_rms = float(np.sqrt(np.mean(mono[int((total_sec - 1.0) * SR) : int((total_sec - 0.5) * SR)] ** 2)))
                    tail_end_rms = float(np.sqrt(np.mean(mono[int((total_sec - 0.22) * SR) :] ** 2)))
                    self.assertGreater(tail_mid_rms, 0.018, f"expected audible sustained tonic ring at T-0.75s for {final_track} {total_sec}s")
                    self.assertGreater(body_rms, tail_mid_rms * 1.15, f"expected decay into cadence tail for {final_track} {total_sec}s")
                    self.assertGreater(tail_mid_rms, tail_end_rms * 2.5, f"expected smooth tail release to silence for {final_track} {total_sec}s")
                    self.assertLess(float(np.max(np.abs(mono[-int(0.05 * SR) :]))), 0.015, "final 50ms must settle cleanly without abrupt cutoff")


if __name__ == "__main__":
    unittest.main()
