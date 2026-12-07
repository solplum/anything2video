import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {REPO_ROOT} from '../scripts/lib/catalog.mjs';
import {lintRepo} from '../scripts/lib/lint.mjs';
import {scanSourceHygiene} from '../scripts/lib/remotion-host.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

test('lintRepo passes on all styles, demos, foley types, and catalog IDs', () => {
  const res = lintRepo();
  assert.equal(res.passed, true, res.violations.join('\n'));
});

test('scanSourceHygiene rejects backdropFilter, useCurrentFrame, transformed img, and text/blur inside transformed <g>', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-hygiene-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));

  const cases = [
    ['backdrop.tsx', 'export const A = () => <div style={{backdropFilter: "blur(4px)"}} />;', /backdropFilter/],
    ['frame.tsx', 'import {useCurrentFrame} from "remotion"; export const f = () => useCurrentFrame();', /useCurrentFrame/],
    ['img.tsx', 'export const I = () => <img src="x.png" style={{transform: "scale(1.2)"}} />;', /<img>/],
    ['gtext.tsx', 'export const G = () => <svg><g transform="scale(2)"><text x={0} y={0}>hi</text></g></svg>;', /<text>/],
    ['gblur.tsx', 'export const B = () => <svg><g transform={svgCameraTransform(cam)}><defs><filter><feGaussianBlur stdDeviation="2"/></filter></defs></g></svg>;', /<feGaussianBlur>/],
  ];

  for (const [name, code, rx] of cases) {
    const sub = path.join(dir, name);
    fs.mkdirSync(sub);
    fs.writeFileSync(path.join(sub, 'Film.tsx'), code);
    const issues = scanSourceHygiene(sub);
    assert.ok(issues.some((m) => rx.test(m)), `Expected ${rx} in issues for ${name}: ${JSON.stringify(issues)}`);
  }

  // Comments and <foreignObject><div> inside transformed <g> are allowed.
  const okDir = path.join(dir, 'ok');
  fs.mkdirSync(okDir);
  fs.writeFileSync(
    path.join(okDir, 'Film.tsx'),
    `// useCurrentFrame() and backdropFilter in comments do not trigger\nexport const Ok = () => <svg><g transform="scale(1.5)"><foreignObject><div>ok</div></foreignObject></g></svg>;\n`
  );
  assert.deepEqual(scanSourceHygiene(okDir), []);
});

