import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {normalizeStyleContract} from '../scripts/lib/contract.mjs';
import {getStyleMeta, REPO_ROOT, STYLES, TEMPLATE_DIR} from '../scripts/lib/catalog.mjs';
import {validateScript} from '../scripts/lib/check-script.mjs';
import {checkReadability, validateEvents} from '../scripts/lib/check.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const exists = (file) => fs.existsSync(path.join(REPO_ROOT, file));
const read = (file) => fs.readFileSync(path.join(REPO_ROOT, file), 'utf8');

function exampleOrNull(markdown, language) {
  const fences = [...markdown.matchAll(new RegExp('^```' + language + '\\s*\\n([\\s\\S]*?)^```$', 'gm'))];
  if (fences.length === 0) return null;
  assert.equal(fences.length, 1, 'Expected at most one ' + language + ' example');
  return fences[0][1];
}

const CANONICAL_SCRIPT = {
  version: 3,
  topic: '用纸片演示乘法分配律',
  title: '那条剪开的缝改变了什么',
  mood: 'knowledge',
  sources: [{id: 'S1', title: '用户提供的方格纸演示', url: 'inline://user-content'}],
  beats: [
    {
      id: 'B1',
      intent: '从一次剪纸提出问题',
      visual: '一张三行八列的方格纸，剪刀停在第五列与第六列之间。',
      sourceIds: [],
      narration: [
        '这一刀剪下去，桌上的方格会变多吗？',
        '先用手指沿着纸边数一遍，横着八格，竖着三格。',
        '把这张纸摆平，每个小方格都能找到自己的位置。',
        '现在我们只剪一刀，把整张纸剪成左右两块。',
      ],
    },
    {
      id: 'B2',
      intent: '用两种计数方式解释同一个总数',
      visual: '沿线分开两块纸，依次圈出十五格和九格，再把两块推拢。',
      sourceIds: ['S1'],
      narration: [
        '左边每行五格，一共三行，数出来是十五格。',
        '右边每行三格，也有三行，数出来正好是九格。',
        '把两边加起来是二十四，和整张纸的格数一样。',
      ],
    },
    {
      id: 'B3',
      intent: '用移动剪线检验这个规则',
      visual: '换一张同样的纸，把剪线移到第六列与第七列之间。',
      sourceIds: [],
      narration: [
        '如果沿着另一条线剪开，左边六列，右边两列。',
        '两块纸各有多少格？把你的答案再拼回原图。',
        '剪线换了位置，两边共用的行数始终没有改变。',
        '这就是为什么先算整行，或是分块相加，都能数对。',
      ],
    },
  ],
};

test('v3 director script contract rejects missing mood and mismatched research URLs', () => {
  const candidates = [CANONICAL_SCRIPT];
  for (const file of ['SKILL.md', 'TECHNIQUE.md']) {
    if (!exists(file)) continue;
    const raw = exampleOrNull(read(file), 'json');
    if (raw) candidates.push(JSON.parse(raw));
  }
  for (const script of candidates) {
    const research = structuredClone(script.sources);
    assert.ok(research.length > 0);
    assert.deepEqual(validateScript(script, research), []);
    const withoutMood = structuredClone(script);
    delete withoutMood.mood;
    assert.match(validateScript(withoutMood, research).join('\n'), /mood/);

    const badSource = structuredClone(script);
    const cited = badSource.beats[1].sourceIds[0];
    const record = badSource.sources.find(({id}) => id === cited);
    record.url = 'https://example.org/different-material';
    assert.match(validateScript(badSource, research).join('\n'), /URL differs from research/);
    record.url = 'invalid URL';
    assert.match(validateScript(badSource, research).join('\n'), /invalid source record/);
  }
});

test('check command reaches render provenance validation', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-docs-check-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({slug: 'probe', style: 'cel-cartoon'}));
  const result = spawnSync(process.execPath, ['scripts/a2v.mjs', 'check', '--film', dir], {cwd: REPO_ROOT, encoding: 'utf8'});
  assert.equal(result.status, 1, result.stderr);
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
  assert.equal(report.stage, 'provenance');
  assert.match(report.error, /render\.meta\.json/);
});

