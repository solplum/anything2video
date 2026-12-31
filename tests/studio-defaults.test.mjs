import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import showcase from './fixtures/showcase.json' with {type: 'json'};
import {checkReadability, validateEvents} from '../scripts/lib/check.mjs';
import {normalizeStyleContract} from '../scripts/lib/contract.mjs';
import {TEMPLATE_DIR, loadCatalog, getStyleMeta} from '../scripts/lib/catalog.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const {createTimeHelper} = loadTemplate('core/time.ts');
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

function studioAssets(t) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    const asset = decodeURIComponent(String(url));
    requests.push(asset);
    assert.match(asset, /^\/hanzi\/[^/]+\.json$/);
    const file = path.join(TEMPLATE_DIR, 'public', asset);
    return fs.existsSync(file) ? Response.json(JSON.parse(fs.readFileSync(file))) : new Response(null, {status: 404});
  });
  return requests;
}

test('all 26 catalog roots resolve empty Studio props and standalone Film overrides', async (t) => {
  studioAssets(t);
  const {Root} = loadTemplate('Root.tsx');
  const demos = Root({}).props.children.map((element) => element.type(element.props).props);
  const ids = loadCatalog()
    .styles.filter((s) => s.implemented)
    .map((s) => s.id);
  assert.equal(new Set(demos.map((d) => d.id)).size, 26);
  assert.deepEqual(
    demos.map((d) => d.id),
    ids
  );
  assert.deepEqual(Object.keys(showcase), ids);
  for (const demo of demos) {
    const {id} = demo;
    const {durationInFrames, props} = await demo.calculateMetadata({props: {}});
    const fixture = showcase[id];
    assert.equal(props.slug, 'demo-' + id);
    assert.equal(props.script.title, fixture.title);
    assert.equal(durationInFrames, fixture.frames);
    assert.equal(durationInFrames, props.timeline.totalFrames);
    if (fixture.mark) {
      assert.equal(createTimeHelper(props.timeline).mark(fixture.mark), fixture.markFrame);
    }
    assert.equal(digest(JSON.stringify([props.script, props.timeline])), fixture.inputsSha256, id);
    assert.equal(demo.defaultProps.audioSrc, props.audioSrc);
    if (id === 'studio-host') {
      assert.equal(props.audioSrc, '');
      assert.ok(props.timeline.sentences.flatMap(sentence => sentence.subs).every(sub => sub.secondaryText && sub.words?.length));
    } else {
      assert.equal(props.audioSrc, `demo-audio/${id}.mp3`);
      const audioPath = path.join(TEMPLATE_DIR, 'public', props.audioSrc);
      assert.equal(digest(fs.readFileSync(audioPath)), fixture.audioSha256, id);
      const pcm = execFileSync('ffmpeg', [
        '-v', 'error', '-i', audioPath, '-map', '0:a:0', '-ac', '1', '-ar', '8000', '-f', 's16le', '-',
      ], {maxBuffer: 2 * 1024 * 1024});
      const samples = pcm.length / 2;
      assert.ok(Math.abs(samples / 8000 - durationInFrames / 30) <= 1 / 30, id + ' audio duration');
      const speech = props.timeline.sentences[0];
      const start = speech ? Math.floor(((speech.from - 1) / 30) * 8000) : Math.floor(0.5 * 8000);
      const end = speech ? Math.floor((speech.to / 30) * 8000) : Math.floor((durationInFrames / 30 - 0.5) * 8000);
      let energy = 0;
      for (let i = start; i < end; i++) energy += (pcm.readInt16LE(i * 2) / 32768) ** 2;
      assert.ok(Math.sqrt(energy / (end - start)) > 0.01, id + ' audio track is silent');
    }
    assert.equal(props.manifest.slug, props.slug);
    assert.equal(props.manifest.style, id);
    assert.equal(props.manifest.durationInFrames, durationInFrames);
    validateEvents(props.manifest.events, durationInFrames);
    assert.equal(props.manifest.events.length, fixture.events, id);
    assert.equal(digest(JSON.stringify(props.manifest.events)), fixture.eventsSha256, id + ' mix event list');
    const read = checkReadability(props.manifest.texts, 30, durationInFrames, '16:9', {
      subtitleMode: props.subtitleMode, narrationMode: normalizeStyleContract(getStyleMeta(id)).narrationMode,
    });
    assert.deepEqual(read.violations, [], id);
    assert.equal(read.count, fixture.texts, id);

    let standalone;
    loadTemplate(`demos/${id}/entry.tsx`, {
      remotion: {
        ...templateRequire('remotion'),
        registerRoot: (root) => {
          standalone = root({}).props;
        },
      },
    });
    assert.equal(standalone.id, 'Film');
    const selected = await standalone.calculateMetadata({
      props: {
        script: props.script,
        timeline: props.timeline,
        slug: 'production',
        style: id,
        noSubtitles: true,
        audioSrc: 'audio.wav',
      },
    });
    assert.equal(selected.props.slug, 'production');
    assert.equal(selected.props.manifest.slug, 'production');
    assert.equal(selected.props.noSubtitles, true);
    assert.equal(selected.props.audioSrc, 'audio.wav');
    assert.deepEqual(selected.props.manifest.events, props.manifest.events);
    await assert.rejects(demo.calculateMetadata({props: {style: 'wrong'}}), /style/);
  }
});

