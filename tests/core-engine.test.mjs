import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {runInNewContext} from 'node:vm';
import path from 'node:path';
import {REPO_ROOT} from '../scripts/lib/catalog.mjs';

import {loadTemplate} from './fixtures/load-template.mjs';

test('core engine: time, camera, rand, and strokes behave deterministically and fail fast on missing data', async () => {
  const time = loadTemplate('core/time.ts');
  const camera = loadTemplate('core/camera.ts');
  const rand = loadTemplate('core/rand.ts');
  const strokes = loadTemplate('core/strokes.ts');
  const tl = {
    fps: 30,
    totalFrames: 120,
    beats: [
      {id: 'B01', intent: 'open', from: 1, to: 60, sentenceStartIdx: 0, sentenceCount: 1},
      {id: 'B02', intent: 'turn', from: 61, to: 120, sentenceStartIdx: 1, sentenceCount: 1},
    ],
    sentences: [
      {
        id: 'S01',
        beatId: 'B01',
        from: 10,
        to: 50,
        text: '为什么天空是蓝色的？',
        subs: [{from: 10, to: 50, text: '为什么天空是蓝色的？', chars: [10, 14, 18, 22, 26, 30, 34, 38, 42, 46]}],
      },
      {
        id: 'S02',
        beatId: 'B02',
        from: 70,
        to: 110,
        text: '因为瑞利散射。',
        subs: [{from: 70, to: 110, text: '因为瑞利散射。', chars: [70, 76, 82, 88, 94, 100, 106]}],
      },
    ],
  };

  const t = time.createTimeHelper(tl);
  assert.equal(t.beat('B01').from, 1);
  assert.equal(t.mark('天空'), 22);
  assert.equal(t.mark('瑞利散射', {beatId: 'B02'}), 82);
  assert.equal(t.markEnd('天空'), 29);
  assert.equal(t.charFrame(1, 2), 82);
  assert.equal(t.cueAt(25)?.text, '为什么天空是蓝色的？');
  assert.equal(t.cueAt(60), null);
  assert.throws(() => t.mark('不存在的词'), /mark phrase not found/);

  assert.ok(Math.abs(camera.zlerp(1, 4, 0.5) - 2) < 1e-6);
  assert.ok(camera.coverZoom(100) > 10);
  const cam = camera.cameraAt(50, [
    {frame: 0, cx: 0, cy: 0, zoom: 1},
    {frame: 100, cx: 200, cy: 100, zoom: 4, ease: 'linear'},
  ]);
  assert.equal(cam.cx, 100);
  assert.equal(cam.cy, 50);
  assert.ok(Math.abs(cam.zoom - 2) < 1e-6);
  const [sx, sy] = camera.worldToScreen(150, 70, cam);
  assert.equal(sx, 960 + 50 * 2);
  assert.equal(sy, 540 + 20 * 2);

  const s1 = rand.hashSeed('chalkboard', 42, 'sky');
  const s2 = rand.hashSeed('chalkboard', 42, 'sky');
  assert.equal(s1, s2);
  const rA = rand.mulberry32(s1);
  const rB = rand.mulberry32(s2);
  for (let i = 0; i < 10; i++) assert.equal(rA(), rB());

  const hwDir = path.join(REPO_ROOT, 'template/node_modules/hanzi-writer-data');
  const nodeLoader = async (ch) => {
    const fp = path.join(hwDir, `${ch}.json`);
    if (!fs.existsSync(fp)) throw new Error(`Missing hanzi-writer-data for "${ch}"`);
    return JSON.parse(fs.readFileSync(fp, 'utf8'));
  };

  const data = await strokes.loadHanziChars(['天', '空'], nodeLoader);
  const prep = strokes.prepareHanziGlyph('天', data['天']);
  assert.equal(prep.strokes.length, 4);
  assert.ok(prep.totalLength > 100);

  const glyphA = strokes.getHersheyGlyph('A');
  assert.ok(glyphA.paths.length >= 2);
  const glyphInf = strokes.getHersheyGlyph('∞');
  assert.equal(glyphInf.paths.length, 1);

  await assert.rejects(() => strokes.loadHanziChars(['𰻞'], nodeLoader), /Missing hanzi-writer-data/);
});

