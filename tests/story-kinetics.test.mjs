import {test} from 'node:test';
import assert from 'node:assert/strict';

import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const staging = loadTemplate('core/narrative/staging.ts');
const kinetics = loadTemplate('core/narrative/kinetics.ts');
const combat = loadTemplate('core/narrative/combat.ts');

test('staging: evaluateShotTrack handles cuts, ease transitions, push/pull/track, and damped camera shakes', () => {
  assert.throws(() => staging.evaluateShotTrack(1, []), /at least one/);
  assert.throws(
    () =>
      staging.evaluateShotTrack(1, [
        {id: 'a', fromFrame: 1, toFrame: 30, scale: 'wide', cx: 960, cy: 540, zoom: 1},
        {id: 'b', fromFrame: 30, toFrame: 60, scale: 'medium', cx: 960, cy: 540, zoom: 1.2},
      ]),
    /overlaps/
  );
  assert.throws(
    () =>
      staging.evaluateShotTrack(1, [
        {id: 'a', fromFrame: 1, toFrame: 30, scale: 'wide', cx: 960, cy: 540, zoom: 0},
      ]),
    /must be > 0/
  );

  const shots = [
    {
      id: 's1',
      fromFrame: 1,
      toFrame: 60,
      scale: 'wide',
      cx: 900,
      cy: 540,
      zoom: 1.0,
      motion: {kind: 'push', toZoom: 1.25, toCx: 960},
    },
    {
      id: 's2',
      fromFrame: 61,
      toFrame: 120,
      scale: 'close-up',
      cx: 1200,
      cy: 480,
      zoom: 1.6,
      cutMode: 'cut',
      motion: {kind: 'track', toCx: 1320},
    },
    {
      id: 's3',
      fromFrame: 121,
      toFrame: 180,
      scale: 'wide',
      cx: 960,
      cy: 540,
      zoom: 1.0,
      cutMode: 'ease',
      transitionFrames: 15,
    },
  ];
  const shakes = [{impactFrame: 80, durationFrames: 12, ampX: 20, ampY: 14, rotDeg: 1.2, seed: 'hit'}];

  const s1Start = staging.evaluateShotTrack(1, shots, shakes);
  const s1Mid = staging.evaluateShotTrack(30, shots, shakes);
  const s1End = staging.evaluateShotTrack(60, shots, shakes);
  assert.equal(s1Start.shotId, 's1');
  assert.ok(s1Start.camera.zoom < s1Mid.camera.zoom && s1Mid.camera.zoom < s1End.camera.zoom);
  assert.ok(s1Start.camera.cx < s1Mid.camera.cx && s1Mid.camera.cx < s1End.camera.cx);

  // Cut transition jumps immediately to s2 framing
  const s2Start = staging.evaluateShotTrack(61, shots, shakes);
  assert.equal(s2Start.shotId, 's2');
  assert.equal(s2Start.camera.zoom, 1.6);
  assert.equal(s2Start.camera.cx, 1200);

  // Impact shake displaces camera on impactFrame and decays to 0 after durationFrames
  const atImpact = staging.evaluateShotTrack(80, shots, shakes);
  const noShake = staging.evaluateShotTrack(80, shots, []);
  assert.ok(Math.hypot(atImpact.camera.cx - noShake.camera.cx, atImpact.camera.cy - noShake.camera.cy) > 5);
  const afterShake = staging.evaluateShotTrack(95, shots, shakes);
  const afterNoShake = staging.evaluateShotTrack(95, shots, []);
  assert.deepEqual(afterShake.camera, afterNoShake.camera);

  // Ease transition blends smoothly from s2 end pose to s3
  const s3Blend = staging.evaluateShotTrack(126, shots, shakes);
  assert.ok(s3Blend.camera.zoom > 1.0 && s3Blend.camera.zoom < 1.6);

  const tf = staging.svgCameraTransform({cx: 960, cy: 540, zoom: 1.5, rot: 0});
  assert.match(tf, /scale\(1\.5000\)/);
  assert.equal(staging.parallaxOffset({cx: 1060, cy: 540, zoom: 1}, 0.25), 75);
});

