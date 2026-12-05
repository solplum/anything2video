import {test} from 'node:test';
import assert from 'node:assert/strict';

import {checkReadability} from '../scripts/lib/check.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const mood = loadTemplate('core/narrative/mood.ts');
const stats = loadTemplate('core/narrative/stats.ts');
const zones = loadTemplate('core/narrative/zones.ts');
const hybrid = loadTemplate('core/narrative/hybridAsset.tsx');
const manifestMod = loadTemplate('core/manifest.ts');

test('mood: resolveActMood interpolates smoothly, lets new keys override prior transitions, and rejects unknown moods', () => {
  assert.throws(() => mood.resolveActMood(1, []), /requires at least one/);
  assert.throws(() => mood.resolveActMood(Number.NaN, [{frame: 1, mood: 'dusk-amber'}]), /finite frame/);
  assert.throws(() => mood.resolveActMood(1, [{frame: 1, mood: 'typo-mood'}]), /Unknown ActMoodId/);
  assert.throws(() => mood.lerpHex('#fff', '#000000', 0.5), /Expected 6-digit hex/);

  const keys = [
    {frame: 1, mood: 'dusk-amber'},
    {frame: 60, mood: 'crisis-crimson', transitionFrames: 20},
  ];
  assert.equal(mood.resolveActMood(1, keys).id, 'dusk-amber');
  assert.equal(mood.resolveActMood(59, keys).bgTop, mood.ACT_MOODS['dusk-amber'].bgTop);

  const mid = mood.resolveActMood(70, keys);
  assert.notEqual(mid.bgTop, mood.ACT_MOODS['dusk-amber'].bgTop);
  assert.notEqual(mid.bgTop, mood.ACT_MOODS['crisis-crimson'].bgTop);

  assert.equal(mood.resolveActMood(80, keys).bgTop, mood.ACT_MOODS['crisis-crimson'].bgTop);

  // NAR-08 regression: a newer key arriving during an earlier key's transition takes effect immediately
  const overlapping = [
    {frame: 1, mood: 'deep-space'},
    {frame: 10, mood: 'dawn-gold', transitionFrames: 80},
    {frame: 20, mood: 'crisis-crimson', transitionFrames: 0},
  ];
  assert.equal(mood.resolveActMood(20, overlapping).bgHorizon, mood.ACT_MOODS['crisis-crimson'].bgHorizon);

  assert.equal(mood.lerpHex('#000000', '#FFFFFF', 0), '#000000');
  assert.equal(mood.lerpHex('#000000', '#FFFFFF', 1), '#FFFFFF');
});

test('stats: evalStatSeries supports exact linear, ease, exponential, step, displayOverride, and finite validation', () => {
  assert.throws(() => stats.evalStatSeries(1, []), /requires at least one/);
  assert.throws(() => stats.evalStatSeries(Number.NaN, [{frame: 1, value: 5}]), /finite frame/);
  assert.throws(() => stats.evalStatSeries(1, [{frame: 1, value: Number.NaN}]), /invalid keyframe/);

  const keys = [
    {frame: 1, value: 1},
    {frame: 101, value: 4},
  ];
  // NAR-06 regression: linear midpoint is exact (2.5) and not distorted by EASE.standard
  assert.equal(stats.evalStatSeries(51, keys, 'linear').value, 2.5);

  const easedMid = stats.evalStatSeries(51, keys, 'ease').value;
  assert.ok(easedMid > 2.5 && easedMid < 4);

  // NAR-06 regression: exponential midpoint equals sqrt(1 * 4) = 2
  assert.ok(Math.abs(stats.evalStatSeries(51, keys, 'exp').value - 2) < 1e-9);

  // NAR-07 regression: intermediate keyframe preserves displayOverride across all curve modes
  const withMid = [
    {frame: 1, value: 1},
    {frame: 51, value: 51, displayOverride: '中点'},
    {frame: 101, value: 101},
  ];
  for (const mode of ['linear', 'ease', 'exp', 'step']) {
    assert.equal(stats.evalStatSeries(51, withMid, mode).displayOverride, '中点');
  }

  assert.equal(stats.evalStatSeries(50, keys, 'step').value, 1);
  assert.equal(stats.evalStatSeries(101, keys, 'step').value, 4);

  assert.equal(
    stats.formatStatNumber(1234567.891, {prefix: '×', suffix: '倍', decimals: 2, groupThousands: true}),
    '×1,234,567.89倍'
  );
  assert.equal(stats.formatStatNumber(30, {suffix: '岁'}), '30岁');
  assert.throws(() => stats.formatStatNumber(Number.NaN), /finite/);
});

