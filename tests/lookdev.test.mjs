import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {REPO_ROOT, TEMPLATE_DIR} from '../scripts/lib/catalog.mjs';
import {readJson, writeJson} from '../scripts/lib/files.mjs';
import {runInit} from '../scripts/lib/init.mjs';
import {planLookdevKeyframes, planLookdevTextCrops, runLookdev} from '../scripts/lib/lookdev.mjs';

function temporary(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-lookdev-')));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  return root;
}

test('planLookdevKeyframes selects 8..12 sorted frames covering shot entries, text peak, action peak, and finale', () => {
  const timeline = {
    fps: 30,
    totalFrames: 360,
    beats: [
      {id: 'B1', from: 1, to: 120},
      {id: 'B2', from: 121, to: 240},
      {id: 'B3', from: 241, to: 360},
    ],
  };
  const manifest = {
    shotStarts: [1, 61, 121, 241],
    texts: [
      {id: 't-head', text: '主标题', fontSize: 68, box: [80, 90, 520, 180], fromFrame: 3, writeEndFrame: 24, toFrame: 110},
      {id: 't-dense-a', text: '高密度推导式 A = B × C + D', fontSize: 42, box: [80, 240, 640, 320], fromFrame: 130, writeEndFrame: 165, toFrame: 235},
      {id: 't-dense-b', text: '最小字号边界备注 40px', fontSize: 40, box: [80, 340, 480, 400], fromFrame: 140, writeEndFrame: 165, toFrame: 235},
    ],
    events: [
      {type: 'chalk_tick', frame: 10, gain: 0.2},
      {type: 'slam', frame: 200, gain: 0.8},
      {type: 'bell', frame: 202, gain: 0.6},
    ],
  };

  const frames = planLookdevKeyframes({timeline, manifest});
  assert.ok(frames.length >= 8 && frames.length <= 12, `Expected 8..12 frames, got ${frames.length}`);
  assert.deepEqual(
    frames.map((f) => f.frame),
    [...frames.map((f) => f.frame)].sort((a, b) => a - b)
  );
  assert.ok(frames.some((f) => f.frame === 3 && f.kind === 'shot-entry'));
  assert.ok(frames.some((f) => f.frame === 63 && f.kind === 'shot-entry'));
  assert.ok(frames.some((f) => f.frame === 165 && f.kind === 'text-peak'));
  assert.ok(frames.some((f) => (f.frame === 200 || f.frame === 202) && f.kind === 'action-peak'));
  assert.ok(frames.some((f) => f.frame === 358 && f.kind === 'finale'));

  const crowdedShots = Array.from({length: 20}, (_, i) => 1 + i * 18);
  const capped = planLookdevKeyframes({timeline, manifest: {...manifest, shotStarts: crowdedShots}});
  assert.equal(capped.length, 12);

  const emptyManifest = planLookdevKeyframes({timeline, manifest: {texts: [], events: []}});
  assert.equal(emptyManifest.length, 8);

  const tinyTimeline = {fps: 30, totalFrames: 5, beats: [{id: 'B1', from: 1, to: 5}]};
  const tiny = planLookdevKeyframes({timeline: tinyTimeline, manifest: {texts: [], events: []}});
  assert.equal(tiny.length, 5);

  const colliding = planLookdevKeyframes({
    timeline,
    manifest: {
      shotStarts: [1, 121, 241],
      texts: [
        {id: 't1', text: '重叠峰值文本一', fontSize: 40, box: [80, 120, 480, 200], fromFrame: 10, writeEndFrame: 60, toFrame: 115},
        {id: 't2', text: '重叠峰值文本二', fontSize: 40, box: [80, 220, 480, 300], fromFrame: 130, writeEndFrame: 165, toFrame: 235},
      ],
      events: [
        {type: 'slam', frame: 3, gain: 0.95},
        {type: 'stamp', frame: 60, gain: 0.9},
        {type: 'bell', frame: 165, gain: 0.85},
        {type: 'chalk_tick', frame: 290, gain: 0.5},
      ],
    },
  });
  assert.ok(colliding.some((f) => f.frame === 3 && f.kind === 'shot-entry'), 'opening shot-entry must not be overwritten by event@3');
  assert.ok(colliding.some((f) => f.frame === 290 && f.kind === 'action-peak'), 'non-colliding action-peak must still be picked');

  // Crowded match-cuts in B2 must not starve B1/B3 settled beat bodies or waste action-peak 2 frames from shotStart+2
  const matchCutFilm = planLookdevKeyframes({
    timeline: {
      fps: 30,
      totalFrames: 360,
      beats: [
        {id: 'B01', from: 1, to: 84},
        {id: 'B02', from: 85, to: 180},
        {id: 'B03', from: 181, to: 282},
        {id: 'B04', from: 283, to: 360},
      ],
    },
    manifest: {
      shotStarts: [1, 85, 113, 128, 160, 181, 283],
      texts: [],
      events: [
        {type: 'shutter_snap', frame: 85, gain: 0.9},
        {type: 'slam', frame: 43, gain: 0.55},
      ],
    },
  });
  assert.ok(!matchCutFilm.some((f) => f.frame === 85), 'event@85 adjacent to shot-entry@87 must yield to non-adjacent action-peak@43');
  assert.ok(matchCutFilm.some((f) => f.frame === 43 && f.kind === 'action-peak'));
  assert.ok(matchCutFilm.some((f) => f.frame >= 210 && f.frame <= 265), 'uncovered B03 settled body must be sampled');
  const shotEntryTags = matchCutFilm.filter((f) => f.kind === 'shot-entry').map((f) => f.tag);
  assert.equal(new Set(shotEntryTags).size, shotEntryTags.length, 'intra-beat shot-entry tags must be unique');
});

