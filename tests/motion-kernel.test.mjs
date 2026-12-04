import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadTemplate} from './fixtures/load-template.mjs';

const core = loadTemplate('core/index.ts');

/**
 * High-precision RK4 numeric integration of second-order dynamics:
 * y'' + 2*zeta*w*y' + w^2*y = w^2 * 1, starting from y(0)=0, y'(0)=r*zeta*w.
 */
function rk4Spring({f, zeta, r = 0}, totalSec, steps = 20000) {
  const w = 2 * Math.PI * f;
  const dt = totalSec / steps;
  let y = 0;
  let yd = r * zeta * w;
  const deriv = (s, sd) => [sd, w * w * (1 - s) - 2 * zeta * w * sd];
  const samples = [];
  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    if (i % 500 === 0) samples.push({t, y});
    const [k1y, k1v] = deriv(y, yd);
    const [k2y, k2v] = deriv(y + 0.5 * dt * k1y, yd + 0.5 * dt * k1v);
    const [k3y, k3v] = deriv(y + 0.5 * dt * k2y, yd + 0.5 * dt * k2v);
    const [k4y, k4v] = deriv(y + dt * k3y, yd + dt * k3v);
    y += (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
    yd += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  }
  return samples;
}

test('springStep matches closed-form second-order dynamics against RK4 within 1e-3', () => {
  const configs = [
    {f: 2.4, zeta: 0.45, r: 0},
    {f: 2.0, zeta: 1.0, r: 0},
    {f: 1.8, zeta: 1.4, r: 0},
    {f: 2.4, zeta: 0.45, r: -1.5},
    {f: 2.0, zeta: 1.0, r: -1.5},
    {f: 1.8, zeta: 1.4, r: -1.5},
  ];
  for (const cfg of configs) {
    assert.equal(core.springStep(0, cfg), 0);
    assert.equal(core.springStep(-0.1, cfg), 0);
    const rk = rk4Spring(cfg, 2.0, 20000);
    let maxErr = 0;
    for (const {t, y} of rk) {
      const analytic = core.springStep(t, cfg);
      maxErr = Math.max(maxErr, Math.abs(analytic - y));
    }
    assert.ok(maxErr < 1e-3, `RK4 mismatch for ${JSON.stringify(cfg)}: maxErr=${maxErr}`);
  }
});

test('SPRING presets, springTo, and settleFrames behave physically', () => {
  for (const [name, cfg] of Object.entries(core.SPRING)) {
    const sf = core.settleFrames(cfg);
    assert.ok(sf >= 6 && sf <= 180, `${name} settleFrames=${sf}`);
    assert.equal(core.springTo(10, 10, 100, 200, cfg), 100);
    const settledVal = core.springTo(10 + sf, 10, 100, 200, cfg);
    assert.ok(Math.abs(settledVal - 200) <= 1.0, `${name} at settle: ${settledVal}`);
  }
  // windup/stamp with negative r must anticipate below 0 initially
  assert.ok(core.springStep(0.03, core.SPRING.windup) < 0);
  // bouncy overshoots above 1
  let maxBouncy = 0;
  for (let k = 1; k <= 40; k++) maxBouncy = Math.max(maxBouncy, core.springStep(k / 30, core.SPRING.bouncy));
  assert.ok(maxBouncy > 1.15, `bouncy peak=${maxBouncy}`);
});

test('cubicBezier endpoints, monotonicity, and EASE tokens including anticipate', () => {
  const curves = [
    core.EASE.standard,
    core.EASE.emphasizedDecel,
    core.EASE.emphasizedAccel,
    core.EASE.glide,
    core.EASE.snap,
  ];
  for (const fn of curves) {
    assert.equal(fn(0), 0);
    assert.equal(fn(1), 1);
    let prev = 0;
    for (let i = 1; i <= 100; i++) {
      const val = fn(i / 100);
      assert.ok(val >= prev - 1e-9 && val <= 1 + 1e-9, `Non-monotonic at ${i / 100}: ${prev} -> ${val}`);
      prev = val;
    }
  }
  assert.equal(core.EASE.anticipate(0), 0);
  assert.equal(core.EASE.anticipate(1), 1);
  let minAnt = 0;
  for (let i = 0; i <= 100; i++) minAnt = Math.min(minAnt, core.EASE.anticipate(i / 100));
  assert.ok(minAnt <= -0.075 && minAnt >= -0.085, `anticipate min=${minAnt}`);
});

test('noise1 is deterministic, bounded in [-1, 1], and continuous', () => {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i <= 500; i++) {
    const t = i * 0.037;
    const a = core.noise1('seed-a', t);
    const b = core.noise1('seed-a', t);
    assert.equal(a, b);
    assert.ok(a >= -1 && a <= 1, `noise1 out of bounds: ${a}`);
    min = Math.min(min, a);
    max = Math.max(max, a);
    const next = core.noise1('seed-a', t + 0.001);
    assert.ok(Math.abs(next - a) < 0.01, `noise1 discontinuity at t=${t}: ${a} -> ${next}`);
  }
  assert.ok(min < -0.2 && max > 0.2, `noise1 range too narrow: [${min}, ${max}]`);
  const d1 = core.drift('box', 25);
  assert.ok(Math.abs(d1.dx) <= 5 && Math.abs(d1.dy) <= 5 && Math.abs(d1.rot) <= 0.35);
  const b1 = core.boil('line', 10);
  const b2 = core.boil('line', 11);
  assert.deepEqual(b1, b2, '12fps boil should hold across 2 frames at 30fps');
});

