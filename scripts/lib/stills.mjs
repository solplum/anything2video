import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {resolveFilmContext, getStyleMeta} from './catalog.mjs';
import {filmContractFromConfig} from './contract.mjs';
import {
  bundleFilm,
  createTempPublicDir,
  resolveFilmInputs,
  scanSourceHygiene,
  remotionOptions,
  selectBundle,
  withBrowser,
} from './remotion-host.mjs';

import {getAspectSpec} from './aspect.mjs';
import {component, checkedPath, disjoint} from './files.mjs';
import {argumentValue} from './init.mjs';

export function parseStillScale(raw) {
  const scale = Number(raw);
  if (!Number.isFinite(scale) || scale <= 0 || scale > 2) {
    throw new Error(`Invalid --scale "${raw}"; expected a finite number in (0, 2]`);
  }
  return scale;
}

export async function runStills(argv) {
  let filmArg;
  let timesArg = '2,12,24';
  let outDirArg = 'stills';
  let prefix = 'still';
  let scale = 1;
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--film') filmArg = argumentValue(argv, i++);
    else if (k === '--times') timesArg = argumentValue(argv, i++);
    else if (k === '--outdir') outDirArg = argumentValue(argv, i++);
    else if (k === '--prefix') prefix = argumentValue(argv, i++);
    else if (k === '--half') scale = 0.5;
    else if (k === '--scale') scale = parseStillScale(argumentValue(argv, i++));
    else throw new Error(`Unknown flag for stills: ${k}`);
  }

  component(prefix, 'prefix');
  const times = timesArg
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n >= 0);
  if (times.length === 0) throw new Error('--times must contain at least one valid timestamp in seconds');

  return renderStills(resolveFilmContext(filmArg), {outDirArg, prefix, scale}, (composition) => {
    const fps = composition.fps || 30;
    const maxFrame = Math.max(0, composition.durationInFrames - 1);
    return times.map((sec) => ({sec, frame: Math.min(maxFrame, Math.round(sec * fps))}));
  });
}

export async function renderStills({film, runDir}, {outDirArg, prefix, scale = 1}, selectFrames) {
  if (!Number.isFinite(scale) || scale <= 0 || scale > 2) {
    throw new Error(`Invalid still scale: ${scale}`);
  }
  const {entryPath, filmDir, script, timeline} = resolveFilmInputs(film, runDir);
  const contract = filmContractFromConfig(film, getStyleMeta(film.style));
  const {aspect, stillW, stillH} = getAspectSpec(film.aspect);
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
    const bundled = await bundleFilm({entryPath, pubDir});
    serveUrl = bundled.serveUrl;
    const {renderer, browserExecutable} = bundled;
    const inputProps = {
      style: film.style,
      slug: film.slug,
      script,
      timeline,
      audioSrc: 'audio.wav',
      aspect,
      subtitleMode: contract.subtitleMode,
      contract,
      assetsManifest,
    };
    const samples = await withBrowser(renderer, browserExecutable, chromiumOptions, async (browser) => {
      const sel = await selectBundle(serveUrl, inputProps, chromiumOptions, {
        puppeteerInstance: browser,
        renderer,
        browserExecutable,
      });
      const {composition} = sel;
      const selectedSamples = selectFrames(composition);
      const rendered = new Array(selectedSamples.length);
      let nextIdx = 0;
      const workerCount = Math.min(2, selectedSamples.length);
      const runWorker = async () => {
        while (nextIdx < selectedSamples.length) {
          const i = nextIdx++;
          const {frame, sec = frame / composition.fps} = selectedSamples[i];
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
            ...(browser ? {puppeteerInstance: browser} : {}),
            ...(scale !== 1 && {scale}),
            overwrite: true,
            logLevel: 'error',
            timeoutInMilliseconds: 90000,
          });
          rendered[i] = outPng;
        }
      };
      await Promise.all(Array.from({length: workerCount}, runWorker));
      outputs.push(...rendered);
      return selectedSamples;
    });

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

    console.log(`[stills] rendered ${outputs.length} PNG(s)${scale !== 1 ? ` (scale=${scale})` : ''} + ${check480}`);
    return {outputs, check480, outDir, rows, cols, samples, scale};
  } finally {
    if (serveUrl) fs.rmSync(serveUrl, {recursive: true, force: true});
    fs.rmSync(pubDir, {recursive: true, force: true});
  }
}
