from __future__ import annotations

import hashlib
import importlib.util
import json
import os
import stat
import tempfile
import unittest
import zipfile
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "studio" / "replay.py"
SPEC = importlib.util.spec_from_file_location("studio_replay", SCRIPT)
assert SPEC and SPEC.loader
replay = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(replay)


class StudioReplayTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory(prefix="a2v-replay-")
        self.root = Path(self.temp.name)
        self.bundle = self.root / "bundle"
        public = self.bundle / "public"
        (public / "user-assets" / "presenter.mp4.frames").mkdir(parents=True)
        (public / "user-assets" / "presenter.mp4.frames" / "1.png").write_bytes(b"frame-one")
        (public / "user-assets" / "presenter.mp4.frames" / "2.png").write_bytes(b"frame-two")
        (public / "user-assets" / "presenter.mp4").write_bytes(b"video-bytes")
        (public / "fonts" / "汉字").mkdir(parents=True)
        (public / "fonts" / "汉字" / "font.js").write_text("const 字 = 1;\n", encoding="utf-8")
        (public / "empty-dir").mkdir()
        (self.bundle / "empty-root").mkdir()
        (self.bundle / "audio_mix.wav").write_bytes(b"mixed-audio")
        (public / "audio.wav").write_bytes(b"public-audio-cache")
        self.spec = self.root / "spec.json"
        self.spec.write_text(json.dumps({"frames": ["user-assets/presenter.mp4.frames"]}), encoding="utf-8")

    def tearDown(self) -> None:
        self.temp.cleanup()

    @staticmethod
    def digest(path: Path) -> str:
        return hashlib.sha256(path.read_bytes()).hexdigest()

    def test_round_trip_excludes_frames_and_audio_but_keeps_empty_dirs(self) -> None:
        archive = self.root / "one.zip"
        replay.pack(self.bundle, archive, self.spec)
        unpacked = self.root / "unpacked"
        replay.unpack(archive, unpacked)
        self.assertEqual((unpacked / "audio_mix.wav").read_bytes(), b"mixed-audio")
        self.assertEqual((unpacked / "public" / "user-assets" / "presenter.mp4").read_bytes(), b"video-bytes")
        self.assertEqual((unpacked / "public" / "fonts" / "汉字" / "font.js").read_text(encoding="utf-8"), "const 字 = 1;\n")
        self.assertTrue((unpacked / "public" / "empty-dir").is_dir())
        self.assertTrue((unpacked / "empty-root").is_dir())
        self.assertFalse((unpacked / "public" / "audio.wav").exists())
        self.assertFalse((unpacked / "public" / "user-assets" / "presenter.mp4.frames").exists())

    def test_pack_is_deterministic_and_refuses_existing_output(self) -> None:
        first = self.root / "first.zip"
        second = self.root / "second.zip"
        replay.pack(self.bundle, first, self.spec)
        replay.pack(self.bundle, second, self.spec)
        self.assertEqual(first.read_bytes(), second.read_bytes())
        with self.assertRaisesRegex(replay.ReplayError, "must be new"):
            replay.pack(self.bundle, first, self.spec)

    def test_frame_spec_rejects_missing_nested_or_bad_files(self) -> None:
        missing = self.root / "missing.json"
        missing.write_text(json.dumps({"frames": ["user-assets/missing.mp4.frames"]}), encoding="utf-8")
        with self.assertRaisesRegex(replay.ReplayError, "missing path"):
            replay.pack(self.bundle, self.root / "missing.zip", missing)
        nested = self.root / "nested.json"
        nested.write_text(json.dumps({"frames": ["user-assets/a/b.mp4.frames"]}), encoding="utf-8")
        with self.assertRaisesRegex(replay.ReplayError, "direct"):
            replay.pack(self.bundle, self.root / "nested.zip", nested)
        (self.bundle / "public" / "user-assets" / "presenter.mp4.frames" / "bad.txt").write_bytes(b"bad")
        with self.assertRaisesRegex(replay.ReplayError, "numbered PNG"):
            replay.pack(self.bundle, self.root / "bad-frame.zip", self.spec)

    def test_source_links_and_hardlinks_are_rejected(self) -> None:
        link_target = self.root / "link-target.txt"
        link_target.write_text("link target", encoding="utf-8")
        link = self.bundle / "public" / "link.txt"
        try:
            link.symlink_to(link_target)
        except (OSError, NotImplementedError):
            self.skipTest("symbolic links unavailable")
        with self.assertRaisesRegex(replay.ReplayError, "links"):
            replay.pack(self.bundle, self.root / "link.zip", self.spec)
        link.unlink()
        hard = self.bundle / "public" / "hard.txt"
        try:
            os.link(link_target, hard)
        except OSError:
            self.skipTest("hard links unavailable")
        with self.assertRaisesRegex(replay.ReplayError, "hard-linked"):
            replay.pack(self.bundle, self.root / "hard.zip", self.spec)

    def test_bundle_directory_reparse_point_and_output_ancestor_are_rejected(self) -> None:
        junction = self.root / "bundle-link"
        try:
            junction.symlink_to(self.bundle, target_is_directory=True)
        except (OSError, NotImplementedError):
            self.skipTest("directory links unavailable")
        with self.assertRaisesRegex(replay.ReplayError, "links"):
            replay.pack(junction, self.root / "junction.zip", self.spec)
        parent = self.root / "output-link"
        try:
            parent.symlink_to(self.root, target_is_directory=True)
        except (OSError, NotImplementedError):
            return
        with self.assertRaisesRegex(replay.ReplayError, "links"):
            replay.pack(self.bundle, parent / "nested.zip", self.spec)

    def _zip(self, name: str, entries: list[tuple[str, bytes, int | None]]) -> Path:
        path = self.root / name
        with zipfile.ZipFile(path, "w") as archive:
            for filename, data, mode in entries:
                info = zipfile.ZipInfo(filename)
                if mode is not None:
                    info.external_attr = mode << 16
                archive.writestr(info, data)
        return path

    def test_unpack_rejects_traversal_aliases_links_bad_zip_and_existing_target(self) -> None:
        for name in ("../escape.txt", "/absolute.txt", "C:/drive.txt", "folder//escape.txt", "a:stream"):
            archive = self._zip("bad-path.zip", [(name, b"x", None)])
            with self.assertRaises(replay.ReplayError, msg=name):
                replay.unpack(archive, self.root / "bad-out")
        archive = self._zip("alias.zip", [("A.txt", b"a", None), ("a.txt", b"b", None)])
        with self.assertRaisesRegex(replay.ReplayError, "aliased"):
            replay.unpack(archive, self.root / "alias-out")
        symlink = self._zip("symlink.zip", [("link", b"x", stat.S_IFLNK | 0o777)])
        with self.assertRaisesRegex(replay.ReplayError, "links"):
            replay.unpack(symlink, self.root / "symlink-out")
        existing = self.root / "existing"
        existing.mkdir()
        with self.assertRaisesRegex(replay.ReplayError, "must be new"):
            replay.unpack(self._zip("existing.zip", [("a", b"a", None)]), existing)
        broken = self.root / "broken.zip"
        with zipfile.ZipFile(broken, "w", compression=zipfile.ZIP_STORED) as archive:
            archive.writestr("payload", b"payload")
        content = bytearray(broken.read_bytes())
        offset = content.index(b"payload")
        content[offset] ^= 0xFF
        broken.write_bytes(content)
        target = self.root / "broken-out"
        with self.assertRaises(replay.ReplayError):
            replay.unpack(broken, target)
        self.assertFalse(target.exists())

    def test_unpack_rejects_duplicate_file_directory_and_parent_collisions(self) -> None:
        with self.assertWarnsRegex(UserWarning, "Duplicate name"):
            duplicate = self._zip("duplicate.zip", [("a", b"a", None), ("a", b"b", None)])
        with self.assertRaisesRegex(replay.ReplayError, "duplicate"):
            replay.unpack(duplicate, self.root / "duplicate-out")
        collision = self._zip("collision.zip", [("a", b"a", None), ("a/b", b"b", None)])
        with self.assertRaisesRegex(replay.ReplayError, "parent directory"):
            replay.unpack(collision, self.root / "collision-out")
        directory = self._zip("directory.zip", [("a/", b"", None), ("a", b"a", None)])
        with self.assertRaisesRegex(replay.ReplayError, "duplicate"):
            replay.unpack(directory, self.root / "directory-out")


if __name__ == "__main__":
    unittest.main()
