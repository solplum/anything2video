import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, resolveFilmContext} from './catalog.mjs';
import {runMusicStage} from './music.mjs';
import {bundleAndSelect, createTempPublicDir, resolveFilmInputs, scanSourceHygiene} from './remotion-host.mjs';

function fmtSrtTime(frame, fps = 30) {
  const ms = Math.max(0, Math.round(((frame - 1) / fps) * 1000));
  const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
  const m = String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
  const rem = String(ms % 1000).padStart(3, '0');
  return `${h}:${m}:${s},${rem}`;
}

export function writeSrt(timeline, outPath) {
  const blocks = [];
  let n = 1;
  for (const s of timeline.sentences) {
    for (const sub of s.subs) {
      blocks.push(`${n++}\n${fmtSrtTime(sub.from, timeline.fps || 30)} --> ${fmtSrtTime(sub.to, timeline.fps || 30)}\n${sub.text}\n`);
    }
  }
  fs.writeFileSync(outPath, blocks.join('\n'));
}

function copyDirRecursive(src, dst) {
  fs.rmSync(dst, {recursive: true, force: true});
  fs.mkdirSync(dst, {recursive: true});
  for (const ent of fs.readdirSync(src, {withFileTypes: true})) {
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) copyDirRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

export async function runRender(argv) {
  let filmArg;
  let noSubtitles = false;
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--no-subtitles') noSubtitles = true;
    else if (k === '--film') filmArg = argv[++i];
    else throw new Error(`Unknown flag for render: ${k}`);
  }

  const {film, runDir} = resolveFilmContext(filmArg);
  const {entryPath, filmDir, script, timeline} = resolveFilmInputs(film, runDir);

  const hygieneIssues = scanSourceHygiene(filmDir);
  if (hygieneIssues.length > 0) {
    throw new Error(`Render refused due to source hygiene violations in ${film.filmDir}:\n- ${hygieneIssues.join('\n- ')}`);
  }

  const durSec = timeline.totalFrames / (timeline.fps || 30);
  const pubDir = createTempPublicDir(runDir, 'render', Math.ceil(durSec) + 1);
  let serveUrl;

  try {
    const inputProps = {
      style: film.style,
      slug: film.slug,
      script,
      timeline,
      audioSrc: 'audio.wav',
      noSubtitles,
    };

    const sel = await bundleAndSelect({entryPath, pubDir, inputProps});
    serveUrl = sel.serveUrl;
    const {composition, renderer, browserExecutable} = sel;
    const manifest = composition.props?.manifest;
    if (!manifest || !Array.isArray(manifest.events) || !Array.isArray(manifest.texts)) {
      throw new Error('calculateMetadata did not return a valid manifest (events + texts)');
    }

    const eventsPath = path.join(runDir, 'events.json');
    const textsPath = path.join(runDir, 'texts.json');
    fs.writeFileSync(eventsPath, JSON.stringify(manifest.events, null, 2) + '\n');
    fs.writeFileSync(textsPath, JSON.stringify(manifest.texts, null, 2) + '\n');

    const {wavPath} = runMusicStage({film, runDir, eventsPath});
    fs.copyFileSync(wavPath, path.join(pubDir, 'audio.wav'));

    // Re-bundle after writing the real mixed audio.wav so Remotion's staticFiles manifest and audio length match.
    fs.rmSync(serveUrl, {recursive: true, force: true});
    const selWithAudio = await bundleAndSelect({entryPath, pubDir, inputProps});
    serveUrl = selWithAudio.serveUrl;

    const outBase = `${film.slug}-${film.style}`;
    const mp4Path = path.join(runDir, `${outBase}.mp4`);
    const srtPath = path.join(runDir, `${outBase}.srt`);

    const t0 = Date.now();
    await selWithAudio.renderer.renderMedia({
      composition: selWithAudio.composition,
      serveUrl,
      codec: 'h264',
      audioCodec: 'aac',
      outputLocation: mp4Path,
      inputProps: selWithAudio.composition.props,
      browserExecutable: selWithAudio.browserExecutable,
      overwrite: true,
      logLevel: 'warn',
    });
    const renderSec = Number(((Date.now() - t0) / 1000).toFixed(2));
    const msPerFrame = Number(((renderSec * 1000) / Math.max(1, timeline.totalFrames)).toFixed(1));

    writeSrt(timeline, srtPath);
    copyDirRecursive(filmDir, path.join(runDir, 'film-src'));

    const meta = {
      slug: film.slug,
      style: film.style,
      mp4Path,
      srtPath,
      frames: timeline.totalFrames,
      fps: timeline.fps || 30,
      renderSec,
      msPerFrame,
      eventCount: manifest.events.length,
      textBlockCount: manifest.texts.length,
      noSubtitles,
    };
    fs.writeFileSync(path.join(runDir, 'render.meta.json'), JSON.stringify(meta, null, 2) + '\n');
    console.log(`[render] mp4=${mp4Path} frames=${timeline.totalFrames} render=${renderSec}s (${msPerFrame} ms/frame)`);
    if (msPerFrame > 400) {
      throw new Error(`Render speed ${msPerFrame} ms/frame exceeded 400 ms/frame limit`);
    }
    return meta;
  } finally {
    if (serveUrl) fs.rmSync(serveUrl, {recursive: true, force: true});
    fs.rmSync(pubDir, {recursive: true, force: true});
  }
}
