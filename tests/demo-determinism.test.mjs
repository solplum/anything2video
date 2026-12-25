import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR, loadCatalog} from '../scripts/lib/catalog.mjs';
import showcase from './fixtures/showcase.json' with {type: 'json'};
import {checkDeterminism, compareFrames} from '../scripts/lib/check.mjs';
import {createTempPublicDir, defaultGlRenderer, selectionIdentity, verifySelection} from '../scripts/lib/remotion-host.mjs';

test('every implemented demo film renders deterministically across cold stills and a sequential warm page', async () => {
  const catalog = loadCatalog();
  const implemented = catalog.styles.filter((s) => s.implemented);
  assert.equal(implemented.length, 25);

  const runOne = async (s) => {
    const entryPath = path.join(REPO_ROOT, s.demoDir, 'entry.tsx');
    const det = await checkDeterminism({
      entryPath,
      pubDir: path.join(TEMPLATE_DIR, 'public'),
      inputProps: {},
      chromiumOptions: s.requires3D ? {gl: defaultGlRenderer()} : undefined,
      totalFrames: showcase[s.id].frames,
    });
    assert.equal(det.passed, true, `Determinism failed for ${s.id}: ${JSON.stringify(det.mismatches)}`);
  };

  await runOne(implemented[0]);
  const rest = implemented.slice(1);
  let nextIdx = 0;
  const workerCount = Math.min(2, rest.length);
  const runWorker = async () => {
    while (nextIdx < rest.length) {
      await runOne(rest[nextIdx++]);
    }
  };
  await Promise.all(Array.from({length: workerCount}, runWorker));
});

test('warm frames advance on one page and expose previous-frame-dependent pixels', async () => {
  for (const n of [1, 100]) {
    for (const stateful of [false, true]) {
      const seen = [];
      const renderer = {
        renderStill: async ({frame}) => ({buffer: Buffer.from(String(frame))}),
        renderFrames: async ({concurrency, frames, onFrameBuffer}) => {
          assert.equal(concurrency, 1);
          for (const frame of frames) {
            onFrameBuffer(Buffer.from(String(stateful && seen.length ? seen.at(-1) : frame)), frame);
            seen.push(frame);
          }
        },
      };
      const r = await compareFrames({renderer, composition: {}, serveUrl: 'fixture'}, {noSubtitles: true}, n);
      assert.equal(r.passed, !stateful || n === 1);
      assert.deepEqual(r.frames, n === 1 ? [0] : [18, 50, 81]);
      assert.deepEqual(seen, n === 1 ? [0] : [0, 16, 17, 18, 48, 49, 50, 79, 80, 81]);
    }
  }
});

test('both event and text manifests and composition settings must match', () => {
  const c = {durationInFrames: 2, fps: 30, props: {manifest: {events: [{frame: 1}], texts: [{id: 'first'}]}}};
  for (const edit of [
    (x) => x.props.manifest.events[0].frame++,
    (x) => (x.props.manifest.texts[0].id = 'second'),
    (x) => (x.props.other = 42),
    (x) => x.fps++,
  ]) {
    const other = structuredClone(c);
    edit(other);
    assert.throws(() => verifySelection(selectionIdentity(c), other), /changed between selections/);
  }
});

test('a film retaining its previous frame fails warm replay, and a single-frame film passes', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'warm-replay-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const entryPath = path.join(REPO_ROOT, 'tests/fixtures/stateful-film.mjs'),
    pubDir = createTempPublicDir(tmp, 'det');
  for (const [stateful, frames, passed] of [
    [true, 20, false],
    [false, 20, true],
    [true, 1, true],
  ]) {
    const res = await checkDeterminism({entryPath, pubDir, inputProps: {stateful, frames}, totalFrames: frames});
    assert.equal(res.passed, passed);
  }
});
