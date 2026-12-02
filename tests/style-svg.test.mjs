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
  ['print/moves', ['PressRollerPrint']],
  ['guofeng/moves', ['ScrollUnroll', 'DryBrushConnector']],
  ['sketch/moves', ['CrossHatch', 'NotebookPageTurn']],
  ['sand/moves', ['PalmSweep', 'SandPour', 'SandBlow']],
  ['chalkboard/moves', ['WriteWipeRewrite']],
  ['sketch/penStroke', ['PenPath', 'PenText']],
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
                  turnEnd: i ? 200 : 100,
                })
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
          if (['sketch-mm-grid', 'sand-sweep-light', 'sand-grain-pattern', 'chalk-wipe-blur'].includes(ref)) continue;
          assert.ok(local.includes(ref), name + ' unresolved local reference ' + ref);
        }
      }
      if (['PressRollerPrint', 'ScrollUnroll', 'NotebookPageTurn'].includes(name)) {
        const rects = $('clipPath rect')
          .toArray()
          .map((el) => el.attribs);
        assert.notDeepEqual(rects[0], rects[1], name);
      }
      film.frame = 80;
      pair();
      film.frame = 50;
      assert.equal(pair(), markup, name);
    }
  });
}

test('pen and brush masks contain axial and diagonal strokes at displaced origins', () => {
  for (const [entry, name] of [
    ['sketch/penStroke', 'PenPath'],
    ['guofeng/moves', 'DryBrushConnector'],
  ]) {
    const {components, render} = styleFixture(entry + '.tsx', {frame: 110});
    for (const [dx, dy] of [
      [240, 0],
      [0, 240],
      [-180, 240],
    ]) {
      const x = 420,
        y = 760;
      const d = `M${x} ${y}l${dx} ${dy}`;
      const $ = parse(
        render(h('svg', {}, h(components[name], {...props, d, strokeWidth: 10, length: Math.hypot(dx, dy)})))
      );
      const mask = $('mask');
      assert.equal(mask.attr('maskUnits'), 'userSpaceOnUse');
      const [mx, my, w, hgt] = ['x', 'y', 'width', 'height'].map((attr) => Number(mask.attr(attr)));
      const radius = Number(mask.find('path').attr('stroke-width')) / 2;
      assert.ok(mx <= Math.min(x, x + dx) - radius && mx + w >= Math.max(x, x + dx) + radius);
      assert.ok(my <= Math.min(y, y + dy) - radius && my + hgt >= Math.max(y, y + dy) + radius);
      if (name === 'DryBrushConnector') {
        const transforms = $('g[mask] g')
          .toArray()
          .map((el) => el.attribs.transform);
        assert.equal(new Set(transforms).size, 4);
        for (const transform of transforms) {
          const [nx, ny] = transform.match(/[-.\d]+/g).map(Number);
          assert.ok(Math.abs(nx * dx + ny * dy) < 2);
        }
      }
    }
  }
});

test('single-path reveals normalize approximate lengths and leave only decorative ink dashes at completion', () => {
  for (const [entry, name, d, length] of [
    [
      'sand/sandStroke',
      'FingerTracePath',
      'M580 250L1340 250L1012 560L1012 615L1280 790L640 790L908 615L908 560Z',
      2850,
    ],
    ['sketch/penStroke', 'PenPath', 'M1460 320L420 320L340 380L420 440L1460 440', 2240],
  ]) {
    const {components, film, render} = styleFixture(entry + '.tsx');
    for (const dashed of name === 'PenPath' ? [true, false] : [false]) {
      for (const compound of [true, false]) {
        for (const frame of [50, 100]) {
          film.frame = frame;
          const $ = parse(
            render(
              h(
                'svg',
                {},
                h(components[name], {...props, startFrame: 0, d: compound ? d + 'M0 0L100 100' : d, length, dashed})
              )
            )
          );
          const reveal = dashed ? $('mask path') : $('path');
          assert.equal(reveal.length, name === 'PenPath' ? 1 : 3);
          for (const path of reveal.toArray()) {
            const a = path.attribs;
            const dash = compound ? length + 20 : 1;
            assert.equal(a['stroke-dasharray'], frame === 100 ? undefined : String(dash));
            assert.equal(a['stroke-dashoffset'], frame === 100 ? undefined : String(dash / 2));
            if (frame < 100) assert.equal(a.pathLength, compound ? undefined : '1');
          }
          if (dashed) assert.equal($('path[mask]').attr('stroke-dasharray'), '12 10');
        }
      }
    }
  }
});

