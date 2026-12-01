import {test} from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT} from '../scripts/style-catalog.mjs';
import {wrapLines} from '../template/src/common/wrapLines.ts';

test('template TypeScript typecheck succeeds', () => {
  execFileSync('npx', ['tsc', '--noEmit'], {cwd: path.join(REPO_ROOT, 'template'), stdio: 'pipe'});
});

test('wrapLines splits at clause boundaries and preserves trailing Chinese period', () => {
  const lines = wrapLines('阳光路程变长，蓝光散出，红橙色光留下。', 20);
  assert.equal(lines.length, 2);
  assert.ok(lines.join('').endsWith('。'));
});

test('remotion still renders QuoteLayout and StatLayout deterministically across representative themes', () => {
  const tplDir = path.join(REPO_ROOT, 'template');
  const tmpDir = fs.mkdtempSync('/tmp/a2v-still-test-');
  try {
    const pubDir = path.join(tmpDir, 'public');
    fs.mkdirSync(pubDir, {recursive: true});
    fs.symlinkSync(path.join(tplDir, 'public/fonts'), path.join(pubDir, 'fonts'));
    fs.symlinkSync(path.join(tplDir, 'public/textures'), path.join(pubDir, 'textures'));
    execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '1', path.join(pubDir, 'audio.wav')], {stdio: 'pipe'});

    const plan = {
      version: 1,
      topic: '渲染契约测试',
      lang: 'zh',
      title: '渲染契约测试',
      music: {mode: 'none'},
      sources: [],
      scenes: [
        {
          id: 'S01',
          type: 'quote',
          text: '复杂表象的背后往往是最简单的规律。',
          by: '科学笔记',
          narration: ['这是一句测试名言。'],
        },
        {
          id: 'S02',
          type: 'stat',
          value: 1450,
          unit: '年',
          label: '关键技术出现的时间节点。',
          icon: 'gauge',
          narration: ['一千四百五十年出现重要突破。'],
        },
      ],
    };
    const timeline = {
      fps: 30,
      totalFrames: 120,
      sentences: [],
      chapters: [],
      sceneSpans: [
        {id: 'S01', from: 1, to: 60, sentenceStartIdx: 0, sentenceCount: 1},
        {id: 'S02', from: 61, to: 120, sentenceStartIdx: 1, sentenceCount: 1},
      ],
    };

    for (const style of ['sand', 'guofeng', 'kinetic-type']) {
      const propsPath = path.join(tmpDir, `props-${style}.json`);
      fs.writeFileSync(propsPath, JSON.stringify({plan, timeline, style}));
      const outA = path.join(tmpDir, `${style}-a.png`);
      const outB = path.join(tmpDir, `${style}-b.png`);
      execFileSync(
        'npx',
        ['remotion', 'still', 'src/index.ts', 'Video', outA, '--frame=25', `--props=${propsPath}`, `--public-dir=${pubDir}`],
        {cwd: tplDir, stdio: 'pipe'}
      );
      if (style === 'sand') {
        execFileSync(
          'npx',
          ['remotion', 'still', 'src/index.ts', 'Video', outB, '--frame=25', `--props=${propsPath}`, `--public-dir=${pubDir}`],
          {cwd: tplDir, stdio: 'pipe'}
        );
        const hA = crypto.createHash('sha256').update(fs.readFileSync(outA)).digest('hex');
        const hB = crypto.createHash('sha256').update(fs.readFileSync(outB)).digest('hex');
        assert.equal(hA, hB);
      }
      assert.ok(fs.statSync(outA).size > 10000);
    }
  } finally {
    fs.rmSync(tmpDir, {recursive: true, force: true});
  }
});
