import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {gatherResearch} from '../scripts/lib/research.mjs';

test('gatherResearch fetches Wikipedia topic + terms and inline content with zero LLM calls', async () => {
  const calls = [];
  const stubFetch = async (url) => {
    calls.push(url);
    if (url.includes('list=search')) {
      const q = decodeURIComponent(url.match(/srsearch=([^&]+)/)?.[1] || '');
      const pid = q.includes('散射') ? 202 : 101;
      return {
        ok: true,
        status: 200,
        json: async () => ({query: {search: [{pageid: pid, title: q}]}}),
      };
    }
    if (url.includes('prop=extracts')) {
      const pid = url.match(/pageids=(\d+)/)?.[1] || '101';
      return {
        ok: true,
        status: 200,
        json: async () => ({
          query: {
            pages: {
              [pid]: {
                pageid: Number(pid),
                title: pid === '202' ? '瑞利散射' : '天空',
                extract: `词条 ${pid} 的百科正文内容。`,
              },
            },
          },
        }),
      };
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-research-test-'));
  try {
    const outPath = path.join(tmpDir, 'research.json');
    const res = await gatherResearch({
      topic: '为什么天空是蓝色的',
      terms: ['瑞利散射'],
      contentArg: '这是一段用户直接补充的背景正文材料，至少二十个字。',
      outPath,
      fetchFn: stubFetch,
    });
    assert.equal(res.grounded, true);
    assert.equal(res.sources.length, 3);
    assert.ok(calls.every((u) => u.includes('zh.wikipedia.org')));
    assert.ok(fs.existsSync(outPath));
  } finally {
    fs.rmSync(tmpDir, {recursive: true, force: true});
  }
});
