import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseInitArgs} from '../scripts/lib/init.mjs';
import {validateScript} from '../scripts/lib/check-script.mjs';
import {loadTemplate} from './fixtures/load-template.mjs';

const demo = loadTemplate('demos/particle-echo/Film.tsx');
const style = loadTemplate('styles/particle-echo/index.ts');
const {DEFAULT_SCRIPT: script, DEFAULT_TIMELINE: timeline} = demo;

test('the fourteen-second score is explicit, visual-only and does not lower normal duration limits', () => {
  const {style, tts, music, contract, duration} = parseInitArgs(['--topic', script.title, '--duration', 'short']);
  assert.equal(style, 'particle-echo');
  assert.equal(tts, 'none');
  assert.equal(music, 'beat-segments');
  assert.equal(contract.subtitleMode, 'none');
  assert.equal(contract.narrationMode, 'visual-only');
  assert.deepEqual(validateScript(script, [], {duration, contract}), []);
  for (const [mode, limit] of [
    ['standard', /20\.\.120/],
    ['long', /60\.\.360/],
  ]) {
    assert.match(validateScript(script, [], {duration: mode, contract}).join(), limit);
  }
  for (const narrationMode of ['spoken', 'silent-cards']) {
    assert.throws(
      () =>
        parseInitArgs([
          '--topic',
          script.title,
          '--duration',
          'short',
          '--narration-mode',
          narrationMode,
          '--tts',
          narrationMode === 'spoken' ? 'edge' : 'none',
        ]),
      /visual-only/,
    );
    const invalid = validateScript(script, [], {duration, contract: {...contract, narrationMode}});
    assert.match(invalid.join(), /requires visual-only/);
  }
  const edited = structuredClone(script);
  edited.beats[0].durationSec = 10;
  assert.match(validateScript(edited, [], {duration, contract}).join(), /4.5\.\.20/);
  edited.beats[0].durationSec = 1;
  assert.match(validateScript(edited, [], {duration, contract}).join(), /1.5\.\.45/);
});

test('retiming the call moves the lens, reaction shots and sound cues together', async () => {
  const edited = structuredClone(timeline);
  edited.beats[1].to += 30;
  for (const b of edited.beats.slice(2)) {
    b.from += 30;
    b.to += 30;
  }
  edited.totalFrames += 30;
  assert.equal(demo.storyTime(edited, 1), 0);
  assert.equal(demo.storyTime(edited, 151), 4.5);
  assert.ok(Math.abs(demo.storyTime(edited, 210.5) - 5.9875) < 1e-6);
  assert.equal(demo.storyTime(edited, 211), 6);
  assert.equal(demo.storyTime(edited, 451), 14);
  const {manifest} = await demo.resolveProps({timeline: edited, aspect: '9:16'});
  assert.deepEqual(
    manifest.events.map((e) => e.frame),
    [91, 211, 271, 361],
  );
  assert.deepEqual(manifest.shotStarts, [1, 91, 211, 271, 320, 361, 411, 424]);
  assert.equal(manifest.durationInFrames, 450);
  assert.deepEqual(manifest.texts, []);
});

test('tracking physically aligns the pupil with the swimming subject after the saccade', () => {
  for (const [width, height] of [
    [1920, 1080],
    [1080, 1920],
    [1920, 910],
    [1080, 1600],
  ]) {
    for (const t of [12.6, 13.4, 13.9]) {
      const shot = demo.shotAt(t, width, height);
      const {
        focus,
        relief: [x, y, d, roll],
        angle: [yaw, tilt],
      } = shot.layers[0].uniforms;
      const shoulder = demo.actor(t).center;
      const u = focus[0] - x,
        v = focus[1] - y;
      const scale = 1550 / (d - 0.49 * u * yaw + 0.46 * v * tilt);
      const dx = 960 + scale * (u * Math.cos(roll) - v * Math.sin(roll)) - shoulder[0];
      const dy = 540 + scale * (v * Math.cos(roll) + u * Math.sin(roll)) - shoulder[1];
      assert.ok(t < 13 ? Math.hypot(dx, dy) > 100 : Math.hypot(dx, dy) < 0.001);
      const [cx, cy, zoom, angle] = shot.camera;
      const a = shoulder[0] - cx,
        b = shoulder[1] - cy;
      assert.ok(Math.abs(zoom * (a * Math.cos(angle) - b * Math.sin(angle))) < width / 2 - 70);
      assert.ok(Math.abs(zoom * (a * Math.sin(angle) + b * Math.cos(angle))) < height / 2 - 70);
    }
  }
});

test('rays and terrain elevations invert each other even with a rolled lens', () => {
  const pose = {center: [-57, 12], distance: 317, roll: -0.54, yaw: 0.41, tilt: -0.06, opening: 0, squint: 0};
  const [u, v] = style.onSurface(pose, [1470, 317]);
  assert.ok(u > 0 && v > 12);
  const angle = pose.roll;
  const x = u + 57,
    y = v - 12;
  const f = 1550 / (317 - 0.49 * x * 0.41 + 0.46 * y * -0.06);
  assert.ok(Math.abs(960 + (x * Math.cos(angle) - y * Math.sin(angle)) * f - 1470) < 1e-6);
  assert.ok(Math.abs(540 + (x * Math.sin(angle) + y * Math.cos(angle)) * f - 317) < 1e-6);
});

test('style barrel exposes only reusable engine primitives and medusa preset without demo-specific subjects', () => {
  for (const name of ['ParticleStage', 'particleCloud', 'curve', 'ease', 'onSurface', 'echoPulse', 'marineSnow', 'medusa']) {
    assert.equal(typeof style[name], 'function', `Missing reusable export ${name}`);
  }
  for (const leaked of ['humpback', 'whaleMouth', 'abyssEye', 'wetRim', 'mineralRidge', 'shoal']) {
    assert.equal(leaked in style, false, `Demo-specific subject ${leaked} must not leak from styles/particle-echo`);
  }
});