test('metadata requests only drawn Hanzi, including decorative lines and seals', async (t) => {
  const requests = studioAssets(t);
  const {Root} = loadTemplate('Root.tsx');
  const styleText = {
    chalkboard: '倒推看看每次减拿去量步长无商乘法逆运算解任意数穷多意义或',
    guofeng: '清明何以总在公历阴日转慢农时唯认太阳冷暖不按月相黄道一节气纯正合定无中置闰',
    'sketch-plotter': '两轴画圆直对比等角投影微步逼近进成星空滑架交点拐出斜线起初竖多顶端横粗台阶平整闭环双轨道',
  };
  for (const el of Root({}).props.children) {
    const demo = el.type(el.props).props;
    const script = structuredClone(demo.defaultProps.script);
    script.beats[0].narration.push('𰻞');
    const {props} = await demo.calculateMetadata({props: {script}});
    assert.deepEqual(new Set(Object.keys(props.hanziData)), new Set(styleText[demo.id] ?? ''), demo.id);
  }
  assert.ok(!requests.some((url) => url.includes('𰻞')));
  const {defineFilm} = loadTemplate('core/film.tsx');
  const {resolveProps} = defineFilm({
    style: 'probe',
    slug: 'probe',
    defaultScript: {},
    defaultTimeline: {fps: 30, totalFrames: 1, beats: [], sentences: []},
    collectHanziChars: () => ['𰻞'],
    buildManifest() {},
    Component: () => null,
  });
  await assert.rejects(resolveProps(), /Missing hanzi-writer-data.*𰻞/);
});

test('resolved glyph data draws the authored scenes at the start, middle and end of every beat', async (t) => {
  studioAssets(t);
  const React = templateRequire('react');
  const {renderToStaticMarkup} = templateRequire('react-dom/server');
  let physical = 0;
  const {Root} = loadTemplate('Root.tsx', {
    // DOM-free render checks the scene around these Remotion and WebGL boundaries.
    '@remotion/three': {ThreeCanvas: ({width, height}) => React.createElement('canvas', {width, height})},
    react: {...React, useMemo: (calculate) => calculate()},
    remotion: {
      ...templateRequire('remotion'),
      Freeze: ({children}) => children,
      useCurrentFrame: () => physical,
      useVideoConfig: () => ({fps: 30, width: 1920, height: 1080}),
    },
  });
  for (const element of Root({}).props.children) {
    const demo = element.type(element.props).props;
    const {props} = await demo.calculateMetadata({props: {noSubtitles: true}});
    if (demo.id === 'studio-host') {
      assert.equal(demo.component(props).props.children[0], null);
      assert.equal(demo.component({...props, audioSrc: 'audio.wav'}).props.children[0].props.src, '/audio.wav');
    } else {
      assert.equal(demo.component(props).props.children[0].props.src, '/' + props.audioSrc, demo.id);
    }
    for (const beat of props.timeline.beats) {
      for (const frame of [beat.from, Math.round((beat.from + beat.to) / 2), beat.to]) {
        physical = frame - 1;
        const provider = demo.component(props);
        // Mount the scene inside its real provider without the browser-only audio and font load barrier.
        const scene = provider.props.children[1].props.children;
        assert.ok(renderToStaticMarkup(React.cloneElement(provider, {}, scene)).length, demo.id + ' at ' + frame);
      }
    }
  }
});

