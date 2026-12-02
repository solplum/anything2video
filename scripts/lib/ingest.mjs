import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {resolveFilmContext, sha256, TEMPLATE_DIR} from './catalog.mjs';
import {checkedPath, writeJson} from './files.mjs';
import {assetKind, assetRecord, loadAssetsManifest, saveAssetsManifest} from './assets.mjs';
import {argumentValue} from './init.mjs';
import {lockDirectory} from './lock.mjs';

const DOCUMENT = /\.(md|markdown|txt|html?|xhtml|rst|adoc)$/i;
const SOURCE = /\.(ts|tsx|js|jsx|mjs|py|json|rs|go|rb|java|c|cpp|h|sh|toml|ya?ml)$/i;
const IGNORE_DIRS = new Set(['.git', 'node_modules', '.venv', '__pycache__']);
const UA = 'Anything2Video/8.0';
const LIMIT = 12000;

function decodeHtml(html) {
  const entities = {nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'"};
  return html.replace(/&(#x[\da-f]+|#\d+|nbsp|amp|lt|gt|quot|apos);/gi, (entity, name) => {
    name = name.toLowerCase();
    if (!name.startsWith('#')) return entities[name];
    const value = name.startsWith('#x') ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return value <= 0x10ffff ? String.fromCodePoint(value) : entity;
  });
}

function cleanHtml(html) {
  return decodeHtml(html.replace(/<!--[^]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template|nav|footer)\b[^>]*>[^]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function article(html) {
  const title = cleanHtml(html.match(/<title\b[^>]*>([^]*?)<\/title\s*>/i)?.[1] ?? '');
  const withoutHead = html.replace(/<head\b[^>]*>[^]*?<\/head\s*>/gi, ' ');
  const body = ['article', 'main', 'body'].map((tag) =>
    withoutHead.match(new RegExp(`<${tag}\\b[^>]*>([^]*?)<\\/${tag}\\s*>`, 'i'))?.[1]
  ).find(Boolean);
  return {title, text: cleanHtml(body ?? withoutHead)};
}

function fetchResource(url, fetchFn, headers = {}, label = 'fetch') {
  return fetchFn(url, {headers: {'User-Agent': UA, ...headers}}).then((response) => {
    if (!response.ok) throw new Error(`Failed to ${label} (HTTP ${response.status}): ${url}`);
    return response;
  });
}

async function githubSource(url, owner, repo, fetchFn) {
  const api = `https://api.github.com/repos/${owner}/${repo}`;
  const get = async (suffix) => (await fetchResource(api + suffix, fetchFn, {Accept: 'application/vnd.github+json'}, 'fetch GitHub repository')).json();
  const meta = await get('');
  const [readme, tree] = await Promise.all([get('/readme'), get('/contents')]);
  if (typeof readme.content !== 'string' || readme.encoding !== 'base64' || !Array.isArray(tree))
    throw new Error(`Unexpected GitHub README or tree response: ${url}`);
  const title = meta.full_name ?? `${owner}/${repo}`;
  const text = [
    title, meta.description, `Default branch: ${meta.default_branch ?? 'unknown'}`,
    `Language: ${meta.language ?? 'unknown'}`, `License: ${meta.license?.spdx_id ?? 'unknown'}`,
    'Top-level tree:', ...tree.map((entry) => `${entry.name}${entry.type === 'dir' ? '/' : ''}`),
    'README:', Buffer.from(readme.content, 'base64').toString('utf8'),
  ].filter(Boolean).join('\n');
  return {title, url, text: text.slice(0, LIMIT)};
}

export function pdfText(file, {spawn = spawnSync, python = path.join(TEMPLATE_DIR, '.venv/bin/python')} = {}) {
  const opts = {encoding: 'utf8', maxBuffer: 16 * 1024 * 1024};
  const poppler = spawn('pdftotext', ['-enc', 'UTF-8', file, '-'], opts);
  if (poppler.status === 0) return poppler.stdout;
  if (poppler.error?.code !== 'ENOENT')
    throw new Error(`pdftotext failed for ${file}: ${poppler.stderr?.trim() || poppler.error?.message || poppler.signal || poppler.status}`);
  const check = spawn(python, ['-c', 'import pypdf'], opts);
  if (check.status !== 0) throw new Error('PDF extraction requires pdftotext or pypdf. Run brew install poppler or uv pip install --python template/.venv/bin/python pypdf');
  const result = spawn(python, ['-c', 'import sys; from pypdf import PdfReader; print("\\n".join(page.extract_text() or "" for page in PdfReader(sys.argv[1]).pages))', file], opts);
  if (result.status !== 0) throw new Error(`pypdf failed for ${file}: ${result.stderr?.trim() || result.error?.message || result.signal || result.status}`);
  return result.stdout;
}

function localSource(file, pdfOptions) {
  const raw = /\.pdf$/i.test(file) ? pdfText(file, pdfOptions) : fs.readFileSync(file, 'utf8');
  const html = /\.(html?|xhtml)$/i.test(file) ? article(raw) : null;
  const text = (html?.text ?? raw).trim().slice(0, LIMIT);
  if (!text) throw new Error(`--content file is empty or has no readable text: ${file}`);
  if (text.includes('\0')) throw new Error(`--content file is not readable text: ${file}`);
  return {title: html?.title || path.basename(file), url: pathToFileURL(file).href, text};
}

function walk(root, dirs) {
  const files = [];
  for (const entry of fs.readdirSync(root, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    const file = path.join(root, entry.name);
    if (entry.isDirectory() && !IGNORE_DIRS.has(entry.name) && !entry.name.startsWith('.') && !dirs.has(file)) {
      files.push(...walk(file, dirs));
    } else if (entry.isFile()) files.push(file);
  }
  return files;
}

function localDirectory(dir, {runDir, assets}, sources) {
  const exclude = new Set(runDir && runDir !== dir ? [runDir] : []);
  const files = walk(dir, exclude);
  const git = fs.existsSync(path.join(dir, '.git'));
  if (git) {
    const readme = files.find((file) => path.dirname(file) === dir && /^readme(?:\.|$)/i.test(path.basename(file)));
    const tree = fs.readdirSync(dir, {withFileTypes: true})
      .filter((entry) => !IGNORE_DIRS.has(entry.name) && !entry.isSymbolicLink())
      .map((entry) => `${entry.name}${entry.isDirectory() ? '/' : ''}`).sort();
    const keyFiles = files.filter((file) => SOURCE.test(file))
      .sort((a, b) => a.split(path.sep).length - b.split(path.sep).length).slice(0, 6);
    const excerpts = keyFiles.map((file) => `${path.relative(dir, file)}:\n${fs.readFileSync(file, 'utf8').slice(0, 700)}`);
    const text = ['Top-level tree:', ...tree, ...(readme ? ['README:', localSource(readme).text.slice(0, 6000)] : []),
      ...(excerpts.length ? ['Key source files:', ...excerpts] : [])].join('\n');
    sources.push({title: path.basename(dir), url: pathToFileURL(dir).href, text: text.slice(0, LIMIT)});
  }
  for (const file of files) {
    if (DOCUMENT.test(file) && fs.statSync(file).size > 0) {
      const source = localSource(file);
      if (!sources.some(({url}) => url === source.url)) sources.push(source);
    }
    const kind = assets && assetKind(file);
    if (kind && !assets.has(file)) {
      assets.set(file, assetRecord(file, {id: `asset-${sha256(file).slice(0, 16)}`, kind, relPath: path.relative(dir, file), source: pathToFileURL(dir).href}));
    }
  }
}

export async function ingestSources({
  contentArg = null, assetsDir = null, allowRealAssets = false, runDir, fetchFn = globalThis.fetch, pdfOptions,
} = {}) {
  const sources = [];
  const assets = allowRealAssets || assetsDir ? new Map() : null;
  const directories = new Set();
  for (const input of [contentArg].flat().filter(Boolean)) {
    if (/^https?:\/\//i.test(input)) {
      const url = new URL(input);
      const github = url.protocol === 'https:' && url.hostname === 'github.com' &&
        url.pathname.match(/^\/([\w-]+)\/([\w.-]+?)\/?$/);
      if (github) {
        sources.push(await githubSource(input, github[1], github[2].replace(/\.git$/, ''), fetchFn));
      } else {
        const response = await fetchResource(input, fetchFn, {}, 'fetch --content URL');
        const {title, text} = article(await response.text());
        if (!text) throw new Error(`--content URL has no readable text: ${input}`);
        sources.push({title: title || input, url: input, text: text.slice(0, LIMIT)});
      }
      continue;
    }
    const file = checkedPath(input);
    const stat = fs.statSync(file, {throwIfNoEntry: false});
    if (stat?.isDirectory()) directories.add(file);
    else if (stat?.isFile()) sources.push(localSource(file, pdfOptions));
    else if (!stat && !/[\/\\]/.test(input) && !/\.[a-z0-9]{1,5}$/i.test(input) && input.trim().length >= 20) {
      sources.push({title: 'User Input Content', url: 'inline://user-content', text: input.trim().slice(0, LIMIT)});
    } else throw new Error(`--content file not found: ${file}`);
  }
  if (assetsDir) {
    const dir = checkedPath(assetsDir);
    if (!fs.statSync(dir, {throwIfNoEntry: false})?.isDirectory()) throw new Error(`Assets directory not found: ${dir}`);
    directories.add(dir);
  }
  for (const dir of directories) localDirectory(dir, {runDir, assets}, sources);
  return {
    sources: sources.map((source, i) => ({id: `S${i + 1}`, ...source})),
    assets: assets && [...assets.values()],
    assetSources: [...directories].map((dir) => pathToFileURL(dir).href),
  };
}

export function publishIngestAssets(runDir, assets, assetSources) {
  if (assets === null) return;
  const manifest = loadAssetsManifest(runDir);
  const refreshed = new Set(assetSources);
  const records = new Map(manifest.assets.filter(({source}) => !refreshed.has(source)).map((asset) => [asset.id, asset]));
  for (const asset of assets) records.set(asset.id, asset);
  saveAssetsManifest(runDir, {...manifest, assets: [...records.values()]});
}

export async function runIngest(argv, options = {}) {
  const args = {content: []};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--allow-real-assets') args.allowRealAssets = true;
    else if (flag === '--film') args.film = argumentValue(argv, i++);
    else if (flag === '--content') args.content.push(argumentValue(argv, i++));
    else if (flag === '--assets-dir') args.assetsDir = argumentValue(argv, i++);
    else throw new Error(`Unknown flag for ingest: ${flag}`);
  }
  const {film, runDir} = resolveFilmContext(args.film);
  const unlock = lockDirectory(runDir);
  try {
    const {sources, assets, assetSources} = await ingestSources({
      ...options, contentArg: args.content.length ? args.content : film.content, runDir,
      assetsDir: args.assetsDir ?? film.assetsDir, allowRealAssets: args.allowRealAssets ?? film.allowRealAssets,
    });
    if (!sources.length && !assets?.length) throw new Error('No ingestible inputs; supply --content or --assets-dir');
    const result = {topic: film.topic, terms: [], grounded: sources.length > 0, sources};
    const file = path.resolve(runDir, film.researchPath ?? (path.basename(runDir) === film.style ? '../research.json' : 'research.json'));
    publishIngestAssets(runDir, assets, assetSources);
    writeJson(file, result);
    console.log(`[ingest] ${sources.length} source(s) -> ${file}`);
    return result;
  } finally {
    unlock();
  }
}
