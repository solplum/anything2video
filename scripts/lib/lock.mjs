import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const SLEEP_ARRAY = new Int32Array(new SharedArrayBuffer(4));

function sleepMs(ms) {
  Atomics.wait(SLEEP_ARRAY, 0, 0, ms);
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === 'EPERM';
  }
}

function readLockPid(lockFile) {
  for (let attempt = 0; attempt < 10; attempt++) {
    let raw;
    try {
      raw = fs.readFileSync(lockFile, 'utf8').trim();
    } catch (err) {
      if (err.code === 'ENOENT') return {missing: true};
      if (attempt < 9) {
        sleepMs(10);
        continue;
      }
      return {missing: false, pid: null};
    }
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Number.isInteger(parsed?.pid) && parsed.pid > 0) return {missing: false, pid: parsed.pid};
      } catch {}
    }
    sleepMs(10);
  }
  return {missing: false, pid: null};
}

function lockDirectoryWin32(dir, wait) {
  const canonical = fs.realpathSync.native(dir).replace(/^\\\\\?\\/, '').toLowerCase();
  const lockDir = path.join(os.tmpdir(), 'a2v-locks');
  fs.mkdirSync(lockDir, {recursive: true});
  const lockFile = path.join(lockDir, crypto.createHash('sha256').update(canonical).digest('hex') + '.lock');
  const token = `${process.pid}:${crypto.randomBytes(8).toString('hex')}`;
  const payload = JSON.stringify({pid: process.pid, token});

  while (true) {
    try {
      const fd = fs.openSync(lockFile, 'wx');
      try {
        fs.writeFileSync(fd, payload, 'utf8');
      } finally {
        fs.closeSync(fd);
      }
      return () => {
        try {
          const current = fs.readFileSync(lockFile, 'utf8');
          if (current === payload) fs.unlinkSync(lockFile);
        } catch (err) {
          if (err.code !== 'ENOENT') {
            try { fs.unlinkSync(lockFile); } catch {}
          }
        }
      };
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }

    const state = readLockPid(lockFile);
    if (state.missing) continue;
    if (state.pid === null || !isPidAlive(state.pid)) {
      const stale = `${lockFile}.stale.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
      try {
        fs.renameSync(lockFile, stale);
        fs.unlinkSync(stale);
      } catch {
        try { fs.unlinkSync(lockFile); } catch {}
      }
      continue;
    }
    if (!wait) throw new Error(`Directory is busy: ${dir}`);
    sleepMs(25);
  }
}

// flock belongs to the open file description. Python acquires it on a duplicate
// of our directory fd, so closing the parent fd (including on SIGKILL) releases it.
export function lockDirectory(dir, wait = false) {
  if (process.platform === 'win32') return lockDirectoryWin32(dir, wait);
  const fd = fs.openSync(fs.realpathSync(dir), 'r');
  const code = `import fcntl, sys
try: fcntl.flock(3, fcntl.LOCK_EX ${wait ? '' : '| fcntl.LOCK_NB'})
except BlockingIOError: sys.exit(75)`;
  const result = spawnSync('python3', ['-c', code], {stdio: ['ignore', 'ignore', 'pipe', fd], encoding: 'utf8'});
  if (result.error || result.signal || result.status !== 0) {
    fs.closeSync(fd);
    if (result.status === 75) throw new Error(`Directory is busy: ${dir}`);
    throw result.error || new Error(`Cannot lock ${dir}: ${result.stderr || result.signal}`);
  }
  return () => fs.closeSync(fd);
}
