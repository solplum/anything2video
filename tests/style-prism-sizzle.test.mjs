import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {BGM_DIR, MOOD_TO_BGM} from '../scripts/lib/catalog.mjs';
import {readJson} from '../scripts/lib/files.mjs';
import {checkReadability, validateEvents} from '../scripts/lib/check.mjs';
import {scanSourceHygiene} from '../scripts/lib/remotion-host.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const React = templateRequire('react');
const {renderToStaticMarkup} = templateRequire('react-dom/server');
const tapisGrid = readJson(path.join(BGM_DIR, 'beat_grid.json')).tracks[MOOD_TO_BGM.upbeat];

test('prism-sizzle renders deterministically across 16:9 and 9:16 and supports none/band subtitleMode', async () => {
  const {DEFAULT_SCRIPT, DEFAULT_TIMELINE, resolveProps, Scene} = loadTemplate('demos/prism-sizzle/Film.tsx');
  assert.equal(DEFAULT_SCRIPT.beats.length, 6);
  assert.equal(DEFAULT_TIMELINE.totalFrames, 720);
  assert.equal(typeof Scene, 'function');

  for (const [aspect, subtitleMode, dims] of [
    ['16:9', 'none', {width: 1920, height: 1080}],
    ['9:16', 'none', {width: 1080, height: 1920}],
    ['9:16', 'band', {width: 1080, height: 1920}],
  ]) {
    const resolved = await resolveProps({aspect, subtitleMode});
    assert.equal(resolved.aspect, aspect);
    assert.equal(resolved.subtitleMode, subtitleMode);
    assert.deepEqual(resolved.manifest.shotStarts, [50, 386, 414, 441, 469, 496]);
    validateEvents(resolved.manifest.events, resolved.manifest.durationInFrames);
    const read = checkReadability(resolved.manifest.texts, 30, resolved.manifest.durationInFrames, aspect, {
      subtitleMode,
      narrationMode: 'visual-only',
    });
    assert.deepEqual(read.violations, [], `${aspect}/${subtitleMode}`);

    for (const frame of [38, 175, 335, 420, 555, 685]) {
      const physical = frame - 1;
      const {FilmView} = loadTemplate('demos/prism-sizzle/Film.tsx', {
        react: {...React, useMemo: (fn) => fn()},
        remotion: {
          ...templateRequire('remotion'),
          useCurrentFrame: () => physical,
          useVideoConfig: () => ({fps: 30, ...dims}),
        },
      });
      const provider = FilmView(resolved);
      const sceneEl = provider.props.children[1].props.children;
      const html = renderToStaticMarkup(React.cloneElement(provider, {}, sceneEl));
      assert.ok(html.length > 200, `Expected non-empty markup for ${aspect}/${subtitleMode} @ f${frame}`);
      if (subtitleMode === 'band') {
        assert.ok(html.includes('PRISM // REEL'), `Expected PrismSubtitles band for ${aspect} @ f${frame}`);
      }
    }
  }
});

