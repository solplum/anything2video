import React, {useLayoutEffect, useRef} from '../../template/node_modules/react';
import {registerRoot} from '../../template/node_modules/remotion/dist/esm/index.mjs';
import {
  defineFilm,
  layoutStrokeLine,
  Subtitles,
  useFilm,
  type ScriptJson,
  type Timeline,
} from '../../template/src/core';

const repeated = '甲'.repeat(28);
const alternating = '甲乙'.repeat(14);
const longToken = '丙'.repeat(28);
const cases = [
  [1, 1, '首'],
  [27, 98, '第二句'],
  [100, 100, repeated],
  [101, 101, alternating],
  [102, 102, longToken],
  [103, 103, '短句'],
  [104, 104, '末'],
] as const;
const script: ScriptJson = {version: 3, topic: 'clock', title: 'clock', mood: 'calm', sources: [], beats: []};
const timeline: Timeline = {
  fps: 30,
  totalFrames: 104,
  beats: [{id: 'B', from: 1, to: 104, intent: '', sentenceStartIdx: 0, sentenceCount: 1}],
  sentences: [
    {
      id: 'S',
      beatId: 'B',
      from: 1,
      to: 104,
      text: cases.map((c) => c[2]).join(''),
      subs: cases.map(([from, to, text]) => ({from, to, text, chars: Array.from(text, () => from)})),
    },
  ],
};

function Scene() {
  const {frame, t, fps, time, noSubtitles, hanziData} = useFilm();
  const ref = useRef<HTMLDivElement>(null);
  const cue = time.cueAt(frame);
  const long = cue?.text === longToken;
  const ink = layoutStrokeLine('天', {x: 0, y: 0, size: 200, hanziData});
  useLayoutEffect(() => {
    if (t !== (frame - 1) / fps || (frame === 104 && time.beat('B').progress(frame) !== 1)) throw Error('Frame clock');
    const band = ref.current!.firstElementChild;
    if (noSubtitles) {
      if (band) throw Error('Subtitle band should be absent');
      return;
    }
    if (!band || band.textContent !== (cue?.text ?? '')) throw Error('Incorrect caption or gap');
    if (!cue) return;
    const rows = Array.from(band.firstElementChild!.children);
    if (rows.length !== (cue.text.length === 28 ? 2 : 1)) throw Error('Unexpected row count: ' + rows.length);
    const rect = band.getBoundingClientRect();
    const scale = rect.width / 1920;
    const check = (r: DOMRect) => {
      if (
        r.left < rect.left + 84 * scale - 1 ||
        r.right > rect.right - 84 * scale + 1 ||
        r.top < rect.top - 1 ||
        r.bottom > rect.bottom + 1
      )
        throw Error('Clipped glyph/pill at frame ' + frame);
    };
    for (const row of rows) {
      for (const span of Array.from(row.children)) {
        check(span.getBoundingClientRect());
        const css = getComputedStyle(span);
        if (parseFloat(css.fontSize) < 56) throw Error('Subtitle too small');
        if ((long || span.textContent === '甲') && css.backgroundColor !== 'rgb(0, 224, 0)')
          throw Error('Lost highlight');
        const node = span.firstChild!;
        for (const {index, segment} of new Intl.Segmenter().segment(node.textContent!)) {
          const range = document.createRange();
          range.setStart(node, index);
          range.setEnd(node, index + segment.length);
          check(range.getBoundingClientRect());
        }
      }
    }
  }, [frame, t, fps, time, cue, noSubtitles, long]);
  return (
    <>
      <svg width={200} height={200}>
        <g transform="scale(0.1953125,-0.1953125) translate(0,-900)">
          {ink.items[0].hanzi!.strokes.map((s, i) => (
            <path key={i} d={s.outlinePath} fill="white" />
          ))}
        </g>
      </svg>
      <div ref={ref}>
        <Subtitles
          theme={{
            bandBg: 'black',
            textColor: 'white',
            accentColor: '#00e000',
            fontSize: long ? 62 : 58,
            highlights: [{text: long ? longToken : '甲', role: 'A'}],
          }}
        />
      </div>
    </>
  );
}
const {Root} = defineFilm({
  style: 'test',
  slug: 'clock',
  defaultScript: script,
  defaultTimeline: timeline,
  collectHanziChars: () => ['天'],
  buildManifest() {},
  Component: Scene,
});
registerRoot(Root);
