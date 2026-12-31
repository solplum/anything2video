import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {TEMPLATE_DIR} from '../scripts/lib/catalog.mjs';
import {runCheck} from '../scripts/lib/check.mjs';
import {fileDigest, readJson, writeJson} from '../scripts/lib/files.mjs';
import {runMusic} from '../scripts/lib/music.mjs';
import {
  BUNDLER_CACHE_DIR,
  HEAVY_3D_STYLES,
  bundleAndSelect,
  createTempPublicDir,
  loadTemplateModule,
  remotionOptions,
  resolveFilmPropsInNode,
  withLocalHanziFetch,
} from '../scripts/lib/remotion-host.mjs';
import {runRender, videoPacketFramehash} from '../scripts/lib/render.mjs';
import {parseStillScale, runStills} from '../scripts/lib/stills.mjs';
import {runStoryboard} from '../scripts/lib/storyboard.mjs';

function temporary(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-p2-')));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  return root;
}

function probeStreams(file) {
  return JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'stream=codec_type,width,height,start_pts,duration_ts,time_base,color_space,color_primaries,color_transfer',
        '-of',
        'json',
        file,
      ],
      {encoding: 'utf8'}
    )
  ).streams;
}

test('remotionOptions unlocks Apple Silicon concurrency only for lightweight 2D WebGL2 styles', () => {
  assert.deepEqual(remotionOptions('chalkboard', {platform: 'darwin', arch: 'arm64', cpus: 8, gl: 'angle'}), {});
  for (const heavy of HEAVY_3D_STYLES) {
    assert.deepEqual(remotionOptions(heavy, {platform: 'darwin', arch: 'arm64', cpus: 12, gl: 'angle'}), {
      chromiumOptions: {gl: 'angle'},
      concurrency: 2,
    });
  }
  for (const light of ['silhouette-cinema', 'guofeng', 'glass-product', 'war-chronicle', 'shadow-puppet']) {
    assert.deepEqual(remotionOptions(light, {platform: 'darwin', arch: 'arm64', cpus: 8, gl: 'angle'}), {
      chromiumOptions: {gl: 'angle'},
      concurrency: 4,
    });
    assert.deepEqual(remotionOptions(light, {platform: 'darwin', arch: 'arm64', cpus: 16, gl: 'angle'}), {
      chromiumOptions: {gl: 'angle'},
      concurrency: 6,
    });
    assert.deepEqual(remotionOptions(light, {platform: 'linux', arch: 'arm64', cpus: 16, gl: 'swangle'}), {
      chromiumOptions: {gl: 'swangle'},
      concurrency: 2,
    });
    assert.deepEqual(remotionOptions(light, {platform: 'darwin', arch: 'arm64', cpus: 12, gl: 'swangle'}), {
      chromiumOptions: {gl: 'swangle'},
      concurrency: 2,
    });
  }
});

test('parseStillScale validates bounds and storyboard rejects --half with --approve', async (t) => {
  assert.equal(parseStillScale('0.5'), 0.5);
  assert.equal(parseStillScale(1), 1);
  assert.equal(parseStillScale('2'), 2);
  for (const bad of ['0', '-0.5', '2.1', 'NaN', 'abc', '']) {
    assert.throws(() => parseStillScale(bad), /Invalid --scale/);
  }
  const dir = temporary(t);
  writeJson(path.join(dir, 'film.json'), {slug: 'sb-scale', style: 'chalkboard'});
  await assert.rejects(runStoryboard(['--film', dir, '--approve', '--half']), /cannot be combined with --approve/);
});

