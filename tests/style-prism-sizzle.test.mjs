import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkReadability, validateEvents} from '../scripts/lib/check.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';

const React = templateRequire('react');
const {renderToStaticMarkup} = templateRequire('react-dom/server');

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
