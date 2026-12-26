import fs from 'node:fs';
import path from 'node:path';
import {loadValidatedScript, spokenChunks} from './check-script.mjs';
import {checkedPath, fileDigest, readJson, treeDigest, writeJson} from './files.mjs';
import {resolveFilmContext} from './catalog.mjs';
import {argumentValue} from './init.mjs';
import {lockDirectory} from './lock.mjs';
import {resolveFilmInputs, validateBeatRanges} from './remotion-host.mjs';
import {parseStillScale, renderStills} from './stills.mjs';

const META = 'storyboard.meta.json';

function inputDigests(film, runDir) {
  const {filmDir} = resolveFilmInputs(film, runDir);
  return {
    sourceDigest: treeDigest(filmDir),
    scriptDigest: fileDigest(path.join(runDir, 'script.json')),
    timelineDigest: fileDigest(path.join(runDir, 'timeline.json')),
  };
}

function matchingInputs(meta, digests) {
  return Object.entries(digests).every(([key, digest]) => meta?.[key] === digest);
}

export function assertStoryboardApproved(film, runDir, {approved = false} = {}) {
  if (film.storyboard !== true || approved) return;
  let valid = false;
  try {
    const meta = readJson(path.join(runDir, META));
    valid = meta?.status === 'approved' && matchingInputs(meta, inputDigests(film, runDir));
  } catch (err) {
    if (err.code !== 'ENOENT' && !(err instanceof SyntaxError)) throw err;
  }
  if (!valid) throw new Error(
    `Storyboard approval is missing or stale. Review a2v storyboard --film "${runDir}", then run a2v storyboard --film "${runDir}" --approve`
  );
}

function manualFrames(timeline, times) {
  const frames = times.split(',').map((token) => token.trim() ? Math.round(Number(token) * timeline.fps) : NaN);
  if (frames.some((frame) => !Number.isInteger(frame) || frame < 0 || frame >= timeline.totalFrames))
    throw new Error('--times requires comma-separated seconds within the timeline');
  return [...new Set(frames)].map((frame) => ({frame}));
}

export function storyboardShots(timeline, shotStarts = []) {
  if (!Array.isArray(shotStarts)) throw new Error('Expected shotStarts to be an array of frames');
  const starts = new Set(timeline.beats.map(({from}) => from));
  for (const frame of shotStarts) {
    if (!Number.isInteger(frame) || frame < 1 || frame > timeline.totalFrames)
      throw new Error(`Shot start ${frame} outside the timeline`);
    starts.add(frame);
  }
  const ordered = [...starts].sort((a, b) => a - b);
  return ordered.map((from, i) => {
    const to = (ordered[i + 1] ?? timeline.totalFrames + 1) - 1;
    return {frame: Math.floor((from + to) / 2) - 1, shot: {from, to}};
  });
}

export async function runStoryboard(argv) {
  const args = {scale: 1};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--approve') args.approve = true;
    else if (argv[i] === '--half') {
      args.scale = 0.5;
      args.scaled = true;
    } else if (argv[i] === '--scale') {
      args.scale = parseStillScale(argumentValue(argv, i++));
      args.scaled = true;
    } else if (argv[i] === '--film') args.film = argumentValue(argv, i++);
    else if (argv[i] === '--times') args.times = argumentValue(argv, i++);
    else throw new Error(`Unknown flag for storyboard: ${argv[i]}`);
  }
  if (args.approve && (args.times !== undefined || args.scaled))
    throw new Error('--times/--half/--scale cannot be combined with --approve');
  const {film, runDir} = resolveFilmContext(args.film);
  const metaPath = checkedPath(path.join(runDir, META));
  const unlock = lockDirectory(runDir);
  try {
    if (args.approve && !fs.existsSync(metaPath)) throw new Error('Generate and review the storyboard before approving it');
    const digests = inputDigests(film, runDir);
    if (args.approve) {
      const previous = readJson(metaPath);
      if (!['awaiting_approval', 'approved'].includes(previous?.status) || !matchingInputs(previous, digests))
        throw new Error('Storyboard inputs changed. Regenerate and review the storyboard before approving it');
      const meta = {...previous, status: 'approved', approvedAt: new Date().toISOString()};
      writeJson(metaPath, meta);
      console.log('[storyboard] approved');
      return meta;
    }

    const {script} = loadValidatedScript(film, runDir);
    const timeline = readJson(path.join(runDir, 'timeline.json'));
    const beats = validateBeatRanges(timeline);
    if (!Array.isArray(timeline.sentences) || beats.length !== script.beats.length || beats.some(({id, from, to}, i) => {
      const beat = script.beats[i];
      return id !== beat.id || (!beat.narration.length && to - from + 1 !== Math.round(beat.durationSec * timeline.fps));
    }))
      throw new Error('Storyboard timeline disagrees with script; run a2v voice first');
    const expectedLines = script.beats.flatMap((beat) => beat.narration.map((line) => ({
      beatId: beat.id, text: spokenChunks(line).join(''),
    })));
    if (expectedLines.length !== timeline.sentences.length || timeline.sentences.some((sentence, i) => {
      const expected = expectedLines[i];
      return sentence.beatId !== expected.beatId || typeof sentence.text !== 'string' ||
        sentence.text.replace(/\s/gu, '') !== expected.text.replace(/\s/gu, '') ||
        !Number.isInteger(sentence.from) || !Number.isInteger(sentence.to) ||
        sentence.from < 1 || sentence.to < sentence.from || sentence.to > timeline.totalFrames || !Array.isArray(sentence.subs);
    })) throw new Error('Storyboard timeline disagrees with narration; run a2v voice first');
    const manual = args.times === undefined ? null : manualFrames(timeline, args.times);
    const stillsDir = checkedPath(path.join(runDir, 'storyboard'));
    const gridPath = checkedPath(path.join(runDir, 'storyboard_grid.jpg'));
    const storyboardPath = checkedPath(path.join(runDir, 'storyboard.json'));
    const stage = fs.mkdtempSync(path.join(runDir, '.storyboard-'));
    try {
      const stills = await renderStills({film, runDir}, {outDirArg: stage, prefix: 'beat', scale: args.scale}, (composition) => {
        if (composition.fps !== timeline.fps || composition.durationInFrames !== timeline.totalFrames)
          throw new Error('Storyboard composition disagrees with timeline');
        return manual ?? storyboardShots(timeline, composition.props.manifest.shotStarts);
      });
      if (!matchingInputs(digests, inputDigests(film, runDir))) throw new Error('Storyboard inputs changed while rendering');
      const pictures = stills.samples.map((sample, i) => ({
        ...sample, path: `storyboard/${path.basename(stills.outputs[i])}`,
      }));
      const entries = beats.map(({id, from, to}, i) => ({
        id, from, to, visual: script.beats[i].visual,
        stills: pictures.filter(({frame}) => frame >= from - 1 && frame < to),
      }));
      const meta = {status: 'awaiting_approval', ...digests, beats: entries, gridPath};
      fs.mkdirSync(stillsDir, {recursive: true});
      for (const file of stills.outputs)
        fs.renameSync(file, checkedPath(path.join(stillsDir, path.basename(file))));
      fs.renameSync(stills.check480, gridPath);
      writeJson(storyboardPath, {beats: entries, gridPath});
      writeJson(metaPath, meta);
      console.log(`[storyboard] awaiting approval -> ${gridPath}`);
      return meta;
    } finally {
      fs.rmSync(stage, {recursive: true, force: true});
    }
  } finally {
    unlock();
  }
}