test('single-bundle render stages only used hanzi glyphs, enforces BT.709, shares browser for half-res stills, and certifies lossless music --remux', async (t) => {
  const root = temporary(t);
  const runDir = path.join(root, 'hanzi-remux', 'chalkboard');
  fs.mkdirSync(runDir, {recursive: true});
  const slug = `p2-hanzi-${Date.now()}`;
  const filmDirRel = `template/src/films/${slug}__chalkboard`;
  const filmDir = path.join(TEMPLATE_DIR, 'src/films', `${slug}__chalkboard`);
  fs.mkdirSync(filmDir, {recursive: true});
  t.after(() => fs.rmSync(filmDir, {recursive: true, force: true}));

  const script = {
    version: 3,
    topic: '逆运算测试',
    title: '逆运算测试',
    mood: 'knowledge',
    sources: [],
    beats: [
      {
        id: 'B1',
        intent: '引出逆运算',
        visual: '黑板写下逆运算三字。',
        sourceIds: [],
        narration: [
          '黑板上的这三个字为什么能检验除法？',
          '只要把商和除数重新乘回去看一看。',
          '乘积如果回不到被除数，算式就不成立。',
          '这就是逆运算留给我们的清晰标尺。',
        ],
      },
      {
        id: 'B2',
        intent: '验证零除矛盾',
        visual: '对比非零与零两种情形。',
        sourceIds: [],
        narration: [
          '任何数乘零都只会停在零的位置上。',
          '无论尝试多少次，也跨不过这道边界。',
          '记住这条底线，推导就再也不会迷路。',
        ],
      },
      {
        id: 'B3',
        intent: '收束结论',
        visual: '勾选定论收尾。',
        sourceIds: [],
        narration: [
          '把每一步写清楚，答案自然水落石出。',
          '一条简单的规则，撑起了整座算术大厦。',
          '下次遇到类似疑问，不妨也倒过来想一想。',
        ],
      },
    ],
  };
  const timeline = {
    fps: 30,
    totalFrames: 180,
    beats: [
      {id: 'B1', intent: '引出逆运算', from: 1, to: 60, sentenceStartIdx: 0, sentenceCount: 1},
      {id: 'B2', intent: '验证零除矛盾', from: 61, to: 120, sentenceStartIdx: 1, sentenceCount: 1},
      {id: 'B3', intent: '收束结论', from: 121, to: 180, sentenceStartIdx: 2, sentenceCount: 1},
    ],
    sentences: [
      {id: 's1', beatId: 'B1', from: 1, to: 60, text: 'a', subs: [{from: 1, to: 60, text: 'a', secondaryText: '甲', chars: [1]}]},
      {id: 's2', beatId: 'B2', from: 61, to: 120, text: 'b', subs: [{from: 61, to: 120, text: 'b', chars: [61]}]},
      {id: 's3', beatId: 'B3', from: 121, to: 180, text: 'c', subs: [{from: 121, to: 180, text: 'c', chars: [121]}]},
    ],
  };

  fs.writeFileSync(
    path.join(filmDir, 'Film.tsx'),
    `import React from 'react';
import {defineFilm} from '../../core';
export const {Root} = defineFilm({
  style: 'chalkboard',
  slug: ${JSON.stringify(slug)},
  defaultScript: ${JSON.stringify(script)},
  defaultTimeline: ${JSON.stringify(timeline)},
  buildManifest: ({manifest}) => {
    manifest.handwriting(
      {text: '逆运算', x: 200, y: 260, size: 96, startFrame: 5, endFrame: 45},
      () => ({type: 'chalk_tick', gain: 0.2})
    );
    manifest.text({
      id: 't1',
      text: '逆运算',
      fromFrame: 5,
      writeEndFrame: 45,
      toFrame: 175,
      fontSize: 64,
      box: [180, 200, 520, 340],
    });
    manifest.event({type: 'bell', frame: 60, gain: 0.3});
  },
  Component: () => <div />,
});
`
  );
  fs.writeFileSync(
    path.join(filmDir, 'entry.tsx'),
    `import {registerRoot} from 'remotion';\nimport {Root} from './Film';\nregisterRoot(Root);\n`
  );

  const filmCfg = {
    version: 3,
    topic: script.topic,
    slug,
    style: 'chalkboard',
    music: {mode: 'none'},
    aspect: '16:9',
    duration: 'standard',
    lang: 'zh',
    tts: 'audio',
    filmDir: filmDirRel,
    entryFile: `${filmDirRel}/entry.tsx`,
    filmFile: `${filmDirRel}/Film.tsx`,
  };
  writeJson(path.join(runDir, 'film.json'), filmCfg);
  writeJson(path.join(runDir, 'script.json'), script);
  writeJson(path.join(runDir, 'timeline.json'), timeline);
  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=520:sample_rate=48000:duration=6',
    '-ac',
    '2',
    path.join(runDir, 'audio_narration.wav'),
  ]);

  assert.throws(() => runMusic(['--film', runDir, '--remux']), /previous render generation/);

  const require = createRequire(import.meta.url);
  const pkg = require.resolve(path.join(TEMPLATE_DIR, 'node_modules/@remotion/renderer'));
  const original = require(pkg);
  t.after(() => {
    require.cache[pkg].exports = original;
  });

  let openBrowserCalls = 0;
  let selectCalls = 0;
  let encodeCalls = 0;
  const stillScales = [];
  const {Root} = loadTemplateModule(`films/${slug}__chalkboard/Film.tsx`);

  require.cache[pkg].exports = {
    ...original,
    ensureBrowser: async () => ({path: 'offline'}),
    openBrowser: async () => {
      openBrowserCalls++;
      return {id: `browser-${openBrowserCalls}`, close: async () => {}};
    },
    selectComposition: async ({inputProps, puppeteerInstance}) => {
      assert.ok(puppeteerInstance, 'selectComposition must receive a shared browser instance');
      selectCalls++;
      const resolved = await withLocalHanziFetch(() => Root.resolveProps(inputProps));
      return {
        id: 'Film',
        durationInFrames: resolved.manifest.durationInFrames,
        width: resolved.manifest.width,
        height: resolved.manifest.height,
        fps: 30,
        props: resolved,
      };
    },
    renderMedia: async ({frameRange, ffmpegOverride, muted, colorSpace, outputLocation}) => {
      assert.equal(muted, true);
      assert.equal(colorSpace, 'bt709');
      encodeCalls++;
      const frames = frameRange ? frameRange[1] - frameRange[0] + 1 : 180;
      const dur = (frames / 30).toFixed(4);
      let args = [
        '-y',
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        `testsrc2=s=1920x1080:r=30:d=${dur},drawbox=c=orange@0.5:t=fill:enable='mod(floor(t/2),2)'`,
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        outputLocation,
      ];
      if (ffmpegOverride) args = ffmpegOverride({args, type: 'stitcher'});
      execFileSync('ffmpeg', args);
    },
    renderStill: async ({frame, output, scale = 1, puppeteerInstance}) => {
      if (output) {
        assert.ok(puppeteerInstance, 'renderStill must reuse the open browser instance');
        stillScales.push(scale);
        const w = Math.round(1920 * scale);
        const h = Math.round(1080 * scale);
        execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', `color=teal:s=${w}x${h}`, '-frames:v', '1', output]);
      }
      return {buffer: Buffer.from(`frame-${frame}`)};
    },
    renderFrames: async ({frames, onFrameBuffer}) => {
      for (const f of frames) onFrameBuffer(Buffer.from(`frame-${f}`), f);
    },
  };

  const gen1 = await runRender(['--film', runDir]);
  assert.equal(selectCalls, 1, 'renderFilm must bundle and select only once when resolveProps is available');
  assert.equal(encodeCalls, 1);
  assert.ok(fs.existsSync(BUNDLER_CACHE_DIR), 'persistent bundler cache directory should be populated');

  const gen1Archive = path.join(runDir, '.generations', gen1.generation);
  const stagedHanzi = fs.readdirSync(path.join(gen1Archive, 'bundle/public/hanzi')).sort();
  assert.deepEqual(stagedHanzi, ['算.json', '运.json', '逆.json']);
  assert.ok(fs.existsSync(path.join(gen1Archive, 'source', filmDirRel, 'Film.tsx')));

  const gen1Streams = probeStreams(gen1.mp4Path);
  const v1 = gen1Streams.find((s) => s.codec_type === 'video');
  const a1 = gen1Streams.find((s) => s.codec_type === 'audio');
  assert.equal(v1.color_space, 'bt709');
  assert.equal(v1.color_primaries, 'bt709');
  assert.equal(v1.color_transfer, 'bt709');
  assert.equal(a1.start_pts, 0);
  assert.equal(a1.duration_ts, 180 * 1600);

  openBrowserCalls = 0;
  const stills = await runStills(['--film', runDir, '--times', '0,1,2,3', '--half']);
  assert.equal(openBrowserCalls, 1, 'batch stills must launch only one browser session');
  assert.deepEqual(stillScales, [0.5, 0.5, 0.5, 0.5]);
  const [stillStream] = probeStreams(stills.outputs[0]);
  assert.equal(stillStream.width, 960);
  assert.equal(stillStream.height, 540);

  const firstMeta = readJson(path.join(runDir, 'render.meta.json'));
  const {bilingualSrtPath} = firstMeta;
  const bilingualDigest = fileDigest(bilingualSrtPath);
  assert.match(fs.readFileSync(bilingualSrtPath, 'utf8'), /a\n甲/);
  assert.doesNotMatch(fs.readFileSync(firstMeta.srtPath, 'utf8'), /甲/);
  fs.unlinkSync(bilingualSrtPath);
  const gen1VideoHash = videoPacketFramehash(gen1.mp4Path);
  const gen1AudioDigest = fileDigest(path.join(runDir, 'audio_mix.wav'));

  const customEvents = path.join(root, 'custom-events.json');
  writeJson(customEvents, [
    {type: 'chalk_tick', frame: 10, gain: 0.35},
    {type: 'slam', frame: 90, gain: 0.45},
  ]);
  writeJson(path.join(runDir, 'film.json'), {...filmCfg, music: {mode: 'auto'}});
  writeJson(path.join(runDir, 'script.json'), {...script, mood: 'calm'});
  fs.rmSync(path.join(runDir, 'film-src'), {recursive: true, force: true});

  const remuxRes = runMusic(['--film', runDir, '--events', customEvents, '--remux']);
  assert.equal(encodeCalls, 1, 'music --remux must not re-encode video');
  assert.notEqual(remuxRes.generation, gen1.generation);
  assert.equal(remuxRes.remux.baseGeneration, gen1.generation);
  assert.equal(remuxRes.remux.videoPackets, gen1VideoHash.packetCount);
  assert.equal(fileDigest(bilingualSrtPath), bilingualDigest);
  const sidecar = path.basename(bilingualSrtPath);
  const archive = path.join(runDir, '.generations', remuxRes.generation);
  assert.equal(fileDigest(path.join(archive, sidecar)), bilingualDigest);
  assert.equal(readJson(path.join(archive, 'render.meta.json')).digests.files[sidecar], bilingualDigest);
  assert.ok(fs.existsSync(path.join(runDir, 'film-src/Film.tsx')), 'music --remux must republish film-src snapshot');

  const gen2VideoHash = videoPacketFramehash(remuxRes.mp4Path);
  assert.equal(gen2VideoHash.raw, gen1VideoHash.raw, 'compressed H.264 packets must remain bit-identical after --remux');
  assert.notEqual(fileDigest(path.join(runDir, 'audio_mix.wav')), gen1AudioDigest, 'audio mix must update');

  const checkReport = await runCheck(['--film', runDir]);
  assert.equal(checkReport.passed, true);
  assert.equal(checkReport.generation, remuxRes.generation);
  assert.equal(checkReport.events.manifest, 2);
  assert.equal(checkReport.events.mixed, 2);
  assert.equal(checkReport.render.remux.baseGeneration, gen1.generation);

  const incGen = await runRender(['--film', runDir, '--beats', 'B2']);
  assert.deepEqual(incGen.incremental.rerenderedBeats, ['B2']);
  const incHash = videoPacketFramehash(incGen.mp4Path);
  writeJson(path.join(runDir, 'script.json'), {...script, mood: 'epic'});
  const incRemux = runMusic(['--film', runDir, '--remux']);
  assert.equal(videoPacketFramehash(incRemux.mp4Path).raw, incHash.raw);
  assert.equal((await runCheck(['--film', runDir])).passed, true);

  const badEvents = path.join(root, 'bad-events.json');
  writeJson(badEvents, [{type: 'not_a_valid_foley_type', frame: 10}]);
  assert.throws(() => runMusic(['--film', runDir, '--events', badEvents, '--remux']), /Unsupported foley type/);

  writeJson(path.join(runDir, 'film.json'), {...filmCfg, music: {mode: 'none'}});
  writeJson(path.join(runDir, 'script.json'), {...script, mood: 'not-a-valid-mood'});
  assert.throws(() => runMusic(['--film', runDir, '--remux']), /Invalid script mood/);

  writeJson(path.join(runDir, 'script.json'), {...script, title: '视觉标题已变更'});
  assert.throws(() => runMusic(['--film', runDir, '--remux']), /non-music script fields changed/);
  writeJson(path.join(runDir, 'script.json'), {...script, mood: 'epic'});

  writeJson(path.join(runDir, 'film.json'), {...filmCfg, aspect: '9:16'});
  assert.throws(() => runMusic(['--film', runDir, '--remux']), /aspect, subtitleMode, or narrationMode/);
  writeJson(path.join(runDir, 'film.json'), {
    ...filmCfg,
    contract: {subtitleMode: 'band', narrationMode: 'silent-cards', scoreMode: 'single'},
  });
  assert.throws(() => runMusic(['--film', runDir, '--remux']), /aspect, subtitleMode, or narrationMode/);
  writeJson(path.join(runDir, 'film.json'), {...filmCfg, music: {mode: 'auto'}});

  writeJson(path.join(runDir, 'assets_manifest.json'), {
    version: 1,
    assets: [{id: 'new-pic', path: 'assets/new.png', sha256: 'a'.repeat(64)}],
  });
  assert.throws(() => runMusic(['--film', runDir, '--remux']), /visual assets changed/);
  fs.rmSync(path.join(runDir, 'assets_manifest.json'), {force: true});

  await assert.rejects(
    resolveFilmPropsInNode({
      film: {...filmCfg, filmFile: 'template/src/demos/guofeng/Film.tsx'},
      filmDir,
      inputProps: {},
    }),
    /Film file outside film source/
  );
  const {loadHanziChars} = loadTemplateModule('core/strokes.ts');
  await assert.rejects(
    withLocalHanziFetch(() => loadHanziChars(['龘'])),
    /Missing hanzi-writer-data for "龘" \(404/
  );

  const pubA = createTempPublicDir(root, 'det', 1);
  const pubB = createTempPublicDir(root, 'det', 1);
  const srcA = path.join(root, 'src-a');
  const srcB = path.join(root, 'src-b');
  const [selA, selB] = await Promise.all([
    bundleAndSelect({entryPath: path.join(filmDir, 'entry.tsx'), pubDir: pubA, sourceArchive: srcA, inputProps: {}}),
    bundleAndSelect({entryPath: path.join(filmDir, 'entry.tsx'), pubDir: pubB, sourceArchive: srcB, inputProps: {}}),
  ]);
  assert.ok(fs.existsSync(path.join(srcA, filmDirRel, 'Film.tsx')));
  assert.ok(fs.existsSync(path.join(srcB, filmDirRel, 'Film.tsx')));
  fs.rmSync(selA.serveUrl, {recursive: true, force: true});
  fs.rmSync(selB.serveUrl, {recursive: true, force: true});

  fs.appendFileSync(path.join(filmDir, 'Film.tsx'), '\n// visual edit\n');
  assert.throws(() => runMusic(['--film', runDir, '--remux']), /film source changed/);
});
