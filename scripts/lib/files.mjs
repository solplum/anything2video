import fs from 'node:fs';
import path from 'node:path';
import {createHash, randomUUID} from 'node:crypto';

export function component(value, label) {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value === '.' ||
    value.includes('..') ||
    /[/\\\x00-\x1f]/u.test(value)
  )
    throw new Error(`Invalid ${label}: expected one filename component`);
  return value;
}

export function inside(root, file) {
  const rel = path.relative(root, file);
  return rel !== '' && rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
}

// Keep system temporary-directory aliases usable on macOS. Reject links at all
// user-controlled components, including dangling links in a new destination.
export function checkedPath(file) {
  let abs = path.resolve(file);
  if (process.platform === 'darwin') {
    for (const alias of ['/tmp', '/var']) {
      if (abs === alias || inside(alias, abs)) abs = path.join(fs.realpathSync(alias), path.relative(alias, abs));
    }
  }
  let existing;
  for (let cur = abs; cur !== path.dirname(cur); cur = path.dirname(cur)) {
    const stat = fs.lstatSync(cur, {throwIfNoEntry: false});
    if (!existing && stat) existing = cur;
    if (stat?.isSymbolicLink()) throw new Error(`Symlink in path: ${cur}`);
  }
  if (!existing) return abs;
  return path.join(fs.realpathSync.native(existing), path.relative(existing, abs));
}

export function disjoint(a, b) {
  a = checkedPath(a);
  b = checkedPath(b);
  if (a === b || inside(a, b) || inside(b, a)) throw new Error(`Overlapping directories: ${a} and ${b}`);
}

function walk(dir, visit) {
  for (const ent of fs.readdirSync(dir, {withFileTypes: true}).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const file = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(file, visit);
    else if (ent.isFile()) visit(file);
    else throw new Error(`Symlink or special file in tree: ${file}`);
  }
}

export function checkTree(dir) {
  walk(checkedPath(dir), () => {});
}

export function copyDirRecursive(src, dst) {
  src = checkedPath(src);
  dst = checkedPath(dst);
  disjoint(src, dst);
  walk(src, () => {});
  if (fs.existsSync(dst)) walk(dst, () => {});
  fs.rmSync(dst, {recursive: true, force: true});
  fs.cpSync(src, dst, {recursive: true, mode: fs.constants.COPYFILE_FICLONE});
}

export function fileDigest(file) {
  return digestContent(checkedPath(file), Buffer.allocUnsafe(128 * 1024));
}

function digestContent(file, buf) {
  const hash = createHash('sha256');
  const fd = fs.openSync(file, 'r');
  try {
    let size;
    while ((size = fs.readSync(fd, buf)) > 0) hash.update(buf.subarray(0, size));
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}

export function treeDigest(dir) {
  const hash = createHash('sha256');
  dir = checkedPath(dir);
  const buf = Buffer.allocUnsafe(128 * 1024);
  walk(dir, (file) => hash.update(JSON.stringify([path.relative(dir, file), digestContent(file, buf)])));
  return hash.digest('hex');
}

export function atomicWrite(file, data) {
  file = checkedPath(file);
  const tmp = path.join(path.dirname(file), '.write-' + randomUUID());
  try {
    fs.writeFileSync(tmp, data, {flag: 'wx'});
    fs.renameSync(tmp, file);
  } finally {
    fs.rmSync(tmp, {force: true});
  }
}

export function writeJson(file, value) {
  atomicWrite(file, JSON.stringify(value, null, 2) + '\n');
}
export function readJson(file) {
  return JSON.parse(fs.readFileSync(checkedPath(file), 'utf8'));
}
