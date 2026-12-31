import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {checkedPath} from '../files.mjs';

export function stageStudioFrames(pubDir, asset) {
  const {fps, durationSec, kind, publicPath, studioFrames: ranges} = asset;
  if (kind !== 'video' || fps !== 30 || !Number.isFinite(durationSec) || !Array.isArray(ranges) || !ranges.length)
    throw new Error('Expected 30 fps studio footage with frame ranges: ' + asset.id);
  const source = checkedPath(path.join(pubDir, publicPath));
  const dir = source + '.frames';
  fs.mkdirSync(dir);
  // Long project paths can exceed the Windows working directory limit.
  const pattern = path.join(dir.replaceAll('%','%%'), '%d.png');
  let last = 0;
  for (const [from, to] of ranges) {
    if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from <= last || from > to || to > Math.round(durationSec * fps))
      throw new Error('Invalid studio source frame range: ' + asset.id);
    // Decode in presentation order. Seeking per output frame can return a neighboring mouth pose.
    execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-n', '-i', source, '-map', '0:v:0',
      '-vf', 'trim=start_frame=' + (from - 1) + ':end_frame=' + to + ',format=rgb24', '-fps_mode', 'passthrough',
      '-frames:v', String(to - from + 1), '-compression_level', '2', '-start_number', String(from), pattern],
      {windowsHide: true, stdio: 'pipe'});
    if (!fs.existsSync(path.join(dir, to + '.png'))) throw new Error('Missing studio source frame: ' + to);
    last = to;
  }
}
