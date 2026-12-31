import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import os from 'node:os';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR, getStyleMeta, sha256} from './catalog.mjs';

import {checkedPath, component, checkTree, copyDirRecursive, disjoint, inside} from './files.mjs';
import {lockDirectory} from './lock.mjs';
import {isDeepStrictEqual} from 'node:util';
import {stageAssetsToPublic} from './assets.mjs';
import {stageStudioFrames} from './studio/frames.mjs';

const require = createRequire(import.meta.url);
const templateRequire = createRequire(path.join(TEMPLATE_DIR, 'package.json'));

export const BUNDLER_CACHE_DIR = path.join(REPO_ROOT, '.remotion/bundler-cache');
export const HEAVY_3D_STYLES = new Set(['popup-book', 'anatomy', 'diorama', 'particle-echo']);

export const FORBIDDEN_SOURCE_PATTERNS = [
  {name: 'A2V_SCAFFOLD_UNAUTHORED', re: /A2V_SCAFFOLD_UNAUTHORED/, raw: true},
  {name: 'Math.random', re: /\bMath\.random\s*\(/},
  {name: 'Date.now', re: /\bDate\.now\s*\(/},
  {name: 'CSS transition', re: /(?:^|[\s,{;])transition\s*:/m},
  {name: 'CSS animation', re: /(?:^|[\s,{;])animation\s*:/m},
  {name: 'R3F useFrame', re: /\buseFrame\s*\(/},
  {name: 'CSS @keyframes', re: /@keyframes\b/},
  {name: 'CSS backdropFilter', re: /\bbackdropFilter\b|backdrop-filter/i},
  {name: 'Remotion useCurrentFrame', re: /\buseCurrentFrame\s*\(/, allowCoreFilm: true},
  {name: 'CSS-transformed <img>', re: /<img\b[^>]*transform\s*:/is},
  {name: 'Inverse stage scale hack', re: /(?:scale|matrix)\(\s*1\.777\d*/},
];

function stripSourceComments(src) {
  return src.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
}

function hasTransformedGroupHazard(cleanSrc) {
  const tagRe = /<\/?g(?:\s|>|\/)|<(?:text|feGaussianBlur)\b/g;
  const stack = [];
  let m;
  while ((m = tagRe.exec(cleanSrc)) !== null) {
    const tok = m[0];
    if (tok.startsWith('</g')) {
      stack.pop();
    } else if (tok.startsWith('<g')) {
      const rest = cleanSrc.slice(m.index);
      const closeIdx = rest.search(/(?:^|[^=])>/);
      const openTag = closeIdx >= 0 ? rest.slice(0, closeIdx + 1) : tok;
      const selfClosing = /\/>\s*$/.test(openTag);
      const hasTransform = /\btransform\s*=|\bsvgCameraTransform\b/.test(openTag);
      if (!selfClosing) {
        stack.push(hasTransform || (stack.at(-1) ?? false));
      }
    } else if (stack.at(-1)) {
      return tok.slice(1);
    }
  }
  return null;
}

export function scanSourceHygiene(dir) {
  const issues = [];
  if (!fs.existsSync(dir)) {
    return [`Missing source directory: ${dir}`];
  }
  const coreFilmPath = path.resolve(TEMPLATE_DIR, 'src/core/film.tsx');
  const walk = (cur) => {
    for (const ent of fs.readdirSync(cur, {withFileTypes: true})) {
      const fp = path.join(cur, ent.name);
      if (ent.isDirectory()) walk(fp);
      else if (/\.(ts|tsx|css)$/.test(ent.name)) {
        const src = fs.readFileSync(fp, 'utf8');
        const clean = stripSourceComments(src);
        const rel = path.relative(dir, fp);
        for (const pat of FORBIDDEN_SOURCE_PATTERNS) {
          if (pat.allowCoreFilm && path.resolve(fp) === coreFilmPath) continue;
          const haystack = pat.raw ? src : clean;
          if (pat.re.test(haystack)) {
            issues.push(`${rel}: contains forbidden ${pat.name}`);
          }
        }
        const hazard = hasTransformedGroupHazard(clean);
        if (hazard) {
          issues.push(`${rel}: contains <${hazard}> inside transformed <g> (use <foreignObject><div> and avoid feGaussianBlur in scaled groups)`);
        }
      }
    }
  };
  walk(dir);
  return issues;
}

export function defaultGlRenderer() {
  return process.env.A2V_GL || (process.platform === 'linux' ? 'swangle' : 'angle');
}

export function remotionOptions(
  style,
  {platform = process.platform, arch = process.arch, cpus = os.cpus().length, gl = defaultGlRenderer()} = {}
) {
  if (!getStyleMeta(style).requires3D) return {};
  const heavy = HEAVY_3D_STYLES.has(style) || platform !== 'darwin' || arch !== 'arm64' || gl === 'swangle';
  const concurrency = heavy ? 2 : Math.min(6, Math.max(2, Math.floor(cpus / 2)));
  return {chromiumOptions: {gl}, concurrency};
}

export function loadTemplateModule(entryRelToSrc) {
  const {outputFiles} = templateRequire('esbuild').buildSync({
    entryPoints: [path.join(TEMPLATE_DIR, 'src', entryRelToSrc)],
    bundle: true,
    write: false,
    format: 'cjs',
    packages: 'external',
    platform: 'node',
  });
  const mod = {exports: {}};
  new Function('module', 'exports', 'require', outputFiles[0].text)(mod, mod.exports, templateRequire);
  return mod.exports;
}

export async function withLocalHanziFetch(fn) {
  const hanziDir = path.join(TEMPLATE_DIR, 'node_modules/hanzi-writer-data');
  const prevFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const decoded = decodeURIComponent(String(url));
    if (decoded.includes('hanzi/') && decoded.endsWith('.json')) {
      const filename = component(path.basename(decoded), 'hanzi glyph file');
      const glyphPath = path.join(hanziDir, filename);
      if (!fs.existsSync(glyphPath)) {
        return new Response('Not Found', {status: 404});
      }
      return new Response(fs.readFileSync(glyphPath, 'utf8'), {
        status: 200,
        headers: {'content-type': 'application/json'},
      });
    }
    return prevFetch(url, init);
  };
  try {
    return await fn();
  } finally {
    globalThis.fetch = prevFetch;
  }
}

export async function resolveFilmPropsInNode({film, filmDir, inputProps}) {
  const srcRoot = path.join(TEMPLATE_DIR, 'src');
  const filmDirAbs = checkedPath(path.resolve(REPO_ROOT, filmDir));
  const filmFileAbs = path.resolve(REPO_ROOT, film.filmFile ?? path.join(filmDirAbs, 'Film.tsx'));
  if (film.filmFile !== undefined && !inside(filmDirAbs, checkedPath(filmFileAbs))) {
    throw new Error(`Film file outside film source: ${filmFileAbs}`);
  }
  if (!inside(srcRoot, filmFileAbs) || !fs.existsSync(filmFileAbs)) return null;
  const filmFileRel = path.relative(srcRoot, checkedPath(filmFileAbs));
  return withLocalHanziFetch(async () => {
    const mod = loadTemplateModule(filmFileRel);
    let resolver = null;
    if (typeof mod.resolveProps === 'function') {
      resolver = mod.resolveProps;
    } else if (typeof mod.Root?.resolveProps === 'function') {
      resolver = mod.Root.resolveProps;
    } else if (typeof mod.Root === 'function') {
      const el = mod.Root({});
      if (typeof el?.props?.calculateMetadata === 'function') {
        resolver = async (props) => (await el.props.calculateMetadata({props})).props;
      }
    } else if (typeof mod.Scene === 'function' && typeof mod.buildManifest === 'function') {
      const {defineFilm} = loadTemplateModule('core/film.tsx');
      resolver = defineFilm({
        style: film.style,
        slug: film.slug,
        defaultScript: inputProps.script,
        defaultTimeline: inputProps.timeline,
        buildManifest: mod.buildManifest,
        collectHanziChars: mod.collectHanziChars,
        Component: mod.Scene,
      }).resolveProps;
    }
    if (!resolver) return {missingResolver: true, filmFileRel};
    const props = await resolver(inputProps);
    const {durationInFrames, width, height} = props.manifest;
    return {id: 'Film', durationInFrames, fps: 30, width, height, props, filmFileRel};
  });
}

export function stageHanziChars(pubDir, chars) {
  const hanziSrc = path.join(TEMPLATE_DIR, 'node_modules/hanzi-writer-data');
  const hanziDst = path.join(pubDir, 'hanzi');
  fs.mkdirSync(hanziDst, {recursive: true});
  for (const ch of new Set(chars)) {
    const name = `${ch}.json`;
    component(name, 'hanzi glyph file');
    const src = path.join(hanziSrc, name);
    if (!fs.existsSync(src)) throw new Error(`Missing hanzi-writer-data for "${ch}"`);
    fs.copyFileSync(src, path.join(hanziDst, name), fs.constants.COPYFILE_FICLONE);
  }
}

function decodeUnicodeEscapes(text) {
  return text
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
}

function collectHanziCharsFromPaths(scanPaths) {
  const chars = new Set();
  const hanziRe = /\p{Script=Han}/gu;
  const walk = (target) => {
    let checked;
    try {
      checked = checkedPath(target);
    } catch {
      return;
    }
    const stat = fs.lstatSync(checked, {throwIfNoEntry: false});
    if (!stat) return;
    if (stat.isDirectory()) {
      for (const ent of fs.readdirSync(checked, {withFileTypes: true})) {
        if (ent.name === 'node_modules' || ent.name === '.generations' || ent.name.startsWith('.')) continue;
        walk(path.join(checked, ent.name));
      }
      return;
    }
    if (!stat.isFile() || !/\.(ts|tsx|js|mjs|json)$/.test(checked)) return;
    const raw = fs.readFileSync(checked, 'utf8');
    const text = raw.includes('\\u') ? raw + '\n' + decodeUnicodeEscapes(raw) : raw;
    for (const m of text.matchAll(hanziRe)) chars.add(m[0]);
  };
  for (const p of scanPaths) walk(p);
  return chars;
}

function stageHanziSubset(hanziSrcDir, dstDir, scanPaths) {
  fs.mkdirSync(dstDir, {recursive: true});
  const chars = collectHanziCharsFromPaths(scanPaths);
  for (const ch of chars) {
    const srcFile = path.join(hanziSrcDir, `${ch}.json`);
    if (fs.existsSync(srcFile)) {
      fs.copyFileSync(srcFile, path.join(dstDir, `${ch}.json`), fs.constants.COPYFILE_FICLONE);
    }
  }
}

export function pruneBundleHanzi(serveUrl, hanziData) {
  if (!hanziData || typeof hanziData !== 'object') return;
  const hanziDir = path.join(serveUrl, 'public/hanzi');
  if (!fs.existsSync(hanziDir)) return;
  const keep = new Set(Object.keys(hanziData));
  for (const ent of fs.readdirSync(hanziDir, {withFileTypes: true})) {
    if (!ent.isFile() || !ent.name.endsWith('.json')) continue;
    const ch = ent.name.slice(0, -5);
    if (!keep.has(ch)) fs.unlinkSync(path.join(hanziDir, ent.name));
  }
}

export function createTempPublicDir(runDir, tag, durationSec = 2, {withAssets = false, hanziChars, hanziScanPaths} = {}) {
  component(tag, 'temporary directory tag');
  const pubDir = fs.mkdtempSync(path.join(runDir, `.pub-${tag}-`));
  try {
    for (const [name, rel] of [
      ['fonts', 'public/fonts'],
      ['textures', 'public/textures'],
      ['hanzi', 'node_modules/hanzi-writer-data'],
    ]) {
      const src = path.join(TEMPLATE_DIR, rel);
      const dst = path.join(pubDir, name);
      if (tag === 'render') {
        if (name === 'hanzi' && hanziChars !== undefined) {
          stageHanziChars(pubDir, hanziChars);
        } else if (name === 'hanzi' && Array.isArray(hanziScanPaths) && hanziScanPaths.length > 0) {
          stageHanziSubset(src, dst, hanziScanPaths);
        } else {
          copyDirRecursive(src, dst);
        }
      } else {
        fs.symlinkSync(src, dst, process.platform === 'win32' ? 'junction' : 'dir');
      }
    }
    const assetsManifest = stageAssetsToPublic(runDir, pubDir);
    for (const asset of assetsManifest.assets) {
      if (asset.studioFrames !== undefined) stageStudioFrames(pubDir, asset);
    }
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-f',
        'lavfi',
        '-i',
        'anullsrc=r=48000:cl=stereo',
        '-t',
        String(Math.max(1, durationSec)),
        path.join(pubDir, 'audio.wav'),
      ],
      {stdio: 'pipe'}
    );
    return withAssets ? {pubDir, assetsManifest} : pubDir;
  } catch (error) {
    fs.rmSync(pubDir, {recursive: true, force: true});
    throw error;
  }
}

export async function resolveBrowserExecutable() {
  const rendererDir = path.join(TEMPLATE_DIR, 'node_modules/@remotion/renderer');
  const renderer = require(rendererDir);
  const prevCwd = process.cwd();
  try {
    // Remotion 4.0.540 prefers a cached default browser even over an explicit
    // version. Keep the film renderer's cache separate from Studio's.
    process.chdir(rendererDir);
    // Chrome for Testing has no Linux ARM64 build for 149. Remotion accepts
    // the corresponding Playwright revision on that platform.
    const version = process.platform === 'linux' && process.arch === 'arm64' ? '1228' : '149.0.7790.0';
    const res = await renderer.ensureBrowser({
      logLevel: 'error',
      onBrowserDownload: () => ({version, onProgress() {}}),
    });
    if (!res?.path) throw new Error('Remotion ensureBrowser returned no executable path');
    return res.path;
  } finally {
    process.chdir(prevCwd);
  }
}

export async function withBrowser(renderer, browserExecutable, chromiumOptions, work) {
  if (typeof renderer?.openBrowser !== 'function') {
    return await work(undefined);
  }
  const browser = await renderer.openBrowser('chrome', {browserExecutable, chromiumOptions, logLevel: 'error'});
  try {
    return await work(browser);
  } finally {
    await browser.close({silent: true});
  }
}

export async function openRemotionBrowser(chromiumOptions) {
  const renderer = require(path.join(TEMPLATE_DIR, 'node_modules/@remotion/renderer'));
  const browserExecutable = await resolveBrowserExecutable();
  const browser = await renderer.openBrowser('chrome', {browserExecutable, chromiumOptions, logLevel: 'error'});
  return {renderer, browserExecutable, browser};
}

export async function selectBundle(serveUrl, inputProps, chromiumOptions, opts = {}) {
  const renderer = opts.renderer ?? require(path.join(TEMPLATE_DIR, 'node_modules/@remotion/renderer'));
  const browserExecutable = opts.browserExecutable ?? (await resolveBrowserExecutable());
  const runSelect = async (browser) => {
    const composition = await renderer.selectComposition({
      serveUrl,
      id: 'Film',
      inputProps,
      browserExecutable,
      chromiumOptions,
      ...(browser ? {puppeteerInstance: browser} : {}),
      logLevel: 'error',
    });
    return {serveUrl, composition, renderer, browserExecutable, chromiumOptions};
  };
  if (opts.puppeteerInstance) {
    return await runSelect(opts.puppeteerInstance);
  }
  return await withBrowser(renderer, browserExecutable, chromiumOptions, runSelect);
}

export function selectionIdentity({props, ...settings}) {
  const {manifest, ...resolvedProps} = props;
  if (!Array.isArray(manifest?.events) || !Array.isArray(manifest?.texts))
    throw new Error('Invalid production manifest');
  return JSON.parse(JSON.stringify({...settings, resolvedProps, manifest}));
}

export function verifySelection(expected, composition) {
  if (!isDeepStrictEqual(expected, selectionIdentity(composition)))
    throw new Error('Composition settings or manifest changed between selections');
}

export async function bundleFilm({entryPath, pubDir, sourceArchive, enableCaching = true}) {
  const bundler = require(path.join(TEMPLATE_DIR, 'node_modules/@remotion/bundler'));
  const renderer = require(path.join(TEMPLATE_DIR, 'node_modules/@remotion/renderer'));
  const outDir = fs.mkdtempSync(path.join(path.dirname(pubDir), '.bundle-'));
  let unlockCache = null;
  let ephemeralCacheDir = null;
  let activeCacheDir = null;
  if (enableCaching) {
    const entryCacheDir = path.join(BUNDLER_CACHE_DIR, sha256(checkedPath(entryPath)).slice(0, 16));
    fs.mkdirSync(entryCacheDir, {recursive: true});
    try {
      unlockCache = lockDirectory(entryCacheDir, false);
      activeCacheDir = entryCacheDir;
    } catch (err) {
      if (!/busy/i.test(String(err?.message ?? err))) throw err;
      ephemeralCacheDir = fs.mkdtempSync(path.join(path.dirname(pubDir), '.bcache-'));
      activeCacheDir = ephemeralCacheDir;
    }
  }
  const runBundle = () =>
    bundler.bundle({
      entryPoint: entryPath,
      rootDir: TEMPLATE_DIR,
      publicDir: pubDir,
      outDir,
      enableCaching,
      symlinkPublicDir: !sourceArchive,
      webpackOverride(config) {
        config.plugins.push({
          apply(compiler) {
            if (enableCaching && activeCacheDir && compiler.options.cache && compiler.options.cache.type === 'filesystem') {
              fs.mkdirSync(activeCacheDir, {recursive: true});
              compiler.options.cache.cacheDirectory = activeCacheDir;
            }
            if (sourceArchive) {
              compiler.hooks.afterCompile.tap('ArchiveFilmSources', (compilation) => {
                for (const file of compilation.fileDependencies) {
                  if (
                    !inside(REPO_ROOT, file) ||
                    file.split(path.sep).includes('node_modules') ||
                    !fs.statSync(file, {throwIfNoEntry: false})?.isFile()
                  )
                    continue;
                  const dst = path.join(sourceArchive, path.relative(REPO_ROOT, file));
                  fs.mkdirSync(path.dirname(dst), {recursive: true});
                  fs.copyFileSync(checkedPath(file), dst);
                }
              });
            }
          },
        });
        return config;
      },
    });
  try {
    let serveUrl;
    try {
      serveUrl = await runBundle();
    } catch (err) {
      if (!enableCaching || !activeCacheDir || !/PackFileCacheStrategy|deserialize|cache/i.test(String(err?.message ?? err))) {
        throw err;
      }
      for (const ent of fs.readdirSync(activeCacheDir)) {
        fs.rmSync(path.join(activeCacheDir, ent), {recursive: true, force: true});
      }
      if (sourceArchive) fs.rmSync(sourceArchive, {recursive: true, force: true});
      serveUrl = await runBundle();
    }
    const browserExecutable = await resolveBrowserExecutable();
    return {serveUrl, renderer, browserExecutable};
  } catch (error) {
    fs.rmSync(outDir, {recursive: true, force: true});
    throw error;
  } finally {
    unlockCache?.();
    if (ephemeralCacheDir) fs.rmSync(ephemeralCacheDir, {recursive: true, force: true});
  }
}

export async function bundleAndSelect({
  entryPath,
  pubDir,
  inputProps,
  sourceArchive,
  chromiumOptions,
  enableCaching = true,
  puppeteerInstance,
}) {
  const bundled = await bundleFilm({entryPath, pubDir, sourceArchive, enableCaching});
  try {
    return await selectBundle(bundled.serveUrl, inputProps, chromiumOptions, {
      puppeteerInstance,
      renderer: bundled.renderer,
      browserExecutable: bundled.browserExecutable,
    });
  } catch (error) {
    fs.rmSync(bundled.serveUrl, {recursive: true, force: true});
    throw error;
  }
}

export function resolveFilmInputs(film, runDir) {
  component(film.slug, 'slug');
  const demo = path.resolve(REPO_ROOT, getStyleMeta(component(film.style, 'style')).demoDir);
  const filmDir = checkedPath(path.resolve(REPO_ROOT, film.filmDir));
  if (!inside(path.join(TEMPLATE_DIR, 'src/films'), filmDir) && filmDir !== demo && !inside(demo, filmDir)) {
    throw new Error(`Film source outside its authorized root: ${filmDir}`);
  }
  disjoint(filmDir, runDir);
  checkTree(filmDir);
  const entryPath = checkedPath(path.resolve(REPO_ROOT, film.entryFile));
  if (!inside(filmDir, entryPath) || !fs.statSync(entryPath).isFile())
    throw new Error(`Entry outside film source: ${entryPath}`);

  const scriptPath = path.join(runDir, 'script.json');
  const timelinePath = path.join(runDir, 'timeline.json');
  if (!fs.existsSync(scriptPath)) throw new Error(`Missing script.json: ${scriptPath}`);
  if (!fs.existsSync(timelinePath)) throw new Error(`Missing timeline.json: ${timelinePath}`);

  const script = JSON.parse(fs.readFileSync(checkedPath(scriptPath), 'utf8'));
  const timeline = JSON.parse(fs.readFileSync(checkedPath(timelinePath), 'utf8'));
  return {entryPath, filmDir, script, timeline};
}

export function validateBeatRanges(timeline) {
  const {fps, totalFrames, beats} = timeline ?? {};
  if (fps !== 30 || !Number.isInteger(totalFrames) || totalFrames < 1 || !Array.isArray(beats) || !beats.length)
    throw new Error('Expected a 30 fps timeline with beat ranges and positive totalFrames');
  let next = 1;
  const ids = new Set();
  for (const beat of beats) {
    if (typeof beat?.id !== 'string' || !beat.id.trim() || ids.has(beat.id) ||
        beat.from !== next || !Number.isInteger(beat.to) || beat.to < beat.from || beat.to > totalFrames)
      throw new Error(`Invalid timeline beat range or id: ${beat?.id}`);
    ids.add(beat.id);
    next = beat.to + 1;
  }
  if (next !== totalFrames + 1) throw new Error('Timeline beats do not cover totalFrames');
  return beats;
}
