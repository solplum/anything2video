#!/usr/bin/env python3
"""Deterministic 30fps visual & audio tension telemetry for silhouette-cinema clips."""
import argparse
import csv
import json
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, lfilter


FPS = 30
SR = 48000
SAMPLES_PER_FRAME = SR // FPS


def _run_ffmpeg_raw(cmd: list[str]) -> bytes:
    return subprocess.check_output(cmd, stderr=subprocess.DEVNULL)


def _decode_video_frames(mp4_path: Path) -> tuple[np.ndarray, np.ndarray]:
    w_rgb, h_rgb = 480, 270
    raw_rgb = _run_ffmpeg_raw([
        "ffmpeg", "-v", "error", "-i", str(mp4_path),
        "-vf", f"fps={FPS},scale={w_rgb}:{h_rgb}",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ])
    fb_rgb = w_rgb * h_rgb * 3
    n_rgb = len(raw_rgb) // fb_rgb
    rgb = np.frombuffer(raw_rgb[:n_rgb * fb_rgb], dtype=np.uint8).reshape((n_rgb, h_rgb, w_rgb, 3)).astype(np.float32)

    w_g, h_g = 192, 108
    raw_g = _run_ffmpeg_raw([
        "ffmpeg", "-v", "error", "-i", str(mp4_path),
        "-vf", f"fps={FPS},scale={w_g}:{h_g}",
        "-f", "rawvideo", "-pix_fmt", "gray", "-",
    ])
    fb_g = w_g * h_g
    n_g = len(raw_g) // fb_g
    gray = np.frombuffer(raw_g[:n_g * fb_g], dtype=np.uint8).reshape((n_g, h_g, w_g)).astype(np.float32)

    n = min(n_rgb, n_g)
    return rgb[:n], gray[:n]


def _load_wav_mono(mp4_path: Path, wav_path: Path | None) -> np.ndarray:
    if wav_path is not None:
        with wave.open(str(wav_path), "rb") as wf:
            ch = wf.getnchannels()
            sw = wf.getsampwidth()
            sr = wf.getframerate()
            raw = wf.readframes(wf.getnframes())
        if sr != SR:
            with tempfile.TemporaryDirectory() as td:
                tmp_wav = Path(td) / "resampled.wav"
                subprocess.check_call([
                    "ffmpeg", "-v", "error", "-y", "-i", str(wav_path),
                    "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(tmp_wav),
                ])
                return _load_wav_mono(mp4_path, tmp_wav)
        if sw == 2:
            arr = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32768.0
        elif sw == 4:
            arr = np.frombuffer(raw, dtype="<i4").astype(np.float64) / 2147483648.0
        else:
            raise ValueError(f"Unsupported sample width {sw} in {wav_path}")
        if ch > 1:
            arr = arr.reshape((-1, ch)).mean(axis=1)
        return arr

    with tempfile.TemporaryDirectory() as td:
        tmp_wav = Path(td) / "extracted.wav"
        try:
            subprocess.check_call(
                [
                    "ffmpeg", "-v", "error", "-y", "-i", str(mp4_path),
                    "-map", "0:a:0", "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(tmp_wav),
                ],
                stderr=subprocess.DEVNULL,
            )
            return _load_wav_mono(mp4_path, tmp_wav)
        except subprocess.CalledProcessError:
            return np.zeros(0, dtype=np.float64)


def _block_active_ratio(arr_gray: np.ndarray, lag: int, eps: float = 2.5) -> np.ndarray:
    n, h, w = arr_gray.shape
    rows, cols = h // 12, w // 12
    sub = arr_gray[:, :rows * 12, :cols * 12]
    out = np.zeros(n, dtype=np.float64)
    if n <= lag:
        return out
    diff = np.abs(sub[lag:] - sub[:-lag])
    blocks = diff.reshape((n - lag, rows, 12, cols, 12)).mean(axis=(2, 4))
    out[lag:] = (blocks >= eps).mean(axis=(1, 2))
    return out


def _is_corner_box(box: list[float], text_id: str, width: int = 1920, height: int = 1080) -> bool:
    x0, y0, x1, y1 = box
    cx = 0.5 * (x0 + x1)
    if "quote" in text_id or "stamp" in text_id or "brief" in text_id:
        return True
    return not (width * 0.30 <= cx <= width * 0.70)


