import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {validateEvents, validateHolds, countTextChars, RICHNESS_THRESHOLD, checkReadability, measureRichness, assessRichness, measureMotion, audioLevels, coversVideo, detectIntervals, measureAudio, runCheck} from '../scripts/lib/check.mjs';
import fs from 'node:fs';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {loadTemplate} from './fixtures/load-template.mjs';

test('checkReadability enforces visible hold time, fontSize >= 40, and 170px subtitle exclusion', () => {
  const passRes = checkReadability(
    [
      {
        id: 'ok-1',
        text: '天空为什么是蓝色', // 8 CJK => 8/4.5 + 1.0 = 2.78s = 84 frames
        fromFrame: 10,
        writeEndFrame: 30,
        toFrame: 120, // 91 frames = 3.03s
        fontSize: 64,
        box: [200, 200, 800, 280],
      },
    ],
    30
  );
  assert.equal(passRes.passed, true);

  const tooShort = checkReadability(
    [
      {
        id: 'short-1',
        text: '天空为什么是蓝色',
        fromFrame: 10,
        writeEndFrame: 30,
        toFrame: 60, // 1.03s < 2.78s
        fontSize: 64,
        box: [200, 200, 800, 280],
      },
    ],
    30
  );
  assert.equal(tooShort.passed, false);
  assert.ok(tooShort.violations[0].includes('visible'));

  const inSubBand = checkReadability(
    [
      {
        id: 'sub-1',
        text: '蓝光',
        fromFrame: 10,
        writeEndFrame: 20,
        toFrame: 120,
        fontSize: 48,
        box: [200, 880, 400, 940],
      },
    ],
    30
  );
  assert.equal(inSubBand.passed, false);
  assert.ok(inSubBand.violations[0].includes('safe area'));

  const tooSmall = checkReadability(
    [
      {
        id: 'small-1',
        text: '蓝光',
        fromFrame: 10,
        writeEndFrame: 20,
        toFrame: 120,
        fontSize: 32,
        box: [200, 200, 300, 240],
      },
    ],
    30
  );
  assert.equal(tooSmall.passed, false);
  assert.ok(tooSmall.violations[0].includes('fontSize'));
});

test('measureRichness rejects footage with movement only in the subtitle band', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-richness-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const subtitleOnly = path.join(dir, 'subtitle-only.mp4');
  const realChanges = path.join(dir, 'full-frame-changes.mp4');
  const color = 'color=c=black:s=480x270:r=30:d=8';
  for (const [output, box] of [[subtitleOnly, 'y=230:h=40'], [realChanges, 'y=0:h=270']]) {
    execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', color, '-vf',
      `drawbox=x=0:w=480:${box}:c=white:t=fill:enable='between(t,2,4)+gte(t,7)'`,
      '-c:v', 'libx264', output]);
  }
  const rejected = measureRichness(subtitleOnly, RICHNESS_THRESHOLD);
  assert.equal(rejected.passed, false);
  assert.equal(rejected.meanDiff, 0);
  assert.equal(measureRichness(realChanges, RICHNESS_THRESHOLD).passed, true);
});

test('readability validates all fields before granting an exemption', () => {
  const ok = {
    id: 'word',
    text: '一',
    fromFrame: 1,
    writeEndFrame: 20,
    toFrame: 90,
    fontSize: 40,
    box: [1, 1, 500, 910],
  };
  for (const block of [
    null,
    [],
    {...ok, id: ' '},
    {...ok, box: []},
    {...ok, box: {}},
    {...ok, box: [1, 1, 0, 2]},
    {...ok, box: [0, 0, NaN, 20]},
    {...ok, pass: 'false'},
    {...ok, fontSize: NaN},
    {...ok, writeEndFrame: undefined},
    {...ok, fromFrame: 0},
    {...ok, writeEndFrame: 0},
    {...ok, toFrame: 91},
    {...ok, fromFrame: 1.2},
    {...ok, text: ' '},
  ]) {
    assert.equal(checkReadability([block], 30, 90).passed, false, JSON.stringify(block));
  }
  assert.equal(checkReadability([ok], 30, 90).passed, true);
  assert.equal(checkReadability([{...ok, fromFrame: 0}]).passed, false);
  assert.equal(checkReadability([{...ok, pass: true}], 30, 90).passed, false);
  assert.equal(checkReadability([ok, {...ok, pass: true, fontSize: -1}], 30, 90).passed, false);
  assert.equal(
    checkReadability([ok, {...ok, pass: true, text: '', fontSize: 1, box: [1, 1, 5, 1080]}], 30, 90).passed,
    true
  );
});

