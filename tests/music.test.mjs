import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT} from '../scripts/style-catalog.mjs';
import {MOOD_TO_BGM, resolveMusicTrack} from '../scripts/make.mjs';

test('auto BGM mood table uses only verified bundled Mixkit tracks and excludes wx-*', () => {
  const bgmDir = path.join(REPO_ROOT, 'assets/audio/bgm');
  for (const [mood, file] of Object.entries(MOOD_TO_BGM)) {
    assert.ok(!file.startsWith('wx-'), `${mood} must not use wx-* track: ${file}`);
    assert.ok(fs.existsSync(path.join(bgmDir, file)), `missing ${file} for ${mood}`);
    const resolved = resolveMusicTrack('auto', {music: {mode: 'auto', mood}});
    assert.equal(resolved.mode, 'auto');
    assert.equal(path.basename(resolved.path), file);
  }
});

test('resolveMusicTrack supports none, custom existing file, and fails fast on missing file', () => {
  assert.deepEqual(resolveMusicTrack('none', {}), {mode: 'none', path: null, key: 'none'});
  const custom = resolveMusicTrack(path.join(REPO_ROOT, 'assets/audio/bgm/vertigo-597.mp3'), {});
  assert.equal(custom.mode, 'file');
  assert.ok(custom.key.startsWith('file-'));
  assert.throws(() => resolveMusicTrack('/non/existent/track.mp3', {}), /Music file not found/);
});
