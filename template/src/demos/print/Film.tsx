import React from 'react';
import {
  FONT_SERIF,
  ManifestBuilder,
  cameraAt,
  defineFilm,
  useFilm,
  type CameraKeyframe,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  BroadsheetStage,
  ClippingCutout,
  EditorialStamp,
  HalftoneGrow,
  PRINT_COLORS,
  PressHeadline,
  PressRollerPrint,
  PrintSubtitles,
  PullQuoteBox,
  RegistrationSnap,
  emitPrintTextEvents,
} from '../../styles/print';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: '为什么报纸照片放大后全是一颗颗小圆点',
  title: '为什么报纸照片放大后全是一颗颗小圆点',
  mood: 'knowledge',
  sources: [],
  beats: [
    {
      id: 'B01',
      intent: '点破油墨只能印纯黑与纸白、没有半透明灰度',
      sourceIds: [],
      visual: '头版滚筒印出主标题，红黑套印归零「非黑即白」',
      narration: ['拿放大镜凑近报纸照片，人像全散成了黑圆点。'],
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
      text: '拿放大镜凑近报纸照片，人像全散成了黑圆点。',
      subs: [{from: 10, to: 80, text: '拿放大镜凑近报纸照片，人像全散成了黑圆点。', chars: [10]}],
    },
  ],
  beats: [{id: 'B01', intent: '开场', from: 1, to: 90, sentenceStartIdx: 0, sentenceCount: 1}],
};

const WORLD_WIDTH = 3400;
const WORLD_HEIGHT = 2100;

const CAM_KEYS: CameraKeyframe[] = [
  {frame: 1, cx: 1120, cy: 460, zoom: 0.78},
  {frame: 95, cx: 680, cy: 480, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 385, cx: 680, cy: 520, zoom: 1.04, ease: 'inOutCubic'},
  // Dive down Column 1
  {frame: 445, cx: 640, cy: 1160, zoom: 1.06, ease: 'inOutCubic'},
  {frame: 630, cx: 640, cy: 1220, zoom: 1.08, ease: 'inOutCubic'},
  // Jump across column divider into Column 2
  {frame: 690, cx: 1705, cy: 840, zoom: 1.02, ease: 'inOutCubic'},
  {frame: 940, cx: 1705, cy: 860, zoom: 1.05, ease: 'inOutCubic'},
  // Jump into Column 3 clipping
  {frame: 1000, cx: 2830, cy: 760, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 1165, cx: 2830, cy: 780, zoom: 1.02, ease: 'inOutCubic'},
  // Pull back across full multi-column broadsheet + bottom banner
  {frame: 1255, cx: 1700, cy: 960, zoom: 0.56, ease: 'inOutCubic'},
  {frame: 1436, cx: 1700, cy: 980, zoom: 0.54, ease: 'linear'},
];

