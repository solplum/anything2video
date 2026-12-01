import fs from 'node:fs';
import path from 'node:path';
import {resolveFilmContext, sha256} from './catalog.mjs';

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseResearchArgs(argv) {
  const args = {terms: [], force: false};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--force') {
      args.force = true;
      continue;
    }
    const v = argv[++i];
    if (v === undefined) throw new Error(`Missing value for ${k}`);
    if (k === '--film') args.film = v;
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
}) {
  if (typeof fetchFn !== 'function') {
    throw new Error('fetch is unavailable for research');
  }
  const sig = sha256(JSON.stringify({v: 4, topic, contentArg: contentArg ?? null, terms}));
  if (!force && outPath && fs.existsSync(outPath)) {
    const existing = JSON.parse(fs.readFileSync(outPath, 'utf8'));
    if (existing.inputSig === sig) return existing;
  }

  const sources = [];
  if (contentArg) {
    if (/^https?:\/\//i.test(contentArg)) {
      const res = await fetchFn(contentArg, {headers: {'User-Agent': 'anything2video/7.0'}});
      if (!res.ok) throw new Error(`Failed to fetch --content URL (${res.status}): ${contentArg}`);
      const text = stripHtml(await res.text()).slice(0, 12000);
      sources.push({id: `S${sources.length + 1}`, title: contentArg, url: contentArg, text});
    } else {
      const abs = path.resolve(contentArg);
      if (fs.existsSync(abs)) {
        const raw = fs.readFileSync(abs, 'utf8');
        const text = (/\.(html?|xhtml)$/i.test(abs) ? stripHtml(raw) : raw).trim().slice(0, 12000);
        if (!text) throw new Error(`--content file is empty: ${abs}`);
        sources.push({id: `S${sources.length + 1}`, title: path.basename(abs), url: `file://${abs}`, text});
      } else if (!/[\/\\]/.test(contentArg) && !/\.[a-z0-9]{1,5}$/i.test(contentArg) && contentArg.trim().length >= 20) {
        sources.push({
          id: `S${sources.length + 1}`,
          title: 'User Input Content',
          url: 'inline://user-content',
          text: contentArg.trim().slice(0, 12000),
        });
      } else {
        throw new Error(`--content file not found: ${abs}`);
      }
    }
  }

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
  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), {recursive: true});
    fs.writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n');
  }
  return result;
}

export async function runResearch(argv) {
  const args = parseResearchArgs(argv);
  const {film} = resolveFilmContext(args.film);
  const res = await gatherResearch({
    topic: film.topic,
    contentArg: film.content,
    terms: args.terms,
    outPath: film.researchPath,
    force: args.force,
  });
  console.log(`[research] ${res.sources.length} source(s) -> ${film.researchPath}`);
  return res;
}
