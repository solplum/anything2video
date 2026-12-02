import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker, isMainThread, parentPort} from 'node:worker_threads';
import {h, parse, styleFixture} from './fixtures/style-render.mjs';

if (isMainThread) {
  test('invalid math and plotter geometry fails promptly and valid fractional paths preserve positions', async () => {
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
  const plot = styleFixture('math-field/moves.tsx', {fps: 30, width: 1920, safeBottom: 910});
  const pen = styleFixture('sketch-plotter/moves.tsx');
  const wave = (props) => plot.render(h(plot.components.WaveDistribution, {mode: 'gaussian', ...props}));
  const trace = (points) => pen.render(h('svg', {},
    h(pen.components.PlotterPathDraw, {points, startFrame: 20, endFrame: 40, carriage: {}})));
  for (const value of [0, -1, NaN, Infinity]) {
    assert.throws(() => wave({sigma: value}), /sigma/);
    assert.throws(() => wave({densityMax: value}), /densityMax/);
  }
  for (const frame of [1, 50]) {
    pen.film.frame = frame;
    assert.throws(() => trace([[1, 2]]), /at least two/);
    assert.throws(() => trace([[1, 2], [Infinity, 7]]), /finite/);
    assert.throws(() => trace([[1, 2], [1, 2]]), /nonzero/);
  }
  const points = [[0.5, 2.5], [3.5, 2.5], [3.5, 9.5]];
  pen.film.frame = 30;
  assert.equal(parse(trace(points))('path').attr('d'), 'M0.5 2.5 L3.5 2.5 L3.5 4.5');
  pen.film.frame = 40;
  assert.equal(parse(trace(points))('path').attr('d'), 'M0.5 2.5 L3.5 2.5 L3.5 9.5');
  const gaussian = wave({sigma: 0.3, densityMax: 1.4, x: 4.5, y: 2.5, width: 401.5, height: 250.5});
  assert.match(gaussian, /viewBox="0 0 401.5 250.5"/);
  assert.doesNotMatch(gaussian, /NaN|Infinity/);
  parentPort.postMessage('ok');
}
