import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {REPO_ROOT} from '../scripts/lib/catalog.mjs';
import {RICHNESS_THRESHOLD, checkReadability, measureRichness} from '../scripts/lib/check.mjs';

test('checkReadability enforces visible hold time, fontSize >= 40, and 170px subtitle exclusion', () => {
  const passRes = checkReadability(
    [
      {
        id: 'ok-1',
        text: '天空为什么是蓝色', // 8 CJK => 8/4.5 + 1.0 = 2.78s = 84 frames
        fromFrame: 10,
        writeEndFrame: 30,
        toFrame: 120, // 91 frames = 3.03s
        fontSize: 64,
        box: [200, 200, 800, 280],
      },
    ],
    30
  );
  assert.equal(passRes.passed, true);

  const tooShort = checkReadability(
    [
      {
        id: 'short-1',
        text: '天空为什么是蓝色',
        fromFrame: 10,
        writeEndFrame: 30,
        toFrame: 60, // 1.03s < 2.78s
        fontSize: 64,
        box: [200, 200, 800, 280],
      },
    ],
    30
  );
  assert.equal(tooShort.passed, false);
  assert.ok(tooShort.violations[0].includes('visible'));

  const inSubBand = checkReadability(
    [
      {
        id: 'sub-1',
        text: '蓝光',
        fromFrame: 10,
        writeEndFrame: 20,
        toFrame: 120,
        fontSize: 48,
        box: [200, 880, 400, 940],
      },
    ],
    30
  );
  assert.equal(inSubBand.passed, false);
  assert.ok(inSubBand.violations[0].includes('safe area'));

  const tooSmall = checkReadability(
    [
      {
        id: 'small-1',
        text: '蓝光',
        fromFrame: 10,
        writeEndFrame: 20,
        toFrame: 120,
        fontSize: 32,
        box: [200, 200, 300, 240],
      },
    ],
    30
  );
  assert.equal(tooSmall.passed, false);
  assert.ok(tooSmall.violations[0].includes('fontSize'));
});

test('measureRichness strictly rejects legacy card-based baseline films', () => {
  const flatOld = path.join(REPO_ROOT, 'runs/sky/flat.mp4');
  const kineticOld = path.join(REPO_ROOT, 'runs/print/kinetic-type.mp4');
  const rFlat = measureRichness(flatOld, RICHNESS_THRESHOLD);
  const rKinetic = measureRichness(kineticOld, RICHNESS_THRESHOLD);
  assert.equal(rFlat.passed, false, `Expected runs/sky/flat.mp4 to fail richness (${rFlat.meanDiff} vs ${RICHNESS_THRESHOLD})`);
  assert.equal(rKinetic.passed, false, `Expected runs/print/kinetic-type.mp4 to fail richness (${rKinetic.meanDiff} vs ${RICHNESS_THRESHOLD})`);
});
