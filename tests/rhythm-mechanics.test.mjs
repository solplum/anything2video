import {loadTemplate} from './fixtures/load-template.mjs';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE = path.join(ROOT, 'template');
const loadBundle = file => loadTemplate(file.slice(4));

test('vehicle path has bounded, continuous turns and truthful speed', async () => {
  const {evalVehiclePath} = await loadBundle('src/styles/diorama/moves.tsx');
  const pathSpec = [
    {frame: 0, position: [0, 0, 0]},
    {frame: 30, position: [1, 0, 0]},
    {frame: 60, position: [1, 0, 1]},
    {frame: 90, position: [2, 0, 1]},
  ];
  let maxStep = 0;
  for (let frame = 1; frame <= 91; frame++) {
    const current = evalVehiclePath(frame, pathSpec);
    const previous = evalVehiclePath(frame - 1, pathSpec);
    const displacement = Math.hypot(
      current.position[0] - previous.position[0],
      current.position[1] - previous.position[1],
      current.position[2] - previous.position[2],
    );
    maxStep = Math.max(maxStep, displacement);
    assert.ok(Number.isFinite(current.speed));
    assert.ok(Math.abs(current.speed - displacement) < 1e-10, `speed mismatch at frame ${frame}`);
    assert.ok(displacement < 0.3, `turn jumped at frame ${frame}: ${displacement}`);
  }
  assert.ok(maxStep > 0, 'path did not move');
  assert.deepEqual(evalVehiclePath(30, pathSpec).position, [1, 0, 0]);
  assert.deepEqual(evalVehiclePath(60, pathSpec).position, [1, 0, 1]);
});

test('escapement release is locked, fast, and re-locks at the authored contact', async () => {
  const {evalEscapementContact} = await loadBundle('src/styles/anatomy/moves.tsx');
  assert.ok(evalEscapementContact(747,600,738,917).releaseProgress >= .47);
  const unlock = 40;
  const relock = 60;
  let previous = 0;
  for (let frame = 24; frame <= 70; frame++) {
    const state = evalEscapementContact(frame, 20, unlock, relock);
    if (frame < unlock) assert.equal(state.releaseProgress, 0);
    if (frame >= unlock && frame <= relock) {
      assert.ok(state.releaseProgress >= previous - 1e-10, `release regressed at frame ${frame}`);
      previous = state.releaseProgress;
    }
    if (frame < unlock || frame >= relock) assert.equal(state.locked, true);
  }
  assert.equal(evalEscapementContact(unlock, 20, unlock, relock).releaseProgress, 0);
  assert.ok(evalEscapementContact(unlock + 1, 20, unlock, relock).releaseProgress > 0);
  assert.equal(evalEscapementContact(relock, 20, unlock, relock).releaseProgress, 1);
});

test('shared action clock keeps contact progress bounded and settles without a permanent offset', async () => {
  const {actionAt} = await loadBundle('src/core/narrative/action.ts');
  const contact = 42;
  let previousProgress = 0;
  for (let frame = contact - 12; frame <= contact + 28; frame++) {
    const action = actionAt(frame, contact, 'elastic', {drive: 7, prep: 12, settle: 18, lag: 3, anticipation: 0.12});
    assert.ok(action.progress >= previousProgress - 1e-10, `progress regressed at frame ${frame}`);
    assert.ok(action.progress >= 0 && action.progress <= 1);
    assert.ok(Number.isFinite(action.pose));
    previousProgress = action.progress;
  }
  assert.equal(actionAt(contact, contact, 'elastic', {drive: 7, prep: 12, settle: 18, lag: 3, anticipation: 0.12}).impulse, 1);
  assert.ok(actionAt(contact + 1, contact, 'elastic', {drive: 7, prep: 12, settle: 18, lag: 3, anticipation: 0.12}).recoil !== 0);
  assert.equal(actionAt(contact + 100, contact, 'elastic', {drive: 7, prep: 12, settle: 18, lag: 3, anticipation: 0.12}).follow, 1);
});

test('style demos keep action clocks on authored contacts without positional impulse misuse', () => {
  const sources = [
    ['src/demos/anatomy/Film.tsx', "evalEscapementContact(frame, s.b3.from, s.b3.unlockMark, s.b3.relockMark)"],
    ['src/demos/diorama/Film.tsx', 'evalVehiclePath(frame, pts).position'],
    ['src/demos/popup-book/Film.tsx', "actionAt(frame, plan.chainStrike.impactFrame, 'strike'"],
    ['src/demos/paper-collage/Film.tsx', "const pistonAnchor = time.mark('把它', {beatId: 'B03'})"],
    ['src/demos/cel-cartoon/Film.tsx', 'const launchRecoil = z2Launch.dt >= 0 ? z2Launch.recoil : 0'],
  ];
  for (const [relative, needle] of sources) {
    const source = readFileSync(path.join(TEMPLATE, relative), 'utf8');
    assert.ok(source.includes(needle), `${relative} missing ${needle}`);
  }
  const cartoon = readFileSync(path.join(TEMPLATE, 'src/demos/cel-cartoon/Film.tsx'), 'utf8');
  assert.ok(!cartoon.includes('z2Launch.impulse * 26'), 'launch still treats a contact impulse as a 26px position jump');
  const paper = readFileSync(path.join(TEMPLATE, 'src/demos/paper-collage/Film.tsx'), 'utf8');
  assert.ok(!paper.includes("actionAt(frame, 720"), 'paper motion still hard-codes the contact frame');
});
