import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';
import {h, parse, styleFixture} from './fixtures/style-render.mjs';

const {layoutStrokeLine} = loadTemplate('core/strokes.ts');
const {handwritingSchedule} = loadTemplate('styles/handwriting.ts');
const data = Object.fromEntries(
  Array.from('水钟何', (ch) => [ch, templateRequire('hanzi-writer-data/' + ch + '.json')])
);
const styles = [
  ['sand/sandStroke', 'FingerTraceText'],
  ['chalkboard/chalkStroke', 'ChalkText'],
  ['guofeng/brushStroke', 'InkBrushText'],
  ['sketch-plotter/typography', 'PlotterStrokeLine'],
];

for (const [entry, name] of styles) {
  test(name + ' paints complete glyphs in one or two authored frames, including after seeking', () => {
    const {components, film, render} = styleFixture(entry + '.tsx', {hanziData: data});
    for (const endFrame of [48, 49]) {
      const props = {text: '水钟', x: 20, y: 30, size: 80, startFrame: 48, endFrame};
      const draw = (f) => {
        film.frame = f;
        return render(h('svg', {}, h(components[name], props)));
      };
      const complete = draw(endFrame);
      const plotter = name === 'PlotterStrokeLine';
      const painted = parse(complete)(plotter ? 'path' : 'path[fill]')
        .toArray()
        .filter((el) => el.attribs.fill !== 'none')
        .map((el) => el.attribs.d);
      const items = layoutStrokeLine(props.text, {...props, hanziData: data}).items;
      const expected = plotter
        ? items.flatMap(({hanzi}) => hanzi.strokes.map(({medianPath}) => medianPath))
        : [...data.水.strokes, ...data.钟.strokes];
      assert.deepEqual(painted, expected);
      assert.equal(parse(draw(47))('path').length, 0);
      assert.equal(draw(endFrame), complete);
    }
  });

  test(name + ' follows stroke counts, Hershey path counts and whitespace in reading order', () => {
    const {components, film, render} = styleFixture(entry + '.tsx', {hanziData: data});
    const vertical = name === 'InkBrushText';
    const text = vertical ? '水钟\n A何' : '水钟 A何';
    const props = {
      text,
      x: 80,
      y: 90,
      size: 72,
      startFrame: 48,
      endFrame: 94,
      orientation: vertical ? 'vertical-rl' : 'horizontal',
      hersheyFont: 'scriptc',
      showDust: false,
      showNib: false,
    };
    const items = layoutStrokeLine(text.replace('\n', ''), {...props, hanziData: data}).items;
    const weights = items.map(
      (it) => it.hanzi?.strokes.length ?? (it.char === ' ' ? 0.25 : Math.max(0.8, it.hershey.paths.length * 0.7))
    );
    const total = weights.reduce((a, b) => a + b, 0);
    const windows = handwritingSchedule(items, 48, 94);
    const seen = new Map();
    for (let frame = 48; frame <= 94; frame++) {
      film.frame = frame;
      const $ = parse(render(h('svg', {}, h(components[name], props))));
      const paths = $(name === 'PlotterStrokeLine' ? 'path' : 'path[stroke], path[fill]')
        .toArray()
        .map((el) => el.attribs.d);
      for (const item of items) {
        const drawn = item.hanzi
          ? [item.hanzi.strokes[0].outlinePath, item.hanzi.strokes[0].medianPath]
          : item.hershey.paths;
        if (!seen.has(item.char) && drawn.some((d) => paths.includes(d))) seen.set(item.char, frame);
      }
    }
    let used = 0;
    for (const [i, item] of items.entries()) {
      const expected = Math.floor(48 + (46 * used) / total) + 1;
      if (item.char !== ' ') assert.equal(seen.get(item.char), expected, item.char);
      assert.equal(windows[i].onset, expected);
      used += weights[i];
    }
    assert.equal(seen.has(' '), false);
  });
}

test('the second sand glyph in 水钟 begins on authored frame 63', () => {
  const items = layoutStrokeLine('水钟', {x: 0, y: 0, size: 100, hanziData: data}).items;
  assert.deepEqual(
    handwritingSchedule(items, 48, 94).map((c) => c.onset),
    [49, 63]
  );
});

test('film metadata loads declared and decorative glyphs once and emits sounds on the first frame with ink', async (t) => {
  const {defineFilm} = loadTemplate('core/film.tsx');
  const requested = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    const glyph = decodeURIComponent(String(url)).split('/').pop().replace('.json', '');
    requested.push(glyph);
    return Response.json(templateRequire('hanzi-writer-data/' + glyph + '.json'));
  });
  const timeline = {fps: 30, totalFrames: 120, beats: [], sentences: []};
  const names = ['emitSandLineEvents', 'emitChalkLineEvents', 'emitBrushLineEvents', 'emitPlotterLineEvents'];
  for (const [i, [entry, name]] of styles.entries()) {
    const emit = loadTemplate('styles/' + entry + '.tsx')[names[i]];
    const vertical = name === 'InkBrushText';
    const text = vertical ? '水钟\n A何' : '水钟 A何';
    const line = {
      id: 'line',
      text,
      x: 100,
      y: 100,
      size: 80,
      startFrame: 48,
      endFrame: 94,
      toFrame: 120,
      orientation: vertical ? 'vertical-rl' : 'horizontal',
      hersheyFont: 'scriptc',
      registerText: false,
    };
    const {resolveProps} = defineFilm({
      style: name,
      slug: 'test',
      defaultScript: {},
      defaultTimeline: timeline,
      buildManifest: ({manifest}) => emit(manifest, line),
      collectHanziChars: () => ['水', '水', '明'],
      Component: () => null,
    });
    const result = await resolveProps();
    assert.deepEqual(Object.keys(result.hanziData).sort(), ['明', '水', '钟', '何'].sort());
    assert.equal(result.manifest.texts.length, name === 'PlotterStrokeLine' ? 1 : 0);
    const items = layoutStrokeLine(text.replace('\n', ''), {...line, hanziData: result.hanziData}).items;
    const expected = handwritingSchedule(items, 48, 94)
      .filter(({item}) => item.char.trim())
      .map((c) => c.onset);
    assert.deepEqual(
      result.manifest.events.filter((e) => e.type !== 'chalk_tap').map((e) => e.frame),
      expected
    );
    assert.deepEqual(
      result.manifest.events.filter((e) => e.type === 'chalk_tap').map((e) => e.frame),
      name === 'ChalkText' ? [94] : []
    );
  }
  assert.deepEqual(requested.sort(), ['明', '水', '钟', '何'].sort());
});
