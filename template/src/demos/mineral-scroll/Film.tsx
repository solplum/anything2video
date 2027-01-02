import React from 'react';
import {defineFilm, getLayoutSpec, type BuildManifestContext, type ScriptJson, type Timeline} from '../../core';
import {registerMineralMark, scoreMineralCuts} from '../../styles/mineral-scroll';
import {MINERAL_DEMO_SHOTS, MINERAL_DEMO_TITLE_WINDOW, MINERAL_ERA_MARKS, MineralDemoScenes, stoneDrop} from './Scenes';

interface BeatBlueprint {
  readonly id: string;
  readonly from: number;
  readonly to: number;
  readonly intent: string;
  readonly visual: string;
  readonly subStart: number;
  readonly subEnd: number;
  readonly narration: string;
}

// 960 frames = 32.0s @ 30fps; 5 narrative beats enclosing 11 rapid sub-shots.
const BEAT_BLUEPRINTS: readonly BeatBlueprint[] = [
  {
    id: 'B01',
    from: 1,
    to: 180,
    intent: '风暴启幕',
    visual: '石青风暴云海翻涌，朱砂神石破浪坠海，青鸾疾掠礁石掠海飞行。',
    subStart: 18,
    subEnd: 170,
    narration: '狂风卷起万顷青涛，孤鸟衔起朱砂石穿过惊涛。',
  },
  {
    id: 'B02',
    from: 181,
    to: 420,
    intent: '踏浪对峙',
    visual: '石青巨龙破浪咆哮，神鸟折翼急坠俯冲撞海，闪切后浪墙擦除切换时代。',
    subStart: 192,
    subEnd: 332,
    narration: '巨浪翻天迎面扑来，她折翼直坠化作一道赤焰。',
  },
  {
    id: 'B03',
    from: 421,
    to: 675,
    intent: '千年架桥',
    visual: '隋代石拱桥合龙闪光，明代赤金铁链双锤锻打，近代红色龙门吊钢梁落位。',
    subStart: 432,
    subEnd: 662,
    narration: '岸上的人接过石子，从石拱铁索一直修到钢桁长桥。',
  },
  {
    id: 'B04',
    from: 676,
    to: 840,
    intent: '极速纵深',
    visual: '现代跨海大桥路面极速透视穿行，拉索塔柱迎面掠过配边缘速度模糊。',
    subStart: 688,
    subEnd: 822,
    narration: '风从斜拉索间呼啸掠过，海上铺出一条飞驰的通途。',
  },
  {
    id: 'B05',
    from: 841,
    to: 960,
    intent: '灯海归航',
    visual: '暮色灯海大桥与水面倒影摇曳，神鸟空喙轻滑归航，题字沧海飞渡定格。',
    subStart: 850,
    subEnd: 942,
    narration: '这一回海仍在，长桥已成，她空喙飞过沧海。',
  },
];

export const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: '青绿重彩绘卷：飞鸟衔石、千年造桥与跨海飞渡',
  title: '沧海飞渡',
  mood: 'epic',
  sources: [],
  beats: BEAT_BLUEPRINTS.map((b) => ({
    id: b.id,
    intent: b.intent,
    visual: b.visual,
    sourceIds: [],
    narration: [b.narration],
    durationSec: (b.to - b.from + 1) / 30,
  })),
};

export const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 960,
  beats: BEAT_BLUEPRINTS.map((b, idx) => ({
    id: b.id,
    intent: b.intent,
    from: b.from,
    to: b.to,
    sentenceStartIdx: idx,
    sentenceCount: 1,
  })),
  sentences: BEAT_BLUEPRINTS.map((b, idx) => {
    const codePoints = Array.from(b.narration);
    const chars = codePoints.map(
      (_, cIdx) => b.subStart + Math.floor(((b.subEnd - b.subStart) * cIdx) / codePoints.length)
    );
    return {
      id: `S0${idx + 1}`,
      beatId: b.id,
      from: b.subStart,
      to: b.subEnd,
      text: b.narration,
      subs: [{from: b.subStart, to: b.subEnd, text: b.narration, chars}],
    };
  }),
};

export function buildManifest({script, manifest, width, height, subtitleMode, safeBottom}: BuildManifestContext) {
  scoreMineralCuts(manifest, MINERAL_DEMO_SHOTS);
  manifest.action({id:'stone', from:327, contact:342, to:342, sound:'impact',
    sample:f => stoneDrop(f).distance});
  manifest.event({type: 'rain_ambience', frame: 1, gain: 0.24, duration: 11.2});
  manifest.event({type: 'wood_clack', frame: 108, gain: 0.32});
  manifest.event({type: 'metal_click', frame: 538, gain: 0.56});
  manifest.event({type: 'metal_click', frame: 560, gain: 0.56});
  manifest.event({type: 'ember_whoosh', frame: 740, gain: 0.44});

  const spec = getLayoutSpec('16:9', subtitleMode ?? 'band');

  for (const m of MINERAL_ERA_MARKS) {
    registerMineralMark(manifest, {
      id: m.id,
      era: m.era,
      title: m.title,
      fromFrame: m.fromFrame,
      toFrame: m.toFrame,
      width: spec.width,
      safeBottom,
      side: m.side,
    });
  }

  manifest.text({
    id: 'title-mineral-scroll',
    text: script.title,
    fontSize: 144,
    box: [
      Math.round(spec.width * 0.14),
      Math.round(spec.safeBottom * 0.15),
      Math.round(spec.width * 0.86),
      Math.round(spec.safeBottom * 0.42),
    ],
    fromFrame: MINERAL_DEMO_TITLE_WINDOW.fromFrame,
    writeEndFrame: MINERAL_DEMO_TITLE_WINDOW.fromFrame,
    toFrame: MINERAL_DEMO_TITLE_WINDOW.toFrame,
  });
}

export const Scene: React.FC = () => <MineralDemoScenes />;

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'mineral-scroll',
  slug: 'demo-mineral-scroll',
  defaultAudioSrc: 'demo-audio/mineral-scroll.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: Scene,
});