test('a2v schema and subcommand --help return valid machine-readable output', () => {
  const r = spawnSync(process.execPath, ['scripts/a2v.mjs', 'schema', 'script'], {cwd: REPO_ROOT, encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr);
  const schema = JSON.parse(r.stdout);
  assert.equal(schema.version, 3);
  assert.ok(schema.moods.includes('epic'));
  assert.equal(schema.limits.zh.standard.maxLine, 28);

  const helpRes = spawnSync(process.execPath, ['scripts/a2v.mjs', 'lint', '--help'], {cwd: REPO_ROOT, encoding: 'utf8'});
  assert.equal(helpRes.status, 0, helpRes.stderr);
  assert.match(helpRes.stdout, /Usage: node scripts\/a2v\.mjs lint/);
});

test('a2v lint --film --no-typecheck validates a complete 9:16 film and catches unsafe box', (t) => {
  const runDir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-lint-run-'));
  const slug = `lint-test-${Date.now()}`;
  const filmDir = path.join(REPO_ROOT, 'template/src/films', `${slug}__silhouette-cinema`);
  t.after(() => {
    fs.rmSync(runDir, {recursive: true, force: true});
    fs.rmSync(filmDir, {recursive: true, force: true});
  });

  fs.mkdirSync(filmDir, {recursive: true});
  fs.writeFileSync(
    path.join(runDir, 'film.json'),
    JSON.stringify({
      version: 3,
      slug,
      style: 'silhouette-cinema',
      aspect: '9:16',
      filmDir: `template/src/films/${slug}__silhouette-cinema`,
      filmFile: `template/src/films/${slug}__silhouette-cinema/Film.tsx`,
    })
  );
  fs.writeFileSync(
    path.join(runDir, 'script.json'),
    JSON.stringify({
      version: 3,
      topic: '测试关隘',
      title: '测试标题',
      mood: 'epic',
      sources: [],
      beats: [
        {
          id: 'B1',
          intent: '开场',
          visual: '山脊远景。',
          sourceIds: [],
          narration: [
            '黑夜里的烽燧何时亮起？',
            '先从关外第一座土台说起，夜风吹过砂砾。',
            '守卒抬眼望向西天，手里握紧火把与木柴。',
            '只要一点火星腾空，整条驿道便随之苏醒。',
            '三百里戈壁的传讯，全靠这一瞬间。',
          ],
        },
        {
          id: 'B2',
          intent: '展开',
          visual: '火光传递。',
          sourceIds: [],
          narration: [
            '三百里驿道如何在一炷香内传遍军情？',
            '狼烟与炬火交替接力，每座墩台相距十余里。',
            '白昼举烟柱，夜间点明火，按次序逐台应和。',
            '风沙再大，高台顶端的火盆也必须始终清晰。',
            '每一道火光落地，都是下一座烽燧起燃的号令。',
          ],
        },
        {
          id: 'B3',
          intent: '收束',
          visual: '破晓收尾。',
          sourceIds: [],
          narration: [
            '天明之时，军报已经准时送抵中军大帐。',
            '关外风沙渐息，孤台石垛上只余微弱余烬。',
            '这一道接力微光，守住了万里边关的安宁。',
          ],
        },
      ],
    })
  );
  fs.writeFileSync(
    path.join(runDir, 'timeline.json'),
    JSON.stringify({
      fps: 30,
      totalFrames: 180,
      beats: [
        {id: 'B1', intent: '开场', from: 1, to: 60, sentenceStartIdx: 0, sentenceCount: 1},
        {id: 'B2', intent: '展开', from: 61, to: 120, sentenceStartIdx: 1, sentenceCount: 1},
        {id: 'B3', intent: '收束', from: 121, to: 180, sentenceStartIdx: 2, sentenceCount: 1},
      ],
      sentences: [
        {id: 's1', beatId: 'B1', from: 1, to: 60, text: 'a', subs: [{from: 1, to: 60, text: 'a', chars: [1]}]},
        {id: 's2', beatId: 'B2', from: 61, to: 120, text: 'b', subs: [{from: 61, to: 120, text: 'b', chars: [61]}]},
        {id: 's3', beatId: 'B3', from: 121, to: 180, text: 'c', subs: [{from: 121, to: 180, text: 'c', chars: [121]}]},
      ],
    })
  );
  fs.writeFileSync(
    path.join(filmDir, 'Film.tsx'),
    `import React from 'react';
import {defineFilm} from '../../core';
export const {Root, resolveProps} = defineFilm({
  style: 'silhouette-cinema',
  slug: ${JSON.stringify(slug)},
  defaultAspect: '9:16',
  defaultScript: {version: 3, topic: 'x', title: 'x', mood: 'epic', sources: [], beats: []},
  defaultTimeline: {fps: 30, totalFrames: 180, beats: [], sentences: []},
  buildManifest: ({manifest}) => {
    manifest.text({id: 't1', text: '关外', fromFrame: 1, writeEndFrame: 10, toFrame: 120, fontSize: 56, box: [80, 1400, 300, 1580]});
    manifest.event({type: 'ember_whoosh', frame: 5});
  },
  Component: () => <div />,
});
`
  );

  const okRes = spawnSync(process.execPath, ['scripts/a2v.mjs', 'lint', '--film', runDir, '--no-typecheck'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  assert.equal(okRes.status, 0, okRes.stderr + okRes.stdout);

  // Break safeBottom (> 1600 in 9:16) and check fast failure.
  fs.writeFileSync(
    path.join(filmDir, 'Film.tsx'),
    fs.readFileSync(path.join(filmDir, 'Film.tsx'), 'utf8').replace('1580', '1650')
  );
  const badRes = spawnSync(process.execPath, ['scripts/a2v.mjs', 'lint', '--film', runDir, '--no-typecheck'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  assert.equal(badRes.status, 1);
  assert.match(badRes.stderr, /safe area/);
});

test('R4: scanSourceHygiene rejects inverse 1.777x scale hacks, a2v schema motion exposes Gate 9 bounds, and SilhouetteStage supports nativeCoords', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-inv-scale-'));
  try {
    fs.writeFileSync(path.join(dir, 'Film.tsx'), 'export const X = () => <svg><g transform="scale(1.77777778)" /></svg>;');
    const issues = scanSourceHygiene(dir);
    assert.ok(issues.some((m) => m.includes('Inverse stage scale hack')), JSON.stringify(issues));
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }

  const r = spawnSync(process.execPath, ['scripts/a2v.mjs', 'schema', 'motion'], {cwd: REPO_ROOT, encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr);
  const motion = JSON.parse(r.stdout);
  assert.equal(motion.lagFrames, 15);
  assert.equal(motion.maxDeadRunFrames, 36);
  assert.equal(motion.minActiveRatio, 0.15);

  const React = templateRequire('react');
  const {renderToStaticMarkup} = templateRequire('react-dom/server');
  const stubCtx = {
    frame: 10,
    fps: 30,
    width: 1080,
    height: 1920,
    safeBottom: 1600,
    time: {totalFrames: 120, cueAt: () => null, beat: () => ({from: 1, to: 120}), sentence: () => ({from: 1, to: 120}), mark: () => 1},
    script: {version: 3, topic: 't', title: 't', mood: 'epic', sources: [], beats: []},
    hanziData: {},
    noSubtitles: true,
  };
  const {SilhouetteStage} = loadTemplate('styles/silhouette-cinema/stage.tsx', {react: {...React, useContext: () => stubCtx}});
  const slotHtml = renderToStaticMarkup(React.createElement(SilhouetteStage, {showArmy: false}));
  assert.ok(slotHtml.includes('data-stage-fit="portrait-fit"'));
  const nativeHtml = renderToStaticMarkup(React.createElement(SilhouetteStage, {showArmy: false, nativeCoords: true}));
  assert.ok(nativeHtml.includes('data-stage-fit="portrait-native"'));
  assert.ok(!nativeHtml.includes('scale(0.5625)'));
});
