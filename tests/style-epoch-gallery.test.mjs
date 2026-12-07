import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkReadability, validateEvents} from '../scripts/lib/check.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const React = templateRequire('react');
const {renderToStaticMarkup} = templateRequire('react-dom/server');

test('epoch-gallery renders prologue, seam portal crossing, overview wall, and finale twist deterministically', async () => {
  const {DEFAULT_SCRIPT, DEFAULT_TIMELINE, resolveProps, Scene} = loadTemplate('demos/epoch-gallery/Film.tsx');
  const resolved = await resolveProps();
  assert.equal(resolved.subtitleMode, 'none');
  assert.equal(resolved.manifest.texts.length, 3);
  assert.equal(resolved.manifest.events.length, 12);
  validateEvents(resolved.manifest.events, resolved.manifest.durationInFrames);
  const read = checkReadability(resolved.manifest.texts, 30, resolved.manifest.durationInFrames, '16:9', {
    subtitleMode: resolved.subtitleMode,
  });
  assert.deepEqual(read.violations, []);

  // Verify SSR rendering across key exhibition phases (prologue, seam crossing, Song bridge, pixel jump, overview, press podium)
  for (const frame of [30, 211, 510, 1260, 1590, 1800]) {
    let physical = frame - 1;
    const {FilmView} = loadTemplate('demos/epoch-gallery/Film.tsx', {
      react: {...React, useMemo: (fn) => fn()},
      remotion: {
        ...templateRequire('remotion'),
        useCurrentFrame: () => physical,
        useVideoConfig: () => ({fps: 30, width: 1920, height: 1080}),
      },
    });
    const provider = FilmView(resolved);
    const sceneEl = provider.props.children[1].props.children;
    const html = renderToStaticMarkup(React.cloneElement(provider, {}, sceneEl));
    assert.ok(html.includes('<svg'), `expected SVG stage at frame ${frame}`);
    if (frame === 211) {
      assert.ok(html.includes('<clipPath'), 'expected PortalWindow clipPath at seam crossing');
    }
    if (frame === 1590) {
      assert.ok(html.includes('截至目前，人类共提交了 7 份答卷'), 'expected overview wall caption');
    }
    if (frame === 1800) {
      assert.ok(html.includes('鹈鹕本人对此尚未发表评论'), 'expected finale twist caption');
    }
  }
  assert.equal(DEFAULT_SCRIPT.beats.length, 9);
  assert.equal(DEFAULT_TIMELINE.totalFrames, 1860);
  assert.equal(typeof Scene, 'function');
});
