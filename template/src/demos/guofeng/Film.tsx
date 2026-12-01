import React from 'react';
import {
  ManifestBuilder,
  cameraAt,
  defineFilm,
  seg,
  useFilm,
  type CameraKeyframe,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  DryBrushConnector,
  GUOFENG_COLORS,
  GuofengSubtitles,
  InkBleedRing,
  InkBrushPath,
  InkBrushText,
  InkDropTransition,
  ScrollUnroll,
  VermilionSeal,
  WuSiLanColumns,
  XuanScrollStage,
  emitBrushLineEvents,
} from '../../styles/guofeng';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: '二十四节气为什么不是按农历算的',
  title: '二十四节气为什么不是按农历算的',
  mood: 'epic',
  sources: [],
  beats: [
    {
      id: 'B01',
      intent: '抛出清明冬至总落在公历固定两天而非农历初几的疑惑',
      sourceIds: [],
      visual: '手卷舒展，乌丝栏竖排书写「清明何以认公历」',
      narration: ['为什么清明和冬至，几乎年年都在公历那两天？'],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 90,
  sentences: [
    {
      id: 'S01',
      beatId: 'B01',
      from: 10,
      to: 80,
      text: '为什么清明和冬至，几乎年年都在公历那两天？',
      subs: [{from: 10, to: 80, text: '为什么清明和冬至，几乎年年都在公历那两天？', chars: [10]}],
    },
  ],
  beats: [{id: 'B01', intent: '开场', from: 1, to: 90, sentenceStartIdx: 0, sentenceCount: 1}],
};

const WORLD_WIDTH = 5600;

const CAM_KEYS: CameraKeyframe[] = [
  {frame: 1, cx: 920, cy: 520, zoom: 0.96},
  {frame: 65, cx: 960, cy: 500, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 255, cx: 980, cy: 500, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 325, cx: 1960, cy: 500, zoom: 1.02, ease: 'inOutCubic'},
  {frame: 625, cx: 2040, cy: 500, zoom: 1.04, ease: 'inOutCubic'},
  {frame: 695, cx: 2980, cy: 500, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 845, cx: 3040, cy: 500, zoom: 1.04, ease: 'inOutCubic'},
  {frame: 915, cx: 3960, cy: 500, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 1110, cx: 4040, cy: 500, zoom: 1.06, ease: 'inOutCubic'},
  {frame: 1190, cx: 4780, cy: 500, zoom: 0.96, ease: 'inOutCubic'},
  {frame: 1428, cx: 4780, cy: 520, zoom: 0.88, ease: 'inOutCubic'},
];

const GuofengDemoScene: React.FC = () => {
  const {frame} = useFilm();
  const cam = cameraAt(frame, CAM_KEYS);
  const eclipticTicks = 24;

  return (
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <XuanScrollStage cam={cam} worldWidth={WORLD_WIDTH}>
        <ScrollUnroll worldWidth={WORLD_WIDTH} openStart={1} openEnd={42}>
          {/* B01 (x=280..1500): Unrolling vertical-rl classical inquiry in WuSiLan columns + ink-drop misconception fade */}
          <WuSiLanColumns x={680} y={135} colWidth={150} cols={4} height={680} opacity={0.42} />
          <InkBrushText
            text={'清明何以\n总在公历'}
            orientation="vertical-rl"
            x={1160}
            y={170}
            size={96}
            startFrame={26}
            endFrame={110}
            tone="dense"
          />
          <InkBrushText
            text={'阴历?'}
            x={510}
            y={380}
            size={96}
            align="center"
            startFrame={126}
            endFrame={170}
            tone="vermilion"
          />
          <InkDropTransition cx={510} cy={435} maxRadius={260} startFrame={192} endFrame={258} tone="mid" seed={201} />
          <InkBrushPath d="M 380 430 L 640 430" length={280} startFrame={204} endFrame={240} tone="dense" strokeWidth={8} />

          {/* Bridge DryBrush into B02 */}
          <DryBrushConnector d="M 1290 610 Q 1440 530 1600 570" length={360} startFrame={252} endFrame={304} tone="mid" strokeWidth={9} />

          {/* B02 (x=1520..2520): Lunar 354d ring vs Solar 365d bar = 11-day gap */}
          <InkBleedRing id="b2-lunar-ring" cx={1760} cy={380} rx={155} ry={155} startFrame={308} endFrame={356} tone="mineral" />
          {/* Crescent moon wash arc (pure geometric circle cut) */}
          {frame >= 332 ? (
            <path
              d="M 1760 270 A 110 110 0 1 1 1760 490 A 75 110 0 1 0 1760 270 Z"
              fill={GUOFENG_COLORS.mineralBlue}
              fillOpacity={0.28 * seg(frame, 332, 370)}
            />
          ) : null}
          <InkBrushText text="阴历 354 日" x={1760} y={595} size={66} align="center" startFrame={348} endFrame={412} tone="mineral" />

          <InkBrushPath d="M 1970 380 L 2380 380" length={420} startFrame={452} endFrame={502} tone="dense" strokeWidth={10} />
          <InkBrushText text="公转 365 日" x={2175} y={255} size={66} align="center" startFrame={468} endFrame={526} tone="dense" />
          <InkBrushText text="慢 11 日" x={2175} y={460} size={96} align="center" startFrame={540} endFrame={588} tone="vermilion" />

          <DryBrushConnector d="M 2410 475 Q 2560 410 2700 465" length={320} startFrame={620} endFrame={668} tone="heavy" strokeWidth={9} />

          {/* B03 (x=2560..3460): Farming must follow solar declination, not lunar drift */}
          <InkBrushText
            text={'农时唯认\n太阳冷暖'}
            orientation="vertical-rl"
            x={3190}
            y={170}
            size={98}
            startFrame={672}
            endFrame={758}
            tone="dense"
          />
          <DryBrushConnector d="M 2710 250 L 2710 730" length={490} startFrame={720} endFrame={765} tone="heavy" strokeWidth={10} />
          <InkBrushText text="不按月相" x={2860} y={670} size={66} align="center" startFrame={772} endFrame={816} tone="mid" />

          {/* Bridge ink bloom into B04 ecliptic geometry */}
          <InkDropTransition cx={3520} cy={440} maxRadius={210} startFrame={842} endFrame={895} tone="light" seed={842} />

          {/* B04 (x=3480..4460): 360° Ecliptic Ring split every 15° */}
          <InkBleedRing id="b4-ecliptic" cx={3960} cy={430} rx={210} ry={210} startFrame={896} endFrame={950} tone="dense" />
          {Array.from({length: eclipticTicks}).map((_, i) => {
            const pTick = seg(frame, 945 + i * 3, 956 + i * 3);
            if (pTick <= 0) return null;
            const a = (i / eclipticTicks) * Math.PI * 2 - Math.PI / 2;
            const isMajor = i % 6 === 0;
            const r1 = isMajor ? 168 : 184;
            const r2 = 212;
            return (
              <line
                key={i}
                x1={(3960 + Math.cos(a) * r1).toFixed(1)}
                y1={(430 + Math.sin(a) * r1).toFixed(1)}
                x2={(3960 + Math.cos(a) * r2).toFixed(1)}
                y2={(430 + Math.sin(a) * r2).toFixed(1)}
                stroke={isMajor ? GUOFENG_COLORS.vermilion : GUOFENG_COLORS.inkDense}
                strokeWidth={isMajor ? 6 : 3.5}
                opacity={pTick}
              />
            );
          })}
          <InkBrushText text="黄道 360°" x={3960} y={132} size={74} align="center" startFrame={904} endFrame={962} tone="dense" />
          <InkBrushText text="15° 一节气" x={3960} y={695} size={78} align="center" startFrame={1012} endFrame={1070} tone="vermilion" />

          <DryBrushConnector d="M 4210 430 Q 4360 390 4480 420" length={300} startFrame={1112} endFrame={1160} tone="heavy" strokeWidth={11} />

          {/* B05 (x=4420..5360): Pure Solar Calendar + Lunisolar synthesis seals */}
          <InkBrushText text="纯正太阳历" x={4830} y={185} size={86} align="center" startFrame={1164} endFrame={1228} tone="heavy" />
          <InkBrushText text="阴阳合历" x={4830} y={355} size={136} align="center" startFrame={1232} endFrame={1304} tone="dense" />
          <VermilionSeal text="阳历定气" kind="yin" x={4560} y={565} size={148} frameStamp={1312} tiltDeg={-3} />
          <VermilionSeal text="无中置闰" kind="yang" x={4940} y={565} size={148} frameStamp={1348} tiltDeg={2.2} />
        </ScrollUnroll>
      </XuanScrollStage>

      <GuofengSubtitles
        highlights={[
          {text: '太阳', role: 'A'},
          {text: '十五度', role: 'A'},
          {text: '阴阳合历', role: 'B'},
        ]}
        emphasis={['黄道', '农历', '太阳历']}
      />
    </div>
  );
};

export const {Root} = defineFilm({
  style: 'guofeng',
  slug: 'demo-guofeng',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  collectHanziChars: () => [
    ...'清明何以总在公历阴朔望日转慢农时唯认太阳冷暖不按月相黄道一节气纯正合定无中置闰',
  ],
  buildManifest: ({timeline, manifest}) => {
    const camAt = (f: number) => cameraAt(f, CAM_KEYS);

    manifest.event({frame: 1, type: 'scroll_unroll', gain: 0.72, duration: 1.25, pan: -0.15});
    emitBrushLineEvents(manifest, {
      id: 'b1-title',
      text: '清明何以\n总在公历',
      orientation: 'vertical-rl',
      x: 1160,
      y: 170,
      size: 96,
      startFrame: 26,
      endFrame: 110,
      toFrame: 265,
      pan: 0.15,
      cam: camAt(90),
    });
    emitBrushLineEvents(manifest, {
      id: 'b1-lunar-q',
      text: '阴历?',
      x: 510,
      y: 380,
      size: 96,
      startFrame: 126,
      endFrame: 170,
      toFrame: 265,
      align: 'center',
      pan: -0.3,
      cam: camAt(165),
    });
    manifest.event({frame: 192, type: 'ink_bloom', gain: 0.75, duration: 1.0, pan: -0.25});

    // B02
    emitBrushLineEvents(manifest, {
      id: 'b2-lunar',
      text: '阴历 354 日',
      x: 1760,
      y: 595,
      size: 66,
      startFrame: 348,
      endFrame: 412,
      toFrame: 635,
      align: 'center',
      pan: -0.2,
      cam: camAt(415),
    });
    emitBrushLineEvents(manifest, {
      id: 'b2-solar',
      text: '公转 365 日',
      x: 2175,
      y: 255,
      size: 66,
      startFrame: 468,
      endFrame: 526,
      toFrame: 645,
      align: 'center',
      pan: 0.2,
      cam: camAt(528),
    });
    emitBrushLineEvents(manifest, {
      id: 'b2-gap',
      text: '慢 11 日',
      x: 2175,
      y: 460,
      size: 96,
      startFrame: 540,
      endFrame: 588,
      toFrame: 660,
      align: 'center',
      pan: 0.25,
      cam: camAt(600),
    });
    manifest.event({frame: 620, type: 'brush_stroke', gain: 0.75, duration: 0.7, pan: 0.15});

    // B03
    emitBrushLineEvents(manifest, {
      id: 'b3-farm',
      text: '农时唯认\n太阳冷暖',
      orientation: 'vertical-rl',
      x: 3190,
      y: 170,
      size: 98,
      startFrame: 672,
      endFrame: 758,
      toFrame: 868,
      pan: 0.15,
      cam: camAt(760),
    });
    emitBrushLineEvents(manifest, {
      id: 'b3-no-moon',
      text: '不按月相',
      x: 2860,
      y: 670,
      size: 66,
      startFrame: 772,
      endFrame: 816,
      toFrame: 878,
      align: 'center',
      pan: -0.15,
      cam: camAt(820),
    });
    manifest.event({frame: 842, type: 'ink_bloom', gain: 0.72, duration: 0.9, pan: 0});

    // B04
    emitBrushLineEvents(manifest, {
      id: 'b4-ecliptic',
      text: '黄道 360°',
      x: 3960,
      y: 132,
      size: 74,
      startFrame: 904,
      endFrame: 962,
      toFrame: 1120,
      align: 'center',
      pan: 0,
      cam: camAt(970),
    });
    emitBrushLineEvents(manifest, {
      id: 'b4-15deg',
      text: '15° 一节气',
      x: 3960,
      y: 695,
      size: 78,
      startFrame: 1012,
      endFrame: 1070,
      toFrame: 1140,
      align: 'center',
      pan: 0.1,
      cam: camAt(1080),
    });
    manifest.event({frame: 1112, type: 'brush_stroke', gain: 0.78, duration: 0.75, pan: 0.2});

    // B05
    emitBrushLineEvents(manifest, {
      id: 'b5-solar',
      text: '纯正太阳历',
      x: 4830,
      y: 185,
      size: 86,
      startFrame: 1164,
      endFrame: 1228,
      toFrame: timeline.totalFrames,
      align: 'center',
      pan: 0,
      cam: camAt(1235),
    });
    emitBrushLineEvents(manifest, {
      id: 'b5-lunisolar',
      text: '阴阳合历',
      x: 4830,
      y: 355,
      size: 136,
      startFrame: 1232,
      endFrame: 1304,
      toFrame: timeline.totalFrames,
      align: 'center',
      pan: 0,
      cam: camAt(1310),
    });
    manifest.event({frame: 1312, type: 'stamp', gain: 0.9, duration: 0.18, pan: -0.2});
    manifest.event({frame: 1348, type: 'stamp', gain: 0.92, duration: 0.18, pan: 0.2});
  },
  Component: GuofengDemoScene,
});
