import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {runInNewContext} from 'node:vm';
import {randomUUID} from 'node:crypto';
import {buildRunsIndex, isRunsIndex} from '../scripts/lib/index-html.mjs';
import {ASPECT_SPECS, getAspectSpec} from '../scripts/lib/aspect.mjs';
import {loadAssetsManifest, runAssets, stageAssetsToPublic} from '../scripts/lib/assets.mjs';
import {BGM_DIR, MOOD_TO_BGM, REPO_ROOT, TEMPLATE_DIR} from '../scripts/lib/catalog.mjs';
import {checkReadability, measureRichness, runCheck} from '../scripts/lib/check.mjs';
import {validateScript} from '../scripts/lib/check-script.mjs';
import {fileDigest, readJson, treeDigest, writeJson} from '../scripts/lib/files.mjs';
import {runGenerateAsset} from '../scripts/lib/image-gen.mjs';
import {ingestSources, runIngest} from '../scripts/lib/ingest.mjs';
import {parseInitArgs, runInit} from '../scripts/lib/init.mjs';
import {runPatchBeat} from '../scripts/lib/patch-beat.mjs';
import {scanSourceHygiene} from '../scripts/lib/remotion-host.mjs';
import {incrementalPlan, probeVideoFrames, runRender} from '../scripts/lib/render.mjs';
import {gatherResearch} from '../scripts/lib/research.mjs';
import {assertStoryboardApproved, runStoryboard, storyboardShots} from '../scripts/lib/storyboard.mjs';
import {resolveStaticBeatGrid, resolveTts, voiceIdentity} from '../scripts/lib/voice.mjs';
import {loadTemplate} from './fixtures/load-template.mjs';
import {parse} from './fixtures/style-render.mjs';

function temporary(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-v8-')));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  return root;
}

function film(t, fields = {}) {
  const dir = temporary(t);
  writeJson(path.join(dir, 'film.json'), {slug: 'test', topic: 'Fixture', style: 'cel-cartoon', ...fields});
  return dir;
}

function ffmpeg(...args) {
  return execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], {stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024});
}

function ffprobe(file, ...args) {
  return JSON.parse(execFileSync('ffprobe', ['-v', 'error', ...args, '-of', 'json', file], {encoding: 'utf8'}));
}

function makeScript(line, count, perBeat) {
  return {version: 3, topic: 'Fixture', title: 'Example', mood: 'knowledge', sources: [],
    beats: Array.from({length: count}, (_, i) => ({id: `B${i + 1}`, intent: 'Explain', visual: 'Show',
      narration: Array(perBeat).fill(line), sourceIds: []}))};
}

test('aspect specs preserve landscape and extend safe content bounds to portrait', () => {
  assert.deepEqual(Object.keys(ASPECT_SPECS), ['16:9', '9:16']);
  assert.deepEqual(getAspectSpec(), {aspect: '16:9', width: 1920, height: 1080, subtitleTop: 910, subtitleHeight: 170,
    safeBottom: 910, richnessW: 480, richnessH: 270, contactW: 480, contactH: 270, stillW: 480, stillH: 270});
  assert.deepEqual(getAspectSpec('9:16'), {aspect: '9:16', width: 1080, height: 1920, subtitleTop: 1600, subtitleHeight: 320,
    safeBottom: 1600, richnessW: 270, richnessH: 480, contactW: 270, contactH: 480, stillW: 270, stillH: 480});
  assert.throws(() => getAspectSpec('constructor'), /Invalid aspect/);
  const text = {id: 't', text: 'Title', fontSize: 40, box: [900, 1520, 1080, 1600],
    fromFrame: 1, writeEndFrame: 1, toFrame: 90};
  assert.equal(checkReadability([text], 30, 90, '9:16').passed, true);
  assert.equal(checkReadability([text], 30, 90).passed, false);
  const extra = {...text, box: [900, 1520, 1081, 1601]};
  assert.match(checkReadability([extra], 30, 90, '9:16').violations[0], /\[0,0,1080,1600\]/);
});

test('portrait richness excludes motion in the 320px subtitle band and preserves thumbnail aspect', (t) => {
  const root = temporary(t);
  const mp4 = path.join(root, 'band.mp4');
  const jpg = path.join(root, 'strip.jpg');
  ffmpeg('-f', 'lavfi', '-i', "color=black:s=270x480:d=8,drawbox=c=white:x=0:y=400:w=270:h=80:t=fill:enable='mod(floor(t/2.5),2)'",
    '-c:v', 'libx264', mp4);
  const data = measureRichness(mp4, 7, jpg, '9:16');
  assert.equal(data.passed, false);
  assert.ok(data.meanDiff < 1);
  assert.deepEqual(ffprobe(jpg, '-show_entries', 'stream=width,height').streams[0],
    {width: data.sampleCount * 270, height: 480});
});

test('frame counting reads ffprobe JSON for video streams with side data', (t) => {
  const root = temporary(t);
  const plain = path.join(root, 'plain.mp4');
  const rotated = path.join(root, 'rotated.mp4');
  ffmpeg('-f', 'lavfi', '-i', 'color=red:s=64x64:r=30', '-frames:v', '31', '-c:v', 'libx264', plain);
  ffmpeg('-display_rotation', '90', '-i', plain, '-c', 'copy', rotated);
  const {streams} = ffprobe(rotated, '-select_streams', 'v:0', '-show_entries', 'stream_side_data');
  assert.ok(streams[0].side_data_list.some(({side_data_type}) => side_data_type === 'Display Matrix'));
  assert.equal(probeVideoFrames(rotated), 31);
  const wav = path.join(root, 'audio.wav');
  ffmpeg('-f', 'lavfi', '-i', 'sine=duration=0.1', wav);
  assert.throws(() => probeVideoFrames(wav), /Invalid video frame count/);
});

