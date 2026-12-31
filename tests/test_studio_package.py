from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "studio" / "package.py"


def run(command: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(command, check=True, capture_output=True, text=True, encoding="utf-8", errors="replace")


def probe(path: Path, *args: str) -> dict:
    return json.loads(run(["ffprobe", "-v", "error", *args, "-of", "json", str(path)]).stdout)


class StudioPackageTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory(prefix="a2v-package-")
        self.root = Path(self.temp.name)
        self.project = self.root / "lesson"
        self.project.mkdir()
        (self.project / "practice").mkdir()
        (self.project / "practice" / "exercise.md").write_text("Try the next step.\n", encoding="utf-8")
        self.source = self.root / "source.mp4"
        run(
            [
                "ffmpeg",
                "-nostdin",
                "-v",
                "error",
                "-y",
                "-f",
                "lavfi",
                "-i",
                "color=c=0x20342e:s=1920x1080:r=30:d=2",
                "-f",
                "lavfi",
                "-i",
                "sine=frequency=440:sample_rate=48000:duration=2",
                "-map",
                "0:v:0",
                "-map",
                "1:a:0",
                "-c:v",
                "libx264",
                "-preset",
                "ultrafast",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "aac",
                "-ar",
                "48000",
                "-shortest",
                str(self.source),
            ]
        )
        self.cover = self.root / "cover.png"
        run(
            [
                "ffmpeg",
                "-nostdin",
                "-v",
                "error",
                "-y",
                "-f",
                "lavfi",
                "-i",
                "color=c=0xd97757:s=640x360",
                "-frames:v",
                "1",
                str(self.cover),
            ]
        )
        self.timeline = self.root / "timeline.json"
        self.timeline.write_text(
            json.dumps(
                {
                    "fps": 30,
                    "totalFrames": 60,
                    "beats": [
                        {"id": "intro", "from": 1, "to": 30},
                        {"id": "finish", "from": 31, "to": 60},
                    ],
                }
            ),
            encoding="utf-8",
        )
        self.english = self.root / "english.srt"
        self.english.write_text("1\n00:00:00,000 --> 00:00:01,000\nPick four colors.\n", encoding="utf-8")
        self.bilingual = self.root / "bilingual.srt"
        self.bilingual.write_text(
            "1\n00:00:00,000 --> 00:00:01,000\nPick four colors.\n提取四种颜色。\n", encoding="utf-8"
        )
        self.spec = self.root / "spec.json"
        self.spec.write_text(
            json.dumps(
                {
                    "slug": "demo-class",
                    "mp4": str(self.source),
                    "timeline": str(self.timeline),
                    "english": str(self.english),
                    "bilingual": str(self.bilingual),
                    "cover": str(self.cover),
                    "title": "Demo Class",
                    "chapters": [
                        {"beat": "intro", "title": "看源头"},
                        {"beat": "finish", "title": "导出调色板"},
                    ],
                    "practice": ["practice/exercise.md"],
                }
            ),
            encoding="utf-8",
        )

    def tearDown(self) -> None:
        self.temp.cleanup()

    def package(self, out: Path, spec: Path | None = None) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [sys.executable, str(SCRIPT), "--project", str(self.project), "--spec", str(spec or self.spec), "--out", str(out)],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )

    def test_builds_remux_chapters_cover_practice_and_hash_manifest(self) -> None:
        out = self.root / "deliverable"
        result = self.package(out)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(
            {path.name for path in out.iterdir()},
            {"demo-class.mp4", "demo-class.en.srt", "demo-class.bilingual.srt", "cover.jpg", "chapters.txt", "demo-class-practice.zip", "package.json"},
        )
        chapters = probe(out / "demo-class.mp4", "-show_chapters")["chapters"]
        self.assertEqual(len(chapters), 2)
        self.assertEqual(chapters[0]["tags"]["title"], "看源头")
        self.assertAlmostEqual(float(chapters[0]["start_time"]), 0.0, places=3)
        self.assertAlmostEqual(float(chapters[0]["end_time"]), 1.0, places=3)
        self.assertAlmostEqual(float(chapters[1]["start_time"]), 1.0, places=3)
        self.assertAlmostEqual(float(chapters[1]["end_time"]), 2.0, places=3)
        manifest_chapters = json.loads((out / "package.json").read_text(encoding="utf-8"))["chapters"]
        self.assertEqual([(c["start"], c["end"]) for c in manifest_chapters], [(1, 30), (31, 60)])
        chapter_text = (out / "chapters.txt").read_text(encoding="utf-8")
        self.assertIn("START=0\nEND=30", chapter_text)
        self.assertIn("START=30\nEND=60", chapter_text)
        cover = probe(out / "cover.jpg", "-select_streams", "v:0", "-show_streams")["streams"][0]
        self.assertEqual((cover["width"], cover["height"]), (1920, 1080))
        with ZipFile(out / "demo-class-practice.zip") as archive:
            self.assertEqual(archive.namelist(), ["exercise.md"])
            self.assertEqual(archive.read("exercise.md").replace(b"\r\n", b"\n"), b"Try the next step.\n")
        manifest = json.loads((out / "package.json").read_text(encoding="utf-8"))
        self.assertTrue(manifest["passed"])
        self.assertEqual(manifest["video"]["fps"], "30/1")
        self.assertEqual(manifest["video"]["videoPackets"], 60)
        self.assertGreater(manifest["video"]["audioPackets"], 0)
        for name, record in manifest["files"].items():
            self.assertEqual(record["sha256"], hashlib.sha256((out / name).read_bytes()).hexdigest())

    def test_refuses_existing_output(self) -> None:
        out = self.root / "already-there"
        out.mkdir()
        result = self.package(out)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("must be new", result.stderr)

    def test_refuses_practice_escape(self) -> None:
        spec = self.root / "bad.json"
        data = json.loads(self.spec.read_text(encoding="utf-8"))
        data["practice"] = ["../escape.txt"]
        spec.write_text(json.dumps(data), encoding="utf-8")
        result = self.package(self.root / "bad-out", spec)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("unsafe practice path", result.stderr)

    def test_remux_preserves_packet_hashes_for_copied_source(self) -> None:
        altered = self.root / "altered.mp4"
        shutil.copyfile(self.source, altered)
        data = json.loads(self.spec.read_text(encoding="utf-8"))
        data["mp4"] = str(altered)
        spec = self.root / "altered-spec.json"
        spec.write_text(json.dumps(data), encoding="utf-8")
        result = self.package(self.root / "altered-out", spec)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("hash-equal-remux", (self.root / "altered-out" / "package.json").read_text(encoding="utf-8"))

    def test_remux_accepts_only_first_frame_chapter_start(self) -> None:
        spec = self.root / "late-chapter.json"
        data = json.loads(self.spec.read_text(encoding="utf-8"))
        data["chapters"] = [{"beat": "finish", "title": "Late"}]
        spec.write_text(json.dumps(data), encoding="utf-8")
        result = self.package(self.root / "late-out", spec)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("first chapter must start at frame 1", result.stderr)

    def test_rejects_zero_audio_packets(self) -> None:
        silent = self.root / "silent.mp4"
        run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(self.source), "-map", "0:v:0", "-c:v", "copy", "-an", str(silent)])
        spec = self.root / "silent.json"
        data = json.loads(self.spec.read_text(encoding="utf-8"))
        data["mp4"] = str(silent)
        spec.write_text(json.dumps(data), encoding="utf-8")
        result = self.package(self.root / "silent-out", spec)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("packet streams must both be non-empty", result.stderr)

    def test_rejects_zero_video_packets(self) -> None:
        silent_video = self.root / "silent-video.mp4"
        run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(self.source), "-map", "0:a:0", "-c:a", "copy", "-vn", str(silent_video)])
        spec = self.root / "silent-video.json"
        data = json.loads(self.spec.read_text(encoding="utf-8"))
        data["mp4"] = str(silent_video)
        spec.write_text(json.dumps(data), encoding="utf-8")
        result = self.package(self.root / "silent-video-out", spec)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("packet streams must both be non-empty", result.stderr)


if __name__ == "__main__":
    unittest.main()
