import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {REPO_ROOT, loadCatalog} from '../scripts/lib/catalog.mjs';
import {checkDeterminism} from '../scripts/lib/check.mjs';
import {createTempPublicDir} from '../scripts/lib/remotion-host.mjs';

test('every implemented demo film renders deterministically across reversed frame orders', async () => {
  const catalog = loadCatalog();
  const implemented = catalog.styles.filter((s) => s.implemented);
  assert.ok(implemented.length >= 2);

  for (const s of implemented) {
    const entryPath = path.join(REPO_ROOT, s.demoDir, 'entry.tsx');
    const runDir = path.join(REPO_ROOT, 'runs', `demo-${s.id}`, s.id);
    const script = JSON.parse(fs.readFileSync(path.join(runDir, 'script.json'), 'utf8'));
    const timeline = JSON.parse(fs.readFileSync(path.join(runDir, 'timeline.json'), 'utf8'));
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `a2v-det-${s.id}-`));
    const pubDir = createTempPublicDir(tmpDir, 'det', 2);
    try {
      const det = await checkDeterminism({
        entryPath,
        pubDir,
        inputProps: {style: s.id, slug: `demo-${s.id}`, script, timeline, audioSrc: 'audio.wav'},
        totalFrames: timeline.totalFrames,
      });
      assert.equal(det.passed, true, `Determinism failed for ${s.id}: ${JSON.stringify(det.mismatches)}`);
    } finally {
      fs.rmSync(tmpDir, {recursive: true, force: true});
    }
  }
});
