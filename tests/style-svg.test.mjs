import test from 'node:test';
import assert from 'node:assert/strict';
import {React, h, parse, styleFixture} from './fixtures/style-render.mjs';
import {templateRequire} from './fixtures/load-template.mjs';

const water = templateRequire('hanzi-writer-data/水.json');
const props = {
  x: 10,
  y: 10,
  width: 200,
  height: 100,
  id: 'repeat',
  seed: 10,
  size: 40,
  text: '水',
  startFrame: 1,
  endFrame: 100,
  openStart: 1,
  openEnd: 100,
  turnStart: 1,
  turnEnd: 100,
  wrongText: 'A',
  rightText: 'B',
  wrongStart: 1,
  wrongEnd: 10,
  wipeStart: 15,
  wipeEnd: 90,
  rewriteStart: 91,
  rewriteEnd: 99,
  d: 'M10 10L210 110',
  length: 224,
  dashed: true,
};

for (const [entry, names] of [
  ['woodcut-print/moves', ['CarvedBlockReveal', 'InkBrayerWipe']],
  ['guofeng/moves', ['ScrollUnroll', 'DryBrushConnector']],
  ['sand/moves', ['PalmSweep', 'SandPour', 'SandBlow']],
  ['chalkboard/moves', ['WriteWipeRewrite']],
  ['guofeng/brushStroke', ['InkBrushText']],
  ['sand/sandStroke', ['FingerTraceText']],
  ['chalkboard/chalkStroke', ['ChalkText']],
]) {
  test(entry + ' keeps mounted instances and local references independent', () => {
    let calls = 0;
    const {components, film, render} = styleFixture(
      entry + '.tsx',
      {hanziData: {水: water}},
      {
        useId: () => {
          calls++;
          return React.useId();
        },
      }
    );
    for (const name of names) {
      function pair() {
        return render(
          h(
            'svg',
            {},
            ...[0, 1].map((i) =>
              h(
                'g',
                {key: i, 'data-instance': i},
                h(components[name], {
                  ...props,
                  direction: i ? 'right' : 'down',
                  openEnd: i ? 200 : 100,
                  endFrame: i ? 200 : 100,
                }, name === 'InkBrayerWipe' ? h('rect', {x: 10, y: 10, width: 200, height: 100}) : undefined)
              )
            )
          )
        );
      }
      film.frame = 0;
      calls = 0;
      pair();
      assert.ok(calls >= 2, name + ' must allocate IDs before activation');
      film.frame = 50;
      const markup = pair();
      const $ = parse(markup);
      const ids = $('defs [id]')
        .toArray()
        .map((el) => el.attribs.id);
      assert.ok(ids.length >= 2, name);
      assert.equal(new Set(ids).size, ids.length, name);
      for (const group of $('[data-instance]').toArray()) {
        const local = $(group)
          .find('defs [id]')
          .toArray()
          .map((el) => el.attribs.id);
        for (const [, ref] of $(group)
          .html()
          .matchAll(/url\(#([^)]+)\)/g)) {
          if (['sand-sweep-light', 'sand-grain-pattern', 'chalk-wipe-blur'].includes(ref)) continue;
          assert.ok(local.includes(ref), name + ' unresolved local reference ' + ref);
        }
      }
      if (name === 'ScrollUnroll' || name === 'InkBrayerWipe') {
        const rects = $('clipPath rect')
          .toArray()
          .map((el) => el.attribs);
        assert.notDeepEqual(rects[0], rects[1], name);
      }
      if (name === 'CarvedBlockReveal') {
        const clips = $('clipPath path').toArray();
        assert.notEqual(clips[0].attribs.d, clips[1].attribs.d);
      }
      film.frame = 80;
      pair();
      film.frame = 50;
      assert.equal(pair(), markup, name);
    }
  });
}

test('brush masks contain axial and diagonal strokes at displaced origins', () => {
  const {components, render} = styleFixture('guofeng/moves.tsx', {frame: 110});
  for (const [dx, dy] of [[240, 0], [0, 240], [-180, 240]]) {
    const x = 420, y = 760;
    const d = `M${x} ${y}l${dx} ${dy}`;
    const $ = parse(render(h('svg', {}, h(components.DryBrushConnector,
      {...props, d, strokeWidth: 10, length: Math.hypot(dx, dy)}))));
    const mask = $('mask');
    assert.equal(mask.attr('maskUnits'), 'userSpaceOnUse');
    const [mx, my, w, height] = ['x', 'y', 'width', 'height'].map((attr) => Number(mask.attr(attr)));
    const radius = Number(mask.find('path').attr('stroke-width')) / 2;
    assert.ok(mx <= Math.min(x, x + dx) - radius && mx + w >= Math.max(x, x + dx) + radius);
    assert.ok(my <= Math.min(y, y + dy) - radius && my + height >= Math.max(y, y + dy) + radius);
    const transforms = $('g[mask] g').toArray().map((el) => el.attribs.transform);
    assert.equal(new Set(transforms).size, 4);
    for (const transform of transforms) {
      const [nx, ny] = transform.match(/[-.\d]+/g).map(Number);
      assert.ok(Math.abs(nx * dx + ny * dy) < 2);
    }
  }
});

test('sand path reveals normalize approximate lengths and finish without a dash mask', () => {
  const {components, film, render} = styleFixture('sand/sandStroke.tsx');
  const outline = 'M580 250L1340 250L1012 560L1012 615L1280 790L640 790L908 615L908 560Z';
  const length = 2850;
  for (const compound of [true, false]) {
    for (const frame of [50, 100]) {
      film.frame = frame;
      const d = compound ? outline + 'M0 0L100 100' : outline;
      const $ = parse(render(h('svg', {}, h(components.FingerTracePath, {...props, startFrame: 0, d, length}))));
      const paths = $('path').toArray();
      assert.equal(paths.length, 3);
      for (const {attribs} of paths) {
        const dash = compound ? length + 20 : 1;
        assert.equal(attribs['stroke-dasharray'], frame === 100 ? undefined : String(dash));
        assert.equal(attribs['stroke-dashoffset'], frame === 100 ? undefined : String(dash / 2));
        if (frame < 100) assert.equal(attribs.pathLength, compound ? undefined : '1');
      }
    }
  }
});

test('Chromium paints independent woodcut clips, plotter and brush strokes, and the completed sand edge', async (t) => {
  const {stylePixels} = await import('./fixtures/style-render.mjs');
  const paint = await stylePixels(t, 480, 240);
  const wood = styleFixture('woodcut-print/moves.tsx', {frame: 50});
  const carve = (x, endFrame) => h(wood.components.CarvedBlockReveal,
    {...props, x, startFrame: 0, endFrame, cuts: 0, d: 'M0 0H200V100H0Z', ink: '#ff0000'});
  const pair = () => wood.render(h('svg', {width: 480, height: 240}, carve(10, 100), carve(250, 200)));
  const first = await paint(pair());
  assert.deepEqual(first.at(85, 30), [255, 0, 0]);
  assert.deepEqual(first.at(285, 30), [255, 0, 0]);
  assert.ok(first.at(325, 30)[1] > 200);
  wood.film.frame = 110;
  assert.deepEqual((await paint(pair())).at(325, 30), [255, 0, 0]);
  wood.film.frame = 50;
  assert.deepEqual((await paint(pair())).bytes, first.bytes);

  const pen = styleFixture('sketch-plotter/moves.tsx', {frame: 645});
  const brush = styleFixture('guofeng/moves.tsx', {frame: 780});
  const ink = await paint(pen.render(
    h('svg', {width: 480, height: 240},
      h(pen.components.PlotterPathDraw, {
        points: [[20, 40], [170, 40], [200, 60]], stroke: '#111111', strokeWidth: 4, startFrame: 600, endFrame: 645,
      }),
      h('g', {transform: 'translate(-2400 -220)'},
        h(brush.components.DryBrushConnector, {
          ...props, d: 'M2710 250L2710 730', length: 490, strokeWidth: 10, startFrame: 720, endFrame: 765,
        })
      )
    )
  ));
  assert.ok(ink.at(25, 40)[0] < 180);
  assert.deepEqual(ink.at(37, 45), [255, 255, 255]);
  for (let y = 50; y < 192; y++) assert.ok([307, 308, 309, 310, 311, 312, 313].some((x) => ink.at(x, y)[0] < 175));

  const sand = styleFixture('sand/sandStroke.tsx');
  const draw = (frame) => {
    sand.film.frame = frame;
    return sand.render(h('svg', {width: 480, height: 240, viewBox: '550 210 840 620'},
      h(sand.components.FingerTracePath, {
        ...props, d: 'M580 250L1340 250L1012 560L1012 615L1280 790L640 790L908 615L908 560Z',
        length: 2850, dashed: false,
      })
    ));
  };
  const full = draw(100);
  const reference = full.replace(/ stroke-dash(?:array|offset)="[^"]*"/g, '');
  const pixels = (await paint(reference)).bytes;
  assert.ok(pixels.some((v) => v < 190));
  assert.deepEqual((await paint(full)).bytes, pixels);
  assert.notDeepEqual((await paint(draw(50))).bytes, pixels);
});
