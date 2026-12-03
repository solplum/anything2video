import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export function resolveCommand(name, env = process.env) {
  if (process.platform !== 'win32') {
    return {cmd: name, isScript: false};
  }
  if (path.isAbsolute(name) || /[\\/]/.test(name)) {
    return {cmd: name, isScript: /\.(cmd|bat)$/i.test(name)};
  }
  const pathKey = Object.keys(env).find((k) => k.toLowerCase() === 'path') || 'PATH';
  const dirs = String(env[pathKey] || '').split(path.delimiter).filter(Boolean);
  for (const dir of dirs) {
    for (const ext of ['.exe', '.cmd', '.bat', '.com']) {
      const candidate = path.join(dir, name + ext);
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return {cmd: candidate, isScript: ext === '.cmd' || ext === '.bat'};
      }
    }
  }
  return {cmd: name, isScript: false};
}

function quoteWinCmdArg(arg) {
  const s = String(arg);
  if (s.length > 0 && /^[\w./:=@+-]+$/.test(s)) return s;
  return `"${s.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"`;
}

export function spawnCommand(name, args, options = {}) {
  const {cmd, isScript} = resolveCommand(name, options.env || process.env);
  if (isScript) {
    const commandLine = [cmd, ...args].map(quoteWinCmdArg).join(' ');
    return spawnSync(
      process.env.ComSpec || 'cmd.exe',
      ['/d', '/s', '/c', `"${commandLine}"`],
      {...options, windowsVerbatimArguments: true}
    );
  }
  return spawnSync(cmd, args, options);
}

export function ffmpegLog(args) {
  const run = spawnCommand('ffmpeg', ['-hide_banner', '-nostdin', '-nostats', '-xerror', ...args], {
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