const PrintDemoScene: React.FC = () => {
  const cam = cameraAt(useFilm().frame, CAM_KEYS);

  return (
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <BroadsheetStage
        cam={cam}
        worldWidth={WORLD_WIDTH}
        worldHeight={WORLD_HEIGHT}
        masthead="印 刷 特 刊"
        issueLabel="第 108 期 · 半色调专版 · 铅字版"
      >
        {/* Top Masthead Banner inside Column 1 so B01 zoom stays unclipped */}
        <PressRollerPrint x={95} y={145} width={1035} height={155} startFrame={6} endFrame={46} direction="down">
          <PressHeadline
            text="照片放大为何全是小圆点"
            x={615}
            y={175}
            size={88}
            align="center"
            startFrame={6}
            endFrame={44}
            ruleBottom
            width={1010}
          />
        </PressRollerPrint>

        {/* Column 1 Upper (B01): Binary ink limitation */}
        <PressHeadline text="油墨只有" x={130} y={385} size={68} startFrame={120} endFrame={160} />
        <RegistrationSnap
          dx={16}
          dy={-10}
          startFrame={220}
          snapStart={282}
          snapEnd={304}
          renderPlate={(tone) => (
            <PressHeadline text="非黑即白" x={130} y={480} size={114} startFrame={220} endFrame={258} tone={tone} />
          )}
        />
        <EditorialStamp text="无灰度" x={735} y={465} width={255} height={102} frameStamp={320} tiltDeg={-5} />

        {/* Column 1 Lower (B02): Column dive onto halftone dot matrix */}
        <HalftoneGrow
          x={135}
          y={685}
          width={920}
          height={340}
          cols={18}
          rows={7}
          mode="gradient-lr"
          startFrame={425}
          endFrame={555}
          tone="ink"
        />
        <PullQuoteBox
          lines={['以点径大小', '模拟连续灰阶']}
          x={135}
          y={1075}
          width={920}
          size={58}
          startFrame={455}
          endFrame={505}
          tone="crimson"
        />

        {/* Column 2 (B03): Halftone sphere + four-plate registration */}
        <HalftoneGrow
          x={1240}
          y={405}
          width={930}
          height={440}
          cols={20}
          rows={10}
          mode="sphere"
          startFrame={660}
          endFrame={770}
          tone="ink"
        />
        <PressHeadline
          text="远看自动混色融灰"
          x={1705}
          y={885}
          size={68}
          align="center"
          startFrame={710}
          endFrame={760}
          tone="ink"
          ruleTop
          width={900}
        />
        <RegistrationSnap
          dx={-18}
          dy={12}
          startFrame={805}
          snapStart={852}
          snapEnd={872}
          renderPlate={(tone) => (
            <PressHeadline
              text="四色错角套印"
              x={1705}
              y={995}
              size={84}
              align="center"
              startFrame={805}
              endFrame={845}
              tone={tone}
            />
          )}
        />

        {/* Column 3 (B04): Newspaper coarse fiber clipping */}
        <ClippingCutout x={2335} y={370} width={960} height={630} tiltDeg={-1.1} startFrame={965} endFrame={1010}>
          <foreignObject x={40} y={24} width={880} height={82} style={{overflow: 'visible'}}>
            <div
              style={{
                fontFamily: FONT_SERIF,
                fontWeight: 700,
                fontSize: 62,
                lineHeight: 1.2,
                color: PRINT_COLORS.ink,
                textAlign: 'center',
                whiteSpace: 'nowrap',
              }}
            >
              新闻纸粗糙网距
            </div>
          </foreignObject>
          <HalftoneGrow
            x={75}
            y={120}
            width={810}
            height={265}
            cols={10}
            rows={4}
            mode="gradient-lr"
            startFrame={1000}
            endFrame={1085}
            tone="ink"
          />
          <foreignObject x={40} y={418} width={880} height={88} style={{overflow: 'visible'}}>
            <div
              style={{
                fontFamily: FONT_SERIF,
                fontWeight: 700,
                fontSize: 68,
                lineHeight: 1.2,
                color: PRINT_COLORS.crimson,
                textAlign: 'center',
                whiteSpace: 'nowrap',
              }}
            >
              网点不宜太密
            </div>
          </foreignObject>
          <line x1={80} y1={528} x2={880} y2={528} stroke={PRINT_COLORS.ink} strokeWidth={3} />
        </ClippingCutout>

        {/* Bottom Cross-Column Banner (B05 wide broadsheet reveal, safely above y=910 subtitle band) */}
        <PressRollerPrint x={120} y={1345} width={3160} height={260} startFrame={1190} endFrame={1260} direction="right">
          <PressHeadline
            text="半色调以点拟灰"
            x={1420}
            y={1375}
            size={144}
            align="center"
            startFrame={1195}
            endFrame={1255}
            tone="ink"
            ruleTop
            ruleBottom
            width={2200}
          />
        </PressRollerPrint>
        <EditorialStamp text="印证成立" x={2680} y={1365} width={460} height={175} frameStamp={1305} tiltDeg={-4} />
      </BroadsheetStage>

      <PrintSubtitles
        highlights={[
          {text: '半色调', role: 'A'},
          {text: '非黑即白', role: 'A'},
          {text: '网点', role: 'B'},
        ]}
        emphasis={['圆点', '分辨率', '套印']}
      />
    </div>
  );
};

function useFilmFrameHelper() {
  return 1;
}

