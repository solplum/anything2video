import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderScriptMarkdown, validateScript} from '../scripts/lib/check-script.mjs';

function makeValidScript() {
  const line = '这是一段用于校验脚本结构的规范中文旁白句子，长度合适。'; // 25 chars
  return {
    version: 3,
    topic: '测试主题',
    title: '测试主题',
    mood: 'knowledge',
    sources: [{id: 'S1', title: '测试词条', url: 'https://zh.wikipedia.org/wiki/Test'}],
    beats: [
      {
        id: 'B01',
        intent: '开场抛出核心反差问题',
        sourceIds: ['S1'],
        visual: '黑板上写出反差数字',
        narration: [
          '为什么同一束光穿过空气，会单独把天空染蓝？',
          line,
          line,
        ],
      },
      {
        id: 'B02',
        intent: '解释瑞利散射核心机制',
        sourceIds: ['S1'],
        visual: '展示波长散射对比',
        narration: [line, line, line],
      },
      {
        id: 'B03',
        intent: '总结并呼应开场',
        sourceIds: ['S1'],
        visual: '拉出全景并圈出答案',
        narration: [line, line, line],
      },
    ],
  };
}

test('validateScript passes valid beat script and renders script.md', () => {
  const script = makeValidScript();
  const errors = validateScript(script, script.sources);
  assert.deepEqual(errors, []);
  const md = renderScriptMarkdown(script, {grounded: true, sources: script.sources});
  assert.ok(md.includes('### B01'));
  assert.ok(md.includes('[S1] 测试词条'));
});

test('validateScript enforces 200-420 chars, <=28 line, no layout fields, no meta words, and hook', () => {
  const badLayout = makeValidScript();
  badLayout.beats[0].type = 'title';
  assert.ok(validateScript(badLayout, badLayout.sources).some((e) => e.includes('forbidden layout/skin field')));

  const badMeta = makeValidScript();
  badMeta.beats[1].narration[0] = '根据维基资料显示这是对的。';
  assert.ok(validateScript(badMeta, badMeta.sources).some((e) => e.includes('forbidden meta-narration word')));

  const badHook = makeValidScript();
  badHook.beats[0].narration[0] = '大家好，今天我们来聊一个问题。';
  assert.ok(validateScript(badHook, badHook.sources).some((e) => e.includes('generic greeting')));

  const badLen = makeValidScript();
  badLen.beats[1].narration[0] = '一二三四五六七八九十一二三四五六七八九十一二三四五六七八九十';
  assert.ok(validateScript(badLen, badLen.sources).some((e) => e.includes('> 28')));

  const badSource = makeValidScript();
  badSource.beats[1].sourceIds = ['S99'];
  assert.ok(validateScript(badSource, badSource.sources).some((e) => e.includes('missing from script.sources')));

  const tooShort = makeValidScript();
  tooShort.beats.forEach((b) => {
    b.narration = ['太短了。'];
  });
  assert.ok(validateScript(tooShort, tooShort.sources).some((e) => e.includes('200..420')));
});

test('every cited record matches research, while uncited records may be omitted', () => {
  const s = makeValidScript();
  const [source] = s.sources;
  for (const rs of [[{...source, id: 'S9'}], [{...source, url: 'inline://user-content'}], [source, source]]) {
    assert.ok(validateScript(s, rs).length > 0);
  }
  assert.deepEqual(validateScript(s, [source, {...source, id: 'unused', url: 'file:///tmp/source'}]), []);
  assert.ok(validateScript({...s, sources: [source, source]}).some((e) => /duplicate/.test(e)));
  assert.match(renderScriptMarkdown(s, {grounded: true, sources: []}), /Grounded: false/);
});

test('narration interchange rejects directives, separators and anchor-only text with line identity', () => {
  for (const line of ['# note', '@EN: text', '| |', '{#name}|', 'one\n# CHAPTER 7 another', 42]) {
    const s = makeValidScript();
    s.beats[0].narration[0] = line;
    assert.ok(validateScript(s).some((e) => e.includes('B01') && e.includes('narration[0]')));
  }
  const s = makeValidScript();
  s.beats[0].narration[0] = '甲|{#first}乙';
  assert.deepEqual(validateScript(s), []);

  // {#anchor} markers must neither trigger false >28 line-length errors nor mask generic hooks or fake 200-char minimum
  const withLongAnchor = makeValidScript();
  withLongAnchor.beats[1].narration[0] = '无论把圆盖转到哪个角度{#manhole-diagonal-rotate}，跨度始终等于直径。';
  assert.deepEqual(validateScript(withLongAnchor, withLongAnchor.sources), []);

  const anchoredGreeting = makeValidScript();
  anchoredGreeting.beats[0].narration[0] = '{#intro-hook}大家好，今天我们来聊井盖。';
  assert.ok(validateScript(anchoredGreeting, anchoredGreeting.sources).some((e) => e.includes('generic greeting')));

  const anchorInflatedShort = makeValidScript();
  anchorInflatedShort.beats.forEach((b, idx) => {
    b.narration = [`太短了{#padding-anchor-number-${idx}-abcdefghijklmnopqrstuvwxyz}。`];
  });
  assert.ok(validateScript(anchorInflatedShort, anchorInflatedShort.sources).some((e) => e.includes('200..420')));
});
