import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR, resolveFilmContext, resolveFilmPath} from './catalog.mjs';
import {lockDirectory} from './lock.mjs';
import {recoverVoice} from './voice-files.mjs';
import {checkedPath, component, copyDirRecursive, disjoint, readJson, writeJson} from './files.mjs';
import {invalidateRunsIndex, isRunsIndex, writeRunsIndex} from './index-html.mjs';

export function publishReport(runDir, report) {
  const root = path.dirname(path.dirname(runDir));
  const indexed = root === path.join(REPO_ROOT, 'runs') || isRunsIndex(root);
  const unlock = indexed ? lockDirectory(root, true) : null;
  try {
    if (indexed) invalidateRunsIndex(root);
    writeJson(path.join(runDir, 'report.json'), report);
    if (indexed) writeRunsIndex(root);
  } finally {
    unlock?.();
  }
}

// The first PR1 writer may be replacing an accepted pre-generation delivery.
function archiveBaseline(dir, previous) {
  if (previous?.passed !== true || previous.generation || !previous.video || !previous.render) return;
  const base = component(previous.slug, 'slug') + '-' + component(previous.style, 'style');
  const root = checkedPath(path.join(dir, '.generations'));
  fs.mkdirSync(root, {recursive: true});
  const stage = fs.mkdtempSync(path.join(root, '.legacy-'));
  try {
    for (const name of [
      base + '.mp4',
      base + '.srt',
      base + '.bilingual.srt',
      'film.json',
      'script.json',
      'timeline.json',
      'audio_mix.wav',
      'audio_narration.wav',
      'mix.meta.json',
      'render.meta.json',
      'events.json',
      'texts.json',
      'holds.json',
      'contact.jpg',
      'poster.jpg',
      'richness_strip.jpg',
    ]) {
      const file = checkedPath(path.join(dir, name));
      if (fs.existsSync(file)) fs.copyFileSync(file, path.join(stage, name), fs.constants.COPYFILE_FICLONE);
    }
    if (fs.existsSync(path.join(dir, 'film-src')))
      copyDirRecursive(path.join(dir, 'film-src'), path.join(stage, 'film-src'));
    writeJson(path.join(stage, 'report.json'), previous);
    fs.renameSync(stage, path.join(root, path.basename(stage).slice(1)));
  } finally {
    fs.rmSync(stage, {recursive: true, force: true});
  }
}

const owners = new WeakMap();
export function assertOwner(owner, dir) {
  if (owners.get(owner) !== fs.realpathSync(dir)) throw new Error('Stage requires the run lock');
}

export function withRunStage(filmArg, stage, work) {
  const file = resolveFilmPath(filmArg);
  return withRunLock(path.dirname(file), stage, (ctx) => work({...resolveFilmContext(file), ...ctx}));
}

export function withRunLock(dir, stage, work) {
  const runDir = checkedPath(dir);
  disjoint(runDir, path.join(TEMPLATE_DIR, 'src'));
  const unlock = lockDirectory(runDir);
  const owner = {};
  owners.set(owner, runDir);
  let phase = stage;
  const release = () => {
    owners.delete(owner);
    unlock();
  };
  const fail = (error) => {
    publishReport(runDir, {...error.report, passed: false, stage: error.stage || phase, error: error.message});
    throw error;
  };
  let pending = false;
  try {
    recoverVoice(runDir);
    const invalidate = () => {
      const file = path.join(runDir, 'report.json');
      const previous = fs.existsSync(file) ? readJson(file) : null;
      publishReport(runDir, {passed: false, stage, error: `Certification invalidated by ${stage}; check required`});
      archiveBaseline(runDir, previous);
    };
    if (stage !== 'voice') invalidate();
    const result = work({
      runDir,
      owner,
      invalidate,
      setPhase: (value) => {
        phase = value;
      },
    });
    if (result instanceof Promise) {
      pending = true;
      return result.catch(fail).finally(release);
    }
    return result;
  } catch (error) {
    return fail(error);
  } finally {
    if (!pending) release();
  }
}
