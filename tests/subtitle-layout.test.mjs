import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {REPO_ROOT} from '../scripts/lib/catalog.mjs';
import {bundleAndSelect, createTempPublicDir} from '../scripts/lib/remotion-host.mjs';
import {loadTemplate} from './fixtures/load-template.mjs';

const {layoutSubtitle, pillTextColor} = loadTemplate('core/Subtitles.tsx');

test('measured layout accounts for pill padding, margins and tracking and preserves graphemes', () => {
  const cluster = '👩🏽‍🔬';
  const count = (s) => [...new Intl.Segmenter().segment(s)].length;
  const measure = (s) => count(s) * 60;
  for (const [text, word, expected] of [
    ['短句', '甲', 1],
    ['甲'.repeat(28), '甲', 2],
    ['甲乙'.repeat(14), '甲', 2],
    [cluster.repeat(32), cluster.repeat(32), 2],
  ]) {
    const rows = layoutSubtitle(text, [{text: word, role: 'A'}], [], measure);
    assert.equal(rows.length, expected);
    assert.equal(
      rows
        .flat()
        .map((t) => t.text)
        .join(''),
      text
    );
    for (const row of rows) {
      assert.ok(row.reduce((w, t) => w + measure(t.text) + (t.role === 'A' ? 32 : 0), 0) <= 1752);
      if (text.startsWith(cluster)) {
        assert.equal(row[0].role, 'A');
        assert.equal(row[0].text, cluster.repeat(count(row[0].text)));
      }
    }
  }
  assert.throws(() => layoutSubtitle('甲'.repeat(65), [], [], measure), /cannot fit/);
  assert.equal(pillTextColor('rgb(255,255,255)'), '#18130e');
  assert.equal(pillTextColor('#00e000'), '#18130e');
  assert.equal(pillTextColor('#123'), '#ffffff');
  assert.throws(() => pillTextColor('var(--unknown)'), /explicit/);
  assert.throws(() => pillTextColor('rgba(255,255,255,0.5)'), /explicit/);
});

test('Chromium renders exact cue pixels and measures every decorated glyph inside the subtitle band', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'subtitle-pixels-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const pubDir = createTempPublicDir(dir, 'det', 4);
  const entryPath = path.join(REPO_ROOT, 'tests/fixtures/subtitle-film.tsx');
  const selected = await bundleAndSelect({entryPath, pubDir, inputProps: {}});
  const opts = {
    composition: selected.composition,
    serveUrl: selected.serveUrl,
    browserExecutable: selected.browserExecutable,
    imageFormat: 'png',
    logLevel: 'error',
  };
  for (const frame of [0, 25, 26, 97, 98, 99, 100, 101, 102, 103]) {
    const {buffer} = await selected.renderer.renderStill({...opts, frame});
    const band = execFileSync(
      'ffmpeg',
      ['-v', 'error', '-i', 'pipe:0', '-vf', 'crop=1752:170:84:910', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'],
      {input: buffer}
    );
    assert.equal(
      band.some((c) => c > 100),
      ![25, 98].includes(frame),
      'physical frame ' + frame
    );
  }
  const disabled = await bundleAndSelect({entryPath, pubDir, inputProps: {noSubtitles: true}});
  await disabled.renderer.renderStill({
    ...opts,
    serveUrl: disabled.serveUrl,
    composition: disabled.composition,
    inputProps: {noSubtitles: true},
    frame: 26,
  });
});
