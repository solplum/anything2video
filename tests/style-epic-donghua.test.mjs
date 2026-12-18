import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkReadability, validateEvents} from '../scripts/lib/check.mjs';
import {loadTemplate, templateRequire} from './fixtures/load-template.mjs';
import {parseInitArgs} from '../scripts/lib/init.mjs';

const {epicCuts, epicMoment} = loadTemplate('styles/epic-donghua/index.ts');
const React = templateRequire('react');
const {renderToStaticMarkup} = templateRequire('react-dom/server');

test('epic direction follows actual beat timings, preserves the glint, and rejects gaps', () => {
  const timeline = {totalFrames: 180, beats: [{from: 1, to: 40}, {from: 41, to: 67}, {from: 68, to: 130}, {from: 131, to: 180}]};
  const phases = ['witness', 'veil', 'reveal', 'tableau'];
  const cuts = epicCuts(timeline, phases);
  assert.equal(epicMoment(40, cuts).phase, 'witness');
  assert.equal(epicMoment(41, cuts).phase, 'veil');
  assert.equal(epicMoment(67, cuts).aperture, epicMoment(68, cuts).aperture);
  assert.ok(epicMoment(68, cuts).aperture > 0 && epicMoment(68, cuts).aperture < 0.1);
  assert.ok(epicMoment(83, cuts).aperture > 0.97 && epicMoment(90, cuts).aperture < 0.25);
  assert.ok(epicMoment(131, cuts).flare > epicMoment(160, cuts).flare);
  assert.equal(epicMoment(180, cuts).progress, 1);
  assert.throws(() => epicMoment(181, cuts), RangeError);
  assert.throws(() => epicCuts(timeline, phases.slice(1)), /one epic phase/);
  assert.throws(() => epicCuts({...timeline, totalFrames: 181}, phases), /cover/);
  timeline.beats[1].from++;
  assert.throws(() => epicCuts(timeline, phases), /contiguous/);
});

test('epic-donghua supports the Chinese entry point, responsive title, cut sounds and visible animation', async () => {
  for (const aspect of ['16:9', '9:16']) {
    const args = parseInitArgs(['--topic', '渡口守灯人', '--style', '国漫史诗', '--aspect', aspect]);
    assert.equal(args.style, 'epic-donghua');
    const {resolveProps} = loadTemplate('demos/epic-donghua/Film.tsx');
    const props = await resolveProps({aspect});
    const {manifest, timeline} = props;
    const {width, height, events, texts} = manifest;
    validateEvents(events, timeline.totalFrames);
    assert.deepEqual(checkReadability(texts, 30, timeline.totalFrames, aspect).violations, []);
    assert.equal(events.find(e => e.type === 'war_drum').frame, timeline.beats[5].from);
    assert.equal(texts[0].text, props.script.title);
    const sceneAt = (frame, override={}) => {
      const {FilmView} = loadTemplate('demos/epic-donghua/Film.tsx', {
        react: {...React, useMemo: (fn) => fn()},
        remotion: {...templateRequire('remotion'), useCurrentFrame: () => frame-1, useVideoConfig: () => ({fps:30,width,height})},
      });
      const provider = FilmView({...props, ...override});
      return renderToStaticMarkup(React.cloneElement(provider, {}, provider.props.children[1].props.children));
    };
    const iris = sceneAt(374);
    assert.match(iris, /data-gaze="iris"/);
    assert.match(iris, /星星/);
    assert.doesNotMatch(sceneAt(374, {noSubtitles:true}), /星星/);
    assert.match(sceneAt(232), /data-epic="veil"/);
    assert.match(sceneAt(520), /data-epic="answer"/);
    const final = sceneAt(730);
    assert.match(final, /data-epic="tableau"/);
    assert.match(final, /引.*灯.*人/);
    assert.doesNotMatch(final, /NaN|Infinity/);
    assert.notEqual(final, sceneAt(733));
    assert.equal(final, sceneAt(730));
  }
});
