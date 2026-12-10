import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {REPO_ROOT} from '../scripts/lib/catalog.mjs';
import {lintFilm} from '../scripts/lib/lint.mjs';
import {writeJson} from '../scripts/lib/files.mjs';
import {runCheck} from '../scripts/lib/check.mjs';

test('lint --film treats heuristic readability, empty events, and hold limits as warnings by default and fails only on --strict or hard errors', async (t) => {
  const runDir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-policy-lint-'));
  const slug = `policy-lint-${Date.now()}`;
  const filmDir = path.join(REPO_ROOT, 'template/src/films', `${slug}__shadow-puppet`);
  t.after(() => {
    fs.rmSync(runDir, {recursive: true, force: true});
    fs.rmSync(filmDir, {recursive: true, force: true});
  });

  fs.mkdirSync(filmDir, {recursive: true});
  writeJson(path.join(runDir, 'film.json'), {
    version: 3,
    slug,
    style: 'shadow-puppet',
    aspect: '16:9',
    filmDir: `template/src/films/${slug}__shadow-puppet`,
    filmFile: `template/src/films/${slug}__shadow-puppet/Film.tsx`,
  });
  writeJson(path.join(runDir, 'script.json'), {
    version: 3,
    topic: '皮影戏台优先级测试',
    title: '皮影戏台测试',
    mood: 'epic',
    sources: [],
    beats: [
      {
        id: 'B1',
        intent: '开场',
        visual: '皮影戏台亮灯。',
        sourceIds: [],
        narration: [
          '油灯亮起，幕后三根竹签挑起千军万马的剪影。',
          '哪怕只是一只手，也能让将士跃马挥戈。',
          '先看肩肘腕三处销钉如何连动成势。',
          '再看灯影远近如何把小皮偶拉成巨影。',
          '这一场好戏，重点从来不是指标而是神韵。',
        ],
      },
      {
        id: 'B2',
        intent: '展开',
        visual: '竹签推拉水袖。',
        sourceIds: [],
        narration: [
          '竹签轻轻一推，水袖顺着关节转出弧度。',
          '牛皮镂空的花纹在暖黄灯光下透出琥珀质感。',
          '花纹越多、光影越透，人物越有筋骨气韵。',
          '哪怕渲染慢几毫秒，也不能削掉这些细节。',
          '画面稳重好看，才是整场戏真正的灵魂。',
        ],
      },
      {
        id: 'B3',
        intent: '收尾',
        visual: '锣声收尾落幕。',
        sourceIds: [],
        narration: [
          '一声铜锣落地，武将收势退回帷幕边缘。',
          '灯焰慢慢收暗，纸面上只余一抹余温。',
          '幕后三签落定，这一出皮影才算真正演活。',
        ],
      },
    ],
  });
  writeJson(path.join(runDir, 'timeline.json'), {
    fps: 30,
    totalFrames: 180,
    beats: [
      {id: 'B1', intent: '开场', from: 1, to: 60, sentenceStartIdx: 0, sentenceCount: 1},
      {id: 'B2', intent: '展开', from: 61, to: 120, sentenceStartIdx: 1, sentenceCount: 1},
      {id: 'B3', intent: '收尾', from: 121, to: 180, sentenceStartIdx: 2, sentenceCount: 1},
    ],
    sentences: [
      {id: 's1', beatId: 'B1', from: 1, to: 60, text: 'a', subs: [{from: 1, to: 60, text: 'a', chars: [1]}]},
      {id: 's2', beatId: 'B2', from: 61, to: 120, text: 'b', subs: [{from: 61, to: 120, text: 'b', chars: [61]}]},
      {id: 's3', beatId: 'B3', from: 121, to: 180, text: 'c', subs: [{from: 121, to: 180, text: 'c', chars: [121]}]},
    ],
  });

  // Case 1: stylistic fontSize < 40 and empty events -> PASS with warnings by default, FAIL under --strict
  fs.writeFileSync(
    path.join(filmDir, 'Film.tsx'),
    `import React from 'react';
import {defineFilm} from '../../core';
export const {Root, resolveProps} = defineFilm({
  style: 'shadow-puppet',
  slug: ${JSON.stringify(slug)},
  defaultAspect: '16:9',
  defaultScript: {version: 3, topic: 'x', title: 'x', mood: 'epic', sources: [], beats: []},
  defaultTimeline: {fps: 30, totalFrames: 180, beats: [], sentences: []},
  buildManifest: ({manifest}) => {
    manifest.text({id: 't1', text: '小字', fromFrame: 1, writeEndFrame: 5, toFrame: 120, fontSize: 32, box: [100, 100, 300, 180]});
  },
  Component: () => <div />,
});
`
  );

  const advisoryRes = await lintFilm(runDir, {typecheck: false});
  assert.equal(advisoryRes.passed, true);
  assert.ok(advisoryRes.warnings.some((w) => /fontSize 32 < 40px/.test(w)));
  assert.ok(advisoryRes.warnings.some((w) => /must not be empty/.test(w)));

  const strictRes = await lintFilm(runDir, {typecheck: false, strict: true});
  assert.equal(strictRes.passed, false);
  assert.ok(strictRes.violations.some((v) => /fontSize 32 < 40px/.test(v)));
  assert.ok(strictRes.violations.some((v) => /must not be empty/.test(v)));

  // Case 2: safe area overflow remains a hard violation even without --strict
  fs.writeFileSync(
    path.join(filmDir, 'Film.tsx'),
    fs.readFileSync(path.join(filmDir, 'Film.tsx'), 'utf8').replace('[100, 100, 300, 180]', '[100, 880, 300, 960]')
  );
  const hardRes = await lintFilm(runDir, {typecheck: false});
  assert.equal(hardRes.passed, false);
  assert.ok(hardRes.violations.some((v) => /safe area/.test(v)));
});

test('a2v check --help documents --strict and a2v check rejects broken provenance even without --strict', () => {
  const help = spawnSync(process.execPath, ['scripts/a2v.mjs', 'check', '--help'], {cwd: REPO_ROOT, encoding: 'utf8'});
  assert.equal(help.status, 0);
  assert.match(help.stdout, /--strict/);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-policy-check-'));
  try {
    writeJson(path.join(dir, 'film.json'), {slug: 'probe', style: 'shadow-puppet'});
    const res = spawnSync(process.execPath, ['scripts/a2v.mjs', 'check', '--film', dir], {cwd: REPO_ROOT, encoding: 'utf8'});
    assert.equal(res.status, 1);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
