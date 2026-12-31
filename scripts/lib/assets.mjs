import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {resolveFilmContext} from './catalog.mjs';
import {checkedPath, component, fileDigest, readJson, writeJson} from './files.mjs';
import {argumentValue} from './init.mjs';
import {lockDirectory} from './lock.mjs';

const MANIFEST = 'assets_manifest.json';
const images = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const videos = new Set(['.mp4', '.mov']);
const code = new Set(['.ts', '.tsx', '.py', '.js', '.json']);

export function assetKind(file) {
  const ext = path.extname(file).toLowerCase();
  if (images.has(ext)) return 'image';
  if (videos.has(ext)) return 'video';
  if (code.has(ext)) return 'code';
}

function validateManifest(manifest) {
  if (manifest?.version !== 1 || !Array.isArray(manifest.assets)) throw new Error('Invalid assets manifest');
  const ids = new Set();
  for (const asset of manifest.assets) {
    const id = component(asset?.id, 'asset id');
    if (ids.has(id)) throw new Error(`Duplicate asset id: ${id}`);
    if (typeof asset.path !== 'string' || !assetKind(asset.path) || !/^[a-f0-9]{64}$/.test(asset.sha256))
      throw new Error(`Invalid asset record: ${id}`);
    ids.add(id);
  }
  return manifest;
}

function withPolicy(manifest) {
  const real = manifest.assets.some(({kind}) => kind !== 'ai-image');
  const ai = manifest.assets.some(({kind}) => kind === 'ai-image');
  return {...manifest, policy: real && ai ? 'hybrid' : real ? 'real-assets' : ai ? 'ai-images' : 'procedural'};
}

export function loadAssetsManifest(runDir) {
  const file = checkedPath(path.join(runDir, MANIFEST));
  const manifest = withPolicy(fs.existsSync(file) ? validateManifest(readJson(file)) : {version: 1, assets: []});
  if (manifest.assets.some(a => a.kind === 'video')) {
    const config = checkedPath(path.join(runDir, 'film.json'));
    const film = fs.existsSync(config) && readJson(config);
    if (film.style === 'studio-host') {
      if (film.allowRealAssets !== true && !film.assetsDir) throw new Error('Studio videos require --allow-real-assets');
      for (const a of manifest.assets) {
        if (a.kind === 'video' && a.fps === undefined)
          Object.assign(a, probeVideoAsset(checkedPath(path.resolve(runDir, a.path)), true));
      }
    }
  }
  return manifest;
}

export function saveAssetsManifest(runDir, manifest) {
  const value = withPolicy(validateManifest(manifest));
  writeJson(path.join(runDir, MANIFEST), value);
  return value;
}