test('chalk keeps settled lettering on the visible board for the entire reading window', async (t) => {
  studioAssets(t);
  const {layoutStrokeLine, projectRectToScreen} = loadTemplate('core/index.ts');
  const React = templateRequire('react');
  let context;
  const {Root} = loadTemplate('Root.tsx', {
    react: {...React, useContext: () => context, useMemo: (fn) => fn()},
    remotion: {
      ...templateRequire('remotion'),
      useCurrentFrame: () => 0,
      useVideoConfig: () => ({fps: 30, width: 1920, height: 1080}),
    },
  });
  const holds = {
    chalkboard: [['倒推看看', 198, 254], ['无商!', 750, 795], ['无解!', 1055, 1100], ['无穷多解!', 1298, 1356]],
  };

  function descendants(element) {
    if (!React.isValidElement(element)) return [];
    const {children, frontContent, backContent} = element.props;
    return [element, ...React.Children.toArray([children, frontContent, backContent]).flatMap(descendants)];
  }

  for (const el of Root({}).props.children) {
    const demo = el.type(el.props).props;
    if (!holds[demo.id]) continue;
    const {props} = await demo.calculateMetadata({props: {}});
    const provider = demo.component(props);
    const scene = provider.props.children[1].props.children;
    for (const [text, start, end] of holds[demo.id]) {
      const block = props.manifest.texts.find((b) => b.text === text);
      assert.deepEqual([block.writeEndFrame, block.toFrame], [start, end], text);
      for (let frame = start; frame <= end; frame++) {
        context = {...provider.props.value, frame};
        const nodes = descendants(scene.type());
        const {cam} = nodes.find((n) => n.props.cam).props;
        const label = nodes.find((n) => n.props.text === text).props;
        assert.ok(label.endFrame <= frame, text);
        const {box} = layoutStrokeLine(text, {...label, hanziData: props.hanziData});
        const [x0, y0, x1, y1] = projectRectToScreen(box, cam);
        assert.ok(x0 >= 0 && y0 >= 0 && x1 <= 1920 && y1 <= 910, text + ' at ' + frame);
        const panel = nodes.find((n) => n.props.frontContent).props;
        if (text === '无解!') assert.ok(frame >= panel.slideEnd && panel.slideDistance <= -panel.panelWidth);
        if (text === '倒推看看' || text === '无商!') assert.ok(frame <= panel.slideStart);
      }
    }
  }
});

test('Chromium registers and selects all 26 aggregate compositions with the Studio public directory', async (t) => {
  const {defaultGlRenderer, resolveBrowserExecutable} = await import('../scripts/lib/remotion-host.mjs');
  const browserExecutable = await resolveBrowserExecutable();
  const renderer = templateRequire('@remotion/renderer');
  const chromiumOptions = {gl: defaultGlRenderer()};
  const browser = await renderer.openBrowser('chrome', {browserExecutable, chromiumOptions});
  t.after(() => browser.close({silent: true}));
  const {bundle} = templateRequire('@remotion/bundler');
  const serveUrl = await bundle({
    entryPoint: path.join(TEMPLATE_DIR, 'src/index.ts'),
    rootDir: TEMPLATE_DIR,
    publicDir: path.join(TEMPLATE_DIR, 'public'),
    enableCaching: false,
    symlinkPublicDir: true,
  });
  t.after(() => fs.rmSync(serveUrl, {recursive: true, force: true}));
  const all = await renderer.getCompositions(serveUrl, {inputProps: {}, puppeteerInstance: browser, browserExecutable, chromiumOptions});
  assert.equal(new Set(all.map(({id}) => id)).size, 26);
  for (const composition of all) {
    const {id, props, durationInFrames} = composition;
    assert.equal(id, props.style);
    assert.equal(props.manifest.durationInFrames, durationInFrames);
    assert.equal(props.timeline.totalFrames, durationInFrames);
    const narration = `demo-audio/${id}.mp3`;
    const silentDemo = id === 'studio-host' && !fs.existsSync(path.join(TEMPLATE_DIR, 'public', narration));
    assert.equal(props.audioSrc, silentDemo ? '' : narration);
    const frames = [...new Set([0, Math.floor(durationInFrames / 2), durationInFrames - 1])];
    const seen = new Map();
    await renderer.renderFrames({
      serveUrl,
      composition,
      frames,
      inputProps: {},
      scale: 0.25,
      concurrency: 1,
      outputDir: null,
      imageFormat: 'png',
      browserExecutable,
      puppeteerInstance: browser,
      chromiumOptions,
      timeoutInMilliseconds: 60000,
      onStart() {},
      onFrameUpdate() {},
      onFrameBuffer(buffer, frame) {
        seen.set(frame, buffer?.length ?? 0);
      },
    });
    for (const frame of frames) {
      assert.ok((seen.get(frame) ?? 0) > 0, id + ' at ' + frame);
    }
  }
});
