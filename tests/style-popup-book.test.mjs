import {test} from 'node:test';
import assert from 'node:assert/strict';

import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const palette = loadTemplate('styles/popup-book/palette.ts');
const paperMaterial = loadTemplate('styles/popup-book/paperMaterial.ts');
const manifestMod = loadTemplate('core/manifest.ts');
const combat = loadTemplate('core/narrative/combat.ts');

test('popup-book palette and Three.js r187 shader patch avoid white sticker halos and patch directional shadows', () => {
  const darkEdge = palette.edgeColorFor('#2e476b');
  const lightEdge = palette.edgeColorFor('#f3ead9');
  const [dr, dg, db] = palette.hexToRgb(darkEdge);
  const [lr, lg, lb] = palette.hexToRgb(lightEdge);
  assert.ok(dr + dg + db < 280, `expected darkened cardstock side edge for dark face, got ${darkEdge}`);
  assert.ok(lr + lg + lb < 520, `expected darkened cardstock side edge for cream face, got ${lightEdge}`);

  const darkened = palette.shadePaper('#bd4f3b', -0.4);
  const [sr, sg, sb] = palette.hexToRgb(darkened);
  assert.ok(sr > sb, 'paper shadow darkening must remain warm rather than neutral grey');
  assert.ok(sg < 120);

  const patch = paperMaterial.getPatchedLightsBeginChunk();
  assert.equal(patch.patched, true, 'Three.js r187 lights_fragment_begin shader patch must succeed');
  assert.ok(patch.chunk.includes('gPaperShadow = '));
});

test('popup-book stage SSR/WebGL guard, FK weapon alignment, and demo resolution behave deterministically', async () => {
  const React = templateRequire('react');
  const {renderToStaticMarkup} = templateRequire('react-dom/server');
  const stubCtx = {
    frame: 40,
    fps: 30,
    width: 1920,
    height: 1080,
    safeBottom: 910,
    time: {totalFrames: 120, cueAt: () => null, beat: () => ({from: 1, to: 120}), sentence: () => ({from: 1, to: 120}), mark: () => 1},
    script: {version: 3, topic: 't', title: 't', mood: 'epic', sources: [], beats: []},
    hanziData: {},
    noSubtitles: true,
  };
  const reactOverrides = {react: {...React, useContext: () => stubCtx}};
  const {PopUpBookStage} = loadTemplate('styles/popup-book/stage.tsx', reactOverrides);
  const moves = loadTemplate('styles/popup-book/moves.tsx', reactOverrides);

  const ssrHtml = renderToStaticMarkup(React.createElement(PopUpBookStage, {lightPreset: 'golden-hour'}));
  assert.ok(ssrHtml.includes('data-popup-book-stage="ssr"'));

  const prevWindow = globalThis.window;
  const prevWebGL = globalThis.WebGLRenderingContext;
  try {
    globalThis.window = {};
    globalThis.WebGLRenderingContext = undefined;
    assert.throws(() => renderToStaticMarkup(React.createElement(PopUpBookStage)), /WebGLRenderingContext/);
  } finally {
    globalThis.window = prevWindow;
    globalThis.WebGLRenderingContext = prevWebGL;
  }

  const strike = {
    approachFromFrame: 10,
    windupFrame: 22,
    slashFrame: 34,
    impactFrame: 42,
    recoverEndFrame: 66,
    hitStopFrames: 3,
    startX: -45,
    strikeX: 45,
    facing: 1,
    arcStartDeg: -138,
    arcEndDeg: -252,
  };
  const hitPose = combat.evalStrikeAction(42, strike);
  const heroBlade = moves.evalPopUpWeaponWorld({
    x: hitPose.worldX * 0.0046,
    y: -1.32,
    z: 0.25,
    facing: 1,
    weapon: 'sword',
    strikePose: hitPose,
  });
  const tipDist = Math.hypot(
    heroBlade.tipPos[0] - heroBlade.handPos[0],
    heroBlade.tipPos[1] - heroBlade.handPos[1]
  );
  assert.ok(Math.abs(tipDist - (0.48 + 1.15 * 0.75)) < 1e-4);

  const builder = new manifestMod.ManifestBuilder();
  moves.emitPopUpBookEvents(builder, [
    {type: 'page_flip', frame: 8},
    {type: 'paper_pop', frame: 24},
  ]);
  const built = builder.build({style: 'popup-book', slug: 'pb-test', durationInFrames: 60});
  assert.equal(built.events.length, 2);

  const demo = loadTemplate('demos/popup-book/Film.tsx');
  const resolved = await demo.resolveProps({});
  assert.equal(resolved.style, 'popup-book');
  assert.equal(resolved.manifest.style, 'popup-book');
  assert.ok(resolved.manifest.events.length >= 10);
  assert.ok(resolved.manifest.texts.length >= 2);
});
