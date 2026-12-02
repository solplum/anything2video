import fs from 'node:fs';
import path from 'node:path';
import {loadValidatedScript, spokenChunks} from './check-script.mjs';
import {checkedPath, fileDigest, readJson, writeJson} from './files.mjs';
import {resolveFilmContext} from './catalog.mjs';
import {argumentValue} from './init.mjs';
import {lockDirectory} from './lock.mjs';
import {validateBeatRanges} from './remotion-host.mjs';
import {runStills} from './stills.mjs';

const META = 'storyboard.meta.json';

function inputDigests(runDir) {
  return {
    scriptDigest: fileDigest(path.join(runDir, 'script.json')),
    timelineDigest: fileDigest(path.join(runDir, 'timeline.json')),
  };
}

function matchingInputs(meta, {scriptDigest, timelineDigest}) {
  return meta?.scriptDigest === scriptDigest && meta?.timelineDigest === timelineDigest;
}

export function assertStoryboardApproved(film, runDir, {approved = false} = {}) {
  if (film.storyboard !== true || approved) return;
  let valid = false;
  try {
    const meta = readJson(path.join(runDir, META));
    valid = meta?.status === 'approved' && matchingInputs(meta, inputDigests(runDir));
  } catch (err) {
    if (err.code !== 'ENOENT' && !(err instanceof SyntaxError)) throw err;
  }
  if (!valid) throw new Error(
    `Storyboard approval is missing or stale. Review a2v storyboard --film "${runDir}", then run a2v storyboard --film "${runDir}" --approve`
  );
}

function storyboardFrames(timeline, times) {
  if (times === undefined) return timeline.beats.map(({from, to}) => Math.floor((from + to) / 2) - 1);
  const frames = times.split(',').map((token) => token.trim() ? Math.round(Number(token) * timeline.fps) : NaN);
  if (frames.some((frame) => !Number.isInteger(frame) || frame < 0 || frame >= timeline.totalFrames))
    throw new Error('--times requires comma-separated seconds within the timeline');
  return [...new Set(frames)];
}

export async function runStoryboard(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--approve') args.approve = true;
    else if (argv[i] === '--film') args.film = argumentValue(argv, i++);
    else if (argv[i] === '--times') args.times = argumentValue(argv, i++);
    else throw new Error(`Unknown flag for storyboard: ${argv[i]}`);
  }
  if (args.approve && args.times !== undefined) throw new Error('--times cannot be combined with --approve');
  const {film, runDir} = resolveFilmContext(args.film);
  const metaPath = checkedPath(path.join(runDir, META));
  const unlock = lockDirectory(runDir);
  try {
    if (args.approve && !fs.existsSync(metaPath)) throw new Error('Generate and review the storyboard before approving it');
    const digests = inputDigests(runDir);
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
    if (beats.length !== script.beats.length || beats.some(({id}, index) => id !== script.beats[index].id) ||
        !Array.isArray(timeline.sentences) || !timeline.sentences.length)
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
    const frames = storyboardFrames(timeline, args.times);
    const stillsDir = checkedPath(path.join(runDir, 'storyboard'));
    const gridPath = checkedPath(path.join(runDir, 'storyboard_grid.jpg'));
    const storyboardPath = checkedPath(path.join(runDir, 'storyboard.json'));
    const stage = fs.mkdtempSync(path.join(runDir, '.storyboard-'));
    try {
      const stills = await runStills(['--film', runDir, '--outdir', stage, '--prefix', 'beat',
        '--times', frames.map((frame) => frame / timeline.fps).join(',')]);
      if (!matchingInputs(digests, inputDigests(runDir))) throw new Error('Storyboard inputs changed while rendering');
      const pictures = frames.map((frame, i) => ({frame, path: `storyboard/${path.basename(stills.outputs[i])}`}));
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
