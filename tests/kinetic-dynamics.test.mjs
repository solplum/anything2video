import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {lintFilm} from '../scripts/lib/lint.mjs';
import {loadTemplate} from './fixtures/load-template.mjs';

const {
  powerIn,
  powerOut,
  rushCurve,
  snapOutCurve,
  impactKick,
  energyPulse,
  evalImpactImpulse,
  composeImpact,
  evalActionShot,
  evalFlyby,
  evalSweepWipe,
  projectDepth,
  clipSegmentToDepth,
  evalDepthTrack,
  visibleDepthRange,
} = loadTemplate('core/index.ts');

test('asymmetric power curves, impactKick, and energyPulse deliver concentrated acceleration and rapid decay', () => {
  const pin = powerIn(3);
  const pout = powerOut(3);
  assert.equal(pin(0), 0);
  assert.equal(pin(1), 1);
  assert.ok(pin(0.5) < 0.2, 'powerIn concentrates displacement near arrival');
  assert.ok(pout(0.5) > 0.8, 'powerOut arrives fast and settles cleanly');

  assert.ok(rushCurve(20, 10, 40, 3) < 0.15);
  assert.ok(snapOutCurve(20, 10, 40, 3) > 0.7);
  assert.ok(snapOutCurve(25, 10, 40, 3) > 0.85);

  assert.equal(impactKick(50, 50), 0);
  assert.ok(Math.abs(impactKick(52, 50)) > Math.abs(impactKick(70, 50)) * 4);
  assert.equal(impactKick(120, 50), 0);

  assert.equal(energyPulse(50, 50, 4), 1);
  assert.ok(energyPulse(60, 50, 4) < 0.01);
});

test('evalImpactImpulse peaks at frame 0, decays below 10% within 12 frames, and scales safely to 9:16', () => {
  const hit16 = evalImpactImpulse(100, {impactFrame: 100, viewportWidth: 1920, viewportHeight: 1080});
  assert.equal(hit16.active, true);
  assert.ok(hit16.zoomFactor > 1.045);
  assert.equal(hit16.intensity, 1);

  const tail = evalImpactImpulse(112, {impactFrame: 100, viewportWidth: 1920, viewportHeight: 1080});
  assert.ok(tail.intensity < 0.08, `expected fast decay <= 0.08 at +12f, got ${tail.intensity}`);

  const hit9 = evalImpactImpulse(100, {impactFrame: 100, viewportWidth: 1080, viewportHeight: 1920});
  assert.ok(Math.abs(hit9.dy) <= Math.abs(hit16.dy) * 1.15);

  const composed = composeImpact({cx: 960, cy: 540, zoom: 1.2, rot: 2}, hit16);
  assert.ok(composed.zoom > 1.24);
  assert.notEqual(composed.cy, 540);
  assert.notEqual(composed.rot, 2);
});

test('evalActionShot validates contiguous 1-based Beat -> Shot -> Action windows', () => {
  const shots = [
    {id: 'S1', phase: 'skim', fromFrame: 1, toFrame: 30},
    {id: 'S2', phase: 'plunge', fromFrame: 31, toFrame: 75},
  ];
  assert.equal(evalActionShot(1, shots).shot.id, 'S1');
  assert.equal(evalActionShot(30, shots).progress, 1);
  assert.equal(evalActionShot(31, shots).localFrame, 0);
  assert.throws(() => evalActionShot(1, [{id: 'S1', phase: 'a', fromFrame: 2, toFrame: 10}]), /start at frame 1/);
  assert.throws(
    () =>
      evalActionShot(1, [
        {id: 'S1', phase: 'a', fromFrame: 1, toFrame: 10},
        {id: 'S2', phase: 'b', fromFrame: 12, toFrame: 20},
      ]),
    /start at frame 11/
  );
});