def _analyze_frame_metrics(
    rgb: np.ndarray,
    gray_192: np.ndarray,
    audio_mono: np.ndarray,
    texts: list[dict],
    meta: dict,
    start_frame: int,
    end_frame: int,
) -> tuple[list[dict], dict]:
    y_full = 0.2126 * rgb[:, :, :, 0] + 0.7152 * rgb[:, :, :, 1] + 0.0722 * rgb[:, :, :, 2]
    n_frames = y_full.shape[0]
    end_frame = min(end_frame, n_frames)

    diff_1f_all = np.zeros(n_frames, dtype=np.float64)
    diff_3f_all = np.zeros(n_frames, dtype=np.float64)
    luma_jump_all = np.zeros(n_frames, dtype=np.float64)
    mean_y_all = y_full.mean(axis=(1, 2))
    std_y_all = y_full.std(axis=(1, 2))
    std_192_all = gray_192.std(axis=(1, 2))

    if n_frames > 1:
        diff_1f_all[1:] = np.abs(y_full[1:] - y_full[:-1]).mean(axis=(1, 2))
        luma_jump_all[1:] = np.abs(mean_y_all[1:] - mean_y_all[:-1])
    if n_frames > 3:
        diff_3f_all[3:] = np.abs(y_full[3:] - y_full[:-3]).mean(axis=(1, 2))

    active_15f_all = _block_active_ratio(gray_192, lag=15, eps=2.5)
    active_1f_all = _block_active_ratio(gray_192, lag=1, eps=2.5)

    has_audio = len(audio_mono) > 0
    if has_audio:
        b_hp, a_hp = butter(4, 2000.0 / (SR * 0.5), btype="high")
        audio_hf = lfilter(b_hp, a_hp, audio_mono)
    else:
        audio_hf = np.zeros(0, dtype=np.float64)

    screen_area = 1920.0 * 1080.0
    has_explicit_corner_ids = "cornerTextIds" in meta
    corner_ids = set(meta.get("cornerTextIds", []))
    pip_win = meta.get("pipWindow")
    pip_area_pct = float(meta.get("pipAreaRatio", 0.0)) * 100.0

    rows: list[dict] = []
    for f in range(start_frame, end_frame + 1):
        idx = f - 1
        yf = y_full[idx]
        dark_ratio = float((yf < 40.0).mean())
        mid_ratio = float(((yf >= 40.0) & (yf <= 190.0)).mean())
        bright_ratio = float((yf > 190.0).mean())
        p05 = float(np.percentile(yf, 5))
        p95 = float(np.percentile(yf, 95))

        s_idx = idx * SAMPLES_PER_FRAME
        e_idx = min(len(audio_mono), (idx + 1) * SAMPLES_PER_FRAME)
        if e_idx > s_idx:
            seg_a = audio_mono[s_idx:e_idx]
            seg_hf = audio_hf[s_idx:e_idx]
            rms = float(np.sqrt(np.mean(seg_a * seg_a)))
            hf_rms = float(np.sqrt(np.mean(seg_hf * seg_hf)))
            hf_peak = float(np.max(np.abs(seg_hf)))
        else:
            rms = 0.0
            hf_rms = 0.0
            hf_peak = 0.0
        rms_dbfs = float(20.0 * np.log10(rms + 1e-12))
        hf_rms_dbfs = float(20.0 * np.log10(hf_rms + 1e-12))

        corner_area = 0.0
        total_txt_area = 0.0
        for tb in texts:
            if tb["fromFrame"] <= f <= tb["toFrame"]:
                box = tb["box"]
                area = max(0.0, (box[2] - box[0]) * (box[3] - box[1]))
                total_txt_area += area
                if tb["id"] in corner_ids or (not has_explicit_corner_ids and _is_corner_box(box, tb["id"])):
                    corner_area += area

        pip_pct = 0.0
        if pip_win and pip_win[0] <= f <= pip_win[1]:
            pip_pct = pip_area_pct

        rows.append({
            "frame": f,
            "rel_frame": f - start_frame + 1,
            "time_sec": round((f - 1) / FPS, 4),
            "dark_ratio": round(dark_ratio, 5),
            "mid_ratio": round(mid_ratio, 5),
            "bright_ratio": round(bright_ratio, 5),
            "mean_y": round(float(mean_y_all[idx]), 3),
            "std_y": round(float(std_y_all[idx]), 3),
            "std_192": round(float(std_192_all[idx]), 3),
            "p05": round(p05, 2),
            "p95": round(p95, 2),
            "dyn_range": round(p95 - p05, 2),
            "diff_1f": round(float(diff_1f_all[idx]), 4),
            "diff_3f": round(float(diff_3f_all[idx]), 4),
            "luma_jump_1f": round(float(luma_jump_all[idx]), 4),
            "active_blocks_15f": round(float(active_15f_all[idx]), 5),
            "active_blocks_1f": round(float(active_1f_all[idx]), 5),
            "rms_dbfs": round(rms_dbfs, 3),
            "hf_rms_dbfs": round(hf_rms_dbfs, 3),
            "hf_peak": round(hf_peak, 5),
            "corner_box_area_pct": round(100.0 * corner_area / screen_area, 3),
            "total_text_area_pct": round(100.0 * total_txt_area / screen_area, 3),
            "pip_area_pct": round(pip_pct, 3),
        })

    summary = _build_summary(rows, meta, start_frame, end_frame)
    return rows, summary


