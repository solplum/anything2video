import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {checkReadability, measureTensionDiagnostic} from '../scripts/lib/check.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const React = templateRequire('react');
const {renderToStaticMarkup} = templateRequire('react-dom/server');

const ma = loadTemplate('core/narrative/ma.ts');
const staging = loadTemplate('core/narrative/staging.ts');
const moodMod = loadTemplate('core/narrative/mood.ts');

function stubFilmOverrides(frame = 10) {
  const ctx = {
    frame,
    t: (frame - 1) / 30,
    fps: 30,
    width: 1920,
    height: 1080,
    aspect: '16:9',
    subtitleMode: 'none',
    safeBottom: 1080,
    time: {totalFrames: 450, cueAt: () => null, beat: () => ({from: 1, to: 450}), sentence: () => ({from: 1, to: 450}), mark: () => 1},
    script: {version: 3, topic: 't', title: 't', mood: 'epic', sources: [], beats: []},
    hanziData: {},
    noSubtitles: true,
  };
  return {react: {...React, useContext: () => ctx}};
}

test('ma.ts validates Ma bounds, evaluates phase transitions, builds locked Shot & music vacuum', () => {
  const spec = {id: 'ma-climax', fromFrame: 181, toFrame: 206, impactFrame: 211, slashFrames: 4, audioLeadFrames: 5};
  const v = ma.validateMaWindow(spec);
  assert.equal(v.span, 26);
  assert.equal(v.slashFrames, 4);

  assert.throws(() => ma.validateMaWindow({...spec, toFrame: 216, impactFrame: 221}), /35/);
  assert.throws(() => ma.validateMaWindow({...spec, toFrame: 185, impactFrame: 190}), /12/);
  assert.throws(() => ma.validateMaWindow({...spec, slashFrames: 6, impactFrame: 213}), /5/);
  assert.throws(() => ma.validateMaWindow({...spec, impactFrame: 212}), /equal toFrame \+ slashFrames \+ 1/);

  assert.equal(ma.evalMaWindow(175, spec).phase, 'before');
  assert.equal(ma.evalMaWindow(176, spec).audioVacuumActive, true);
  assert.equal(ma.evalMaWindow(181, spec).phase, 'ma');
  assert.equal(ma.evalMaWindow(194, spec).inMa, true);
  assert.equal(ma.evalMaWindow(207, spec).phase, 'slash');
  assert.equal(ma.evalMaWindow(211, spec).phase, 'impact1');
  assert.equal(ma.evalMaWindow(211, spec).impactPolarity, 'white');
  assert.equal(ma.evalMaWindow(212, spec).phase, 'impact2');
  assert.equal(ma.evalMaWindow(212, spec).impactPolarity, 'black');
  assert.equal(ma.evalMaWindow(213, spec).phase, 'after');

  const shots = [
    {id: 'pre', fromFrame: 1, toFrame: 180, scale: 'medium', cx: 960, cy: 540, zoom: 1.2, motion: {kind: 'push', toZoom: 2.28}},
    ma.buildMaLockedShot(spec, {cx: 960, cy: 565, zoom: 2.28, rot: -4.2}),
    {id: 'post', fromFrame: 207, toFrame: 260, scale: 'medium', cx: 960, cy: 580, zoom: 1.5, motion: {kind: 'pull', toZoom: 1.1}},
  ];
  assert.equal(staging.checkShotMotionCoverage(shots, 260).passed, true);

  const vac = ma.buildMaMusicVacuum(spec, 30, 14);
  assert.equal(vac.cutAtSec, 5.833);
  assert.equal(vac.resumeAfterSec, 7.467);
  assert.equal(vac.vacuumDurSec, 1.633);
});

