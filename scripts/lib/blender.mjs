import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT} from './catalog.mjs';
import {spawnCommand} from './ffmpeg.mjs';
import {checkedPath} from './files.mjs';

export function resolveBlenderBinary(env = process.env) {
  const locator = process.platform === 'win32' ? 'where.exe' : 'which';
  const probe = spawnSync(locator, ['blender'], {encoding: 'utf8', env});
  const candidate = probe.status === 0 ? probe.stdout.split(/\r?\n/).map((s) => s.trim()).find(Boolean) || '' : '';
  const fallback = process.platform === 'win32' ? '' : '/Applications/Blender.app/Contents/MacOS/Blender';
  const raw = candidate || (fallback && fs.existsSync(fallback) ? fallback : '');
  if (!raw) throw new Error('Blender is not installed or not on PATH. Install with: brew install --cask blender');
  return fs.realpathSync(raw);
}

export function renderBlenderDioramaPlate({sceneJsonPath, outPngPath, frame = 1, width = 1920, height = 1080, samples = 24}) {
  const bin = resolveBlenderBinary();
  const scriptPath = path.join(REPO_ROOT, 'scripts/blender_diorama.py');
  const out = checkedPath(path.resolve(outPngPath));
  fs.mkdirSync(path.dirname(out), {recursive: true});
  const run = spawnCommand(
    bin,
    [
      '--background',
      '--python',
      scriptPath,
      '--',
      '--scene',
      path.resolve(sceneJsonPath),
      '--out',
      out,
      '--frame',
      String(frame),
      '--width',
      String(width),
      '--height',
      String(height),
      '--samples',
      String(samples),
    ],
    {stdio: 'pipe', encoding: 'utf8'}
  );
  if (run.error || run.signal || run.status !== 0) {
    throw run.error || new Error(`Blender failed (${run.signal || 'exit ' + run.status}): ${run.stderr || ''}`);
  }
  if (!fs.existsSync(out) || fs.statSync(out).size === 0) {
    throw new Error(`Blender produced no output image at ${out}`);
  }
  return out;
}
