import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn, execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {TEMPLATE_DIR} from '../scripts/lib/catalog.mjs';
import {fileDigest, writeJson, readJson} from '../scripts/lib/files.mjs';
import {buildRunsIndex} from '../scripts/lib/index-html.mjs';
import {replayReference, verifyReplayFrames} from '../scripts/lib/provenance.mjs';
import {runRender} from '../scripts/lib/render.mjs';
import {runStills} from '../scripts/lib/stills.mjs';
import {runCheck} from '../scripts/lib/check.mjs';
import {createTempPublicDir} from '../scripts/lib/remotion-host.mjs';
import {withRunStage} from '../scripts/lib/run-state.mjs';

function temporary(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'publication-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  return root;
}

test('a patched renderer can replay only the reviewed lock and the certified generation and pixels', (t) => {
  const archive = temporary(t);
  const oldLock = 'c814471bd6fb5f9a0f91c6c258d89b68ff034cf5c3d5f74a8d1b15f57faea9aa';
  const runtimeLock = fileDigest(path.join(TEMPLATE_DIR, 'package-lock.json'));
  const meta = {generation: 'certified', digests: {dependencyLock: oldLock, bundle: 'original'}};
  const metaPath = path.join(archive, 'render.meta.json');
  const reportPath = path.join(archive, 'report.json');
  writeJson(metaPath, meta);
  const replay = {passed: true, frames: [0], hashes: {0: 'a'.repeat(64)}, mismatches: []};
  const report = {...meta, passed: true, renderDigest: fileDigest(metaPath), determinism: replay};
  const reference = () => replayReference(archive, meta, runtimeLock);

  assert.equal(replayReference(archive, meta, oldLock), null);
  assert.throws(() => replayReference(archive, meta, 'unknown'), /dependency lock differs/);
  assert.throws(() => replayReference(archive, {...meta, digests: {dependencyLock: 'unknown'}}, runtimeLock),
    /dependency lock differs/);
  assert.throws(reference, /previously certified.*missing report.json/);
  for (const invalid of [
    {generation: 'other'}, {digests: {...meta.digests, bundle: 'other'}}, {renderDigest: 'other'},
    {passed: false}, {determinism: {...replay, passed: false}}, {determinism: {passed: true}},
  ]) {
    writeJson(reportPath, {...report, ...invalid});
    assert.throws(reference, /provenance mismatch|previously certified/);
  }
  writeJson(reportPath, report);
  verifyReplayFrames(reference(), replay);
  assert.throws(() => verifyReplayFrames(reference(), {...replay, frames: [1]}), /frame hashes differ/);
  assert.throws(() => verifyReplayFrames(reference(), {...replay, hashes: {0: 'b'.repeat(64)}}), /frame hashes differ/);
});

