import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {TEMPLATE_DIR} from './catalog.mjs';
import {checkedPath, copyDirRecursive, disjoint, treeDigest, writeJson} from './files.mjs';
import {generationDir, renderDigests} from './provenance.mjs';
import {withRunStage} from './run-state.mjs';
import {runMusicStage} from './music.mjs';
import {
  bundleAndSelect,
  createTempPublicDir,
  resolveFilmInputs,
  scanSourceHygiene,
  selectionIdentity,
  verifySelection,
} from './remotion-host.mjs';

function fmtSrtTime(boundary, fps) {
  const ms = Math.round(boundary * 1000 / fps);
  const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
  const m = String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
  const rem = String(ms % 1000).padStart(3, '0');
  return `${h}:${m}:${s},${rem}`;
}

export function writeSrt(timeline, outPath) {
  if (timeline.fps !== 30) throw new Error('SRT requires a 30 fps timeline');
  const blocks = [];
  let n = 1;
  for (const s of timeline.sentences) {
    for (const sub of s.subs) {
      blocks.push(
        `${n++}\n${fmtSrtTime(sub.from - 1, timeline.fps)} --> ${fmtSrtTime(sub.to, timeline.fps)}\n${sub.text}\n`
      );
    }
  }
  fs.writeFileSync(outPath, blocks.join('\n'));
}

function checkRenderSpeed(elapsedMs, frames) {
  const msPerFrame = elapsedMs / frames;
  if (!Number.isFinite(msPerFrame) || msPerFrame > 400)
    throw new Error(`Render speed ${msPerFrame} ms/frame exceeded 400 ms/frame limit`);
  return msPerFrame;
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

  return withRunStage(filmArg, 'render', (ctx) => renderFilm(ctx, noSubtitles));
}

async function renderFilm({film, runDir, owner, setPhase}, noSubtitles) {
  const {entryPath, filmDir, script, timeline} = resolveFilmInputs(film, runDir);

  const hygieneIssues = scanSourceHygiene(filmDir);
  if (hygieneIssues.length > 0) {
    throw new Error(
      `Render refused due to source hygiene violations in ${film.filmDir}:\n- ${hygieneIssues.join('\n- ')}`
    );
  }

  const generation = randomUUID();
  const archive = generationDir(runDir, generation);
  const snapshot = path.join(runDir, 'film-src');
  disjoint(filmDir, snapshot);
  const stage = fs.mkdtempSync(path.join(runDir, '.render-'));
  let pubDir;
  let firstBundle;
  let finalBundle;
  try {
    const base = `${film.slug}-${film.style}`;
    const renderProps = {style: film.style, slug: film.slug, script, timeline, audioSrc: 'audio.wav', noSubtitles};
    copyDirRecursive(filmDir, path.join(stage, 'film-src'));
    for (const name of ['film.json', 'timeline.json', 'script.json', 'audio_narration.wav']) {
      fs.copyFileSync(checkedPath(path.join(runDir, name)), path.join(stage, name), fs.constants.COPYFILE_FICLONE);
    }
    pubDir = createTempPublicDir(runDir, 'render', timeline.totalFrames / timeline.fps + 1);
    const options = {entryPath, inputProps: renderProps, pubDir};
    const first = await bundleAndSelect(options);
    firstBundle = first.serveUrl;
    const selection = selectionIdentity(first.composition);
    const {events, texts} = selection.manifest;
    const eventsPath = path.join(stage, 'events.json');
    writeJson(eventsPath, events);
    writeJson(path.join(stage, 'texts.json'), texts);
    const {wavPath} = runMusicStage({film, runDir, owner, workDir: stage, inputDir: stage, eventsPath});
    fs.copyFileSync(wavPath, path.join(pubDir, 'audio.wav'));

    const sourceArchive = path.join(stage, 'source');
    const selected = await bundleAndSelect({...options, sourceArchive});
    finalBundle = selected.serveUrl;
    setPhase('render-selection');
    verifySelection(selection, selected.composition);
    if (treeDigest(filmDir) !== treeDigest(path.join(stage, 'film-src')))
      throw new Error('Film source changed during render setup');
    if (selection.durationInFrames !== timeline.totalFrames || selection.fps !== timeline.fps)
      throw new Error('Composition disagrees with timeline');
    const mp4 = base + '.mp4',
      srt = base + '.srt';
    setPhase('render-encode');
    const start = performance.now();
    await selected.renderer.renderMedia({
      composition: selected.composition,
      serveUrl: finalBundle,
      inputProps: renderProps,
      codec: 'h264',
      audioCodec: 'aac',
      outputLocation: path.join(stage, mp4),
      browserExecutable: selected.browserExecutable,
      logLevel: 'warn',
    });
    const elapsed = performance.now() - start;
    setPhase('render-speed');
    const msPerFrame = checkRenderSpeed(elapsed, timeline.totalFrames);
    setPhase('render-publication');
    writeSrt(timeline, path.join(stage, srt));
    fs.renameSync(finalBundle, path.join(stage, 'bundle'));
    finalBundle = null;
    const deps = path.join(sourceArchive, 'template');
    fs.mkdirSync(deps, {recursive: true});
    fs.copyFileSync(path.join(TEMPLATE_DIR, 'package-lock.json'), path.join(deps, 'package-lock.json'));
    const meta = {
      generation,
      slug: film.slug,
      style: film.style,
      renderProps,
      selection,
      noSubtitles,
      frames: timeline.totalFrames,
      fps: timeline.fps,
      renderSec: elapsed / 1000,
      msPerFrame,
      mp4Path: path.join(runDir, mp4),
      srtPath: path.join(runDir, srt),
      eventCount: events.length,
      textBlockCount: texts.length,
      digests: renderDigests(stage, stage, film),
    };
    const outputs = [
      mp4,
      srt,
      'audio_mix.wav',
      'audio_raw_mix.wav',
      'audio_foley.wav',
      'foley.meta.json',
      'mix.meta.json',
      'events.json',
      'texts.json',
    ];
    for (const name of outputs) checkedPath(path.join(runDir, name));
    writeJson(path.join(stage, 'render.meta.json'), meta);
    fs.mkdirSync(path.dirname(archive), {recursive: true});
    fs.renameSync(stage, archive);
    // Archive bytes stay immutable even if an editor changes a current file in place.
    fs.mkdirSync(stage);
    for (const name of outputs) {
      fs.copyFileSync(path.join(archive, name), path.join(stage, name), fs.constants.COPYFILE_FICLONE);
      fs.renameSync(path.join(stage, name), path.join(runDir, name));
    }
    copyDirRecursive(path.join(archive, 'film-src'), snapshot);
    writeJson(path.join(runDir, 'render.meta.json'), meta);
    console.log(`[render] ${meta.mp4Path} generation=${generation} (${msPerFrame.toFixed(1)} ms/frame)`);
    return meta;
  } finally {
    for (const dir of [pubDir, firstBundle, finalBundle, stage])
      if (dir) fs.rmSync(dir, {recursive: true, force: true});
  }
}
