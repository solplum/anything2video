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

test('ring morphing, pathArcPoint, and laggedWave preserve endpoints and bounds', () => {
  const sq = [[0, 0], [100, 0], [100, 100], [0, 100]];
  const tri = [[50, 0], [100, 100], [0, 100]];
  const r0 = core.morphRing(sq, tri, 0, {count: 36});
  const r1 = core.morphRing(sq, tri, 1, {count: 36, arcRad: 0.6});
  assert.equal(r0.length, 36);
  assert.equal(r1.length, 36);
  assert.ok(core.ringToSvgPath(r0, true).startsWith('M'));
  assert.doesNotMatch(core.ringToSvgPath(core.resampleClosedRing([[5, 5], [5, 5]], 8)), /NaN/);

  const arcMid = core.pathArcPoint([0, 0], [100, 0], 0.5, Math.PI / 2);
  assert.ok(Math.abs(arcMid[0] - 50) < 1e-6 && Math.abs(arcMid[1]) > 10);
  const arcEnd = core.pathArcPoint([0, 0], [100, 0], 1, Math.PI / 2);
  assert.ok(Math.hypot(arcEnd[0] - 100, arcEnd[1]) < 1e-6);

  assert.equal(core.rushInto(0), 0);
  assert.equal(core.rushInto(1), 1);
  assert.equal(core.rushFrom(0), 0);
  assert.equal(core.rushFrom(1), 1);
  assert.equal(core.smoothBump(0), 0);
  assert.ok(Math.abs(core.smoothBump(0.5) - 1) < 1e-6);
  assert.equal(core.laggedWave(10, 10, 0, 4, 20), 0);
  assert.equal(core.laggedWave(30, 10, 3, 4, 20), 1);
});

test('anticipateOvershoot, velocityStretch, shutterSamples, hitstopWarp, and steppedImpactFrame behave deterministically', () => {
  let minAnt = 0;
  let maxAnt = 0;
  for (let f = 10; f <= 34; f++) {
    const v = core.anticipateOvershoot(f, 10, 26);
    minAnt = Math.min(minAnt, v);
    maxAnt = Math.max(maxAnt, v);
  }
  assert.ok(minAnt < -0.05 && maxAnt > 1.05, `range=[${minAnt}, ${maxAnt}]`);

  const vs = core.velocityStretch(40, 30);
  assert.ok(vs.sx > 1 && Math.abs(vs.sx * vs.sy - 1) < 1e-9);
  assert.equal(core.velocityStretch(1, 0).sx, 1);

  const chain = core.followChain(20, (f) => f * 2, 3, 2);
  assert.deepEqual(chain.map((c) => c.value), [40, 36, 32]);
  assert.ok(chain[0].alpha === 1 && chain[1].alpha > chain[2].alpha);

  const samples = core.shutterSamples(50, {shutterAngle: 180, samples: 5});
  assert.equal(samples.length, 5);
  assert.ok(Math.abs(samples.reduce((s, x) => s + x.weight, 0) - 1) < 1e-9);
  assert.equal(samples[4].frame, 50);

  let prevW = -Infinity;
  for (let f = 5; f <= 30; f++) {
    const hw = core.hitstopWarp(f, [{at: 10, holdFrames: 3}, {at: 18, holdFrames: 2}]);
    assert.ok(hw.warpedFrame >= prevW, `non-monotonic at f=${f}: ${prevW} -> ${hw.warpedFrame}`);
    prevW = hw.warpedFrame;
  }
  assert.throws(() => core.hitstopWarp(12, [{at: 10, holdFrames: 4}, {at: 12, holdFrames: 4}]), /disjoint/);
  assert.equal(core.steppedImpactFrame(20, 20, {burstFrames: 10, burstFps: 12}), 20);
  assert.equal(core.steppedImpactFrame(21, 20, {burstFrames: 10, burstFps: 12}), 20);
  assert.equal(core.steppedImpactFrame(35, 20, {burstFrames: 10, burstFps: 12}), 35);
});