test('full precision loudness and richness limits are inclusive', (t) => {
  const ceiling = 10 ** (-1.5 / 20);
  assert.equal(audioLevels(-17, ceiling).passed, true);
  assert.equal(audioLevels(-15, ceiling - 1e-6).passed, true);
  for (const [i, p] of [
    [-17.000001, 0.5],
    [-14.999999, 0.5],
    [-16, ceiling + 1e-6],
  ])
    assert.equal(audioLevels(i, p).passed, false);
  assert.throws(() => audioLevels(null, undefined));
  assert.equal(assessRichness({meanDiff: 6.9996, maxConsecLowPairs: 0}, 7).passed, false);
  assert.equal(assessRichness({meanDiff: 10, maxConsecLowPairs: 2}, 7).passed, false);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-peak-test-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const synthAacMp4 = (name, amplitude) => {
    const mp4 = path.join(tmp, `${name}.mp4`);
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      `aevalsrc=${amplitude}*sin(2*PI*1000*t):s=48000:c=stereo:d=1`,
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      mp4,
    ]);
    return mp4;
  };
  const over = measureAudio(synthAacMp4('over', '0.9'));
  assert.ok(over.truePeakLinear > ceiling);
  assert.equal(audioLevels(-16, over.truePeakLinear).passed, false);
  const under = measureAudio(synthAacMp4('under', '0.5'));
  assert.ok(under.truePeakLinear <= ceiling);
  assert.equal(audioLevels(-16, under.truePeakLinear).passed, true);
});

test('decoded AAC covers the video interval without gaps or a short final frame', () => {
  const v = {time_base: '1/30', start_pts: 0, duration_ts: 150};
  const a = {time_base: '1/48000', sample_rate: 48000, start_pts: 0, duration_ts: 240000};
  const frames = [
    {pts: 0, nb_samples: 239616},
    {pts: 239616, nb_samples: 384},
  ];
  assert.equal(coversVideo(a, v, frames), true);
  assert.equal(coversVideo({...a, duration_ts: 144000}, v, frames), false);
  assert.equal(coversVideo(a, v, [frames[0], {...frames[1], pts: 239716}]), false);
  assert.equal(coversVideo(a, v, [frames[0], {...frames[1], nb_samples: 284}]), false);
});

test('FFmpeg measures silence overlap and strictly more than 15 black frames through EOF', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), process.platform === 'win32' ? "海报 'A' $5 " : '海报 "A" $5 '));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  for (const blackFrames of [15, 16]) {
    const mp4 = path.join(tmp, blackFrames + '.mp4');
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=white:s=64x64:r=30:d=4',
      '-f',
      'lavfi',
      '-i',
      'anullsrc=r=48000:cl=stereo:d=4',
      '-vf',
      `drawbox=c=black:t=fill:enable='gte(n,${120 - blackFrames})'`,
      '-c:v',
      'libx264',
      '-c:a',
      'aac',
      mp4,
    ]);
    const {silBad, blkBad} = detectIntervals(mp4, 3.9, 4);
    assert.equal(silBad.length, 0);
    assert.equal(blkBad.length, blackFrames === 16 ? 1 : 0);
    assert.equal(detectIntervals(mp4, 0, 2.51).silBad.length, 1);
    assert.equal(measureAudio(mp4).passed, false);
  }
});

test('invalid explicit thresholds publish a failed report', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'threshold-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({slug: 'test', style: 'cel-cartoon'}));
  for (const value of [[], ['-1'], ['Infinity'], ['no'], ['']]) {
    await assert.rejects(runCheck(['--film', dir, '--richness-threshold', ...value]), /threshold/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'report.json'))).passed, false);
  }
});

test('the first delivered AAC stream is measured even if a longer secondary stream is the default', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stream-identity-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const mp4 = path.join(dir, 'two-tracks.mp4');
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=blue:s=64x64:r=30:d=5',
    '-f',
    'lavfi',
    '-i',
    'sine=duration=3',
    '-f',
    'lavfi',
    '-i',
    'sine=duration=5',
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-map',
    '2:a:0',
    '-filter:a:0',
    'volume=0.05',
    '-disposition:a:0',
    '0',
    '-disposition:a:1',
    'default',
    '-c:a',
    'aac',
    '-c:v',
    'libx264',
    mp4,
  ]);
  const query = (...opts) =>
    JSON.parse(execFileSync('ffprobe', ['-v', 'error', ...opts, '-of', 'json', mp4], {encoding: 'utf8'}));
  const {streams} = query('-show_streams');
  const {frames} = query('-select_streams', 'a:0', '-show_frames', '-show_entries', 'frame=pts,nb_samples');
  assert.equal(coversVideo(streams[1], streams[0], frames), false);
  assert.ok(measureAudio(mp4).integrated < -40);
});


