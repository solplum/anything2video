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