test('phrase occurrence order, shared onsets, supplementary code points and random-access gaps', () => {
  const {createTimeHelper} = loadTemplate('core/time.ts');
  const subs = [
    {from: 10, to: 11, text: '甲', chars: [10]},
    {from: 12, to: 59, text: '乙a𠮷bc', chars: [12, 12, 20, 40, 50]},
    {from: 60, to: 79, text: '车，走', chars: [62, 62, 73]},
    {from: 80, to: 80, text: '甲乙', chars: [80, 80]},
  ];
  const tl = {
    fps: 30,
    totalFrames: 90,
    beats: [{id: 'B', from: 1, to: 90, sentenceStartIdx: 0, sentenceCount: 1}],
    sentences: [{id: 'S', beatId: 'B', from: 10, to: 80, text: '甲乙a𠮷bc车，走甲乙', subs}],
  };
  const time = createTimeHelper(tl);
  assert.equal(time.mark('甲乙'), 10);
  assert.equal(time.markEnd('甲乙'), 19);
  assert.equal(time.mark('甲乙', {nth: 1}), 80);
  assert.equal(time.markEnd('甲乙', {nth: 1}), 80);
  assert.throws(() => time.mark('甲乙', {nth: 2}), /not found/);
  assert.throws(() => time.mark('甲乙', {nth: 0.5}), /nth/);
  assert.equal(time.mark('b'), 40);
  assert.equal(time.markEnd('𠮷b'), 49);
  assert.equal(time.markEnd('车'), 72);
  assert.throws(() => time.charFrame(0, 0.5), /charIdx/);
  assert.equal(time.cueAt(90), null);
  assert.equal(time.cueAt(80).text, '甲乙');
  for (const mutate of [
    (x) => (x.fps = 24),
    (x) => (x.totalFrames = 0),
    (x) => (x.totalFrames = 90.5),
    (x) => (x.beats[0].from = 91),
    (x) => (x.beats[0].to = 91),
    (x) => (x.sentences[0].from = 0),
    (x) => (x.sentences[0].subs[0].to = 12),
    (x) => x.sentences[0].subs[1].chars.splice(2, 1),
    (x) => (x.sentences[0].subs[0].chars[0] = 12),
    (x) => (x.sentences[0].subs[1].chars[3] = 19),
    (x) => (x.sentences[0].subs[1].chars[3] = 40.5),
  ]) {
    const changed = structuredClone(tl);
    mutate(changed);
    assert.throws(() => createTimeHelper(changed));
  }
});

test('spring damping and camera projections respect positive scales and unique keys', () => {
  const {springClosed} = loadTemplate('core/time.ts');
  for (const [w, z] of [
    [0, 1],
    [-1, 1],
    [Infinity, 1],
    [1, -1],
    [1, NaN],
  ])
    assert.throws(() => springClosed(1, w, z));
  assert.ok(Math.abs(springClosed(1, 2, 1) - (1 - 3 * Math.exp(-2))) < 1e-12);
  assert.ok(Math.abs(springClosed(1, 2, 2) - 0.3696399777219823) < 1e-10);
  const camera = loadTemplate('core/camera.ts');
  const cam = {cx: 0, cy: 0, zoom: 0.00001, rot: 15};
  const [x, y] = camera.screenToWorld(...camera.worldToScreen(100, 75, cam), cam);
  assert.ok(Math.abs(x - 100) < 1e-7 && Math.abs(y - 75) < 1e-7);
  assert.equal(camera.coverZoom(0.5, 6, 8), 10);
  assert.ok(Math.abs(camera.zlerp(0.00001, 0.00004, 0.5) - 0.00002) < 1e-12);
  const key = {...cam, frame: 10};
  assert.throws(() => camera.cameraAt(9, [key, {...key, cx: 90}]), /duplicate/);
  const editable = [key, {...key, frame: 20}];
  camera.cameraAt(9, editable);
  editable[1].frame = 10;
  assert.throws(() => camera.cameraAt(9, editable), /duplicate/);
  assert.throws(() => camera.coverZoom(0), /radius/);
  assert.throws(() => camera.worldToScreen(1, 2, {...cam, zoom: NaN}), /zoom/);
  assert.ok(camera.cameraCssTransform({...cam, zoom: 1e-9}).includes('scale(1e-9)'));
});

