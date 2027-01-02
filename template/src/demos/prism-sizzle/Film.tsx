import React from 'react';
import {
  cameraAt,
  clamp01,
  defineFilm,
  hitstopWarp,
  seg,
  useFilm,
  type BuildManifestContext,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  AccordionSplitStage,
  ApertureIntroOverlay,
  ArchitectureCompareSplit,
  BentoPrismGrid,
  ChromaticSlamTitle,
  MatchCutApertureBurst,
  PrismLockupCard,
  PrismStage,
  PrismSubtitles,
  getMatchCutBoundaries,
  getMatchCutPolarity,
  type PrismPolarity,
} from '../../styles/prism-sizzle';
import {actionAt} from '../../core/narrative/action';

export const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: 'AETHER ONE · 全模态光速引擎品牌发布片',
  title: 'AETHER ONE · 光速引擎发布片',
  mood: 'upbeat',
  sources: [],
  beats: [
    {
      id: 'B01',
      intent: '机械光圈启幕与棱镜色散重击破题',
      visual: '8叶金属光圈两段拧开释放钨丝蓝宝石光束，紧接快门残影与RGB色散砸入 AETHER ONE',
      sourceIds: [],
      narration: [],
      durationSec: 3.67,
      score: {track: 'bgm:upbeat', crossfadeSec: 0.4},
    },
    {
      id: 'B02',
      intent: '动态三栏手风琴分屏与实时棱镜晶核',
      visual: '酸橙10.4x滚动指标、曜石色散多边形形变晶核与粉笔白0.4ms遥测开关三栏挤压律动',
      sourceIds: [],
      narration: [],
      durationSec: 4.5,
    },
    {
      id: 'B03',
      intent: 'Bento模块化产品架构展开与顿帧冲击波',
      visual: '中景卡片丝滑重排为4格Bento矩阵，展示N1光子芯片、吞吐仪表、零抖动曲线与4项能力胶囊',
      sourceIds: [],
      narration: [],
      durationSec: 4.67,
    },
    {
      id: 'B04',
      intent: '居中准星极性快切高燃连击',
      visual: '屏幕中心圆环准星锁定，背后黑/白/酸橙/晶红四连极性快切配合速度拉伸爆发',
      sourceIds: [],
      narration: [],
      durationSec: 3.67,
    },
    {
      id: 'B05',
      intent: '新旧架构双栏对照与吞吐横条拉升',
      visual: '传统批处理1.0x对比AETHER N1实时10.4x引擎，突显确定性零抖动输出',
      sourceIds: [],
      narration: [],
      durationSec: 3.67,
    },
    {
      id: 'B06',
      intent: 'Ma极简骤停留白与宽银幕光学地平线收束',
      visual: '高燃节奏戛然而止切入纯净曜石黑舞台，棱镜金光线展开托出 AETHER ONE 终章定格',
      sourceIds: [],
      narration: [],
      durationSec: 3.82,
    },
  ],
};

export const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 720,
  sentences: [],
  beats: [
    {id: 'B01', intent: '机械光圈启幕与棱镜色散重击破题', from: 1, to: 110, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B02', intent: '动态三栏手风琴分屏与实时棱镜晶核', from: 111, to: 245, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B03', intent: 'Bento模块化产品架构展开与顿帧冲击波', from: 246, to: 385, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B04', intent: '居中准星极性快切高燃连击', from: 386, to: 495, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B05', intent: '新旧架构双栏对照与吞吐横条拉升', from: 496, to: 605, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B06', intent: 'Ma极简骤停留白与宽银幕光学地平线收束', from: 606, to: 720, sentenceStartIdx: 0, sentenceCount: 0},
  ],
};

const SLAM_START = 50;

