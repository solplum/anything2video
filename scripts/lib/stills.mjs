import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {resolveFilmContext} from './catalog.mjs';
import {bundleAndSelect, createTempPublicDir, resolveFilmInputs, scanSourceHygiene} from './remotion-host.mjs';

import {component, checkedPath, disjoint} from './files.mjs';

export async function runStills(argv) {
  let filmArg;
  let timesArg = '2,12,24';
  let outDirArg = 'stills';
  let prefix = 'still';
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--film') filmArg = argv[++i];
    else if (k === '--times') timesArg = argv[++i];
    else if (k === '--outdir') outDirArg = argv[++i];
    else if (k === '--prefix') prefix = argv[++i];
    else throw new Error(`Unknown flag for stills: ${k}`);
  }

  component(prefix, 'prefix');
  const {film, runDir} = resolveFilmContext(filmArg);
  const {entryPath, filmDir, script, timeline} = resolveFilmInputs(film, runDir);
  const hygieneIssues = scanSourceHygiene(filmDir);
  if (hygieneIssues.length > 0) {
    throw new Error(`Stills refused due to source hygiene violations:\n- ${hygieneIssues.join('\n- ')}`);
  }

  const times = timesArg
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n >= 0);
  if (times.length === 0) throw new Error('--times must contain at least one valid timestamp in seconds');

  const outDir = path.isAbsolute(outDirArg) ? outDirArg : path.join(runDir, outDirArg);
  disjoint(outDir, filmDir);
  fs.mkdirSync(outDir, {recursive: true});

  const pubDir = createTempPublicDir(runDir, 'stills', 2);
  let serveUrl;
  const outputs = [];

  try {
    const sel = await bundleAndSelect({
      entryPath,
      pubDir,
      inputProps: {style: film.style, slug: film.slug, script, timeline, audioSrc: 'audio.wav'},
    });
    serveUrl = sel.serveUrl;
    const {composition, renderer, browserExecutable} = sel;
    const fps = composition.fps || 30;
    const maxFrame = Math.max(0, composition.durationInFrames - 1);

    for (const sec of times) {
      const frame = Math.min(maxFrame, Math.max(0, Math.round(sec * fps)));
      const outPng = path.join(outDir, `${prefix}_${sec.toFixed(2).replace('.', '_')}s_f${frame}.png`);
      checkedPath(outPng);
      await renderer.renderStill({
        composition,
        serveUrl,
        output: outPng,
        frame,
        imageFormat: 'png',
        inputProps: composition.props,
        browserExecutable,
        overwrite: true,
        logLevel: 'error',
      });
      outputs.push(outPng);
    }

    const check480 = path.join(outDir, `${prefix}_480w.jpg`);
    checkedPath(check480);
    const cols = Math.min(3, outputs.length);
    const rows = Math.ceil(outputs.length / cols);
    const inputArgs = outputs.flatMap((p) => ['-i', p]);
    const filterInputs = outputs.map((_, idx) => `[${idx}:v]scale=480:270[v${idx}]`).join(';');
    const stackRefs = outputs.map((_, idx) => `[v${idx}]`).join('');
    const filter = `${filterInputs};${stackRefs}xstack=inputs=${outputs.length}:layout=${outputs
      .map((_, idx) => `${(idx % cols) * 480}_${Math.floor(idx / cols) * 270}`)
      .join('|')}[out]`;

    if (outputs.length === 1) {
      execFileSync('ffmpeg', ['-y', '-i', outputs[0], '-vf', 'scale=480:270', check480], {stdio: 'pipe'});
    } else {
      execFileSync('ffmpeg', ['-y', ...inputArgs, '-filter_complex', filter, '-map', '[out]', '-frames:v', '1', check480], {
        stdio: 'pipe',
      });
    }

    console.log(`[stills] rendered ${outputs.length} PNG(s) + ${check480}`);
    return {outputs, check480, outDir, rows, cols};
  } finally {
    if (serveUrl) fs.rmSync(serveUrl, {recursive: true, force: true});
    fs.rmSync(pubDir, {recursive: true, force: true});
  }
}