// Keep TypeScript happy by referencing useFilm inside a thin wrapper
const PrintDemoWrapper: React.FC = () => {
  void useFilmFrameHelper;
  return <PrintDemoScene />;
};

export const {Root} = defineFilm({
  style: 'print',
  slug: 'demo-print',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  collectHanziChars: () => ['无', '灰', '度', '印', '证', '成', '立'],
  buildManifest: ({timeline, manifest}) => {
    const camAt = (f: number) => cameraAt(f, CAM_KEYS);

    // B01
    emitPrintTextEvents(manifest, {
      id: 'b1-banner',
      text: '照片放大为何全是小圆点',
      x: 615,
      y: 175,
      size: 88,
      startFrame: 6,
      endFrame: 46,
      toFrame: 410,
      align: 'center',
      sound: 'roll',
      cam: camAt(95),
    });
    emitPrintTextEvents(manifest, {
      id: 'b1-ink',
      text: '油墨只有',
      x: 130,
      y: 385,
      size: 68,
      startFrame: 120,
      endFrame: 160,
      toFrame: 410,
      pan: -0.3,
      cam: camAt(160),
    });
    manifest.event({frame: 282, type: 'click', gain: 0.85, pan: -0.25});
    emitPrintTextEvents(manifest, {
      id: 'b1-bw',
      text: '非黑即白',
      x: 130,
      y: 480,
      size: 114,
      startFrame: 258,
      endFrame: 304,
      toFrame: 410,
      pan: -0.25,
      sound: 'none',
      cam: camAt(305),
    });
    manifest.event({frame: 320, type: 'stamp', gain: 0.88, duration: 0.16, pan: 0.25});

    // B02
    emitPrintTextEvents(manifest, {
      id: 'b2-quote',
      text: '以点径大小 模拟连续灰阶',
      x: 595,
      y: 1100,
      size: 58,
      startFrame: 455,
      endFrame: 505,
      toFrame: 650,
      align: 'center',
      pan: -0.2,
      cam: camAt(520),
    });

    // B03
    emitPrintTextEvents(manifest, {
      id: 'b3-merge',
      text: '远看自动混色融灰',
      x: 1705,
      y: 885,
      size: 68,
      startFrame: 710,
      endFrame: 760,
      toFrame: 960,
      align: 'center',
      cam: camAt(760),
    });
    manifest.event({frame: 852, type: 'click', gain: 0.88, pan: 0});
    emitPrintTextEvents(manifest, {
      id: 'b3-cmyk',
      text: '四色错角套印',
      x: 1705,
      y: 995,
      size: 84,
      startFrame: 805,
      endFrame: 872,
      toFrame: 970,
      align: 'center',
      sound: 'none',
      cam: camAt(875),
    });

    // B04
    manifest.event({frame: 965, type: 'paper_tear', gain: 0.82, duration: 0.55, pan: 0.3});
    emitPrintTextEvents(manifest, {
      id: 'b4-coarse',
      text: '新闻纸粗糙网距',
      x: 2815,
      y: 390,
      size: 62,
      startFrame: 975,
      endFrame: 1015,
      toFrame: 1185,
      align: 'center',
      pan: 0.25,
      sound: 'none',
      cam: camAt(1015),
    });
    emitPrintTextEvents(manifest, {
      id: 'b4-dense',
      text: '网点不宜太密',
      x: 2815,
      y: 805,
      size: 68,
      startFrame: 1055,
      endFrame: 1095,
      toFrame: 1190,
      align: 'center',
      pan: 0.25,
      cam: camAt(1095),
    });

    // B05 wide banner
    emitPrintTextEvents(manifest, {
      id: 'b5-finale',
      text: '半色调以点拟灰',
      x: 1420,
      y: 1375,
      size: 144,
      startFrame: 1190,
      endFrame: 1260,
      toFrame: timeline.totalFrames,
      align: 'center',
      sound: 'roll',
      cam: camAt(1260),
    });
    manifest.event({frame: 1305, type: 'stamp', gain: 0.92, duration: 0.18, pan: 0.35});
  },
  Component: PrintDemoWrapper,
});