export const buildManifest = ({manifest, time, width, safeBottom}: BuildManifestContext) => {
  manifest.shotStarts(SLAM_START);
  const burst = time.beat('B04');
  getMatchCutBoundaries(burst.from, burst.to, undefined, time.beatGrid);
  manifest.event({type: 'camera_shutter', frame: 17});
  manifest.event({type: 'speed_whoosh', frame: 34});
  manifest.event({type: 'slam', frame: 52});
  manifest.event({type: 'ui_whoosh', frame: 111});
  manifest.event({type: 'glass_tap', frame: 175});
  manifest.event({type: 'ui_whoosh', frame: 246});
  manifest.event({type: 'pulse_tone', frame: 324});
  manifest.event({type: 'shutter_snap', frame: 386});
  manifest.event({type: 'shutter_snap', frame: 413});
  manifest.event({type: 'shutter_snap', frame: 441});
  manifest.event({type: 'freeze_sting', frame: 468});
  manifest.event({type: 'ui_whoosh', frame: 496});
  manifest.event({type: 'speed_whoosh', frame: 606});

  const pad = Math.round(width * 0.08);
  const cy = Math.round(safeBottom * 0.5);

  manifest.text({
    id: 'slam-aether',
    text: 'AETHER ONE',
    fromFrame: SLAM_START,
    writeEndFrame: 58,
    toFrame: 110,
    fontSize: 96,
    box: [pad, Math.max(40, cy - 120), width - pad, Math.min(safeBottom - 40, cy + 120)],
  });
  manifest.text({
    id: 'bento-headline',
    text: '光速重构创作',
    fromFrame: 246,
    writeEndFrame: 270,
    toFrame: 385,
    fontSize: 44,
    box: [pad, Math.max(60, Math.round(safeBottom * 0.52)), width - pad, safeBottom - 40],
  });
  manifest.text({
    id: 'finale-tagline',
    text: '光速重构每一帧创作',
    fromFrame: 606,
    writeEndFrame: 626,
    toFrame: 720,
    fontSize: 40,
    box: [pad, Math.max(40, cy - 140), width - pad, Math.min(safeBottom - 40, cy + 180)],
  });
};

export const Scene: React.FC = () => {
  const {frame, width, safeBottom, subtitleMode} = useFilm();

  const slamAction = actionAt(frame, 324, 'strike', {drive: 3, prep: 8, settle: 10});
  const hit = hitstopWarp(frame, [{at: 324, holdFrames: 3}]);
  const wf = hit.warpedFrame;

  const camBase = cameraAt(wf, [
    {frame: 1, cx: width * 0.5, cy: safeBottom * 0.5, zoom: 1.04, ease: 'outCubic'},
    {frame: 50, cx: width * 0.5, cy: safeBottom * 0.5, zoom: 1.0, ease: 'inOutCubic'},
    {frame: 320, cx: width * 0.5, cy: safeBottom * 0.5, zoom: 1.0, ease: 'outCubic'},
    {frame: 326, cx: width * 0.495, cy: safeBottom * 0.495, zoom: 1.016, ease: 'outExpo'},
    {frame: 385, cx: width * 0.5, cy: safeBottom * 0.5, zoom: 1.0, ease: 'inOutCubic'},
    {frame: 606, cx: width * 0.5, cy: safeBottom * 0.5, zoom: 1.05, ease: 'outCubic'},
    {frame: 685, cx: width * 0.5, cy: safeBottom * 0.5, zoom: 1.0, ease: 'smooth'},
  ]);
  const cam = {...camBase, zoom: camBase.zoom * (1 + 0.018 * slamAction.impulse)};

  let polarity: PrismPolarity = 'obsidian';
  if (frame >= 246 && frame <= 385) polarity = 'titanium';
  else if (frame >= 386 && frame <= 495) polarity = getMatchCutPolarity(frame, 386, 495);

  const flareIntensity = clamp01(
    (frame <= 54 ? 0.52 * seg(frame, 8, 28) * (1 - 0.5 * seg(frame, 44, 54)) : 0) +
      (frame >= 468 && frame <= 495 ? 0.72 * (1 - seg(frame, 474, 495)) : 0) +
      slamAction.impulse * 0.34 +
      (frame >= 606 ? 0.46 * seg(frame, 608, 636) : 0),
  );
  const flareTint = frame >= 606 ? 'gold' : frame >= 386 && frame <= 495 ? 'prism' : 'sapphire';

  return (
    <>
      <PrismStage
        polarity={polarity}
        cam={cam}
        flareIntensity={flareIntensity}
        flareTint={flareTint}
        reelLabel="AETHER ONE // LAUNCH REEL"
      >
        <ApertureIntroOverlay startFrame={1} endFrame={54} teaserLabel="BEYOND LIGHT" />
        <ChromaticSlamTitle startFrame={SLAM_START} endFrame={110} title="AETHER ONE" subtitle="OPTICAL LAUNCH // 2026" />
        <AccordionSplitStage startFrame={111} endFrame={245} />
        <BentoPrismGrid startFrame={246} endFrame={385} />
        <MatchCutApertureBurst startFrame={386} endFrame={495} />
        <ArchitectureCompareSplit startFrame={496} endFrame={605} />
        <PrismLockupCard startFrame={606} endFrame={720} brandTitle="AETHER ONE" />
      </PrismStage>
      {subtitleMode === 'band' && <PrismSubtitles polarity={polarity} />}
    </>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'prism-sizzle',
  slug: 'demo-prism-sizzle',
  defaultAudioSrc: 'demo-audio/prism-sizzle.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: Scene,
});
