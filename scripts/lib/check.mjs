import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR, resolveFilmContext} from './catalog.mjs';
import {bundleAndSelect, createTempPublicDir, resolveFilmInputs, scanSourceHygiene} from './remotion-host.mjs';

export const RICHNESS_THRESHOLD = 7.0;

export function countTextChars(text) {
  let cjk = 0;
  let other = 0;
  for (const ch of Array.from(String(text ?? ''))) {
    if (/\s/.test(ch)) continue;
    if (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) cjk++;
    else other++;
  }
  return {cjk, other};
}

export function checkReadability(texts, fps = 30) {
  const violations = [];
  if (!Array.isArray(texts) || texts.length === 0) {
    return {passed: false, count: 0, violations: ['texts.json is empty (at least 1 non-subtitle text block required)']};
  }
  for (const tb of texts) {
    if (tb.pass) continue;
    if (!Number.isFinite(tb.fontSize) || tb.fontSize < 40) {
      violations.push(`text "${tb.id}": fontSize ${tb.fontSize} < 40px`);
    }
    const [x0, y0, x1, y1] = tb.box || [0, 0, 0, 0];
    if (x0 < 0 || y0 < 0 || x1 > 1920 || y1 > 910 || x1 <= x0 || y1 <= y0) {
      violations.push(`text "${tb.id}": box [${x0},${y0},${x1},${y1}] out of safe area [0,0,1920,910]`);
    }
    const {cjk, other} = countTextChars(tb.text);
    const requiredSec = cjk / 4.5 + other / 15 + 1.0;
    const visibleSec = Math.max(0, (tb.toFrame - tb.writeEndFrame + 1) / fps);
    if (visibleSec + 1e-6 < requiredSec) {
      violations.push(
        `text "${tb.id}" ("${tb.text}"): visible ${visibleSec.toFixed(2)}s < required ${requiredSec.toFixed(2)}s (cjk=${cjk}, other=${other})`
      );
    }
  }
  return {passed: violations.length === 0, count: texts.length, violations};
}

export function measureRichness(mp4Path, threshold = RICHNESS_THRESHOLD, stripOutPath = null) {
  const pyBin = path.join(TEMPLATE_DIR, '.venv/bin/python');
  const script = `
import json, subprocess, sys
import numpy as np
from PIL import Image

mp4 = sys.argv[1]
strip_out = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else None
raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', mp4, '-vf', 'fps=1/2.5,scale=480:270', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
frame_bytes = 480 * 270 * 3
n = len(raw) // frame_bytes
frames = np.frombuffer(raw[:n * frame_bytes], dtype=np.uint8).reshape((n, 270, 480, 3))
sub_cut = int(round(270 * (1.0 - 170.0 / 1080.0)))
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
    canvas = Image.new('RGB', (cols * 480, rows * 270), (16, 16, 16))
    for idx in range(n):
        im = Image.fromarray(frames[idx])
        r, c = divmod(idx, cols)
        canvas.paste(im, (c * 480, r * 270))
    canvas.save(strip_out, quality=88)

print(json.dumps({
    'sampleCount': n,
    'diffs': [round(d, 2) for d in diffs],
    'meanDiff': round(mean_diff, 3),
    'maxConsecLowPairs': max_consec_low,
    'maxConsecStaticSec': round(max_consec_low * 2.5, 2),
}))
`;
  const rawJson = execFileSync(pyBin, ['-c', script, mp4Path, stripOutPath || ''], {encoding: 'utf8'}).trim();
  const data = JSON.parse(rawJson);
  const violations = [];
  if (data.meanDiff < threshold) {
    violations.push(`richness meanDiff ${data.meanDiff} < threshold ${threshold}`);
  }
  if (data.maxConsecLowPairs >= 2) {
    violations.push(`richness static stretch ${data.maxConsecStaticSec}s >= 5.0s (${data.maxConsecLowPairs} consecutive pairs < 2.5)`);
  }
  return {...data, threshold, passed: violations.length === 0, violations};
}