function boxesOverlap(a, b) {
  return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
}

test('zones: getNarrativeZones, shared layout helpers, and Gate 4 registration enforce parity', () => {
  for (const [w, h, sb] of [
    [1920, 1080, 910],
    [1080, 1920, 1600],
  ]) {
    const z = zones.getNarrativeZones(w, h, sb);
    assert.equal(z.stage[3], sb);
    assert.ok(z.topLeft[3] <= sb && z.topRight[3] <= sb && z.topCenter[3] <= sb);
    assert.ok(z.milestoneLeft[3] <= sb);
    assert.equal(boxesOverlap(z.topLeft, z.topRight), false);
    assert.equal(boxesOverlap(z.topLeft, z.topCenter), false);
    assert.equal(boxesOverlap(z.topRight, z.topCenter), false);
    assert.ok(z.subtitle[1] > sb);
  }

  const builder = new manifestMod.ManifestBuilder();
  const z9 = zones.getNarrativeZones(1080, 1920, 1600);
  // NAR-05 regression: fail fast on out-of-width or insufficient readability duration
  assert.throws(
    () =>
      zones.registerNarrativeText(builder, {
        id: 'oob-x',
        text: '测试',
        fromFrame: 1,
        toFrame: 120,
        fontSize: 40,
        box: [-1, 10, 1090, 80],
        width: 1080,
        safeBottom: 1600,
      }),
    /negative coordinates|exceeds width/
  );
  assert.throws(
    () =>
      zones.registerNarrativeText(builder, {
        id: 'too-short',
        text: '这一句需要更长阅读时间',
        fromFrame: 1,
        toFrame: 30,
        fontSize: 40,
        box: z9.topLeft,
        width: 1080,
        safeBottom: 1600,
      }),
    /visible .* < required/
  );

  // NAR-01 / NAR-02 / NAR-03 regressions: shared layout >= 40px, includes all milestone text, accounts for fade lag
  const stampSpec = {
    variant: 'location-dash',
    id: 'stamp-1',
    text: '今州关外',
    fromFrame: 1,
    toFrame: 180,
  };
  zones.registerStampText(builder, stampSpec, z9);

  const briefSpec = {
    id: 'brief-1',
    headline: '这一箭等了五十五年',
    subline: '全舰队迎战',
    fromFrame: 1,
    toFrame: 180,
    placement: 'top-center',
    variant: 'tactical-stripe',
  };
  zones.registerBriefingText(builder, briefSpec, z9);

  const mileSpec = {
    id: 'mile-1',
    fromFrame: 1,
    toFrame: 210,
    headline: '30岁',
    badge: '×2.989',
    subtitle: '大力之神',
    takeaway: '每日精进万分之一',
    variant: 'versus-summary',
  };
  zones.registerMilestoneText(builder, mileSpec, z9);

  const built = builder.build({style: 'sci-fi-chronicle', slug: 'unit', width: 1080, height: 1920, durationInFrames: 210});
  assert.equal(built.texts.length, 3);
  assert.ok(built.texts.every((tb) => tb.fontSize >= 40));
  assert.ok(built.texts[2].text.includes('每日精进万分之一'));
  assert.ok(built.texts[0].writeEndFrame > built.texts[0].fromFrame);
  assert.ok(built.texts[0].toFrame < 180);
  const g4 = checkReadability(built.texts, 30, 210, '9:16');
  assert.equal(g4.passed, true, `Expected Gate 4 pass, got: ${g4.violations.join('; ')}`);
});