test('init persists v8 defaults and explicit unlocks, and validates every constrained argument', (t) => {
  const root = temporary(t);
  const recording = path.join(root, 'input.wav');
  fs.writeFileSync(recording, '');
  const base = ['--topic', 'Portrait fixture', '--style', 'cel-cartoon'];
  const options = parseInitArgs(base);
  assert.deepEqual(Object.fromEntries(Object.keys(options).filter((k) => !['topic', 'slug', 'style'].includes(k)).map((k) => [k, options[k]])), {
    aspect: '16:9', duration: 'standard', lang: 'auto', tts: 'auto', subtitleMode: null, narrationMode: null,
    noSubtitles: false, contract: {subtitleMode: 'band', narrationMode: 'spoken', scoreMode: 'single'},
    allowRealAssets: false, assetsDir: null, allowAiImages: false, imageProvider: null, storyboard: false,
    engine: 'remotion', voiceFile: null, music: 'auto',
  });
  const slug = `v8-init-${randomUUID()}`;
  t.after(() => fs.rmSync(path.join(TEMPLATE_DIR, 'src/films', slug + '__cel-cartoon'), {recursive: true, force: true}));
  const {filmConfig, filmJsonPath, filmDir} = runInit([...base, '--slug', slug, '--out', path.join(root, 'run'),
    '--aspect', '9:16', '--duration', 'long', '--lang', 'en-GB', '--voice-file', recording,
    '--assets-dir', root, '--image-provider', 'openai', '--storyboard']);
  assert.deepEqual(readJson(filmJsonPath), filmConfig);
  for (const [key, value] of Object.entries({version: 3, aspect: '9:16', duration: 'long', lang: 'en-GB', tts: 'audio',
    voiceFile: recording, assetsDir: root, allowRealAssets: true, imageProvider: 'openai', allowAiImages: true, storyboard: true})) {
    assert.equal(filmConfig[key], value, key);
  }
  assert.match(fs.readFileSync(path.join(filmDir, 'Film.tsx'), 'utf8'), /defaultAspect: '9:16'/);
  assert.match(scanSourceHygiene(filmDir).join('\n'), /A2V_SCAFFOLD_UNAUTHORED/);
  assert.equal(parseInitArgs([...base, '--tts', 'edge', '--voice-file', recording]).tts, 'edge');
  const unlocked = parseInitArgs([...base, '--allow-real-assets', '--allow-ai-images']);
  assert.equal(unlocked.allowRealAssets && unlocked.allowAiImages, true);
  for (const [flag, value, error] of [
    ['--aspect', '1:1', /aspect/], ['--duration', 'quick', /duration/], ['--lang', 'en_US', /lang/],
    ['--tts', 'fake', /tts/], ['--assets-dir', recording, /Assets directory/], ['--voice-file', root, /Voice file/],
    ['--image-provider', 'fake', /imageProvider/], ['--engine', 'other', /engine/], ['--engine', 'blender', /diorama/],
  ]) assert.throws(() => parseInitArgs([...base, flag, value]), error);
});

test('diorama Blender preflight rejects a missing executable and accepts a usable one', (t) => {
  const root = temporary(t);
  const command = ['scripts/a2v.mjs', 'init', '--topic', 'Blender preflight',
    '--style', 'diorama', '--engine', 'blender', '--slug', `blender-${randomUUID()}`,
    '--out', path.join(root, 'run')];
  const pathKey = Object.keys(process.env).find((k) => k.toLowerCase() === 'path') || 'PATH';
  const run = () => spawnSync(process.execPath, command, {cwd: REPO_ROOT,
    env: {...process.env, [pathKey]: root}, encoding: 'utf8'});
  const missing = run();
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /Blender binary unavailable on PATH/);
  assert.equal(fs.existsSync(path.join(root, 'run')), false);

  if (process.platform === 'win32') {
    fs.writeFileSync(path.join(root, 'blender.cmd'), '@echo off\r\nif "%~1"=="--version" exit /b 0\r\nexit /b 1\r\n');
  } else {
    fs.writeFileSync(path.join(root, 'blender'), '#!/bin/sh\n[ "$1" = "--version" ]\n', {mode: 0o755});
  }
  const installed = run();
  assert.equal(installed.status, 0, installed.stderr);
  const {filmDir, style, engine} = readJson(path.join(root, 'run/film.json'));
  t.after(() => fs.rmSync(path.join(REPO_ROOT, filmDir), {recursive: true, force: true}));
  assert.equal(style, 'diorama');
  assert.equal(engine, 'blender');
});

const worldFilters = ['all', 'handcraft', 'eastern', 'toon-game', 'typo-retro', 'engineering-3d', 'real-cinema', 'history-geo', 'story-drama'];

test('catalog gallery publishes eight filterable worlds, Studio instructions and capability badges', () => {
  const html = fs.readFileSync(path.join(REPO_ROOT, 'samples/index.html'), 'utf8');
  const $ = parse(html);
  const buttons = $('.filters button').toArray();
  assert.deepEqual(buttons.map((el) => el.attribs['data-world-filter']), worldFilters);
  assert.deepEqual(buttons.filter((el) => el.attribs['aria-pressed'] === 'true'), [buttons[0]]);
  const expectedCounts = {
    handcraft: 3, eastern: 3, 'toon-game': 3, 'typo-retro': 2,
    'engineering-3d': 3, 'real-cinema': 3, 'history-geo': 3, 'story-drama': 5,
  };
  for (const world of worldFilters.slice(1)) {
    assert.equal($(`.card[data-world="${world}"]`).length, expectedCounts[world], world);
  }
  assert.match($('.studio').text(), /零密钥.*Studio/);
  assert.equal($('.studio code').text(), 'npm --prefix template run studio');
  assert.equal($('.card').length, 25);
  assert.equal($('.card img').length, 25);
  assert.equal($('.card a').length, 25);
  assert.match($('.card').has('code:contains("paper-collage")').find('.aliases').text(), /\bprint\b/);
  const diorama = $('.card').has('a[href="../template/src/styles/diorama/index.ts"]');
  assert.match(diorama.find('.badges').text(), /3D.*Blender/);

  const data = (elements, attribute) => elements.toArray().map((el) => ({
    dataset: {[attribute]: el.attribs[attribute === 'world' ? 'data-world' : 'data-world-filter']},
    hidden: false,
  }));
  const filterButtons = data($('.filters button'), 'worldFilter');
  for (const button of filterButtons) button.setAttribute = (name, value) => { button[name] = value; };
  const cards = data($('.card'), 'world');
  const empty = {hidden: true};
  let click;
  runInNewContext($('script').text(), {document: {
    querySelector: (selector) => selector === '#empty' ? empty : {
      querySelectorAll: () => filterButtons,
      addEventListener: (event, handler) => { assert.equal(event, 'click'); click = handler; },
    },
    querySelectorAll: () => cards.map((card) => Object.assign(card, {querySelector: () => null})),
  }});
  for (const selected of [...filterButtons.slice(1), filterButtons[0]]) {
    const {worldFilter} = selected.dataset;
    click({target: {closest: () => selected}});
    const visible = cards.filter((card) => !card.hidden);
    const expectedCount = worldFilter === 'all' ? 25 : $(`.card[data-world="${worldFilter}"]`).length;
    assert.equal(visible.length, expectedCount, worldFilter);
    assert.ok(visible.every((card) => worldFilter === 'all' || card.dataset.world === worldFilter));
    assert.deepEqual(filterButtons.filter((button) => button['aria-pressed'] === 'true'), [selected]);
    assert.equal(empty.hidden, true);
  }
});

