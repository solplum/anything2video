import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {loadTemplate} from './fixtures/load-template.mjs';
import {validateScript} from '../scripts/lib/check-script.mjs';
import {writeJson, readJson, fileDigest} from '../scripts/lib/files.mjs';
import {checkSrt} from '../scripts/lib/check.mjs';
import {writeSrt} from '../scripts/lib/render.mjs';
import {runVoice} from '../scripts/lib/voice.mjs';
import {recoverVoice} from '../scripts/lib/voice-files.mjs';

const {createTimeHelper, resolveWordSpans} = loadTemplate('core/time.ts');

test('word timing counts code points, keeps contractions and selects repeated words independently', () => {
  const text = '🌐 Go, go! It’s CLI-ready.';
  const sub = {text, from: 1, to: 60, chars: Array.from(text, (_, i) => 2 * i + 1)};
  const words = resolveWordSpans(sub);
  assert.deepEqual(words.map(w => Array.from(text).slice(w.startChar, w.endChar).join('')),
    ['Go', 'go', 'It’s', 'CLI-ready']);
  assert.deepEqual(words[0], {startChar: 2, endChar: 4, from: 5, to: 8});
  assert.equal(words[1].from, 13);
  assert.deepEqual(resolveWordSpans(sub), words);
  const explicit = [{startChar: 2, endChar: 4, from: 6, to: 9}];
  assert.equal(resolveWordSpans({...sub, words: explicit}), explicit);
});

function examples() {
  const beats = ['a', 'b', 'c'].map(id => ({
    id, intent: id, visual: 'Show the command', sourceIds: [],
    narration: Array(4).fill('Open the terminal.|Check the output before the next command.'),
    translation: Array(4).fill('打开终端。|先检查输出，再输入下一条命令。'),
  }));
  const script = {version: 3, topic: 'CLI', title: 'Check a command', mood: 'tech', sources: [], beats};
  const sentences = [];
  const timeline = {fps: 30, totalFrames: 720, sentences, beats: beats.map((b, i) => {
    const from = 1 + i * 240;
    const sentenceStartIdx = sentences.length;
    for (const line of b.narration) {
      const start = sentences.length * 60 + 1;
      const subs = line.split('|').map((text, j) => {
        const f = start + 30 * j;
        const chars = Array.from(text, (_, offset) => f + Math.floor(offset * 30 / text.length));
        return {text, from:f, to:f + 29, chars};
      });
      sentences.push({id:'s' + sentences.length, beatId:b.id, text:line.replace('|', ' '), from:start, to:start + 59, subs});
    }
    return {id:b.id, intent:b.intent, from, to:from + 239, sentenceStartIdx, sentenceCount:4};
  })};
  return {script, timeline};
}

test('translation has exactly one nonempty segment per narrated chunk', () => {
  const {script} = examples();
  assert.deepEqual(validateScript(script), []);
  for (const value of [null, 'one', [], [1,2,3,4], ...['中', '|后', '前| ', '中|后|尾', '中\n文|后'].map(v=>Array(4).fill(v))]) {
    script.beats[0].translation = value;
    assert.match(validateScript(script).join(), /translation/);
  }
  script.beats[0].translation = Array(4).fill('一|二');
  script.beats[0].narration[0] = 'One||two';
  assert.match(validateScript(script).join(), /translation/);
});

test('the shared time helper rejects invalid code points, reversed or overlapping word frames', () => {
  const {timeline} = examples();
  const sub = timeline.sentences[0].subs[0];
  const valid = {startChar:0,endChar:4,from:1,to:6};
  sub.words = [valid];
  sub.secondaryText = '打开终端。';
  assert.deepEqual(createTimeHelper(timeline).cueAt(6).words, sub.words);
  for (const invalid of [null, {}, [null], [valid,valid],
    ...[{startChar:-1},{startChar:0.5},{endChar:0},{endChar:5},{endChar:8},{endChar:99},{from:0},{to:31},{to:0}].map(v=>[{...valid,...v}])]) {
    sub.words = invalid;
    assert.throws(() => createTimeHelper(timeline), /word/i);
  }
  sub.words = [valid];
  sub.secondaryText = ' \n ';
  assert.throws(() => createTimeHelper(timeline), /secondaryText/);
});

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-bilingual-'));
  t.after(()=>fs.rmSync(dir, {recursive:true, force:true}));
  const p = name=>path.join(dir, name);
  const {script,timeline} = examples();
  writeJson(p('film.json'), {slug:'lecture',style:'glass-product',lang:'en',music:{mode:'none'}});
  writeJson(p('script.json'),script);
  writeJson(p('in.json'),timeline);
  const sound = (duration) => execFileSync('ffmpeg', ['-y','-v','error','-f','lavfi','-i',
    'sine=frequency=340:sample_rate=48000:duration=' + duration,'-ac','2',p('in.wav')]);
  const args = ['--film',dir,'--tts','audio','--voice-file',p('in.wav'),'--timeline-file',p('in.json')];
  const digests = ()=>['audio_narration.wav','timeline.json','voice.meta.json'].map(name=>fileDigest(p(name)));
  return {p,args,sound,script,timeline,digests};
}

