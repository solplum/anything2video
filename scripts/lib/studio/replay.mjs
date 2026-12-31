import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {REPO_ROOT, VENV_PYTHON} from '../catalog.mjs';
import {checkedPath, fileDigest, readJson, treeDigest, writeJson} from '../files.mjs';
import {stageStudioFrames} from './frames.mjs';

function zip(...args) {
  execFileSync(VENV_PYTHON, ['-I', '-B', path.join(REPO_ROOT, 'scripts/studio/replay.py'), ...args],
    {windowsHide:true, stdio:'pipe'});
}

function videoSources(meta, bundle) {
  const sources = meta.renderProps.assetsManifest.assets.filter(asset => asset.studioFrames !== undefined);
  for (const asset of sources) {
    if (!/^user-assets\/[^/\\:\0]+[.]([a-z0-9]+)$/i.test(asset.publicPath) ||
        fileDigest(path.join(bundle, 'public', asset.publicPath)) !== asset.sha256)
      throw new Error('Unverified frame source: ' + asset.id);
  }
  return sources;
}

function identity(archive, packet) {
  const meta = path.join(archive, 'render.meta.json');
  return {version:1, render:fileDigest(meta), zip:fileDigest(path.join(packet, 'bundle.zip'))};
}

function readPacket(archive, packet) {
  const receipt = readJson(path.join(packet, 'receipt.json'));
  if (!isDeepStrictEqual(receipt, identity(archive, packet)))
    throw new Error('Compact replay checksum mismatch');
  return receipt;
}

function expand(archive, meta, packet, dest) {
  readPacket(archive, packet);
  zip('unpack', path.join(packet, 'bundle.zip'), dest);
  const audio = checkedPath(path.join(archive, 'audio_mix.wav'));
  if (fileDigest(audio) !== meta.digests.files['audio_mix.wav']) throw new Error('Archived mix changed');
  fs.copyFileSync(audio, checkedPath(path.join(dest, 'public/audio.wav')), fs.constants.COPYFILE_EXCL);
  for (const asset of videoSources(meta, dest)) stageStudioFrames(path.join(dest, 'public'), asset);
  if (treeDigest(dest) !== meta.digests.bundle) throw new Error('Reconstructed bundle differs from certified render');
  return dest;
}

// Verification always reads the original bytes, including regenerated lossless frame sequences.
export function withReplay(archive, film, workspace, use) {
  const bundle = path.join(archive, 'bundle');
  const packet = path.join(archive, 'studio-replay');
  if (film.style !== 'studio-host' || fs.existsSync(bundle) || !fs.existsSync(checkedPath(packet))) return use(bundle);
  const meta = readJson(path.join(archive, 'render.meta.json'));
  const tmp = fs.mkdtempSync(path.join(checkedPath(workspace || os.tmpdir()), 'a2v-replay-'));
  try {
    return use(expand(archive, meta, packet, path.join(tmp, 'bundle')));
  } finally {
    if (!workspace) fs.rmSync(tmp, {recursive:true, force:true});
  }
}

function measure(root) {
  let bytes = 0;
  let files = 0;
  function visit(dir) {
    for (const item of fs.readdirSync(dir, {withFileTypes:true})) {
      const file = path.join(dir, item.name);
      if (item.isDirectory()) visit(file);
      else {
        const stat = fs.lstatSync(file);
        if (!stat.isFile() || stat.nlink !== 1) throw new Error('Preserving linked or special file: ' + file);
        bytes += stat.size;
        files++;
      }
    }
  }
  visit(checkedPath(root));
  return {bytes, files};
}

export function compactReplay(archive, meta, dryRun, beforeCommit) {
  const bundle = checkedPath(path.join(archive, 'bundle'));
  const packet = checkedPath(path.join(archive, 'studio-replay'));
  if (!fs.existsSync(bundle)) {
    readPacket(archive, packet);
    return {state:'compact', savedBytes:0};
  }
  if (fs.existsSync(packet)) throw new Error('Preserving conflicting studio-replay directory');
  const before = measure(bundle);
  const frames = videoSources(meta, bundle).map(asset => asset.publicPath + '.frames');
  if (dryRun) return {state:'eligible', before, sequences:frames.length};
  const scratch = fs.mkdtempSync(path.join(archive, '.pack-'));
  const retired = path.join(scratch, 'original');
  const stage = path.join(scratch, 'packet');
  try {
    const spec = path.join(scratch, 'frames.json');
    writeJson(spec, {frames});
    fs.mkdirSync(stage);
    zip('pack', bundle, path.join(stage, 'bundle.zip'), spec);
    const receipt = identity(archive, stage);
    writeJson(path.join(stage, 'receipt.json'), receipt);
    const after = measure(stage);
    if (after.bytes >= before.bytes) return {state:'unchanged', savedBytes:0};
    expand(archive, meta, stage, path.join(scratch, 'replay'));
    beforeCommit();
    if (fs.existsSync(packet)) throw new Error('Another compact replay already exists');
    fs.renameSync(stage, packet);
    try {
      fs.renameSync(bundle, retired);
      if (!isDeepStrictEqual(receipt, readPacket(archive, packet)) ||
          !isDeepStrictEqual(measure(retired), before) || treeDigest(retired) !== meta.digests.bundle)
        throw new Error('Render changed during compaction');
    } catch (err) {
      if (fs.existsSync(retired) && !fs.existsSync(bundle)) fs.renameSync(retired, bundle);
      if (fs.existsSync(bundle) && isDeepStrictEqual(receipt, readPacket(archive, packet))) fs.renameSync(packet, stage);
      throw err;
    }
    fs.rmSync(retired, {recursive:true});
    return {state:'compacted', before, after, sequences:frames.length, savedBytes:before.bytes-after.bytes};
  } finally {
    if (!fs.existsSync(retired)) fs.rmSync(scratch, {recursive:true, force:true});
  }
}

export function expandReplay(archive, meta) {
  const packet = checkedPath(path.join(archive, 'studio-replay'));
  const bundle = checkedPath(path.join(archive, 'bundle'));
  if (fs.existsSync(bundle) || meta.style !== 'studio-host') throw new Error('Generation already exists: ' + archive);
  const original = readPacket(archive, packet);
  const tmp = fs.mkdtempSync(path.join(archive, '.unpack-'));
  try {
    const restored = expand(archive, meta, packet, path.join(tmp, 'bundle'));
    if (fs.existsSync(bundle) || !isDeepStrictEqual(original, readPacket(archive, packet)) || measure(packet).files !== 2)
      throw new Error('Replay changed during restore');
    fs.renameSync(restored, bundle);
    for (const name of ['receipt.json','bundle.zip']) fs.unlinkSync(checkedPath(path.join(packet, name)));
    fs.rmdirSync(packet);
  } finally {
    fs.rmSync(tmp, {recursive:true, force:true});
  }
  return archive;
}