test('script budgets use the selected or detected language and delivery duration', () => {
  const zh = '这是中文旁白用来说明画面和原理。';
  const en = 'A clean diagram shows how the mechanism evolves over time.';
  for (const [line, lang, standard, long, minimum] of [[zh, 'zh', 5, 8, 550], [en, 'en', 4, 5, 1200]]) {
    const standardScript = makeScript(line, 3, standard);
    assert.deepEqual(validateScript(standardScript), []);
    assert.deepEqual(validateScript(standardScript, [], {lang, duration: 'standard'}), []);
    assert.match(validateScript(standardScript, [], {lang, duration: 'long'}).join('\n'), /at least 5/);
    assert.deepEqual(validateScript(makeScript(line, 5, long), [], {lang, duration: 'long'}), []);
    assert.match(validateScript(makeScript(line, 5, 1), [], {lang, duration: 'long'}).join('\n'), new RegExp(minimum));
  }
  const over = makeScript(en, 3, 4);
  over.beats[0].narration[0] = 'a'.repeat(73);
  assert.match(validateScript(over).join('\n'), /> 72/);
  assert.match(validateScript(over, [], {lang: 'zh'}).join('\n'), /> 28/);
  assert.match(validateScript(makeScript(en, 3, 10)).join('\n'), /450\.\.1200/);
  assert.match(validateScript(makeScript(zh, 5, 40), [], {duration: 'long'}).join('\n'), /550\.\.2000/);
});