test('kinetics: evalWalkCycle couples displacement, hip bob, alternating limbs, and footstep contacts', () => {
  assert.throws(
    () => kinetics.evalWalkCycle(10, {fromFrame: 20, toFrame: 10, fromX: 0, toX: 100}),
    /fromFrame < toFrame/
  );
  const spec = {fromFrame: 30, toFrame: 90, fromX: 400, toX: 760, stepFrames: 15, bounceAmp: 10};
  const steps = kinetics.collectFootstepFrames(spec);
  assert.equal(steps.length, 4);
  assert.deepEqual(
    steps.map((s) => s.foot),
    ['left', 'right', 'left', 'right']
  );

  let prevX = -Infinity;
  let minHipBob = 0;
  for (let f = 30; f <= 90; f++) {
    const pose = kinetics.evalWalkCycle(f, spec);
    assert.ok(pose.worldX >= prevX - 1e-6, `worldX must progress monotonically at frame ${f}`);
    prevX = pose.worldX;
    minHipBob = Math.min(minHipBob, pose.hipBobY);
    if (f > 36 && f < 84) {
      assert.equal(Math.sign(pose.frontThighDeg), -Math.sign(pose.backThighDeg) || 0);
    }
  }
  assert.ok(minHipBob < -4, 'walk cycle must show vertical hip bounce');
  assert.equal(kinetics.evalWalkCycle(25, spec).active, false);
  assert.equal(kinetics.evalWalkCycle(95, spec).worldX, 760);

  const onStep = kinetics.evalWalkCycle(steps[1].frame + 2, spec);
  assert.ok(onStep.footContacts.some((c) => c.stepIndex === 1 && c.ageFrames === 2));
});

test('kinetics: evalDramaPose produces organic blinks, head pitch shifts, and expression changes', () => {
  assert.throws(() => kinetics.evalDramaPose(1, []), /at least one/);
  assert.throws(() => kinetics.evalDramaPose(1, [{frame: 1, expression: 'unknown'}]), /Unknown ExpressionId/);

  const keys = [
    {frame: 1, expression: 'troubled', headPitchDeg: 14},
    {frame: 180, expression: 'resolved', headPitchDeg: -4, transitionFrames: 20},
    {frame: 300, expression: 'warm', headPitchDeg: -2, transitionFrames: 15},
  ];
  let blinkFrames = 0;
  let openFrames = 0;
  for (let f = 1; f <= 340; f++) {
    const p = kinetics.evalDramaPose(f, keys, {seed: 'sb-hero'});
    if (p.blinking) blinkFrames++;
    if (p.eyeOpen > 0.7) openFrames++;
  }
  assert.ok(blinkFrames >= 4, 'must blink deterministically across 340 frames');
  assert.ok(openFrames > 280, 'eyes must remain open outside brief blinks');

  const early = kinetics.evalDramaPose(60, keys, {seed: 'sb-hero'});
  const mid = kinetics.evalDramaPose(183, keys, {seed: 'sb-hero'});
  const resolved = kinetics.evalDramaPose(210, keys, {seed: 'sb-hero'});
  const late = kinetics.evalDramaPose(325, keys, {seed: 'sb-hero'});
  assert.ok(early.headPitchDeg > 10 && resolved.headPitchDeg < -2 && late.headPitchDeg < 0);
  assert.ok(mid.headPitchDeg < early.headPitchDeg && mid.headPitchDeg > resolved.headPitchDeg);
  assert.ok(late.mouthCurve > early.mouthCurve);
});

test('kinetics: evalWritingMotion and evalPageFlip progress across lines and curl pages smoothly', () => {
  const wSpec = {fromFrame: 10, toFrame: 90, lines: 3, lineWidth: 90, lineHeight: 20, pauseFrames: 4};
  const midLine1 = kinetics.evalWritingMotion(20, wSpec);
  const midLine2 = kinetics.evalWritingMotion(48, wSpec);
  assert.equal(midLine1.active, true);
  assert.equal(midLine1.lineIndex, 0);
  assert.equal(midLine2.lineIndex, 1);
  assert.ok(midLine2.penY > midLine1.penY);

  const pSpec = {startFrame: 100, durationFrames: 20, pageWidth: 140, pageHeight: 150};
  assert.equal(kinetics.evalPageFlip(99, pSpec).phase, 'before');
  const turning = kinetics.evalPageFlip(110, pSpec);
  assert.equal(turning.phase, 'turning');
  assert.ok(turning.liftY > 20);
  assert.ok(turning.handReach > 0.8);
  assert.ok(turning.leafPath.includes('Q'));
  const after = kinetics.evalPageFlip(120, pSpec);
  assert.equal(after.phase, 'after');
  assert.equal(after.curlX, -140);
});

