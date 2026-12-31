import fs from 'node:fs';
import path from 'node:path';
import {checkedPath, fileDigest, readJson, writeJson} from './files.mjs';

const names = ['audio_narration.wav', 'timeline.json', 'voice.meta.json'];
const journal = dir => checkedPath(path.join(dir, '.voice-pending'));

export function recoverVoice(dir) {
  const backup = journal(dir);
  if (!fs.existsSync(backup)) return;
  const {previous, replacement} = readJson(path.join(backup, 'previous.json'));
  if (!Array.isArray(previous) || previous.some(name => !names.includes(name)) ||
      fs.readdirSync(backup).length !== previous.length + 1)
    throw new Error('Invalid voice recovery journal');
  const files = names.map((name, i) => {
    const target = checkedPath(path.join(dir, name));
    const original = previous.includes(name) ? checkedPath(path.join(backup, name)) : null;
    const old = original && fileDigest(original);
    const current = fs.existsSync(target) ? fileDigest(target) : null;
    if (!replacement?.[i] || (current !== old && current !== replacement[i]))
      throw new Error('Voice recovery conflict: ' + name);
    return {target, original, changed: current !== old};
  });
  for (const {target, original, changed} of files) {
    if (!changed) continue;
    if (original) fs.copyFileSync(original, target);
    else fs.rmSync(target);
  }
  fs.rmSync(backup, {recursive: true});
}

export function publishVoice(dir, stage, wav, meta) {
  const backup = path.join(stage, 'previous');
  fs.mkdirSync(backup);
  const targets = names.map(name => checkedPath(path.join(dir, name)));
  const sources = [wav, path.join(stage, names[1]), path.join(stage, names[2])];
  writeJson(sources[2], meta);
  const previous = names.filter((name, i) => {
    if (!fs.existsSync(targets[i])) return false;
    fs.copyFileSync(targets[i], path.join(backup, name), fs.constants.COPYFILE_FICLONE);
    return true;
  });
  const replacement = [meta.wav, meta.timeline, fileDigest(sources[2])];
  writeJson(path.join(backup, 'previous.json'), {previous, replacement});
  const pending = journal(dir);
  fs.renameSync(backup, pending);
  try {
    for (const [i, file] of sources.entries()) fs.renameSync(file, targets[i]);
    fs.renameSync(pending, backup);
  } catch (error) {
    recoverVoice(dir);
    throw error;
  }
}
