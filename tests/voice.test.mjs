import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {REPO_ROOT} from '../scripts/lib/catalog.mjs';
import {readJson, writeJson, fileDigest} from '../scripts/lib/files.mjs';
import {projectTimeline, resolveTts, voiceIdentity} from '../scripts/lib/voice.mjs';
import {validateBeatRanges} from '../scripts/lib/remotion-host.mjs';
import {parseInitArgs} from '../scripts/lib/init.mjs';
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
  const script = structuredClone(loadTemplate('demos/chalkboard/Film.tsx').Root({}).props.defaultProps.script);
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

test('silent --tts none generates deterministic subtitle timeline, 48kHz silent WAV, and rejects voice-file conflict', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-none-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const p = (name) => path.join(dir, name);
  const dummyVoice = p('dummy.wav');
  fs.writeFileSync(dummyVoice, 'RIFF');
  assert.throws(() => resolveTts('none', dummyVoice), /Cannot combine --tts none/);
  assert.throws(() => parseInitArgs(['--topic', 'x', '--style', 'cel-cartoon', '--tts', 'none', '--voice-file', dummyVoice]), /Cannot combine --tts none/);

  const script = structuredClone(loadTemplate('demos/chalkboard/Film.tsx').Root({}).props.defaultProps.script);
  writeJson(p('film.json'), {slug: 'silent-test', style: 'archival-parallax', tts: 'none', lang: 'zh', music: {mode: 'auto', path: null}});
  writeJson(p('research.json'), {grounded: true, sources: script.sources});
  writeJson(p('script.json'), script);

  execFileSync(process.execPath, ['scripts/a2v.mjs', 'voice', '--film', dir], {stdio: 'pipe'});
  const timeline = readJson(p('timeline.json'));
  assert.equal(timeline.beatGrid, undefined);
  assert.throws(
    () => execFileSync(process.execPath, ['scripts/a2v.mjs', 'voice', '--film', dir, '--beat-align'], {stdio: 'pipe'}),
    /--beat-align/
  );
  const segManifest = p('segs.json');
  writeJson(segManifest, {segments: [{path: dummyVoice, fromSec: 0}]});
  writeJson(p('film.json'), {slug: 'seg-align-test', style: 'archival-parallax', tts: 'edge', lang: 'zh', music: {mode: 'segments', path: segManifest}});
  assert.throws(
    () => execFileSync(process.execPath, ['scripts/a2v.mjs', 'voice', '--film', dir, '--beat-align'], {stdio: 'pipe'}),
    /--beat-align/
  );
  writeJson(p('film.json'), {slug: 'silent-test', style: 'archival-parallax', tts: 'none', lang: 'zh'});
  const wavBuf = fs.readFileSync(p('audio_narration.wav'));
  assert.equal(timeline.fps, 30);
  assert.equal(timeline.beats.length, script.beats.length);
  assert.equal(timeline.sentences.length, script.beats.reduce((sum, b) => sum + b.narration.length, 0));
  validateBeatRanges(timeline);
  assert.equal(wavBuf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wavBuf.toString('ascii', 8, 16), 'WAVEfmt ');
  assert.equal(wavBuf.readUInt16LE(22), 2);
  assert.equal(wavBuf.readUInt32LE(24), 48000);
  assert.equal(wavBuf.readUInt16LE(34), 16);
  assert.equal(wavBuf.length, 44 + timeline.totalFrames * 1600 * 4);
  assert.equal(wavBuf.subarray(44).every((b) => b === 0), true);
  for (const sent of timeline.sentences) {
    assert.ok(sent.subs.length >= 1);
    for (const sub of sent.subs) {
      assert.equal(sub.chars.length, Array.from(sub.text).length);
      assert.ok(sub.from >= 1 && sub.to >= sub.from && sub.to <= timeline.totalFrames);
      let prev = sub.from;
      for (const onset of sub.chars) {
        assert.ok(Number.isInteger(onset) && onset >= prev && onset <= sub.to);
        prev = onset;
      }
    }
  }
  const firstDigest = fileDigest(p('audio_narration.wav'));
  const firstTimeline = JSON.stringify(timeline);
  fs.writeFileSync(p('report.json'), '{"passed":true}');
  execFileSync(process.execPath, ['scripts/a2v.mjs', 'voice', '--film', dir], {stdio: 'pipe'});
  assert.equal(readJson(p('report.json')).passed, true);
  assert.equal(fileDigest(p('audio_narration.wav')), firstDigest);
  execFileSync(process.execPath, ['scripts/a2v.mjs', 'voice', '--film', dir, '--force'], {stdio: 'pipe'});
  assert.equal(fileDigest(p('audio_narration.wav')), firstDigest);
  assert.equal(JSON.stringify(readJson(p('timeline.json'))), firstTimeline);
});