test('evalFlyby and evalSweepWipe expose peak occlusion cut windows and directionality', () => {
  const mid = evalFlyby(57, {fromFrame: 50, toFrame: 64, width: 1920, height: 1080, direction: 'right-to-left'});
  assert.equal(mid.active, true);
  assert.equal(mid.cutSafe, true);
  assert.ok(mid.coverage > 0.9);
  assert.ok(mid.velocityPxPerFrame > 100);

  const edge = evalFlyby(50, {fromFrame: 50, toFrame: 64});
  assert.equal(edge.cutSafe, false);

  const wipe = evalSweepWipe(100, {cutFrame: 100, leadFrames: 24, trailFrames: 8, direction: 'left-to-right'});
  assert.equal(wipe.active, true);
  assert.equal(wipe.cutActive, true);
  assert.equal(wipe.progress, 0.5);
  assert.ok(wipe.coverFrom <= 0 && wipe.coverTo >= 1920, 'cutFrame must guarantee 100% viewport coverage');
  assert.ok(wipe.coverage >= 0.99);
  assert.ok(wipe.flashIntensity > 0.95);
  const afterCut = evalSweepWipe(101, {cutFrame: 100, leadFrames: 24, trailFrames: 8, direction: 'left-to-right'});
  assert.ok(afterCut.progress > wipe.progress, 'asymmetric wipe must advance monotonically across cutFrame');
  assert.ok(afterCut.coverFrom > wipe.coverFrom && afterCut.coverTo === wipe.coverTo, 'trailing reveal must advance smoothly');
  const endWipe = evalSweepWipe(108, {cutFrame: 100, leadFrames: 24, trailFrames: 8, direction: 'left-to-right'});
  assert.equal(endWipe.coverTo - endWipe.coverFrom, 0, 'curtain area must taper to zero at exact end frame');
});

test('2.5D perspective projection scales screen coordinates sensibly and clips behind-camera segments', () => {
  const track = evalDepthTrack(755, {fromFrame: 676, toFrame: 840, width: 1920, height: 1080});
  const far = projectDepth({x: 1080, y: 0, z: track.camera.zCam + 60}, track.camera);
  const mid = projectDepth({x: 1080, y: 0, z: track.camera.zCam + 10}, track.camera);
  const midLeft = projectDepth({x: -1080, y: 0, z: track.camera.zCam + 10}, track.camera);
  const near = projectDepth({x: 1080, y: 0, z: track.camera.zCam + 0.01}, track.camera);
  const behind = projectDepth({x: 1080, y: 0, z: track.camera.zCam - 2}, track.camera);

  assert.equal(far.visible, true);
  assert.ok(mid.scale > 0.05 && mid.scale < 0.35, `expected realistic mid scale, got ${mid.scale}`);
  assert.ok(mid.scale > far.scale, 'closer depth must project larger scale than far horizon');
  assert.ok(mid.sx > track.camera.cx && mid.sx < 1920, `expected deck edge right of camera cx, got ${mid.sx} vs ${track.camera.cx}`);
  assert.ok(mid.sx - midLeft.sx > 200, 'deck corridor should span visibly across viewport');
  const belowNear = projectDepth({x: 1080, y: 0, z: track.camera.zCam + 0.1}, track.camera);
  assert.equal(belowNear.visible, false, 'depth below configured zNear=0.22 must report visible=false');
  assert.equal(near.visible, false);
  assert.ok(near.scale <= track.camera.maxScale);
  const maxClamped = projectDepth({x: 1080, y: 0, z: track.camera.zCam + 0.05}, {...track.camera, maxScale: 4});
  assert.equal(maxClamped.scale, 4);
  assert.equal(behind.visible, false);

  const minZ = track.camera.zCam + track.camera.zNear;
  const clipped = clipSegmentToDepth({x: 680, y: -1600, z: minZ + 3}, {x: 1080, y: -32, z: minZ - 4}, minZ);
  assert.ok(clipped !== null);
  assert.ok(Math.abs(clipped[1].z - minZ) < 1e-6);

  const range = visibleDepthRange(track.camera, 60, 0);
  assert.ok(range.zMax - range.zMin >= 60);
});

