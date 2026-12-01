import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, STYLES, VALID_STYLE_IDS, loadCatalog} from '../scripts/lib/catalog.mjs';

test('catalog registers exact 10 styles and all implemented styles have complete assets', () => {
  const catalog = loadCatalog();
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

  for (const s of catalog.styles) {
    if (!s.implemented) continue;
    const styleMd = path.join(REPO_ROOT, s.styleDoc);
    const demoMd = path.join(REPO_ROOT, s.demoDoc);
    const engineDir = path.join(REPO_ROOT, s.engineDir);
    const demoDir = path.join(REPO_ROOT, s.demoDir);

    assert.ok(fs.existsSync(styleMd), `Missing STYLE.md for ${s.id}`);
    const bytes = fs.statSync(styleMd).size;
    assert.ok(bytes >= 6000 && bytes <= 11500, `${s.id} STYLE.md size ${bytes}B out of 6-11KB range`);

    const mdText = fs.readFileSync(styleMd, 'utf8');
    for (let sec = 1; sec <= 11; sec++) {
      assert.ok(new RegExp(`^## ${sec}\\.`, 'm').test(mdText), `${s.id} STYLE.md missing section ## ${sec}.`);
    }

    assert.ok(fs.existsSync(demoMd), `Missing DEMO.md for ${s.id}`);
    assert.ok(fs.existsSync(path.join(engineDir, 'index.ts')), `Missing engine index.ts for ${s.id}`);
    assert.ok(fs.existsSync(path.join(demoDir, 'Film.tsx')), `Missing demo Film.tsx for ${s.id}`);
    assert.ok(fs.existsSync(path.join(demoDir, 'entry.tsx')), `Missing demo entry.tsx for ${s.id}`);
  }
});

test('no deleted Phase 2 or legacy reskinning symbols remain in repository files', () => {
  const legacyPattern =
    '(template/src/layouts|template/src/themes|SceneView|A2V_LLM_KEY|callLlm|validate\\.mjs|batch\\.mjs|make\\.mjs|clay-town|isometric-city|isometric-anatomy|amphora|tomb-wall|cave-wall|gold-leaf|gold-robe|lily-pond|swirl-oil|scream-warp|soft-clock|rubberhose|hanazi-916|porcelain-reveal|choice-quest|card-conflict|transit-story|lighttable|engraving|wx-night-drive|wx-hotel-night|wx-cos-walk|wx-meme-clip)';
  try {
    const hit = execFileSync(
      'rg',
      [
        '-n',
        '--glob',
        '!.git',
        '--glob',
        '!.audit',
        '--glob',
        '!runs',
        '--glob',
        '!template/node_modules',
        '--glob',
        '!template/.venv',
        '--glob',
        '!tests/catalog.test.mjs',
        '--glob',
        '!SKILL.md',
        '--glob',
        '!TECHNIQUE.md',
        legacyPattern,
        REPO_ROOT,
      ],
      {encoding: 'utf8'}
    ).trim();
    assert.equal(hit, '', `Found legacy residue:\n${hit}`);
  } catch (err) {
    assert.equal(err.status, 1, `Unexpected rg error (${err.status}): ${err.stderr || err.message}`);
  }
});
