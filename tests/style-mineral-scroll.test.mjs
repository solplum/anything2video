import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkReadability, validateEvents} from '../scripts/lib/check.mjs';
import {parseInitArgs} from '../scripts/lib/init.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const {
  mineralCuts,
  mineralMoment,
  resolveAperture,
  getMythicBirdSockets,
  MINERAL_TOKENS,
  MINERAL_THEMES,
} = loadTemplate('styles/mineral-scroll/index.ts');
const React = templateRequire('react');
const {renderToStaticMarkup} = templateRequire('react-dom/server');

test('mineral-scroll direction validates contiguous shots, impact peaks, and widescreen/portrait apertures', () => {
  const shots = mineralCuts(
    [
      {id: 'A1', phase: 'tempest', theme: 'storm', fromFrame: 1, toFrame: 45, impactFrames: [24], sound: 'war_drum'},
      {id: 'A2', phase: 'plunge', theme: 'storm', fromFrame: 46, toFrame: 90, zoomBurstFrames: [80], sound: 'speed_whoosh'},
    ],
    90
  );
  const atHit = mineralMoment(24, shots);
  assert.equal(atHit.shot.id, 'A1');
  assert.equal(atHit.impact.active, true);
  assert.ok(atHit.impact.zoomFactor > 1.04);
  assert.ok(atHit.flashIntensity > 0.95);

  const atTail = mineralMoment(80, shots);
  assert.ok(atTail.radialBlur > 0.8);

  const landBand = resolveAperture('16:9', 'band', 'wide-205');
  assert.equal(landBand.isPortrait, false);
  assert.equal(landBand.topBarPx, 72);
  assert.ok(landBand.visibleBottom <= landBand.safeBottom + 170);

  const port = resolveAperture('9:16', 'band', 'scope-239');
  assert.equal(port.isPortrait, true);
  assert.equal(port.topBarPx, 0);
  assert.equal(port.bottomBarPx, 0);
  assert.equal(port.safeBottom, 1600);

  assert.ok(MINERAL_THEMES.storm && MINERAL_THEMES.jade && MINERAL_THEMES.forge && MINERAL_THEMES.dusk);
  assert.equal(MINERAL_TOKENS.cinnabar, '#F2401D');
});

test('mineral-scroll supports Chinese entry aliases, dual aspect readability, impact frames, and deterministic SSR', async () => {
  for (const aspect of ['16:9', '9:16']) {
    const args = parseInitArgs(['--topic', '青绿重彩绘卷：飞越沧海', '--style', '青绿重彩', '--aspect', aspect]);
    assert.equal(args.style, 'mineral-scroll');

    const {resolveProps} = loadTemplate('demos/mineral-scroll/Film.tsx');
    const props = await resolveProps({aspect});
    const {manifest, timeline} = props;
    validateEvents(manifest.events, timeline.totalFrames);
    assert.deepEqual(checkReadability(manifest.texts, 30, timeline.totalFrames, aspect).violations, []);

    const sceneAt = (frame, override = {}) => {
      const {FilmView} = loadTemplate('demos/mineral-scroll/Film.tsx', {
        react: {...React, useMemo: (fn) => fn()},
        remotion: {
          ...templateRequire('remotion'),
          useCurrentFrame: () => frame - 1,
          useVideoConfig: () => ({fps: 30, width: manifest.width, height: manifest.height}),
        },
      });
      const provider = FilmView({...props, ...override});
      return renderToStaticMarkup(React.cloneElement(provider, {}, provider.props.children[1].props.children));
    };

    const storm = sceneAt(42);
    assert.match(storm, /data-mineral-phase="tempest"/);
    assert.match(storm, /<canvas/);

    const flash1 = sceneAt(342);
    const flash2 = sceneAt(343);
    assert.match(flash1, /data-impact-polarity="white"/);
    assert.match(flash2, /data-impact-polarity="black"/);

    const mark = sceneAt(450);
    assert.match(mark, /赵州石桥/);

    const finale = sceneAt(900);
    assert.match(finale, /data-mineral-phase="harbor"/);
    assert.match(finale, /沧海飞渡/);
    assert.doesNotMatch(finale, /NaN|Infinity/);
    assert.equal(finale, sceneAt(900));
  }
});

test('mineral-scroll visual-only contract works on non-ocean engineering/silk-road topics', async () => {
  const args = parseInitArgs([
    '--topic',
    '敦煌飞天穿越河西走廊的青绿重彩绘卷',
    '--style',
    'mineral-scroll',
    '--tts',
    'none',
    '--narration-mode',
    'visual-only',
    '--subtitle-mode',
    'none',
  ]);
  assert.equal(args.style, 'mineral-scroll');
  assert.equal(args.contract.narrationMode, 'visual-only');
  assert.equal(args.contract.subtitleMode, 'none');
});

test('mineral-scroll sockets and rear-facing yaw transition smoothly without abrupt horizontal flips', () => {
  const poseBefore = {x: 960, y: 480, scale: 0.72, pitchDeg: -8, yawDeg: -89, bankDeg: 18, grip: 1, glide: 0.25};
  const poseAfter = {...poseBefore, yawDeg: -91};
  const sA = getMythicBirdSockets(710, poseBefore);
  const sB = getMythicBirdSockets(711, poseAfter);
  assert.ok(Math.hypot(sA.stoneCenter[0] - sB.stoneCenter[0], sA.stoneCenter[1] - sB.stoneCenter[1]) < 8, 'stoneCenter must track smoothly across cos(yaw)=0');
  assert.ok(Math.hypot(sA.beakTip[0] - sB.beakTip[0], sA.beakTip[1] - sB.beakTip[1]) < 8, 'beakTip must track smoothly across cos(yaw)=0');
  assert.ok(sA.stoneRadius > 15 && sA.stoneRadius < 22);
});

test('mineral-scroll forge strikes contact weld at both hit frames', () => {
  const {drawIronChainForge} = loadTemplate('demos/mineral-scroll/Structures.tsx');
  const translates = [];
  const fakeGrad = {addColorStop: () => {}};
  const mockCtx = {
    save: () => {},
    restore: () => {},
    translate: (tx, ty) => translates.push([tx, ty]),
    scale: () => {},
    rotate: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    bezierCurveTo: () => {},
    quadraticCurveTo: () => {},
    arc: () => {},
    ellipse: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    createLinearGradient: () => fakeGrad,
    createRadialGradient: () => fakeGrad,
    set fillStyle(_) {},
    set strokeStyle(_) {},
    set lineWidth(_) {},
    set lineCap(_) {},
    set globalAlpha(_) {},
  };
  for (const hitFrame of [538, 560]) {
    translates.length = 0;
    drawIronChainForge(mockCtx, 0, 0, 1, hitFrame - 505, [538, 560], hitFrame);
    assert.ok(
      translates.some(([, ty]) => Math.abs(ty - -45) < 1e-6),
      `expected hammer contact translate ty=-45 at hit frame ${hitFrame}, got ${JSON.stringify(translates)}`
    );
  }
});
