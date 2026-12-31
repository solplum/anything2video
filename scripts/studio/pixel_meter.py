"""Compare visible glyphs and the protected face against the final decoded movie."""

import argparse
from functools import lru_cache
import json
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image, ImageColor


def box(region):
    return (region["x"], region["y"], region["width"], region["height"])


def decode(video, start, count, filters, shape):
    mode = "gray" if len(shape) == 2 else "rgb24"
    args = ["ffmpeg", "-nostdin", "-loglevel", "error", "-ss", f"{(start - 1) / 30:.9f}",
            "-i", str(video), "-map", "0:v:0", "-frames:v", str(count), "-filter_threads", "2",
            "-vf", filters, "-pix_fmt", mode, "-f", "rawvideo", "-"]
    size = int(np.prod(shape))
    with subprocess.Popen(args, stdout=subprocess.PIPE) as process:
        try:
            for _ in range(count):
                raw = process.stdout.read(size)
                if len(raw) != size:
                    raise ValueError(f"Short decoded frame in {video}")
                yield np.frombuffer(raw, np.uint8).reshape(shape)
        finally:
            process.stdout.close()
        if process.wait():
            raise ValueError(f"Cannot decode {video}")


def matte(file, layout, colors):
    x, y, w, h = box(layout["overlay"])
    image = np.asarray(Image.open(file).convert("RGB"))
    full = image[:, :, 0] > 140
    mask = image[y:y+h, x:x+w]
    if full.sum() != (mask[:, :, 0] > 140).sum():
        raise ValueError("Caption extends beyond the safe area")
    a, b, c, d = box(layout["face"])
    if np.any(image[b:b+d, a:a+c] != image[0, 0]):
        raise ValueError("Caption matte affects the protected face")
    red, green, blue = mask.transpose(2, 0, 1)
    def ink(name):
        r, g, b = ImageColor.getrgb(colors[name])
        return (red == r) & (green == g) & (blue == b)

    gold = ink("gold")
    letters = (red > 191) & (blue > 204)
    translated = ink("translation")
    rows = np.flatnonzero(translated.any(axis=1))
    if not len(rows):
        raise ValueError("No translated pixels")
    bottom = max(0, rows[0]-2)
    if not np.any((letters | gold)[:bottom]):
        raise ValueError("No English pixels")
    en = np.nonzero(letters[:bottom])
    zh = np.nonzero(letters[bottom:])
    hot = np.nonzero(gold)
    line = None
    if hot[0].size:
        underline = np.flatnonzero(gold[hot[0][-1]])
        left, right = int(underline[0]), int(underline[-1])
        line = (int(hot[0][-1])-1, left, right+1)
    return en, (zh[0]+bottom, zh[1]), hot, line


def match_frame(frame, reference):
    en, zh, gold, line = reference
    scores = []
    for points in (en, zh):
        if len(points[0]):
            rgb = frame[points]
            scores.append(float(np.mean((rgb[:, 1] > 145) & (rgb[:, 2] > 150))))
        else:
            scores.append(1.0)
    if line is not None:
        rgb = frame[gold]
        scores.append(float(np.mean((rgb[:, 0] > 180) & (rgb[:, 1] > 114) & (rgb[:, 2] < 147))))
        y, left, right = line
        strip = frame[y-1:y+2, left:right]
        scores.append(float(np.mean(((strip[:, :, 0] > 170) & (strip[:, :, 2] < 151)).any(axis=0))))
    else:
        r, g, b = frame.transpose(2, 0, 1)
        amber = (r > 188) & (g > 115) & (b < 120)
        scores.append(float(not (amber[:, :-2] & amber[:, 1:-1] & amber[:, 2:]).any()))
        scores.append(1.0)
    return scores


def captions(video, spec):
    x, y, w, h = box(spec["layout"]["overlay"])
    ranges = spec["ranges"]
    frames = decode(video, 1, spec["total"], f"crop={w}:{h}:{x}:{y}", (h, w, 3))

    @lru_cache(maxsize=8)
    def read(number):
        return matte(Path(spec["matte"]) / f"{number}.png", spec["layout"], spec["colors"])

    slot = rendered = active = 0
    minima = [1.0] * 4
    mismatches = []
    for n, frame in enumerate(frames, 1):
        while slot < len(ranges) and n > ranges[slot]["to"]:
            slot += 1
        if slot >= len(ranges) or n < ranges[slot]["from"]:
            continue
        expected = ranges[slot]
        ref = read(expected["reference"])
        if bool(expected.get("word")) != bool(ref[-1]):
            raise ValueError(f"Word and browser reference disagree at frame {n}")
        values = match_frame(frame, ref)
        minima = list(map(min, minima, values))
        rendered += 1
        active += int("word" in expected)
        if min(values) < .82:
            mismatches.append(n)
    return {"captionFrames": rendered, "activeFrames": active, "pauseFrames": rendered-active,
            "words": sum("word" in r for r in ranges),
            "minimumPixelRecall": dict(zip(("english", "translation", "gold", "underline"),
                                           (round(s, 4) for s in minima))),
            "incorrectFrames": len(mismatches), "firstErrors": mismatches[:15],
            "passed": bool(active) and not mismatches}


def face(video, view, layout):
    x, y, w, h = box(layout["face"])
    dx, dy, z = view["transform"]
    if view["pip"]:
        x, y, w, h = [int(round(k/2))*2 for k in (dx+x*z, dy+y*z, w*z, h*z)]
    count = view["to"] - view["from"] + 1
    actual = decode(video, view["from"], count, f"crop={w}:{h}:{x}:{y}", (h, w))
    original = decode(view["source"], view["sourceFrame"], count, "scale=1920:1080", (1080, 1920))
    peak = tile_peak = 0.0
    tile = 12 if view["pip"] else 32
    failures = []
    affine = (1/z, 0, (x-dx)/z, 0, 1/z, (y-dy)/z)
    for n, (product, source) in enumerate(zip(actual, original, strict=True), view["from"]):
        expected = Image.fromarray(source).transform((w, h), Image.Transform.AFFINE, affine, Image.Resampling.BILINEAR)
        delta = np.abs(product.astype(np.int16) - np.asarray(expected))
        cells = delta[:h//tile*tile, :w//tile*tile].reshape(h//tile, tile, w//tile, tile)
        entire, patch = float(delta.mean()), float(cells.mean(axis=(1, 3)).max())
        peak = max(peak, entire)
        tile_peak = max(tile_peak, patch)
        if entire > 9 or patch > 38:
            failures.append(n)
    return {"shot": view["id"], "frames": count, "area": [x, y, w, h],
            "maxLumaError": round(peak, 3), "maxTileError": round(tile_peak, 3),
            "mismatches": len(failures), "firstErrors": failures[:10], "passed": not failures}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--spec", required=True, type=Path)
    parser.add_argument("--video", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    spec = json.loads(args.spec.read_bytes())
    subs = captions(args.video, spec)
    faces = [face(args.video, view, spec["layout"]) for view in spec["views"]]
    result = {"passed": subs["passed"] and all(v["passed"] for v in faces),
              "decodedFrames": spec["total"], "captions": subs, "faces": faces}
    args.out.write_text(json.dumps(result, ensure_ascii=False, indent=2)+"\n", "utf-8")
    print("[pixels]", json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
