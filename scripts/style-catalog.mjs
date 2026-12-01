import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '..');
const CATALOG_PATH = path.join(REPO_ROOT, 'styles/catalog.json');

export const CATALOG = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
export const STYLES = CATALOG.styles;
export const VALID_STYLE_IDS = new Set(STYLES.map((s) => s.id));

const FAMILY_LABELS = {
  medium: '笔迹与介质显影',
  card: '发光与载体卡片',
  editorial: '版式与印刷主视',
};

export function resolveStyleId(input) {
  if (typeof input !== 'string' || !input.trim()) {
    throw new Error(`Style is required; choose one of: ${STYLES.map((s) => `${s.id}(${s.name})`).join(', ')}`);
  }
  const q = input.trim().toLowerCase();
  for (const s of STYLES) {
    if (s.id.toLowerCase() === q || s.name.toLowerCase() === q) return s.id;
    if (Array.isArray(s.aliases) && s.aliases.some((a) => a.toLowerCase() === q)) return s.id;
  }
  throw new Error(`Unknown style "${input}"; choose one of: ${STYLES.map((s) => `${s.id}(${s.name})`).join(', ')}`);
}

export function getStyleMeta(id) {
  const found = STYLES.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown style id: ${id}`);
  return found;
}

function buildReadmeSection() {
  const groups = ['medium', 'card', 'editorial'];
  const lines = ['<!-- style-catalog:start -->', '## 10 种保留风格', ''];
  for (const fam of groups) {
    const items = STYLES.filter((s) => s.family === fam);
    lines.push(`### ${FAMILY_LABELS[fam]}（${items.length} 个）`, '');
    lines.push('| 预览 | 风格 | 一句话质感 | 调用 ID |');
    lines.push('|---|---|---|---|');
    for (const s of items) {
      const posterRel = `samples/${s.poster}`;
      const hasPoster = fs.existsSync(path.join(REPO_ROOT, posterRel));
      const previewCell = hasPoster ? `<img src="${posterRel}" width="260" alt="${s.name} 预览">` : '待生成';
      lines.push(`| ${previewCell} | **${s.name}** | ${s.summary} | \`${s.id}\` |`);
    }
    lines.push('');
  }
  lines.push('<!-- style-catalog:end -->');
  return lines.join('\n');
}

export function generateDocsAndSamples() {
  const manifest = {
    version: CATALOG.version,
    count: STYLES.length,
    styles: STYLES.map((s) => ({
      id: s.id,
      name: s.name,
      family: s.family,
      summary: s.summary,
      poster: s.poster,
      posterExists: fs.existsSync(path.join(REPO_ROOT, 'samples', s.poster)),
    })),
  };

  const samplesDir = path.join(REPO_ROOT, 'samples');
  fs.mkdirSync(path.join(samplesDir, 'posters'), {recursive: true});
  fs.writeFileSync(path.join(samplesDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  const cards = STYLES.map((s) => {
    const hasPoster = fs.existsSync(path.join(samplesDir, s.poster));
    const media = hasPoster
      ? `<img src="./${s.poster}" alt="${s.name}" />`
      : `<div class="missing">Poster not generated</div>`;
    return `    <div class="card">
      ${media}
      <div class="meta">
        <div><strong>${s.name}</strong> <code>${s.id}</code></div>
        <span class="fam">${FAMILY_LABELS[s.family]}</span>
      </div>
      <p>${s.summary}</p>
    </div>`;
  }).join('\n');

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>anything2video · 10 Styles</title>
  <style>
    body { margin: 0; padding: 28px; font-family: -apple-system, BlinkMacSystemFont, "Noto Sans SC", sans-serif; background: #0d1017; color: #eef2f7; }
    h1 { margin: 0 0 8px; font-size: 26px; }
    .sub { color: #9aa3b8; margin-bottom: 24px; font-size: 14px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 18px; }
    .card { background: #141a26; border: 1px solid #263044; border-radius: 12px; padding: 14px; }
    img { width: 100%; border-radius: 8px; display: block; aspect-ratio: 16/9; object-fit: cover; background: #000; }
    .missing { aspect-ratio: 16/9; display: flex; align-items: center; justify-content: center; background: #1e2536; border-radius: 8px; color: #9aa3b8; }
    .meta { display: flex; justify-content: space-between; align-items: center; margin: 10px 0 6px; }
    code { color: #5ce6cf; font-size: 12px; margin-left: 6px; }
    .fam { font-size: 12px; color: #fbbf24; }
    p { margin: 0; font-size: 13px; color: #cbd5e1; line-height: 1.5; }
  </style>
</head>
<body>
  <h1>anything2video · 10 种保留风格</h1>
  <div class="sub">纯程序化图形 + 矢量图标，任意「主题 + 风格」一键成片</div>
  <div class="grid">
${cards}
  </div>
</body>
</html>
`;
  fs.writeFileSync(path.join(samplesDir, 'index.html'), html);

  const readmePath = path.join(REPO_ROOT, 'README.md');
  if (fs.existsSync(readmePath)) {
    const cur = fs.readFileSync(readmePath, 'utf8');
    const block = buildReadmeSection();
    if (/<!-- style-catalog:start -->[\s\S]*<!-- style-catalog:end -->/.test(cur)) {
      const next = cur.replace(/<!-- style-catalog:start -->[\s\S]*<!-- style-catalog:end -->/, block);
      fs.writeFileSync(readmePath, next);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes('--generate')) {
  generateDocsAndSamples();
  console.log(`Updated samples/manifest.json, samples/index.html, and README.md (${STYLES.length} styles)`);
}
