import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, loadCatalog} from './catalog.mjs';

import {atomicWrite, readJson} from './files.mjs';
import {escapeHtml, filterScript, galleryCss, worldFilter} from './gallery-html.mjs';
import {lockDirectory} from './lock.mjs';
import {indexStatus} from './provenance.mjs';

const indexHeader = '<!doctype html>\n<!-- a2v:runs-index -->';

export function isRunsIndex(root) {
  const file = path.join(root, 'index.html');
  if (!fs.lstatSync(file, {throwIfNoEntry: false})?.isFile()) return false;
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.alloc(indexHeader.length);
    fs.readSync(fd, buf);
    return buf.toString() === indexHeader;
  } finally { fs.closeSync(fd); }
}

export function invalidateRunsIndex(root) {
  atomicWrite(path.join(root, 'index.html'), indexHeader + '<p>Updating run certifications.</p>');
}

export function buildRunsIndex(runsRoot = path.join(REPO_ROOT, 'runs')) {
  fs.mkdirSync(runsRoot, {recursive: true});
  const unlock = lockDirectory(runsRoot, true);
  try { invalidateRunsIndex(runsRoot); return writeRunsIndex(runsRoot); }
  finally { unlock(); }
}

export function writeRunsIndex(runsRoot = path.join(REPO_ROOT, 'runs')) {
  fs.mkdirSync(runsRoot, {recursive: true});
  const {styles, worlds} = loadCatalog();
  const families = new Map(styles.flatMap(({id, aliases, family}) => [id, ...aliases].map((name) => [name, family])));
  const rows = [];

  for (const slugEnt of fs.readdirSync(runsRoot, {withFileTypes: true})) {
    if (!slugEnt.isDirectory()) continue;
    const slugDir = path.join(runsRoot, slugEnt.name);
    for (const styleEnt of fs.readdirSync(slugDir, {withFileTypes: true})) {
      if (!styleEnt.isDirectory()) continue;
      const runDir = path.join(slugDir, styleEnt.name);
      const reportPath = path.join(runDir, 'report.json');
      const filmPath = path.join(runDir, 'film.json');
      if (!fs.existsSync(reportPath) || !fs.existsSync(filmPath)) continue;
      const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
      const film = JSON.parse(fs.readFileSync(filmPath, 'utf8'));
      const base = `${film.slug}-${film.style}`;
      const mp4 = `${base}.mp4`;
      const srt = `${base}.srt`;
      const status = indexStatus(runDir, film, report);
      const incremental = status === 'PASS' ? readJson(path.join(runDir, 'render.meta.json')).incremental : undefined;
      rows.push({
        slug: film.slug,
        style: film.style,
        topic: film.topic,
        family: families.get(film.style) ?? '',
        relDir: `./${encodeURIComponent(slugEnt.name)}/${encodeURIComponent(styleEnt.name)}`,
        mp4,
        srt,
        status,
        passed: status === 'PASS',
        aspect: film.aspect === '9:16' || report?.video?.height > report?.video?.width ? '9:16' : '16:9',
        duration: report?.video?.duration,
        incremental,
        lufs: report?.audio?.lufs,
        richness: report?.richness?.meanDiff,
        renderSec: report?.render?.renderSec,
      });
    }
  }

  rows.sort((a, b) => a.topic.localeCompare(b.topic, 'zh') || a.style.localeCompare(b.style));

  const cards = rows.map((r) => {
    const badges = [r.status, r.aspect];
    if (Number.isFinite(r.duration)) badges.push(`${r.duration.toFixed(1)} 秒`);
    if (r.incremental) badges.push(`增量渲染 · 复用 ${r.incremental.reusedFrames}/${r.incremental.totalFrames} 帧`);
    const badgeHtml = badges.map((label) => `<span class="badge">${escapeHtml(label)}</span>`).join('');
    const rel = r.relDir;
    const links = [
      ['Contact', 'contact.jpg'], ['Poster', 'poster.jpg'], ['Report', 'report.json'],
      ['Treatment', 'treatment.md'], ['Script', 'script.md'], ['SRT', r.srt],
    ].map(([label, file]) => `<a href="${rel}/${encodeURIComponent(file)}" target="_blank" rel="noopener">${label}</a>`).join('');
    return `
    <article class="card ${r.status === 'FAIL' || r.status === 'STALE' ? 'fail' : 'ok'}" data-world="${escapeHtml(r.family)}">
      <video class="${r.aspect === '9:16' ? 'portrait' : 'landscape'}" controls playsinline preload="metadata" poster="${rel}/poster.jpg" src="${rel}/${encodeURIComponent(r.mp4)}"></video>
      <div class="head">
        <h2>${escapeHtml(r.topic)}</h2>
        <code>${escapeHtml(r.style)}</code>
      </div>
      <div class="badges">${badgeHtml}</div>
      <div class="meta">
        ${escapeHtml(r.lufs ?? '—')} LUFS · meanDiff ${r.richness?.toFixed(3) ?? '—'} · 渲染 ${escapeHtml(r.renderSec ?? '—')} 秒
      </div>
      <div class="links">${links}</div>
    </article>`;
  }).join('\n');

  const html = `${indexHeader}
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>anything2video · Runs Index (${rows.length})</title>
  <style>
${galleryCss}
    .card.fail { border-color: #ef4444; }
    .meta { margin: 8px 0 10px; font-size: 12px; color: #a9b4c8; }
    video { width: 100%; border-radius: 6px; background: #000; display: block; }
    video.landscape { aspect-ratio: 16/9; }
    video.portrait { aspect-ratio: 9/16; max-height: 440px; width: auto; max-width: 100%; margin: auto; }
  </style>
</head>
<body>
  <h1>anything2video · 成片索引</h1>
  <p class="sub">共 ${rows.length} 部</p>
  ${worldFilter(worlds)}
  <main class="grid">${cards}
  </main>
  <p id="empty" role="status"${rows.length ? ' hidden' : ''}>这个视觉世界暂无成片。</p>
  ${filterScript}
</body>
</html>
`;
  const outPath = path.join(runsRoot, 'index.html');
  atomicWrite(outPath, html);
  console.log(`[index] ${rows.length} film(s) -> ${outPath}`);
  return {outPath, count: rows.length, rows};
}
