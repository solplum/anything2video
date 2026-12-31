from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


FPS = 30
_SLUG = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$")


class PackageError(RuntimeError):
    pass


def _no_links(path: Path, *, allow_missing_leaf: bool = False) -> Path:
    absolute = Path(os.path.abspath(path))
    current = absolute
    while True:
        is_junction = getattr(current, "is_junction", None)
        if os.path.islink(current) or (is_junction is not None and is_junction()):
            raise PackageError(f"symlink or junction is not allowed: {current}")
        parent = current.parent
        if parent == current:
            break
        current = parent
    if not allow_missing_leaf and not absolute.exists():
        raise PackageError(f"path does not exist: {absolute}")
    return absolute.resolve(strict=False)


def _input_file(value: object, label: str) -> Path:
    if not isinstance(value, str) or not value.strip():
        raise PackageError(f"{label} must be a non-empty path")
    path = Path(value)
    if not path.is_absolute():
        raise PackageError(f"{label} must be an absolute path")
    checked = _no_links(path)
    if not checked.is_file():
        raise PackageError(f"{label} is not a file: {checked}")
    return checked


def _run(command: list[str]) -> str:
    try:
        result = subprocess.run(command, check=True, capture_output=True, text=True, encoding="utf-8", errors="replace")
    except FileNotFoundError as exc:
        raise PackageError(f"required executable is unavailable: {command[0]}") from exc
    except subprocess.CalledProcessError as exc:
        detail = (exc.stderr or exc.stdout or "command failed").strip()
        raise PackageError(f"command failed: {' '.join(command[:3])} ...\n{detail}") from exc
    return result.stdout


def _ffprobe(path: Path, *extra: str) -> dict:
    output = _run(["ffprobe", "-v", "error", *extra, "-of", "json", str(path)])
    try:
        return json.loads(output)
    except json.JSONDecodeError as exc:
        raise PackageError(f"ffprobe returned invalid JSON for {path}") from exc


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def _load_json(path: Path, label: str) -> dict:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise PackageError(f"invalid {label}: {path}") from exc
    if not isinstance(value, dict):
        raise PackageError(f"{label} must be an object")
    return value


def _timeline(path: Path) -> tuple[int, list[dict[str, int | str]]]:
    timeline = _load_json(path, "timeline")
    if timeline.get("fps") != FPS or not isinstance(timeline.get("totalFrames"), int):
        raise PackageError("timeline must declare fps=30 and integer totalFrames")
    total = timeline["totalFrames"]
    if total < 1:
        raise PackageError("timeline.totalFrames must be positive")
    beats = timeline.get("beats")
    if not isinstance(beats, list) or not beats:
        raise PackageError("timeline.beats must be a non-empty array")
    expected = 1
    normalized: list[dict[str, int | str]] = []
    ids: set[str] = set()
    for beat in beats:
        if not isinstance(beat, dict):
            raise PackageError("timeline.beats contains a non-object")
        beat_id = beat.get("id")
        start, end = beat.get("from"), beat.get("to")
        if not isinstance(beat_id, str) or not beat_id or beat_id in ids:
            raise PackageError("timeline beat ids must be unique non-empty strings")
        if not isinstance(start, int) or not isinstance(end, int) or start != expected or end < start:
            raise PackageError("timeline beats must cover contiguous 1-based frame ranges")
        if end > total:
            raise PackageError("timeline beat exceeds totalFrames")
        ids.add(beat_id)
        normalized.append({"id": beat_id, "from": start, "to": end})
        expected = end + 1
    if expected != total + 1:
        raise PackageError("timeline beats do not cover totalFrames")
    return total, normalized


def _chapters(spec: object, beats: list[dict[str, int | str]], total: int) -> list[dict[str, int | str]]:
    if not isinstance(spec, list):
        raise PackageError("chapters must be an array")
    by_id = {str(beat["id"]): beat for beat in beats}
    seen: set[str] = set()
    selected: list[dict[str, int | str]] = []
    previous = 0
    for item in spec:
        if not isinstance(item, dict):
            raise PackageError("each chapter must be an object")
        beat_id, title = item.get("beat"), item.get("title")
        if not isinstance(beat_id, str) or beat_id not in by_id or beat_id in seen:
            raise PackageError(f"unknown or duplicate chapter beat: {beat_id!r}")
        if not isinstance(title, str) or not title.strip() or any(c in title for c in "\r\n"):
            raise PackageError(f"chapter title must be one non-empty line: {beat_id}")
        beat = by_id[beat_id]
        start = int(beat["from"])
        if start <= previous:
            raise PackageError("chapters must follow timeline order")
        seen.add(beat_id)
        selected.append({"beat": beat_id, "title": title, "start": start, "end": total})
        previous = start
    if selected and int(selected[0]["start"]) != 1:
        raise PackageError("first chapter must start at frame 1")
    for current, following in zip(selected, selected[1:]):
        current["end"] = int(following["start"]) - 1
    return selected


