import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT} from './catalog.mjs';

import {atomicWrite} from './files.mjs';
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
      rows.push({
        slug: film.slug,
        style: film.style,
        topic: film.topic,
        relDir: `./${slugEnt.name}/${styleEnt.name}`,
        mp4,
        srt,
        status,
        passed: status === 'PASS',
        duration: Number(report?.video?.duration || 0),
        lufs: report?.audio?.lufs,
        richness: report?.richness?.meanDiff,
        renderSec: report?.render?.renderSec,
      });
    }
  }

  rows.sort((a, b) => a.topic.localeCompare(b.topic, 'zh') || a.style.localeCompare(b.style));

  const cards = rows
    .map(
      (r) => `
    <div class="card ${r.status === 'FAIL' || r.status === 'STALE' ? 'fail' : 'ok'}">
      <div class="head">
        <strong>${r.topic}</strong>
        <code>${r.style}</code>
      </div>
      <div class="meta">
        ${r.status} · ${r.duration.toFixed(1)}s · ${r.lufs ?? '-'} LUFS · rich=${r.richness?.toFixed(3) ?? '-'} · render=${r.renderSec ?? '-'}s
      </div>
      <video controls preload="metadata" poster="${r.relDir}/poster.jpg" src="${r.relDir}/${r.mp4}"></video>
      <div class="links">
        <a href="${r.relDir}/contact.jpg" target="_blank">Contact</a>
        <a href="${r.relDir}/report.json" target="_blank">Report</a>
        <a href="${r.relDir}/treatment.md" target="_blank">Treatment</a>
        <a href="${r.relDir}/script.md" target="_blank">Script</a>
        <a href="${r.relDir}/${r.srt}" target="_blank">SRT</a>
      </div>
    </div>`
    )
    .join('\n');

  const html = `${indexHeader}
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>anything2video · Runs Index (${rows.length})</title>
  <style>
    body { margin: 0; padding: 28px; font-family: -apple-system, BlinkMacSystemFont, "Noto Sans SC", sans-serif; background: #0d1017; color: #eef2f7; }
    h1 { margin: 0 0 8px; font-size: 26px; }
    .sub { color: #9aa3b8; margin-bottom: 24px; font-size: 14px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 18px; }
    .card { background: #141a26; border: 1px solid #263044; border-radius: 12px; padding: 14px; }
    .card.fail { border-color: #ef4444; }
    .head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    code { color: #5ce6cf; font-size: 12px; }
    .meta { margin: 6px 0 10px; font-size: 12px; color: #94a3b8; }
    video { width: 100%; border-radius: 6px; background: #000; display: block; aspect-ratio: 16/9; }
    .links { margin-top: 8px; display: flex; gap: 12px; font-size: 12px; flex-wrap: wrap; }
    a { color: #5ce6cf; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <h1>anything2video · 成片索引</h1>
  <div class="sub">共 ${rows.length} 部（1920×1080 @ 30fps）</div>
  <div class="grid">${cards}
  </div>
</body>
</html>
`;
  const outPath = path.join(runsRoot, 'index.html');
  atomicWrite(outPath, html);
  console.log(`[index] ${rows.length} film(s) -> ${outPath}`);
  return {outPath, count: rows.length, rows};
}