test('hybridAsset: resolveHybridPlate fails fast on invalid policy/kind and narrows publicPath', () => {
  assert.throws(() => hybrid.resolveHybridPlate(undefined, 'hero'), /requires staged assets/);
  assert.throws(
    () => hybrid.resolveHybridPlate({version: 1, policy: 'procedural', assets: []}, 'hero'),
    /procedural policy cannot render/
  );
  assert.throws(
    () =>
      hybrid.resolveHybridPlate(
        {
          version: 1,
          policy: 'real-assets',
          assets: [{id: 'hero', kind: 'ai-image', path: 'x.png', publicPath: 'user-assets/x.png', source: 'ai', license: 'gen'}],
        },
        'hero'
      ),
    /requires policy "ai-images" or "hybrid"/
  );
  assert.throws(
    () =>
      hybrid.resolveHybridPlate(
        {
          version: 1,
          policy: 'ai-images',
          assets: [{id: 'hero', kind: 'image', path: 'x.png', publicPath: 'user-assets/x.png', source: 'user', license: 'cc0'}],
        },
        'hero'
      ),
    /requires policy "real-assets" or "hybrid"/
  );
  assert.throws(
    () =>
      hybrid.resolveHybridPlate(
        {
          version: 1,
          policy: 'ai-images',
          assets: [{id: 'hero', kind: 'ai-image', path: 'x.png', source: 'ai', license: 'gen'}],
        },
        'hero'
      ),
    /missing staged publicPath/
  );

  const ok = hybrid.resolveHybridPlate(
    {
      version: 1,
      policy: 'ai-images',
      assets: [
        {
          id: 'hero',
          kind: 'ai-image',
          path: 'assets/ai/hero.png',
          publicPath: 'user-assets/hero.png',
          source: 'ai-generated',
          license: 'generated',
        },
      ],
    },
    'hero'
  );
  const pathStr = ok.publicPath;
  assert.equal(pathStr, 'user-assets/hero.png');
});

test('mood R5 + inkPv R4 + MilestoneCard R6 regressions hold', () => {
  const overlapKeys = [
    {frame: 1, mood: 'dusk-amber'},
    {frame: 40, mood: 'crisis-crimson', transitionFrames: 30},
    {frame: 55, mood: 'dawn-gold', transitionFrames: 20},
  ];
  const at54 = mood.resolveActMood(54, overlapKeys);
  const at55 = mood.resolveActMood(55, overlapKeys);
  assert.notEqual(at55.bgTop, mood.ACT_MOODS['crisis-crimson'].bgTop);
  const ch54 = parseInt(at54.bgTop.slice(1, 3), 16);
  const ch55 = parseInt(at55.bgTop.slice(1, 3), 16);
  assert.ok(Math.abs(ch55 - ch54) <= 6, `Mood jumped abruptly at transition overlap: ${ch54} -> ${ch55}`);

  const React = templateRequire('react');
  const {renderToStaticMarkup} = templateRequire('react-dom/server');
  let context = {
    frame: 10,
    fps: 30,
    width: 1920,
    height: 1080,
    safeBottom: 910,
    time: {totalFrames: 100, cueAt: () => null, beat: () => ({from: 1, to: 100}), sentence: () => ({from: 1, to: 100}), mark: () => 1},
    script: {version: 3, topic: 't', title: 't', mood: 'epic', sources: [], beats: []},
    hanziData: {},
    noSubtitles: true,
  };
  let memoCalls = 0;
  const wrappedReact = {
    ...React,
    useContext: () => context,
    useMemo: (fn, deps) => {
      memoCalls++;
      return fn();
    },
  };
  const {InkCalligraphyImpact} = loadTemplate('core/narrative/inkPv.tsx', {react: wrappedReact});
  const {MilestoneCard} = loadTemplate('core/narrative/MilestoneCard.tsx', {react: wrappedReact});

  const callsPerFrame = [];
  for (const frame of [10, 40, 80]) {
    context = {...context, frame};
    memoCalls = 0;
    const inkHtml = renderToStaticMarkup(React.createElement(InkCalligraphyImpact, {text: '此为义', sealText: '忠', fromFrame: 20, toFrame: 60}));
    callsPerFrame.push(memoCalls);
    if (frame === 40) assert.ok(inkHtml.includes('此为义'));
    const cardHtml = renderToStaticMarkup(
      React.createElement(MilestoneCard, {
        spec: {
          id: 'm1',
          fromFrame: 1,
          toFrame: 90,
          headline: '奖学金',
          badge: '旧日荣誉',
          subtitle: '测试',
          variant: 'artifact-banner',
        },
      })
    );
    assert.ok(cardHtml.includes('旧日荣誉'));
  }
  assert.deepEqual(callsPerFrame, [1, 1, 1], 'Hook count before/during/after entrance window must remain constant');
});