const expected = {
  chalkboard: [['scatter'], 'bell'],
  'paper-collage': [['question'], 'tape_pull'],
  'popup-book': [['stage-plate'], 'paper_pop'],
  guofeng: [['title', 'seal'], 'scroll_unroll'],
  'shadow-puppet': [['lantern-plaque'], 'drum_roll'],
  jojo: [['clash'], 'freeze_sting'],
  'pixel-rpg': [['bank', 'compass'], 'chip_confirm'],
  'cel-cartoon': [['leaf'], 'pop_stretch'],
  'kinetic-type': [['phrase', 'label', 'value'], 'slam'],
  'sketch-plotter': [['load', 'support'], 'plotter_servo'],
  anatomy: [['seal', 'clearance'], 'servo_slide'],
  'math-field': [['complex-form-1', 'complex-form-2'], 'grid_morph'],
  diorama: [['library'], 'turntable_whir'],
  'glass-product': [['code-0', 'code-1'], 'ui_whoosh'],
  'noir-cinema': [['intertitle'], 'noir_sting'],
  'prism-sizzle': [['prism-title'], 'camera_shutter'],
  'studio-host': [['concept-1', 'concept-240', 'concept-1316', 'once', 'once-0', 'verify', 'verify-0', 'verify-1'], 'code_type'],
  'war-chronicle': [['west-pass', 'east-ford'], 'horn_call'],
  'archival-parallax': [['gate-title', 'gate-detail'], 'parchment_turn'],
  'epoch-gallery': [['gallery-card'], 'page_turn'],
  'silhouette-cinema': [['sc-stamp', 'sc-quote'], 'ember_whoosh'],
  'sci-fi-chronicle': [['sf-chap', 'sf-brief'], 'radar_ping'],
  'storybook-life': [['sb-date'], 'lamp_click'],
  'particle-echo': [[], 'heartbeat_pulse'],
};

test('any remaining style doc examples compile and produce readable manifests', async (t) => {
  const cases = [];
  const src = path.join(TEMPLATE_DIR, 'src');
  const dir = fs.mkdtempSync(path.join(src, '.docs-examples-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));

  for (const {id, styleDoc} of STYLES) {
    if (!styleDoc) continue;
    assert.ok(exists(styleDoc), `${id} declares missing styleDoc: ${styleDoc}`);
    const md = read(styleDoc);
    const source = exampleOrNull(md, 'tsx');
    if (!source) continue;
    assert.ok(source.includes("from '../../styles/" + id + "'"), styleDoc + ' must use the style barrel');
    const frames = /示例时间轴为 (\d+) 帧/.exec(md);
    assert.ok(frames, styleDoc + ' must specify a preview duration');
    fs.mkdirSync(path.join(dir, id));
    const scene = path.join(dir, id, 'Scene.tsx');
    const moves = md.split(/^## 8\./m)[1]?.split(/^## 9\./m)[0] ?? '';
    const names = [...new Set([...moves.matchAll(/`([A-Z][a-z][A-Za-z0-9]+)`/g)].map((m) => m[1]))];
    fs.writeFileSync(scene, source);
    if (names.length) {
      fs.writeFileSync(path.join(dir, id, 'moves.ts'), 'export {' + names.join(', ') + "} from '../../styles/" + id + "';\n");
    }
    cases.push({id, scene, totalFrames: Number(frames[1])});
  }

  if (cases.length === 0) return;

  const config = path.join(dir, 'tsconfig.json');
  fs.writeFileSync(config, JSON.stringify({
    extends: path.join(TEMPLATE_DIR, 'tsconfig.json'),
    include: ['*/*.tsx', '*/*.ts'],
  }));
  execFileSync(process.execPath, [templateRequire.resolve('typescript/bin/tsc'), '--noEmit', '-p', config], {
    stdio: 'inherit',
  });

  const {defineFilm} = loadTemplate('core/film.tsx');
  t.mock.method(globalThis, 'fetch', async (url) => {
    const filename = path.basename(decodeURIComponent(String(url)));
    return Response.json(templateRequire('hanzi-writer-data/' + filename));
  });
  for (const {id, scene, totalFrames} of cases) {
    await t.test(id, async () => {
      const example = loadTemplate(path.relative(src, scene));
      let manifest;
      if (id === 'studio-host') {
        await assert.rejects(example.resolveProps(), /unlocked staged video: concepts/);
        const assets = ['presenter', 'concepts'].map(name => ({
          id: name, kind: 'video', publicPath: 'user-assets/' + name + '.mp4', durationSec: totalFrames / 30, fps: 30,
        }));
        await assert.rejects(example.resolveProps({assetsManifest: {policy: 'real-assets', assets: assets.slice(1)}}),
          /unlocked staged video: presenter/);
        ({manifest} = await example.resolveProps({assetsManifest: {policy: 'real-assets', assets}}));
        assert.equal(manifest.durationInFrames, totalFrames);
      } else {
        const {Scene, buildManifest, collectHanziChars} = example;
        assert.equal(typeof Scene, 'function');
        const film = defineFilm({
          style: id, slug: 'docs', Component: Scene, buildManifest, collectHanziChars,
          defaultScript: CANONICAL_SCRIPT,
          defaultTimeline: {fps: 30, totalFrames, beats: [], sentences: []},
        });
        ({manifest} = await film.resolveProps());
      }
      const [ids, move] = expected[id];
      assert.deepEqual(manifest.texts.map(({id}) => id).sort(), [...ids].sort());
      assert.ok(manifest.texts.every((block) => !block.pass), 'All example labels must be readable');
      const {subtitleMode, narrationMode} = normalizeStyleContract(getStyleMeta(id));
      const result = checkReadability(manifest.texts, manifest.fps, totalFrames, '16:9', {subtitleMode, narrationMode});
      assert.ok(result.passed, result.violations.join('\n'));
      assert.ok(manifest.events.some(({type}) => type === move), 'Missing independent ' + move);
      validateEvents(manifest.events, totalFrames);
    });
  }
});
