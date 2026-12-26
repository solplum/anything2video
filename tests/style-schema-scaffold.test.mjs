import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {REPO_ROOT, STYLES, TEMPLATE_DIR, loadCatalog} from '../scripts/lib/catalog.mjs';
import {checkReadability, validateEvents} from '../scripts/lib/check.mjs';
import {normalizeStyleContract, resolveFilmContract} from '../scripts/lib/contract.mjs';
import {runInit} from '../scripts/lib/init.mjs';
import {lintRepo} from '../scripts/lib/lint.mjs';
import {loadTemplateModule, scanSourceHygiene, withLocalHanziFetch} from '../scripts/lib/remotion-host.mjs';
import {buildAllStyleSchemas, buildStyleFilmSource, buildStyleSchema} from '../scripts/lib/style-schema.mjs';
import {templateRequire} from './fixtures/load-template.mjs';

test('styles/catalog.json contains zero dangling styleDoc or demoDoc references and lintRepo passes', () => {
  const catalog = loadCatalog();
  let styleDocCount = 0;
  for (const s of catalog.styles) {
    if (s.styleDoc !== undefined) {
      styleDocCount++;
      assert.ok(fs.existsSync(path.join(REPO_ROOT, s.styleDoc)), `Dangling styleDoc on ${s.id}: ${s.styleDoc}`);
    }
    if (s.demoDoc !== undefined) {
      assert.ok(fs.existsSync(path.join(REPO_ROOT, s.demoDoc)), `Dangling demoDoc on ${s.id}: ${s.demoDoc}`);
    }
  }
  assert.equal(styleDocCount, 3);
  const res = lintRepo();
  assert.equal(res.passed, true, res.violations.join('\n'));
});

