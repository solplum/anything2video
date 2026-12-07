import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {getLayoutSpec} from '../scripts/lib/aspect.mjs';
import {CLASSIC_STYLE_CONTRACT, filmContractFromConfig, normalizeStyleContract, resolveFilmContract} from '../scripts/lib/contract.mjs';
import {validateScript} from '../scripts/lib/check-script.mjs';
import {audioLevels, checkReadability} from '../scripts/lib/check.mjs';
import {runMusic} from '../scripts/lib/music.mjs';
import {runVoice} from '../scripts/lib/voice.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const React = templateRequire('react');
const {renderToStaticMarkup} = templateRequire('react-dom/server');

test('style contract normalization and film contract overrides preserve classic defaults and validate capabilities', () => {
  assert.deepEqual(normalizeStyleContract({id: 'chalkboard'}), CLASSIC_STYLE_CONTRACT);

  const galleryMeta = {
    id: 'epoch-gallery',
    contract: {
      subtitleMode: 'none',
      narrationMode: 'visual-only',
      defaultTts: 'none',
      defaultMusicMode: 'beat-segments',
      supportedSubtitleModes: ['none', 'band'],
      supportedNarrationModes: ['visual-only', 'silent-cards', 'spoken'],
    },
  };

  const defaults = resolveFilmContract(galleryMeta, {});
  assert.equal(defaults.tts, 'none');
  assert.equal(defaults.musicArg, 'beat-segments');
  assert.deepEqual(defaults.contract, {
    subtitleMode: 'none',
    narrationMode: 'visual-only',
    scoreMode: 'beat-segments',
  });

  // Explicit spoken TTS switches default subtitleMode to 'band' unless overridden
  const spokenOverride = resolveFilmContract(galleryMeta, {tts: 'edge'});
  assert.equal(spokenOverride.tts, 'edge');
  assert.deepEqual(spokenOverride.contract, {
    subtitleMode: 'band',
    narrationMode: 'spoken',
    scoreMode: 'beat-segments',
  });

  assert.throws(() => resolveFilmContract(galleryMeta, {subtitleMode: 'overlay'}), /does not support subtitleMode/);
  assert.throws(() => resolveFilmContract(galleryMeta, {tts: 'edge', narrationMode: 'visual-only'}), /Cannot combine spoken TTS/);
  assert.deepEqual(filmContractFromConfig({style: 'chalkboard', tts: 'edge', music: {mode: 'auto'}}), {
    subtitleMode: 'band',
    narrationMode: 'spoken',
    scoreMode: 'single',
  });
});

test('getLayoutSpec frees bottom band in full-bleed mode and checkReadability enforces safeBottom=1080', () => {
  const band = getLayoutSpec('16:9', 'band');
  const full = getLayoutSpec('16:9', 'none');
  assert.equal(band.safeBottom, 910);
  assert.equal(band.subtitleHeight, 170);
  assert.equal(full.safeBottom, 1080);
  assert.equal(full.subtitleHeight, 0);

  const texts = [
    {id: 'plaque', text: '终章启幕', fromFrame: 1, writeEndFrame: 5, toFrame: 90, fontSize: 48, box: [120, 940, 480, 1030]},
  ];
  assert.equal(checkReadability(texts, 30, 90, '16:9', {subtitleMode: 'band'}).passed, false);
  assert.equal(checkReadability(texts, 30, 90, '16:9', {subtitleMode: 'none'}).passed, true);
});

