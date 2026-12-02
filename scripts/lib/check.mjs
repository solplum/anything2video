import {getAspectSpec} from './aspect.mjs';
import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR} from './catalog.mjs';
import {bundleAndSelect, scanSourceHygiene, selectBundle, verifySelection, remotionOptions} from './remotion-host.mjs';

import {checkedPath, fileDigest, writeJson} from './files.mjs';
import {verifyProvenance} from './provenance.mjs';
import {publishReport, withRunStage} from './run-state.mjs';
import {ffmpegLog} from './ffmpeg.mjs';

export const RICHNESS_THRESHOLD = 7.0;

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

export function checkReadability(texts, fps = 30, durationInFrames = null, aspect = '16:9') {
  const {width, safeBottom} = getAspectSpec(aspect);
  const violations = [];
  if (!Array.isArray(texts) || texts.length === 0) {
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
  if (!eligible) violations.push('At least one non-exempt text block required');
  return {passed: violations.length === 0, count: texts.length, violations};
}

export function checkSrt(contents, timeline) {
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
      lines.join('\n') !== cue.text ||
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

export function measureRichness(mp4Path, threshold = RICHNESS_THRESHOLD, stripOutPath = null, aspect = '16:9') {
  const spec = getAspectSpec(aspect);
  const pyBin = path.join(TEMPLATE_DIR, '.venv/bin/python');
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

export async function checkDeterminism({entryPath, pubDir, inputProps, totalFrames, bundle, expectedSelection, chromiumOptions, concurrency}) {
  const selected = bundle
    ? await selectBundle(bundle, inputProps, chromiumOptions)
    : await bundleAndSelect({entryPath, pubDir, inputProps, chromiumOptions});
  try {
    if (expectedSelection) verifySelection(expectedSelection, selected.composition);
    return await compareFrames(selected, inputProps, totalFrames, concurrency);
  } finally {
    if (!bundle) fs.rmSync(selected.serveUrl, {recursive: true, force: true});
  }
}

export async function compareFrames({composition, renderer, serveUrl, browserExecutable, chromiumOptions}, inputProps, totalFrames, concurrency = 1) {
  const frames = [...new Set([0.18, 0.5, 0.82].map((f) => Math.round((totalFrames - 1) * f)))];
  const warmFrames = [...new Set([0, ...frames.flatMap((f) => [f - 2, f - 1, f])])]
    .filter((f) => f >= 0 && f < totalFrames)
    .sort((a, b) => a - b);
  const opts = {composition, serveUrl, browserExecutable, chromiumOptions, inputProps, imageFormat: 'png', logLevel: 'error'};
  const digest = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
  const hashes = {},
    warm = {};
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
      path.join(TEMPLATE_DIR, '.venv/bin/python'),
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

export function coversVideo(audio, video, packets) {
  if (
    ![audio.start_pts, audio.duration_ts, video.start_pts, video.duration_ts].every(Number.isFinite) ||
    !Array.isArray(packets) ||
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
  for (const packet of packets) {
    const side = packet.side_data_list?.find((s) => s.side_data_type === 'Skip Samples');
    const from = packet.pts * at + (side?.skip_samples || 0) / rate;
    const to = (packet.pts + packet.duration) * at - (side?.discard_padding || 0) / rate;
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

export async function runCheck(argv) {
  let filmArg;
  let threshold = RICHNESS_THRESHOLD;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--film') filmArg = argv[++i];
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
      return await checkDelivery({film, runDir, workDir, threshold, setPhase});
    } finally {
      fs.rmSync(workDir, {recursive: true, force: true});
    }
  });
}

async function checkDelivery({film, runDir, workDir, threshold, setPhase}) {
  const spec = getAspectSpec(film.aspect);
  setPhase('provenance');
  const {meta: renderMeta, archive} = verifyProvenance(runDir, film);
  const timeline = JSON.parse(fs.readFileSync(path.join(runDir, 'timeline.json'), 'utf8'));
  const outBase = `${film.slug}-${film.style}`;
  const mp4Path = path.join(runDir, outBase + '.mp4');
  const textsPath = path.join(runDir, 'texts.json'),
    eventsPath = path.join(runDir, 'events.json');
  const mixMetaPath = path.join(runDir, 'mix.meta.json'),
    filmSrcDir = path.join(runDir, 'film-src');
  const violations = [];

  setPhase('subtitles');
  checkSrt(fs.readFileSync(path.join(runDir, outBase + '.srt'), 'utf8'), timeline);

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

  const packets = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-select_streams',
        'a:0',
        '-show_packets',
        '-show_entries',
        'packet=pts,duration:packet_side_data=side_data_type,skip_samples,discard_padding',
        '-of',
        'json',
        mp4Path,
      ],
      {encoding: 'utf8', maxBuffer: 16 * 1024 * 1024}
    )
  ).packets;
  if (!aStream || !vStream || !coversVideo(aStream, vStream, packets))
    violations.push('AAC presentation does not cover video interval');
  if (violations.length) throw new Error(violations.join('; '));
  if (threshold < RICHNESS_THRESHOLD) violations.push('Diagnostic richness threshold cannot certify a production PASS');
  setPhase('audio');
  const levels = measureAudio(mp4Path, workDir);
  const {lufs, truePeak} = levels;
  if (!levels.passed)
    violations.push(
      `Delivered AAC outside loudness limits: ${levels.integrated} LUFS, linear peak ${levels.truePeakLinear}`
    );
  const fps = timeline.fps;
  const narStart = (timeline.sentences[0].from - 1) / fps,
    narEnd = timeline.sentences.at(-1).to / fps;
  const {silBad, blkBad} = detectIntervals(mp4Path, narStart, narEnd, Number(aStream.sample_rate));
  if (silBad.length) violations.push(`silence >2.5s inside narration: ${JSON.stringify(silBad)}`);
  if (blkBad.length) violations.push(`black >0.5s detected: ${JSON.stringify(blkBad)}`);

  setPhase('readability');
  const texts = JSON.parse(fs.readFileSync(textsPath, 'utf8'));
  const readRes = checkReadability(texts, fps, renderMeta.selection.durationInFrames, spec.aspect);
  if (!readRes.passed) violations.push(...readRes.violations);

  setPhase('richness');
  const richnessStripPath = path.join(workDir, 'richness_strip.jpg');
  const richRes = measureRichness(mp4Path, threshold, richnessStripPath, spec.aspect);
  if (!richRes.passed) violations.push(...richRes.violations);

  setPhase('determinism');
  if (fileDigest(path.join(TEMPLATE_DIR, 'package-lock.json')) !== renderMeta.digests.dependencyLock) {
    throw new Error('Replay dependency lock differs from the render generation');
  }
  const detRes = await checkDeterminism({
    bundle: path.join(archive, 'bundle'),
    inputProps: renderMeta.renderProps,
    totalFrames: timeline.totalFrames,
    expectedSelection: renderMeta.selection,
    ...remotionOptions(film.style),
  });
  if (!detRes.passed) {
    violations.push(`determinism failed on frames ${detRes.mismatches.map((m) => m.frame).join(', ')}`);
  }

  // 7. Event count parity
  const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'));
  validateEvents(events, timeline.totalFrames);
  const mixMeta = JSON.parse(fs.readFileSync(mixMetaPath, 'utf8'));
  if (events.length === 0) violations.push('events.json has 0 foley events');
  if (events.length !== mixMeta.foleyEventCount) {
    violations.push(`event parity mismatch: manifest=${events.length} vs mix=${mixMeta.foleyEventCount}`);
  }

  // 8. Source hygiene in film-src/
  const hygieneIssues = scanSourceHygiene(filmSrcDir);
  if (hygieneIssues.length > 0) violations.push(...hygieneIssues);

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
    slug: film.slug,
    style: film.style,
    topic: film.topic,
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
    determinism: detRes,
    events: {
      manifest: events.length,
      mixed: mixMeta.foleyEventCount,
    },
    render: {renderSec: renderMeta.renderSec, msPerFrame: renderMeta.msPerFrame, generation: renderMeta.generation},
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
  console.log(
    `[check] PASS ${outBase} | dur=${actualDur.toFixed(2)}s | LUFS=${lufs} TP=${truePeak} | rich=${richRes.meanDiff.toFixed(3)} | events=${events.length} | det=OK`
  );
  return report;
}