test('cameraPath passes keys, preserves C1 velocity at pass keys, stops at holds, and clamps overshoot', () => {
  const keys = [
    {frame: 1, cx: 100, cy: 200, zoom: 1.0, hold: true},
    {frame: 31, cx: 400, cy: 350, zoom: 1.5}, // pass key
    {frame: 61, cx: 900, cy: 500, zoom: 2.0, hold: true},
    {frame: 91, cx: 600, cy: 250, zoom: 1.2, hold: true},
  ];
  for (const k of keys) {
    const c = core.cameraPath(k.frame, keys);
    assert.ok(Math.abs(c.cx - k.cx) < 1e-6);
    assert.ok(Math.abs(c.cy - k.cy) < 1e-6);
    assert.ok(Math.abs(c.zoom - k.zoom) < 1e-6);
  }
  // Pass key at frame 31: left/right finite difference within 2%
  const eps = 0.01;
  const cMinus = core.cameraPath(31 - eps, keys);
  const cMid = core.cameraPath(31, keys);
  const cPlus = core.cameraPath(31 + eps, keys);
  const vLeft = (cMid.cx - cMinus.cx) / eps;
  const vRight = (cPlus.cx - cMid.cx) / eps;
  assert.ok(vLeft > 1 && vRight > 1, `pass key should be moving: ${vLeft}, ${vRight}`);
  assert.ok(Math.abs(vLeft - vRight) / Math.max(vLeft, vRight) < 0.02, `velocity discontinuity: ${vLeft} vs ${vRight}`);

  // Hold key at frame 61: zero velocity on both sides
  const hMinus = core.cameraPath(61 - eps, keys);
  const hMid = core.cameraPath(61, keys);
  const hPlus = core.cameraPath(61 + eps, keys);
  assert.ok(Math.abs(hMid.cx - hMinus.cx) / eps < 0.5);
  assert.ok(Math.abs(hPlus.cx - hMid.cx) / eps < 0.5);

  // Monotone clamp: without settle, never overshoot outside key min/max
  for (let f = 1; f <= 91; f++) {
    const c = core.cameraPath(f, keys);
    assert.ok(c.cx >= 100 - 1e-6 && c.cx <= 900 + 1e-6, `cx overshoot at f=${f}: ${c.cx}`);
    assert.ok(c.cy >= 200 - 1e-6 && c.cy <= 500 + 1e-6, `cy overshoot at f=${f}: ${c.cy}`);
    assert.ok(c.zoom >= 1.0 - 1e-6 && c.zoom <= 2.0 + 1e-6, `zoom overshoot at f=${f}: ${c.zoom}`);
  }

  // With settle on hold key, arrives exactly at key then overshoots slightly
  const settleKeys = [
    {frame: 1, cx: 0, cy: 0, zoom: 1.0, hold: true},
    {frame: 31, cx: 500, cy: 0, zoom: 1.0, hold: true, settle: 0.05},
  ];
  assert.ok(Math.abs(core.cameraPath(31, settleKeys).cx - 500) < 1e-6);
  let maxSettleCx = 500;
  for (let f = 31; f <= 60; f++) maxSettleCx = Math.max(maxSettleCx, core.cameraPath(f, settleKeys).cx);
  assert.ok(maxSettleCx > 515 && maxSettleCx < 535, `settle peak=${maxSettleCx}`);
});

test('followThrough steady state, stagger orders, tween, and blurFromVelocity work cleanly', () => {
  assert.equal(core.followThrough(40, () => 42, {gain: 1}), 42);
  assert.equal(core.followThrough(40, () => 42, {gain: 1.6}), 42);
  // Step up from 0 to 100 at f=10: followThrough lags behind 100 at f=11
  const stepFn = (f) => (f >= 10 ? 100 : 0);
  const laggedVal = core.followThrough(11, stepFn, {taps: 8, decay: 0.7, gain: 1});
  assert.ok(laggedVal > 10 && laggedVal < 90, `laggedVal=${laggedVal}`);

  assert.deepEqual([0, 1, 2, 3].map((i) => core.stagger(i, 4, {each: 5, from: 'start'})), [0, 5, 10, 15]);
  assert.deepEqual([0, 1, 2, 3].map((i) => core.stagger(i, 4, {each: 5, from: 'end'})), [15, 10, 5, 0]);
  assert.deepEqual([0, 1, 2].map((i) => core.stagger(i, 3, {each: 4, from: 'center'})), [4, 0, 4]);
  assert.deepEqual([0, 1, 2].map((i) => core.stagger(i, 3, {each: 4, from: 'edges'})), [0, 4, 0]);
  assert.equal(core.stagger(3, 4, {spread: 12, from: 'start'}), 12);

  assert.equal(core.blurFromVelocity(3, 2, {min: 6}), null);
  const b = core.blurFromVelocity(12, 0, {shutter: 0.5, cap: 12, min: 6});
  assert.ok(b && b.stdX === 6 && b.stdY === 0 && b.angle === 0);
});
