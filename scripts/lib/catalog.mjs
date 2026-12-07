import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {checkedPath, component} from './files.mjs';
import {escapeHtml, filterScript, galleryCss, worldFilter} from './gallery-html.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '../..');
export const TEMPLATE_DIR = path.join(REPO_ROOT, 'template');
export const VENV_PYTHON = path.join(
  TEMPLATE_DIR,
  process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python'
);
export const BGM_DIR = path.join(REPO_ROOT, 'assets/audio/bgm');
export const CATALOG_PATH = path.join(REPO_ROOT, 'styles/catalog.json');

export function isEntrypoint(metaUrl, argv1 = process.argv[1]) {
  if (!argv1) return false;
  const canonical = (p) => {
    let resolved;
    try {
      resolved = fs.realpathSync.native(p);
    } catch {
      resolved = path.resolve(p);
    }
    return process.platform === 'win32' ? resolved.replace(/^\\\\\?\\/, '').toLowerCase() : resolved;
  };
  return canonical(argv1) === canonical(fileURLToPath(metaUrl));
}

export const MOOD_TO_BGM = {
  tech: 'staring-at-the-night-sky-168.mp3',
  upbeat: 'tapis-615.mp3',
  knowledge: 'classical-vibes-2-684.mp3',
  epic: 'echoes-188.mp3',
  calm: 'miss-you-592.mp3',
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

export function resolveStyleInfo(input) {
  const catalog = loadCatalog();
  const styles = catalog.styles;
  if (typeof input !== 'string' || !input.trim()) {
    throw new Error(`Style is required; choose one of: ${styles.map((s) => `${s.id}(${s.name})`).join(', ')}`);
  }
  const q = input.trim().toLowerCase();
  const retired = catalog.retired ?? {};
  for (const [rid, info] of Object.entries(retired)) {
    const rAliases = [rid, info.name, ...(info.aliases ?? [])].map((x) => String(x).toLowerCase());
    if (rAliases.includes(q)) {
      const suggest = (info.suggest ?? []).join('、');
      throw new Error(`${info.name ?? rid} (${rid}) 已在 v9 下架（${info.reason}），可改用：${suggest}`);
    }
  }
  for (const s of styles) {
    if (s.id.toLowerCase() === q || s.name.toLowerCase() === q) {
      return {id: s.id, mergedAlias: false};
    }
    if (Array.isArray(s.mergedAliases) && s.mergedAliases.some((a) => a.toLowerCase() === q)) {
      return {id: s.id, mergedAlias: true};
    }
    if (Array.isArray(s.aliases) && s.aliases.some((a) => a.toLowerCase() === q)) {
      return {id: s.id, mergedAlias: false};
    }
  }
  throw new Error(`Unknown style "${input}"; choose one of: ${styles.map((s) => `${s.id}(${s.name})`).join(', ')}`);
}

export function resolveStyleId(input) {
  return resolveStyleInfo(input).id;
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

function buildReadmeSection({styles, worlds}) {
  const lines = ['<!-- style-catalog:start -->', `## ${worlds.length} 个视觉世界 · ${styles.length} 种风格`, ''];
  for (const world of worlds) {
    const items = styles.filter((s) => s.family === world.id);
    lines.push(`### ${world.name}（${items.length} 个）`, '');
    lines.push('| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |');
    lines.push('|---|---|---|---|---|');
    for (const s of items) {
      const posterRel = `samples/${s.poster}`;
      const hasPoster = fs.existsSync(path.join(REPO_ROOT, posterRel));
      const previewCell = hasPoster ? `<img src="${posterRel}" width="260" alt="${s.name} 预览">` : '待生成';
      const sourceLink = `[index.ts](${s.engineDir}/index.ts)`;
      lines.push(`| ${previewCell} | **${s.name}** | ${s.summary} | \`${s.id}\` | ${sourceLink} |`);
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
  const {styles, worlds} = catalog;
  const manifest = {
    version: catalog.version,
    count: styles.length,
    worlds,
    styles: styles.map((s) => ({
      id: s.id,
      name: s.name,
      family: s.family,
      aliases: s.aliases,
      requires3D: Boolean(s.requires3D),
      supportsBlender: Boolean(s.supportsBlender),
      summary: s.summary,
      engineDir: s.engineDir,
      poster: s.poster,
      posterExists: fs.existsSync(path.join(REPO_ROOT, 'samples', s.poster)),
      implemented: Boolean(s.implemented),
    })),
  };

  const readmePath = path.join(REPO_ROOT, 'README.md');
  const next = replaceCatalogSection(fs.readFileSync(readmePath, 'utf8'), buildReadmeSection(catalog));
  const samplesDir = path.join(REPO_ROOT, 'samples');
  fs.mkdirSync(path.join(samplesDir, 'posters'), {recursive: true});
  fs.writeFileSync(path.join(samplesDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  const worldNames = new Map(worlds.map(({id, name}) => [id, name]));
  const cards = manifest.styles.map((s) => {
    const media = s.posterExists
      ? `<img src="./${escapeHtml(s.poster)}" alt="${escapeHtml(s.name)} 示范片海报" loading="lazy" />`
      : '<div class="missing">暂无海报</div>';
    const badges = [worldNames.get(s.family), s.requires3D && '3D', s.supportsBlender && 'Blender 底片']
      .filter(Boolean).map((label) => `<span class="badge">${escapeHtml(label)}</span>`).join('');
    return `    <article class="card" data-world="${escapeHtml(s.family)}">
      ${media}
      <div class="head"><h2>${escapeHtml(s.name)}</h2> <code>${escapeHtml(s.id)}</code></div>
      <div class="badges">${badges}</div>
      <p>${escapeHtml(s.summary)}</p>
      <p class="aliases">别名 ${s.aliases.map(escapeHtml).join('、')}</p>
      <a href="../${escapeHtml(s.engineDir)}/index.ts">引擎源码</a>
    </article>`;
  }).join('\n');

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>anything2video v${catalog.version} · 风格展廊</title>
  <style>
${galleryCss}
    .studio { padding: 14px 16px; background: #142923; border: 1px solid #305747; border-radius: 10px; line-height: 1.6; }
    .studio code { display: block; overflow-wrap: anywhere; }
    img { width: 100%; border-radius: 8px; display: block; aspect-ratio: 16/9; object-fit: cover; background: #000; }
    .missing { aspect-ratio: 16/9; display: flex; align-items: center; justify-content: center; background: #1e2536; color: #a9b4c8; }
    .card p { margin: 8px 0; font-size: 13px; color: #cbd5e1; line-height: 1.5; }
    .card .aliases { color: #a9b4c8; }
  </style>
</head>
<body>
  <h1>anything2video v${catalog.version} · 风格展廊</h1>
  <p class="sub">${worlds.length} 个视觉世界 · ${styles.length} 种风格</p>
  <aside class="studio">
    <strong>零密钥 Remotion Studio 试看</strong>。安装模板依赖后，在仓库根目录运行以下命令，即可播放全部 ${styles.length} 部自带音频的示范片。
    <code>npm --prefix template run studio</code>
  </aside>
  ${worldFilter(worlds)}
  <main class="grid">
${cards}
  </main>
  <p id="empty" role="status"${cards ? ' hidden' : ''}>这个视觉世界暂无示范片。</p>
  ${filterScript}
</body>
</html>
`;
  fs.writeFileSync(path.join(samplesDir, 'index.html'), html);
  fs.writeFileSync(readmePath, next);
}