test('lintFilm --motion forwards contract subtitleMode so visual-only bottom-band motion is measured', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-lint-submode-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));

  const slug = 'bottom-motion-check';
  const mp4 = path.join(tmp, `${slug}-epoch-gallery.mp4`);
  // Alternating bottom-band motion with 20-frame cycle (never aliases against measureMotion's 15-frame lag)
  execFileSync('ffmpeg', [
    '-v', 'error', '-y',
    '-f', 'lavfi',
    '-i', "color=c=#102030:s=480x270:r=30:d=32,drawbox=c=#3B6E7D:x=40:y=40:w=400:h=60:t=fill,drawbox=c=#F0D090:x=0:y=235:w=480:h=35:t=fill:enable='lt(mod(n\\,20)\\,10)'",
    '-c:v', 'libx264', '-preset', 'ultrafast', mp4,
  ]);

  const beats = [
    {id: 'B01', intent: 'One', visual: 'First pulse', sourceIds: [], narration: [], durationSec: 6},
    {id: 'B02', intent: 'Two', visual: 'Second pulse', sourceIds: [], narration: [], durationSec: 8},
    {id: 'B03', intent: 'Three', visual: 'Third pulse', sourceIds: [], narration: [], durationSec: 8},
    {id: 'B04', intent: 'Four', visual: 'Fourth pulse', sourceIds: [], narration: [], durationSec: 6},
    {id: 'B05', intent: 'Five', visual: 'Fifth pulse', sourceIds: [], narration: [], durationSec: 4},
  ];
  fs.writeFileSync(path.join(tmp, 'script.json'), JSON.stringify({
    version: 3,
    topic: 'Bottom-band kinetic check',
    title: 'BottomBand',
    mood: 'epic',
    sources: [],
    beats,
  }));
  const beatFrames = [
    {id: 'B01', intent: 'One', from: 1, to: 180},
    {id: 'B02', intent: 'Two', from: 181, to: 420},
    {id: 'B03', intent: 'Three', from: 421, to: 675},
    {id: 'B04', intent: 'Four', from: 676, to: 840},
    {id: 'B05', intent: 'Five', from: 841, to: 960},
  ];
  fs.writeFileSync(path.join(tmp, 'timeline.json'), JSON.stringify({
    fps: 30,
    totalFrames: 960,
    beats: beatFrames.map((b) => ({...b, sentenceStartIdx: 0, sentenceCount: 0})),
    sentences: [],
  }));

  fs.writeFileSync(path.join(tmp, 'film.json'), JSON.stringify({
    slug,
    style: 'epoch-gallery',
    aspect: '16:9',
    filmDir: 'template/src/demos/epoch-gallery',
    filmFile: 'template/src/demos/epoch-gallery/Film.tsx',
    contract: {narrationMode: 'visual-only', subtitleMode: 'none', scoreMode: 'none'},
  }));
  const noneRes = await lintFilm(tmp, {typecheck: false, motion: true, strict: true});
  assert.deepEqual(
    noneRes.violations.filter((v) => v.startsWith('motion:')),
    [],
    `Expected valid lint pass in subtitleMode=none, got ${noneRes.violations.join('; ')}`
  );

  // Negative control: same video in 'band' mode masks off the bottom strip and rejects zero active motion
  fs.writeFileSync(path.join(tmp, 'film.json'), JSON.stringify({
    slug,
    style: 'epoch-gallery',
    aspect: '16:9',
    filmDir: 'template/src/demos/epoch-gallery',
    filmFile: 'template/src/demos/epoch-gallery/Film.tsx',
    contract: {narrationMode: 'visual-only', subtitleMode: 'band', scoreMode: 'none'},
  }));
  const bandRes = await lintFilm(tmp, {typecheck: false, motion: true, strict: true});
  assert.ok(
    bandRes.violations.some((v) => v.startsWith('motion:')),
    `Expected subtitleMode=band to reject bottom-only motion, got ${bandRes.violations.join('; ')}`
  );
});
