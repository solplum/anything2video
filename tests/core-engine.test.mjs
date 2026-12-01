import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {REPO_ROOT, TEMPLATE_DIR} from '../scripts/lib/catalog.mjs';

const require = createRequire(import.meta.url);
const esbuild = require(path.join(TEMPLATE_DIR, 'node_modules/esbuild'));

async function loadCoreBundle() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-core-test-'));
  const outFile = path.join(tmpDir, 'core.mjs');
  await esbuild.build({
    entryPoints: [
      path.join(TEMPLATE_DIR, 'src/core/time.ts'),
      path.join(TEMPLATE_DIR, 'src/core/camera.ts'),
      path.join(TEMPLATE_DIR, 'src/core/rand.ts'),
      path.join(TEMPLATE_DIR, 'src/core/strokes.ts'),
    ],
    outdir: tmpDir,
    format: 'esm',
    bundle: true,
    platform: 'node',
    plugins: [
      {
        name: 'stub-remotion',
        setup(build) {
          build.onResolve({filter: /^remotion$/}, () => ({path: 'remotion', namespace: 'stub'}));
          build.onLoad({filter: /.*/, namespace: 'stub'}, () => ({
            contents: 'export const staticFile = (p) => "/public/" + p;',
            loader: 'js',
          }));
        },
      },
    ],
    outExtension: {'.js': '.mjs'},
  });
  return {
    tmpDir,
    time: await import(pathToFileURL(path.join(tmpDir, 'time.mjs')).href),
    camera: await import(pathToFileURL(path.join(tmpDir, 'camera.mjs')).href),
    rand: await import(pathToFileURL(path.join(tmpDir, 'rand.mjs')).href),
    strokes: await import(pathToFileURL(path.join(tmpDir, 'strokes.mjs')).href),
  };
}

test('core engine: time, camera, rand, and strokes behave deterministically and fail fast on missing data', async () => {
  const {tmpDir, time, camera, rand, strokes} = await loadCoreBundle();
  try {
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
  } finally {
    fs.rmSync(tmpDir, {recursive: true, force: true});
  }
});