test('planLookdevTextCrops picks smallest fontSize and highest density blocks and flags safeBottom overflow', () => {
  const crops = planLookdevTextCrops({
    texts: [
      {id: 'big', text: '大字', fontSize: 88, box: [100, 100, 600, 240], fromFrame: 1, writeEndFrame: 15, toFrame: 90},
      {id: 'small', text: '小字注解', fontSize: 40, box: [100, 860, 360, 930], fromFrame: 20, writeEndFrame: 40, toFrame: 120},
      {
        id: 'dense',
        text: '这是一段在紧凑包围盒内排布的高密度长说明文字',
        fontSize: 44,
        box: [100, 300, 420, 360],
        fromFrame: 30,
        writeEndFrame: 55,
        toFrame: 150,
      },
    ],
    totalFrames: 180,
    width: 1920,
    height: 1080,
    safeBottom: 910,
  });
  assert.equal(crops.length, 2);
  assert.equal(crops[0].id, 'small');
  assert.equal(crops[0].reason, 'min-fontSize');
  assert.equal(crops[0].overflowsSafeBottom, true);
  assert.equal(crops[1].id, 'dense');
  assert.equal(crops[1].reason, 'max-density');
  assert.equal(crops[1].overflowsSafeBottom, false);

  assert.deepEqual(
    planLookdevTextCrops({texts: [], totalFrames: 90, width: 1920, height: 1080, safeBottom: 910}),
    []
  );
});

