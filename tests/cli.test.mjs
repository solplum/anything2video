import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {REPO_ROOT, resolveStyleId, topicSlug} from '../scripts/lib/catalog.mjs';
import {parseInitArgs, preflightMusicArg, runInit} from '../scripts/lib/init.mjs';
import {scanSourceHygiene} from '../scripts/lib/remotion-host.mjs';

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

test('resolveStyleId maps all 10 style names cleanly and rejects removed styles', () => {
  assert.equal(resolveStyleId('板书讲解'), 'chalkboard');
  assert.equal(resolveStyleId('大字排版'), 'kinetic-type');
  assert.equal(resolveStyleId('沙画'), 'sand');
  assert.equal(resolveStyleId('水墨'), 'guofeng');
  assert.equal(resolveStyleId('线稿图解'), 'sketch');
  assert.equal(resolveStyleId('暗色科技'), 'dark-tech');
  assert.equal(resolveStyleId('扁平图形'), 'flat');
  assert.equal(resolveStyleId('复古电子'), 'retro-crt');
  assert.equal(resolveStyleId('纸艺拼贴'), 'paper-collage');
  assert.equal(resolveStyleId('印刷质感'), 'print');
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
  } finally {
    fs.rmSync(tmpOut, {recursive: true, force: true});
    fs.rmSync(filmDir, {recursive: true, force: true});
  }
});
