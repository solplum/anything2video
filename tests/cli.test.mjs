import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {REPO_ROOT, resolveStyleId, topicSlug, replaceCatalogSection, resolveFilmContext} from '../scripts/lib/catalog.mjs';
import {parseInitArgs, preflightMusicArg, runInit} from '../scripts/lib/init.mjs';
import {scanSourceHygiene, resolveFilmInputs} from '../scripts/lib/remotion-host.mjs';
import {spawnSync} from 'node:child_process';
import {copyDirRecursive} from '../scripts/lib/files.mjs';
import {spawnCommand} from '../scripts/lib/ffmpeg.mjs';
import {runStills} from '../scripts/lib/stills.mjs';

test('parseInitArgs resolves Chinese aliases and defaults music=auto', () => {
  const parsed = parseInitArgs(['--topic', '为什么天空是蓝色的', '--style', '粉笔黑板']);
  assert.equal(parsed.topic, '为什么天空是蓝色的');
  assert.equal(parsed.style, 'chalkboard');
  assert.equal(parsed.music, 'auto');
  assert.equal(parsed.slug, topicSlug('为什么天空是蓝色的'));
});

test('parseInitArgs fails fast on missing topic, unknown style, or unknown flags', () => {
  assert.throws(() => parseInitArgs(['--style', 'chalkboard']), /--topic is required/);
  assert.throws(() => parseInitArgs(['--topic', 'x', '--style', 'bogus']), /Unknown style/);
  assert.throws(() => parseInitArgs(['--topic', 'x', '--style', 'chalkboard', '--bogus', '1']), /Unknown flag/);
  assert.throws(() => preflightMusicArg('/non/existent/bgm.mp3'), /Music file not found/);
});

test('resolveStyleId maps all 26 canonical IDs, names, merged aliases and rejects retired sand', () => {
  const names = {
    chalkboard: '板书讲解', 'paper-collage': '纸艺拼贴', 'popup-book': '手工立体书',
    guofeng: '水墨', 'shadow-puppet': '皮影戏', 'mineral-scroll': '青绿重彩绘卷',
    jojo: '硬派漫画', 'pixel-rpg': '像素风', 'cel-cartoon': '扁平图形',
    'kinetic-type': '大字排版', 'sketch-plotter': '线稿图解',
    anatomy: '精密结构拆解', 'math-field': '暗色科技', diorama: '微缩沙盘',
    'glass-product': '产品实演', 'noir-cinema': '黑白电影', 'prism-sizzle': '棱镜展映', 'studio-host': '演播室数字人',
    'war-chronicle': '史图兵推', 'archival-parallax': '史画视差', 'epoch-gallery': '策展展廊',
    'silhouette-cinema': '光影剪影剧场', 'sci-fi-chronicle': '星海文明推演', 'storybook-life': '现实绘本故事',
    'particle-echo': '粒子显影', 'epic-donghua': '国漫史诗',
  };
  for (const [id, name] of Object.entries(names)) {
    assert.equal(resolveStyleId(id), id);
    assert.equal(resolveStyleId(name), id);
  }
  for (const [alias, id] of Object.entries({
    print: 'paper-collage', 'woodcut-print': 'paper-collage', '印刷质感': 'paper-collage',
    'archive-dossier': 'archival-parallax', '卷宗': 'archival-parallax',
    'retro-crt': 'glass-product', '复古电子': 'glass-product',
    '回声显影': 'particle-echo', 'particle echo': 'particle-echo',
    flat: 'cel-cartoon', sketch: 'sketch-plotter', 'dark-tech': 'math-field',
    '国漫燃剪': 'epic-donghua', '国漫人物PV': 'epic-donghua', '东方史诗': 'epic-donghua', '燃系国漫': 'epic-donghua',
    '青绿重彩': 'mineral-scroll', '矿彩绘卷': 'mineral-scroll', '动势绘卷': 'mineral-scroll',
  })) {
    assert.equal(resolveStyleId(alias), id);
    assert.equal(parseInitArgs(['--topic', 'Alias test', '--style', alias]).style, id);
  }
  assert.throws(() => resolveStyleId('sand'), /下架/);
  assert.throws(() => resolveStyleId('沙画'), /下架/);
  assert.throws(() => resolveStyleId('nonexistent-legacy-style'), /Unknown style/);
});

test('init scaffolds Film.tsx with A2V_SCAFFOLD_UNAUTHORED which scanSourceHygiene rejects', () => {
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-init-test-'));
  const slug = `unit-test-${Date.now()}`;
  const filmDir = path.join(REPO_ROOT, 'template/src/films', `${slug}__chalkboard`);
  try {
    const res = runInit(['--topic', '测试主题', '--style', 'chalkboard', '--slug', slug, '--out', tmpOut]);
    assert.ok(fs.existsSync(res.filmJsonPath));
    const issues = scanSourceHygiene(filmDir);
    assert.ok(issues.some((m) => m.includes('A2V_SCAFFOLD_UNAUTHORED')));

    const aliasOut = spawnSync(process.execPath, [
      'scripts/a2v.mjs', 'init', '--topic', '别名测试', '--style', 'woodcut-print', '--slug', slug + '-alias', '--out', tmpOut + '-alias',
    ], {cwd: REPO_ROOT, encoding: 'utf8'});
    assert.equal(aliasOut.status, 0, aliasOut.stderr);
    assert.match(aliasOut.stdout, /\[init\] style alias "woodcut-print" → paper-collage \(merged in v9\)/);
  } finally {
    fs.rmSync(tmpOut, {recursive: true, force: true});
    fs.rmSync(tmpOut + '-alias', {recursive: true, force: true});
    fs.rmSync(filmDir, {recursive: true, force: true});
    fs.rmSync(path.join(REPO_ROOT, 'template/src/films', `${slug}-alias__paper-collage`), {recursive: true, force: true});
  }
});

