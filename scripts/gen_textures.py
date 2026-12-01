"""Generate deterministic tileable textures into template/public/textures/."""
import hashlib
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TEX_DIR = ROOT / 'template' / 'public' / 'textures'
TEX_DIR.mkdir(parents=True, exist_ok=True)


def make_tileable_value_noise(size: int, freq: int, rng: np.random.Generator) -> np.ndarray:
    grid = rng.uniform(0.0, 1.0, (freq, freq))
    xs = np.linspace(0, freq, size, endpoint=False)
    ys = np.linspace(0, freq, size, endpoint=False)
    x0 = np.floor(xs).astype(int) % freq
    y0 = np.floor(ys).astype(int) % freq
    x1 = (x0 + 1) % freq
    y1 = (y0 + 1) % freq
    fx = (xs - np.floor(xs))[None, :]
    fy = (ys - np.floor(ys))[:, None]
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)

    c00 = grid[y0[:, None], x0[None, :]]
    c10 = grid[y0[:, None], x1[None, :]]
    c01 = grid[y1[:, None], x0[None, :]]
    c11 = grid[y1[:, None], x1[None, :]]
    return (c00 * (1 - ux) + c10 * ux) * (1 - uy) + (c01 * (1 - ux) + c11 * ux) * uy


def make_sand_grain() -> Path:
    rng = np.random.default_rng(20261130)
    size = 512
    base = rng.normal(0.0, 1.0, (size, size))
    clump = 0.55 * base + 0.25 * np.roll(base, 1, axis=0) + 0.20 * np.roll(base, 1, axis=1)
    clump = (clump - clump.min()) / (clump.max() - clump.min() + 1e-8)

    rgba = np.zeros((size, size, 4), dtype=np.uint8)
    dark_mask = clump < 0.42
    light_mask = clump > 0.62
    rgba[dark_mask, :3] = [36, 23, 12]
    rgba[dark_mask, 3] = np.clip((0.42 - clump[dark_mask]) / 0.42 * 210 + 40, 0, 240).astype(np.uint8)
    rgba[light_mask, :3] = [255, 235, 185]
    rgba[light_mask, 3] = np.clip((clump[light_mask] - 0.62) / 0.38 * 190 + 35, 0, 220).astype(np.uint8)
    mid_mask = ~(dark_mask | light_mask)
    rgba[mid_mask, :3] = [92, 62, 34]
    rgba[mid_mask, 3] = rng.integers(72, 128, size=np.count_nonzero(mid_mask), dtype=np.uint8)

    out = TEX_DIR / 'sand_grain.png'
    Image.fromarray(rgba, mode='RGBA').save(out, optimize=False)
    return out


def make_sand_thickness() -> Path:
    rng = np.random.default_rng(771234)
    n1 = make_tileable_value_noise(1280, 4, rng)[:720, :]
    n2 = make_tileable_value_noise(1280, 8, rng)[:720, :]
    n3 = make_tileable_value_noise(1280, 16, rng)[:720, :]
    noise = 0.55 * n1 + 0.30 * n2 + 0.15 * n3
    noise = (noise - noise.min()) / (noise.max() - noise.min() + 1e-8)

    yy, xx = np.mgrid[0:720, 0:1280]
    rad = np.sqrt(((xx - 640) / 640.0) ** 2 + ((yy - 340) / 380.0) ** 2)
    radial = np.clip(1.0 - 0.35 * rad, 0.45, 1.0)
    val = np.clip((0.35 + 0.65 * noise) * radial * 255.0, 45, 245).astype(np.uint8)

    out = TEX_DIR / 'sand_thickness.png'
    Image.fromarray(val, mode='L').save(out, optimize=False)
    return out


def make_sand_speckle() -> Path:
    rng = np.random.default_rng(994321)
    size = 512
    fine = rng.uniform(0.0, 1.0, (size, size))
    coarse = make_tileable_value_noise(size, 32, rng)
    score = 0.65 * fine + 0.35 * coarse
    alpha = np.where(score > 0.48, 255, np.where(score > 0.38, 120, 0)).astype(np.uint8)
    rgba = np.full((size, size, 4), 255, dtype=np.uint8)
    rgba[..., 3] = alpha

    out = TEX_DIR / 'sand_speckle.png'
    Image.fromarray(rgba, mode='RGBA').save(out, optimize=False)
    return out


def make_dust() -> Path:
    rng = np.random.default_rng(20261201)
    size = 512
    fine = rng.uniform(0.0, 1.0, (size, size))
    soft = make_tileable_value_noise(size, 16, rng)
    alpha = np.where(fine > 0.94, rng.integers(50, 130, (size, size)), (soft * 26).astype(np.uint8))
    rgba = np.full((size, size, 4), 245, dtype=np.uint8)
    rgba[..., 2] = 236
    rgba[..., 3] = np.clip(alpha, 0, 140).astype(np.uint8)

    out = TEX_DIR / 'dust.png'
    Image.fromarray(rgba, mode='RGBA').save(out, optimize=False)
    return out


def make_rice_paper() -> Path:
    rng = np.random.default_rng(20261202)
    size = 512
    n1 = make_tileable_value_noise(size, 8, rng)
    n2 = make_tileable_value_noise(size, 32, rng)
    h_fiber = make_tileable_value_noise(size, 4, rng) * 0.6 + np.roll(n2, 3, axis=1) * 0.4
    score = 0.45 * n1 + 0.30 * n2 + 0.25 * h_fiber
    score = (score - score.min()) / (score.max() - score.min() + 1e-8)

    rgba = np.zeros((size, size, 4), dtype=np.uint8)
    rgba[..., 0] = 180
    rgba[..., 1] = 165
    rgba[..., 2] = 138
    rgba[..., 3] = np.clip((1.0 - score) * 52, 6, 60).astype(np.uint8)

    out = TEX_DIR / 'rice_paper.png'
    Image.fromarray(rgba, mode='RGBA').save(out, optimize=False)
    return out


def make_newsprint() -> Path:
    rng = np.random.default_rng(20261203)
    size = 512
    grain = rng.uniform(0.0, 1.0, (size, size))
    fib = make_tileable_value_noise(size, 24, rng)
    score = 0.65 * grain + 0.35 * fib

    rgba = np.zeros((size, size, 4), dtype=np.uint8)
    dark = score < 0.35
    rgba[dark, :3] = [38, 34, 28]
    rgba[dark, 3] = np.clip((0.35 - score[dark]) / 0.35 * 62, 4, 62).astype(np.uint8)
    light = score > 0.72
    rgba[light, :3] = [255, 252, 245]
    rgba[light, 3] = np.clip((score[light] - 0.72) / 0.28 * 48, 4, 48).astype(np.uint8)

    out = TEX_DIR / 'newsprint.png'
    Image.fromarray(rgba, mode='RGBA').save(out, optimize=False)
    return out


def main() -> None:
    files = [
        make_sand_grain(),
        make_sand_thickness(),
        make_sand_speckle(),
        make_dust(),
        make_rice_paper(),
        make_newsprint(),
    ]
    for f in files:
        h = hashlib.sha256(f.read_bytes()).hexdigest()[:16]
        img = Image.open(f)
        print(f'{f.name}: {img.size[0]}x{img.size[1]} {img.mode} sha256={h}')


if __name__ == '__main__':
    main()
