import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {REPO_ROOT, STYLES, VALID_STYLE_IDS, loadCatalog, resolveStyleId} from '../scripts/lib/catalog.mjs';
import {loadTemplate} from './fixtures/load-template.mjs';

test('catalog v9 registers 26 styles across eight worlds and each has complete assets', () => {
  const catalog = loadCatalog();
  const expected = {
    handcraft: ['chalkboard', 'paper-collage', 'popup-book'],
    eastern: ['guofeng', 'shadow-puppet', 'mineral-scroll'],
    'toon-game': ['jojo', 'pixel-rpg', 'cel-cartoon'],
    'typo-retro': ['kinetic-type', 'sketch-plotter'],
    'engineering-3d': ['anatomy', 'math-field', 'diorama'],
    'real-cinema': ['glass-product', 'noir-cinema', 'prism-sizzle', 'studio-host'],
    'history-geo': ['war-chronicle', 'archival-parallax', 'epoch-gallery'],
    'story-drama': ['silhouette-cinema', 'sci-fi-chronicle', 'storybook-life', 'particle-echo', 'epic-donghua'],
  };
  assert.equal(catalog.version, 9);
  assert.equal(STYLES.length, 26);
  assert.deepEqual(catalog.worlds.map(({id}) => id), Object.keys(expected));
  assert.deepEqual([...VALID_STYLE_IDS], Object.values(expected).flat());
  for (const [world, ids] of Object.entries(expected)) {
    assert.deepEqual(STYLES.filter(({family}) => family === world).map(({id}) => id), ids);
  }

  for (const s of catalog.styles) {
    assert.equal(s.implemented, true, s.id);
    const engineDir = path.join(REPO_ROOT, s.engineDir);
    const demoDir = path.join(REPO_ROOT, s.demoDir);

    assert.ok(fs.existsSync(path.join(engineDir, 'index.ts')), `Missing engine index.ts for ${s.id}`);
    assert.ok(fs.existsSync(path.join(demoDir, 'Film.tsx')), `Missing demo Film.tsx for ${s.id}`);
    assert.ok(fs.existsSync(path.join(demoDir, 'entry.tsx')), `Missing demo entry.tsx for ${s.id}`);
    if (s.styleDoc !== undefined) {
      const styleMd = path.join(REPO_ROOT, s.styleDoc);
      assert.ok(fs.existsSync(styleMd) && fs.statSync(styleMd).size > 0, `Missing or empty STYLE.md for ${s.id}`);
    }
    if (s.demoDoc !== undefined) {
      const demoMd = path.join(REPO_ROOT, s.demoDoc);
      assert.ok(fs.existsSync(demoMd) && fs.statSync(demoMd).size > 0, `Missing or empty DEMO.md for ${s.id}`);
    }

    if (s.id === 'studio-host') {
      assert.equal(s.poster, 'posters/studio-host.svg');
      const diagram = fs.readFileSync(path.join(REPO_ROOT, 'samples', s.poster), 'utf8');
      assert.match(diagram, /viewBox="0 0 960 540"/);
      assert.doesNotMatch(diagram, /<(?:script|image|foreignObject)\b|(?:href|onload)=|data:/i);
      for (const file of ['script.json', 'timeline.json']) {
        assert.ok(fs.statSync(path.join(demoDir, file)).size > 0, file);
      }
    } else {
      assert.equal(s.poster, `posters/${s.id}.jpg`);
      for (const asset of [`samples/${s.poster}`, `template/public/demo-audio/${s.id}.mp3`]) {
        assert.ok(fs.statSync(path.join(REPO_ROOT, asset)).size > 0, asset);
      }
    }
  }
  const {VALID_STYLE_IDS: TS_STYLE_IDS} = loadTemplate('core/styleIds.ts');
  assert.deepEqual([...TS_STYLE_IDS].sort(), [...VALID_STYLE_IDS].sort());
});

test('legacy and merged aliases resolve to canonical IDs with retired assets removed', () => {
  for (const [old, canonical] of Object.entries({
    print: 'paper-collage', 'woodcut-print': 'paper-collage',
    'archive-dossier': 'archival-parallax', 'retro-crt': 'glass-product',
    flat: 'cel-cartoon', sketch: 'sketch-plotter', 'dark-tech': 'math-field',
  })) {
    assert.equal(VALID_STYLE_IDS.has(old), false, old);
    assert.equal(resolveStyleId(old), canonical);
    for (const retired of [`styles/${old}`, `template/src/styles/${old}`, `template/src/demos/${old}`,
      `samples/posters/${old}.jpg`, `template/public/demo-audio/${old}.mp3`]) {
      assert.equal(fs.existsSync(path.join(REPO_ROOT, retired)), false, retired);
    }
  }
  assert.equal(VALID_STYLE_IDS.has('sand'), false);
  for (const retired of ['styles/sand', 'template/src/styles/sand', 'template/src/demos/sand',
    'samples/posters/sand.jpg', 'template/public/demo-audio/sand.mp3']) {
    assert.equal(fs.existsSync(path.join(REPO_ROOT, retired)), false, retired);
  }
  assert.throws(() => resolveStyleId('sand'), /下架/);
  assert.throws(() => resolveStyleId('沙画'), /下架/);
});

test('regenerating the catalog reproduces the published README and gallery', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-docs-catalog-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  for (const input of ['scripts/lib/catalog.mjs', 'scripts/lib/files.mjs', 'scripts/lib/gallery-html.mjs', 'styles/catalog.json', 'README.md', 'samples/posters']) {
    const target = path.join(dir, input);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.cpSync(path.join(REPO_ROOT, input), target, {recursive: true});
  }
  const {generateDocsAndSamples} = await import(pathToFileURL(path.join(dir, 'scripts/lib/catalog.mjs')).href);
  generateDocsAndSamples();
  for (const file of ['README.md', 'samples/manifest.json', 'samples/index.html']) {
    assert.equal(fs.readFileSync(path.join(dir, file), 'utf8'), fs.readFileSync(path.join(REPO_ROOT, file), 'utf8'), file);
  }
});

test('no deleted Phase 2 or legacy reskinning symbols remain in repository files', () => {
  const legacyPattern = [
    'template/src/layouts|template/src/themes|SceneView|A2V_LLM_KEY|callLlm|validate\\.mjs|batch\\.mjs|make\\.mjs|clay-town|isometric-city|isometric-anatomy|amphora|tomb-wall|cave-wall|gold-leaf|gold-robe|lily-pond|swirl-oil|scream-warp|soft-clock|rubberhose|hanazi-916|porcelain-reveal|choice-quest|card-conflict|transit-story|lighttable|wx-night-drive|wx-hotel-night|wx-cos-walk|wx-meme-clip',
    // The atlas demo also uses engraving as a local variable. Match style IDs and paths.
    '[/\'"`]engraving\\b|\\bengraving/',
  ].join('|');
  let hit;
  try {
    hit = execFileSync(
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
  } catch (err) {
    assert.equal(err.status, 1, `Unexpected rg error (${err.status}): ${err.stderr || err.message}`);
    return;
  }
  assert.equal(hit, '', `Found legacy residue:\n${hit}`);
});