test('glyph caches are scoped, validate before publication, and report geometric lengths and ink boxes', async () => {
  const st = loadTemplate('core/strokes.ts');
  const data = (x) => ({
    strokes: [`M 0 0 Q 50 100 ${x} 0 Z`],
    medians: [
      [
        [0, 0],
        [x, 0],
      ],
    ],
  });
  const a = data(100),
    b = data(200);
  const loaderA = async () => a;
  assert.equal((await st.loadHanziChars(['天'], loaderA)).天, a);
  assert.equal((await st.loadHanziChars(['天'], async () => b)).天, b);
  assert.equal(st.prepareHanziGlyph('天', a), st.prepareHanziGlyph('天', a));
  assert.notEqual(st.prepareHanziGlyph('天', a), st.prepareHanziGlyph('土', a));
  assert.equal(st.prepareHanziGlyph('天', b).strokes[0].outlinePath, b.strokes[0]);
  for (const bad of [
    {...a, medians: []},
    {...a, strokes: [' ']},
    {...a, medians: [[]]},
    {
      ...a,
      medians: [
        [
          [0, 0],
          [0, 0],
        ],
      ],
    },
    {
      ...a,
      medians: [
        [
          [0, 0],
          ['1', 1],
        ],
      ],
    },
    {
      ...a,
      medians: [
        [
          [0, 0],
          [1, Infinity],
        ],
      ],
    },
  ]) {
    let current = bad;
    const loader = async () => current;
    await assert.rejects(st.loadHanziChars(['天'], loader), /天/);
    assert.throws(() => st.prepareHanziGlyph('天', bad), /天/);
    current = a;
    assert.equal((await st.loadHanziChars(['天'], loader)).天, a);
  }
  for (const [ch, r] of [
    ['。', 60],
    ['°', 70],
  ]) {
    const expected = (2 * Math.PI - 2 * Math.asin(0.5 / r)) * r + 1;
    assert.ok(Math.abs(st.getHersheyGlyph(ch).totalLength - expected) < 1e-9);
  }
  const opts = {x: 0, y: 0, size: 1024};
  assert.equal(st.layoutStrokeLine('W', opts).box[2], 777);
  assert.equal(st.layoutStrokeLine('j', opts).box[3], 1116.5);
  assert.deepEqual(st.layoutStrokeLine('天', {...opts, hanziData: {天: a}}).box, [0, 850, 100, 900]);
  for (const ch of ['。', '°', '（', '∞']) {
    const glyph = st.getHersheyGlyph(ch);
    const outline = {
      strokes: glyph.paths,
      medians: glyph.paths.map(() => [
        [0, 0],
        [1, 1],
      ]),
    };
    const [x0, y0, x1, y1] = st.prepareHanziGlyph('字', outline).inkBounds;
    const transformed = [x0, 900 - y1, x1, 900 - y0];
    assert.ok(
      transformed.every((v, i) => Math.abs(v - glyph.inkBounds[i]) < 1e-8),
      ch
    );
  }
  const both = st.layoutStrokeLine(' Wj ', {...opts, align: 'right'});
  assert.ok(both.box[0] > -both.width && both.box[2] < 0);
  for (const ch of '⺮㐀𠮷') assert.equal(st.isHanzi(ch), true);
  assert.deepEqual(loadTemplate('core/text.ts').countCjkAndOther('⺮㐀𠮷 A'), {cjk: 3, other: 1});
});

test('wrapLines terminates on indivisible glyphs and returns fitting rows with punctuation intact', () => {
  const {wrapLines, wlen} = loadTemplate('core/text.ts');
  for (const maxEm of [0, -1, NaN, Infinity]) assert.throws(() => wrapLines('中', maxEm), /maxEm/);
  // A synchronous infinite loop cannot be interrupted by the Node test runner's timeout.
  assert.throws(() => runInNewContext("wrapLines('中',0.5)", {wrapLines}, {timeout: 1000}), /cannot fit/);
  const src = '甲甲甲，甲甲甲，甲甲甲。';
  const rows = wrapLines(src, 6);
  assert.equal(rows.join(''), src);
  assert.ok(rows.every((r) => wlen(r.replace(/[，：；、]$/, '')) <= 6 * 1.06));
});

test('Vignette preserves gradient color at zero and half overlay opacity', () => {
  const {Vignette} = loadTemplate('core/post.tsx');
  for (const color of ['#000', 'rgb(0,0,255)'])
    for (const strength of [0, 0.5]) {
      const {style} = Vignette({strength, color}).props;
      assert.ok(style.background.endsWith(`${color} 100%)`));
      assert.equal(style.opacity, strength);
    }
});

test('font failure cancels the frame and a fresh mount waits for all four registrations and fonts.ready', async (t) => {
  const events = [];
  let broken = true;
  const ready = Promise.withResolvers();
  const promiseSettled = () => new Promise((resolve) => setImmediate(resolve));
  let effect;
  const {Fonts} = loadTemplate('core/text.ts', {
    remotion: {
      staticFile: (p) => '/' + p,
      delayRender: () => 7,
      continueRender: (h) => events.push('continue ' + h),
      cancelRender: (err) => events.push(err.message),
    },
    react: {
      useLayoutEffect: (handler) => {
        effect = handler;
      },
      useState: () => [false, () => events.push('mounted')],
    },
    'react-dom': {flushSync: (fn) => fn()},
  });
  const saved = [globalThis.document, globalThis.FontFace];
  t.after(() => {
    if (saved[0] === undefined) delete globalThis.document;
    else globalThis.document = saved[0];
    if (saved[1] === undefined) delete globalThis.FontFace;
    else globalThis.FontFace = saved[1];
  });
  globalThis.document = {fonts: {add: (f) => events.push('added ' + f.family), ready: ready.promise}};
  globalThis.FontFace = class {
    constructor(family) {
      this.family = family;
    }
    async load() {
      if (this.family === 'Orbitron' && broken) throw new Error('unavailable');
      return this;
    }
  };
  Fonts({});
  effect();
  await promiseSettled();
  assert.equal(events.length, 1);
  assert.match(events[0], /Orbitron.*fonts\/Orbitron/);
  events.length = 0;
  broken = false;
  Fonts({});
  effect();
  await promiseSettled();
  assert.deepEqual(events, ['added Noto Sans SC', 'added Audiowide', 'added Orbitron', 'added Noto Serif SC']);
  ready.resolve();
  await promiseSettled();
  assert.deepEqual(events.slice(4), ['mounted', 'continue 7']);
});
