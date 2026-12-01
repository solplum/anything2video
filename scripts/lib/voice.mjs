import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR, resolveFilmContext, sha256} from './catalog.mjs';
import {validateScript} from './check-script.mjs';

export function runVoice(argv) {
  let filmArg;
  let force = false;
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--force') force = true;
    else if (k === '--film') filmArg = argv[++i];
    else throw new Error(`Unknown flag for voice: ${k}`);
  }

  const {film, runDir} = resolveFilmContext(filmArg);
  const scriptPath = path.join(runDir, 'script.json');
  if (!fs.existsSync(scriptPath)) throw new Error(`script.json not found: ${scriptPath}`);
  const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
  const errors = validateScript(script, []);
  if (errors.length > 0) {
    throw new Error(`Invalid script.json before voice:\n- ${errors.join('\n- ')}`);
  }

  const narrLines = [];
  script.beats.forEach((b, idx) => {
    const chTitle = b.intent.replace(/[\r\n]/g, ' ').trim();
    narrLines.push(`# CHAPTER ${idx + 1} ${chTitle}`);
    for (const line of b.narration) {
      narrLines.push(line.replace(/[\r\n]/g, ' ').trim());
    }
  });
  const narrText = narrLines.join('\n') + '\n';
  const sig = sha256(narrText);

  const outTimeline = path.join(runDir, 'timeline.json');
  const outWav = path.join(runDir, 'audio_narration.wav');
  const metaPath = path.join(runDir, 'voice.meta.json');

  if (!force && fs.existsSync(outTimeline) && fs.existsSync(outWav) && fs.existsSync(metaPath)) {
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    if (meta.sig === sig) {
      console.log(`[voice] cached -> ${outTimeline}`);
      return JSON.parse(fs.readFileSync(outTimeline, 'utf8'));
    }
  }

  const key = (process.env.MINIMAX_API_KEY || '').trim();
  if (!key) throw new Error('Missing MINIMAX_API_KEY for TTS voice stage');
  const pyBin = path.join(TEMPLATE_DIR, '.venv/bin/python');
  if (!fs.existsSync(pyBin)) throw new Error(`Missing Python venv at ${pyBin}`);

  const t0 = Date.now();
  const vp = path.join(runDir, 'voice_proj');
  for (const sub of ['scripts', 'script', 'src/common', 'public/assets/v']) {
    fs.mkdirSync(path.join(vp, sub), {recursive: true});
  }
  fs.writeFileSync(
    path.join(vp, 'project.json'),
    JSON.stringify({schemaVersion: 1, status: 'draft', slug: 'v', fps: 30, width: 1920, height: 1080}, null, 2)
  );
  fs.writeFileSync(path.join(vp, 'src/config.ts'), `export const VIDEO = { slug: 'v', lang: 'zh' };\n`);
  fs.writeFileSync(path.join(vp, 'script/narration.txt'), narrText);
  for (const py of ['tts_build.py', 'narration_lib.py', 'voice_fx.py', 'audio_project.py']) {
    fs.copyFileSync(path.join(REPO_ROOT, 'scripts', py), path.join(vp, 'scripts', py));
  }

  execFileSync(pyBin, [path.join(vp, 'scripts/tts_build.py'), '--force'], {
    cwd: vp,
    stdio: 'inherit',
    env: {
      ...process.env,
      TTS_ENGINE: 'minimax',
      MINIMAX_SPEED: '1.15',
      LEAD: '10',
      CHAPTER_GAP: '16',
      GAP: '8',
      TAIL: '45',
    },
  });

  const rawTl = JSON.parse(fs.readFileSync(path.join(vp, 'script/timeline.json'), 'utf8'));
  fs.copyFileSync(path.join(vp, 'public/assets/v/audio_narration.wav'), outWav);

  let cursor = 0;
  const starts = script.beats.map((b) => {
    const first = rawTl.sentences[cursor];
    cursor += b.narration.length;
    return first ? first.from : 1;
  });

  cursor = 0;
  const beats = script.beats.map((b, idx) => {
    const startIdx = cursor;
    const count = b.narration.length;
    cursor += count;
    const from = idx === 0 ? 1 : Math.max(1, starts[idx] - 12);
    const to =
      idx === script.beats.length - 1
        ? rawTl.total_frames
        : Math.max(from, starts[idx + 1] - 12 - 1);
    return {id: b.id, intent: b.intent, from, to, sentenceStartIdx: startIdx, sentenceCount: count};
  });

  const sentenceBeatIds = new Array(rawTl.sentences.length);
  for (const bt of beats) {
    for (let k = bt.sentenceStartIdx; k < bt.sentenceStartIdx + bt.sentenceCount; k++) {
      sentenceBeatIds[k] = bt.id;
    }
  }

  const sentences = rawTl.sentences.map((s, idx) => ({
    id: s.id,
    beatId: sentenceBeatIds[idx] ?? beats[0]?.id ?? 'B01',
    from: s.from,
    to: s.to,
    text: s.text,
    subs: s.subs,
  }));

  const timeline = {
    fps: rawTl.fps || 30,
    totalFrames: rawTl.total_frames,
    sentences,
    beats,
  };
  fs.writeFileSync(outTimeline, JSON.stringify(timeline, null, 2) + '\n');
  const voiceSec = Number(((Date.now() - t0) / 1000).toFixed(2));
  fs.writeFileSync(metaPath, JSON.stringify({sig, voiceSec, slug: film.slug, style: film.style}, null, 2) + '\n');
  console.log(`[voice] ${timeline.totalFrames} frames (${(timeline.totalFrames / 30).toFixed(2)}s) -> ${outTimeline}`);
  return timeline;
}
