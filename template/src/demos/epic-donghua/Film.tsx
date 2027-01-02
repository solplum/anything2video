import React from 'react';
import {defineFilm, useFilm, type BuildManifestContext, type ScriptJson, type Timeline} from '../../core';
import {epicCuts, EpicStage, scoreEpicCuts, type EpicPhase} from '../../styles/epic-donghua';
import {Harbour, lampAt, titleBlock} from './Harbour';

type Shot = [EpicPhase, number, string, string, [number, number, string]?];
// End frames are inclusive. The voice is offscreen; the breath before the reveal has no line.
const shots: Shot[] = [
  ['witness', 112, '失航', '风雨掩住远岸，孤舟在两道浪脊间起落。', [16, 101, '那一夜，海上灭了最后一盏灯。']],
  ['witness', 195, '求救', '船上少年的眼睛里只剩下风雨。', [125, 190, '阿姐，我看不见岸了。']],
  ['veil', 240, '屏息', '灯芯将熄，视野沿上下眼睑收窄。'],
  ['reveal', 315, '回应', '风掀起守灯人的长发，绯色衣领露出金边。', [250, 286, '我爹说过，']],
  ['gaze', 390, '决意', '极近处的瞳孔收紧，灯焰倒映在虹膜上。', [317, 378, '天上要是没了星星，']],
  ['vow', 480, '举灯', '她抬起风灯，光穿过翻飞的衣带。', [400, 454, '咱们就自己点。']],
  ['answer', 570, '接力', '岸上人群次第举灯，屋檐由青变金。', [492, 549, '一家，点一盏。']],
  ['answer', 660, '归航', '沿海岸亮起的灯火在水面铺出一条航道。', [582, 654, '阿姐！我看见了！']],
  ['tableau', 780, '归家', '少女立在月前，万灯升起，衣袖掠过片名。', [678, 714, '回家吧。']],
];
const phases = shots.map(([phase]) => phase);
export const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: '风暴吞没渔火，谁来为归船指路',
  title: '引灯人',
  mood: 'epic',
  sources: [],
  beats: shots.map(([, end, intent, visual, line], i) => ({
    id: `B0${i + 1}`,
    intent,
    visual,
    sourceIds: [],
    narration: line ? [line[2]] : [],
    durationSec: (end - (shots[i - 1]?.[1] ?? 0)) / 30,
  })),
};
export const DEFAULT_TIMELINE: Timeline = {fps: 30, totalFrames: shots[shots.length - 1][1], sentences: [], beats: []};
shots.forEach(([, to, intent, , line], i) => {
  const id = DEFAULT_SCRIPT.beats[i].id;
  const sentenceStartIdx = DEFAULT_TIMELINE.sentences.length;
  DEFAULT_TIMELINE.beats.push({
    id,
    intent,
    from: (shots[i - 1]?.[1] ?? 0) + 1,
    to,
    sentenceStartIdx,
    sentenceCount: line ? 1 : 0,
  });
  if (line) {
    const [start, end, text] = line;
    const chars = Array.from(text, (_, j) => start + Math.floor(((end - start) * j) / Array.from(text).length));
    DEFAULT_TIMELINE.sentences.push({
      id: `S0${i + 1}`,
      beatId: id,
      from: start,
      to: end,
      text,
      subs: [{from: start, to: end, text, chars}],
    });
  }
});

export function buildManifest({script, timeline, manifest, width, safeBottom}: BuildManifestContext) {
  const cuts = epicCuts(timeline, phases);
  scoreEpicCuts(manifest, cuts);
  const lift = cuts[5].from;
  manifest.action({id:'lamp', from:lift+19, contact:lift+47, to:lift+72, sound:'ember_whoosh', soundOffset:-9,
    sample:f => lampAt(f,lift).pose, follow:f => lampAt(f,lift).follow});
  manifest.event({type: 'rain_ambience', frame: 1, gain: 0.21, duration: 6.8});
  manifest.event({type: 'wood_clack', frame: cuts[1].from, gain: 0.27});
  manifest.event({type: 'bell', frame: cuts[7].from, gain: 0.44});
  manifest.event({type: 'ember_whoosh', frame: cuts[5].from + 38, gain: 0.45, pan: -0.23});
  manifest.event({type: 'speed_whoosh', frame: cuts[8].from - 8, gain: 0.36});
  manifest.text(titleBlock(width, safeBottom, cuts[8], script.title));
}

export const Scene: React.FC = () => {
  const {timeline} = useFilm();
  const cuts = epicCuts(timeline, phases);
  return (
    <EpicStage cuts={cuts} highlights={['星星', '家', '岸']}>
      {(moment) => (
        <Harbour m={moment} shot={cuts.findIndex((c) => c.from === moment.from)} />
      )}
    </EpicStage>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'epic-donghua',
  slug: 'demo-epic-donghua',
  defaultAudioSrc: 'demo-audio/epic-donghua.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: Scene,
});