test('combat: evalStrikeAction freezes during hit-stop, emits slash trail & sparks, and evalSeverableChain drops severed links', () => {
  assert.throws(
    () =>
      combat.evalStrikeAction(1, {
        approachFromFrame: 10,
        windupFrame: 30,
        slashFrame: 25,
        impactFrame: 40,
        recoverEndFrame: 60,
        startX: 100,
        strikeX: 300,
      }),
    /Invalid StrikeSpec phase order/
  );

  const spec = {
    approachFromFrame: 10,
    windupFrame: 24,
    slashFrame: 36,
    impactFrame: 44,
    recoverEndFrame: 72,
    hitStopFrames: 3,
    startX: 100,
    strikeX: 320,
    seed: 'chain-cut',
  };
  assert.equal(combat.evalStrikeAction(5, spec).phase, 'idle');
  assert.equal(combat.evalStrikeAction(15, spec).phase, 'approach');
  assert.equal(combat.evalStrikeAction(30, spec).phase, 'windup');
  const slash = combat.evalStrikeAction(40, spec);
  assert.equal(slash.phase, 'slash');
  assert.equal(slash.slashTrail.visible, true);

  const hit0 = combat.evalStrikeAction(44, spec);
  const hit2 = combat.evalStrikeAction(46, spec);
  assert.equal(hit0.phase, 'impact');
  assert.equal(hit0.hitStopped, true);
  assert.equal(hit2.hitStopped, true);
  assert.equal(hit0.weaponAngleDeg, hit2.weaponAngleDeg, 'weapon must freeze during hit-stop');
  assert.ok(hit0.sparks.length >= 10);
  assert.ok(hit2.shockwaveRadius > hit0.shockwaveRadius);
  assert.equal(combat.evalStrikeAction(48, spec).phase, 'followThrough');

  const react = combat.evalClashReaction(56, {impactFrame: 44, durationFrames: 30, knockbackPx: 140, pushDir: -1});
  assert.equal(react.active, true);
  assert.ok(react.offsetX < -40);
  assert.ok(react.heelDust.length > 0);

  const chainSpec = {ax: 100, ay: 300, bx: 500, by: 300, links: 12, sag: 30, cutIndex: 6, cutFrame: 44};
  const intact = combat.evalSeverableChain(43, chainSpec);
  const severed = combat.evalSeverableChain(62, chainSpec);
  assert.equal(intact.severed, false);
  assert.equal(severed.severed, true);
  assert.ok(severed.links.some((l) => l.side === 'shard'));
  const intactMidY = intact.links[5].y;
  const severedMidY = severed.links[5].y;
  assert.ok(severedMidY > intactMidY + 80, `expected severed chain link to plummet (${severedMidY} vs ${intactMidY})`);
});

test('R6 & R9: footReachPx places footsteps at planted foot and windup weaponAngleDeg transitions continuously', () => {
  const stepSpec = {
    fromFrame: 10,
    toFrame: 46,
    fromX: 500,
    toX: 800,
    stepFrames: 18,
    facing: 1,
    footReachPx: 72,
    strideSurge: 0.25,
  };
  const steps = kinetics.collectFootstepFrames(stepSpec);
  assert.ok(steps.length >= 2);
  for (const s of steps) {
    const pose = kinetics.evalWalkCycle(s.frame, stepSpec);
    assert.ok(Math.abs(s.x - (pose.worldX + 72)) <= 1, `expected foot contact at planted foot ${pose.worldX + 72}, got ${s.x}`);
  }

  let prevX = -Infinity;
  for (let f = 10; f <= 46; f++) {
    const p = kinetics.evalWalkCycle(f, stepSpec);
    assert.ok(p.worldX >= prevX - 1e-6, `monotonic worldX broken at frame ${f}`);
    prevX = p.worldX;
  }

  const strikeSpec = {
    approachFromFrame: 10,
    windupFrame: 24,
    slashFrame: 36,
    impactFrame: 44,
    recoverEndFrame: 72,
    startX: 100,
    strikeX: 300,
    facing: -1,
    arcStartDeg: -145,
    arcEndDeg: -312,
  };
  const endApproach = combat.evalStrikeAction(23, strikeSpec);
  const startWindup = combat.evalStrikeAction(24, strikeSpec);
  const jumpDeg = Math.abs(startWindup.weaponAngleDeg - endApproach.weaponAngleDeg);
  assert.ok(jumpDeg < 15, `expected continuous weaponAngleDeg across windup boundary, got delta=${jumpDeg}`);
});

