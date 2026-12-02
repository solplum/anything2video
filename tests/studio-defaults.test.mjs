import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR, loadCatalog} from '../scripts/lib/catalog.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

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

test('all ten catalog roots resolve empty Studio props and standalone Film overrides', async (t) => {
  studioAssets(t);
  const {Root} = loadTemplate('Root.tsx');
  const demos = Root({}).props.children.map((element) => element.type(element.props).props);
  const ids = loadCatalog()
    .styles.filter((s) => s.implemented)
    .map((s) => s.id);
  assert.equal(new Set(demos.map((d) => d.id)).size, 10);
  assert.deepEqual(
    demos.map((d) => d.id),
    ids
  );
  for (const demo of demos) {
    const {id} = demo;
    const {durationInFrames, props} = await demo.calculateMetadata({props: {}});
    const dir = path.join(REPO_ROOT, 'runs', 'demo-' + id, id);
    for (const key of ['script', 'timeline']) {
      assert.deepEqual(props[key], JSON.parse(fs.readFileSync(path.join(dir, key + '.json'))), id);
    }
    assert.equal(durationInFrames, props.timeline.totalFrames);
    if (id === 'dark-tech') assert.equal(durationInFrames, 1405);
    if (id === 'kinetic-type') assert.equal(durationInFrames, 1371);
    assert.equal(props.manifest.slug, props.slug);
    assert.equal(props.manifest.style, id);
    assert.equal(props.manifest.durationInFrames, durationInFrames);
    assert.ok(props.manifest.events.length && props.manifest.texts.length, id);
    assert.ok(
      props.manifest.events.every((e) => Number.isInteger(e.frame) && e.frame >= 1 && e.frame <= durationInFrames)
    );
    assert.ok(
      props.manifest.texts.every(
        (b) =>
          b.fromFrame >= 1 &&
          b.fromFrame <= b.writeEndFrame &&
          b.writeEndFrame <= b.toFrame &&
          b.toFrame <= durationInFrames
      )
    );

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
    assert.deepEqual(selected.props.manifest.events, props.manifest.events);
    await assert.rejects(demo.calculateMetadata({props: {style: 'wrong'}}), /style/);
  }
});

test('metadata requests only drawn Hanzi, including decorative lines and seals', async (t) => {
  const requests = studioAssets(t);
  const {Root} = loadTemplate('Root.tsx');
  const styleText = {
    chalkboard: '倒推看看每次减拿去量步长无商乘法逆运算解任意数穷多意义',
    guofeng: '清明何以总在公历阴日转慢农时唯认太阳冷暖不按月相黄道一节气纯正合定无中置闰',
    sand: '水钟前快后慢沙漏始终匀速水压直抵底端沙粒满是摩擦微拱锁死压强顶部无关恒定微区航海只恒压恒流分毫不差',
    sketch:
      '矛盾密封出墨不严就漏焊死微米间隙表面张力锁高粘滴摩擦搓转滚珠剪切变稀涂尾端通气孔大气压下推静动流零七十年顺滑机制',
    print: '无灰度印证成立',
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
    react: {...React, useMemo: (calculate) => calculate()},
    remotion: {
      ...templateRequire('remotion'),
      useCurrentFrame: () => physical,
      useVideoConfig: () => ({fps: 30, width: 1920, height: 1080}),
    },
  });
  for (const element of Root({}).props.children) {
    const demo = element.type(element.props).props;
    const {props} = await demo.calculateMetadata({props: {noSubtitles: true}});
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

test('Chromium registers and selects all ten aggregate compositions with the Studio public directory', async (t) => {
  const {resolveBrowserExecutable} = await import('../scripts/lib/remotion-host.mjs');
  const browserExecutable = await resolveBrowserExecutable();
  const renderer = templateRequire('@remotion/renderer');
  const browser = await renderer.openBrowser('chrome', {browserExecutable});
  t.after(() => browser.close({silent: true}));
  const {bundle} = templateRequire('@remotion/bundler');
  const serveUrl = await bundle({
    entryPoint: path.join(TEMPLATE_DIR, 'src/index.ts'),
    rootDir: TEMPLATE_DIR,
    publicDir: path.join(TEMPLATE_DIR, 'public'),
    symlinkPublicDir: true,
  });
  t.after(() => fs.rmSync(serveUrl, {recursive: true, force: true}));
  const all = await renderer.getCompositions(serveUrl, {inputProps: {}, puppeteerInstance: browser, browserExecutable});
  assert.equal(new Set(all.map(({id}) => id)).size, 10);
  for (const {id, props, durationInFrames} of all) {
    assert.equal(id, props.style);
    assert.equal(props.manifest.durationInFrames, durationInFrames);
    assert.equal(props.timeline.totalFrames, durationInFrames);
  }
});
