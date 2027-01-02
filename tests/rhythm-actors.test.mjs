import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {loadTemplate} from './fixtures/load-template.mjs';

const {actionAt} = loadTemplate('core/narrative/action.ts');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

test('storybook and shadow-puppet actors opt into independent contact clocks', () => {
  const storyMoves = read('template/src/styles/storybook-life/moves.tsx');
  const storyFilm = read('template/src/demos/storybook-life/Film.tsx');
  const puppet = read('template/src/styles/shadow-puppet/puppet/ArticulatedPuppet.tsx');
  const pose = read('template/src/styles/shadow-puppet/puppet/pose.ts');
  const puppetFilm = read('template/src/demos/shadow-puppet/Film.tsx');

  assert.match(storyMoves, /from ['"]\.\.\/\.\.\/core\/narrative\/action['"]/);
  assert.match(storyMoves, /gestureContactFrame\?: number/);
  assert.match(storyMoves, /actionAt\(frame, gestureContactFrame, 'gesture'/);
  assert.match(storyFilm, /gestureContactFrame=\{plan\.writingB4\.fromFrame \+ 20\}/);
  assert.match(storyFilm, /type: 'pen_stroke', frame: plan\.writingB4\.fromFrame \+ 20/);

  assert.match(pose, /from ['"]\.\.\/\.\.\/\.\.\/core\/narrative\/action['"]/);
  assert.match(puppet, /actionContactFrame\?: number/);
  assert.match(puppet, /resolvePose\(frame, cx, projection.rodEndY, pose, actionContactFrame\)/);
  assert.match(pose, /actionAt\(frame, actionContactFrame, 'gesture'/);
  assert.match(puppetFilm, /actionContactFrame=\{m\.underLamp\}/);
  assert.match(puppetFilm, /directAction\(frame, m\.liftHand, 'shadow-puppet'/);
  assert.match(puppetFilm, /rightArm: -56 \+ 10 \* Math\.sin/);
});

test('actor action clocks expose anticipation, a hard contact, lag, and signed recoil', () => {
  const prep = actionAt(91, 100, 'gesture', {drive: 9, prep: 18, settle: 22, lag: 4, anticipation: .13});
  const contact = actionAt(100, 100, 'gesture', {drive: 9, prep: 18, settle: 22, lag: 4, anticipation: .13});
  const late = actionAt(102, 100, 'gesture', {drive: 9, prep: 18, settle: 22, lag: 4, anticipation: .13});
  const rebound = actionAt(107, 100, 'gesture', {drive: 9, prep: 18, settle: 22, lag: 4, anticipation: .13});

  assert.ok(prep.windup > 0, 'pre-contact frame must visibly load the gesture');
  assert.equal(contact.progress, 1, 'contact frame must land at full primary progress');
  assert.equal(contact.impulse, 1, 'contact frame must carry the full impulse');
  assert.ok(contact.follow < contact.pose, 'the secondary joint must trail the primary joint');
  assert.ok(late.recoil > 0, 'early follow-through should carry positive recoil');
  assert.ok(rebound.recoil < 0, 'the damped recoil should change sign instead of easing linearly');
  assert.ok(Math.abs(rebound.recoil) < Math.abs(late.recoil), 'recoil must decay after the contact');
});

test('omitting optional actor contacts preserves the neutral legacy pose', () => {
  const legacy = actionAt(100, 100, 'gesture');
  assert.equal(legacy.pose, 1);
  assert.equal(legacy.follow < legacy.pose, true);
  assert.match(read('template/src/styles/storybook-life/moves.tsx'), /gestureContactFrame\?: number/);
  const {resolvePose} = loadTemplate('styles/shadow-puppet/puppet/pose.ts');
  const fixed = {rightArm: -56, rightElbow: -28, rightWrist: 9};
  const plain = resolvePose(100, 620, 720, fixed);
  const active = resolvePose(100, 620, 720, fixed, 100);
  assert.equal(plain.right.rotation, fixed.rightArm);
  assert.equal(active.right.rotation, fixed.rightArm - 24);
  assert.deepEqual(active.left, plain.left);
  assert.deepEqual(active.rods[2].pin, active.right.pin);
  assert.notDeepEqual(active.rods[2].pin, plain.right.pin);
  assert.ok(active.right.elbow > fixed.rightElbow - 18);
  const trailing = (plain.right.elbow - active.right.elbow) / 18;
  const expectedDrag = plain.right.drag - (24 + 18 * trailing) * .14 + 9 * (1 - trailing);
  assert.ok(Math.abs(active.right.drag - expectedDrag) < 1e-8);
  assert.ok(active.plume < plain.plume);
  assert.deepEqual(resolvePose(70, 620, 720, fixed), resolvePose(70, 620, 720, fixed, 100));
});