test('prism-sizzle embeds real assetsManifest plates, snaps cuts to beatGrid across 16:9/9:16, and fails fast without staged assets', async (t) => {
  const prism = loadTemplate('styles/prism-sizzle/index.ts');

  const script = {
    version: 3,
    topic: 'Real Asset + Beat Sync Probe',
    title: 'Real Asset + Beat Sync Probe',
    mood: 'upbeat',
    sources: [],
    beats: [
      {id: 'B01', intent: 'Intro', visual: 'Iris', sourceIds: [], narration: [], durationSec: 2.0},
      {id: 'B02', intent: 'Split', visual: 'Accordion', sourceIds: [], narration: [], durationSec: 6.0},
      {id: 'B03', intent: 'Bento', visual: 'Grid', sourceIds: [], narration: [], durationSec: 6.0},
      {id: 'B04', intent: 'Burst', visual: 'MatchCut', sourceIds: [], narration: [], durationSec: 6.0},
      {id: 'B05', intent: 'Compare', visual: 'Compare', sourceIds: [], narration: [], durationSec: 4.0},
      {id: 'B06', intent: 'Lockup', visual: 'Finale', sourceIds: [], narration: [], durationSec: 4.0},
    ],
  };
  const timeline = {
    fps: 30,
    totalFrames: 840,
    sentences: [],
    beats: [
      {id: 'B01', intent: 'Intro', from: 1, to: 60, sentenceStartIdx: 0, sentenceCount: 0},
      {id: 'B02', intent: 'Split', from: 61, to: 240, sentenceStartIdx: 0, sentenceCount: 0},
      {id: 'B03', intent: 'Bento', from: 241, to: 420, sentenceStartIdx: 0, sentenceCount: 0},
      {id: 'B04', intent: 'Burst', from: 421, to: 600, sentenceStartIdx: 0, sentenceCount: 0},
      {id: 'B05', intent: 'Compare', from: 601, to: 720, sentenceStartIdx: 0, sentenceCount: 0},
      {id: 'B06', intent: 'Lockup', from: 721, to: 840, sentenceStartIdx: 0, sentenceCount: 0},
    ],
    beatGrid: {track: 'tapis-615.mp3', ...tapisGrid},
  };

  const assetsManifest = {
    version: 1,
    policy: 'real-assets',
    assets: [
      {id: 'brand-logo', kind: 'image', path: '/tmp/logo.svg', publicPath: 'user-assets/logo.svg', source: 'file:///tmp/logo.svg', license: 'MIT', sha256: 'a'.repeat(64)},
      {id: 'gallery-ui', kind: 'image', path: '/tmp/gallery.png', publicPath: 'user-assets/gallery.png', source: 'file:///tmp/gallery.png', license: 'MIT', sha256: 'b'.repeat(64)},
      {id: 'poster-a', kind: 'image', path: '/tmp/a.jpg', publicPath: 'user-assets/a.jpg', source: 'file:///tmp/a.jpg', license: 'MIT', sha256: 'c'.repeat(64)},
      {id: 'poster-b', kind: 'image', path: '/tmp/b.jpg', publicPath: 'user-assets/b.jpg', source: 'file:///tmp/b.jpg', license: 'MIT', sha256: 'd'.repeat(64)},
    ],
  };

  const matchBeats = [
    {polarity: 'obsidian', tag: '01', word: 'FIRST', motif: 'grid', media: {assetId: 'poster-a'}},
    {polarity: 'chalk', tag: '02', word: 'SECOND', motif: 'radar', media: {assetId: 'poster-b'}},
    {polarity: 'lime', tag: '03', word: 'THIRD', motif: 'bars', media: {assetId: 'gallery-ui'}},
    {polarity: 'obsidian', tag: '04', word: 'FOURTH', motif: 'burst', media: {assetId: 'poster-a'}},
  ];

  const boundaries = prism.getMatchCutBoundaries(421, 600, matchBeats.length, timeline.beatGrid);
  assert.equal(boundaries.length, 4);
  assert.equal(prism.getMatchCutPolarity(boundaries[1] - 1, 421, 600, matchBeats, timeline.beatGrid), 'obsidian');
  assert.equal(prism.getMatchCutPolarity(boundaries[1], 421, 600, matchBeats, timeline.beatGrid), 'chalk');
  assert.equal(prism.getMatchCutPolarity(boundaries[2], 421, 600, matchBeats, timeline.beatGrid), 'lime');

  const hit = prism.resolveBentoHitFrame(241, 420, timeline.beatGrid);
  assert.ok(hit > 241 && hit < 420);

  const tmpDir = fs.mkdtempSync(path.join(process.cwd(), 'template/src/.probe-prism-'));
  t.after(() => fs.rmSync(tmpDir, {recursive: true, force: true}));
  const probeFilmPath = path.join(tmpDir, 'Film.tsx');
  fs.writeFileSync(
    probeFilmPath,
    `import React from 'react';
import {defineFilm, type ScriptJson, type Timeline} from '../core';
import {
  AccordionSplitStage,
  ApertureIntroOverlay,
  ArchitectureCompareSplit,
  BentoPrismGrid,
  MatchCutApertureBurst,
  PrismLockupCard,
  PrismStage,
  getMatchCutBoundaries,
  resolveBentoHitFrame,
  type MatchCutBeat,
} from '../styles/prism-sizzle';

const SCRIPT: ScriptJson = ${JSON.stringify(script)};
const TIMELINE: Timeline = ${JSON.stringify(timeline)};
const MATCH_BEATS: readonly MatchCutBeat[] = ${JSON.stringify(matchBeats)};
const HIT = resolveBentoHitFrame(241, 420, TIMELINE.beatGrid);

const ProbeScene: React.FC = () => (
  <PrismStage polarity="obsidian">
    <ApertureIntroOverlay startFrame={1} endFrame={60} logoMedia={{assetId: 'brand-logo'}} />
    <AccordionSplitStage
      startFrame={61}
      endFrame={240}
      paneMedia={[{assetId: 'poster-a'}, {assetId: 'gallery-ui', frame: 'browser', label: 'GALLERY'}, {assetId: 'poster-b'}]}
    />
    <BentoPrismGrid
      startFrame={241}
      endFrame={420}
      heroMedia={{assetId: 'gallery-ui', frame: 'browser', label: 'A2V'}}
      tile1Media={{assetId: 'poster-a'}}
      tile2Media={{assetId: 'poster-b', frame: 'device'}}
    />
    <MatchCutApertureBurst startFrame={421} endFrame={600} beats={MATCH_BEATS} />
    <ArchitectureCompareSplit
      startFrame={601}
      endFrame={720}
      leftMedia={{assetId: 'poster-a'}}
      rightMedia={{assetId: 'poster-b'}}
    />
    <PrismLockupCard
      startFrame={721}
      endFrame={840}
      brandTitle="ANYTHING2VIDEO"
      logoMedia={{assetId: 'brand-logo'}}
    />
  </PrismStage>
);

export const {FilmView, resolveProps} = defineFilm({
  style: 'prism-sizzle',
  slug: 'probe-assets',
  defaultScript: SCRIPT,
  defaultTimeline: TIMELINE,
  buildManifest: ({manifest}) => {
    getMatchCutBoundaries(421, 600, MATCH_BEATS.length, TIMELINE.beatGrid);
    manifest.event({type: 'slam', frame: HIT});
  },
  Component: ProbeScene,
});
`,
  );
  const probeRel = path.relative(path.join(process.cwd(), 'template/src'), probeFilmPath);

  const renderFrameWithMocks = async (frame, dims, manifestOverride) => {
    const {FilmView, resolveProps} = loadTemplate(probeRel, {
      react: {...React, useMemo: (fn) => fn()},
      remotion: {
        ...templateRequire('remotion'),
        useCurrentFrame: () => frame - 1,
        useVideoConfig: () => ({fps: 30, ...dims}),
        Img: ({src, ...rest}) => React.createElement('img', {src, ...rest}),
      },
    });
    const resolved = await resolveProps({
      aspect: dims.width > dims.height ? '16:9' : '9:16',
      assetsManifest: manifestOverride,
    });
    assert.deepEqual(resolved.manifest.shotStarts, [...boundaries, 601]);
    const provider = FilmView(resolved);
    return renderToStaticMarkup(React.cloneElement(provider, {}, provider.props.children[1].props.children));
  };

  for (const [aspect, dims] of [
    ['16:9', {width: 1920, height: 1080}],
    ['9:16', {width: 1080, height: 1920}],
  ]) {
    for (const frame of [35, 140, hit, boundaries[1], 660, 780]) {
      const html = await renderFrameWithMocks(frame, dims, assetsManifest);
      assert.ok(html.includes('<image href="'), `Expected <svg><image> plate at ${aspect} f${frame}`);
      assert.equal(/<img[^>]*transform\s*:/i.test(html), false, '<img> must never carry CSS transform');
    }
  }

  // Fail fast when procedural policy tries to render real media slot (even when narrow accordion pane would skip mount)
  await assert.rejects(
    () => renderFrameWithMocks(35, {width: 1920, height: 1080}, {version: 1, policy: 'procedural', assets: []}),
    /requires staged assets/,
  );

  // Narrow accordion middle pane with missing assetId still throws instead of falling back to crystal,
  // and short 20-frame ApertureIntroOverlay with beatGrid renders cleanly without throwing.
  const narrowProbePath = path.join(tmpDir, 'NarrowProbe.tsx');
  fs.writeFileSync(
    narrowProbePath,
    `import React from 'react';
import {defineFilm, type ScriptJson, type Timeline} from '../core';
import {AccordionSplitStage, ApertureIntroOverlay, PrismStage} from '../styles/prism-sizzle';
const SCRIPT: ScriptJson = ${JSON.stringify(script)};
const TIMELINE: Timeline = ${JSON.stringify(timeline)};
const ShortIrisScene: React.FC = () => (
  <PrismStage polarity="obsidian">
    <ApertureIntroOverlay startFrame={1} endFrame={20} logoMedia={{assetId: 'brand-logo'}} />
  </PrismStage>
);
const NarrowAccordionScene: React.FC = () => (
  <PrismStage polarity="obsidian">
    <AccordionSplitStage
      startFrame={61}
      endFrame={240}
      weightPresets={[[100, 1, 100]]}
      paneMedia={[undefined, {assetId: 'missing-id'}, undefined]}
    />
  </PrismStage>
);
export const shortIrisFilm = defineFilm({
  style: 'prism-sizzle',
  slug: 'short-iris',
  defaultScript: SCRIPT,
  defaultTimeline: TIMELINE,
  buildManifest: () => {},
  Component: ShortIrisScene,
});
export const narrowAccordionFilm = defineFilm({
  style: 'prism-sizzle',
  slug: 'narrow-accordion',
  defaultScript: SCRIPT,
  defaultTimeline: TIMELINE,
  buildManifest: () => {},
  Component: NarrowAccordionScene,
});
`,
  );
  const narrowRel = path.relative(path.join(process.cwd(), 'template/src'), narrowProbePath);
  const renderNarrowExport = async (exportName, frame, manifestOverride) => {
    const mod = loadTemplate(narrowRel, {
      react: {...React, useMemo: (fn) => fn()},
      remotion: {
        ...templateRequire('remotion'),
        useCurrentFrame: () => frame - 1,
        useVideoConfig: () => ({fps: 30, width: 1920, height: 1080}),
        Img: ({src, ...rest}) => React.createElement('img', {src, ...rest}),
      },
    });
    const {FilmView, resolveProps} = mod[exportName];
    const resolved = await resolveProps({aspect: '16:9', assetsManifest: manifestOverride});
    const provider = FilmView(resolved);
    return renderToStaticMarkup(React.cloneElement(provider, {}, provider.props.children[1].props.children));
  };
  const shortIrisHtml = await renderNarrowExport('shortIrisFilm', 10, assetsManifest);
  assert.ok(shortIrisHtml.includes('<svg'), 'Short 20-frame ApertureIntroOverlay with beatGrid must render cleanly');
  await assert.rejects(
    () => renderNarrowExport('narrowAccordionFilm', 100, assetsManifest),
    /not found in assetsManifest/,
  );

  // Confirm prism-sizzle style source itself passes scanSourceHygiene
  assert.deepEqual(scanSourceHygiene(path.join(process.cwd(), 'template/src/styles/prism-sizzle')), []);
});