test('manifest producer and persisted gate reject the same invalid text and event records', () => {
  const {ManifestBuilder} = loadTemplate('core/manifest.ts');
  const meta = {style: 'cel-cartoon', slug: 'probe', durationInFrames: 90};
  const valid = {
    id: 'title',
    text: '天',
    fromFrame: 1,
    writeEndFrame: 1,
    toFrame: 90,
    box: [20, 20, 300, 100],
    fontSize: 64,
  };
  for (const props of [
    {fromFrame: 0},
    {fromFrame: 2.5},
    {fromFrame: 1000, writeEndFrame: 1000, toFrame: 3000},
    {writeEndFrame: 91},
    {toFrame: 91},
    {writeEndFrame: 0},
    {box: [0, 0, 1]},
    {box: [0, 0, NaN, 40]},
    {box: [2, 0, 2, 2]},
    {fontSize: 0},
    {fontSize: Infinity},
  ]) {
    const block = {...valid, ...props};
    assert.throws(() => new ManifestBuilder().text(block).build(meta), /title/);
    assert.equal(checkReadability([JSON.parse(JSON.stringify(block))], 30, 90).passed, false);
  }
  assert.deepEqual(countTextChars('⺮㐀𠮷 A'), {cjk: 3, other: 1});
  for (const props of [
    {frame: 0},
    {frame: 91},
    {frame: 2.5},
    {gain: NaN},
    {pan: Infinity},
    {pitch: null},
    {duration: '1'},
  ]) {
    const ev = {type: 'tap', frame: 90, ...props};
    assert.throws(() => new ManifestBuilder().event(ev).build(meta), /tap/);
    assert.throws(() => validateEvents([JSON.parse(JSON.stringify(ev))], 90), /tap/);
  }
  const ordered = new ManifestBuilder()
    .eventsMany([
      {type: 'tap', frame: 90},
      {type: 'zero', gain: 0, frame: 90},
      {type: 'start', frame: 1},
    ])
    .text(valid)
    .text({...valid, id: 'second'})
    .build(meta);
  assert.deepEqual(
    ordered.events.map((x) => x.type),
    ['start', 'tap', 'zero']
  );
  assert.deepEqual(
    ordered.texts.map((x) => x.id),
    ['title', 'second']
  );
  validateEvents(ordered.events, 90);
  for (const n of [0, 90.5, Infinity]) {
    assert.throws(() => new ManifestBuilder().build({...meta, durationInFrames: n}), /duration/);
    assert.throws(() => validateEvents([], n), /duration/);
  }
});

test('Gate 9 measureMotion flags static clips, local-widget-only motion, and blank flashes while passing whole-frame drift and valid declared holds', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-gate9-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));

  const texPng = path.join(dir, 'tex.png');
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=560x320:r=30:d=0.1', '-frames:v', '1', texPng]);

  const staticMp4 = path.join(dir, 'static.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-loop', '1', '-i', texPng, '-vf', 'crop=480:270:40:25', '-t', '2', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', staticMp4]);

  const movingMp4 = path.join(dir, 'moving.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-loop', '1', '-i', texPng, '-vf', "crop=480:270:x='10+0.4*n':y='10+0.2*n'", '-t', '2.5', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', movingMp4]);

  const widgetMp4 = path.join(dir, 'widget.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-loop', '1', '-i', texPng, '-vf', "crop=480:270:40:25,drawbox=x=12:y=12:w=40:h=30:c=white:t=fill:enable='lt(mod(n,4),2)'", '-t', '2', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', widgetMp4]);

  const flashMp4 = path.join(dir, 'flash.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-loop', '1', '-framerate', '30', '-i', texPng, '-vf', "crop=480:270:x='10+0.4*n':y='10+0.2*n',drawbox=x=0:y=0:w=480:h=270:c=black:t=fill:enable='between(n,35,37)'", '-t', '2.5', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', flashMp4]);

  const staticFail = measureMotion(staticMp4);
  assert.equal(staticFail.passed, false);
  assert.ok(staticFail.deadRuns.length >= 1);

  const staticExempt = measureMotion(staticMp4, [{fromFrame: 1, toFrame: 60, reason: 'dramatic pause'}]);
  assert.equal(staticExempt.passed, true);

  const movingPass = measureMotion(movingMp4);
  assert.equal(movingPass.passed, true, JSON.stringify(movingPass));

  const widgetFail = measureMotion(widgetMp4);
  assert.equal(widgetFail.passed, false, 'Local <5% widget toggling on static frame must fail Gate 9');

  const flashFail = measureMotion(flashMp4);
  assert.equal(flashFail.passed, false);
  assert.equal(flashFail.blankFlashes.length, 1);

  const flashExempt = measureMotion(flashMp4, [{
    fromFrame: flashFail.blankFlashes[0].fromFrame,
    toFrame: flashFail.blankFlashes[0].toFrame,
    reason: 'impact flash',
    kind: 'blank',
  }]);
  assert.equal(flashExempt.passed, true, JSON.stringify(flashExempt));

  const {ManifestBuilder} = loadTemplate('core/manifest.ts');
  const meta = {style: 'chalkboard', slug: 'hold-test', durationInFrames: 180};
  const validHold = {fromFrame: 1, toFrame: 60, reason: 'beat pause'};
  assert.throws(() => new ManifestBuilder().hold({...validHold, toFrame: 61}).build(meta), /60/);
  assert.throws(() => new ManifestBuilder().hold({...validHold, reason: ' '}).build(meta), /reason/);
  assert.throws(() => new ManifestBuilder().hold(validHold).hold(validHold).hold(validHold).hold(validHold).build(meta), /3/);
  assert.throws(() => validateHolds([validHold, validHold, validHold, validHold], 180), /3/);
  assert.throws(() => validateHolds([{fromFrame: 1, toFrame: 61, reason: 'too long'}], 180), /60/);
});
