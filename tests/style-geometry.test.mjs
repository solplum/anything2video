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
  ['woodcut-print/typography', 'emitWoodcutTextEvents'],
  ['retro-crt/moves', 'emitCrtTextEvents'],
  ['sand/sandStroke', 'emitSandLineEvents'],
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
  const {components, render} = styleFixture('retro-crt/crtMonitor.tsx');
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
