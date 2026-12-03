import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {REPO_ROOT} from '../scripts/lib/catalog.mjs';
import {readJson, writeJson, fileDigest} from '../scripts/lib/files.mjs';
import {projectTimeline, voiceIdentity} from '../scripts/lib/voice.mjs';
import {loadTemplate} from './fixtures/load-template.mjs';

test('outer key describes the effective producer settings and ordered beat projection', () => {
  const beats = [
    {id: 'B1', intent: 'a', narration: ['甲|乙']},
    {id: 'B2', intent: 'b', narration: ['中文']},
  ];
  const key = (bs, env) => voiceIdentity(bs, env).sig;
  for (const env of [
    {MINIMAX_TTS_MODEL: 'new'},
    {MINIMAX_VOICE: 'other'},
    {VOICE_FX: 'off'},
    {PROSODY_MODE: 'fixed'},
  ]) {
    assert.notEqual(key(beats, {}), key(beats, env));
  }
  assert.equal(key(beats, {}), key(beats, {MINIMAX_API_KEY: 'ignored', MINIMAX_SPEED: '2', TTS_ENGINE: 'edge'}));
  assert.notEqual(key(beats, {}), key(beats.toReversed(), {}));
  assert.notEqual(key(beats, {}), key([{...beats[0], intent: 'changed'}, beats[1]], {}));
  assert.equal(voiceIdentity([{...beats[0], narration: ['English']}], {}).settings.lang, 'en');
});

test('equal total sentence counts cannot conceal chapter drift or different words', () => {
  const beats = [
    {id: 'A', narration: ['甲|乙', '丙']},
    {id: 'B', narration: ['丁']},
  ];
  const sentences = ['甲乙', '丙', '丁'].map((text, i) => ({chapter: i === 2 ? 2 : 1, text, from: i + 1}));
  const tl = {sentences, fps: 30, total_frames: 90};
  assert.deepEqual(
    projectTimeline(beats, tl, 'zh').sentences.map((s) => s.beatId),
    ['A', 'A', 'B']
  );
  for (const s of [
    {chapter: 2, text: '丙'},
    {chapter: 1, text: '甲'},
  ]) {
    assert.throws(
      () => projectTimeline(beats, {...tl, sentences: [sentences[0], {...sentences[1], ...s}, sentences[2]]}, 'zh'),
      /chapter\/order\/text/
    );
  }
});

test('offline voice CLI reuses validated blocks, repairs either corrupted artifact and checks research before a hit', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-cache-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const demoScriptPath = path.join(REPO_ROOT, 'runs/demo-chalkboard/chalkboard/script.json');
  const script = fs.existsSync(demoScriptPath)
    ? readJson(demoScriptPath)
    : structuredClone(loadTemplate('demos/chalkboard/Film.tsx').Root({}).props.defaultProps.script);
  const p = (name) => path.join(dir, name);
  writeJson(p('film.json'), {slug: 'voice-test', style: 'cel-cartoon', researchPath: 'research.json'});
  writeJson(p('research.json'), {grounded: true, sources: script.sources});
  writeJson(p('script.json'), script);
  const env = {
    ...process.env,
    MINIMAX_API_KEY: 'offline-fixture',
    MINIMAX_API_HOST: 'https://fixture.invalid',
    MINIMAX_GROUP_ID: '',
    EDGE_RETRIES: '1',
    VOICE_FX: 'off',
    FIXTURE_CALLS: p('calls'),
    PYTHONPATH: path.join(REPO_ROOT, 'tests/fixtures/offline-tts'),
  };
  const voice = () => execFileSync(process.execPath, ['scripts/a2v.mjs', 'voice', '--film', dir], {env, stdio: 'pipe'});
  voice();
  const calls = fs.readFileSync(p('calls'), 'utf8');
  const original = fileDigest(p('audio_narration.wav'));
  const meta = readJson(p('voice.meta.json'));
  fs.writeFileSync(p('report.json'), '{"passed":true}');
  voice();
  assert.equal(readJson(p('report.json')).passed, true);
  script.beats[1].id = 'renamed';
  writeJson(p('script.json'), script);
  voice();
  const timeline = readJson(p('timeline.json'));
  assert.equal(timeline.beats[1].id, 'renamed');
  assert.ok(timeline.sentences.some((s) => s.beatId === 'renamed'));
  assert.notEqual(readJson(p('voice.meta.json')).sig, meta.sig);
  for (const name of ['timeline.json', 'audio_narration.wav']) {
    fs.writeFileSync(p(name), 'damaged');
    voice();
    assert.deepEqual(readJson(p('timeline.json')), timeline);
    assert.equal(fileDigest(p('audio_narration.wav')), original);
  }
  assert.equal(fs.readFileSync(p('calls'), 'utf8'), calls);
  const sources = structuredClone(script.sources);
  sources.find((s) => s.id === script.beats[1].sourceIds[0]).url = 'inline://user-content';
  writeJson(p('research.json'), {grounded: true, sources});
  assert.throws(voice, /differs from research/);
  assert.equal(
    fs.readdirSync(dir).some((n) => n.startsWith('.voice-') && n !== '.voice-cache'),
    false
  );
});
