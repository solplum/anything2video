import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {writeSrt} from '../scripts/lib/render.mjs';
import {checkSrt} from '../scripts/lib/check.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const subs = [
  {from: 1, to: 1, text: 'a', chars: [1]},
  {from: 27, to: 98, text: 'b', chars: [27]},
];
const timeline = {
  fps: 30,
  totalFrames: 100,
  beats: [{id: 'B', from: 1, to: 100, sentenceStartIdx: 0, sentenceCount: 1}],
  sentences: [{id: 'S', beatId: 'B', from: 1, to: 100, text: 'ab', subs}],
};

test('SRT carries independent inclusive start and exclusive end boundaries', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timing-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const out = path.join(dir, 'film.srt');
  writeSrt(timeline, out);
  const srt = fs.readFileSync(out, 'utf8');
  assert.equal(srt, '1\n00:00:00,000 --> 00:00:00,033\na\n\n2\n00:00:00,867 --> 00:00:03,267\nb\n');
  checkSrt(srt.replaceAll('\n', '\r\n'), timeline);
  for (const bad of [
    srt.replace(',267', ',233'),
    srt.replace(',867', ',900'),
    srt.replace('\na\n', '\nc\n'),
    srt.replace('\n2\n', '\n1\n'),
    srt.split('\n\n').reverse().join('\n\n'),
    srt.split('\n\n')[0],
    srt + '\n' + srt,
  ])
    assert.throws(() => checkSrt(bad, timeline), /SRT cue/);
});

test('FilmView provides the authored frame, physical elapsed time and resolved drawing data', async () => {
  let physical = 0;
  const react = templateRequire('react');
  const overrides = {
    react: {...react, useMemo: (f) => f()},
    remotion: {
      ...templateRequire('remotion'),
      useCurrentFrame: () => physical,
      useVideoConfig: () => ({fps: 30, width: 1920, height: 1080}),
    },
  };
  const {defineFilm} = loadTemplate('core/film.tsx', overrides);
  const stroke = loadTemplate('core/strokes.ts');
  const {resolveProps, FilmView} = defineFilm({
    style: 'example',
    slug: 'example',
    defaultTimeline: timeline,
    defaultScript: {},
    buildManifest() {},
    collectHanziChars: () => ['天'],
    Component: () => null,
  });
  const original = globalThis.fetch;
  let props;
  try {
    globalThis.fetch = async () => Response.json(templateRequire('hanzi-writer-data/天.json'));
    props = await resolveProps();
  } finally {
    globalThis.fetch = original;
  }
  for (const [r, expected] of [
    [0, 'a'],
    [25, null],
    [26, 'b'],
    [97, 'b'],
    [98, null],
    [99, null],
  ]) {
    physical = r;
    const ctx = FilmView(props).props.value;
    assert.equal(ctx.frame, r + 1);
    assert.equal(ctx.t, r / 30);
    assert.equal(ctx.time.cueAt(ctx.frame)?.text ?? null, expected);
    if (r === 99) assert.equal(ctx.time.beat('B').progress(ctx.frame), 1);
    assert.equal(
      stroke.layoutStrokeLine('天', {x: 0, y: 0, size: 100, hanziData: ctx.hanziData}).items[0].hanzi.strokes.length,
      4
    );
  }
});

test('CRT shutdown shows the bright dot one frame before the only dim dot', () => {
  let f = 99;
  const react = templateRequire('react');
  const {CrtMonitorStage} = loadTemplate('styles/glass-product/terminal/crtMonitor.tsx', {
    react: {...react, useContext: () => ({frame: f, timeline})},
  });
  const render = templateRequire('react-dom/server').renderToStaticMarkup;
  for (const [frame, powerOffStart, opacity] of [
    [98, 86, '0.96'],
    [99, 86, '0.96'],
    [100, 86, '0.15'],
    [100, 100, '0.15'],
  ]) {
    f = frame;
    const markup = render(react.createElement(CrtMonitorStage, {powerOffStart}));
    assert.ok(markup.includes(`background-color:#ffffff;opacity:${opacity};box-shadow:`));
  }
});