test('components, resolved film roots and entries are checked before copying', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'contain-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  for (const value of ['a/b', 'a\\b', '.', '..', 'a..b', '', ' ']) {
    assert.throws(() => parseInitArgs(['--topic', 'x', '--style', 'cel-cartoon', '--slug', value]), /slug/);
    await assert.rejects(runStills(['--prefix', value]), /prefix/);
  }
  const film = {
    style: 'cel-cartoon',
    slug: 'safe',
    filmDir: 'template/src/demos/cel-cartoon',
    entryFile: 'template/src/demos/guofeng/entry.tsx',
  };
  assert.throws(() => resolveFilmInputs(film, tmp), /Entry outside/);
  assert.throws(() => resolveFilmInputs({...film, filmDir: 'template/src/demos/guofeng'}, tmp), /authorized root/);
  fs.writeFileSync(path.join(tmp, 'film.json'), JSON.stringify({...film, style: 'unknown'}));
  assert.throws(() => resolveFilmContext(tmp), /Unknown style/);

  const src = path.join(tmp, 'src'),
    dst = path.join(tmp, 'dst');
  for (const d of [src, dst]) {
    fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, 'keep'), d);
  }
  for (const [a, b] of [
    [src, src],
    [src, path.join(src, 'sub')],
    [src, tmp],
  ])
    assert.throws(() => copyDirRecursive(a, b), /Overlapping/);
  const films = path.join(REPO_ROOT, 'template/src/films');
  const testFilm = fs.mkdtempSync(path.join(films, 'test-entry-'));
  t.after(() => fs.rmSync(testFilm, {recursive: true, force: true}));
  fs.symlinkSync(path.join(dst, 'keep'), path.join(testFilm, 'entry.tsx'));
  assert.throws(
    () => resolveFilmInputs({...film, filmDir: testFilm, entryFile: path.join(testFilm, 'entry.tsx')}, tmp),
    /Symlink/
  );
  fs.symlinkSync(dst, path.join(src, 'link'));
  assert.throws(() => copyDirRecursive(src, dst), /Symlink/);
  assert.throws(
    () =>
      runInit(['--topic', 'x', '--style', 'cel-cartoon', '--slug', 'contain-test', '--out', path.join(src, 'link', 'new')]),
    /Symlink/
  );
  for (const d of [src, dst]) assert.equal(fs.readFileSync(path.join(d, 'keep'), 'utf8'), d);
});

test('CLI dispatch and catalog markers reject ambiguous input', () => {
  for (const args of [['toString'], ['constructor'], ['doctor', 'x'], ['index', '--wrong'], ['catalog', '--wrong']]) {
    const r = spawnSync(process.execPath, ['scripts/a2v.mjs', ...args]);
    assert.equal(r.status, 1);
    assert.match(String(r.stderr), /Unknown command|Unexpected argument/);
  }
  const a = '<!-- style-catalog:start -->',
    b = '<!-- style-catalog:end -->';
  for (const cur of [a, b, b + a, a + b + a + b]) assert.throws(() => replaceCatalogSection(cur, 'x'), /markers/);
  assert.equal(replaceCatalogSection('head' + a + 'old' + b + 'tail', '$&$1'), 'head$&$1tail');
});

test('a2v.mjs runs main when invoked through a symlink or Windows junction', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-link-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const link = path.join(tmp, 'anything2video');
  fs.symlinkSync(REPO_ROOT, link, process.platform === 'win32' ? 'junction' : 'dir');
  const r = spawnSync(process.execPath, [path.join(link, 'scripts/a2v.mjs'), '--help'], {encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Usage: node scripts\/a2v\.mjs/);
});

test('spawnCommand executes shims in spaced directories with spaced arguments', (t) => {
  if (process.platform !== 'win32') return;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v cmd dir '));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const helper = path.join(dir, 'echo-args.cjs');
  fs.writeFileSync(helper, 'console.log(JSON.stringify(process.argv.slice(2)));\n');
  const shim = path.join(dir, 'fakebin.cmd');
  fs.writeFileSync(shim, `@echo off\r\n"${process.execPath}" "${helper}" %*\r\n`);
  const pathKey = Object.keys(process.env).find((k) => k.toLowerCase() === 'path') || 'PATH';
  const env = {...process.env, [pathKey]: `${dir}${path.delimiter}${process.env[pathKey] || ''}`};
  for (const target of ['fakebin', shim]) {
    const res = spawnCommand(target, ['--version', 'hello world'], {env, encoding: 'utf8'});
    assert.equal(res.status, 0, res.stderr);
    assert.deepEqual(JSON.parse(res.stdout.trim()), ['--version', 'hello world']);
  }
});
