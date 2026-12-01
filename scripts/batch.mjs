import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, STYLES, resolveStyleId} from './style-catalog.mjs';

const TOPICS = [
  {slug: 'sky', topic: '为什么天空是蓝色的'},
  {slug: 'kindle', topic: 'Kindle 电子书阅读器'},
  {slug: 'print', topic: '活字印刷术'},
];

function parseBatchArgs(argv) {
  let styles = STYLES.map((s) => s.id);
  let summaryFile = 'batch-summary.json';
  let indexOnly = false;
  const extraFlags = [];

  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--rerender' || k === '--rewrite') {
      extraFlags.push(k);
    } else if (k === '--index-only') {
      indexOnly = true;
    } else if (k === '--styles') {
      styles = argv[++i].split(',').map((s) => s.trim()).filter(Boolean).map(resolveStyleId);
    } else if (k === '--summary') {
      summaryFile = argv[++i];
    } else {
      throw new Error(`Unknown flag: ${k}`);
    }
  }
  return {styles, summaryFile, indexOnly, extraFlags};
}

function buildIndex(runsRoot, summaryFile) {
  const allRows = [];
  const topicSections = [];

  for (const t of TOPICS) {
    const dir = path.join(runsRoot, t.slug);
    const planMeta = fs.existsSync(path.join(dir, 'plan.meta.json'))
      ? JSON.parse(fs.readFileSync(path.join(dir, 'plan.meta.json'), 'utf8'))
      : {};
    const voiceMeta = fs.existsSync(path.join(dir, 'voice.meta.json'))
      ? JSON.parse(fs.readFileSync(path.join(dir, 'voice.meta.json'), 'utf8'))
      : {};

    const cards = [];
    for (const st of STYLES) {
      const reportPath = path.join(dir, `${st.id}-report.json`);
      const metricsPath = path.join(dir, `${st.id}-metrics.json`);
      const mp4Path = path.join(dir, `${st.id}.mp4`);
      if (!fs.existsSync(reportPath) || !fs.existsSync(metricsPath) || !fs.existsSync(mp4Path)) continue;

      const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
      const metrics = JSON.parse(fs.readFileSync(metricsPath, 'utf8'));
      const sizeMb = Number((fs.statSync(mp4Path).size / (1024 * 1024)).toFixed(1));
      const row = {
        slug: t.slug,
        topic: t.topic,
        style: st.id,
        name: st.name,
        family: st.family,
        renderSec: metrics.renderSec,
        sizeMb,
        duration: report.video.duration,
        lufs: report.audio.lufs,
        truePeak: report.audio.truePeak,
        grounded: report.grounded,
        passed: report.passed,
      };
      allRows.push(row);
      cards.push(`
      <div class="card">
        <div class="card-head">
          <strong>${st.name} <code>${st.id}</code></strong>
          <span>${row.duration.toFixed(1)}s · ${row.renderSec}s render · ${row.sizeMb} MB · ${row.lufs} LUFS</span>
        </div>
        <video controls preload="metadata" src="./${t.slug}/${st.id}.mp4"></video>
        <div class="links">
          <a href="./${t.slug}/${st.id}-contact.jpg" target="_blank">Contact Sheet</a>
          <a href="./${t.slug}/${st.id}-report.json" target="_blank">QC Report</a>
          <a href="./${t.slug}/${st.id}.srt" target="_blank">SRT</a>
        </div>
      </div>`);
    }

    topicSections.push(`
  <section>
    <div class="topic-head">
      <h2>${t.topic} <code>(${t.slug})</code> · ${cards.length} styles</h2>
      <div class="meta">
        write: ${planMeta.writeSec ?? '-'}s · voice: ${voiceMeta.voiceSec ?? '-'}s ·
        <a href="./${t.slug}/plan.json" target="_blank">plan.json</a> ·
        <a href="./${t.slug}/script.md" target="_blank">script.md</a>
      </div>
    </div>
    <div class="grid">${cards.join('\n')}</div>
  </section>`);
  }

  fs.writeFileSync(path.join(runsRoot, summaryFile), JSON.stringify(allRows, null, 2));

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>anything2video · 30 Video Matrix (${allRows.length} rendered)</title>
  <style>
    body { margin: 0; padding: 28px; font-family: -apple-system, BlinkMacSystemFont, "Noto Sans SC", sans-serif; background: #0d1017; color: #eef2f7; }
    h1 { margin: 0 0 8px; font-size: 26px; }
    .top-meta { color: #9aa3b8; margin-bottom: 24px; font-size: 14px; }
    section { margin-bottom: 36px; border: 1px solid #242b3a; border-radius: 14px; padding: 20px; background: #131823; }
    .topic-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 12px; margin-bottom: 16px; }
    .topic-head h2 { margin: 0; font-size: 20px; }
    .meta { color: #9aa3b8; font-size: 13px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 16px; }
    .card { background: #192030; border: 1px solid #2a3449; border-radius: 10px; padding: 12px; }
    .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 13px; gap: 8px; }
    .card-head span { color: #8ad8c9; font-size: 12px; }
    video { width: 100%; border-radius: 6px; background: #000; display: block; }
    .links { margin-top: 8px; display: flex; gap: 14px; font-size: 12px; }
    a { color: #5ce6cf; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <h1>anything2video · 全风格跨主题验证矩阵</h1>
  <div class="top-meta">Rendered runs: ${allRows.length} / ${TOPICS.length * STYLES.length} · Programmatic UI + Vector Icons · Mixkit Free License BGM</div>
  ${topicSections.join('\n')}
</body>
</html>
`;
  fs.writeFileSync(path.join(runsRoot, 'index.html'), html);
  console.log(`Built runs/index.html (${allRows.length} videos) -> ${summaryFile}`);
}

const {styles, summaryFile, indexOnly, extraFlags} = parseBatchArgs(process.argv);
const runsRoot = path.join(REPO_ROOT, 'runs');
fs.mkdirSync(runsRoot, {recursive: true});

if (!indexOnly) {
  for (const t of TOPICS) {
    const outDir = path.join(runsRoot, t.slug);
    for (const style of styles) {
      console.log(`\n=== Running ${t.slug}/${style} ===`);
      execFileSync(
        'node',
        ['scripts/make.mjs', '--topic', t.topic, '--style', style, '--music', 'auto', '--out', outDir, ...extraFlags],
        {cwd: REPO_ROOT, stdio: 'inherit'}
      );
    }
  }
}

buildIndex(runsRoot, summaryFile);