test('process death releases canonical run lock, competing stages cannot touch certification', async (t) => {
  const root = temporary(t);
  for (const name of ['a', 'b']) {
    fs.mkdirSync(path.join(root, name));
    writeJson(path.join(root, name, 'film.json'), {slug: name, style: 'cel-cartoon'});
  }
  const module = new URL('../scripts/lib/run-state.mjs', import.meta.url).href;
  const child = spawn(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
    import {withRunStage} from ${JSON.stringify(module)};
    import fs from 'node:fs';
    await withRunStage(process.argv[1],'music',async ({runDir}) => {
      fs.writeFileSync(runDir+'/partial.wav','partial');
      console.log('locked'); await new Promise(resolve=>setTimeout(resolve,60000));
    });`,
      path.join(root, 'a'),
    ],
    {stdio: ['ignore', 'pipe', 'inherit']}
  );
  try {
    await once(child.stdout, 'data');
    for (const stage of ['voice', 'music', 'render', 'check']) {
      assert.throws(
        () => withRunStage(path.join(root, 'a/../a'), stage, () => assert.fail()),
        /busy/
      );
    }
    await withRunStage(path.join(root, 'b'), 'music', () => {});
    assert.equal(readJson(path.join(root, 'a/report.json')).passed, false);
  } finally {
    const exit = once(child, 'exit');
    child.kill('SIGKILL');
    await exit;
  }
  await withRunStage(path.join(root, 'a'), 'check', () => {});
});

test('public staging is private and a setup failure removes only its own directory', (t) => {
  const root = temporary(t);
  const a = createTempPublicDir(root, 'det'),
    b = createTempPublicDir(root, 'det');
  assert.notEqual(a, b);
  assert.throws(() => createTempPublicDir(root, 'det', NaN));
  assert.deepEqual(fs.readdirSync(root).sort(), [path.basename(a), path.basename(b)].sort());
});

test('publication, replay, invalidation and clean retry through the CLI stage entry points', async (t) => {
  const root = temporary(t),
    dir = path.join(root, 'example', 'cel-cartoon');
  fs.mkdirSync(dir, {recursive: true});
  const p = (name) => path.join(dir, name);
  const src = fs.mkdtempSync(path.join(TEMPLATE_DIR, 'src/films/test-publication-'));
  t.after(() => fs.rmSync(src, {recursive: true, force: true}));
  fs.writeFileSync(path.join(src, 'entry.tsx'), "import {registerRoot} from 'remotion'; registerRoot(() => null);\n");
  const film = {
    style: 'cel-cartoon',
    slug: 'example',
    topic: 'Publication',
    filmDir: src,
    entryFile: path.join(src, 'entry.tsx'),
    music: {mode: 'none'},
  };
  writeJson(p('film.json'), film);
  writeJson(p('script.json'), {mood: 'tech'});
  writeJson(p('timeline.json'), {
    fps: 30,
    totalFrames: 240,
    sentences: [{id: 's', from: 1, to: 240, subs: [{text: 'example', from: 1, to: 240}]}],
  });
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=700:duration=8',
    '-ar',
    '48000',
    '-ac',
    '2',
    p('audio_narration.wav'),
  ]);

  // Stand in for the browser only. Use the installed webpack bundler and actual
  // Foley, mixer, AAC encoder, libavfilter meter, frame probes and publication.
  const require = createRequire(import.meta.url);
  const pkg = require.resolve(path.join(TEMPLATE_DIR, 'node_modules/@remotion/renderer'));
  const original = require(pkg);
  t.after(() => {
    require.cache[pkg].exports = original;
  });
  let stillMode = false;
  let changes = false,
    selections = 0,
    encodes = 0,
    slow = false,
    offset = 0;
  const now = performance.now.bind(performance);
  t.mock.method(performance, 'now', () => now() + offset);
  const pixels = (f) => Buffer.from(String(f));
  const savedAudio = new Set();
  require.cache[pkg].exports = {
    ...original,
    ensureBrowser: async () => ({path: 'offline'}),
    openBrowser: async () => ({close: async () => {}}),
    selectComposition: async ({inputProps, serveUrl}) => {
      selections++;
      if (!stillMode) assert.equal(inputProps.noSubtitles, true);
      const audio = fileDigest(fs.realpathSync(path.join(serveUrl, 'public/audio.wav')));
      if (serveUrl.includes('.generations')) assert.ok(savedAudio.has(audio));
      const events = [{type: 'slam', frame: 30, gain: 0.25}];
      if (changes && selections % 2 === 0) events[0].frame++;
      const texts = [
        {
          id: 'title',
          text: 'Example',
          fontSize: 42,
          box: [10, 10, 200, 90],
          fromFrame: 1,
          writeEndFrame: 1,
          toFrame: 240,
        },
      ];
      return {
        durationInFrames: 240,
        width: 1920,
        height: 1080,
        fps: 30,
        props: {...inputProps, manifest: {texts, events}},
      };
    },
    renderMedia: async ({serveUrl, inputProps, outputLocation}) => {
      assert.equal(inputProps.noSubtitles, true);
      savedAudio.add(fileDigest(path.join(serveUrl, 'public/audio.wav')));
      encodes++;
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        "testsrc2=s=1920x1080:r=30:d=8,drawbox=c=blue@0.4:t=fill:enable='mod(floor(t/2.5),2)'",
        '-i',
        path.join(serveUrl, 'public/audio.wav'),
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-c:a',
        'aac',
        '-b:a',
        '256k',
        outputLocation,
      ]);
      if (slow) offset += 100000;
    },
    renderStill: async ({frame, inputProps, output}) => {
      if (stillMode)
        execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=red:s=64x64', '-frames:v', '1', output]);
      else assert.equal(inputProps.noSubtitles, true);
      return {buffer: pixels(frame)};
    },
    renderFrames: async ({frames, frameRange, onFrameBuffer}) => {
      const list = Array.isArray(frames) ? frames : Array.from({length: frameRange[1] + 1}, (_, i) => i);
      for (const f of list) onFrameBuffer(pixels(f), f);
    },
  };
  const render = () => runRender(['--film', dir, '--no-subtitles']);
  const check = (...args) => runCheck(['--film', dir, ...args]);
  const status = () => buildRunsIndex(root).rows[0].status;
  const indexHtml = () => fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const currentReport = () => readJson(p('report.json'));
  writeJson(p('report.json'), {passed: 'false'});
  assert.equal(status(), 'FAIL');
  for (const name of [
    'poster.jpg',
    'contact.jpg',
    'treatment.md',
    'script.md',
    'example-cel-cartoon.mp4',
    'example-cel-cartoon.srt',
  ]) {
    fs.writeFileSync(p(name), 'baseline');
  }
  writeJson(p('report.json'), {passed: true, slug: film.slug, style: film.style, video: {}, render: {}});
  assert.equal(status(), 'LEGACY BASELINE');

  stillMode = true;
  const external = temporary(t);
  const stills = await runStills(['--film', dir, '--outdir', external, '--prefix', '海报 $5', '--times', '0']);
  assert.ok(fs.statSync(stills.outputs[0]).size);
  assert.ok(fs.statSync(stills.check480).size);
  stillMode = false;
  selections = 0;
  changes = true;
  await assert.rejects(render(), /changed between/);
  assert.equal(encodes, 0);
  const baseline = fs.readdirSync(p('.generations')).find((name) => name.startsWith('legacy-'));
  assert.equal(fs.readFileSync(p(path.join('.generations', baseline, 'example-cel-cartoon.mp4')), 'utf8'), 'baseline');
  assert.equal(
    fs.readdirSync(dir).some((n) => /^\.(render|pub|bundle)-/.test(n)),
    false
  );
  changes = false;
  const meta = await render();
  const archive = p(path.join('.generations', meta.generation));
  assert.equal(meta.digests.files['audio_mix.wav'], fileDigest(path.join(archive, 'bundle/public/audio.wav')));
  fs.writeFileSync(path.join(src, 'entry.tsx'), '// changed working source');
  assert.equal((await check()).passed, true);
  assert.equal(status(), 'PASS');
  assert.match(indexHtml(), /class="badge">PASS<\/span>/);
  const diagReport = await check('--richness-threshold', '6');
  assert.equal(diagReport.passed, true);
  assert.ok(diagReport.advisories.some((a) => /Diagnostic/.test(a)));
  await assert.rejects(check('--strict', '--richness-threshold', '6'), /Diagnostic/);
  assert.equal(currentReport().passed, false);
  assert.doesNotMatch(indexHtml(), /class="badge">PASS<\/span>/);
  assert.match(indexHtml(), /class="badge">FAIL<\/span>/);
  await check();
  const accepted = currentReport();
  for (const name of ['example-cel-cartoon.mp4', 'example-cel-cartoon.srt']) {
    const backup = fs.readFileSync(p(name));
    if (name.endsWith('srt')) fs.unlinkSync(p(name));
    else {
      const fd = fs.openSync(p(name), 'r+');
      fs.writeSync(fd, Buffer.from([1]), 0, 1, 0);
      fs.closeSync(fd);
    }
    assert.equal(status(), 'STALE');
    await assert.rejects(check(), /mismatch|ENOENT/);
    assert.equal(currentReport().stage, 'provenance');
    fs.writeFileSync(p(name), backup);
    writeJson(p('report.json'), accepted);
    assert.equal(status(), 'PASS');
  }
  // A pre-alignment render can have intact provenance and incorrect exclusive ends.
  const srtName = 'example-cel-cartoon.srt';
  const originalSrt = fs.readFileSync(p(srtName), 'utf8');
  const oldSrt = originalSrt.replace('00:00:08,000', '00:00:07,967');
  assert.notEqual(oldSrt, originalSrt);
  for (const target of [dir, archive]) fs.writeFileSync(path.join(target, srtName), oldSrt);
  const outdated = structuredClone(meta);
  outdated.digests.files[srtName] = fileDigest(p(srtName));
  for (const target of [dir, archive]) writeJson(path.join(target, 'render.meta.json'), outdated);
  await assert.rejects(check(), /SRT cue 1/);
  assert.equal(currentReport().stage, 'subtitles');
  for (const target of [dir, archive]) {
    fs.writeFileSync(path.join(target, srtName), originalSrt);
    writeJson(path.join(target, 'render.meta.json'), meta);
  }
  // A target that cannot accept the poster causes a failed report, even after all gates passed.
  fs.unlinkSync(p('poster.jpg'));
  fs.mkdirSync(p('poster.jpg'));
  await assert.rejects(check());
  assert.equal(currentReport().passed, false);
  assert.equal(currentReport().stage, 'poster');
  fs.rmdirSync(p('poster.jpg'));
  fs.writeFileSync(path.join(src, 'entry.tsx'), "import {registerRoot} from 'remotion'; registerRoot(() => null);\n");
  slow = true;
  const slowMeta = await render();
  assert.match(slowMeta.speedWarning, /400 ms\/frame/);
  assert.notEqual(slowMeta.generation, accepted.generation);
  assert.equal((await check()).generation, slowMeta.generation);
  slow = false;
  const next = await render();
  assert.equal(next.speedWarning, undefined);
  assert.notEqual(next.generation, slowMeta.generation);
  assert.equal((await check()).generation, next.generation);
  assert.equal(status(), 'PASS');
});
