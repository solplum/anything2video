import fs from 'node:fs';
import path from 'node:path';
import {resolveFilmContext, sha256} from './catalog.mjs';

import {ingestSources, publishIngestAssets} from './ingest.mjs';
import {readJson, writeJson} from './files.mjs';
import {argumentValue} from './init.mjs';
import {lockDirectory} from './lock.mjs';

export function parseResearchArgs(argv) {
  const args = {terms: [], force: false, content: []};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--force') {
      args.force = true;
      continue;
    }
    if (k === '--allow-real-assets') {
      args.allowRealAssets = true;
      continue;
    }
    const v = argumentValue(argv, i++);
    if (k === '--film') args.film = v;
    else if (k === '--content') args.content.push(v);
    else if (k === '--assets-dir') args.assetsDir = v;
    else if (k === '--terms') {
      args.terms = v
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean);
    } else {
      throw new Error(`Unknown flag for research: ${k}`);
    }
  }
  return args;
}

export async function gatherResearch({
  topic,
  contentArg = null,
  terms = [],
  outPath,
  force = false,
  fetchFn = globalThis.fetch,
  runDir,
  assetsDir = null,
  allowRealAssets = false,
  pdfOptions,
}) {
  if (typeof fetchFn !== 'function') {
    throw new Error('fetch is unavailable for research');
  }
  const sig = sha256(JSON.stringify({v: 4, topic, contentArg: contentArg ?? null, terms}));
  if (!force && !assetsDir && !allowRealAssets && outPath && fs.existsSync(outPath)) {
    const existing = readJson(outPath);
    if (existing.inputSig === sig) return existing;
  }

  const {sources, assets, assetSources} = await ingestSources({contentArg, fetchFn, runDir, assetsDir, allowRealAssets, pdfOptions});

  const seenPageIds = new Set();
  const ua = 'Anything2Video/7.0 (https://github.com/solplum/anything2video; anything2video@local)';
  const fetchJson = async (url, headers = {}) => {
    const delaysMs = [0, 1500, 3500];
    let lastStatus = 0;
    for (let attempt = 0; attempt < delaysMs.length; attempt++) {
      if (delaysMs[attempt] > 0) {
        await new Promise((r) => setTimeout(r, delaysMs[attempt]));
      }
      const res = await fetchFn(url, {headers: {'User-Agent': ua, ...headers}});
      if (res.ok) return res.json();
      lastStatus = res.status;
      if (res.status !== 429 && res.status !== 503) {
        throw new Error(`HTTP ${res.status} fetching ${url}`);
      }
    }
    throw new Error(`HTTP ${lastStatus} fetching ${url}`);
  };

  const addWikiHits = async (query) => {
    const searchUrl = `https://zh.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json`;
    const searchData = await fetchJson(searchUrl, {'Accept-Language': 'zh-CN'});
    const hits = (searchData?.query?.search ?? []).filter((h) => !seenPageIds.has(h.pageid));
    if (hits.length === 0) return;
    const picked = hits.slice(0, 2);
    picked.forEach((h) => seenPageIds.add(h.pageid));
    const pageIds = picked.map((h) => h.pageid).join('|');
    const extUrl = `https://zh.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&pageids=${pageIds}&format=json`;
    const extData = await fetchJson(extUrl, {'Accept-Language': 'zh-CN'});
    const pages = Object.values(extData?.query?.pages ?? {});
    for (const p of pages) {
      if (!p?.extract) continue;
      sources.push({
        id: `S${sources.length + 1}`,
        title: p.title,
        url: `https://zh.wikipedia.org/wiki/${encodeURIComponent(p.title)}`,
        text: p.extract.trim().slice(0, 8000),
      });
    }
  };

  const queries = [topic, ...terms];
  for (const q of queries) {
    if (q && q.trim()) await addWikiHits(q.trim());
  }

  const result = {
    inputSig: sig,
    topic,
    terms,
    grounded: sources.length > 0,
    sources,
  };
  if (runDir) publishIngestAssets(runDir, assets, assetSources);
  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), {recursive: true});
    writeJson(outPath, result);
  }
  return result;
}

export async function runResearch(argv) {
  const args = parseResearchArgs(argv);
  const {film, runDir} = resolveFilmContext(args.film);
  const outPath = path.resolve(runDir, film.researchPath ?? (path.basename(runDir) === film.style ? '../research.json' : 'research.json'));
  const unlock = lockDirectory(runDir);
  try {
    const res = await gatherResearch({
      topic: film.topic, contentArg: args.content.length ? args.content : film.content,
      terms: args.terms, outPath, force: args.force, runDir,
      assetsDir: args.assetsDir ?? film.assetsDir, allowRealAssets: args.allowRealAssets ?? film.allowRealAssets,
    });
    console.log(`[research] ${res.sources.length} source(s) -> ${outPath}`);
    return res;
  } finally {
    unlock();
  }
}
