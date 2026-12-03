import assert from 'node:assert/strict';
import {test} from 'node:test';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';
import {React, h, parse} from './fixtures/style-render.mjs';

const {renderToStaticMarkup} = templateRequire('react-dom/server');

test('war-chronicle zooms out mid-flight between distant map points', () => {
  const {chronicleViewAt} = loadTemplate('styles/war-chronicle/geo.ts');
  const start = {cx: 300, cy: 450, viewWidth: 320};
  const end = {cx: 2800, cy: 900, viewWidth: 460};
  const keys = [{frame: 1, ...start}, {frame: 101, ...end, ease: 'linear'}];
  assert.deepEqual(chronicleViewAt(1, keys), {...start, rot: undefined});
  assert.deepEqual(chronicleViewAt(101, keys), {...end, rot: undefined});
  const mid = chronicleViewAt(51, keys);
  assert.ok(mid.cx > start.cx && mid.cx < end.cx);
  assert.ok(mid.viewWidth > Math.max(start.viewWidth, end.viewWidth), `Mid-flight width: ${mid.viewWidth}`);
});

test('war-chronicle builds clipped atlas paths offline and projects finite coordinates', (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () => { throw new Error('Atlas must work offline'); });
  const {createChronicleProjection} = loadTemplate('styles/war-chronicle/geo.ts');
  const {geoPath} = templateRequire('d3-geo');
  const map = createChronicleProjection({
    projection: 'mercator', center: [25, 55], scale: 3200, worldWidth: 1200, worldHeight: 800,
  });
  const [[left, top], [right, bottom]] = map.projection.clipExtent();
  assert.ok([left, top, right, bottom].every(Number.isFinite));
  assert.ok(left <= 0 && top <= 0 && right >= map.worldWidth && bottom >= map.worldHeight);
  for (const path of [map.paths.landPath, map.paths.borderPath, map.paths.graticulePath]) {
    assert.match(path, /^M/);
    assert.doesNotMatch(path, /NaN|Infinity/);
  }
  const path = geoPath(map.projection);
  assert.match(path({type: 'Point', coordinates: [25, 55]}), /^M/);
  assert.equal(path({type: 'Point', coordinates: [110, 5]}), null);
  const west = map.geoToMap([25.28, 54.69]);
  const east = map.geoToMap([37.62, 55.75]);
  assert.ok([west.x, west.y, east.x, east.y].every(Number.isFinite));
  assert.ok(west.x < east.x);
  assert.equal(fetch.mock.callCount(), 0);
});

test('archival-parallax camera gives nearer planes strictly more scale and parallax', () => {
  const {multiplaneCameraAt, planeTransform} = loadTemplate('styles/archival-parallax/camera.ts');
  const midX = 960;
  const midY = 540;
  const keys = [
    {frame: 1, cx: midX, cy: midY, zoom: 1},
    {frame: 101, cx: midX + 160, cy: midY + 80, zoom: 4, dollyZ: 0.2, ease: 'linear'},
  ];
  const cam = multiplaneCameraAt(51, keys);
  assert.deepEqual(cam, {cx: midX + 80, cy: midY + 40, zoom: 2, dollyZ: 0.1, tilt: 0});
  const [far, mid, fore] = [0.25, 0.75, 1.35].map((depth) => planeTransform(cam, depth, midX * 2, midY * 2));
  assert.ok(far.scale < mid.scale && mid.scale < fore.scale);
  const shift = ({translateX, translateY, scale}) =>
    Math.hypot(translateX + midX * scale - midX, translateY + midY * scale - midY);
  assert.ok(shift(far) < shift(mid) && shift(mid) < shift(fore));
});

test('archival-parallax projects outward-rounded plane bounds in 16:9 and 9:16', () => {
  const {projectPlaneBox} = loadTemplate('styles/archival-parallax/camera.ts');
  for (const [width, height] of [[1920, 1080], [1080, 1920]]) {
    const midX = width / 2;
    const midY = height / 2;
    const cam = {cx: midX + 10.25, cy: midY - 5.25, zoom: 2};
    const box = [midX - 90, midY - 60, midX + 90, midY + 60];
    assert.deepEqual(projectPlaneBox(box, cam, 1, width, height),
      [midX - 201, midY - 110, midX + 160, midY + 131], `${width}×${height}`);
  }
});

const archivalBounds = {x: 0, y: 0, width: 320, height: 220, startFrame: 1, endFrame: 90};
for (const [style, name, props, lockedError] of [
  ['war-chronicle', 'ChronicleInsetCard', {}, /requires asset "plate".*under real-assets, ai-images, or hybrid policy/],
  ['archival-parallax', 'ArchivalKenBurns', {...archivalBounds, startScale: 1, endScale: 1.2}, /ArchivalKenBurns: image "plate" is locked/],
  ['archival-parallax', 'ParallaxCutout', archivalBounds, /ParallaxCutout: image "plate" is locked/],
]) {
  test(`${name} uses staged images under unlocked policies and rejects them under procedural`, () => {
    const film = {frame: 50, width: 1920, safeBottom: 910};
    const components = loadTemplate(`styles/${style}/index.ts`, {
      react: {...React, useContext: () => film},
      // Remotion's Img needs a running composition to load an image.
      remotion: {...templateRequire('remotion'), Img: (props) => h('img', props)},
    });
    const render = () => renderToStaticMarkup(h(components[name], {...props, assetId: 'plate'}));
    const publicPath = 'fixture/plate.png';
    for (const [policy, kind] of [['real-assets', 'image'], ['ai-images', 'ai-image'], ['hybrid', 'image'], ['hybrid', 'ai-image']]) {
      film.assetsManifest = {policy, assets: [{id: 'plate', kind, publicPath}]};
      assert.equal(parse(render())('img').attr('src'), `/${publicPath}`, `${policy}/${kind}`);
    }
    film.assetsManifest = {policy: 'procedural', assets: [{id: 'plate', kind: 'image', publicPath}]};
    assert.throws(render, lockedError);
  });
}
