import {test} from 'node:test';
import assert from 'node:assert/strict';

import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const lifeSim = loadTemplate('styles/pixel-rpg/lifeSim.tsx');
const paperCut = loadTemplate('styles/diorama/paperCut.tsx');
const inkPv = loadTemplate('core/narrative/inkPv.tsx');
const manifestMod = loadTemplate('core/manifest.ts');
const hybrid = loadTemplate('core/narrative/hybridAsset.tsx');

test('pixel-rpg lifeSim: BAYER_4X4 and quantizeBayerColor produce deterministic retro palette matches', () => {
  assert.equal(lifeSim.BAYER_4X4.length, 4);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const c1 = lifeSim.quantizeBayerColor(x, y, 180, 120, 60);
      const c2 = lifeSim.quantizeBayerColor(x, y, 180, 120, 60);
      assert.deepEqual(c1, c2);
      assert.equal(c1.length, 3);
    }
  }

  const builder = new manifestMod.ManifestBuilder();
  lifeSim.emitLifeSimEvents(builder, [
    {type: 'stat_tick', frame: 5},
    {type: 'stat_breakthrough', frame: 30},
  ]);
  const built = builder.build({style: 'pixel-rpg', slug: 'life-sim', durationInFrames: 60});
  assert.equal(built.events.length, 2);
});

test('diorama paperCut: geometry builders produce finite closed shapes and emitPaperCutEvents registers cues', () => {
  const wave = paperCut.makePaperWaveShape(24, 2, 0.3, 0.5);
  assert.ok(wave.getPoints().length >= 20);
  const hero = paperCut.makePaperHeroShape();
  assert.ok(hero.getPoints().length >= 10);

  const builder = new manifestMod.ManifestBuilder();
  paperCut.emitPaperCutEvents(builder, [
    {type: 'paper_pop', frame: 4},
    {type: 'sword_chime', frame: 24},
  ]);
  const built = builder.build({style: 'diorama', slug: 'paper-cut', durationInFrames: 60});
  assert.equal(built.events.length, 2);
});

test('inkPv hybrid: InkPortraitLayer boundary strictly rejects procedural policy and emits ink events', () => {
  assert.throws(
    () => hybrid.resolveHybridPlate({version: 1, policy: 'procedural', assets: []}, 'warrior'),
    /procedural policy cannot render/
  );
  const builder = new manifestMod.ManifestBuilder();
  inkPv.emitInkPvEvents(builder, [
    {type: 'blade_ink_slash', frame: 10},
    {type: 'seal_thud', frame: 25},
  ]);
  const built = builder.build({style: 'guofeng', slug: 'ink-pv', durationInFrames: 60});
  assert.equal(built.events.length, 2);
});

test('portrait 9:16 framing prevents stage cropping across all 3 narrative styles and paperCut fails fast without WebGL in browser', () => {
  const React = templateRequire('react');
  const {renderToStaticMarkup} = templateRequire('react-dom/server');
  const portraitCtx = {
    frame: 30,
    fps: 30,
    width: 1080,
    height: 1920,
    safeBottom: 1600,
    time: {totalFrames: 120, cueAt: () => null, beat: () => ({from: 1, to: 120}), sentence: () => ({from: 1, to: 120}), mark: () => 1},
    script: {version: 3, topic: 't', title: 't', mood: 'epic', sources: [], beats: []},
    hanziData: {},
    noSubtitles: true,
  };
  const reactOverrides = {react: {...React, useContext: () => portraitCtx}};
  const {SilhouetteStage} = loadTemplate('styles/silhouette-cinema/stage.tsx', reactOverrides);
  const {CosmicStage} = loadTemplate('styles/sci-fi-chronicle/stage.tsx', reactOverrides);
  const {StorybookStage} = loadTemplate('styles/storybook-life/stage.tsx', reactOverrides);
  const {PaperCutTheaterStage} = loadTemplate('styles/diorama/paperCut.tsx', reactOverrides);

  for (const StageComp of [SilhouetteStage, CosmicStage, StorybookStage]) {
    const html = renderToStaticMarkup(React.createElement(StageComp));
    assert.ok(html.includes('viewBox="0 0 1080 1920"'), `${StageComp.name} missing 9:16 viewBox`);
    assert.ok(html.includes('data-stage-fit="portrait-fit"'), `${StageComp.name} missing portrait-fit wrapper`);
  }

  const prevWindow = globalThis.window;
  const prevWebGL = globalThis.WebGLRenderingContext;
  try {
    globalThis.window = {};
    globalThis.WebGLRenderingContext = undefined;
    assert.throws(
      () => renderToStaticMarkup(React.createElement(PaperCutTheaterStage)),
      /WebGLRenderingContext/
    );
  } finally {
    globalThis.window = prevWindow;
    globalThis.WebGLRenderingContext = prevWebGL;
  }
});
