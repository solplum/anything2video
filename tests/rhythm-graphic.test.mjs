import fs from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadTemplate} from './fixtures/load-template.mjs';

const {actionAt} = loadTemplate('core/narrative/action.ts');
const root = process.cwd();
const demos = [
  'chalkboard', 'guofeng', 'sketch-plotter', 'math-field',
  'glass-product', 'archival-parallax', 'kinetic-type', 'prism-sizzle',
];

test('graphic styles use the shared action clock at authored contact points', () => {
  for (const id of demos) {
    const source = fs.readFileSync(path.join(root, 'template', 'src', 'demos', id, 'Film.tsx'), 'utf8');
    assert.match(source, /from ['"]\.\.\/\.\.\/core\/narrative\/action['"]/,
      `${id} should opt into actionAt without changing its public style contract`);
    assert.match(source, /actionAt\(/, `${id} should have an authored contact point`);
  }
});

test('action clock preserves a still preparation, sharp contact and decaying follow-through', () => {
  const prep = actionAt(94, 100, 'gesture', {drive: 3, prep: 6, settle: 12});
  const hit = actionAt(100, 100, 'gesture', {drive: 3, prep: 6, settle: 12});
  const follow = actionAt(108, 100, 'gesture', {drive: 3, prep: 6, settle: 12});
  for (const state of [prep, hit, follow]) {
    assert.ok(Number.isFinite(state.progress));
    assert.ok(Number.isFinite(state.pose));
    assert.ok(Number.isFinite(state.recoil));
    assert.ok(Number.isFinite(state.impulse));
  }
  assert.ok(prep.progress >= 0 && prep.progress <= 1);
  assert.equal(hit.progress, 1);
  assert.ok(prep.windup > 0);
  assert.ok(hit.impulse >= follow.impulse);
  assert.ok(Math.abs(follow.recoil) <= Math.max(1, Math.abs(hit.recoil) + 1));
});
