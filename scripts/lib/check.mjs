import {getAspectSpec, getLayoutSpec} from './aspect.mjs';
import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR, VENV_PYTHON, getStyleMeta} from './catalog.mjs';
import {filmContractFromConfig} from './contract.mjs';
import {auditActions} from './action-audit.mjs';
import {
  bundleFilm,
  resolveBrowserExecutable,
  scanSourceHygiene,
  selectBundle,
  verifySelection,
  remotionOptions,
  withBrowser,
} from './remotion-host.mjs';

import {checkedPath, fileDigest, writeJson} from './files.mjs';
import {replayReference, verifyProvenance, verifyReplayFrames} from './provenance.mjs';
import {publishReport, withRunStage} from './run-state.mjs';
import {ffmpegLog} from './ffmpeg.mjs';

export const RICHNESS_THRESHOLD = 7.0;
export const MOTION_LAG_FRAMES = 15;
export const MOTION_BLOCK_EPS = 2.5;
export const MOTION_ACTIVE_RATIO = 0.15;
export const MOTION_DEAD_RUN_FRAMES = 36;
export const MOTION_BLANK_STD = 4.0;
export const MOTION_MAX_HOLD_FRAMES = 60;
export const MOTION_MAX_HOLDS = 3;

export function countTextChars(text) {
  let cjk = 0;
  let other = 0;
  for (const ch of Array.from(String(text ?? ''))) {
    if (/\s/.test(ch)) continue;
    if (/[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/u.test(ch)) cjk++;
    else other++;
  }
  return {cjk, other};
}

export function isStylisticReadabilityViolation(msg) {
  return (
    msg.startsWith('texts.json is empty') ||
    msg === 'At least one non-exempt text block required' ||
    /: fontSize .* < 40px$/.test(msg) ||
    /: visible .* < required /.test(msg)
  );
}

export function checkReadability(texts, fps = 30, durationInFrames = null, aspect = '16:9', opts = {}) {
  const subtitleMode = opts?.subtitleMode ?? 'band';
  const narrationMode = opts?.narrationMode ?? 'spoken';
  const allowEmptyText = narrationMode === 'visual-only';
  const {width, safeBottom} = getLayoutSpec(aspect, subtitleMode);
  const violations = [];
  if (!Array.isArray(texts)) {
    return {passed: false, count: 0, violations: ['texts.json must be an array']};
  }
  if (texts.length === 0) {
    if (allowEmptyText) {
      if (fps !== 30) violations.push('Readability requires 30 fps');
      return {passed: violations.length === 0, count: 0, violations};
    }
    return {passed: false, count: 0, violations: ['texts.json is empty (at least 1 non-subtitle text block required)']};
  }
  if (fps !== 30) violations.push('Readability requires 30 fps');
  let eligible = 0;
  for (const [index, tb] of texts.entries()) {
    const id = typeof tb?.id === 'string' && tb.id.trim() ? tb.id : `#${index}`;
    if (!tb || typeof tb !== 'object' || Array.isArray(tb) || typeof tb.id !== 'string' || !tb.id.trim()) {
      violations.push(`text ${id}: invalid block or id`);
      continue;
    }
    const before = violations.length;
    if ('pass' in tb && typeof tb.pass !== 'boolean') violations.push(`text ${id}: invalid pass flag`);
    if (!Number.isFinite(tb.fontSize) || tb.fontSize <= 0) violations.push(`text ${id}: invalid fontSize`);
    if (
      !Array.isArray(tb.box) ||
      tb.box.length !== 4 ||
      !Array.from(tb.box).every(Number.isFinite) ||
      !(tb.box[0] < tb.box[2] && tb.box[1] < tb.box[3])
    )
      violations.push(`text ${id}: invalid box`);
    if (
      ![tb.fromFrame, tb.writeEndFrame, tb.toFrame].every(Number.isInteger) ||
      tb.fromFrame < 1 ||
      tb.fromFrame > tb.writeEndFrame ||
      tb.writeEndFrame > tb.toFrame ||
      (durationInFrames !== null && (!Number.isInteger(durationInFrames) || tb.toFrame > durationInFrames))
    ) {
      violations.push(`text ${id}: invalid frame bounds for ${durationInFrames ?? 'unspecified'} duration`);
    }
    if (typeof tb.text !== 'string' || (!tb.pass && !tb.text.trim())) violations.push(`text ${id}: invalid text`);
    if (violations.length !== before || tb.pass === true) continue;
    eligible++;
    if (tb.fontSize < 40) {
      violations.push(`text "${tb.id}": fontSize ${tb.fontSize} < 40px`);
    }
    const [x0, y0, x1, y1] = tb.box;
    if (x0 < 0 || y0 < 0 || x1 > width || y1 > safeBottom) {
      violations.push(`text "${tb.id}": box [${x0},${y0},${x1},${y1}] out of safe area [0,0,${width},${safeBottom}]`);
    }
    const {cjk, other} = countTextChars(tb.text);
    const requiredSec = cjk / 4.5 + other / 15 + 1.0;
    const visibleSec = (tb.toFrame - tb.writeEndFrame + 1) / fps;
    if (visibleSec + 1e-6 < requiredSec) {
      violations.push(
        `text "${tb.id}" ("${tb.text}"): visible ${visibleSec.toFixed(2)}s < required ${requiredSec.toFixed(2)}s (cjk=${cjk}, other=${other})`
      );
    }
  }
  if (!eligible && !allowEmptyText) violations.push('At least one non-exempt text block required');
  return {passed: violations.length === 0, count: texts.length, violations};
}

export function checkSrt(contents, timeline, {bilingual = false} = {}) {
  if (timeline.fps !== 30) throw new Error('SRT requires a 30 fps timeline');
  const cues = timeline.sentences.flatMap((sentence) => sentence.subs);
  const body = contents.replace(/\r\n/g, '\n').replace(/\n+$/, '');
  const blocks = body ? body.split(/\n\n+/) : [];
  if (blocks.length !== cues.length) throw new Error(`SRT cue count ${blocks.length}, expected ${cues.length}`);
  const milliseconds = (time) => {
    const m = /^(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})$/.exec(time);
    return m ? ((Number(m[1]) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number(m[4]) : NaN;
  };
  let previousEnd = 0;
  for (const [index, cue] of cues.entries()) {
    const [number, interval, ...lines] = blocks[index].split('\n');
    const bounds = interval?.split(' --> ') ?? [];
    const [start, end] = bounds.map(milliseconds);
    if (
      number !== String(index + 1) ||
      bounds.length !== 2 ||
      lines.join('\n') !== (bilingual && cue.secondaryText ? cue.text + '\n' + cue.secondaryText : cue.text) ||
      start !== Math.round(((cue.from - 1) * 1000) / timeline.fps) ||
      end !== Math.round((cue.to * 1000) / timeline.fps) ||
      start < previousEnd ||
      end <= start
    )
      throw new Error(`SRT cue ${index + 1} disagrees with timeline: ${blocks[index]}`);
    previousEnd = end;
  }
}

export function validateEvents(events, totalFrames) {
  if (!Number.isInteger(totalFrames) || totalFrames < 1) throw new Error('Invalid event durationInFrames');
  if (!Array.isArray(events)) throw new Error('Expected an array of events');
  for (const [index, ev] of events.entries()) {
    if (
      typeof ev?.type !== 'string' ||
      !ev.type.trim() ||
      !Number.isInteger(ev.frame) ||
      ev.frame < 1 ||
      ev.frame > totalFrames
    )
      throw new Error(`Invalid event #${index} (${ev?.type}) at frame ${ev?.frame}`);
    for (const key of ['gain', 'pan', 'pitch', 'duration']) {
      if (key in ev && !Number.isFinite(ev[key])) throw new Error(`Invalid ${key} for event #${index} (${ev.type})`);
    }
    if (index && events[index - 1].frame > ev.frame) throw new Error(`Unordered event #${index} (${ev.type})`);
  }
}

export function measureRichness(mp4Path, threshold = RICHNESS_THRESHOLD, stripOutPath = null, aspect = '16:9', opts = {}) {
  const subtitleMode = opts?.subtitleMode ?? 'band';
  const spec = getLayoutSpec(aspect, subtitleMode);
  const pyBin = VENV_PYTHON;
  const script = `
import json, subprocess, sys
import numpy as np
from PIL import Image

mp4 = sys.argv[1]
strip_out = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else None
w, h = ${spec.richnessW}, ${spec.richnessH}
raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', mp4, '-vf', f'fps=1/2.5,scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
frame_bytes = w * h * 3
n = len(raw) // frame_bytes
frames = np.frombuffer(raw[:n * frame_bytes], dtype=np.uint8).reshape((n, h, w, 3))
sub_cut = int(round(h * (1.0 - ${spec.subtitleHeight} / ${spec.height})))
cropped = frames[:, :sub_cut, :, :].astype(np.float32)
diffs = [float(np.mean(np.abs(cropped[i + 1] - cropped[i]))) for i in range(n - 1)]
mean_diff = float(np.mean(diffs)) if diffs else 0.0
max_consec_low = 0
cur = 0
for d in diffs:
    if d < 2.5:
        cur += 1
        max_consec_low = max(max_consec_low, cur)
    else:
        cur = 0

if strip_out and n > 0:
    cols = min(6, n)
    rows = (n + cols - 1) // cols
    canvas = Image.new('RGB', (cols * w, rows * h), (16, 16, 16))
    for idx in range(n):
        im = Image.fromarray(frames[idx])
        r, c = divmod(idx, cols)
        canvas.paste(im, (c * w, r * h))
    canvas.save(strip_out, quality=88)

print(json.dumps({
    'sampleCount': n,
    'diffs': [round(d, 2) for d in diffs],
    'meanDiff': mean_diff,
    'maxConsecLowPairs': max_consec_low,
    'maxConsecStaticSec': round(max_consec_low * 2.5, 2),
}))
`;
  const rawJson = execFileSync(pyBin, ['-c', script, mp4Path, stripOutPath || ''], {encoding: 'utf8'}).trim();
  const data = JSON.parse(rawJson);
  return assessRichness(data, threshold);
}

export function assessRichness(data, threshold) {
  if (!Number.isFinite(threshold) || threshold < 0) throw new Error('Invalid richness threshold');
  const violations = [];
  if (data.meanDiff < threshold) {
    violations.push(`richness meanDiff ${data.meanDiff} < threshold ${threshold}`);
  }
  if (data.maxConsecLowPairs >= 2) {
    violations.push(
      `richness static stretch ${data.maxConsecStaticSec}s >= 5.0s (${data.maxConsecLowPairs} consecutive pairs < 2.5)`
    );
  }
  return {...data, threshold, passed: violations.length === 0, violations};
}

export function validateHolds(holds, totalFrames, {strictLimits = true} = {}) {
  if (!Number.isInteger(totalFrames) || totalFrames < 1) throw new Error('Invalid holds durationInFrames');
  if (!Array.isArray(holds)) throw new Error('Expected an array of holds');
  const limitWarnings = [];
  if (holds.length > MOTION_MAX_HOLDS) {
    const msg = `Too many declared holds: ${holds.length} > ${MOTION_MAX_HOLDS}`;
    if (strictLimits) throw new Error(msg);
    limitWarnings.push(msg);
  }
  for (const [index, h] of holds.entries()) {
    if (!h || typeof h !== 'object' || Array.isArray(h)) throw new Error(`Invalid hold #${index}`);
    if (!Number.isInteger(h.fromFrame) || !Number.isInteger(h.toFrame) || h.fromFrame < 1 || h.fromFrame > h.toFrame || h.toFrame > totalFrames) {
      throw new Error(`Invalid hold #${index} bounds [${h.fromFrame},${h.toFrame}] within [1,${totalFrames}]`);
    }
    if (h.toFrame - h.fromFrame + 1 > MOTION_MAX_HOLD_FRAMES) {
      const msg = `Hold #${index} [${h.fromFrame},${h.toFrame}] exceeds ${MOTION_MAX_HOLD_FRAMES} frames`;
      if (strictLimits) throw new Error(msg);
      limitWarnings.push(msg);
    }
    if (typeof h.reason !== 'string' || !h.reason.trim()) {
      throw new Error(`Hold #${index} requires a non-empty reason`);
    }
    if (h.kind !== undefined && h.kind !== 'hold' && h.kind !== 'blank') {
      throw new Error(`Invalid hold #${index} kind: ${h.kind}`);
    }
  }
  return limitWarnings;
}

export function measureMotion(mp4Path, holds = [], aspect = '16:9', opts = {}) {
  const lag = opts.lag ?? MOTION_LAG_FRAMES;
  const eps = opts.eps ?? MOTION_BLOCK_EPS;
  const minActiveRatio = opts.minActiveRatio ?? MOTION_ACTIVE_RATIO;
  const maxDeadRunFrames = opts.maxDeadRunFrames ?? MOTION_DEAD_RUN_FRAMES;
  const blankStd = opts.blankStd ?? MOTION_BLANK_STD;
  const subtitleMode = opts.subtitleMode ?? 'band';
  const spec = getLayoutSpec(aspect, subtitleMode);
  const w = 192;
  const h = 108;
  const pyBin = VENV_PYTHON;
  const script = `
import json, subprocess, sys
import numpy as np

mp4 = sys.argv[1]
holds = json.loads(sys.argv[2])
w, h = ${w}, ${h}
lag, eps, min_ratio, blank_std = ${lag}, ${eps}, ${minActiveRatio}, ${blankStd}
sub_cut = int(round(h * (1.0 - ${spec.subtitleHeight} / ${spec.height})))
rows, cols = sub_cut // 12, w // 12
use_h, use_w = rows * 12, cols * 12
raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', mp4, '-vf', f'fps=30,scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'])
fb = w * h
n = len(raw) // fb
arr = np.frombuffer(raw[:n * fb], dtype=np.uint8).reshape((n, h, w))[:, :use_h, :use_w].astype(np.float32)

# (a) Dead-hold detection via 12x12 active block coverage over 15-frame lag
dead_runs = []
max_dead_run = 0
max_dead_range = None
if n > lag and rows > 0 and cols > 0:
    D = np.abs(arr[lag:] - arr[:-lag])
    blocks = D.reshape((n - lag, rows, 12, cols, 12)).mean(axis=(2, 4))
    ratios = (blocks >= eps).mean(axis=(1, 2))
    motion_holds = [x for x in holds if x.get('kind', 'hold') != 'blank']
    def is_hold_covered(idx):
        f_a = idx + 1
        f_b = idx + 1 + lag
        return any(x['fromFrame'] <= f_a and f_b <= x['toFrame'] for x in motion_holds)

    cur_start = None
    for i, r in enumerate(ratios):
        dead = (r < min_ratio) and (not is_hold_covered(i))
        if dead:
            if cur_start is None:
                cur_start = i
        else:
            if cur_start is not None:
                length = i - cur_start
                rng = [cur_start + 1, i + lag]
                if length > max_dead_run:
                    max_dead_run = length
                    max_dead_range = rng
                if length >= ${maxDeadRunFrames}:
                    dead_runs.append({'fromFrame': rng[0], 'toFrame': rng[1], 'deadFrames': length})
                cur_start = None
    if cur_start is not None:
        length = len(ratios) - cur_start
        rng = [cur_start + 1, len(ratios) + lag]
        if length > max_dead_run:
            max_dead_run = length
            max_dead_range = rng
        if length >= ${maxDeadRunFrames}:
            dead_runs.append({'fromFrame': rng[0], 'toFrame': rng[1], 'deadFrames': length})

# (b) Blank-flash detection (2..15 uniform frames between non-uniform frames)
blank_flashes = []
if n > 0:
    stds = np.std(arr, axis=(1, 2))
    blank_holds = [x for x in holds if x.get('kind') == 'blank']
    i = 0
    while i < n:
        if stds[i] < blank_std:
            j = i
            while j < n and stds[j] < blank_std:
                j += 1
            length = j - i
            has_before = i > 0 and stds[i - 1] >= blank_std
            has_after = j < n and stds[j] >= blank_std
            if 2 <= length <= 15 and has_before and has_after:
                f_from, f_to = i + 1, j
                covered = any(x['fromFrame'] <= f_from and f_to <= x['toFrame'] for x in blank_holds)
                if not covered:
                    blank_flashes.append({'fromFrame': f_from, 'toFrame': f_to, 'frames': length, 'minStd': round(float(np.min(stds[i:j])), 3)})
            i = j
        else:
            i += 1

print(json.dumps({
    'frameCount': n,
    'maxDeadRun': max_dead_run,
    'maxDeadRange': max_dead_range,
    'deadRuns': dead_runs,
    'blankFlashes': blank_flashes,
}))
`;
  const rawJson = execFileSync(pyBin, ['-c', script, mp4Path, JSON.stringify(holds)], {encoding: 'utf8'}).trim();
  const data = JSON.parse(rawJson);
  return assessMotion(data, {lag, eps, minActiveRatio, maxDeadRunFrames, blankStd});
}

export function assessMotion(data, thresholds = {}) {
  const {
    lag = MOTION_LAG_FRAMES,
    eps = MOTION_BLOCK_EPS,
    minActiveRatio = MOTION_ACTIVE_RATIO,
    maxDeadRunFrames = MOTION_DEAD_RUN_FRAMES,
    blankStd = MOTION_BLANK_STD,
  } = thresholds;
  const violations = [];
  for (const run of data.deadRuns ?? []) {
    violations.push(`motion dead hold ${run.deadFrames} frames (>=${maxDeadRunFrames}) at frames ${run.fromFrame}..${run.toFrame}`);
  }
  for (const fl of data.blankFlashes ?? []) {
    violations.push(`motion blank flash ${fl.frames} frames (std=${fl.minStd}<${blankStd}) at frames ${fl.fromFrame}..${fl.toFrame}`);
  }
  return {
    ...data,
    thresholds: {lag, eps, minActiveRatio, maxDeadRunFrames, blankStd},
    passed: violations.length === 0,
    violations,
  };
}

export async function checkDeterminism({entryPath, pubDir, inputProps, totalFrames, bundle, expectedSelection, chromiumOptions, concurrency}) {
  let serveUrl = bundle;
  let bundled;
  try {
    let renderer;
    let browserExecutable;
    if (bundle) {
      const {createRequire} = await import('node:module');
      renderer = createRequire(import.meta.url)(path.join(TEMPLATE_DIR, 'node_modules/@remotion/renderer'));
      browserExecutable = await resolveBrowserExecutable();
    } else {
      bundled = await bundleFilm({entryPath, pubDir});
      serveUrl = bundled.serveUrl;
      renderer = bundled.renderer;
      browserExecutable = bundled.browserExecutable;
    }
    return await withBrowser(renderer, browserExecutable, chromiumOptions, async (browser) => {
      const selected = await selectBundle(serveUrl, inputProps, chromiumOptions, {
        puppeteerInstance: browser,
        renderer,
        browserExecutable,
      });
      if (expectedSelection) verifySelection(expectedSelection, selected.composition);
      return await compareFrames({...selected, puppeteerInstance: browser}, inputProps, totalFrames, concurrency);
    });
  } finally {
    if (!bundle && serveUrl) fs.rmSync(serveUrl, {recursive: true, force: true});
  }
}

export async function compareFrames({composition, renderer, serveUrl, browserExecutable, chromiumOptions, puppeteerInstance}, inputProps, totalFrames, concurrency = 1) {
  const frames = [...new Set([0.18, 0.5, 0.82].map((f) => Math.round((totalFrames - 1) * f)))];
  const warmFrames = [...new Set([0, ...frames.flatMap((f) => [f - 2, f - 1, f])])]
    .filter((f) => f >= 0 && f < totalFrames)
    .sort((a, b) => a - b);
  const digest = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
  const hashes = {},
    warm = {};
  const runCompare = async (browser) => {
    const opts = {
      composition,
      serveUrl,
      browserExecutable,
      chromiumOptions,
      inputProps,
      imageFormat: 'png',
      logLevel: 'error',
      timeoutInMilliseconds: 90000,
      ...(browser ? {puppeteerInstance: browser} : {}),
    };
    for (const frame of frames) {
      const {buffer} = await renderer.renderStill({...opts, frame});
      hashes[frame] = digest(buffer);
    }
    await renderer.renderFrames({
      ...opts,
      concurrency,
      outputDir: null,
      frames: warmFrames,
      onStart() {},
      onFrameUpdate() {},
      onFrameBuffer(buf, frame) {
        if (frames.includes(frame)) warm[frame] = digest(buf);
      },
    });
  };
  if (puppeteerInstance) await runCompare(puppeteerInstance);
  else await withBrowser(renderer, browserExecutable, chromiumOptions, runCompare);
  const mismatches = frames
    .filter((f) => hashes[f] !== warm[f])
    .map((frame) => ({frame, cold: hashes[frame], warm: warm[frame]}));
  return {passed: mismatches.length === 0, frames, hashes, mismatches};
}

export function audioLevels(integrated, truePeakLinear) {
  if (![integrated, truePeakLinear].every(Number.isFinite) || truePeakLinear < 0)
    throw new Error('Invalid ebur128 measurements');
  return {
    integrated,
    truePeakLinear,
    lufs: +integrated.toFixed(2),
    truePeak: truePeakLinear === 0 ? null : +(20 * Math.log10(truePeakLinear)).toFixed(2),
    passed: integrated >= -17 && integrated <= -15 && truePeakLinear <= 10 ** (-1.5 / 20),
  };
}

export function measureAudio(mp4Path, workDir = os.tmpdir()) {
  const dir = fs.mkdtempSync(path.join(workDir, '.meter-'));
  try {
    // Preserve every decoded sample. FFmpeg's printed ebur128 frame tags and
    // summary both round values before either production limit can be tested.
    const pcm = path.join(dir, 'selected.wav');
    ffmpegLog(['-i', mp4Path, '-map', '0:a:0', '-c:a', 'pcm_f64le', pcm]);
    const result = execFileSync(
      VENV_PYTHON,
      [path.join(REPO_ROOT, 'scripts/measure_ebu.py'), pcm],
      {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}
    );
    const {integrated, true_peak_linear} = JSON.parse(result);
    return audioLevels(integrated, true_peak_linear);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
}

function timeBase(s) {
  const [n, d] = String(s.time_base).split('/').map(Number);
  return n / d;
}

export function coversVideo(audio, video, frames) {
  if (
    ![audio.start_pts, audio.duration_ts, video.start_pts, video.duration_ts].every(Number.isFinite) ||
    !Array.isArray(frames) ||
    audio.duration_ts <= 0 ||
    video.duration_ts <= 0
  )
    return false;
  const at = timeBase(audio),
    vt = timeBase(video),
    rate = Number(audio.sample_rate);
  if (![at, vt, rate].every((n) => Number.isFinite(n) && n > 0)) return false;
  const start = video.start_pts * vt,
    end = start + video.duration_ts * vt;
  const epsilon = 1 / rate;
  if (!(audio.start_pts * at <= start + epsilon && (audio.start_pts + audio.duration_ts) * at >= end - epsilon))
    return false;
  let covered = start;
  for (const frame of frames) {
    const from = frame.pts * at;
    const to = from + frame.nb_samples / rate;
    if (!Number.isFinite(from) || !Number.isFinite(to) || from > covered + epsilon) return false;
    covered = Math.max(covered, to);
    if (covered >= end - epsilon) return true;
  }
  return false;
}

export function detectIntervals(mp4Path, narStart, narEnd, sampleRate = 48000) {
  const sil = ffmpegLog(['-i', mp4Path, '-map', '0:a:0', '-af', 'silencedetect=noise=-45dB:d=2.5', '-f', 'null', '-']);
  // A white sentinel gives a black interval at EOF an exclusive end timestamp.
  const black = ffmpegLog([
    '-i',
    mp4Path,
    '-map',
    '0:v:0',
    '-vf',
    'tpad=stop=1:color=white,blackdetect=d=0:pix_th=0.10',
    '-f',
    'null',
    '-',
  ]);
  const silBad = [];
  for (const m of sil.matchAll(/silence_start:\s*(\S+)[\s\S]*?silence_end:\s*(\S+)/g)) {
    const st = Number(m[1]),
      en = Number(m[2]);
    const d = Math.min(narEnd, en) - Math.max(narStart, st);
    if (!Number.isFinite(d)) throw new Error('Invalid silencedetect timestamps');
    if (Math.round(d * sampleRate) > 2.5 * sampleRate) silBad.push({st, en, d});
  }
  const blkBad = [];
  for (const m of black.matchAll(/black_start:([-\d.]+) black_end:([-\d.]+) black_duration:([-\d.]+)/g)) {
    const st = Number(m[1]),
      en = Number(m[2]);
    const d = Number(m[3]);
    if (d > 0.5) blkBad.push({st, en, d});
  }
  return {silBad, blkBad};
}

export function measureTensionDiagnostic(mp4Path, {textsPath, eventsPath, holdsPath} = {}) {
  const args = [path.join(REPO_ROOT, 'scripts/telemetry_tension.py'), '--mp4', mp4Path, '--summary-only'];
  if (textsPath && fs.existsSync(textsPath)) args.push('--texts', textsPath);
  if (eventsPath && fs.existsSync(eventsPath)) args.push('--events', eventsPath);
  if (holdsPath && fs.existsSync(holdsPath)) args.push('--holds', holdsPath);
  const rawJson = execFileSync(VENV_PYTHON, args, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim();
  return JSON.parse(rawJson);
}

export async function runCheck(argv) {
  let filmArg;
  let threshold = RICHNESS_THRESHOLD;
  let strict = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--film') filmArg = argv[++i];
    else if (argv[i] === '--strict') strict = true;
    else if (argv[i] === '--richness-threshold') {
      const value = argv[i + 1];
      threshold = NaN;
      if (value !== undefined && !value.startsWith('--')) {
        i++;
        if (value.trim()) threshold = Number(value);
      }
    } else throw new Error(`Unknown flag for check: ${argv[i]}`);
  }
  return withRunStage(filmArg, 'check', async ({film, runDir, setPhase}) => {
    if (!Number.isFinite(threshold) || threshold < 0) throw new Error('Invalid --richness-threshold');
    const workDir = fs.mkdtempSync(path.join(runDir, '.check-'));
    try {
      return await checkDelivery({film, runDir, workDir, threshold, strict, setPhase});
    } finally {
      fs.rmSync(workDir, {recursive: true, force: true});
    }
  });
}

async function checkDelivery({film, runDir, workDir, threshold, strict = false, setPhase}) {
  const spec = getAspectSpec(film.aspect);
  const contract = filmContractFromConfig(film, getStyleMeta(film.style));
  setPhase('provenance');
  const {meta: renderMeta, archive, bundle} = verifyProvenance(runDir, film, undefined, workDir);
  const subtitleMode = renderMeta.renderProps?.subtitleMode ?? (renderMeta.renderProps?.noSubtitles ? 'none' : contract.subtitleMode);
  const timeline = JSON.parse(fs.readFileSync(path.join(runDir, 'timeline.json'), 'utf8'));
  const outBase = `${film.slug}-${film.style}`;
  const mp4Path = path.join(runDir, outBase + '.mp4');
  const textsPath = path.join(runDir, 'texts.json'),
    eventsPath = path.join(runDir, 'events.json');
  const mixMetaPath = path.join(runDir, 'mix.meta.json'),
    filmSrcDir = path.join(runDir, 'film-src');
  const violations = [];
  const advisories = [];
  const addHeuristic = (msg) => {
    if (strict) violations.push(msg);
    else advisories.push(msg);
  };

  setPhase('subtitles');
  checkSrt(fs.readFileSync(path.join(runDir, outBase + '.srt'), 'utf8'), timeline);

  if (timeline.sentences.some(s => s.subs.some(sub => sub.secondaryText))) {
    checkSrt(fs.readFileSync(path.join(runDir, outBase + '.bilingual.srt'), 'utf8'), timeline, {bilingual: true});
  }

  setPhase('streams');
  const probeRaw = execFileSync('ffprobe', ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', mp4Path], {
    encoding: 'utf8',
  });
  const probe = JSON.parse(probeRaw);
  const vStream = probe.streams?.find((s) => s.codec_type === 'video');
  const aStream = probe.streams?.find((s) => s.codec_type === 'audio');
  const actualDur = Number(probe.format?.duration || 0);
  const expectedDur = timeline.totalFrames / (timeline.fps || 30);

  if (!vStream) violations.push('missing video stream');
  else {
    if (vStream.codec_name !== 'h264') violations.push(`video codec ${vStream.codec_name} != h264`);
    if (vStream.width !== spec.width || vStream.height !== spec.height)
      violations.push(`resolution ${vStream.width}x${vStream.height} != ${spec.width}x${spec.height}`);
    if (vStream.r_frame_rate !== '30/1') violations.push(`fps ${vStream.r_frame_rate} != 30/1`);
  }
  if (!aStream) violations.push('missing audio stream');
  else if (aStream.codec_name !== 'aac') violations.push(`audio codec ${aStream.codec_name} != aac`);

  if (Math.abs(actualDur - expectedDur) > 0.1) {
    violations.push(`duration ${actualDur.toFixed(3)}s differs from expected ${expectedDur.toFixed(3)}s by > 0.1s`);
  }

  // Decoded frames already account for AAC priming and padding, including a partial final packet.
  const audioFrames = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-select_streams',
        'a:0',
        '-show_frames',
        '-show_entries',
        'frame=pts,nb_samples',
        '-of',
        'json',
        mp4Path,
      ],
      {encoding: 'utf8', maxBuffer: 16 * 1024 * 1024}
    )
  ).frames;
  if (!aStream || !vStream || !coversVideo(aStream, vStream, audioFrames))
    violations.push('AAC presentation does not cover video interval');
  if (violations.length) throw new Error(violations.join('; '));
  if (threshold < RICHNESS_THRESHOLD) addHeuristic('Diagnostic richness threshold cannot certify a production PASS');
  setPhase('audio');
  const levels = measureAudio(mp4Path, workDir);
  const {lufs, truePeak} = levels;
  if (!levels.passed) {
    const audioMsg = `Delivered AAC outside loudness limits: ${levels.integrated} LUFS, linear peak ${levels.truePeakLinear}`;
    if (levels.integrated < -50 || levels.truePeakLinear > 10 ** (-0.2 / 20)) {
      violations.push(audioMsg);
    } else {
      addHeuristic(audioMsg);
    }
  }
  const fps = timeline.fps;
  const hasSpokenInterval =
    contract.narrationMode === 'spoken' && Array.isArray(timeline.sentences) && timeline.sentences.length > 0;
  const narStart = hasSpokenInterval
    ? (timeline.sentences[0].from - 1) / fps
    : Math.min(0.5, expectedDur * 0.1);
  const narEnd = hasSpokenInterval
    ? timeline.sentences.at(-1).to / fps
    : Math.max(narStart, expectedDur - 0.5);
  const {silBad, blkBad} = detectIntervals(mp4Path, narStart, narEnd, Number(aStream.sample_rate));
  if (silBad.length) addHeuristic(`silence >2.5s inside audio track: ${JSON.stringify(silBad)}`);
  if (blkBad.length) addHeuristic(`black >0.5s detected: ${JSON.stringify(blkBad)}`);

  setPhase('readability');
  const texts = JSON.parse(fs.readFileSync(textsPath, 'utf8'));
  const readRes = checkReadability(texts, fps, renderMeta.selection.durationInFrames, spec.aspect, {
    subtitleMode,
    narrationMode: contract.narrationMode,
  });
  if (!readRes.passed) {
    for (const v of readRes.violations) {
      if (isStylisticReadabilityViolation(v)) addHeuristic(v);
      else violations.push(v);
    }
  }

  setPhase('richness');
  const richnessStripPath = path.join(workDir, 'richness_strip.jpg');
  const richRes = measureRichness(mp4Path, threshold, richnessStripPath, spec.aspect, {subtitleMode});
  if (!richRes.passed) {
    for (const v of richRes.violations) addHeuristic(v);
  }

  setPhase('determinism');
  const runtimeLock = fileDigest(path.join(TEMPLATE_DIR, 'package-lock.json'));
  const reference = replayReference(archive, renderMeta, runtimeLock);
  const detRes = await checkDeterminism({
    bundle,
    inputProps: renderMeta.renderProps,
    totalFrames: timeline.totalFrames,
    expectedSelection: renderMeta.selection,
    chromiumOptions: remotionOptions(film.style).chromiumOptions,
  });
  if (reference) {
    verifyReplayFrames(reference, detRes);
    detRes.replayDependencyLock = runtimeLock;
  }
  if (!detRes.passed) {
    violations.push(`determinism failed on frames ${detRes.mismatches.map((m) => m.frame).join(', ')}`);
  }

  // 7. Event count parity
  const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'));
  validateEvents(events, timeline.totalFrames);
  const actionReport = auditActions(renderMeta.selection.manifest?.actions, events, timeline.totalFrames);
  for (const msg of actionReport.advisories) addHeuristic(msg);
  const mixMeta = JSON.parse(fs.readFileSync(mixMetaPath, 'utf8'));
  if (events.length === 0) addHeuristic('events.json has 0 foley events');
  if (events.length !== mixMeta.foleyEventCount) {
    violations.push(`event parity mismatch: manifest=${events.length} vs mix=${mixMeta.foleyEventCount}`);
  }

  // 8. Source hygiene in film-src/
  const hygieneIssues = scanSourceHygiene(filmSrcDir);
  if (hygieneIssues.length > 0) violations.push(...hygieneIssues);

  // 9. Motion quality (dead holds & blank flashes)
  setPhase('motion');
  const holdsPath = path.join(runDir, 'holds.json');
  const holds = fs.existsSync(holdsPath) ? JSON.parse(fs.readFileSync(holdsPath, 'utf8')) : [];
  for (const w of validateHolds(holds, timeline.totalFrames, {strictLimits: strict})) addHeuristic(w);
  const motionRes = measureMotion(mp4Path, holds, spec.aspect, {subtitleMode});
  if (!motionRes.passed) {
    for (const v of motionRes.violations) addHeuristic(v);
  }

  setPhase('tension');
  let tensionRes = null;
  try {
    tensionRes = measureTensionDiagnostic(mp4Path, {textsPath, eventsPath, holdsPath});
  } catch (err) {
    tensionRes = {error: err?.message ?? String(err)};
  }

  setPhase('contact');
  const contactPath = path.join(workDir, 'contact.jpg');
  const posterPath = path.join(workDir, 'poster.jpg');
  const contactFps = Math.max(0.2, 20 / Math.max(1, actualDur)).toFixed(4);
  execFileSync(
    'ffmpeg',
    ['-y', '-i', mp4Path, '-vf', `fps=${contactFps},scale=${spec.contactW}:${spec.contactH},tile=5x4`, '-frames:v', '1', contactPath],
    {
      stdio: 'pipe',
    }
  );
  setPhase('poster');
  const posterTime = (actualDur * 0.42).toFixed(2);
  execFileSync('ffmpeg', ['-y', '-ss', posterTime, '-i', mp4Path, '-frames:v', '1', '-q:v', '2', posterPath], {
    stdio: 'pipe',
  });

  const images = {};
  for (const name of ['contact.jpg', 'poster.jpg', 'richness_strip.jpg']) {
    const file = path.join(workDir, name);
    if (!fs.statSync(file).size) throw new Error(`Empty QA image: ${name}`);
    images[name] = fileDigest(file);
    fs.renameSync(file, path.join(runDir, name));
  }
  setPhase('publication');
  verifyProvenance(runDir, film);
  const report = {
    generation: renderMeta.generation,
    digests: renderMeta.digests,
    images,
    renderDigest: fileDigest(path.join(runDir, 'render.meta.json')),
    passed: violations.length === 0,
    strict: Boolean(strict),
    advisories,
    slug: film.slug,
    style: film.style,
    topic: film.topic,
    contract: {...contract, subtitleMode},
    video: {
      codec: vStream?.codec_name,
      width: vStream?.width,
      height: vStream?.height,
      fps: vStream?.r_frame_rate,
      duration: actualDur,
      expectedDur,
    },
    audio: {
      codec: aStream?.codec_name,
      lufs,
      truePeak,
      integrated: levels.integrated,
      truePeakLinear: levels.truePeakLinear,
      silenceViolations: silBad,
    },
    blackViolations: blkBad,
    readability: readRes,
    richness: richRes,
    motion: motionRes,
    actions: actionReport,
    ...(tensionRes && {tension: tensionRes}),
    determinism: detRes,
    events: {
      manifest: events.length,
      mixed: mixMeta.foleyEventCount,
    },
    render: {renderSec: renderMeta.renderSec, msPerFrame: renderMeta.msPerFrame, generation: renderMeta.generation,
      ...(renderMeta.incremental && {incremental: renderMeta.incremental}),
      ...(renderMeta.remux && {remux: renderMeta.remux})},
    contactSheet: path.join(runDir, 'contact.jpg'),
    poster: path.join(runDir, 'poster.jpg'),
    violations,
  };

  if (!report.passed)
    throw Object.assign(new Error(`check failed for ${outBase}:\n- ${violations.join('\n- ')}`), {
      report,
      stage: 'gates',
    });
  for (const name of Object.keys(images))
    fs.copyFileSync(path.join(runDir, name), checkedPath(path.join(archive, name)), fs.constants.COPYFILE_FICLONE);
  writeJson(path.join(archive, 'report.json'), report);
  publishReport(runDir, report);
  if (advisories.length > 0) {
    console.warn(`[check WARN] ${advisories.length} advisory item(s) for ${outBase}:\n- ${advisories.join('\n- ')}`);
  }
  console.log(
    `[check] PASS ${outBase} | dur=${actualDur.toFixed(2)}s | LUFS=${lufs} TP=${truePeak} | rich=${richRes.meanDiff.toFixed(3)} | events=${events.length} | det=OK | advisories=${advisories.length}`
  );
  return report;
}
