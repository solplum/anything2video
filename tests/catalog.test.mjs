import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {REPO_ROOT, STYLES, VALID_STYLE_IDS, resolveStyleId} from '../scripts/style-catalog.mjs';

test('catalog registers exact 10 styles matching themes/index.ts, README, and manifest', () => {
  assert.equal(STYLES.length, 10);
  const expectedIds = [
    'chalkboard',
    'sand',
    'guofeng',
    'sketch',
    'dark-tech',
    'flat',
    'retro-crt',
    'paper-collage',
    'kinetic-type',
    'print',
  ];
  assert.deepEqual([...VALID_STYLE_IDS], expectedIds);

  const themesIndex = fs.readFileSync(path.join(REPO_ROOT, 'template/src/themes/index.ts'), 'utf8');
  for (const id of expectedIds) {
    assert.ok(themesIndex.includes(id), `Missing ${id} in template/src/themes/index.ts`);
  }

  const manifest = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'samples/manifest.json'), 'utf8'));
  assert.equal(manifest.count, 10);
  assert.deepEqual(
    manifest.styles.map((s) => s.id),
    expectedIds
  );

  const readme = fs.readFileSync(path.join(REPO_ROOT, 'README.md'), 'utf8');
  for (const s of STYLES) {
    assert.ok(readme.includes(s.id), `README missing ${s.id}`);
    assert.ok(readme.includes(s.name), `README missing ${s.name}`);
  }
});

test('resolveStyleId maps Chinese names and aliases cleanly and rejects unknown styles', () => {
  assert.equal(resolveStyleId('板书讲解'), 'chalkboard');
  assert.equal(resolveStyleId('沙画'), 'sand');
  assert.equal(resolveStyleId('水墨'), 'guofeng');
  assert.equal(resolveStyleId('线稿图解'), 'sketch');
  assert.equal(resolveStyleId('暗色科技'), 'dark-tech');
  assert.equal(resolveStyleId('扁平图形'), 'flat');
  assert.equal(resolveStyleId('复古电子'), 'retro-crt');
  assert.equal(resolveStyleId('纸艺拼贴'), 'paper-collage');
  assert.equal(resolveStyleId('大字排版'), 'kinetic-type');
  assert.equal(resolveStyleId('印刷质感'), 'print');
  assert.throws(() => resolveStyleId('clay-town'), /Unknown style/);
  assert.throws(() => resolveStyleId('手绘卡通'), /Unknown style/);
});

test('no deleted legacy style or workflow references remain in repository files', () => {
  const legacyPattern =
    '(clay-town|isometric-city|isometric-anatomy|amphora|tomb-wall|cave-wall|gold-leaf|gold-robe|lily-pond|swirl-oil|scream-warp|soft-clock|rubberhose|hanazi-916|porcelain-reveal|choice-quest|card-conflict|transit-story|lighttable|engraving|three\\.js|wx-night-drive|wx-hotel-night|wx-cos-walk|wx-meme-clip|jury-review|voice-bakeoff|bgm-bakeoff)';
  try {
    const hit = execFileSync(
      'rg',
      ['-n', '-i', '--glob', '!.git', '--glob', '!.audit', '--glob', '!runs', '--glob', '!template/node_modules', '--glob', '!template/.venv', '--glob', '!tests/catalog.test.mjs', legacyPattern, REPO_ROOT],
      {encoding: 'utf8'}
    ).trim();
    assert.equal(hit, '');
  } catch (err) {
    assert.equal(err.status, 1, `Unexpected rg error (${err.status}): ${err.stderr || err.message}`);
  }
});