export async function checkDeterminism({entryPath, pubDir, inputProps, totalFrames}) {
  const sel = await bundleAndSelect({entryPath, pubDir, inputProps});
  const {serveUrl, composition, renderer, browserExecutable} = sel;
  const maxF = Math.max(0, totalFrames - 1);
  const f1 = Math.min(maxF, Math.max(0, Math.round(maxF * 0.18)));
  const f2 = Math.min(maxF, Math.max(0, Math.round(maxF * 0.5)));
  const f3 = Math.min(maxF, Math.max(0, Math.round(maxF * 0.82)));
  const framesA = [f1, f2, f3];
  const framesB = [f3, f1, f2];
  const outDir = path.join(pubDir, 'det');
  fs.mkdirSync(outDir, {recursive: true});

  try {
    const hashFrame = async (f, tag) => {
      const fp = path.join(outDir, `${tag}_f${f}.png`);
      await renderer.renderStill({
        composition,
        serveUrl,
        output: fp,
        frame: f,
        imageFormat: 'png',
        inputProps: composition.props,
        browserExecutable,
        overwrite: true,
        logLevel: 'error',
      });
      return crypto.createHash('sha256').update(fs.readFileSync(fp)).digest('hex');
    };

    const hashesA = {};
    for (const f of framesA) hashesA[f] = await hashFrame(f, 'A');
    const hashesB = {};
    for (const f of framesB) hashesB[f] = await hashFrame(f, 'B');

    const mismatches = [];
    for (const f of framesA) {
      if (hashesA[f] !== hashesB[f]) {
        mismatches.push({frame: f, shaA: hashesA[f], shaB: hashesB[f]});
      }
    }
    return {passed: mismatches.length === 0, frames: framesA, hashes: hashesA, mismatches};
  } finally {
    fs.rmSync(serveUrl, {recursive: true, force: true});
  }
}