test('Chromium paints independent roller clips, axial masks and the completed sand closing edge', async (t) => {
  const {stylePixels} = await import('./fixtures/style-render.mjs');
  const paint = await stylePixels(t, 480, 240);
  const rollers = styleFixture('print/moves.tsx', {frame: 50});
  const roller = (direction) =>
    h(
      rollers.components.PressRollerPrint,
      {...props, startFrame: 0, direction},
      h('rect', {x: 10, y: 10, width: 200, height: 100, fill: 'red'})
    );
  const pair = () =>
    rollers.render(
      h('svg', {width: 480, height: 240}, roller('down'), h('g', {transform: 'translate(240 0)'}, roller('right')))
    );
  const first = await paint(pair());
  assert.deepEqual(first.at(170, 25), [255, 0, 0]);
  assert.deepEqual(first.at(410, 25), [255, 255, 255]);
  assert.deepEqual(first.at(275, 85), [255, 0, 0]);
  rollers.film.frame = 95;
  assert.deepEqual((await paint(pair())).at(410, 25), [255, 0, 0]);
  rollers.film.frame = 50;
  assert.deepEqual((await paint(pair())).bytes, first.bytes);

  const pen = styleFixture('sketch/penStroke.tsx', {frame: 645});
  const brush = styleFixture('guofeng/moves.tsx', {frame: 780});
  const ink = await paint(
    pen.render(
      h(
        'svg',
        {width: 480, height: 240},
        h(
          'g',
          {transform: 'translate(-400 -720)'},
          h(pen.components.PenPath, {
            ...props,
            d: 'M420 760L1880 760',
            length: 1460,
            strokeWidth: 4,
            startFrame: 602,
            endFrame: 645,
          })
        ),
        h(
          'g',
          {transform: 'translate(-2400 -220)'},
          h(brush.components.DryBrushConnector, {
            ...props,
            d: 'M2710 250L2710 730',
            length: 490,
            strokeWidth: 10,
            startFrame: 720,
            endFrame: 765,
          })
        )
      )
    )
  );
  assert.ok(ink.at(25, 40)[0] < 180);
  assert.deepEqual(ink.at(37, 40), [255, 255, 255]);
  for (let y = 50; y < 192; y++) assert.ok([307, 308, 309, 310, 311, 312, 313].some((x) => ink.at(x, y)[0] < 175));

  for (const [fixture, name, d, length, viewBox] of [
    [
      styleFixture('sand/sandStroke.tsx'),
      'FingerTracePath',
      'M580 250L1340 250L1012 560L1012 615L1280 790L640 790L908 615L908 560Z',
      2850,
      '550 210 840 620',
    ],
    [pen, 'PenPath', 'M1460 320L420 320L340 380L420 440L1460 440', 2240, '320 300 1180 180'],
  ]) {
    const draw = (frame) => {
      fixture.film.frame = frame;
      return fixture.render(
        h('svg', {width: 480, height: 240, viewBox}, h(fixture.components[name], {...props, d, length, dashed: false}))
      );
    };
    const full = draw(100);
    const reference = full.replace(/ stroke-dash(?:array|offset)="[^"]*"/g, '');
    const pixels = (await paint(reference)).bytes;
    assert.ok(pixels.some((v) => v < 190));
    assert.deepEqual((await paint(full)).bytes, pixels);
    assert.notDeepEqual((await paint(draw(50))).bytes, pixels);
  }
});
