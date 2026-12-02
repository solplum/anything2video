import test from 'node:test';
import assert from 'node:assert/strict';
import {React, h, parse, styleFixture} from './fixtures/style-render.mjs';
import {loadTemplate} from './fixtures/load-template.mjs';

const props = {x: 20, y: 30, width: 200, height: 100, text: 'Title', size: 60, startFrame: 10, endFrame: 30};
test('far backdrop and authored world-sized sibling share the far-camera origin on pan', () => {
  const {components, render} = styleFixture('paper-collage/stage.tsx');
  const farLayer = h('svg', {width: 11600, height: 1400}, h('circle', {cx: 900, cy: 400, r: 80}));
  for (const cx of [960, 1160]) {
    const $ = parse(
      render(
        h(components.LayeredParallaxStage, {
          cam: {cx, cy: 540, zoom: 1},
          worldWidth: 11600,
          worldHeight: 1400,
          farLayer,
        })
      )
    );
    const slot = $('circle[r="80"]').parent().parent();
    assert.match(slot.attr('style'), /position:absolute;left:0;top:0/);
    assert.match(slot.prev().attr('style'), /position:absolute;left:0;top:0/);
    assert.match(
      slot.parent().attr('style'),
      new RegExp('translate\\(-' + (cx === 960 ? 960 : 1090) + '\\.00px, -540\\.00px\\)')
    );
  }
});

test('palette tokens and their resolved values agree and custom paper uses foreground contrast', () => {
  const {components, render} = styleFixture('paper-collage/typography.tsx');
  const {COLLAGE_COLORS: c} = loadTemplate('styles/paper-collage/palette.ts');
  const colors = (paper, textColor) => {
    const $ = parse(render(h(components.CutoutHeadline, {...props, paper, textColor})));
    return [$('polygon').last().attr('fill'), /;color:([^;]+)/.exec($('div').last().attr('style'))[1]];
  };
  for (const token of ['espresso', 'terracotta', 'prussian', 'sage', 'cream', 'newsprint', 'ochre']) {
    assert.deepEqual(colors(token), colors(c[token]));
    assert.notEqual(...colors(token));
  }
  assert.deepEqual(colors(c.espresso), [c.espresso, c.cream]);
  assert.deepEqual(colors('#00e000'), ['#00e000', '#18130e']);
  assert.deepEqual(colors('#102030'), ['#102030', '#ffffff']);
  assert.deepEqual(colors('var(--paper)', 'red'), ['var(--paper)', 'red']);
});

test('each collage geometry hook runs in the same order before, during and after backwards seeks', () => {
  for (const name of ['TornPaperCutout', 'PaperFoldFlip', 'HalftoneCollageBlock', 'CutoutHeadline']) {
    let calls = 0;
    const {components, film, render} = styleFixture(
      'paper-collage/index.ts',
      {},
      {
        useMemo: (...args) => {
          calls++;
          return React.useMemo(...args);
        },
      }
    );
    for (const frame of [2, 20, 45, 3]) {
      film.frame = frame;
      calls = 0;
      const markup = render(h(components[name], props));
      assert.equal(Boolean(markup), frame >= props.startFrame, name);
      assert.equal(calls, 1, name);
    }
  }
});

test('chalk band, flat kickers and broadsheet rules honor their style settings', () => {
  const {ChalkSubtitles} = loadTemplate('styles/chalkboard/ChalkSubtitles.tsx');
  const {theme} = ChalkSubtitles({}).props;
  assert.equal(theme.bandBg, '#0a140f');
  assert.match(theme.borderTop, /dashed/);

  const flat = styleFixture('flat/index.ts');
  for (const kickerTone of ['mustard', 'mint', 'cobalt']) {
    const $ = parse(flat.render(h(flat.components.FlatHeadline, {...props, kicker: 'kicker', kickerTone})));
    assert.ok(
      $('div')
        .eq(1)
        .attr('style')
        .includes(';color:' + (kickerTone === 'cobalt' ? '#ffffff' : flat.components.FLAT_COLORS.ink))
    );
  }
  const print = styleFixture('print/broadsheet.tsx');
  for (const end of [undefined, 1320]) {
    const $ = parse(
      print.render(
        h(print.components.BroadsheetStage, {worldHeight: 2100, columnRuleEndY: end, cam: {cx: 0, cy: 0, zoom: 1}})
      )
    );
    assert.deepEqual(
      $('line[y1="128"]')
        .toArray()
        .map((e) => Number(e.attribs.y2)),
      [end ?? 2036, end ?? 2036]
    );
  }
});

test('Chromium paints the far-layer circle at its projected position before and after a pan', async (t) => {
  const {stylePixels} = await import('./fixtures/style-render.mjs');
  const paint = await stylePixels(t, 400, 240);
  const {components, render} = styleFixture('paper-collage/stage.tsx');
  const farLayer = h('svg', {width: 11600, height: 1400}, h('circle', {cx: 200, cy: 120, r: 18, fill: '#00ff00'}));
  for (const cx of [960, 1060]) {
    const frame = await paint(
      render(
        h(components.LayeredParallaxStage, {
          cam: {cx, cy: 540, zoom: 1},
          worldWidth: 11600,
          worldHeight: 1400,
          farLayer,
        })
      )
    );
    const isGreen = ([r, g, b]) => g > r * 1.6 && g > b * 1.6;
    assert.ok(isGreen(frame.at(cx === 960 ? 200 : 135, 120)));
    assert.ok(!isGreen(frame.at(cx === 960 ? 135 : 200, 120)));
  }
});