def _slice_rows(rows: list[dict], win: list[int] | None) -> list[dict]:
    if not win or len(win) != 2:
        return []
    return [r for r in rows if win[0] <= r["frame"] <= win[1]]


def _window_rms_dbfs(window_rows: list[dict]) -> float | None:
    if not window_rows:
        return None
    mean_sq = float(np.mean([10.0 ** (r["rms_dbfs"] / 10.0) for r in window_rows]))
    return round(float(10.0 * np.log10(mean_sq + 1e-24)), 2)


def _build_summary(rows: list[dict], meta: dict, start_frame: int, end_frame: int) -> dict:
    dark_vals = [r["dark_ratio"] for r in rows]
    std_vals = [r["std_y"] for r in rows]
    diff_vals = [r["diff_1f"] for r in rows]
    median_diff = float(np.median(diff_vals)) if diff_vals else 0.0

    shots = meta.get("shots", [])
    zooms = []
    covs = []
    rot_vals = []
    fg_occ_count = 0
    for s in shots:
        if s["toFrame"] < start_frame or s["fromFrame"] > end_frame:
            continue
        zooms.extend([s["zoomStart"], s["zoomEnd"]])
        if "subjectCoverageEst" in s:
            covs.append(float(s["subjectCoverageEst"]))
        rot_vals.extend([abs(float(s.get("rotStart", 0.0))), abs(float(s.get("rotEnd", 0.0)))])
        if s.get("hasFgOcclusion"):
            fg_occ_count += 1

    zoom_span = round(max(zooms) / min(zooms), 3) if zooms and min(zooms) > 0 else 1.0
    cov_span = round(max(covs) / min(covs), 3) if covs and min(covs) > 0 else zoom_span
    max_rot_deg = round(max(rot_vals), 2) if rot_vals else 0.0

    shot_dark_means = []
    for s in shots:
        sr = _slice_rows(rows, [max(start_frame, s["fromFrame"]), min(end_frame, s["toFrame"])])
        if sr:
            shot_dark_means.append(float(np.mean([r["dark_ratio"] for r in sr])) * 100.0)
    if shot_dark_means:
        notan_dark_span_pp = round(max(shot_dark_means) - min(shot_dark_means), 2)
    else:
        notan_dark_span_pp = round((max(dark_vals) - min(dark_vals)) * 100.0, 2)
    frame_dark_span_pp = round((max(dark_vals) - min(dark_vals)) * 100.0, 2)

    buildup_rows = _slice_rows(rows, meta.get("buildupWindow"))
    ma_rows = _slice_rows(rows, meta.get("maWindow"))
    buildup_motion = float(np.mean([r["diff_1f"] for r in buildup_rows])) if buildup_rows else 0.0
    ma_motion = float(np.mean([r["diff_1f"] for r in ma_rows])) if ma_rows else None
    ma_motion_ratio = round(ma_motion / buildup_motion, 4) if (ma_motion is not None and buildup_motion > 0) else None

    impact_frames = meta.get("impactFrames", [])
    impact_rows = [r for r in rows if r["frame"] in set(impact_frames)]
    impact_motion_peak = max((r["diff_1f"] for r in impact_rows), default=max(diff_vals))
    impact_luma_peak = max((r["luma_jump_1f"] for r in impact_rows), default=max(r["luma_jump_1f"] for r in rows))
    impact_energy_peak = max(
        (r["diff_1f"] + 0.35 * r["luma_jump_1f"] for r in impact_rows),
        default=max(r["diff_1f"] + 0.35 * r["luma_jump_1f"] for r in rows),
    )
    impact_vs_median = round(impact_motion_peak / median_diff, 3) if median_diff > 0 else 0.0
    impact_vs_ma = round(impact_motion_peak / ma_motion, 3) if (ma_motion and ma_motion > 0) else None

    slash_windows = meta.get("slashWindows", [])
    slash_lengths = [w[1] - w[0] for w in slash_windows]
    max_slash_frames = max(slash_lengths) if slash_lengths else None

    buildup_rms = _window_rms_dbfs(buildup_rows)
    ma_rms = _window_rms_dbfs(ma_rows)
    ma_audio_drop_db = round(buildup_rms - ma_rms, 2) if (buildup_rms is not None and ma_rms is not None) else None

    primary_impact = meta.get("primaryImpactFrame", impact_frames[0] if impact_frames else None)
    av_sync_offset_frames = None
    av_sync_offset_ms = None
    audio_peak_frame = None
    if primary_impact is not None:
        search_win = [r for r in rows if primary_impact - 6 <= r["frame"] <= primary_impact + 6]
        if search_win:
            best = max(search_win, key=lambda r: r["hf_peak"])
            audio_peak_frame = best["frame"]
            av_sync_offset_frames = audio_peak_frame - primary_impact
            av_sync_offset_ms = round(av_sync_offset_frames * (1000.0 / FPS), 1)

    vacuum_intervals = []
    cur_start = None
    for r in rows:
        if r["rms_dbfs"] < -35.0:
            if cur_start is None:
                cur_start = r["frame"]
        else:
            if cur_start is not None:
                if r["frame"] - cur_start >= 6:
                    vacuum_intervals.append({"fromFrame": cur_start, "toFrame": r["frame"] - 1, "frames": r["frame"] - cur_start})
                cur_start = None
    if cur_start is not None and rows[-1]["frame"] - cur_start + 1 >= 6:
        vacuum_intervals.append({"fromFrame": cur_start, "toFrame": rows[-1]["frame"], "frames": rows[-1]["frame"] - cur_start + 1})

    max_corner_ppt_pct = round(max((r["corner_box_area_pct"] for r in rows), default=0.0), 3)
    max_pip_pct = round(max((r["pip_area_pct"] for r in rows), default=0.0), 3)

    blank_candidates = [
        {"frame": r["frame"], "std_192": r["std_192"]}
        for r in rows if r["std_192"] < 4.0
    ]

    criteria = {
        "shot_scale_span": {"value_zoom_span": zoom_span, "value_cov_span": cov_span, "target": "cov>=4x or zoom>=2.8x", "passed": (cov_span >= 4.0 or zoom_span >= 2.8) and fg_occ_count > 0 and max_rot_deg > 0},
        "notan_dark_span_pp": {"shot_mean_span_pp": notan_dark_span_pp, "frame_span_pp": frame_dark_span_pp, "target": ">=25pp", "passed": notan_dark_span_pp >= 25.0},
        "ma_motion_ratio": {"value": ma_motion_ratio, "target": "<=0.25", "passed": ma_motion_ratio is not None and ma_motion_ratio <= 0.25},
        "slash_frames": {"value": max_slash_frames, "target": "<=5f", "passed": max_slash_frames is not None and max_slash_frames <= 5},
        "impact_peak": {"vs_median": impact_vs_median, "vs_ma": impact_vs_ma, "target": ">=3.5x median & >=6x Ma", "passed": impact_vs_median >= 3.5 and (impact_vs_ma is not None and impact_vs_ma >= 6.0)},
        "ma_audio_drop_db": {"value": ma_audio_drop_db, "target": ">=12 dB", "passed": ma_audio_drop_db is not None and ma_audio_drop_db >= 12.0},
        "av_sync_offset_frames": {"value": av_sync_offset_frames, "ms": av_sync_offset_ms, "audio_peak_frame": audio_peak_frame, "visual_impact_frame": primary_impact, "target": "<=+-1f", "passed": av_sync_offset_frames is not None and abs(av_sync_offset_frames) <= 1},
        "zero_ppt_pip": {"corner_ppt_pct": max_corner_ppt_pct, "pip_rect_pct": max_pip_pct, "target": "0% & 0%", "passed": max_corner_ppt_pct == 0.0 and max_pip_pct == 0.0},
    }

    return {
        "range": [start_frame, end_frame],
        "frameCount": len(rows),
        "notan": {
            "dark_ratio_min": round(min(dark_vals), 4),
            "dark_ratio_max": round(max(dark_vals), 4),
            "shot_dark_span_pp": notan_dark_span_pp,
            "frame_dark_span_pp": frame_dark_span_pp,
            "std_y_min": round(min(std_vals), 2),
            "std_y_max": round(max(std_vals), 2),
            "std_y_mean": round(float(np.mean(std_vals)), 2),
        },
        "motion": {
            "median_diff_1f": round(median_diff, 4),
            "buildup_mean_diff_1f": round(buildup_motion, 4),
            "ma_mean_diff_1f": round(ma_motion, 4) if ma_motion is not None else None,
            "ma_to_buildup_ratio": ma_motion_ratio,
            "impact_peak_diff_1f": round(impact_motion_peak, 4),
            "impact_peak_luma_jump": round(impact_luma_peak, 3),
            "impact_peak_energy": round(impact_energy_peak, 3),
            "impact_vs_median": impact_vs_median,
            "impact_vs_ma": impact_vs_ma,
            "slash_lengths": slash_lengths,
            "blank_std192_frames": blank_candidates,
        },
        "staging": {
            "zoom_min": round(min(zooms), 3) if zooms else None,
            "zoom_max": round(max(zooms), 3) if zooms else None,
            "zoom_span": zoom_span,
            "subject_cov_span": cov_span,
            "max_abs_rot_deg": max_rot_deg,
            "fg_occlusion_shots": fg_occ_count,
            "max_corner_ppt_pct": max_corner_ppt_pct,
            "max_pip_pct": max_pip_pct,
        },
        "audio": {
            "buildup_mean_rms_dbfs": round(buildup_rms, 2) if buildup_rms is not None else None,
            "ma_mean_rms_dbfs": round(ma_rms, 2) if ma_rms is not None else None,
            "ma_audio_drop_db": ma_audio_drop_db,
            "primary_visual_impact_frame": primary_impact,
            "audio_transient_peak_frame": audio_peak_frame,
            "av_sync_offset_frames": av_sync_offset_frames,
            "av_sync_offset_ms": av_sync_offset_ms,
            "bgm_vacuum_intervals": vacuum_intervals,
        },
        "criteria": criteria,
        "allCriteriaPassed": all(c["passed"] for c in criteria.values()),
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--mp4", required=True)
    ap.add_argument("--wav", required=False)
    ap.add_argument("--start-frame", type=int, default=1)
    ap.add_argument("--end-frame", type=int, default=None)
    ap.add_argument("--texts", required=False)
    ap.add_argument("--events", required=False)
    ap.add_argument("--holds", required=False)
    ap.add_argument("--meta", required=False)
    ap.add_argument("--out-json", required=False)
    ap.add_argument("--out-csv", required=False)
    ap.add_argument("--summary-only", action="store_true")
    args = ap.parse_args()

    if not args.summary_only and (not args.out_json or not args.out_csv):
        ap.error("--out-json and --out-csv are required unless --summary-only is set")

    mp4_path = Path(args.mp4)
    wav_path = Path(args.wav) if args.wav else None
    texts = json.loads(Path(args.texts).read_text(encoding="utf-8")) if args.texts else []
    events = json.loads(Path(args.events).read_text(encoding="utf-8")) if args.events else []
    holds = json.loads(Path(args.holds).read_text(encoding="utf-8")) if args.holds else []
    meta = json.loads(Path(args.meta).read_text(encoding="utf-8")) if args.meta else {}

    rgb, gray_192 = _decode_video_frames(mp4_path)
    audio_mono = _load_wav_mono(mp4_path, wav_path)
    end_frame = args.end_frame if args.end_frame is not None else rgb.shape[0]
    rows, summary = _analyze_frame_metrics(rgb, gray_192, audio_mono, texts, meta, args.start_frame, end_frame)

    if args.summary_only:
        compact = {
            "range": summary["range"],
            "frameCount": summary["frameCount"],
            "notan": summary["notan"],
            "motion": summary["motion"],
            "audio": summary["audio"] if len(audio_mono) > 0 else None,
            "staging": {"max_corner_ppt_pct": summary["staging"]["max_corner_ppt_pct"]},
        }
        print(json.dumps(compact, ensure_ascii=False))
        return

    payload = {
        "mp4": str(mp4_path),
        "wav": str(wav_path) if wav_path else None,
        "eventCountInRange": sum(1 for e in events if args.start_frame <= e["frame"] <= end_frame),
        "holds": holds,
        "summary": summary,
        "frames": rows,
    }
    out_json = Path(args.out_json)
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    out_csv = Path(args.out_csv)
    out_csv.parent.mkdir(parents=True, exist_ok=True)
    if rows:
        with out_csv.open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            writer.writeheader()
            writer.writerows(rows)

    print(json.dumps(summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