def _metadata_escape(value: str) -> str:
    return value.replace("\\", "\\\\").replace("=", "\\=").replace(";", "\\;").replace("#", "\\#")


def _write_chapters(path: Path, chapters: list[dict[str, int | str]], title: str) -> None:
    lines = [";FFMETADATA1", f"title={_metadata_escape(title)}", "language=eng"]
    for chapter in chapters:
        lines.extend(
            [
                "[CHAPTER]",
                "TIMEBASE=1/30",
                f"START={int(chapter['start']) - 1}",
                f"END={int(chapter['end'])}",
                f"title={_metadata_escape(str(chapter['title']))}",
            ]
        )
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def _packet_signature(path: Path, selector: str) -> list[tuple[str, str]]:
    probe = _ffprobe(
        path,
        "-select_streams",
        selector,
        "-show_packets",
        "-show_data_hash",
        "sha256",
        "-show_entries",
        "packet=size,data_hash",
    )
    packets = probe.get("packets") or []
    signature = []
    for packet in packets:
        size, data_hash = packet.get("size"), packet.get("data_hash")
        if size is None or data_hash is None:
            raise PackageError(f"ffprobe cannot expose packet hashes for {selector}")
        signature.append((str(size), str(data_hash)))
    return signature


def _stream_summary(path: Path, total_frames: int, video_packets: int, audio_packets: int) -> dict:
    probe = _ffprobe(path, "-show_streams", "-show_format")
    streams = probe.get("streams") or []
    video = next((s for s in streams if s.get("codec_type") == "video"), None)
    if video is None:
        raise PackageError("MP4 has no video stream")
    rate = video.get("avg_frame_rate") or video.get("r_frame_rate")
    if rate != "30/1":
        raise PackageError(f"video must be 30 fps, got {rate}")
    if (video.get("width"), video.get("height")) != (1920, 1080):
        raise PackageError("video must be 1920x1080")
    duration = float((probe.get("format") or {}).get("duration", video.get("duration", 0)))
    expected = total_frames / FPS
    if abs(duration - expected) > 1 / FPS + 0.02:
        raise PackageError(f"video duration {duration:.4f}s differs from timeline {expected:.4f}s")
    if video_packets != total_frames:
        raise PackageError(f"video packet count {video_packets} differs from totalFrames {total_frames}")
    return {
        "width": video["width"],
        "height": video["height"],
        "fps": rate,
        "durationSec": round(duration, 6),
        "videoPackets": video_packets,
        "audioPackets": audio_packets,
    }


def _copy_new(source: Path, destination: Path) -> None:
    if destination.exists() or destination.is_symlink():
        raise PackageError(f"refusing to overwrite output: {destination.name}")
    shutil.copyfile(source, destination)


def _cover(source: Path, destination: Path) -> None:
    _run(
        [
            "ffmpeg",
            "-nostdin",
            "-v",
            "error",
            "-i",
            str(source),
            "-frames:v",
            "1",
            "-vf",
            "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=black",
            "-q:v",
            "2",
            str(destination),
        ]
    )
    image = _ffprobe(destination, "-select_streams", "v:0", "-show_streams")
    stream = (image.get("streams") or [None])[0]
    if not stream or (stream.get("width"), stream.get("height")) != (1920, 1080):
        raise PackageError("cover must be 1920x1080")


def _practice(project: Path, values: object, destination: Path) -> dict | None:
    if values is None:
        values = []
    if not isinstance(values, list):
        raise PackageError("practice must be an array")
    files: list[tuple[str, Path]] = []
    raw_names: list[str] = []
    root = project.resolve()
    for value in values:
        if not isinstance(value, str) or not value or Path(value).is_absolute() or ":" in value or value.startswith(("/", "\\")):
            raise PackageError("practice paths must be relative")
        rel = Path(value)
        if any(part in ("", ".", "..") for part in rel.parts):
            raise PackageError(f"unsafe practice path: {value}")
        candidate = _no_links(project / rel)
        if not candidate.is_file() or not candidate.is_relative_to(root):
            raise PackageError(f"practice file is outside project or missing: {value}")
        raw_names.append(rel.as_posix())
        files.append((rel.as_posix(), candidate))
    if not files:
        return None
    if all(name.split("/", 1)[0].lower() == "practice" and "/" in name for name in raw_names):
        files = [(name.split("/", 1)[1], source) for name, source in files]
    names = [name for name, _ in files]
    if len(names) != len(set(names)):
        raise PackageError("practice paths collide after normalizing the practice prefix")
    if any(not name for name in names):
        raise PackageError("practice archive contains an empty name")
    with ZipFile(destination, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name, source in sorted(files):
            info = ZipInfo(name)
            info.date_time = (1980, 1, 1, 0, 0, 0)
            info.compress_type = ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, source.read_bytes())
    with ZipFile(destination) as archive:
        if archive.testzip() is not None or archive.namelist() != sorted(names):
            raise PackageError("practice archive failed deterministic integrity check")
    return {"files": sorted(names), "count": len(names)}