test('springImpulse, wavefrontCascade, pixelSnap, and pixelSquashBox behave deterministically', () => {
  assert.equal(core.springImpulse(10, 10, {amp: 1.5}), 0);
  assert.equal(core.springImpulse(5, 10, {amp: 1.5}), 0);
  for (const zeta of [0.2, 0.45, 0.85]) {
    const f = 3.2;
    const fps = 30;
    const w = 2 * Math.PI * f;
    const wd = w * Math.sqrt(1 - zeta * zeta);
    const tPeak = Math.acos(zeta) / wd;
    const peakFrame = 10 + tPeak * fps;
    const peakVal = core.springImpulse(peakFrame, 10, {amp: 2.0, f, zeta, fps});
    assert.ok(Math.abs(peakVal - 2.0) < 1e-6, `zeta=${zeta} peak=${peakVal}`);
    const decayed = Math.abs(core.springImpulse(10 + 120, 10, {amp: 2.0, f, zeta, fps}));
    assert.ok(decayed < 0.01, `decayed=${decayed}`);
  }
  assert.throws(() => core.springImpulse(12, 10, {f: 0}), /Invalid springImpulse/);
  assert.throws(() => core.springImpulse(12, 10, {zeta: 1}), /Invalid springImpulse/);

  const wBefore = core.wavefrontCascade(17, 4, {startFrame: 10, speedCellsPerFrame: 0.5, settleFrames: 8});
  assert.equal(wBefore.active, false);
  assert.equal(wBefore.progress, 0);
  assert.equal(wBefore.impulse, 0);
  const wArrive = core.wavefrontCascade(18, 4, {startFrame: 10, speedCellsPerFrame: 0.5, settleFrames: 8});
  assert.equal(wArrive.active, true);
  assert.equal(wArrive.progress, 0);
  const wMid = core.wavefrontCascade(22, 4, {startFrame: 10, speedCellsPerFrame: 0.5, settleFrames: 8});
  assert.ok(wMid.active && wMid.progress > 0 && wMid.progress < 1 && Math.abs(wMid.impulse - 1) < 1e-9);
  const wDone = core.wavefrontCascade(26, 4, {startFrame: 10, speedCellsPerFrame: 0.5, settleFrames: 8});
  assert.equal(wDone.progress, 1);
  assert.ok(wDone.impulse < 1e-9);
  assert.throws(() => core.wavefrontCascade(10, -1, {startFrame: 10}), /non-negative/);

  assert.equal(core.pixelSnap(57.6, 6), 60);
  assert.equal(core.pixelSnap(-9, 6), -6);
  assert.equal(core.pixelSnap(-9.1, 6), -12);
  const box = core.pixelSquashBox(96, 1.12, 0.88, 6);
  assert.equal(box.w % 6, 0);
  assert.equal(box.h % 6, 0);
  assert.equal(Math.abs(box.dx % 6), 0);
  assert.equal(Math.abs(box.dy % 6), 0);
  assert.equal(box.dy, core.pixelSnap(96 - box.h, 6));
  assert.ok(core.pixelSquashBox(96, 0.01, 0.01, 6).w >= 6);
  assert.throws(() => core.pixelSnap(10, 0), /positive finite/);
  assert.throws(() => core.pixelSquashBox(96, 0, 1, 6), /Invalid pixelSquashBox/);
});