test('R1 & R8: silhouette weapon FK aligns with severed chain / enemy parry and compact B02 timeline renders cleanly', async () => {
  const React = templateRequire('react');
  const {renderToStaticMarkup} = templateRequire('react-dom/server');
  const stubCtx = {
    frame: 40,
    fps: 30,
    width: 1920,
    height: 1080,
    safeBottom: 910,
    time: {totalFrames: 1000, cueAt: () => null, beat: () => ({from: 1, to: 1000}), sentence: () => ({from: 1, to: 1000}), mark: () => 1},
    script: {version: 3, topic: 't', title: 't', mood: 'epic', sources: [], beats: []},
    hanziData: {},
    noSubtitles: true,
  };
  const scMoves = loadTemplate('styles/silhouette-cinema/moves.tsx', {
    react: {...React, useContext: () => stubCtx},
  });

  const chainStrike = {
    approachFromFrame: 332,
    windupFrame: 356,
    slashFrame: 374,
    impactFrame: 386,
    recoverEndFrame: 424,
    startX: 1165,
    strikeX: 1110,
    facing: -1,
    arcStartDeg: -145,
    arcEndDeg: -312,
  };
  const hitPose = combat.evalStrikeAction(386, chainStrike);
  const heroChainBlade = scMoves.evalSilhouetteWeaponWorld({
    x: hitPose.worldX,
    y: 848,
    scale: 1,
    facing: -1,
    weapon: 'halberd',
    strikePose: hitPose,
  });
  const chainCut = combat.evalSeverableChain(385, {
    ax: Math.round(heroChainBlade.bladeMidX - 230),
    ay: Math.round(heroChainBlade.bladeMidY - 34),
    bx: Math.round(heroChainBlade.bladeMidX + 230),
    by: Math.round(heroChainBlade.bladeMidY - 22),
    links: 15,
    sag: 28,
    cutIndex: 7,
    cutFrame: 386,
  });
  const cutLink = chainCut.links[7];
  const distToChain = Math.hypot(heroChainBlade.bladeMidX - cutLink.x, heroChainBlade.bladeMidY - cutLink.y);
  assert.ok(distToChain < 18, `halberd bladeMid must hit cut link within 18px, got ${distToChain}`);

  const duelStrike = {
    approachFromFrame: 454,
    windupFrame: 478,
    slashFrame: 496,
    impactFrame: 506,
    recoverEndFrame: 544,
    startX: 1465,
    strikeX: 1410,
    facing: -1,
    arcStartDeg: -142,
    arcEndDeg: -268,
  };
  const duelHit = combat.evalStrikeAction(506, duelStrike);
  const heroDuelBlade = scMoves.evalSilhouetteWeaponWorld({
    x: duelHit.worldX,
    y: 848,
    scale: 1,
    facing: -1,
    weapon: 'halberd',
    strikePose: duelHit,
  });
  const clashReact = combat.evalClashReaction(506, {impactFrame: 506, durationFrames: 36, knockbackPx: 175, pushDir: -1, guardArmDeg: 54});
  const enemyOffset = scMoves.evalSilhouetteWeaponWorld({
    x: 0,
    y: 848,
    scale: 0.96,
    facing: 1,
    pose: 'stride',
    weapon: 'blade',
    clashPose: clashReact,
  });
  const enemyX = Math.round(heroDuelBlade.bladeMidX - enemyOffset.bladeMidX);
  const enemyBlade = scMoves.evalSilhouetteWeaponWorld({
    x: enemyX,
    y: 848,
    scale: 0.96,
    facing: 1,
    pose: 'stride',
    weapon: 'blade',
    clashPose: clashReact,
  });
  const distDuel = Math.hypot(heroDuelBlade.bladeMidX - enemyBlade.bladeMidX, heroDuelBlade.bladeMidY - enemyBlade.bladeMidY);
  assert.ok(distDuel < 3, `duel blades must meet at contact sparks, got ${distDuel}`);

  // R8: shortened 177-frame B02 timeline must render FilmView without overlapping ShotSpec errors
  const remotionStub = {
    useCurrentFrame: () => 250,
    useVideoConfig: () => ({fps: 30, width: 1920, height: 1080, durationInFrames: 1000}),
    Audio: () => null,
    staticFile: (s) => s,
    Sequence: ({children}) => children ?? null,
    AbsoluteFill: ({children}) => React.createElement('div', null, children),
    interpolate: (v, i, o) => o[0],
    spring: () => 1,
    Composition: () => null,
  };
  const scFilm = loadTemplate('demos/silhouette-cinema/Film.tsx', {
    remotion: remotionStub,
    react: {...React, useState: (init) => [init === false ? true : init, () => {}]},
  });
  const baseProps = scFilm.defaultProps;
  const compactBeats = [
    {...baseProps.timeline.beats[0], from: 1, to: 221},
    {...baseProps.timeline.beats[1], from: 222, to: 398},
    {...baseProps.timeline.beats[2], from: 399, to: 650},
    {...baseProps.timeline.beats[3], from: 651, to: 860},
    {...baseProps.timeline.beats[4], from: 861, to: 1000},
  ];
  const compactSentences = baseProps.timeline.sentences.map((s) => {
    const bIdx = compactBeats.findIndex((b) => b.id === s.beatId);
    const b = compactBeats[bIdx];
    const orig = baseProps.timeline.beats[bIdx];
    const mapF = (f) =>
      Math.max(
        b.from,
        Math.min(b.to, Math.round(b.from + ((f - orig.from) / Math.max(1, orig.to - orig.from)) * (b.to - b.from)))
      );
    const from = mapF(s.from);
    const to = Math.max(from + 1, mapF(s.to));
    return {
      ...s,
      from,
      to,
      subs: (s.subs ?? []).map((sub) => {
        const sf = Math.max(from, Math.min(to, mapF(sub.from)));
        const st = Math.max(sf + 1, Math.min(to, mapF(sub.to)));
        return {...sub, from: sf, to: st, chars: (sub.chars ?? []).map((cf) => Math.max(sf, Math.min(st, mapF(cf))))};
      }),
    };
  });
  const compactTimeline = {
    ...baseProps.timeline,
    totalFrames: 1000,
    beats: compactBeats,
    sentences: compactSentences,
  };
  const resolved = await scFilm.resolveProps({...baseProps, timeline: compactTimeline});
  const html = renderToStaticMarkup(React.createElement(scFilm.FilmView, resolved));
  assert.ok(html.includes('svg'), 'short B02 timeline must render valid SVG frame');
});

