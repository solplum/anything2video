import {spawnSync} from 'node:child_process';

export function ffmpegLog(args) {
  const run = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-nostats', '-xerror', ...args], {
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });
  if (run.error || run.signal || run.status !== 0) {
    throw new Error(
      `ffmpeg ${run.error?.message || run.signal || 'exit ' + run.status}: ${run.stderr?.slice(-4000) || ''}`
    );
  }
  return run.stderr;
}