test('audio + timeline CLI validates the real WAV and script before publishing, caches by content', (t) => {
  const {p,args,sound,script,timeline,digests} = fixture(t);
  sound(24);
  const cli = (argv)=>execFileSync(process.execPath, ['scripts/a2v.mjs','voice',...argv], {stdio:'pipe'});
  for (const bad of [args.filter((_,i)=>i!==2 && i!==3),args.filter((_,i)=>i!==4 && i!==5),
    args.map(a=>a==='audio'?'auto':a)]) assert.throws(()=>cli(bad), /--timeline-file.*--tts audio.*--voice-file/);
  cli(args);
  const meta = readJson(p('voice.meta.json'));
  assert.equal(meta.wav, fileDigest(p('in.wav')));
  assert.equal(meta.timeline, fileDigest(p('timeline.json')));
  assert.deepEqual(readJson(p('timeline.json')).sentences[0].subs.map(s=>s.secondaryText), script.beats[0].translation[0].split('|'));
  const first = digests();
  cli(args);
  assert.deepEqual(digests(),first);
  const sub = timeline.sentences[0].subs[0];
  sub.words = [{startChar:0,endChar:4,from:1,to:5}];
  writeJson(p('in.json'),timeline);
  cli(args);
  assert.notEqual(meta.sig,readJson(p('voice.meta.json')).sig);
  assert.deepEqual(readJson(p('timeline.json')).sentences[0].subs[0].words, sub.words);
  script.beats[0].translation[0] = '启动终端。|核对输出。';
  writeJson(p('script.json'),script);
  cli(args);
  assert.equal(readJson(p('timeline.json')).sentences[0].subs[0].secondaryText,'启动终端。');
  for (const change of [
    tl=>tl.beats[1].from++, tl=>tl.sentences[0].subs[0].chars.pop(),
    tl=>tl.sentences[2].text='wrong', tl=>tl.sentences[1].subs[1].text='wrong',
    tl=>tl.sentences[0].subs[0].words[0].to=200, tl=>tl.sentences[0].subs[0].secondaryText='冲突',
    tl=>tl.fps=25,
  ]) {
    const bad = structuredClone(timeline);
    change(bad);
    writeJson(p('in.json'),bad);
    const before = digests();
    assert.throws(()=>runVoice(args));
    assert.deepEqual(digests(),before);
  }
  writeJson(p('in.json'),timeline);
  for (const duration of [23.9,24.1]) {
    sound(duration);
    runVoice(args);
    assert.equal(fileDigest(p('in.wav')),fileDigest(p('audio_narration.wav')));
  }
  const before = digests();
  sound(24.101);
  assert.throws(()=>runVoice(args), /duration/);
  fs.writeFileSync(p('in.wav'), 'not a WAV');
  assert.throws(()=>runVoice(args), /WAV|ffprobe/);
  assert.deepEqual(digests(),before);
});

test('failure during publication restores the entire prior voice generation', t => {
  const {args,sound,p,digests} = fixture(t);
  sound(24);
  runVoice(args);
  const before = digests();
  sound(23.99);
  const rename = fs.renameSync;
  let fault = true;
  t.mock.method(fs,'renameSync',(src,dst)=>{
    if (fault && path.basename(dst) === 'voice.meta.json' && path.basename(path.dirname(dst)) === path.basename(p('.'))) {
      fault = false;
      throw Error('injected metadata failure');
    }
    return rename(src,dst);
  });
  assert.throws(()=>runVoice(args), /injected metadata/);
  assert.deepEqual(digests(),before);
});

test('an interrupted import can recover only its own files and never discards later manual edits', t => {
  const {p} = fixture(t);
  const pending = p('.voice-pending');
  fs.mkdirSync(pending);
  fs.writeFileSync(p('timeline.json'), 'replacement');
  fs.writeFileSync(p('voice.meta.json'), 'manual edit');
  fs.writeFileSync(path.join(pending, 'timeline.json'), 'original');
  const state = {previous: ['timeline.json'], replacement: ['unused', fileDigest(p('timeline.json')), 'unknown']};
  writeJson(path.join(pending, 'previous.json'), state);
  assert.throws(() => recoverVoice(p('.')), /conflict/);
  assert.equal(fs.readFileSync(p('voice.meta.json'), 'utf8'), 'manual edit');
  assert.equal(fs.readFileSync(p('timeline.json'), 'utf8'), 'replacement');
  fs.renameSync(p('voice.meta.json'), p('saved.json'));
  recoverVoice(p('.'));
  assert.equal(fs.readFileSync(p('timeline.json'), 'utf8'), 'original');
  assert.equal(fs.existsSync(pending), false);
});

test('main SRT stays English and bilingual sidecar is independently checked, including mixed cues', t => {
  const {p,timeline} = fixture(t);
  const sub = timeline.sentences[0].subs[0];
  sub.secondaryText = '打开终端。';
  writeSrt(timeline,p('demo.srt'));
  writeSrt(timeline,p('demo.bilingual.srt'),{bilingual:true});
  const primary = fs.readFileSync(p('demo.srt'),'utf8');
  const both = fs.readFileSync(p('demo.bilingual.srt'),'utf8');
  assert.ok(primary.startsWith('1\n00:00:00,000 --> 00:00:01,000\nOpen the terminal.\n\n'));
  assert.ok(!primary.includes('打开'));
  assert.equal(both,primary.replace(sub.text,sub.text+'\n打开终端。'));
  checkSrt(primary,timeline);
  checkSrt(both,timeline,{bilingual:true});
  assert.throws(()=>checkSrt(both,timeline), /cue 1/);
  assert.throws(()=>checkSrt(both.replace('打开','关闭'),timeline,{bilingual:true}),/cue 1/);
});
