import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseArgs, topicSlug} from '../scripts/make.mjs';

test('parseArgs accepts minimal topic + style with default music=auto and auto-derived out dir', () => {
  const parsed = parseArgs(['node', 'make.mjs', '--topic', '为什么天空是蓝色的', '--style', '沙画']);
  assert.equal(parsed.topic, '为什么天空是蓝色的');
  assert.equal(parsed.style, 'sand');
  assert.equal(parsed.music, 'auto');
  assert.ok(parsed.out.endsWith(topicSlug('为什么天空是蓝色的')));
});

test('parseArgs supports optional content, music, and out flags', () => {
  const parsed = parseArgs([
    'node',
    'make.mjs',
    '--topic',
    'Kindle 电子书阅读器',
    '--style',
    'dark-tech',
    '--content',
    'notes.md',
    '--music',
    'none',
    '--out',
    '/tmp/out-test',
  ]);
  assert.equal(parsed.style, 'dark-tech');
  assert.equal(parsed.content, 'notes.md');
  assert.equal(parsed.music, 'none');
  assert.equal(parsed.out, '/tmp/out-test');
});

test('parseArgs fails fast on missing topic, unknown style, or unknown flags', () => {
  assert.throws(() => parseArgs(['node', 'make.mjs', '--style', 'sand']), /--topic is required/);
  assert.throws(() => parseArgs(['node', 'make.mjs', '--topic', 'x', '--style', 'bogus']), /Unknown style/);
  assert.throws(() => parseArgs(['node', 'make.mjs', '--topic', 'x', '--style', 'sand', '--mode', 'fast']), /Unknown flag/);
});