def _package(spec_path: Path, project: Path, output: Path) -> Path:
    spec = _load_json(spec_path, "package spec")
    slug = spec.get("slug")
    if not isinstance(slug, str) or not _SLUG.fullmatch(slug):
        raise PackageError("slug must match [A-Za-z0-9][A-Za-z0-9_-]{0,79}")
    if not project.is_dir():
        raise PackageError(f"project is not a directory: {project}")
    project = _no_links(project)
    if output.exists() or output.is_symlink():
        raise PackageError(f"output directory must be new: {output}")
    output = _no_links(output, allow_missing_leaf=True)
    mp4 = _input_file(spec.get("mp4"), "mp4")
    timeline_path = _input_file(spec.get("timeline"), "timeline")
    english = _input_file(spec.get("english"), "english SRT")
    bilingual = _input_file(spec.get("bilingual"), "bilingual SRT")
    cover = _input_file(spec.get("cover"), "cover")
    total, beats = _timeline(timeline_path)
    chapters = _chapters(spec.get("chapters", []), beats, total)
    title = spec.get("title", slug)
    if not isinstance(title, str) or not title.strip() or any(c in title for c in "\r\n"):
        raise PackageError("title must be one non-empty line")
    source_packets = {selector: _packet_signature(mp4, selector) for selector in ("v:0", "a:0")}
    if any(not packets for packets in source_packets.values()):
        raise PackageError("video and audio packet streams must both be non-empty")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.mkdir()
    chapters_path = output / "chapters.txt"
    _write_chapters(chapters_path, chapters, title)
    output_video = output / f"{slug}.mp4"
    _run(
        [
            "ffmpeg",
            "-nostdin",
            "-v",
            "error",
            "-i",
            str(mp4),
            "-i",
            str(chapters_path),
            "-map",
            "0:v:0",
            "-map",
            "0:a?",
            "-map_metadata",
            "1",
            "-map_chapters",
            "1",
            "-c",
            "copy",
            "-movflags",
            "+faststart",
            str(output_video),
        ]
    )
    output_packets = {selector: _packet_signature(output_video, selector) for selector in ("v:0", "a:0")}
    if any(not packets for packets in output_packets.values()):
        raise PackageError("video and audio packet streams must both be non-empty")
    for selector in ("v:0", "a:0"):
        if source_packets[selector] != output_packets[selector]:
            raise PackageError(f"packet payload changed during remux: {selector}")
    summary = _stream_summary(output_video, total, len(output_packets["v:0"]), len(output_packets["a:0"]))
    probe = _ffprobe(output_video, "-show_chapters")
    actual_chapters = probe.get("chapters") or []
    if len(actual_chapters) != len(chapters):
        raise PackageError("output chapter count does not match spec")
    for actual, expected in zip(actual_chapters, chapters):
        start = float(actual["start_time"])
        end = float(actual["end_time"])
        expected_start = (int(expected["start"]) - 1) / FPS
        expected_end = int(expected["end"]) / FPS
        if abs(start - expected_start) > 0.001 or abs(end - expected_end) > 0.001:
            raise PackageError(f"chapter timing mismatch for {expected['beat']}")
        if actual.get("tags", {}).get("title") != expected["title"]:
            raise PackageError(f"chapter title mismatch for {expected['beat']}")
    _copy_new(english, output / f"{slug}.en.srt")
    _copy_new(bilingual, output / f"{slug}.bilingual.srt")
    _cover(cover, output / "cover.jpg")
    practice = _practice(project, spec.get("practice", []), output / f"{slug}-practice.zip")
    artifacts = sorted(path for path in output.iterdir() if path.name != "package.json")
    manifest = {
        "version": 1,
        "slug": slug,
        "passed": True,
        "fps": FPS,
        "totalFrames": total,
        "chapters": [{"beat": c["beat"], "title": c["title"], "start": c["start"], "end": c["end"]} for c in chapters],
        "video": summary,
        "packetIntegrity": "hash-equal-remux",
        "practice": practice,
        "files": {path.name: {"sha256": _sha256(path), "bytes": path.stat().st_size} for path in artifacts},
    }
    (output / "package.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return output


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Create a checked studio tutorial handoff")
    parser.add_argument("--project", required=True)
    parser.add_argument("--spec", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args(argv)
    try:
        spec_path = _input_file(args.spec, "spec")
        project = Path(args.project)
        if not project.is_absolute():
            raise PackageError("project must be an absolute path")
        result = _package(spec_path, project, Path(args.out))
    except PackageError as exc:
        print(f"[studio-package] ERROR {exc}", file=sys.stderr)
        return 2
    print(f"[studio-package] PASS {result}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
