import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {checkedPath, component} from './files.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '../..');
export const TEMPLATE_DIR = path.join(REPO_ROOT, 'template');
export const BGM_DIR = path.join(REPO_ROOT, 'assets/audio/bgm');
export const CATALOG_PATH = path.join(REPO_ROOT, 'styles/catalog.json');

export const MOOD_TO_BGM = {
  tech: 'staring-at-the-night-sky-168.mp3',
  upbeat: 'tapis-615.mp3',
  knowledge: 'classical-vibes-2-684.mp3',
  epic: 'echoes-188.mp3',
  calm: 'miss-you-592.mp3',
};

export const FAMILY_LABELS = {
  medium: '笔迹与介质显影',
  card: '发光与载体卡片',
  editorial: '版式与印刷主视',
  handcraft: '手造物理介质',
  eastern: '东方美学与戏影',
  'toon-game': '漫画、动画与游戏世界',
  'typo-retro': '平面排版与复古电子',
  'engineering-3d': '精密工程、理科与 3D 实体',
  'real-cinema': '真实媒介、档案与电影叙事',
};

export function loadCatalog() {
  return JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
}

export const CATALOG = loadCatalog();
export const STYLES = CATALOG.styles;
export const VALID_STYLE_IDS = new Set(STYLES.map((s) => s.id));

export function sha256(bufOrStr) {
  return crypto.createHash('sha256').update(bufOrStr).digest('hex');
}

export function topicSlug(topic) {
  const ascii = String(topic)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const h = sha256(String(topic)).slice(0, 8);
  return ascii ? `${ascii}-${h}` : `topic-${h}`;
}

export function resolveStyleId(input) {
  const styles = loadCatalog().styles;
  if (typeof input !== 'string' || !input.trim()) {
    throw new Error(`Style is required; choose one of: ${styles.map((s) => `${s.id}(${s.name})`).join(', ')}`);
  }
  const q = input.trim().toLowerCase();
  for (const s of styles) {
    if (s.id.toLowerCase() === q || s.name.toLowerCase() === q) return s.id;
    if (Array.isArray(s.aliases) && s.aliases.some((a) => a.toLowerCase() === q)) return s.id;
  }
  throw new Error(`Unknown style "${input}"; choose one of: ${styles.map((s) => `${s.id}(${s.name})`).join(', ')}`);
}

export function getStyleMeta(id) {
  const styles = loadCatalog().styles;
  const found = styles.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown style id: ${id}`);
  return found;
}

export function resolveFilmPath(filmArg) {
  if (!filmArg) throw new Error('--film <film.json|runDir> is required');
  const abs = path.resolve(filmArg);
  const filmJsonPath = fs.existsSync(abs) && fs.statSync(abs).isDirectory() ? path.join(abs, 'film.json') : abs;
  return checkedPath(filmJsonPath);
}

export function resolveFilmContext(filmArg) {
  const filmJsonPath = resolveFilmPath(filmArg);
  if (!fs.existsSync(filmJsonPath)) throw new Error(`film.json not found: ${filmJsonPath}`);
  const film = JSON.parse(fs.readFileSync(filmJsonPath, 'utf8'));
  component(film.slug, 'slug');
  getStyleMeta(component(film.style, 'style'));
  const runDir = path.dirname(filmJsonPath);
  return {filmJsonPath, film, runDir};
}

function buildReadmeSection(styles) {
  const groups = new Set(styles.map((style) => style.family));
  const lines = ['<!-- style-catalog:start -->', `## ${styles.length} 种风格（纯程序图形 · 独立介质引擎）`, ''];
  for (const fam of groups) {
    const items = styles.filter((s) => s.family === fam);
    lines.push(`### ${FAMILY_LABELS[fam]}（${items.length} 个）`, '');
    lines.push('| 预览 | 风格 | 一句话质感 | 调用 ID | 风格文档 |');
    lines.push('|---|---|---|---|---|');
    for (const s of items) {
      const posterRel = `samples/${s.poster}`;
      const hasPoster = fs.existsSync(path.join(REPO_ROOT, posterRel));
      const previewCell = hasPoster ? `<img src="${posterRel}" width="260" alt="${s.name} 预览">` : '待生成';
      const styleLink = `[STYLE.md](styles/${s.id}/STYLE.md)`;
      lines.push(`| ${previewCell} | **${s.name}** | ${s.summary} | \`${s.id}\` | ${styleLink} |`);
    }
    lines.push('');
  }
  lines.push('<!-- style-catalog:end -->');
  return lines.join('\n');
}

export function replaceCatalogSection(cur, block) {
  const markers = cur.match(/<!-- style-catalog:(?:start|end) -->/g) || [];
  if (markers.join(' ') !== '<!-- style-catalog:start --> <!-- style-catalog:end -->') {
    throw new Error('README requires exactly one ordered pair of style-catalog markers');
  }
  return cur.replace(/<!-- style-catalog:start -->[\s\S]*?<!-- style-catalog:end -->/, () => block);
}

export function generateDocsAndSamples() {
  const catalog = loadCatalog();
  const styles = catalog.styles;
  const manifest = {
    version: catalog.version,
    count: styles.length,
    styles: styles.map((s) => ({
      id: s.id,
      name: s.name,
      family: s.family,
      summary: s.summary,
      poster: s.poster,
      posterExists: fs.existsSync(path.join(REPO_ROOT, 'samples', s.poster)),
      implemented: Boolean(s.implemented),
    })),
  };

  const readmePath = path.join(REPO_ROOT, 'README.md');
  const next = replaceCatalogSection(fs.readFileSync(readmePath, 'utf8'), buildReadmeSection(styles));
  const samplesDir = path.join(REPO_ROOT, 'samples');
  fs.mkdirSync(path.join(samplesDir, 'posters'), {recursive: true});
  fs.writeFileSync(path.join(samplesDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  const cards = styles
    .map((s) => {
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
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>anything2video · ${styles.length} Styles</title>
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
  <h1>anything2video · ${styles.length} 种风格</h1>
  <div class="sub">纯程序化图形 · 每种风格独立介质引擎 · 1920×1080 @ 30fps</div>
  <div class="grid">
${cards}
  </div>
</body>
</html>
`;
  fs.writeFileSync(path.join(samplesDir, 'index.html'), html);

  fs.writeFileSync(readmePath, next);
}
