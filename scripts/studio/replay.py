"""Store a studio replay bundle without derived image sequences or the duplicate mix."""

import argparse
import json
import os
import re
import shutil
import stat
import sys
import unicodedata
from pathlib import Path
from zipfile import BadZipFile, ZIP_DEFLATED, ZipFile, ZipInfo


_RESERVED = re.compile(r"^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)", re.I)
_BLOCK = 1024 * 1024


class ReplayError(ValueError):
    pass


def _plain(path: Path):
    info = path.lstat()
    if stat.S_ISLNK(info.st_mode) or getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
        raise ReplayError(f"links and reparse points are not allowed: {path}")
    if stat.S_ISREG(info.st_mode):
        if info.st_nlink != 1:
            raise ReplayError(f"hard-linked file: {path}")
    elif not stat.S_ISDIR(info.st_mode):
        raise ReplayError(f"special file: {path}")
    return info


def _path(name, *, new=False):
    # Do not resolve a symlink before checking the original components.
    path = Path(os.path.abspath(name))
    for parent in reversed(path.parents):
        _plain(parent)
    try:
        _plain(path)
    except FileNotFoundError as exc:
        if not new:
            raise ReplayError(f"missing path: {path}") from exc
    else:
        if new:
            raise ReplayError(f"output must be new: {path}")
    return path


def _parts(name):
    parts = tuple(name.split("/"))
    for part in parts:
        if not part or part.endswith((".", " ")) or re.search(r'[\x00-\x1f\\:<>"|?*]', part) or _RESERVED.match(part):
            raise ReplayError(f"unsafe archive path: {name!r}")
    return parts


def _key(parts):
    return tuple(unicodedata.normalize("NFC", p).casefold() for p in parts)


def _frames(spec):
    if not isinstance(spec, dict) or not isinstance(spec.get("frames"), list):
        raise ReplayError("expected a frames list")
    frames = set()
    for name in spec["frames"]:
        if not isinstance(name, str) or not re.fullmatch(r"user-assets/[^/]+\.[A-Za-z0-9]+\.frames", name):
            raise ReplayError(f"expected a direct user-assets video frame directory: {name!r}")
        parts = ("public", *_parts(name))
        if parts in frames:
            raise ReplayError(f"duplicate frame directory: {name}")
        frames.add(parts)
    return frames


def _members(root, excluded):
    found = set()
    seen = set()

    def visit(folder, prefix):
        for path in sorted(folder.iterdir(), key=lambda p: p.name):
            parts = (*prefix, *_parts(path.name))
            alias = _key(parts)
            if alias in seen:
                raise ReplayError(f"aliased source name: {path}")
            seen.add(alias)
            is_dir = stat.S_ISDIR(_plain(path).st_mode)
            if parts in excluded:
                if not is_dir:
                    raise ReplayError(f"expected frame directory: {path}")
                for frame in path.iterdir():
                    if not stat.S_ISREG(_plain(frame).st_mode) or not re.fullmatch(r"[1-9]\d*\.png", frame.name):
                        raise ReplayError(f"expected only numbered PNG files: {frame}")
                found.add(parts)
            elif parts == ("public", "audio.wav"):
                if is_dir:
                    raise ReplayError("expected an audio file")
            else:
                yield path, "/".join(parts), is_dir
                if is_dir:
                    yield from visit(path, parts)

    yield from visit(root, ())
    if found != excluded:
        raise ReplayError(f"missing path: {excluded - found}")


def pack(bundle_dir, archive, spec_file):
    root, target = _path(bundle_dir), _path(archive, new=True)
    if root in target.parents or not root.is_dir():
        raise ReplayError("invalid bundle or archive destination")
    excluded = _frames(json.loads(_path(spec_file).read_text(encoding="utf-8")))
    entries = list(_members(root, excluded))
    with ZipFile(target, "x", compression=ZIP_DEFLATED) as output:
        for path, name, directory in entries:
            info = ZipInfo(name + ("/" if directory else ""), (1980, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.create_system = 0
            info.external_attr = (0o40755 << 16 | 0x10) if directory else 0o100644 << 16
            if directory:
                output.writestr(info, b"")
            else:
                with path.open("rb") as src, output.open(info, "w", force_zip64=True) as dst:
                    shutil.copyfileobj(src, dst, _BLOCK)
    return target


def _validated(entries):
    paths = {}
    records = []
    for item in entries:
        if item.orig_filename != item.filename:
            raise ReplayError("unexpected ZIP name")
        name = item.filename.removesuffix("/")
        parts = _parts(name)
        alias = _key(parts)
        if alias in paths:
            raise ReplayError(f"duplicate or aliased path: {name}")
        file_type = stat.S_IFMT(item.external_attr >> 16)
        if file_type not in (0, stat.S_IFDIR if item.is_dir() else stat.S_IFREG) or item.external_attr & 0x400:
            raise ReplayError(f"ZIP links or special files are not allowed: {name}")
        paths[alias] = (parts, item.is_dir())
        records.append((item, parts))
    for alias, (parts, _) in paths.items():
        for i in range(1, len(parts)):
            if paths.get(alias[:i]) != (parts[:i], True):
                raise ReplayError(f"missing or conflicting parent directory: {parts[:i]}")
    return records


def unpack(archive, destination):
    source, target = _path(archive), _path(destination, new=True)
    try:
        with ZipFile(source) as bundle:
            entries = _validated(bundle.infolist())
            if bundle.testzip() is not None:
                raise ReplayError("ZIP checksum failed")
            target.mkdir()
            for item, parts in entries:
                path = target.joinpath(*parts)
                if item.is_dir():
                    path.mkdir()
                else:
                    with bundle.open(item) as src, path.open("xb") as dst:
                        shutil.copyfileobj(src, dst, _BLOCK)
    except BadZipFile as exc:
        raise ReplayError(f"damaged ZIP: {source}") from exc
    return target


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    create = commands.add_parser("pack")
    create.add_argument("bundle")
    create.add_argument("archive")
    create.add_argument("spec")
    restore = commands.add_parser("unpack")
    restore.add_argument("archive")
    restore.add_argument("destination")
    args = parser.parse_args()
    if args.action == "pack":
        pack(args.bundle, args.archive, args.spec)
    else:
        unpack(args.archive, args.destination)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, BadZipFile) as exc:
        sys.exit(f"studio replay: {exc}")