test('visual-only script validation, silent durationSec timeline, and beat-segments synth audio work end-to-end', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-contract-flow-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));

  const script = {
    version: 3,
    topic: '跨代骑行',
    title: '跨越时代的双轮',
    mood: 'epic',
    sources: [],
    beats: [
      {id: 'B1', intent: '洞穴岩画', visual: '赭石岩壁。', sourceIds: [], narration: [], durationSec: 8, score: {track: 'synth:ancient'}},
      {id: 'B2', intent: '宋代山水', visual: '水墨石桥。', sourceIds: [], narration: ['山涧过桥'], durationSec: 8, score: {track: 'synth:ink'}},
      {id: 'B3', intent: '代码美学', visual: '蓝色蓝图。', sourceIds: [], narration: [], durationSec: 8, score: {track: 'synth:code'}},
    ],
  };

  assert.deepEqual(validateScript(script, [], {contract: {narrationMode: 'visual-only'}}), []);
  assert.ok(validateScript(script, [], {contract: {narrationMode: 'spoken'}}).length > 0);

  const film = {
    version: 3,
    slug: 'flow-test',
    style: 'chalkboard',
    aspect: '16:9',
    tts: 'none',
    contract: {subtitleMode: 'none', narrationMode: 'visual-only', scoreMode: 'beat-segments'},
    music: {mode: 'beat-segments', path: null},
  };
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify(film));
  fs.writeFileSync(path.join(dir, 'script.json'), JSON.stringify(script));

  const timeline = runVoice(['--film', dir]);
  assert.equal(timeline.totalFrames, 720);
  assert.equal(timeline.beats.length, 3);
  assert.deepEqual(timeline.beats.map((b) => [b.from, b.to]), [[1, 240], [241, 480], [481, 720]]);
  assert.equal(timeline.sentences.length, 1);

  fs.writeFileSync(path.join(dir, 'events.json'), JSON.stringify([{frame: 120, type: 'gong_hit', gain: 0.7}]));
  const mix = runMusic(['--film', dir]);
  assert.ok(fs.existsSync(mix.wavPath));
  assert.equal(mix.mixMeta.scoreSegments.length, 3);
  assert.ok(audioLevels(mix.mixMeta.lufs, 10 ** (mix.mixMeta.truePeak / 20)).passed);
});

test('PortalWindow isolates clipPath ids and proximity triggers resolve deterministic frames and events', () => {
  const {PortalWindow, SplitPortalLayer} = loadTemplate('core/portal.tsx');
  const {findCrossingFrame, evalProximityTrigger, collectProximityEvents} = loadTemplate('core/triggers.ts');

  const html = renderToStaticMarkup(
    React.createElement(
      'svg',
      {width: 400, height: 200},
      React.createElement(PortalWindow, {rect: {x: 0, y: 0, width: 200, height: 200}}, React.createElement('circle', {cx: 100, cy: 100, r: 20})),
      React.createElement(SplitPortalLayer, {
        panels: [
          {id: 'a', rect: {x: 0, y: 0, width: 200, height: 200}, renderBackdrop: () => React.createElement('rect', {width: 200, height: 200})},
          {id: 'b', rect: {x: 200, y: 0, width: 200, height: 200}, renderSubject: () => React.createElement('circle', {cx: 200, cy: 100, r: 30})},
        ],
      })
    )
  );
  const clipIds = [...html.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(clipIds.length, 3);
  assert.equal(new Set(clipIds).size, 3);

  const traj = (f) => 100 + (f - 1) * 10;
  const hit = findCrossingFrame(traj, 250, 100);
  assert.equal(hit, 16);
  assert.equal(evalProximityTrigger(15, hit, 20).triggered, false);
  const atHit = evalProximityTrigger(16, hit, 20);
  assert.equal(atHit.triggered, true);
  assert.equal(atHit.active, true);
  assert.equal(evalProximityTrigger(40, hit, 20).active, false);

  const events = collectProximityEvents(
    [
      {id: 'b', triggerX: 500, durationFrames: 15, foley: 'gong_hit', gain: 0.7},
      {id: 'a', triggerX: 250, durationFrames: 20, foley: 'chip_levelup', gain: 0.8},
    ],
    traj,
    100
  );
  assert.deepEqual(events.map((e) => [e.frame, e.type]), [[16, 'chip_levelup'], [41, 'gong_hit']]);
});