export async function runCheck(argv) {
  let filmArg;
  let threshold = RICHNESS_THRESHOLD;
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--film') filmArg = argv[++i];
    else if (k === '--richness-threshold') threshold = Number(argv[++i]);
    else throw new Error(`Unknown flag for check: ${k}`);
  }

  const {film, runDir} = resolveFilmContext(filmArg);
  const {entryPath, script, timeline} = resolveFilmInputs(film, runDir);
  const outBase = `${film.slug}-${film.style}`;
  const mp4Path = path.join(runDir, `${outBase}.mp4`);
  const srtPath = path.join(runDir, `${outBase}.srt`);
  const eventsPath = path.join(runDir, 'events.json');
  const textsPath = path.join(runDir, 'texts.json');
  const mixMetaPath = path.join(runDir, 'mix.meta.json');
  const filmSrcDir = path.join(runDir, 'film-src');

  for (const req of [mp4Path, srtPath, eventsPath, textsPath, mixMetaPath]) {
    if (!fs.existsSync(req)) throw new Error(`Missing required render artifact for check: ${req}`);
  }

  const violations = [];

  // 1. Stream + duration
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
    if (vStream.width !== 1920 || vStream.height !== 1080) violations.push(`resolution ${vStream.width}x${vStream.height} != 1920x1080`);
    if (vStream.r_frame_rate !== '30/1') violations.push(`fps ${vStream.r_frame_rate} != 30/1`);
  }
  if (!aStream) violations.push('missing audio stream');
  else if (aStream.codec_name !== 'aac') violations.push(`audio codec ${aStream.codec_name} != aac`);

  if (Math.abs(actualDur - expectedDur) > 0.1) {
    violations.push(`duration ${actualDur.toFixed(3)}s differs from expected ${expectedDur.toFixed(3)}s by > 0.1s`);
  }

  // 2. Loudness (-16 +- 1 LUFS, true peak <= -1.5)
  const ebuLog = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${mp4Path}" -af ebur128=peak=true -f null - 2>&1`], {
    encoding: 'utf8',
  });
  const summaryIdx = ebuLog.lastIndexOf('Summary:');
  const summaryTail = summaryIdx >= 0 ? ebuLog.slice(summaryIdx) : ebuLog;
  const lufsMatch = summaryTail.match(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/);
  const tpMatch = summaryTail.match(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/);
  const lufs = lufsMatch ? Number(lufsMatch[1]) : null;
  const truePeak = tpMatch ? Number(tpMatch[1]) : null;
  if (lufs === null || lufs < -17.0 || lufs > -15.0) {
    violations.push(`integrated loudness ${lufs} LUFS outside [-17.0, -15.0]`);
  }
  if (truePeak === null || truePeak > -1.5) {
    violations.push(`true peak ${truePeak} dBFS > -1.5`);
  }

  // 3. Silence > 2.5s in narration + black > 0.5s
  const fps = timeline.fps || 30;
  const narStart = timeline.sentences.length ? (timeline.sentences[0].from - 1) / fps : 0;
  const narEnd = timeline.sentences.length ? timeline.sentences[timeline.sentences.length - 1].to / fps : actualDur;
  const silLog = execFileSync(
    'sh',
    ['-c', `ffmpeg -hide_banner -i "${mp4Path}" -af "silencedetect=noise=-45dB:d=2.5" -f null - 2>&1`],
    {encoding: 'utf8'}
  );
  const silBad = [];
  for (const m of silLog.matchAll(/silence_start:\s*([\d.]+)[\s\S]*?silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/g)) {
    const st = Number(m[1]), en = Number(m[2]), d = Number(m[3]);
    if (en > narStart && st < narEnd && d > 2.5) silBad.push({st, en, d});
  }
  if (silBad.length > 0) violations.push(`silence >2.5s inside narration: ${JSON.stringify(silBad)}`);

  const blkLog = execFileSync(
    'sh',
    ['-c', `ffmpeg -hide_banner -i "${mp4Path}" -vf "blackdetect=d=0.5:pix_th=0.10" -f null - 2>&1`],
    {encoding: 'utf8'}
  );
  const blkBad = [...blkLog.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g)].map((m) => ({
    st: Number(m[1]),
    en: Number(m[2]),
    d: Number(m[3]),
  }));
  if (blkBad.length > 0) violations.push(`black >0.5s detected: ${JSON.stringify(blkBad)}`);

  // 4. Readability
  const texts = JSON.parse(fs.readFileSync(textsPath, 'utf8'));
  const readRes = checkReadability(texts, fps);
  if (!readRes.passed) violations.push(...readRes.violations);

  // 5. Richness
  const richnessStripPath = path.join(runDir, 'richness_strip.jpg');
  const richRes = measureRichness(mp4Path, threshold, richnessStripPath);
  if (!richRes.passed) violations.push(...richRes.violations);

  // 6. Determinism
  const pubDir = createTempPublicDir(runDir, 'detcheck', 2);
  let detRes;
  try {
    detRes = await checkDeterminism({
      entryPath,
      pubDir,
      inputProps: {style: film.style, slug: film.slug, script, timeline, audioSrc: 'audio.wav'},
      totalFrames: timeline.totalFrames,
    });
  } finally {
    fs.rmSync(pubDir, {recursive: true, force: true});
  }
  if (!detRes.passed) {
    violations.push(`determinism failed on frames ${detRes.mismatches.map((m) => m.frame).join(', ')}`);
  }

  // 7. Event count parity
  const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'));
  const mixMeta = JSON.parse(fs.readFileSync(mixMetaPath, 'utf8'));
  if (events.length === 0) violations.push('events.json has 0 foley events');
  if (events.length !== mixMeta.foleyEventCount) {
    violations.push(`event parity mismatch: manifest=${events.length} vs mix=${mixMeta.foleyEventCount}`);
  }

  // 8. Source hygiene in film-src/
  const hygieneIssues = scanSourceHygiene(filmSrcDir);
  if (hygieneIssues.length > 0) violations.push(...hygieneIssues);

  // Contact sheet & poster
  const contactPath = path.join(runDir, 'contact.jpg');
  const posterPath = path.join(runDir, 'poster.jpg');
  const contactFps = Math.max(0.2, 20 / Math.max(1, actualDur)).toFixed(4);
  execFileSync('ffmpeg', ['-y', '-i', mp4Path, '-vf', `fps=${contactFps},scale=480:270,tile=5x4`, '-frames:v', '1', contactPath], {
    stdio: 'pipe',
  });
  const posterTime = (actualDur * 0.42).toFixed(2);
  execFileSync('ffmpeg', ['-y', '-ss', posterTime, '-i', mp4Path, '-frames:v', '1', '-q:v', '2', posterPath], {
    stdio: 'pipe',
  });

  const renderMeta = fs.existsSync(path.join(runDir, 'render.meta.json'))
    ? JSON.parse(fs.readFileSync(path.join(runDir, 'render.meta.json'), 'utf8'))
    : {};

  const report = {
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
    render: renderMeta,
    contactSheet: contactPath,
    poster: posterPath,
    violations,
  };

  const reportPath = path.join(runDir, 'report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');

  if (!report.passed) {
    throw new Error(`check failed for ${outBase}:\n- ${violations.join('\n- ')}`);
  }
  console.log(
    `[check] PASS ${outBase} | dur=${actualDur.toFixed(2)}s | LUFS=${lufs} TP=${truePeak} | rich=${richRes.meanDiff} | events=${events.length} | det=OK`
  );
  return report;
}
