import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker, isMainThread, parentPort} from 'node:worker_threads';
import {h, parse, styleFixture} from './fixtures/style-render.mjs';

if (isMainThread) {
  test('invalid geometry fails promptly and valid fractional grids preserve line positions', async () => {
    const worker = new Worker(new URL(import.meta.url));
    try {
      await new Promise((resolve, reject) => {
        const deadline = setTimeout(() => reject(Error('Geometry worker stalled')), 8000);
        worker.once('message', () => {
          clearTimeout(deadline);
          resolve();
        });
        worker.once('error', (error) => {
          clearTimeout(deadline);
          reject(error);
        });
      });
    } finally {
      await worker.terminate();
    }
  });
} else {
  const stage = styleFixture('dark-tech/stage.tsx');
  const hatch = styleFixture('sketch/moves.tsx');
  const grid = (props) => stage.render(h(stage.components.DarkTechStage, {cam: {cx: 0, cy: 0, zoom: 1}, ...props}));
  const rect = (props) =>
    hatch.render(
      h(
        'svg',
        {},
        h(hatch.components.CrossHatch, {
          id: 'one',
          x: 5,
          y: 0,
          width: 22,
          height: 11,
          startFrame: 20,
          endFrame: 30,
          ...props,
        })
      )
    );
  for (const value of [0, -1, NaN, Infinity, Number.MIN_VALUE]) {
    assert.throws(() => grid({gridStep: value}), /gridStep/);
    for (const frame of [1, 50]) {
      hatch.film.frame = frame;
      assert.throws(() => rect({spacing: value}), /spacing/);
    }
  }
  assert.throws(() => grid({worldWidth: 400, worldHeight: 400, gridStep: 1}), /budget/);
  assert.throws(() => grid({worldWidth: 1e9, worldHeight: 1, gridStep: 2}), /budget/);
  for (const value of [NaN, Infinity, -1]) {
    for (const key of ['worldWidth', 'worldHeight']) assert.throws(() => grid({[key]: value}), new RegExp(key));
    for (const key of ['width', 'height']) {
      hatch.film.frame = 1;
      assert.throws(() => rect({[key]: value}), new RegExp(key));
    }
  }
  hatch.film.frame = 50;
  const lines = (markup) =>
    parse(markup)('line')
      .toArray()
      .map((line) => +line.attribs.x1);
  assert.deepEqual(lines(rect({})), [-6, 16, 38]);
  assert.deepEqual(lines(rect({spacing: 12.5})), [-6, 6.5, 19, 31.5]);
  assert.equal(lines(grid({})).length, 18 + 10);
  const fractional = parse(grid({gridStep: 2.5, worldWidth: 10, worldHeight: 6}));
  assert.deepEqual(
    fractional('line')
      .toArray()
      .map((e) => [+e.attribs.x1, +e.attribs.y1]),
    [
      [2.5, 0],
      [5, 0],
      [7.5, 0],
      [0, 2.5],
      [0, 5],
    ]
  );
  parentPort.postMessage('ok');
}
