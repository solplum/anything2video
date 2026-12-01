import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR} from './catalog.mjs';

const require = createRequire(import.meta.url);

export const FORBIDDEN_SOURCE_PATTERNS = [
  {name: 'A2V_SCAFFOLD_UNAUTHORED', re: /A2V_SCAFFOLD_UNAUTHORED/},
  {name: 'Math.random', re: /\bMath\.random\s*\(/},
  {name: 'Date.now', re: /\bDate\.now\s*\(/},
  {name: 'CSS transition', re: /(?:^|[\s,{;])transition\s*:/m},
  {name: 'CSS animation', re: /(?:^|[\s,{;])animation\s*:/m},
  {name: 'CSS @keyframes', re: /@keyframes\b/},
];

export function scanSourceHygiene(dir) {
  const issues = [];
  if (!fs.existsSync(dir)) {
    return [`Missing source directory: ${dir}`];
  }
  const walk = (cur) => {
    for (const ent of fs.readdirSync(cur, {withFileTypes: true})) {
      const fp = path.join(cur, ent.name);
      if (ent.isDirectory()) walk(fp);
      else if (/\.(ts|tsx|css)$/.test(ent.name)) {
        const src = fs.readFileSync(fp, 'utf8');
        for (const pat of FORBIDDEN_SOURCE_PATTERNS) {
          if (pat.re.test(src)) {
            issues.push(`${path.relative(dir, fp)}: contains forbidden ${pat.name}`);
          }
        }
      }
    }
  };
  walk(dir);
  return issues;
}

export function createTempPublicDir(runDir, tag, durationSec = 2) {
  const pubDir = path.join(runDir, `.pub-${tag}`);
  fs.rmSync(pubDir, {recursive: true, force: true});
  fs.mkdirSync(pubDir, {recursive: true});
  fs.symlinkSync(path.join(TEMPLATE_DIR, 'public/fonts'), path.join(pubDir, 'fonts'));
  fs.symlinkSync(path.join(TEMPLATE_DIR, 'public/textures'), path.join(pubDir, 'textures'));
  fs.symlinkSync(path.join(TEMPLATE_DIR, 'node_modules/hanzi-writer-data'), path.join(pubDir, 'hanzi'));
  execFileSync(
    'ffmpeg',
    ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', String(Math.max(1, durationSec)), path.join(pubDir, 'audio.wav')],
    {stdio: 'pipe'}
  );
  return pubDir;
}

export async function resolveBrowserExecutable() {
  const renderer = require(path.join(TEMPLATE_DIR, 'node_modules/@remotion/renderer'));
  const prevCwd = process.cwd();
  try {
    process.chdir(TEMPLATE_DIR);
    const res = await renderer.ensureBrowser({logLevel: 'error'});
    if (!res?.path) throw new Error('Remotion ensureBrowser returned no executable path');
    return res.path;
  } finally {
    process.chdir(prevCwd);
  }
}

export async function bundleAndSelect({entryPath, pubDir, inputProps}) {
  const bundler = require(path.join(TEMPLATE_DIR, 'node_modules/@remotion/bundler'));
  const renderer = require(path.join(TEMPLATE_DIR, 'node_modules/@remotion/renderer'));
  const browserExecutable = await resolveBrowserExecutable();

  const serveUrl = await bundler.bundle({
    entryPoint: entryPath,
    publicDir: pubDir,
    symlinkPublicDir: true,
    onProgress: () => {},
  });

  const composition = await renderer.selectComposition({
    serveUrl,
    id: 'Film',
    inputProps,
    browserExecutable,
    logLevel: 'error',
  });

  return {serveUrl, composition, renderer, browserExecutable};
}

export function resolveFilmInputs(film, runDir) {
  const entryPath = path.resolve(REPO_ROOT, film.entryFile);
  const filmDir = path.resolve(REPO_ROOT, film.filmDir);
  if (!fs.existsSync(entryPath)) throw new Error(`Missing entry file: ${entryPath}`);

  const scriptPath = path.join(runDir, 'script.json');
  const timelinePath = path.join(runDir, 'timeline.json');
  if (!fs.existsSync(scriptPath)) throw new Error(`Missing script.json: ${scriptPath}`);
  if (!fs.existsSync(timelinePath)) throw new Error(`Missing timeline.json: ${timelinePath}`);

  const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
  const timeline = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
  return {entryPath, filmDir, script, timeline};
}