test('a2v schema style <id> CLI resolves canonical IDs and aliases cleanly and rejects invalid usage', () => {
  const ok = spawnSync(process.execPath, ['scripts/a2v.mjs', 'schema', 'style', 'chalkboard'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(ok.stderr, '');
  const card = JSON.parse(ok.stdout);
  assert.equal(card.id, 'chalkboard');
  assert.deepEqual(card.safeBottom, {'16:9': 910, '9:16': 1600});
  assert.equal(card.primaryStage, 'ChalkboardStage');
  assert.equal(card.primarySubtitles, 'ChalkSubtitles');
  assert.equal(typeof card.palettes.CHALK_COLORS?.white, 'string');
  assert.ok(card.components.some((c) => c.name === 'ChalkboardStage' && c.requiredProps.includes('cam')));
  assert.ok(card.topFoleyEvents.some((e) => e.type === 'chalk_stroke'));

  const aliasCard = buildStyleSchema('版画');
  assert.equal(aliasCard.id, 'paper-collage');

  const fullBleedCard = buildStyleSchema('prism-sizzle');
  assert.deepEqual(fullBleedCard.safeBottom, {'16:9': 1080, '9:16': 1920});

  for (const badArgs of [
    ['schema', 'style'],
    ['schema', 'style', '--help'],
    ['schema', 'style', 'chalkboard', 'extra'],
    ['schema', 'style', 'sand'],
    ['schema', 'style', 'nonexistent-style'],
  ]) {
    const r = spawnSync(process.execPath, ['scripts/a2v.mjs', ...badArgs], {cwd: REPO_ROOT, encoding: 'utf8'});
    assert.equal(r.status, 1);
  }
});

test('all 25 style schema minimalExamples and all 25 a2v init scaffolds typecheck via tsc and resolve valid manifests', async (t) => {
  const cards = buildAllStyleSchemas();
  assert.equal(cards.length, 25);
  const {VALID_FOLEY_TYPE_SET} = loadTemplateModule('core/foleyTypes.ts');

  const srcRoot = path.join(TEMPLATE_DIR, 'src');
  const workDir = fs.mkdtempSync(path.join(srcRoot, '.style-cards-test-'));
  const tmpRuns = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-p1-init-'));
  t.after(() => {
    fs.rmSync(workDir, {recursive: true, force: true});
    fs.rmSync(tmpRuns, {recursive: true, force: true});
  });

  const exampleEntries = [];
  for (const [idx, card] of cards.entries()) {
    assert.equal(card.id, STYLES[idx].id);
    assert.ok(card.components.length > 0, `${card.id} should export components`);
    assert.ok(Object.keys(card.palettes).length > 0, `${card.id} should extract palette constants`);
    for (const [palName, palVal] of Object.entries(card.palettes)) {
      assert.equal(typeof palVal, 'object', `${card.id} palette ${palName} should be a structured object`);
      assert.equal(Array.isArray(palVal), false, `${card.id} palette ${palName} should not be an array`);
    }
    assert.ok(card.topFoleyEvents.length > 0, `${card.id} should report topFoleyEvents`);
    for (const ev of card.topFoleyEvents) {
      assert.ok(VALID_FOLEY_TYPE_SET.has(ev.type), `${card.id} topFoleyEvent ${ev.type} not in VALID_FOLEY_TYPES`);
    }

    const exDir = path.join(workDir, `ex-${card.id}`);
    fs.mkdirSync(exDir, {recursive: true});
    const exFile = path.join(exDir, 'Film.tsx');
    fs.writeFileSync(exFile, card.minimalExample);
    assert.deepEqual(scanSourceHygiene(exDir), [], `Hygiene violation in ${card.id} minimalExample`);
    exampleEntries.push({card, exFile});

    const slug = `p1-scaf-${card.id}-${Date.now()}`;
    const aspect = idx % 2 === 0 ? '16:9' : '9:16';
    const initRes = runInit([
      '--topic',
      `${card.name}脚手架校验`,
      '--style',
      card.id,
      '--slug',
      slug,
      '--aspect',
      aspect,
      '--out',
      path.join(tmpRuns, card.id),
    ]);
    const scafSrc = fs.readFileSync(path.join(initRes.filmDir, 'Film.tsx'), 'utf8');
    const hygiene = scanSourceHygiene(initRes.filmDir);
    fs.rmSync(initRes.filmDir, {recursive: true, force: true});
    assert.match(scafSrc, /export const A2V_SCAFFOLD_UNAUTHORED = true;/);
    assert.match(scafSrc, new RegExp(`from '\\.\\./\\.\\./styles/${card.id}'`));
    assert.match(scafSrc, new RegExp(`\\b${card.primaryStage}\\b`));
    assert.match(scafSrc, /\bconst SHOTS:\s*readonly ShotSpec\[\]/);
    assert.match(scafSrc, /manifest\.shotStarts\(/);
    if (aspect === '9:16') assert.match(scafSrc, /defaultAspect: '9:16'/);
    assert.deepEqual(hygiene, ['Film.tsx: contains forbidden A2V_SCAFFOLD_UNAUTHORED']);

    const scafCopyDir = path.join(workDir, `init-${card.id}`);
    fs.mkdirSync(scafCopyDir, {recursive: true});
    fs.writeFileSync(path.join(scafCopyDir, 'Film.tsx'), scafSrc);
  }

  let comboIdx = 0;
  for (const s of loadCatalog().styles) {
    const c = normalizeStyleContract(s);
    for (const subtitleMode of c.supportedSubtitleModes) {
      for (const narrationMode of c.supportedNarrationModes) {
        const tts = narrationMode === 'spoken' ? 'auto' : 'none';
        const resolved = resolveFilmContract(s, {subtitleMode, narrationMode, tts});
        const comboDir = path.join(workDir, `combo-${comboIdx++}`);
        fs.mkdirSync(comboDir, {recursive: true});
        fs.writeFileSync(
          path.join(comboDir, 'Film.tsx'),
          buildStyleFilmSource({
            style: s.id,
            slug: `combo-${s.id}-${comboIdx}`,
            topic: '全契约组合编译校验',
            aspect: comboIdx % 2 === 0 ? '16:9' : '9:16',
            contract: resolved.contract,
            scaffoldUnauthored: true,
          })
        );
      }
    }
  }

  const tsconfigPath = path.join(workDir, 'tsconfig.json');
  fs.writeFileSync(
    tsconfigPath,
    JSON.stringify({
      extends: path.join(TEMPLATE_DIR, 'tsconfig.json'),
      include: ['*/*.tsx'],
    })
  );
  execFileSync(process.execPath, [templateRequire.resolve('typescript/bin/tsc'), '--noEmit', '-p', tsconfigPath], {
    cwd: REPO_ROOT,
    stdio: 'pipe',
  });

  await withLocalHanziFetch(async () => {
    for (const {card, exFile} of exampleEntries) {
      const mod = loadTemplateModule(path.relative(srcRoot, exFile));
      const resolved = await mod.resolveProps();
      const {manifest, timeline} = resolved;
      assert.deepEqual(manifest.shotStarts, [1, 61, 121], `${card.id} minimalExample shotStarts`);
      assert.ok(manifest.events.length >= 3, `${card.id} minimalExample events`);
      validateEvents(manifest.events, timeline.totalFrames);
      const readRes = checkReadability(manifest.texts, manifest.fps, timeline.totalFrames, '16:9', {
        subtitleMode: card.contract.subtitleMode,
        narrationMode: card.contract.narrationMode,
      });
      assert.equal(readRes.passed, true, `${card.id} readability failed: ${readRes.violations.join('; ')}`);
    }
  });
});