test('ingest extracts article titles, Markdown, local Git trees, and unlocked assets', async (t) => {
  const dir = film(t);
  const repo = temporary(t);
  fs.mkdirSync(path.join(repo, '.git'));
  fs.writeFileSync(path.join(repo, 'README.md'), '# Repository\nA local Git README');
  fs.writeFileSync(path.join(repo, 'index.ts'), 'export const answer = 42;');
  fs.writeFileSync(path.join(repo, 'figure.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  const article = 'https://example.test/article';
  const fetchFn = async (url, {headers}) => {
    assert.equal(url, article);
    assert.match(headers['User-Agent'], /Anything2Video/);
    return {ok: true, text: async () => '<title>Page &amp; diagrams</title><nav>menu</nav><article>Body <script>junk</script>&#65;</article>'};
  };
  const basic = await runIngest(['--film', dir, '--content', article, '--content', repo], {fetchFn});
  assert.deepEqual(basic.sources[0], {id: 'S1', title: 'Page & diagrams', url: article, text: 'Body A'});
  assert.match(basic.sources[1].text, /Top-level tree:[\s\S]*README:[\s\S]*Key source files:[\s\S]*answer = 42/);
  assert.match(basic.sources[2].text, /local Git README/);
  assert.equal(fs.existsSync(path.join(dir, 'assets_manifest.json')), false);
  assert.throws(() => runAssets(['--film', dir, '--add', path.join(repo, 'figure.svg')]), /disabled/);
  await runIngest(['--film', dir, '--assets-dir', repo]);
  assert.equal(readJson(path.join(dir, 'research.json')).grounded, true);
  const assets = loadAssetsManifest(dir);
  assert.equal(assets.policy, 'real-assets');
  assert.deepEqual(assets.assets.map(({kind, relPath}) => [kind, relPath]), [['image', 'figure.svg'], ['code', 'index.ts']]);
  const pub = temporary(t);
  for (const asset of stageAssetsToPublic(dir, pub).assets)
    assert.equal(fileDigest(path.join(pub, asset.publicPath)), asset.sha256);
  fs.writeFileSync(path.join(repo, 'figure.svg'), '<svg/>');
  assert.throws(() => stageAssetsToPublic(dir, temporary(t)), /digest mismatch/);
  const result = await gatherResearch({contentArg: path.join(repo, 'README.md'), fetchFn: async () => assert.fail()});
  assert.equal(result.sources[0].title, 'README.md');
});

test('assets register probes real mp4/mov video clips, detects audio streams, stages sha256, and fails fast on corrupt files', (t) => {
  const dir = film(t, {allowRealAssets: true});
  const mediaDir = temporary(t);
  const muxedMp4 = path.join(mediaDir, 'clip-muxed.mp4');
  const silentMov = path.join(mediaDir, 'clip-silent.mov');
  const corruptMp4 = path.join(mediaDir, 'corrupt.mp4');
  const corruptMdatMp4 = path.join(mediaDir, 'corrupt-mdat.mp4');

  ffmpeg(
    '-f', 'lavfi', '-i', 'color=c=blue:s=320x180:r=30:d=1.5',
    '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:d=1.5',
    '-c:v', 'libx264', '-c:a', 'aac', '-shortest', muxedMp4,
  );
  ffmpeg(
    '-f', 'lavfi', '-i', 'color=c=green:s=160x240:r=30:d=1.0',
    '-an', '-c:v', 'libx264', silentMov,
  );
  ffmpeg(
    '-f', 'lavfi', '-i', 'testsrc=s=320x180:r=30:d=1.0',
    '-c:v', 'libx264', corruptMdatMp4,
  );
  fs.writeFileSync(corruptMp4, 'not-a-valid-mp4-container');
  const mp4Bytes = Buffer.from(fs.readFileSync(corruptMdatMp4));
  const mdatIdx = mp4Bytes.indexOf(Buffer.from('mdat'));
  assert.ok(mdatIdx >= 0 && mdatIdx + 500 < mp4Bytes.length);
  mp4Bytes.fill(0, mdatIdx + 4, mdatIdx + 500);
  fs.writeFileSync(corruptMdatMp4, mp4Bytes);

  const muxedAsset = runAssets(['--film', dir, '--add', muxedMp4, '--id', 'muxed-demo']);
  assert.equal(muxedAsset.kind, 'video');
  assert.equal(muxedAsset.width, 320);
  assert.equal(muxedAsset.height, 180);
  assert.ok(muxedAsset.durationSec > 1.0 && muxedAsset.durationSec < 2.0);
  assert.equal(muxedAsset.hasAudio, true);
  assert.equal(muxedAsset.sha256, fileDigest(muxedMp4));

  const silentAsset = runAssets(['--film', dir, '--add', silentMov, '--id', 'silent-demo']);
  assert.equal(silentAsset.kind, 'video');
  assert.equal(silentAsset.width, 160);
  assert.equal(silentAsset.height, 240);
  assert.ok(silentAsset.durationSec > 0.5 && silentAsset.durationSec < 1.5);
  assert.equal(silentAsset.hasAudio, false);
  assert.equal(silentAsset.sha256, fileDigest(silentMov));

  const pub = temporary(t);
  const staged = stageAssetsToPublic(dir, pub);
  assert.equal(staged.policy, 'real-assets');
  assert.equal(staged.assets.length, 2);
  for (const asset of staged.assets) {
    assert.match(asset.publicPath, /^user-assets\//);
    assert.equal(fileDigest(path.join(pub, asset.publicPath)), asset.sha256);
  }

  assert.throws(
    () => runAssets(['--film', dir, '--add', corruptMp4, '--id', 'bad-video']),
    /Invalid or unreadable video asset|no valid video stream/,
  );
  assert.throws(
    () => runAssets(['--film', dir, '--add', corruptMdatMp4, '--id', 'bad-mdat-video']),
    /Corrupt or undecodable video stream/,
  );

  const legacyDir = film(t, {allowRealAssets: true});
  writeJson(path.join(legacyDir, 'assets_manifest.json'), {
    version: 1,
    assets: [
      {
        id: 'legacy-mov',
        kind: 'video',
        path: silentMov,
        relPath: 'clip-silent.mov',
        source: `file://${silentMov}`,
        license: 'MIT',
        sha256: fileDigest(silentMov),
      },
    ],
  });
  const legacyPub = temporary(t);
  const legacyStaged = stageAssetsToPublic(legacyDir, legacyPub);
  assert.equal(legacyStaged.assets[0].hasAudio, false);
  assert.ok(legacyStaged.assets[0].durationSec > 0.5 && legacyStaged.assets[0].durationSec < 1.5);
  assert.equal(legacyStaged.assets[0].width, 160);
  assert.equal(legacyStaged.assets[0].height, 240);
});

test('GitHub ingest requests metadata, README and root contents and breaks on an HTTP error', async () => {
  const url = 'https://github.com/example/project';
  const calls = [];
  const result = await ingestSources({contentArg: url, fetchFn: async (uri, {headers}) => {
    assert.match(headers['User-Agent'], /Anything2Video/);
    const suffix = uri.slice('https://api.github.com/repos/example/project'.length);
    calls.push(suffix);
    const fixtures = {'': {full_name: 'example/project', default_branch: 'main'},
      '/readme': {encoding: 'base64', content: Buffer.from('Remote README').toString('base64')},
      '/contents': [{name: 'src', type: 'dir'}]};
    return {ok: true, json: async () => fixtures[suffix]};
  }});
  assert.deepEqual(calls, ['', '/readme', '/contents']);
  assert.match(result.sources[0].text, /src\/\nREADME:\nRemote README/);
  await assert.rejects(ingestSources({contentArg: url, fetchFn: async () => ({ok: false, status: 403})}), /HTTP 403/);
});

test('PDF ingest gives both install hints if extraction is unavailable', async (t) => {
  const file = path.join(temporary(t), 'input.pdf');
  fs.writeFileSync(file, '%PDF');
  const spawn = () => ({status: null, error: {code: 'ENOENT'}});
  await assert.rejects(ingestSources({contentArg: file, pdfOptions: {spawn}}),
    /brew install poppler.*uv pip install --python template\/\.venv\/bin\/python pypdf/);
});

test('image generation requires explicit unlock and records Gemini and OpenAI provenance', async (t) => {
  const dir = film(t, {aspect: '9:16'});
  const argv = ['--film', dir, '--prompt', 'Paper model', '--id'];
  const noFetch = async () => assert.fail('unexpected provider request');
  await assert.rejects(runGenerateAsset([...argv, 'test'], {fetchFn: noFetch}), /--allow-ai-images/);
  const fp = path.join(dir, 'film.json');
  writeJson(fp, {...readJson(fp), allowAiImages: true});
  await assert.rejects(runGenerateAsset([...argv, 'test'], {env: {}, fetchFn: noFetch}), /GEMINI_API_KEY.*OPENAI_API_KEY/);
  await assert.rejects(runGenerateAsset([...argv, '../escape'], {env: {}, fetchFn: noFetch}), /Invalid asset id/);
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jBFsAAAAASUVORK5CYII=';
  for (const provider of ['gemini', 'openai']) {
    const asset = await runGenerateAsset([...argv, provider], {
      env: provider === 'gemini' ? {GEMINI_API_KEY: 'gem', OPENAI_API_KEY: 'oa'} : {OPENAI_API_KEY: 'oa'},
      fetchFn: async (url, request) => {
        const body = JSON.parse(request.body);
        assert.equal(request.method, 'POST');
        if (provider === 'gemini') {
          assert.match(url, /imagen-4\.0-generate-001:predict$/);
          assert.equal(request.headers['x-goog-api-key'], 'gem');
          assert.equal(body.parameters.aspectRatio, '9:16');
          return {ok: true, json: async () => ({predictions: [{bytesBase64Encoded: png}]})};
        }
        assert.equal(url, 'https://api.openai.com/v1/images/generations');
        assert.equal(body.model, 'gpt-image-1');
        assert.equal(body.size, '1024x1536');
        return {ok: true, json: async () => ({data: [{b64_json: png}]})};
      },
    });
    assert.equal(asset.sha256, fileDigest(asset.path));
    assert.equal(asset.provider, provider);
    assert.equal(asset.kind, 'ai-image');
    assert.equal(asset.prompt, 'Paper model');
    assert.equal(asset.license, 'generated');
    assert.equal(asset.source, 'ai-generated');
    assert.equal(asset.width, 1);
  }
  assert.equal(loadAssetsManifest(dir).policy, 'ai-images');
  assert.equal(loadAssetsManifest(dir).assets.length, 2);
});

test('voice identities key pluggable settings, recording content and the chosen beat grid', (t) => {
  const root = temporary(t);
  const recording = path.join(root, 'narration.wav');
  fs.writeFileSync(recording, 'original');
  const {beats} = makeScript('甲乙', 3, 1);
  const settings = ['edge', 'openai', 'elevenlabs', 'audio'].map((tts) =>
    voiceIdentity(beats, {}, {tts, ...(tts === 'audio' && {voiceFile: recording})}));
  assert.deepEqual(settings.map(({settings: s}) => s.TTS_ENGINE), ['edge', 'openai', 'elevenlabs', 'audio']);
  assert.equal(new Set(settings.map(({sig}) => sig)).size, 4);
  fs.writeFileSync(recording, 'updated');
  assert.notEqual(voiceIdentity(beats, {}, {tts: 'audio', voiceFile: recording}).sig, settings.at(-1).sig);
  assert.notEqual(voiceIdentity(beats, {OPENAI_TTS_VOICE: 'nova'}, {tts: 'openai'}).sig, settings[1].sig);
  assert.equal(resolveTts('auto', null, {MINIMAX_API_KEY: '  '}), 'edge');
  assert.equal(resolveTts('auto', null, {MINIMAX_API_KEY: 'key'}), 'minimax');
  for (const mood of Object.keys(MOOD_TO_BGM)) {
    const grid = resolveStaticBeatGrid(mood);
    const track = MOOD_TO_BGM[mood];
    const record = readJson(path.join(BGM_DIR, 'beat_grid.json')).tracks[track];
    assert.deepEqual(grid, {track, bpm: record.bpm, reliable: record.reliable, beats_s: record.beats_s, downbeats_s: record.downbeats_s});
    assert.notEqual(voiceIdentity(beats, {}, {tts: 'edge', beatTrack: track, beatGridSha: 'grid'}).sig, settings[0].sig);
  }
});

test('default storyboard samples every shot including single frames and repeated beat boundaries', () => {
  const timeline = {totalFrames: 11, beats: [{from: 1, to: 6}, {from: 7, to: 11}]};
  assert.deepEqual(storyboardShots(timeline, [11, 2, 1, 7, 2]), [
    {frame: 0, shot: {from: 1, to: 1}},
    {frame: 3, shot: {from: 2, to: 6}},
    {frame: 7, shot: {from: 7, to: 10}},
    {frame: 10, shot: {from: 11, to: 11}},
  ]);
  for (const frame of [0, 1.2, 12]) assert.throws(() => storyboardShots(timeline, [frame]), /Shot start/);
});

test('storyboards show both sides of in-beat camera cuts beyond the transition frames', async () => {
  for (const [style, spans] of [
    ['pixel-rpg', [[1, 151], [152, 304], [1154, 1385], [1386, 1518]]],
    ['noir-cinema', [[1, 227], [242, 339], [661, 964], [977, 1090], [1105, 1275], [1288, 1390], [1403, 1587], [1604, 1742]]],
  ]) {
    const {timeline, manifest} = await loadTemplate(`demos/${style}/Film.tsx`).resolveProps();
    const frames = storyboardShots(timeline, manifest.shotStarts).map(({frame}) => frame + 1);
    for (const [from, to] of spans)
      assert.ok(frames.some((f) => f >= from && f <= to), `${style} missed ${from}..${to}`);
  }
});

test('an approved storyboard is tied to the exact script, timeline and film source', async (t) => {
  const src = fs.mkdtempSync(path.join(TEMPLATE_DIR, 'src/films/test-storyboard-'));
  t.after(() => fs.rmSync(src, {recursive: true, force: true}));
  const entry = path.join(src, 'entry.tsx');
  fs.writeFileSync(entry, 'export const cut = 12;');
  const dir = film(t, {storyboard: true, filmDir: src, entryFile: entry});
  const config = readJson(path.join(dir, 'film.json'));
  const args = ['--film', dir];
  assert.throws(() => assertStoryboardApproved(config, dir), /storyboard.*--approve/);
  await assert.rejects(runRender(args), /Storyboard approval/);
  await assert.rejects(runStoryboard([...args, '--approve']), /Generate and review/);
  assert.doesNotThrow(() => assertStoryboardApproved(config, dir, {approved: true}));
  for (const name of ['script.json', 'timeline.json']) writeJson(path.join(dir, name), {});
  const meta = path.join(dir, 'storyboard.meta.json');
  writeJson(meta, {status: 'awaiting_approval', sourceDigest: treeDigest(src), scriptDigest: fileDigest(path.join(dir, 'script.json')),
    timelineDigest: fileDigest(path.join(dir, 'timeline.json')), beats: [], gridPath: 'storyboard_grid.jpg'});
  const approved = await runStoryboard([...args, '--approve']);
  assert.equal(approved.status, 'approved');
  assert.ok(approved.approvedAt);
  assert.doesNotThrow(() => assertStoryboardApproved(config, dir));
  fs.writeFileSync(entry, 'export const cut = 13;');
  assert.throws(() => assertStoryboardApproved(config, dir), /stale/);
  await assert.rejects(runStoryboard([...args, '--approve']), /inputs changed/);
  fs.writeFileSync(entry, 'export const cut = 12;');
  writeJson(path.join(dir, 'timeline.json'), {modified: true});
  assert.throws(() => assertStoryboardApproved(config, dir), /stale/);
  await assert.rejects(runStoryboard([...args, '--approve']), /inputs changed/);
});

test('source hygiene rejects stateful R3F useFrame calls', (t) => {
  const dir = temporary(t);
  fs.writeFileSync(path.join(dir, 'Scene.tsx'), 'useFrame (() => mesh.rotation.x++);');
  assert.deepEqual(scanSourceHygiene(dir), ['Scene.tsx: contains forbidden R3F useFrame']);
});

test('doctor passes core checks with all provider keys absent', () => {
  const env = {...process.env};
  for (const key of ['MINIMAX_API_KEY', 'OPENAI_API_KEY', 'ELEVENLABS_API_KEY', 'GEMINI_API_KEY']) delete env[key];
  const output = execFileSync(process.execPath, ['scripts/a2v.mjs', 'doctor'], {cwd: REPO_ROOT, env, encoding: 'utf8'});
  assert.match(output, /Core Prerequisites[\s\S]*On-Demand Capabilities/);
  assert.match(output, /\[OPT\]\s+MINIMAX_API_KEY: export MINIMAX_API_KEY/);
  assert.match(output, /\[OK\]\s+edge-tts \(zero-key\)/);
  assert.match(output, /\[OK\]\s+Remotion Browser: .*\b149\./);
  assert.match(output, /All prerequisites ready/);
});

test('portrait storyboard, render, moved-beat reuse and certification share one generation contract', async (t) => {
  const dir = film(t, {aspect: '9:16', storyboard: true, music: {mode: 'none'}});
  const src = fs.mkdtempSync(path.join(TEMPLATE_DIR, 'src/films/test-v8-render-'));
  t.after(() => fs.rmSync(src, {recursive: true, force: true}));
  const p = (name) => path.join(dir, name);
  const entry = path.join(src, 'entry.tsx');
  fs.writeFileSync(entry, "import {registerRoot} from 'remotion'; registerRoot(() => null);\n");
  const config = {...readJson(p('film.json')), filmDir: src, entryFile: entry};
  writeJson(p('film.json'), config);
  const script = makeScript('这是中文旁白用来说明画面和原理。', 3, 5);
  writeJson(p('script.json'), script);
  function timeline(order, lengths) {
    let from = 1;
    const beats = order.map((id, index) => {
      const to = from + lengths[index] - 1;
      const beat = {id, from, to};
      from = to + 1;
      return beat;
    });
    const sentences = beats.flatMap(({id, from, to}) => {
      const lines = script.beats.find((beat) => beat.id === id).narration;
      return lines.map((text, i) => {
        const a = from + Math.floor(i * (to - from + 1) / lines.length);
        const b = from + Math.floor((i + 1) * (to - from + 1) / lines.length) - 1;
        return {id: `${id}-${i}`, beatId: id, from: a, to: b, text, subs: [{from: a, to: b, text}]};
      });
    });
    return {fps: 30, totalFrames: from - 1, beats, sentences};
  }
  ffmpeg('-f', 'lavfi', '-i', 'sine=frequency=700:sample_rate=48000:duration=8.033333333', '-ac', '2',
    p('audio_narration.wav'));
  const rendererRequire = createRequire(import.meta.url);
  const pkg = rendererRequire.resolve(path.join(TEMPLATE_DIR, 'node_modules/@remotion/renderer'));
  const original = rendererRequire(pkg);
  t.after(() => { rendererRequire.cache[pkg].exports = original; });
  const rendered = [];
  const plannedStills = [];
  rendererRequire.cache[pkg].exports = {
    ...original,
    ensureBrowser: async () => ({path: 'offline'}),
    openBrowser: async () => ({close: async () => {}}),
    selectComposition: async ({inputProps}) => {
      assert.equal(inputProps.aspect, '9:16');
      assert.equal(inputProps.assetsManifest.policy, 'procedural');
      return {width: 1080, height: 1920, fps: 30, durationInFrames: inputProps.timeline.totalFrames,
        props: {...inputProps, manifest: {events: [{type: 'slam', frame: 30, gain: 0.25}],
          texts: [{id: 'title', text: 'Example', fontSize: 42, box: [10, 1490, 200, 1590],
            fromFrame: 1, toFrame: 240, writeEndFrame: 1}]}}};
    },
    renderMedia: async ({frameRange, serveUrl, outputLocation, muted, ffmpegOverride}) => {
      if (frameRange) {
        assert.equal(muted, true);
        rendered.push(frameRange);
        const color = frameRange[0] === 90 ? 'yellow' : 'white';
        ffmpeg('-f', 'lavfi', '-i', `color=${color}:s=1080x1920:r=30,split[bg][fg];[fg]crop=1080:420:0:0,lutyuv=y=val*0.85[bar];[bg][bar]overlay=0:'mod(n*24,1150)'`, '-frames:v', String(frameRange[1] - frameRange[0] + 1),
          '-c:v', 'libx264', '-preset', 'ultrafast', outputLocation);
      } else {
        const args = ['-f', 'lavfi', '-i',
          "color=red:s=1080x1920:r=30:d=8.033333333,drawbox=c=blue:t=fill:enable='between(n,60,149)',drawbox=c=green:t=fill:enable='gte(n,150)',drawgrid=w=73:h=67:t=1:c=white@0.18,split[bg][fg];[fg]crop=1080:420:0:0,lutyuv=y=val*0.85[bar];[bg][bar]overlay=0:'mod(n*24,1150)'",
          '-i', path.join(serveUrl, 'public/audio.wav'), '-c:v', 'libx264', '-preset', 'ultrafast',
          '-sc_threshold', '0', '-video_track_timescale', '90000', '-c:a', 'aac', outputLocation];
        ffmpeg(...(ffmpegOverride ? ffmpegOverride({type: 'stitcher', args}) : args));
      }
    },
    renderStill: async ({frame, output}) => {
      if (output) {
        plannedStills.push(frame);
        ffmpeg('-f', 'lavfi', '-i', 'color=red:s=108x192', '-frames:v', '1', output);
      }
      return {buffer: Buffer.from(String(frame))};
    },
    renderFrames: async ({frames, onFrameBuffer}) => {
      for (const frame of frames) onFrameBuffer(Buffer.from(String(frame)), frame);
    },
  };

  const args = ['--film', dir];
  const visual = makeScript('', 3, 0);
  for (const beat of visual.beats) beat.durationSec = 7;
  writeJson(p('script.json'), visual);
  writeJson(p('film.json'), {...config, contract: {narrationMode: 'visual-only', subtitleMode: 'none', scoreMode: 'none'}});
  const silent = {...timeline(['B1', 'B2', 'B3'], [210, 210, 210]), sentences: []};
  writeJson(p('timeline.json'), {...silent, totalFrames: 631,
    beats: silent.beats.map((b, i) => i === 2 ? {...b, to: 631} : b)});
  await assert.rejects(runStoryboard(args), /disagrees with script/);
  writeJson(p('timeline.json'), silent);
  const manual = await runStoryboard([...args, '--times', '7,0,7']);
  assert.deepEqual(manual.beats.map((beat) => beat.stills.map(({frame}) => frame)), [[0], [210], []]);
  assert.deepEqual(plannedStills.slice(-2), [210, 0]);
  writeJson(p('film.json'), config);
  writeJson(p('script.json'), script);
  plannedStills.length = 0;

  const spoken = timeline(['B1', 'B2', 'B3'], [60, 90, 91]);
  writeJson(p('timeline.json'), {...spoken, sentences: []});
  await assert.rejects(runStoryboard(args), /disagrees with narration/);
  writeJson(p('timeline.json'), spoken);
  const storyboard = await runStoryboard(args);
  assert.equal(storyboard.status, 'awaiting_approval');
  assert.deepEqual(plannedStills, [29, 104, 195]);
  assert.ok(fs.existsSync(storyboard.gridPath));
  assert.deepEqual(readJson(p('storyboard.json')).beats, storyboard.beats);
  await runStoryboard([...args, '--approve']);
  const originalGeneration = await runRender([...args, '--no-subtitles']);
  const decodedHash = (file, start) => ffmpeg('-i', file, '-map', '0:v:0', '-vf',
    `trim=start_frame=${start}:end_frame=${start + 90}`, '-f', 'hash', '-hash', 'sha256', 'pipe:1').toString();
  const originalBlue = decodedHash(originalGeneration.mp4Path, 60);
  writeJson(p('timeline.json'), timeline(['B2', 'B1', 'B3'], [90, 75, 76]));
  await assert.rejects(runRender([...args, '--beats', 'missing', '--approved']), /Unknown --beats id/);
  await assert.rejects(runRender([...args, '--beats', 'B1']), /Storyboard approval/);
  const updated = await runRender([...args, '--beats', 'B1', '--approved']);
  assert.deepEqual(updated.incremental, {baseGeneration: originalGeneration.generation,
    rerenderedBeats: ['B1', 'B3'], reusedBeats: ['B2'], renderedFrames: 151, reusedFrames: 90, totalFrames: 241});
  assert.deepEqual(rendered, [[90, 164], [165, 240]]);
  assert.deepEqual(readJson(p('render.meta.json')).incremental, updated.incremental);
  assert.equal(updated.noSubtitles, true);
  assert.equal(decodedHash(updated.mp4Path, 0), originalBlue, 'moving B2 must preserve all 90 decoded frames');
  const colors = ffmpeg('-i', updated.mp4Path, '-vf', "select='eq(n,0)+eq(n,89)+eq(n,90)+eq(n,164)+eq(n,165)+eq(n,240)',scale=2:2",
    '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1');
  assert.deepEqual(Array.from({length: 6}, (_, i) => [...colors.subarray(i * 12, i * 12 + 3)].map((v) => v > 210)),
    [[false, false, true], [false, false, true], [true, true, false], [true, true, false], [true, true, true], [true, true, true]]);
  const {frames} = ffprobe(updated.mp4Path, '-select_streams', 'v:0', '-show_frames', '-show_entries', 'frame=pts');
  assert.deepEqual(frames.map(({pts}) => pts), Array.from({length: 241}, (_, i) => i * 3000));
  const [audio] = ffprobe(updated.mp4Path, '-select_streams', 'a:0', '-show_entries', 'stream=start_pts,duration_ts,time_base').streams;
  assert.deepEqual(audio, {start_pts: 0, duration_ts: 241 * 1600, time_base: '1/48000'});
  const report = await runCheck(args);
  assert.equal(report.passed, true);
  assert.equal(report.generation, updated.generation);
  assert.deepEqual(report.render.incremental, updated.incremental);
  assert.deepEqual(readJson(p('report.json')).render.incremental, updated.incremental);
  assert.deepEqual(ffprobe(report.contactSheet, '-show_entries', 'stream=width,height').streams[0],
    {width: 1350, height: 1920});

  const runs = temporary(t);
  const slug = path.join(runs, 'test');
  fs.mkdirSync(slug);
  fs.writeFileSync(p('treatment.md'), '# Treatment');
  fs.writeFileSync(p('script.md'), '# Script');
  fs.renameSync(dir, path.join(slug, 'cel-cartoon'));
  const index = buildRunsIndex(runs);
  assert.ok(isRunsIndex(runs));
  assert.equal(index.rows[0].status, 'PASS');
  const $ = parse(fs.readFileSync(index.outPath, 'utf8'));
  assert.deepEqual($('.filters button').toArray().map((el) => el.attribs['data-world-filter']), worldFilters);
  assert.deepEqual($('.card[data-world="toon-game"] .badge').toArray().map((el) => $(el).text()),
    ['PASS', '9:16', `${report.video.duration.toFixed(1)} 秒`, '增量渲染 · 复用 90/241 帧']);
  assert.equal($('video.portrait').attr('src'), './test/cel-cartoon/test-cel-cartoon.mp4');
  assert.deepEqual($('.links a').toArray().map((el) => $(el).text()),
    ['Contact', 'Poster', 'Report', 'Treatment', 'Script', 'SRT']);

});

test('patch-beat on auto music preserves untouched frame ranges, cue offsets, and narration PCM', async (t) => {
  const dir = film(t, {music: {mode: 'auto'}, tts: 'minimax'});
  const p = (name) => path.join(dir, name);
  const script = makeScript('看图中变化的曲线|光线逐渐穿过透镜。', 4, 5);
  script.beats[2].narration[4] = '光束穿过透镜。';
  writeJson(p('script.json'), script);
  const args = ['--film', dir];
  const env = {
    ...process.env, MINIMAX_API_KEY: 'offline-fixture', MINIMAX_API_HOST: 'https://fixture.invalid',
    MINIMAX_GROUP_ID: '', EDGE_RETRIES: '1', VOICE_FX: 'on', FIXTURE_CALLS: p('calls'),
    PYTHONPATH: path.join(REPO_ROOT, 'tests/fixtures/offline-tts'),
  };
  const cli = (...argv) => execFileSync(process.execPath, ['scripts/a2v.mjs', ...argv, ...args], {env});
  cli('voice');
  const timeline = readJson(p('timeline.json'));
  const grid = resolveStaticBeatGrid(script.mood);
  assert.ok(grid.reliable && grid.downbeats_s.length);
  assert.deepEqual(timeline.beatGrid, grid);
  const id = 'B2';
  const before = fileDigest(p('script.json'));
  await assert.rejects(runPatchBeat([...args, '--beat', id, '--narration', '[]', '--no-render']), /non-empty array/);
  assert.equal(fileDigest(p('script.json')), before);
  const calls = fs.readFileSync(p('calls'), 'utf8');
  cli('patch-beat', '--beat', id, '--visual', 'A replacement visual', '--no-render');
  assert.equal(readJson(p('script.json')).beats[1].visual, 'A replacement visual');
  assert.match(fs.readFileSync(p('script.md'), 'utf8'), /A replacement visual/);
  assert.equal(fs.readFileSync(p('calls'), 'utf8'), calls);
  assert.deepEqual(readJson(p('timeline.json')), timeline);

  const pcm = () => ffmpeg('-i', p('audio_narration.wav'), '-map', '0:a:0', '-f', 's16le', 'pipe:1');
  const originalPcm = pcm();
  const narration = [...script.beats[1].narration, '这一段新增内容解释|透镜如何改变方向。'];
  cli('patch-beat', '--beat', id, '--narration', JSON.stringify(narration), '--no-render');
  const updated = readJson(p('timeline.json'));
  const updatedPcm = pcm();
  const bytesPerFrame = 1600 * 2 * 2;
  assert.equal(updatedPcm.length, updated.totalFrames * bytesPerFrame);
  assert.equal(fs.readFileSync(p('calls'), 'utf8').trim().split('\n').length, calls.trim().split('\n').length + 1);
  assert.deepEqual(readJson(p('script.json')).beats[1].narration, narration);
  assert.deepEqual(updated.beatGrid, grid);
  assert.equal(updated.beats[1].from, timeline.beats[1].from);
  const delta = updated.beats[1].to - timeline.beats[1].to;
  assert.ok(delta > 0);
  assert.equal(updated.totalFrames, timeline.totalFrames + delta);
  const relativeCues = (tl, {id, from}) => tl.sentences.filter((s) => s.beatId === id).map((s) => ({
    text: s.text, from: s.from - from, to: s.to - from,
    subs: s.subs.map((sub) => ({...sub, from: sub.from - from, to: sub.to - from,
      chars: sub.chars.map((frame) => frame - from)})),
  }));
  const slice = (buf, beat) => buf.subarray((beat.from - 1) * bytesPerFrame, beat.to * bytesPerFrame);
  for (const i of [0, 2, 3]) {
    const oldBeat = timeline.beats[i];
    const newBeat = updated.beats[i];
    const shift = i === 0 ? 0 : delta;
    assert.equal(newBeat.from, oldBeat.from + shift);
    assert.equal(newBeat.to, oldBeat.to + shift);
    assert.deepEqual(relativeCues(updated, newBeat), relativeCues(timeline, oldBeat));
    assert.ok(slice(updatedPcm, newBeat).equals(slice(originalPcm, oldBeat)), `${newBeat.id} narration samples changed`);
  }
  assert.equal(updated.sentences.filter((s) => s.beatId === id).length, narration.length);

  const generation = 'previous';
  const archive = p(path.join('.generations', generation));
  fs.mkdirSync(archive, {recursive: true});
  writeJson(path.join(archive, 'timeline.json'), timeline);
  const base = 'test-cel-cartoon';
  const mp4 = path.join(archive, `${base}.mp4`);
  ffmpeg('-f', 'lavfi', '-i', 'color=blue:s=64x64:r=30', '-frames:v', String(timeline.totalFrames), '-c:v', 'libx264', mp4);
  const meta = {generation, digests: {files: {'timeline.json': fileDigest(path.join(archive, 'timeline.json')),
    [`${base}.mp4`]: fileDigest(mp4)}}};
  writeJson(p('render.meta.json'), meta);
  writeJson(path.join(archive, 'render.meta.json'), meta);
  const {segments} = incrementalPlan(dir, base, updated, [id]);
  assert.deepEqual(segments.map((segment) => segment.reuse?.id ?? null), ['B1', null, 'B3', 'B4']);
  assert.equal(segments.filter(({reuse}) => !reuse).reduce((sum, {frames}) => sum + frames, 0),
    updated.beats[1].to - updated.beats[1].from + 1);

  cli('voice', '--force');
  const resnapped = readJson(p('timeline.json'));
  assert.ok([2, 3].some((i) =>
    resnapped.beats[i].to - resnapped.beats[i].from !== timeline.beats[i].to - timeline.beats[i].from),
  'fixture must exercise a downstream duration change when the entire timeline is resnapped');
});