test('cinemaTension and all 4 style wrappers render deterministically with unique clipPaths and depth > 1 occlusion', () => {
  const overrides = stubFilmOverrides(320);
  const ct = loadTemplate('core/narrative/cinemaTension.tsx', overrides);
  const sil = loadTemplate('styles/silhouette-cinema/tension.tsx', overrides);
  const sb = loadTemplate('styles/storybook-life/tension.tsx', overrides);
  const sf = loadTemplate('styles/sci-fi-chronicle/tension.tsx', overrides);
  const pb = loadTemplate('styles/popup-book/tension.tsx', overrides);

  const cam = {cx: 960, cy: 540, zoom: 2.2, rot: -3};
  const mood = moodMod.ACT_MOODS['crisis-crimson'];

  for (const [Comp, variant] of [
    [sil.SilhouetteImpactFrame, 'blade-cut'],
    [sb.StorybookImpactFrame, 'page-burst'],
    [sf.SciFiImpactFrame, 'orbital-beam'],
    [pb.PopUpImpactFrame, 'paper-cut'],
  ]) {
    const wHtml = renderToStaticMarkup(React.createElement(Comp, {polarity: 'white'}));
    const bHtml = renderToStaticMarkup(React.createElement(Comp, {polarity: 'black'}));
    assert.ok(wHtml.includes('data-impact-polarity="white"'));
    assert.ok(bHtml.includes('data-impact-polarity="black"'));
    assert.ok(wHtml.includes(`data-impact-variant="${variant}"`));
  }

  assert.throws(
    () => renderToStaticMarkup(React.createElement(ct.ForegroundOcclusionLayer, {camera: cam, depth: 1.0})),
    /depth > 1.0/
  );

  const ecuHtml = renderToStaticMarkup(
    React.createElement(
      'div',
      null,
      React.createElement(sil.SilhouetteEcuHatGlint, {frame: 132, mood, camera: cam, glintProgress: 0.5}),
      React.createElement(sil.SilhouetteEcuGripChain, {frame: 194, camera: cam, tensionP: 0.9, maDarkness: 0.94, maLocked: true}),
      React.createElement(sb.StorybookEcuDeskInsert, {frame: 132, mood, camera: cam, glintProgress: 0.5}),
      React.createElement(sf.SciFiEcuVisorInsert, {frame: 132, mood, camera: cam, lockProgress: 0.5}),
      React.createElement(pb.PopUpEcuPaperFoldInsert, {frame: 132, mood, camera: cam, foldProgress: 0.5}),
      React.createElement(sil.SilhouetteDiegeticSeal, {text: '「此户归吾赊账」', fromFrame: 306, toFrame: 402}),
      React.createElement(sb.StorybookDiegeticNote, {text: '「旧笔记」', fromFrame: 306, toFrame: 402}),
      React.createElement(sf.SciFiDiegeticCallout, {text: '「ORBITAL LOCK」', fromFrame: 306, toFrame: 402}),
      React.createElement(pb.PopUpDiegeticTitlePlate, {text: '「纸艺终章」', fromFrame: 306, toFrame: 402})
    )
  );
  assert.ok(ecuHtml.includes('「此户归吾赊账」'));
  assert.ok(ecuHtml.includes('「ORBITAL LOCK」'));

  const irisHtml = renderToStaticMarkup(
    React.createElement(
      'svg',
      {width: 1920, height: 1080},
      React.createElement(sil.SilhouetteMatchCutIris, {progress: 0.5}, React.createElement('rect', {width: 10, height: 10})),
      React.createElement(sb.StorybookMatchCutPageIris, {progress: 0.5}, React.createElement('rect', {width: 10, height: 10})),
      React.createElement(sf.SciFiMatchCutAperture, {progress: 0.5}, React.createElement('rect', {width: 10, height: 10})),
      React.createElement(pb.PopUpMatchCutFoldIris, {progress: 0.5}, React.createElement('rect', {width: 10, height: 10}))
    )
  );
  const clipIds = [...irisHtml.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(clipIds.length, 4);
  assert.equal(new Set(clipIds).size, 4);
});

test('checkReadability allows empty or exempt texts only in visual-only mode while guarding silent-cards', () => {
  assert.equal(checkReadability([], 30, 90, '16:9', {narrationMode: 'visual-only'}).passed, true);
  assert.equal(checkReadability([], 30, 90, '16:9', {narrationMode: 'silent-cards'}).passed, false);
  assert.equal(checkReadability([], 30, 90, '16:9', {narrationMode: 'spoken'}).passed, false);

  const exemptOnly = [{id: 'stamp', text: '', pass: true, fromFrame: 1, writeEndFrame: 1, toFrame: 60, fontSize: 24, box: [10, 10, 100, 60]}];
  assert.equal(checkReadability(exemptOnly, 30, 60, '16:9', {narrationMode: 'visual-only'}).passed, true);
  assert.equal(checkReadability(exemptOnly, 30, 60, '16:9', {narrationMode: 'silent-cards'}).passed, false);

  const badFont = [{id: 'small', text: '蓝光', fromFrame: 1, writeEndFrame: 5, toFrame: 90, fontSize: 28, box: [100, 100, 400, 200]}];
  assert.equal(checkReadability(badFont, 30, 90, '16:9', {narrationMode: 'visual-only'}).passed, false);

  const schemaOut = execFileSync(process.execPath, ['scripts/a2v.mjs', 'schema', 'readability'], {encoding: 'utf8'});
  const schema = JSON.parse(schemaOut);
  assert.deepEqual(schema.allowEmptyInNarrationModes, ['visual-only']);
});

test('measureTensionDiagnostic extracts non-blocking summary telemetry from MP4', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-tension-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const mp4 = path.join(dir, 'clip.mp4');
  execFileSync('ffmpeg', [
    '-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=30:d=1.5',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', mp4,
  ]);
  const res = measureTensionDiagnostic(mp4);
  assert.equal(res.frameCount, 45);
  assert.equal(typeof res.notan.shot_dark_span_pp, 'number');
  assert.equal(typeof res.motion.median_diff_1f, 'number');
  assert.equal(res.audio, null);
});
