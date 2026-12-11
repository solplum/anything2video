import test from 'node:test';
import assert from 'node:assert/strict';
import {checkReadability} from '../scripts/lib/check.mjs';
import {loadTemplate} from './fixtures/load-template.mjs';
import {h, parse, styleFixture} from './fixtures/style-render.mjs';

const {worldToScreen, screenToWorld, ManifestBuilder} = loadTemplate('core/index.ts');
const meta = {style: 'probe', slug: 'probe', durationInFrames: 120};

test('kinetic bounds use the original anchor for all alignments and reach the readability gate', () => {
  const {registerKineticBlock} = loadTemplate('styles/kinetic-type/actors.tsx');
  for (const [x, y, align, expected, safe] of [
    [-50, 900, 'left', [-50, 844, 52, 956], false],
    [1930, 0, 'right', [1828, -56, 1930, 56], false],
    [300, 400, 'center', [249, 344, 351, 456], true],
  ]) {
    const builder = new ManifestBuilder();
    registerKineticBlock(builder, {
      id: 'k',
      text: '字',
      fromFrame: 1,
      writeEndFrame: 8,
      toFrame: 120,
      fontSize: 100,
      x,
      y,
      align,
    });
    const {texts} = builder.build(meta);
    assert.deepEqual(texts[0].box, expected);
    assert.equal(checkReadability(texts).passed, safe);
  }
});

for (const [entry, name] of [
  ['chalkboard/chalkStroke', 'emitChalkLineEvents'],
  ['cel-cartoon/typography', 'emitCelTextEvents'],
  ['guofeng/brushStroke', 'emitBrushLineEvents'],
  ['paper-collage/typography', 'emitCollageTextEvents'],
  ['paper-collage/print/typography', 'emitWoodcutTextEvents'],
  ['glass-product/terminal/moves', 'emitCrtTextEvents'],
  ['sketch-plotter/typography', 'emitPlotterTextEvents'],
]) {
  test(name + ' encloses all four corners under rotation', () => {
    const emit = loadTemplate('styles/' + entry + '.tsx')[name];
    function block(x, y, cam) {
      const builder = new ManifestBuilder();
      emit(builder, {id: 'g', text: 'A', size: 100, x, y, width: 100, height: 100,
        box: [x, y, x + 100, y + 100], startFrame: 1, endFrame: 8, toFrame: 120, cam});
      return builder.build(meta).texts[0];
    }
    const [, , w, height] = block(0, 0).box;
    for (const rot of [0, 30, -30, 90]) {
      const cam = {cx: 200, cy: -20, zoom: 1, rot};
      const [x, y] = screenToWorld(10.3, 380.3, cam);
      const result = block(x, y, cam);
      const points = [
        [0, 0],
        [0, height],
        [w, 0],
        [w, height],
      ].map(([dx, dy]) => worldToScreen(x + dx, y + dy, cam));
      const xs = points.map(([a]) => a),
        ys = points.map(([, b]) => b);
      assert.deepEqual(result.box, [
        Math.floor(Math.min(...xs)),
        Math.floor(Math.min(...ys)),
        Math.ceil(Math.max(...xs)),
        Math.ceil(Math.max(...ys)),
      ]);
      assert.equal(checkReadability([result]).passed, rot <= 0);
    }
  });
}

test('CRT border and camera layer cancel at the screen origin', () => {
  const {components, render} = styleFixture('glass-product/terminal/crtMonitor.tsx');
  const $ = parse(render(h(components.CrtMonitorStage, {}, h('span', {id: 'mark'}))));
  const layer = $('#mark').parent();
  const glass = layer.parent().attr('style');
  const offset = (style, property) => Number(RegExp('(?:^|;)' + property + ':(-?\\d+)px').exec(style)[1]);
  for (const axis of ['left', 'top'])
    assert.equal(offset(glass, axis) + offset(glass, 'border') + offset(layer.attr('style'), axis), 0);
});

test('plotter text projects its full source box into portrait coordinates', () => {
  const {emitPlotterTextEvents} = loadTemplate('styles/sketch-plotter/typography.tsx');
  const builder = new ManifestBuilder();
  emitPlotterTextEvents(builder, {id: 'point', text: '点', size: 80, startFrame: 1,
    endFrame: 20, toFrame: 120, box: [400, 900, 500, 1000], screenWidth: 1080,
    screenHeight: 1920, cam: {cx: 450, cy: 950, zoom: 2, rot: 90}});
  const {texts} = builder.build(meta);
  assert.deepEqual(texts[0].box, [440, 860, 640, 1060]);
  assert.equal(texts[0].fontSize, 160);
  assert.ok(checkReadability(texts, 30, 120, '9:16').passed);
  assert.equal(checkReadability(texts, 30, 120, '16:9').passed, false);
});

test('GlassSpaceStage preserves native 9:16 safeBottom and camera origin unless stageSize is passed', () => {
  const {components, render} = styleFixture('glass-product/stage.tsx', {
    frame: 10,
    width: 1080,
    height: 1920,
    safeBottom: 1600,
  });
  const htmlNative = render(h(components.GlassSpaceStage, {}, h('div', {id: 'child'})));
  assert.match(htmlNative, /height:1600px/);
  const htmlScaled = render(
    h(components.GlassSpaceStage, {stageSize: {width: 1920, height: 1080, safeBottom: 910}}, h('div', {id: 'child'})),
  );
  assert.match(htmlScaled, /height:910px/);
});

test('pixel-rpg evalHitstopTime stays monotonic across back-to-back hits and PixelSpriteActor locks knockback direction', () => {
  const {evalHitstopTime} = loadTemplate('styles/pixel-rpg/moves.tsx');
  let prev = -Infinity;
  let holdsSeen = 0;
  for (let f = 1; f <= 30; f++) {
    const res = evalHitstopTime(f, [10, 14], 4, 8);
    assert.ok(res.actorFrame >= prev, `non-monotonic actorFrame at f=${f}: ${prev} -> ${res.actorFrame}`);
    prev = res.actorFrame;
    if (res.inHitstop) holdsSeen++;
  }
  assert.equal(holdsSeen, 8);

  const waypoints = [
    {frame: 1, cell: [1, 2]},
    {frame: 20, cell: [2, 2]},
    {frame: 22, cell: [2, 2]},
    {frame: 30, cell: [1, 2]},
  ];
  const grid = {x: 0, y: 0, pixel: 6};
  const leftAt = (f) => {
    const {components, render} = styleFixture('pixel-rpg/moves.tsx', {frame: f, width: 1920, height: 1080, safeBottom: 910});
    const $ = parse(render(h(components.PixelSpriteActor, {grid, waypoints, hitFrames: [20], hitHoldFrames: 4})));
    const spriteStyle = $('svg[aria-label="Pixel sprite"]').attr('style');
    return Number(/left:(-?\d+)px/.exec(spriteStyle)[1]);
  };
  // During post-hit knockback (f25, f26), hero reverses toward [1,2] at f23+ yet knockback stays leftward (<= 192 base x)
  assert.ok(leftAt(25) <= 192 && leftAt(26) <= 192, `expected locked leftward knockback, got f25=${leftAt(25)}, f26=${leftAt(26)}`);
});