test('runLookdev rejects unauthored scaffold, shares one browser session across 0.5x grid and 1:1 native crops, and emits lookdev_sheet.jpg', async (t) => {
  const help = spawnSync(process.execPath, ['scripts/a2v.mjs', 'lookdev', '--help'], {cwd: REPO_ROOT, encoding: 'utf8'});
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /Usage: node scripts\/a2v\.mjs lookdev/);

  const root = temporary(t);
  const slug = `lookdev-unit-${Date.now()}`;
  const runDir = path.join(root, 'run');
  const initRes = runInit(['--topic', '预检板单测', '--style', 'chalkboard', '--slug', slug, '--out', runDir]);
  t.after(() => fs.rmSync(initRes.filmDir, {recursive: true, force: true}));

  const timeline = {
    fps: 30,
    totalFrames: 180,
    beats: [
      {id: 'B01', from: 1, to: 60},
      {id: 'B02', from: 61, to: 120},
      {id: 'B03', from: 121, to: 180},
    ],
    sentences: [],
  };
  writeJson(path.join(runDir, 'script.json'), {
    version: 3,
    topic: '预检板单测',
    title: '预检板单测',
    mood: 'knowledge',
    sources: [],
    beats: [],
  });
  writeJson(path.join(runDir, 'timeline.json'), timeline);

  await assert.rejects(runLookdev(['--film', runDir]), /A2V_SCAFFOLD_UNAUTHORED/);

  const authoredSrc = fs
    .readFileSync(path.join(initRes.filmDir, 'Film.tsx'), 'utf8')
    .replace(/^\/\/ A2V_SCAFFOLD_UNAUTHORED.*\n/m, '')
    .replace(/\nexport const A2V_SCAFFOLD_UNAUTHORED = true;\n/, '\n')
    .replace(/\s*if \(A2V_SCAFFOLD_UNAUTHORED\) \{\n[\s\S]*?\n  \}\n/g, '\n');
  fs.writeFileSync(path.join(initRes.filmDir, 'Film.tsx'), authoredSrc);

  const require = createRequire(import.meta.url);
  const pkg = require.resolve(path.join(TEMPLATE_DIR, 'node_modules/@remotion/renderer'));
  const original = require(pkg);
  t.after(() => {
    require.cache[pkg].exports = original;
  });

  let openBrowserCalls = 0;
  const stillCalls = [];
  require.cache[pkg].exports = {
    ...original,
    ensureBrowser: async () => ({path: 'offline'}),
    openBrowser: async () => {
      openBrowserCalls++;
      return {close: async () => {}};
    },
    selectComposition: async ({inputProps, puppeteerInstance}) => {
      assert.ok(puppeteerInstance);
      return {
        id: 'Film',
        durationInFrames: 180,
        width: 1920,
        height: 1080,
        fps: 30,
        props: {
          ...inputProps,
          manifest: {
            shotStarts: [1, 61, 121],
            events: [{type: 'chalk_tick', frame: 30, gain: 0.4}, {type: 'bell', frame: 95, gain: 0.7}],
            texts: [
              {id: 'min-text', text: '最小字号 40px', fontSize: 40, box: [80, 120, 420, 180], fromFrame: 5, writeEndFrame: 25, toFrame: 120},
              {id: 'dense-text', text: '同帧高密度公式推导 6÷3=2', fontSize: 44, box: [80, 220, 520, 280], fromFrame: 5, writeEndFrame: 25, toFrame: 120},
            ],
          },
        },
      };
    },
    renderStill: async ({frame, output, scale = 1, puppeteerInstance}) => {
      assert.ok(puppeteerInstance);
      stillCalls.push({frame, scale});
      const w = Math.round(1920 * scale);
      const h = Math.round(1080 * scale);
      execFileSync('ffmpeg', [
        '-y',
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        `testsrc2=s=${w}x${h}:r=30:d=0.1`,
        '-frames:v',
        '1',
        output,
      ]);
      return {buffer: Buffer.from(`f-${frame}-${scale}`)};
    },
  };

  const summary = await runLookdev(['--film', runDir]);
  assert.equal(openBrowserCalls, 1, 'lookdev must execute within a single browser session');
  assert.ok(summary.keyframes.length >= 8 && summary.keyframes.length <= 12);
  assert.equal(summary.textCrops.length, 2);
  assert.equal(stillCalls.filter((c) => c.scale === 0.5).length, summary.keyframes.length);
  assert.equal(
    stillCalls.filter((c) => c.scale === 1).length,
    1,
    'two TextBlocks sharing writeEndFrame=25 must reuse one native 1080p still render'
  );
  assert.ok(fs.statSync(summary.sheetPath).size > 10000);
  assert.equal(summary.width, 20 * 2 + 3 * 960 + 2 * 12);
  assert.deepEqual(readJson(path.join(runDir, 'lookdev.json')).keyframes, summary.keyframes);

  const repoRootOut = path.join(REPO_ROOT, `.lookdev-test-${Date.now()}.jpg`);
  t.after(() => fs.rmSync(repoRootOut, {force: true}));
  const repoOutSummary = await runLookdev(['--film', runDir, '--out', repoRootOut]);
  assert.equal(repoOutSummary.sheetPath, repoRootOut);
  assert.ok(fs.statSync(repoRootOut).size > 10000);

  await assert.rejects(
    runLookdev(['--film', runDir, '--out', path.join(initRes.filmDir, 'inside.jpg')]),
    /cannot be inside film source directory/
  );
  await assert.rejects(
    runLookdev(['--film', runDir, '--aspect', '9:16']),
    /Unknown flag for lookdev: --aspect/
  );
});