test('prism-sizzle embeds kind="video" clips with frame-accurate Sequence, audio truth table, and Fail-Fast validation across 16:9 and 9:16', async (t) => {
  const prism = loadTemplate('styles/prism-sizzle/index.ts');

  assert.deepEqual(prism.resolvePrismVideoPlayback({assetId: 'clip'}), {
    trimBeforeFrames: 0,
    muted: true,
    volume: 0,
    playbackRate: 1,
    objectPosition: 'center center',
  });
  assert.deepEqual(prism.resolvePrismVideoPlayback({assetId: 'clip', muted: true, volume: 0.7}), {
    trimBeforeFrames: 0,
    muted: true,
    volume: 0,
    playbackRate: 1,
    objectPosition: 'center center',
  });
  assert.deepEqual(prism.resolvePrismVideoPlayback({assetId: 'clip', muted: false}), {
    trimBeforeFrames: 0,
    muted: false,
    volume: 1,
    playbackRate: 1,
    objectPosition: 'center center',
  });
  assert.deepEqual(prism.resolvePrismVideoPlayback({assetId: 'clip', muted: false, volume: 0}), {
    trimBeforeFrames: 0,
    muted: true,
    volume: 0,
    playbackRate: 1,
    objectPosition: 'center center',
  });
  assert.deepEqual(
    prism.resolvePrismVideoPlayback(
      {assetId: 'clip', trimStartSec: 1.5, volume: 0.25, playbackRate: 1.25, objectPosition: '50% 25%'},
      30,
    ),
    {
      trimBeforeFrames: 45,
      muted: false,
      volume: 0.25,
      playbackRate: 1.25,
      objectPosition: '50% 25%',
    },
  );

  const videoManifest = {
    version: 1,
    policy: 'real-assets',
    assets: [
      {
        id: 'demo-muxed',
        kind: 'video',
        path: '/tmp/demo-muxed.mp4',
        publicPath: 'user-assets/demo-muxed.mp4',
        source: 'file:///tmp/demo-muxed.mp4',
        license: 'MIT',
        sha256: '1'.repeat(64),
        width: 1920,
        height: 1080,
        durationSec: 12,
        hasAudio: true,
      },
      {
        id: 'demo-muxed-alt',
        kind: 'video',
        path: '/tmp/demo-muxed-alt.mp4',
        publicPath: 'user-assets/demo-muxed-alt.mp4',
        source: 'file:///tmp/demo-muxed-alt.mp4',
        license: 'MIT',
        sha256: '5'.repeat(64),
        width: 1920,
        height: 1080,
        durationSec: 10,
        hasAudio: true,
      },
      {
        id: 'legacy-video-no-meta',
        kind: 'video',
        path: '/tmp/legacy.mp4',
        publicPath: 'user-assets/legacy.mp4',
        source: 'file:///tmp/legacy.mp4',
        license: 'MIT',
        sha256: '6'.repeat(64),
      },
      {
        id: 'demo-silent',
        kind: 'video',
        path: '/tmp/demo-silent.mov',
        publicPath: 'user-assets/demo-silent.mov',
        source: 'file:///tmp/demo-silent.mov',
        license: 'MIT',
        sha256: '2'.repeat(64),
        width: 1280,
        height: 720,
        durationSec: 8,
        hasAudio: false,
      },
      {
        id: 'code-file',
        kind: 'code',
        path: '/tmp/app.ts',
        publicPath: 'user-assets/app.ts',
        source: 'file:///tmp/app.ts',
        license: 'MIT',
        sha256: '3'.repeat(64),
      },
      {
        id: 'unstaged-video',
        kind: 'video',
        path: '/tmp/unstaged.mp4',
        source: 'file:///tmp/unstaged.mp4',
        license: 'MIT',
        sha256: '4'.repeat(64),
        width: 1280,
        height: 720,
        durationSec: 5,
        hasAudio: false,
      },
    ],
  };

  assert.throws(
    () => prism.resolvePrismMedia({version: 1, policy: 'procedural', assets: []}, {assetId: 'demo-muxed'}),
    /requires staged assets/,
  );
  assert.throws(
    () => prism.resolvePrismMedia(videoManifest, {assetId: 'missing-clip'}),
    /not found in assetsManifest/,
  );
  assert.throws(
    () => prism.resolvePrismMedia(videoManifest, {assetId: '   '}),
    /non-empty assetId/,
  );
  assert.throws(
    () => prism.resolvePrismMedia(videoManifest, {assetId: 'unstaged-video'}),
    /missing staged publicPath/,
  );
  assert.throws(
    () => prism.resolvePrismMedia(videoManifest, {assetId: 'code-file'}),
    /must be image, ai-image, or video/,
  );
  assert.throws(
    () => prism.resolvePrismMedia({...videoManifest, policy: 'ai-images'}, {assetId: 'demo-muxed'}),
    /requires policy "real-assets" or "hybrid"/,
  );
  for (const badTrim of [-0.5, Number.NaN]) {
    assert.throws(
      () => prism.resolvePrismMedia(videoManifest, {assetId: 'demo-muxed', trimStartSec: badTrim}),
      /Invalid trimStartSec/,
    );
  }
  for (const outOfRangeTrim of [11.99, 12, 14]) {
    assert.throws(
      () => prism.resolvePrismMedia(videoManifest, {assetId: 'demo-muxed', trimStartSec: outOfRangeTrim}),
      /exceeds video duration/,
    );
  }
  assert.throws(
    () => prism.resolvePrismMedia(videoManifest, {assetId: 'legacy-video-no-meta'}),
    /missing probed durationSec\/hasAudio metadata/,
  );
  assert.throws(
    () =>
      prism.assertUniqueAudibleVideoSlots(videoManifest, [
        {assetId: 'demo-muxed', volume: 0.25},
        {assetId: 'demo-muxed', muted: false},
      ]),
    /cannot play unmuted audio in multiple concurrent slots/,
  );
  for (const badVol of [-0.1, 1.1, Number.NaN]) {
    assert.throws(
      () => prism.resolvePrismMedia(videoManifest, {assetId: 'demo-muxed', volume: badVol}),
      /Invalid volume/,
    );
  }
  for (const badRate of [0, -1, Number.NaN]) {
    assert.throws(
      () => prism.resolvePrismMedia(videoManifest, {assetId: 'demo-muxed', playbackRate: badRate}),
      /Invalid playbackRate/,
    );
  }
  for (const unmutedSlot of [
    {assetId: 'demo-silent', muted: false},
    {assetId: 'demo-silent', volume: 0.3},
  ]) {
    assert.throws(
      () => prism.resolvePrismMedia(videoManifest, unmutedSlot),
      /has no audio stream/,
    );
  }
  assert.throws(() => prism.resolvePrismVideoPlayback({assetId: 'demo-muxed'}, 0), /Invalid fps/);

  const script = {
    version: 3,
    topic: 'Video Clip Integration Probe',
    title: 'Video Clip Integration Probe',
    mood: 'upbeat',
    sources: [],
    beats: [
      {id: 'B01', intent: 'Split', visual: 'Accordion', sourceIds: [], narration: [], durationSec: 6.0},
      {id: 'B02', intent: 'Bento', visual: 'Grid', sourceIds: [], narration: [], durationSec: 6.0},
      {id: 'B03', intent: 'Burst', visual: 'MatchCut', sourceIds: [], narration: [], durationSec: 6.0},
      {id: 'B04', intent: 'Compare', visual: 'Compare', sourceIds: [], narration: [], durationSec: 4.0},
    ],
  };
  const timeline = {
    fps: 30,
    totalFrames: 720,
    sentences: [],
    beats: [
      {id: 'B01', intent: 'Split', from: 61, to: 240, sentenceStartIdx: 0, sentenceCount: 0},
      {id: 'B02', intent: 'Bento', from: 241, to: 420, sentenceStartIdx: 0, sentenceCount: 0},
      {id: 'B03', intent: 'Burst', from: 421, to: 600, sentenceStartIdx: 0, sentenceCount: 0},
      {id: 'B04', intent: 'Compare', from: 601, to: 720, sentenceStartIdx: 0, sentenceCount: 0},
    ],
    beatGrid: {track: 'tapis-615.mp3', ...tapisGrid},
  };
  const matchBeats = [
    {polarity: 'obsidian', tag: '01', word: 'ONE', motif: 'grid', media: {assetId: 'demo-silent'}},
    {
      polarity: 'chalk',
      tag: '02',
      word: 'TWO',
      motif: 'radar',
      media: {assetId: 'demo-muxed', trimStartSec: 2, muted: true, volume: 0.7, playbackRate: 1.5},
    },
    {polarity: 'lime', tag: '03', word: 'THREE', motif: 'bars', media: {assetId: 'demo-silent'}},
    {polarity: 'obsidian', tag: '04', word: 'FOUR', motif: 'burst', media: {assetId: 'demo-muxed'}},
  ];
  const boundaries = prism.getMatchCutBoundaries(421, 600, matchBeats.length, timeline.beatGrid);
  const hit = prism.resolveBentoHitFrame(241, 420, timeline.beatGrid);

  const tmpDir = fs.mkdtempSync(path.join(process.cwd(), 'template/src/.probe-prism-video-'));
  t.after(() => fs.rmSync(tmpDir, {recursive: true, force: true}));
  const probeFilmPath = path.join(tmpDir, 'Film.tsx');
  fs.writeFileSync(
    probeFilmPath,
    `import React from 'react';
import {defineFilm, type ScriptJson, type Timeline} from '../core';
import {
  AccordionSplitStage,
  ArchitectureCompareSplit,
  BentoPrismGrid,
  MatchCutApertureBurst,
  PrismStage,
  type MatchCutBeat,
} from '../styles/prism-sizzle';

const SCRIPT: ScriptJson = ${JSON.stringify(script)};
const TIMELINE: Timeline = ${JSON.stringify(timeline)};
const MATCH_BEATS: readonly MatchCutBeat[] = ${JSON.stringify(matchBeats)};

const VideoProbeScene: React.FC = () => (
  <PrismStage polarity="obsidian">
    <AccordionSplitStage
      startFrame={61}
      endFrame={240}
      paneMedia={[
        undefined,
        {
          assetId: 'demo-muxed',
          frame: 'browser',
          label: 'RECORDER',
          fit: 'cover',
          trimStartSec: 1.5,
          playbackRate: 1.25,
          objectPosition: '50% 25%',
        },
        undefined,
      ]}
    />
    <BentoPrismGrid
      startFrame={241}
      endFrame={420}
      heroMedia={{assetId: 'demo-muxed', frame: 'browser', label: 'HERO', fit: 'cover', trimStartSec: 0, volume: 0.25}}
      tile2Media={{assetId: 'demo-muxed-alt', frame: 'device', fit: 'contain', muted: false, objectPosition: 'left top'}}
    />
    <MatchCutApertureBurst startFrame={421} endFrame={600} beats={MATCH_BEATS} />
    <ArchitectureCompareSplit
      startFrame={601}
      endFrame={720}
      leftMedia={{assetId: 'demo-silent', frame: 'device'}}
      rightMedia={{assetId: 'demo-muxed', frame: 'browser', volume: 0.4}}
    />
  </PrismStage>
);

export const {FilmView, resolveProps} = defineFilm({
  style: 'prism-sizzle',
  slug: 'probe-video',
  defaultScript: SCRIPT,
  defaultTimeline: TIMELINE,
  buildManifest: () => {},
  Component: VideoProbeScene,
});
`,
  );
  const probeRel = path.relative(path.join(process.cwd(), 'template/src'), probeFilmPath);

  const renderVideoFrame = async (frame, dims) => {
    const sequences = [];
    const videos = [];
    const imgs = [];
    const {FilmView, resolveProps} = loadTemplate(probeRel, {
      react: {...React, useMemo: (fn) => fn()},
      remotion: {
        ...templateRequire('remotion'),
        useCurrentFrame: () => frame - 1,
        useVideoConfig: () => ({fps: 30, ...dims}),
        Img: (props) => {
          imgs.push(props);
          return React.createElement('img', {src: props.src, alt: props.alt});
        },
        Sequence: ({children, ...props}) => {
          sequences.push(props);
          return React.createElement('div', {'data-seq': props.from}, children);
        },
        OffthreadVideo: (props) => {
          videos.push(props);
          return React.createElement('video', {'data-src': props.src});
        },
      },
    });
    const resolved = await resolveProps({
      aspect: dims.width > dims.height ? '16:9' : '9:16',
      assetsManifest: videoManifest,
    });
    const provider = FilmView(resolved);
    const html = renderToStaticMarkup(React.cloneElement(provider, {}, provider.props.children[1].props.children));
    return {html, sequences, videos, imgs};
  };

  for (const [aspect, dims] of [
    ['16:9', {width: 1920, height: 1080}],
    ['9:16', {width: 1080, height: 1920}],
  ]) {
    const acc = await renderVideoFrame(140, dims);
    assert.equal(acc.imgs.length, 0, `${aspect} Accordion must not emit <Img> for video`);
    assert.equal(acc.html.includes('<image href='), false, `${aspect} Accordion must not emit <svg><image>`);
    assert.deepEqual(acc.sequences, [{from: 60, durationInFrames: 180, layout: 'none'}]);
    assert.equal(acc.videos.length, 1);
    assert.equal(acc.videos[0].trimBefore, 45);
    assert.equal(acc.videos[0].muted, true);
    assert.equal(acc.videos[0].volume, 0);
    assert.equal(acc.videos[0].playbackRate, 1.25);
    assert.equal(acc.videos[0].style.objectFit, 'cover');
    assert.equal(acc.videos[0].style.objectPosition, '50% 25%');
    assert.equal(acc.videos[0].style.transform, undefined);

    const bento = await renderVideoFrame(hit, dims);
    assert.equal(bento.imgs.length, 0, `${aspect} Bento must not emit <Img> for video`);
    assert.equal(bento.html.includes('<image href='), false, `${aspect} Bento must not emit <svg><image>`);
    assert.deepEqual(bento.sequences, [
      {from: 240, durationInFrames: 180, layout: 'none'},
      {from: 240, durationInFrames: 180, layout: 'none'},
    ]);
    assert.equal(bento.videos.length, 2);
    assert.equal(bento.videos[0].trimBefore, undefined);
    assert.equal(bento.videos[0].muted, false);
    assert.equal(bento.videos[0].volume, 0.25);
    assert.equal(bento.videos[0].style.objectFit, 'cover');
    assert.equal(bento.videos[0].style.objectPosition, 'center center');
    assert.equal(bento.videos[1].muted, false);
    assert.equal(bento.videos[1].volume, 1);
    assert.equal(bento.videos[1].style.objectFit, 'contain');
    assert.equal(bento.videos[1].style.objectPosition, 'left top');

    const burst = await renderVideoFrame(boundaries[1], dims);
    assert.equal(burst.imgs.length, 0);
    assert.deepEqual(burst.sequences, [
      {from: boundaries[1] - 1, durationInFrames: boundaries[2] - boundaries[1], layout: 'none'},
    ]);
    assert.equal(burst.videos[0].trimBefore, 60);
    assert.equal(burst.videos[0].muted, true);
    assert.equal(burst.videos[0].volume, 0);
    assert.equal(burst.videos[0].playbackRate, 1.5);

    const cmp = await renderVideoFrame(660, dims);
    assert.equal(cmp.imgs.length, 0);
    assert.deepEqual(cmp.sequences, [
      {from: 600, durationInFrames: 120, layout: 'none'},
      {from: 600, durationInFrames: 120, layout: 'none'},
    ]);
    assert.equal(cmp.videos[0].muted, true);
    assert.equal(cmp.videos[0].volume, 0);
    assert.equal(cmp.videos[1].muted, false);
    assert.equal(cmp.videos[1].volume, 0.4);
  }
});