export function probeVideoAsset(abs, includeFps = false) {
  let raw;
  try {
    raw = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,duration,avg_frame_rate:format=duration', '-of', 'json', abs],
      {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']},
    );
  } catch (err) {
    throw new Error(`Invalid or unreadable video asset: ${abs}${err?.message ? ` (${err.message})` : ''}`);
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(`Invalid ffprobe output for video asset: ${abs}`);
  }
  const streams = Array.isArray(data?.streams) ? data.streams : [];
  const video = streams.find(
    (s) =>
      s?.codec_type === 'video' &&
      Number.isInteger(s.width) &&
      s.width > 0 &&
      Number.isInteger(s.height) &&
      s.height > 0,
  );
  if (!video) {
    throw new Error(`Video asset has no valid video stream: ${abs}`);
  }
  const streamDur = Number(video.duration);
  const formatDur = Number(data?.format?.duration);
  const dur =
    Number.isFinite(streamDur) && streamDur > 0
      ? streamDur
      : Number.isFinite(formatDur) && formatDur > 0
        ? formatDur
        : NaN;
  if (!Number.isFinite(dur)) {
    throw new Error(`Video asset has invalid duration: ${abs}`);
  }
  try {
    execFileSync(
      'ffmpeg',
      ['-v', 'error', '-xerror', '-i', abs, '-map', '0:v:0', '-f', 'null', '-'],
      {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']},
    );
  } catch (err) {
    throw new Error(`Corrupt or undecodable video stream: ${abs}${err?.stderr ? ` (${err.stderr.trim()})` : ''}`);
  }
  const [n, d] = (video.avg_frame_rate ?? '').split('/').map(Number);
  if (includeFps && !(n > 0 && d > 0)) throw new Error(`Cannot determine video frame rate: ${abs}`);
  return {
    ...(includeFps && {fps: n / d}),
    width: video.width,
    height: video.height,
    durationSec: Number(dur.toFixed(4)),
    hasAudio: streams.some((s) => s?.codec_type === 'audio'),
  };
}

export function assetRecord(file, {id, kind = assetKind(file), relPath, source, license = 'unknown', includeFps = false, ...details}) {
  const abs = checkedPath(file);
  if (!kind) throw new Error(`Unsupported asset type: ${abs}`);
  if (!fs.statSync(abs, {throwIfNoEntry: false})?.isFile()) throw new Error(`Asset file not found: ${abs}`);
  const videoMeta = kind === 'video' ? probeVideoAsset(abs, includeFps) : {};
  return {
    ...details,
    ...videoMeta,
    id: component(id, 'asset id'),
    kind,
    path: abs,
    relPath: relPath ?? path.basename(abs),
    source: source ?? pathToFileURL(abs).href,
    license,
    sha256: fileDigest(abs),
  };
}

export function registerAsset(runDir, {path: file, ...options}) {
  const manifest = loadAssetsManifest(runDir);
  const record = assetRecord(path.resolve(runDir, file), options);
  const prior = manifest.assets.findIndex((entry) => entry.id === record.id);
  if (prior === -1) manifest.assets.push(record);
  else manifest.assets[prior] = record;
  saveAssetsManifest(runDir, manifest);
  return record;
}

export function stageAssetsToPublic(runDir, pubDir) {
  const manifest = loadAssetsManifest(runDir);
  if (!manifest.assets.length) return manifest;
  const dir = checkedPath(path.join(pubDir, 'user-assets'));
  fs.mkdirSync(dir, {recursive: true});
  const used = new Set();
  return {...manifest, assets: manifest.assets.map((asset) => {
    const src = checkedPath(path.resolve(runDir, asset.path));
    if (!fs.statSync(src, {throwIfNoEntry: false})?.isFile()) throw new Error(`Asset file not found: ${src}`);
    let name = component(path.basename(src), 'asset filename');
    if (used.has(name.toLowerCase())) name = `${asset.id}-${name}`;
    while (used.has(name.toLowerCase())) name = `_${name}`;
    used.add(name.toLowerCase());
    const dst = checkedPath(path.join(dir, name));
    fs.copyFileSync(src, dst, fs.constants.COPYFILE_EXCL);
    if (fileDigest(dst) !== asset.sha256) throw new Error(`Asset digest mismatch: ${asset.id}; re-register the source asset`);
    const missingVideoMeta =
      asset.kind === 'video' &&
      (!Number.isFinite(asset.durationSec) ||
        asset.durationSec <= 0 ||
        typeof asset.hasAudio !== 'boolean');
    const backfilled = missingVideoMeta ? probeVideoAsset(src) : {};
    return {...asset, ...backfilled, publicPath: `user-assets/${name}`};
  })};
}

export function runAssets(argv) {
  const args = {};
  const command = ['list', 'add', 'register'].includes(argv[0]) ? argv[0] : null;
  if (command) argv = argv.slice(1);
  const flags = {'--film': 'film', '--add': 'file', '--file': 'file', '--id': 'id', '--license': 'license'};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (!Object.hasOwn(flags, flag)) throw new Error(`Unknown flag for assets: ${flag}`);
    args[flags[flag]] = argumentValue(argv, i++);
  }
  const {film, runDir} = resolveFilmContext(args.film);
  if (!args.file && !args.id && !args.license && (!command || command === 'list')) {
    const manifest = loadAssetsManifest(runDir);
    console.log(JSON.stringify(manifest, null, 2));
    return manifest;
  }
  if (command === 'list' || !args.file) throw new Error('Use a2v assets --film <runDir> --add <file> [--id <id>] [--license <license>]');
  if (film.allowRealAssets !== true && !film.assetsDir)
    throw new Error('Real assets are disabled by default; init with --allow-real-assets or --assets-dir');
  const unlock = lockDirectory(runDir);
  try {
    const file = path.resolve(args.file);
    const asset = registerAsset(runDir, {id: args.id ?? path.parse(file).name, path: file, license: args.license,
      includeFps: film.style === 'studio-host'});
    console.log(`[assets] registered ${asset.id} -> ${asset.path}`);
    return asset;
  } finally {
    unlock();
  }
}
