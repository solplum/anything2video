import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {resolveFilmContext, getStyleMeta} from './catalog.mjs';
import {filmContractFromConfig} from './contract.mjs';
import {bundleAndSelect, createTempPublicDir, resolveFilmInputs, scanSourceHygiene, remotionOptions} from './remotion-host.mjs';

import {getAspectSpec} from './aspect.mjs';
import {component, checkedPath, disjoint} from './files.mjs';
import {argumentValue} from './init.mjs';

export async function runStills(argv) {
  let filmArg;
  let timesArg = '2,12,24';
  let outDirArg = 'stills';
  let prefix = 'still';
  let aspectArg;
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--film') filmArg = argv[++i];
    else if (k === '--times') timesArg = argv[++i];
    else if (k === '--outdir') outDirArg = argv[++i];
    else if (k === '--prefix') prefix = argv[++i];
    else if (k === '--aspect') aspectArg = argumentValue(argv, i++);
    else throw new Error(`Unknown flag for stills: ${k}`);
  }

  component(prefix, 'prefix');
  const times = timesArg
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n >= 0);
  if (times.length === 0) throw new Error('--times must contain at least one valid timestamp in seconds');

  return renderStills(resolveFilmContext(filmArg), {outDirArg, prefix, aspectArg}, (composition) => {
    const fps = composition.fps || 30;
    const maxFrame = Math.max(0, composition.durationInFrames - 1);
    return times.map((sec) => ({sec, frame: Math.min(maxFrame, Math.round(sec * fps))}));
  });
}

export async function renderStills({film, runDir}, {outDirArg, prefix, aspectArg}, selectFrames) {
  const {entryPath, filmDir, script, timeline} = resolveFilmInputs(film, runDir);
  const contract = filmContractFromConfig(film, getStyleMeta(film.style));
  const {aspect, stillW, stillH} = getAspectSpec(aspectArg ?? film.aspect);
  const {chromiumOptions} = remotionOptions(film.style);
  const hygieneIssues = scanSourceHygiene(filmDir);
  if (hygieneIssues.length > 0) {
    throw new Error(`Stills refused due to source hygiene violations:\n- ${hygieneIssues.join('\n- ')}`);
  }

  const outDir = path.isAbsolute(outDirArg) ? outDirArg : path.join(runDir, outDirArg);
  disjoint(outDir, filmDir);
  fs.mkdirSync(outDir, {recursive: true});

  const {pubDir, assetsManifest} = createTempPublicDir(runDir, 'stills', 2, {withAssets: true});
  let serveUrl;
  const outputs = [];

  try {
    const sel = await bundleAndSelect({
      entryPath,
      pubDir,
      chromiumOptions,
      inputProps: {
        style: film.style,
        slug: film.slug,
        script,
        timeline,
        audioSrc: 'audio.wav',
        aspect,
        subtitleMode: contract.subtitleMode,
        contract,
        assetsManifest,
      },
    });
    serveUrl = sel.serveUrl;
    const {composition, renderer, browserExecutable} = sel;
    const samples = selectFrames(composition);
    for (const {frame, sec = frame / composition.fps} of samples) {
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
        chromiumOptions,
        overwrite: true,
        logLevel: 'error',
      });
      outputs.push(outPng);
    }

    const check480 = path.join(outDir, `${prefix}_${stillW}w.jpg`);
    checkedPath(check480);
    const cols = Math.min(3, outputs.length);
    const rows = Math.ceil(outputs.length / cols);
    const inputArgs = outputs.flatMap((p) => ['-i', p]);
    const filterInputs = outputs.map((_, idx) => `[${idx}:v]scale=${stillW}:${stillH}[v${idx}]`).join(';');
    const stackRefs = outputs.map((_, idx) => `[v${idx}]`).join('');
    const filter = `${filterInputs};${stackRefs}xstack=inputs=${outputs.length}:fill=black:layout=${outputs
      .map((_, idx) => `${(idx % cols) * stillW}_${Math.floor(idx / cols) * stillH}`)
      .join('|')}[out]`;

    if (outputs.length === 1) {
      execFileSync('ffmpeg', ['-y', '-i', outputs[0], '-vf', `scale=${stillW}:${stillH}`, check480], {stdio: 'pipe'});
    } else {
      execFileSync('ffmpeg', ['-y', ...inputArgs, '-filter_complex', filter, '-map', '[out]', '-frames:v', '1', check480], {
        stdio: 'pipe',
      });
    }

    console.log(`[stills] rendered ${outputs.length} PNG(s) + ${check480}`);
    return {outputs, check480, outDir, rows, cols, samples};
  } finally {
    if (serveUrl) fs.rmSync(serveUrl, {recursive: true, force: true});
    fs.rmSync(pubDir, {recursive: true, force: true});
  }
}
