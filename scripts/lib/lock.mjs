import fs from 'node:fs';
import {spawnSync} from 'node:child_process';

// flock belongs to the open file description. Python acquires it on a duplicate
// of our directory fd, so closing the parent fd (including on SIGKILL) releases it.
export function lockDirectory(dir, wait = false) {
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