test('areaScale, velocityGate, and shockwaveRing behave deterministically and guard invalid inputs', () => {
  const sLow = core.areaScale(0.1, 0.45, 2.1);
  assert.equal(sLow.sy, 0.45);
  assert.ok(Math.abs(sLow.sx * sLow.sy - 1) < 1e-12);
  const sHigh = core.areaScale(5.0, 0.45, 2.1);
  assert.equal(sHigh.sy, 2.1);
  assert.ok(Math.abs(sHigh.sx * sHigh.sy - 1) < 1e-12);
  assert.throws(() => core.areaScale(0), /positive finite/);
  assert.throws(() => core.areaScale(1e-310, 1e-310, 2.1), /overflowed/);

  assert.equal(core.velocityGate(4, 6, 26), 0);
  assert.equal(core.velocityGate(6, 6, 26), 0);
  assert.equal(core.velocityGate(16, 6, 26), 0.5);
  assert.equal(core.velocityGate(40, 6, 26), 1);
  assert.equal(core.velocityGate(NaN, 6, 26), 0);
  assert.equal(core.velocityGate(Number.MAX_VALUE, 0, Number.MAX_VALUE), 1);
  assert.throws(() => core.velocityGate(10, -1, 20), /Invalid velocityGate/);
  assert.throws(() => core.velocityGate(10, 20, 20), /Invalid velocityGate/);
  assert.throws(() => core.velocityGate(10, 0, Infinity), /Invalid velocityGate/);

  const swBefore = core.shockwaveRing(9, 10, {durationFrames: 10, baseRadius: 20, maxRadius: 120});
  assert.equal(swBefore.active, false);
  assert.equal(swBefore.opacity, 0);
  const swStart = core.shockwaveRing(10, 10, {durationFrames: 10, baseRadius: 20, maxRadius: 120});
  assert.ok(swStart.active && swStart.radius === 20 && swStart.opacity === 1);
  const swMid = core.shockwaveRing(15, 10, {durationFrames: 10, baseRadius: 20, maxRadius: 120});
  assert.ok(swMid.active && swMid.radius > 70 && swMid.radius < 120 && Math.abs(swMid.opacity - 0.25) < 1e-9);
  const swAfter = core.shockwaveRing(21, 10, {durationFrames: 10, baseRadius: 20, maxRadius: 120});
  assert.equal(swAfter.active, false);
  assert.equal(swAfter.opacity, 0);
  const swThin = core.shockwaveRing(14, 10, {durationFrames: 10, baseRadius: 20, maxRadius: 120, maxStroke: 1});
  assert.equal(swThin.strokeWidth, 1);
  assert.throws(() => core.shockwaveRing(10, 10, {maxStroke: 1, minStroke: 2}), /Invalid shockwaveRing/);
  assert.throws(() => core.shockwaveRing(10, 10, {maxRadius: NaN}), /Invalid shockwaveRing/);
});

test('promo layout, split-screen, chromatic, iris, and anamorphic flare primitives are pure and bounded', () => {
  const fromR = [{x: 0, y: 0, w: 100, h: 100, r: 8}, {x: 100, y: 100, w: 0, h: 0, r: 4}];
  const toR = [{x: 20, y: 40, w: 400, h: 300, r: 24}, {x: 440, y: 40, w: 200, h: 300, r: 24}];
  const mid = core.bentoLayoutInterpolate(fromR, toR, 0.5, (t) => t);
  assert.deepEqual(mid, [
    {x: 10, y: 20, w: 250, h: 200, r: 16},
    {x: 270, y: 70, w: 100, h: 150, r: 14},
  ]);

  assert.equal(core.slotRollValue(10.4, 0), 0);
  assert.equal(core.slotRollValue(10.4, 1), 10.4);
  const sweepMid = core.specularSweepX(20, 10, 20, 500);
  assert.equal(sweepMid.active, true);
  assert.ok(sweepMid.alpha > 0.9);
  assert.equal(core.specularSweepX(40, 10, 20, 500).active, false);

  const panesH = core.splitPaneRects([1, 2, 1], {x: 40, y: 60, w: 840, h: 400, r: 16}, 20, 'horizontal');
  assert.equal(panesH.length, 3);
  assert.equal(panesH[0].w, 200);
  assert.equal(panesH[1].w, 400);
  assert.equal(panesH[2].x, 680);
  const panesV = core.splitPaneRects([1, 1], {x: 0, y: 0, w: 500, h: 420}, 20, 'vertical');
  assert.deepEqual(panesV.map((p) => p.h), [200, 200]);

  const chroma = core.chromaticShiftOffsets(10, 0);
  assert.ok(Math.abs(chroma.rx - 10) < 1e-9 && Math.abs(chroma.bx + 10) < 1e-9 && chroma.gx === 0);

  const blades = core.irisBladeTransforms(0.5, 8, 960, 540, 240);
  assert.equal(blades.length, 8);
  assert.ok(blades.every((b) => b.points.split(' ').length === 4));

  const flare = core.anamorphicFlareLayers(960, 540, 0.8, 1920);
  assert.equal(flare.ghosts.length, 4);
  assert.ok(flare.streakW > 1920 && Math.abs(flare.alpha - 0.8) < 1e-9);
});