test('R4, R5 & R10: storybook notebook IK/page-flip ink continuity and legacy default motion', () => {
  const React = templateRequire('react');
  const {renderToStaticMarkup} = templateRequire('react-dom/server');
  let activeFrame = 1;
  const ctxForFrame = () => ({
    frame: activeFrame,
    fps: 30,
    width: 1920,
    height: 1080,
    safeBottom: 910,
    time: {totalFrames: 120, cueAt: () => null, beat: () => ({from: 1, to: 120}), sentence: () => ({from: 1, to: 120}), mark: () => 1},
    script: {version: 3, topic: 't', title: 't', mood: 'warm', sources: [], beats: []},
    hanziData: {},
    noSubtitles: true,
  });
  const sbMoves = loadTemplate('styles/storybook-life/moves.tsx', {
    react: {...React, useContext: () => ctxForFrame()},
  });

  // R4: evalNotebookPenWorld must track exact notebook right-page ink stroke endpoint
  const wMid = kinetics.evalWritingMotion(50, {fromFrame: 10, toFrame: 90, lines: 4, lineWidth: 90, lineHeight: 24, pauseFrames: 4});
  const nib = sbMoves.evalNotebookPenWorld(460, 725, wMid, 250);
  const expectedX = 460 + 125 + 16 + (125 - 36) * wMid.lineProgress;
  assert.ok(Math.abs(nib.x - expectedX) < 1e-6);
  assert.ok(nib.y >= 725 && nib.y <= 725 + 150);

  // R5: turnedLines lands on left page post-flip while fresh right page stays blank
  const flipMid = kinetics.evalPageFlip(110, {startFrame: 100, durationFrames: 24, pageWidth: 112, pageHeight: 148});
  const flipDone = kinetics.evalPageFlip(124, {startFrame: 100, durationFrames: 24, pageWidth: 112, pageHeight: 148});
  const turningHtml = renderToStaticMarkup(
    React.createElement('svg', null, React.createElement(sbMoves.StorybookNotebookProp, {x: 460, y: 725, pageFlipState: flipMid, turnedLines: 3}))
  );
  const afterHtml = renderToStaticMarkup(
    React.createElement('svg', null, React.createElement(sbMoves.StorybookNotebookProp, {x: 460, y: 725, pageFlipState: flipDone, turnedLines: 3}))
  );
  assert.ok(turningHtml.includes('stroke="#3A4C66"'), 'turning page flap must carry written ink');
  assert.ok(afterHtml.includes('x1="22"') && afterHtml.includes('x2="111"'), 'after flip left page must show settled ink lines');

  // R10: legacy StorybookFigure callers without explicit kinetic props still animate monotonically across frames
  for (const pose of ['study', 'walk', 'resolve']) {
    activeFrame = 1;
    const f1 = renderToStaticMarkup(React.createElement('svg', null, React.createElement(sbMoves.StorybookFigure, {pose})));
    activeFrame = 18;
    const f18 = renderToStaticMarkup(React.createElement('svg', null, React.createElement(sbMoves.StorybookFigure, {pose})));
    assert.notEqual(f1, f18, `legacy StorybookFigure pose=${pose} must animate without optional kinetic props`);
  }
});
