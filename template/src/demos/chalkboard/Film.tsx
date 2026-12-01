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
  CHALK_COLORS,
  ChalkPath,
  ChalkRuler,
  ChalkSubtitles,
  ChalkText,
  ChalkboardStage,
  SeamLine,
  SlidingPanel,
  TianziGrid,
  TrackedAccentBox,
  WetStreak,
  WriteWipeRewrite,
  emitChalkLineEvents,
} from '../../styles/chalkboard';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: '为什么 0 不能做除数',
  title: '为什么 0 不能做除数',
  mood: 'knowledge',
  sources: [],
  beats: [
    {
      id: 'B01',
      intent: '湿痕干透露出 6÷0=∞? 猜想',
      sourceIds: [],
      visual: '黑板左上角写 6÷0=∞?',
      narration: ['6 除以 0 到底等于几？'],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 90,
  sentences: [{id: 'S01', beatId: 'B01', from: 10, to: 80, text: '6 除以 0 到底等于几？', subs: [{from: 10, to: 80, text: '6 除以 0 到底等于几？', chars: [10]}]}],
  beats: [{id: 'B01', intent: '开场', from: 1, to: 90, sentenceStartIdx: 0, sentenceCount: 1}],
};

const CAM_KEYS: CameraKeyframe[] = [
  {frame: 1, cx: 700, cy: 480, zoom: 1.15},
  {frame: 115, cx: 760, cy: 500, zoom: 1.04, ease: 'inOutCubic'},
  {frame: 215, cx: 760, cy: 500, zoom: 1.04, ease: 'inOutCubic'},
  {frame: 245, cx: 1680, cy: 560, zoom: 1.15, ease: 'inOutCubic'},
  {frame: 440, cx: 1700, cy: 590, zoom: 1.16, ease: 'inOutCubic'},
  {frame: 505, cx: 1400, cy: 1110, zoom: 1.04, ease: 'inOutCubic'},
  {frame: 740, cx: 1440, cy: 1130, zoom: 1.1, ease: 'inOutCubic'},
  {frame: 794, cx: 1180, cy: 540, zoom: 0.94, ease: 'inOutCubic'},
  {frame: 875, cx: 920, cy: 420, zoom: 1.24, ease: 'inOutCubic'},
  {frame: 1030, cx: 960, cy: 510, zoom: 1.04, ease: 'inOutCubic'},
  {frame: 1155, cx: 3420, cy: 620, zoom: 1.02, ease: 'inOutCubic'},
  {frame: 1320, cx: 3460, cy: 630, zoom: 1.06, ease: 'inOutCubic'},
  {frame: 1370, cx: 740, cy: 490, zoom: 1.12, ease: 'inOutCubic'},
  {frame: 1495, cx: 740, cy: 490, zoom: 1.12, ease: 'inOutCubic'},
  {frame: 1555, cx: 2400, cy: 690, zoom: 0.3, ease: 'inOutCubic'},
  {frame: 1629, cx: 2400, cy: 690, zoom: 0.3, ease: 'linear'},
];

const ChalkDemoScene: React.FC = () => {
  const {frame} = useFilm();
  const cam = cameraAt(frame, CAM_KEYS);

  const frontLeftPanel = (
    <g>
      <TianziGrid x={220} y={240} size={220} cols={3} rows={1} opacity={0.13} />
      <WetStreak x={160} y={170} width={960} height={380} dryStart={6} dryEnd={60} />

      {/* B01 & B06: Opening misconception erased & rewritten in place */}
      <WriteWipeRewrite
        id="open-rewrite"
        x={230}
        y={270}
        width={760}
        height={170}
        wrongText="6÷0 = ∞?"
        rightText="6÷0 无意义 ✓"
        size={114}
        wrongStart={24}
        wrongEnd={94}
        wipeStart={1382}
        wipeEnd={1412}
        rewriteStart={1418}
        rewriteEnd={1478}
        wrongColor="second"
        rightColor="white"
      />
      <TrackedAccentBox kind="underline" x={230} y={290} w={680} h={134} startFrame={1478} endFrame={1500} />

      <ChalkText
        text="倒推看看"
        x={240}
        y={495}
        size={86}
        startFrame={148}
        endFrame={198}
        color="white"
      />

      {/* B02: Repeated subtraction on left panel */}
      <ChalkText text="6 ÷ 3 = 2" x={1180} y={300} size={118} startFrame={245} endFrame={295} color="white" />
      <ChalkText text="6 - 3 - 3 = 0" x={1180} y={470} size={88} startFrame={330} endFrame={390} color="white" />
      <TrackedAccentBox kind="circle" x={1825} y={455} w={118} h={118} startFrame={392} endFrame={416} seed={19} />
      <ChalkText text="每次减 0" x={1180} y={625} size={86} startFrame={430} endFrame={478} color="accent" />

      {/* B03: Chalk as measuring ruler */}
      <ChalkText text="拿 0 去量 6" x={960} y={850} size={92} startFrame={495} endFrame={555} color="white" />
      <ChalkRuler x={960} y={1060} unitWidth={128} units={6} startFrame={588} endFrame={690} color="accent" />
      <ChalkText text="步长=0" x={960} y={1145} size={78} startFrame={628} endFrame={675} color="accent" />
      <ChalkText text="无商!" x={1440} y={1140} size={88} startFrame={705} endFrame={750} color="white" />
    </g>
  );

  const backBoard = (
    <g>
      <TianziGrid x={520} y={290} size={230} cols={4} rows={1} opacity={0.14} />
      <ChalkText text="乘法逆运算" x={540} y={145} size={82} startFrame={852} endFrame={902} color="white" />
      <ChalkPath d="M 530 250 L 1460 250" length={940} startFrame={888} endFrame={915} color="white" strokeWidth={5} />
      <ChalkText text="a × 0 = 6" x={540} y={310} size={160} startFrame={910} endFrame={970} color="white" />
      <TrackedAccentBox kind="circle" x={975} y={295} w={146} h={182} startFrame={975} endFrame={1000} seed={42} />
      <ChalkText text="无解!" x={640} y={555} size={130} startFrame={1010} endFrame={1055} color="accent" />
    </g>
  );

  const slideDistance =
    frame < 1338 ? -2390 : (1 - seg(frame, 1338, 1368)) * -2390;

  return (
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <ChalkboardStage cam={cam} clockHour={9} clockMinute={42}>
        {/* Left half: back board + sliding front panel */}
        <SlidingPanel
          panelX={0}
          panelWidth={2390}
          slideStart={798}
          slideEnd={842}
          slideDistance={slideDistance}
          backContent={backBoard}
          frontContent={frontLeftPanel}
        />

        {/* Right panel (x: 2410..4800) */}
        <g>
          <ChalkText text="任意数 × 0 = 0" x={2740} y={245} size={92} startFrame={1092} endFrame={1152} color="white" />
          <ChalkText text="0 ÷ 0 = ?" x={2820} y={435} size={146} startFrame={1175} endFrame={1225} color="accent" />
          <ChalkText text="无穷多解!" x={2820} y={665} size={108} startFrame={1245} endFrame={1298} color="white" />
          <ChalkPath
            d="M 2780 815 L 3680 815"
            length={920}
            startFrame={1298}
            endFrame={1322}
            color="accent"
            strokeWidth={6}
          />
        </g>

        {/* Native move 4: Continuous seam line drawn from back board across x=2400 seam to right panel */}
        <SeamLine
          x1={1480}
          y1={420}
          cx={2240}
          cy={300}
          x2={2780}
          y2={490}
          startFrame={1085}
          endFrame={1152}
          color="accent"
        />
      </ChalkboardStage>

      <ChalkSubtitles highlights={[{text: '0', role: 'A'}]} emphasis={['除法', '乘法的逆运算', '无解', '无穷多']} />
    </div>
  );
};

// SlidingPanel handles open and close deterministically via slideDistance.

export const {Root} = defineFilm({
  style: 'chalkboard',
  slug: 'demo-chalkboard',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  collectHanziChars: () => [
    ...'倒推看看每次减拿量步长无商乘法逆运算解任意数穷多意义',
    ...'除以零到底等于几',
  ],
  buildManifest: ({timeline, manifest}) => {
    const camAt = (f: number) => cameraAt(f, CAM_KEYS);
    manifest.event({frame: 12, type: 'bell', gain: 0.35, duration: 0.9});

    emitChalkLineEvents(manifest, {
      id: 'wrong-claim',
      text: '6÷0 = ∞?',
      x: 230,
      y: 270,
      size: 114,
      startFrame: 24,
      endFrame: 94,
      toFrame: 1380,
      cam: camAt(120),
    });
    emitChalkLineEvents(manifest, {
      id: 'sub-head',
      text: '倒推看看',
      x: 240,
      y: 495,
      size: 86,
      startFrame: 148,
      endFrame: 198,
      toFrame: 265,
      cam: camAt(198),
    });
    emitChalkLineEvents(manifest, {
      id: 'div-6-3',
      text: '6 ÷ 3 = 2',
      x: 1180,
      y: 300,
      size: 118,
      startFrame: 245,
      endFrame: 295,
      toFrame: 790,
      cam: camAt(320),
    });
    emitChalkLineEvents(manifest, {
      id: 'sub-6-3',
      text: '6 - 3 - 3 = 0',
      x: 1180,
      y: 470,
      size: 88,
      startFrame: 330,
      endFrame: 390,
      toFrame: 790,
      cam: camAt(420),
    });
    emitChalkLineEvents(manifest, {
      id: 'each-0',
      text: '每次减 0',
      x: 1180,
      y: 625,
      size: 86,
      startFrame: 430,
      endFrame: 478,
      toFrame: 790,
      cam: camAt(490),
    });
    emitChalkLineEvents(manifest, {
      id: 'ruler-title',
      text: '拿 0 去量 6',
      x: 960,
      y: 850,
      size: 92,
      startFrame: 495,
      endFrame: 555,
      toFrame: 790,
      cam: camAt(600),
    });
    for (let u = 0; u < 6; u++) {
      manifest.event({frame: 588 + u * 17, type: 'chalk_tick', gain: 0.5, duration: 0.05, pan: -0.2 + u * 0.08});
    }
    emitChalkLineEvents(manifest, {
      id: 'step-zero',
      text: '步长=0',
      x: 960,
      y: 1145,
      size: 78,
      startFrame: 628,
      endFrame: 675,
      toFrame: 790,
      cam: camAt(700),
    });
    emitChalkLineEvents(manifest, {
      id: 'no-quotient',
      text: '无商!',
      x: 1440,
      y: 1140,
      size: 88,
      startFrame: 705,
      endFrame: 750,
      toFrame: 795,
      cam: camAt(760),
    });

    manifest.event({frame: 798, type: 'panel_slide', gain: 0.75, duration: 1.1, pan: -0.2});
    emitChalkLineEvents(manifest, {
      id: 'back-title',
      text: '乘法逆运算',
      x: 540,
      y: 145,
      size: 82,
      startFrame: 852,
      endFrame: 902,
      toFrame: 1150,
      cam: camAt(980),
    });
    emitChalkLineEvents(manifest, {
      id: 'back-eq',
      text: 'a × 0 = 6',
      x: 540,
      y: 310,
      size: 160,
      startFrame: 910,
      endFrame: 970,
      toFrame: 1150,
      cam: camAt(990),
    });
    emitChalkLineEvents(manifest, {
      id: 'back-none',
      text: '无解!',
      x: 640,
      y: 555,
      size: 130,
      startFrame: 1010,
      endFrame: 1055,
      toFrame: 1150,
      cam: camAt(1065),
    });

    manifest.event({frame: 1085, type: 'chalk_stroke', gain: 0.8, duration: 0.8, pan: 0.1});
    emitChalkLineEvents(manifest, {
      id: 'right-rule',
      text: '任意数 × 0 = 0',
      x: 2740,
      y: 245,
      size: 92,
      startFrame: 1092,
      endFrame: 1152,
      toFrame: 1365,
      cam: camAt(1200),
    });
    emitChalkLineEvents(manifest, {
      id: 'right-0div0',
      text: '0 ÷ 0 = ?',
      x: 2820,
      y: 435,
      size: 146,
      startFrame: 1175,
      endFrame: 1225,
      toFrame: 1365,
      cam: camAt(1260),
    });
    emitChalkLineEvents(manifest, {
      id: 'right-inf',
      text: '无穷多解!',
      x: 2820,
      y: 665,
      size: 108,
      startFrame: 1245,
      endFrame: 1298,
      toFrame: 1365,
      cam: camAt(1310),
    });

    manifest.event({frame: 1338, type: 'panel_slide', gain: 0.7, duration: 0.9, pan: 0.2});
    manifest.event({frame: 1382, type: 'chalk_wipe', gain: 0.85, duration: 0.95, pan: -0.3});
    emitChalkLineEvents(manifest, {
      id: 'final-verdict',
      text: '6÷0 无意义 ✓',
      x: 230,
      y: 270,
      size: 114,
      startFrame: 1418,
      endFrame: 1478,
      toFrame: timeline.totalFrames,
      cam: camAt(1495),
    });
    manifest.event({frame: 1580, type: 'bell', gain: 0.3, duration: 1.0});
  },
  Component: ChalkDemoScene,
});
