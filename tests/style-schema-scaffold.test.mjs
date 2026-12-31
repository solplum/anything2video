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
  assert.equal(styleDocCount, 4);
  const res = lintRepo();
  assert.equal(res.passed, true, res.violations.join('\n'));
});

test('a2v schema style <id> CLI resolves canonical IDs and aliases cleanly and rejects invalid usage', async () => {
  const ok = spawnSync(process.execPath, ['scripts/a2v.mjs', 'schema', 'style', 'chalkboard'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(ok.stderr, '');
  const card = JSON.parse(ok.stdout);
  assert.equal(card.id, 'chalkboard');
  assert.deepEqual(card.safeBottom, {'16:9': 910});
  assert.equal(card.primaryStage, 'ChalkboardStage');
  assert.equal(card.primarySubtitles, 'ChalkSubtitles');
  assert.equal(typeof card.palettes.CHALK_COLORS?.white, 'string');
  assert.ok(card.components.some((c) => c.name === 'ChalkboardStage' && c.requiredProps.includes('cam')));
  assert.ok(card.topFoleyEvents.some((e) => e.type === 'chalk_stroke'));

  const aliasCard = buildStyleSchema('版画');
  assert.equal(aliasCard.id, 'paper-collage');

  const fullBleedCard = buildStyleSchema('prism-sizzle');
  assert.deepEqual(fullBleedCard.safeBottom, {'16:9': 1080});
  assert.equal(fullBleedCard.types.PrismPolarity, '"obsidian" | "chalk" | "lime" | "titanium"');
  assert.match(fullBleedCard.types.MatchCutBeat, /polarity:\s*PrismPolarity/);

  assert.match(
    card.helpers.find((h) => h.name === 'emitChalkLineEvents')?.signature ?? '',
    /startFrame:\s*number.*endFrame:\s*number.*toFrame:\s*number/
  );
  assert.ok(Array.isArray(card.authoringNotes) && card.authoringNotes.length >= 2);

  const shadowCard = buildStyleSchema('shadow-puppet');
  assert.match(shadowCard.types.PuppetLamp, /x:\s*number;\s*y:\s*number/);
  assert.match(shadowCard.types.PuppetPose, /leftArm\?:\s*number/);

  const mineralCard = buildStyleSchema('mineral-scroll');
  assert.deepEqual(mineralCard.types.MineralThemeId.split(' | ').sort(), ['"dusk"', '"forge"', '"jade"', '"storm"']);
  assert.match(
    mineralCard.helpers.find((h) => h.name === 'mineralCuts')?.signature ?? '',
    /=>\s*readonly MineralShot\[\]/
  );

  // Verify user-audit visual engine fixes: smooth chalk circle, dashed SVG mask bounds, Bento immediate reveal, and clamped ocean amp
  const {makeHandCirclePath, ChalkPath} = loadTemplateModule('styles/chalkboard/chalkStroke.tsx');
  const circle = makeHandCirclePath(3580, 485, 180, 180, 31);
  const coords = [...circle.d.matchAll(/[ML]\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g)].map((m) => [
    Number(m[1]),
    Number(m[2]),
  ]);
  assert.ok(coords.length >= 60);
  for (const [px, py] of coords) {
    const r = Math.hypot(px - 3580, py - 485);
    assert.ok(Math.abs(r - 180) <= 180 * 0.025, `circle radius ${r} deviated >2.5% from 180`);
  }

  const React = templateRequire('react');
  const {renderToStaticMarkup} = templateRequire('react-dom/server');
  const {loadTemplate} = await import('./fixtures/load-template.mjs');
  let filmCtx = {
    frame: 120,
    t: 4,
    fps: 30,
    width: 1920,
    height: 1080,
    aspect: '16:9',
    subtitleMode: 'band',
    safeBottom: 910,
    cam: {cx: 3580, cy: 485, zoom: 1},
    time: {beatGrid: null},
    manifest: {events: [], texts: []},
    hanziData: {},
  };
  const mocks = {
    react: {
      ...React,
      useContext: (ctx) => (ctx?._currentValue === null ? filmCtx : React.useContext(ctx)),
    },
  };
  const {ChalkPath: BoundChalkPath} = loadTemplate('styles/chalkboard/chalkStroke.tsx', mocks);
  const dashedMarkup = renderToStaticMarkup(
    React.createElement(BoundChalkPath, {
      d: circle.d,
      length: circle.length,
      startFrame: 100,
      endFrame: 150,
      dashed: '12 9',
    })
  );
  assert.match(dashedMarkup, /<mask[^>]*\bx="33\d\d"[^>]*\bwidth="/, 'dashed ChalkPath mask must set explicit world x/y/width/height');

  filmCtx = {...filmCtx, frame: 182, subtitleMode: 'none', safeBottom: 1080};
  const {BentoPrismGrid: LoadedBento} = loadTemplate('styles/prism-sizzle/moves/BentoPrismGrid.tsx', mocks);
  const bentoMarkup = renderToStaticMarkup(
    React.createElement(LoadedBento, {
      startFrame: 181,
      endFrame: 282,
      kpiValue: 25,
      kpiUnit: 'WORLDS',
      chips: [
        {code: 'P1', title: 'AST SCHEMA', sub: 'Zero-roam style contract'},
        {code: 'P2', title: 'FAST REMUX', sub: 'Bit-identical stream'},
        {code: 'P3', title: 'LOOKDEV 1:1', sub: 'Native glyph preflight'},
      ],
      beatSync: false,
    })
  );
  assert.match(
    bentoMarkup,
    /^<div style="position:absolute;inset:0;opacity:0\.[1-9]/,
    'BentoPrismGrid root at local=1 must have non-zero opacity (no blank flash)'
  );
  assert.match(bentoMarkup, />WORLDS</);
  assert.doesNotMatch(bentoMarkup, />0<\/span>/, 'BentoKpiTile must not freeze on 0 during early reveal');
  assert.match(bentoMarkup, /repeat\(3, minmax\(0, 1fr\)\)/, 'BentoChipRibbon must match 3-chip column count without empty 4th column');

  const {ManifestBuilder} = loadTemplateModule('core/manifest.ts');
  const {emitChalkLineEvents} = loadTemplateModule('styles/chalkboard/chalkStroke.tsx');
  const mbStatic = new ManifestBuilder();
  emitChalkLineEvents(mbStatic, {
    id: 'lip-static',
    text: '1.41 D',
    x: 3825,
    y: 488,
    size: 56,
    startFrame: 568,
    endFrame: 608,
    toFrame: 712,
    cam: {cx: 3580, cy: 540, zoom: 1},
  });
  const mbZoom = new ManifestBuilder();
  emitChalkLineEvents(mbZoom, {
    id: 'lip-zoom',
    text: '1.41 D',
    x: 3825,
    y: 488,
    size: 56,
    startFrame: 568,
    endFrame: 608,
    toFrame: 712,
    cam: (f) => ({cx: 3580, cy: 540, zoom: f === 608 ? 1.12 : 1}),
  });
  const staticText = mbStatic.build({style: 'chalkboard', slug: 't', durationInFrames: 800}, {}).texts[0];
  const zoomText = mbZoom.build({style: 'chalkboard', slug: 't', durationInFrames: 800}, {}).texts[0];
  assert.ok(zoomText.box[2] > staticText.box[2] + 20, 'emitChalkLineEvents cam callback must project box at endFrame zoom');
  assert.equal(zoomText.fontSize, Math.round(56 * 1.12));

  const irisSrc = fs.readFileSync(path.join(TEMPLATE_DIR, 'src/demos/particle-echo/subjects/iris.ts'), 'utf8');
  assert.doesNotMatch(
    irisSrc,
    /if\s*\([^)]*\by\s*[<>][^)]*\)\s*\{\s*c\s*=\s*folds\(/,
    'folds() uses fwidth/dFdx/dFdy and must not execute inside non-uniform per-pixel branches'
  );

  const {drawMineralOcean} = loadTemplateModule('styles/mineral-scroll/water.ts');
  const recordedWaveYs = [];
  const mockOceanCtx = {
    createLinearGradient: () => ({addColorStop() {}}),
    beginPath() {},
    moveTo(_x, y) {
      recordedWaveYs.push(y);
    },
    lineTo(_x, y) {
      recordedWaveYs.push(y);
    },
    closePath() {},
    fill() {},
    stroke() {},
    quadraticCurveTo(_cx, cy, _x, y) {
      recordedWaveYs.push(cy, y);
    },
    bezierCurveTo(_c1x, c1y, _c2x, c2y, _x, y) {
      recordedWaveYs.push(c1y, c2y, y);
    },
    arc(_x, y) {
      recordedWaveYs.push(y);
    },
  };
  drawMineralOcean(mockOceanCtx, {frame: 45, width: 1920, height: 1080, y0: 770, amp: 26});
  assert.ok(recordedWaveYs.length > 100);
  assert.ok(
    Math.min(...recordedWaveYs) >= 450,
    `drawMineralOcean must clamp oversized pixel-like amp so crests do not fill the sky (minY=${Math.min(...recordedWaveYs)})`
  );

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

test('all 26 style schema minimalExamples and all 26 a2v init scaffolds typecheck via tsc and resolve valid manifests', async (t) => {
  const cards = buildAllStyleSchemas();
  assert.equal(cards.length, 26);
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
    if (card.id === 'studio-host') {
      assert.equal(card.primaryStage, 'StudioStage');
      assert.equal(card.primarySubtitles, null);
      assert.equal(card.builtInSubtitles, true);
      assert.deepEqual(card.safeBottom, {'16:9': 1080});
      assert.ok(card.components.some((component) => component.name === 'StudioStage'));
      assert.ok((card.authoringNotes ?? []).some((note) => note.includes('assetId')));
    }

    const exDir = path.join(workDir, `ex-${card.id}`);
    fs.mkdirSync(exDir, {recursive: true});
    const exFile = path.join(exDir, 'Film.tsx');
    fs.writeFileSync(exFile, card.minimalExample);
    assert.deepEqual(scanSourceHygiene(exDir), [], `Hygiene violation in ${card.id} minimalExample`);
    exampleEntries.push({card, exFile});

    const slug = `p1-scaf-${card.id}-${Date.now()}`;
    const initRes = runInit([
      '--topic',
      `${card.name}脚手架校验`,
      '--style',
      card.id,
      '--slug',
      slug,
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
    assert.deepEqual(hygiene, ['Film.tsx: contains forbidden A2V_SCAFFOLD_UNAUTHORED']);

    const svgChildStyles = new Set([
      'chalkboard',
      'guofeng',
      'sketch-plotter',
      'war-chronicle',
      'silhouette-cinema',
      'sci-fi-chronicle',
      'storybook-life',
    ]);
    const threeChildStyles = new Set(['popup-book', 'anatomy', 'diorama']);
    if (svgChildStyles.has(card.id)) {
      assert.doesNotMatch(
        card.minimalExample,
        new RegExp(`<${card.primaryStage}[\\s\\S]*?<div\\b`),
        `${card.id} SVG stage ${card.primaryStage} must not wrap HTML <div> children`
      );
      assert.match(card.minimalExample, /<g\s+data-shot=/);
    } else if (threeChildStyles.has(card.id)) {
      assert.match(card.minimalExample, /<group\s*\/>/, `${card.id} R3F stage must mount 3D <group /> child`);
      assert.ok(
        (card.authoringNotes ?? []).some((n) => n.includes('React-Three-Fiber')),
        `${card.id} schema card must warn that 2D overlays sit outside <${card.primaryStage}>`
      );
    } else if (card.id === 'paper-collage') {
      assert.doesNotMatch(
        card.minimalExample,
        /<LayeredParallaxStage[\s\S]*?<g\b/,
        'paper-collage HTML stage must not mount raw SVG <g> directly inside <div>'
      );
      assert.match(card.minimalExample, /<div\s+data-shot=/);
    }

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

test('viewer-audit engine safeguards: ChronicleLabel safeBottom fade, single-year TimelineBar, WargameCounter label, ClayWedge schema, and soft sunset haze', async () => {
  const React = templateRequire('react');
  const {renderToStaticMarkup} = templateRequire('react-dom/server');
  const {loadTemplate} = await import('./fixtures/load-template.mjs');

  let filmCtx = {
    frame: 60,
    t: 2,
    fps: 30,
    width: 1920,
    height: 1080,
    aspect: '16:9',
    subtitleMode: 'band',
    safeBottom: 910,
    time: {beatGrid: null},
    manifest: {events: [], texts: []},
    hanziData: {},
  };
  const mocks = {
    react: {
      ...React,
      useContext: (ctx) => (ctx?._currentValue === null ? filmCtx : React.useContext(ctx)),
    },
  };

  // 1. ChronicleLabel fades out cleanly before safeBottom (910) instead of bleeding half-severed into subtitle band
  const {ChronicleLabel} = loadTemplate('styles/war-chronicle/typography.tsx', mocks);
  const insideHtml = renderToStaticMarkup(
    React.createElement(ChronicleLabel, {text: '汉中 · 南郑', x: 520, y: 420, fontSize: 40, startFrame: 1, endFrame: 10})
  );
  assert.match(insideHtml, /opacity:1\b/);
  const nearBottomHtml = renderToStaticMarkup(
    React.createElement(ChronicleLabel, {text: '汉中 · 南郑', x: 520, y: 830, fontSize: 40, startFrame: 1, endFrame: 10})
  );
  assert.match(nearBottomHtml, /opacity:0\.\d+/);
  const bleedingBottomHtml = renderToStaticMarkup(
    React.createElement(ChronicleLabel, {text: '汉中 · 南郑', x: 520, y: 860, fontSize: 40, startFrame: 1, endFrame: 10})
  );
  assert.equal(bleedingBottomHtml, '', 'ChronicleLabel overlapping safeBottom must fade to null before clipping');
  const bleedingTopHtml = renderToStaticMarkup(
    React.createElement(ChronicleLabel, {text: '陈仓古渡', x: 520, y: 56, fontSize: 40, startFrame: 1, endFrame: 10})
  );
  assert.equal(bleedingTopHtml, '', 'ChronicleLabel colliding with top ChronicleTimelineBar (y=24..76) must fade to null');

  // 2. ChronicleTimelineBar single-year campaign (206 BCE & 208 CE) advances cursor and switches intra-year milestones
  const {ChronicleTimelineBar} = loadTemplate('styles/war-chronicle/ChronicleTimelineBar.tsx', mocks);
  const milestones = [
    {year: -206, progress: 0.05, label: '五月 · 明修褒斜'},
    {year: -206, progress: 0.5, label: '八月 · 暗度陈仓'},
    {year: -206, progress: 0.8, label: '金秋 · 还定三秦'},
  ];
  filmCtx = {...filmCtx, frame: 20};
  const earlyBar = renderToStaticMarkup(
    React.createElement(ChronicleTimelineBar, {
      startYear: -206,
      endYear: -206,
      yearFormat: 'zh',
      startFrame: 1,
      endFrame: 201,
      milestones,
    })
  );
  assert.match(earlyBar, /公元前206年/);
  assert.match(earlyBar, /五月 · 明修褒斜/);
  assert.match(earlyBar, /width:9\.5%/);

  filmCtx = {...filmCtx, frame: 181};
  const lateBar = renderToStaticMarkup(
    React.createElement(ChronicleTimelineBar, {
      startYear: -206,
      endYear: -206,
      yearFormat: 'zh',
      startFrame: 1,
      endFrame: 201,
      milestones,
    })
  );
  assert.match(lateBar, /公元前206年/);
  assert.match(lateBar, /金秋 · 还定三秦/);
  assert.match(lateBar, /width:90%/);

  const ceZhBar = renderToStaticMarkup(
    React.createElement(ChronicleTimelineBar, {
      startYear: 208,
      endYear: 208,
      yearFormat: 'zh',
      startFrame: 1,
      endFrame: 201,
      milestones: [{year: 208, progress: 0.5, label: '冬 · 赤壁草船借箭'}],
    })
  );
  assert.match(ceZhBar, /公元208年/);
  assert.match(ceZhBar, /冬 · 赤壁草船借箭/);

  // 3. WargameCounter renders human-readable Chinese unit banner via foreignObject
  const {WargameCounter} = loadTemplate('styles/war-chronicle/moves/WargameCounter.tsx', mocks);
  const counterHtml = renderToStaticMarkup(
    React.createElement(
      'svg',
      null,
      React.createElement(WargameCounter, {
        startFrame: 1,
        endFrame: 200,
        waypoints: [
          {x: 100, y: 100},
          {x: 200, y: 120},
        ],
        unitType: 'cavalry',
        faction: 'crimson',
        label: '韩信 · 汉军主力',
      })
    )
  );
  assert.match(counterHtml, /<foreignObject\b/);
  assert.match(counterHtml, /韩信 · 汉军主力/);

  // 4. MatchCutApertureBurst & BentoKpiTile enforce single-line nowrap, stretch margin, and wide W/M + emoji fitting
  filmCtx = {...filmCtx, frame: 100, subtitleMode: 'none', safeBottom: 1080};
  const {MatchCutApertureBurst} = loadTemplate('styles/prism-sizzle/moves/MatchCutApertureBurst.tsx', mocks);
  const burstHtml = renderToStaticMarkup(
    React.createElement(MatchCutApertureBurst, {
      startFrame: 100,
      endFrame: 160,
      beats: [{polarity: 'obsidian', tag: '01 // 满帧', word: '30 FPS', motif: 'grid'}],
      beatSync: false,
    })
  );
  assert.match(burstHtml, /padding:0 64px/);
  assert.match(burstHtml, /white-space:nowrap/);

  const {BentoKpiTile, estimatePrismTextUnits} = loadTemplate('styles/prism-sizzle/moves/bentoTiles.tsx', mocks);
  assert.ok(
    estimatePrismTextUnits('100% WWW ⚡') > estimatePrismTextUnits('100.0 iii .') * 1.25,
    'estimatePrismTextUnits must weight wide W/M/% glyphs and emoji above narrow ASCII',
  );
  const narrowTileHtml = renderToStaticMarkup(
    React.createElement(BentoKpiTile, {
      rect: {x: 0, y: 0, w: 230, h: 190, r: 20},
      kpiLabel: 'PEAK THROUGHPUT',
      kpiValue: 100,
      kpiRoll: 100,
      kpiUnit: '% WWW ⚡',
      kpiCaption: 'WIDE GLYPH & EMOJI GUARD',
      local: 40,
      span: 90,
      startFrame: 60,
      endFrame: 150,
      beatPulse: 0,
      shock: {active: false, radius: 0, alpha: 0},
      hitOriginX: 0,
      hitOriginY: 0,
    })
  );
  assert.match(narrowTileHtml, /font-size:2[2-9]px/);

  // 4b. ArticulatedPuppet scholar headwear & handProp="fan" render scholar crown and feather fan without warrior helmet
  const {Silhouette} = loadTemplate('styles/shadow-puppet/puppet/Silhouette.tsx', mocks);
  const {resolvePose} = loadTemplate('styles/shadow-puppet/puppet/pose.ts', mocks);
  const scholarSvg = renderToStaticMarkup(
    React.createElement(
      'svg',
      null,
      React.createElement(Silhouette, {
        pose: resolvePose(30, 500, 820, {}),
        flags: false,
        rods: true,
        headwear: 'scholar',
        handProp: 'fan',
        softness: 0.1,
        paint: {
          main: '#1e8c84',
          accent: '#e4b84a',
          crimson: '#b62f28',
          gold: '#e4b84a',
          ink: '#1a120c',
          brass: '#d49a38',
          trim: '#f4d58d',
        },
      })
    )
  );
  assert.match(scholarSvg, /data-prop="feather-fan"/);
  assert.doesNotMatch(scholarSvg, /stroke-dasharray="9 7"/);

  // 5. Diorama AST schema exposes ClayWedge trapezoidal voussoir primitive & prism-sizzle schema recommends synth:sizzle
  const dioramaCard = buildStyleSchema('diorama');
  const wedgeComp = dioramaCard.components.find((c) => c.name === 'ClayWedge');
  assert.ok(wedgeComp, 'diorama schema must export ClayWedge');
  assert.deepEqual(
    ['bottomWidth', 'depth', 'height', 'topWidth'].every((p) => wedgeComp.requiredProps.includes(p)),
    true
  );
  const prismCard = buildStyleSchema('prism-sizzle');
  assert.ok((prismCard.authoringNotes ?? []).some((n) => n.includes('synth:sizzle')));

  const skillDoc = fs.readFileSync(path.join(REPO_ROOT, 'SKILL.md'), 'utf8');
  assert.match(skillDoc, /音画动作必须真演/);
  assert.match(skillDoc, /严禁卡片折行撞字/);
  assert.match(skillDoc, /配乐能量匹配、节拍锁格与片尾自然落点/);
});
