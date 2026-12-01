import React from 'react';
import {
  FONT_SANS,
  cameraAt,
  clamp01,
  defineFilm,
  easeInOutCubic,
  easeOutCubic,
  seg,
  useFilm,
  type CameraKeyframe,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  FLAT_COLORS,
  FlatHeadline,
  FlatNumberBadge,
  FlatScrollStage,
  FlatSubtitles,
  GrowingBarChart,
  GrowingRingChart,
  ScaleDiveLayer,
  ShapeMorph,
  SplitWipeTransition,
  SquashPop,
  emitFlatTextEvents,
  rectPolygon,
  regularPolygon,
} from '../../styles/flat';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: '自行车为什么骑起来不会倒',
  title: '自行车为什么骑起来不会倒',
  mood: 'upbeat',
  sources: [],
  beats: [
    {
      id: 'B01',
      intent: '推翻陀螺效应迷思',
      sourceIds: [],
      visual: '静态倒下对比动态稳定行驶',
      narration: ['你刚撒手扶正自行车，车把一松它就啪嗒拍倒。'],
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
      text: '你刚撒手扶正自行车，车把一松它就啪嗒拍倒。',
      subs: [{from: 10, to: 80, text: '你刚撒手扶正自行车，车把一松它就啪嗒拍倒。', chars: [10]}],
    },
  ],
  beats: [{id: 'B01', intent: '开场', from: 1, to: 90, sentenceStartIdx: 0, sentenceCount: 1}],
};

// Wide non-overlapping scroll zones (>= 2600px apart)
const WORLD_WIDTH = 12800;
const WORLD_HEIGHT = 1400;

const CAM_KEYS: CameraKeyframe[] = [
  {frame: 1, cx: 1000, cy: 490, zoom: 0.96},
  {frame: 348, cx: 1000, cy: 490, zoom: 1.02, ease: 'inOutCubic'},
  // Zone 2 after SplitWipeTransition
  {frame: 368, cx: 3600, cy: 490, zoom: 1.0, ease: 'cut'},
  {frame: 625, cx: 3600, cy: 490, zoom: 1.04, ease: 'inOutCubic'},
  // Zone 3 after ScaleDive
  {frame: 646, cx: 6200, cy: 490, zoom: 0.98, ease: 'cut'},
  {frame: 938, cx: 6200, cy: 490, zoom: 1.05, ease: 'inOutCubic'},
  // Zone 4 after SplitWipe
  {frame: 958, cx: 8800, cy: 490, zoom: 1.0, ease: 'cut'},
  {frame: 1146, cx: 8800, cy: 490, zoom: 1.03, ease: 'inOutCubic'},
  // Zone 5 after SplitWipe (no half-clipped mid-slide empty frames)
  {frame: 1156, cx: 11400, cy: 490, zoom: 1.0, ease: 'cut'},
  {frame: 1471, cx: 11400, cy: 490, zoom: 0.94, ease: 'linear'},
];

const FlatBikeSvg: React.FC<{
  wheelSpinDeg: number;
  tiltDeg?: number;
  color: string;
  counterWheelDeg?: number;
}> = ({wheelSpinDeg, tiltDeg = 0, color, counterWheelDeg}) => (
  <svg width={440} height={280} viewBox="0 0 440 280" style={{overflow: 'visible'}}>
    <g transform={`rotate(${tiltDeg.toFixed(1)} 220 230)`}>
      {/* Rear wheel */}
      <g transform={`translate(105, 200) rotate(${wheelSpinDeg.toFixed(1)})`}>
        <circle cx={0} cy={0} r={62} fill="none" stroke={FLAT_COLORS.ink} strokeWidth={10} />
        <line x1={-56} y1={0} x2={56} y2={0} stroke={color} strokeWidth={5} />
        <line x1={0} y1={-56} x2={0} y2={56} stroke={color} strokeWidth={5} />
      </g>
      {/* Front wheel */}
      <g transform={`translate(335, 200) rotate(${wheelSpinDeg.toFixed(1)})`}>
        <circle cx={0} cy={0} r={62} fill="none" stroke={FLAT_COLORS.ink} strokeWidth={10} />
        <line x1={-56} y1={0} x2={56} y2={0} stroke={color} strokeWidth={5} />
        <line x1={0} y1={-56} x2={0} y2={56} stroke={color} strokeWidth={5} />
        {counterWheelDeg !== undefined ? (
          <g transform={`rotate(${counterWheelDeg.toFixed(1)})`}>
            <circle cx={0} cy={0} r={34} fill={FLAT_COLORS.mustard} stroke={FLAT_COLORS.ink} strokeWidth={5} />
            <line x1={-28} y1={0} x2={28} y2={0} stroke={FLAT_COLORS.ink} strokeWidth={5} />
          </g>
        ) : null}
      </g>
      {/* Diamond frame + fork */}
      <polyline
        points="105,200 185,112 292,112 200,200 105,200"
        fill="none"
        stroke={color}
        strokeWidth={12}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <line x1={284} y1={85} x2={335} y2={200} stroke={FLAT_COLORS.ink} strokeWidth={11} strokeLinecap="round" />
      <line x1={266} y1={85} x2={316} y2={85} stroke={FLAT_COLORS.ink} strokeWidth={9} strokeLinecap="round" />
      <line x1={164} y1={94} x2={206} y2={94} stroke={FLAT_COLORS.ink} strokeWidth={10} strokeLinecap="round" />
    </g>
  </svg>
);

const FlatDemoScene: React.FC = () => {
  const {frame} = useFilm();
  const cam = cameraAt(frame, CAM_KEYS);

  const staticTipDeg = easeOutCubic(seg(frame, 40, 96)) * -52;
  const rollingDeg = frame * 9;
  const gyroRollDeg = (frame - 360) * 11;

  // Broomstick balancing sway in Zone 4
  const broomLean =
    frame < 1035
      ? -24 * easeInOutCubic(seg(frame, 965, 1020))
      : -24 * (1 - easeOutCubic(seg(frame, 1035, 1110)));
  const handShiftX =
    frame < 1020 ? 0 : -110 * easeOutCubic(seg(frame, 1015, 1090));

  // Morph polygons for Zone 3 (Vertical axis -> Tilted Caster Trail) & Zone 5 (Support triangle -> Balanced wheel ring)
  const polyVert = React.useMemo(() => rectPolygon(5900, 420, 44, 340, 32), []);
  const polyTri = React.useMemo(() => regularPolygon(5900, 420, 145, 3, 32, -25), []);

  const polyBroom = React.useMemo(() => regularPolygon(11120, 360, 150, 3, 36, -90), []);
  const polyWheel = React.useMemo(() => regularPolygon(11120, 360, 145, 18, 36, 0), []);

  return (
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <FlatScrollStage cam={cam} worldWidth={WORLD_WIDTH} worldHeight={WORLD_HEIGHT}>
        {/* ================= ZONE 1 (B01): STATIC FALL vs ROLLING STABILITY ================= */}
        {frame <= 375 ? (
          <ScaleDiveLayer
            startFrame={342}
            endFrame={375}
            cx={1400}
            cy={400}
            scaleFrom={1}
            scaleTo={2.2}
            mode="dive-out"
            worldWidth={WORLD_WIDTH}
            worldHeight={WORLD_HEIGHT}
          >
            <SquashPop x={340} y={240} width={440} height={280} startFrame={4}>
              <FlatBikeSvg wheelSpinDeg={0} tiltDeg={staticTipDeg} color={FLAT_COLORS.coral} />
            </SquashPop>
            <FlatHeadline
              text="松手就拍倒"
              kicker="静止状态"
              kickerTone="coral"
              x={560}
              y={100}
              size={52}
              startFrame={18}
              endFrame={42}
              align="center"
            />

            <SquashPop x={1180} y={240} width={440} height={280} startFrame={122}>
              <FlatBikeSvg wheelSpinDeg={rollingDeg} color={FLAT_COLORS.cobalt} />
            </SquashPop>
            <FlatHeadline
              text="跑起来笔直不倒"
              kicker="滑行速度 > 0"
              kickerTone="cobalt"
              x={1400}
              y={100}
              size={52}
              startFrame={126}
              endFrame={154}
              align="center"
            />

            <FlatHeadline
              text="实验推翻：非陀螺死撑"
              x={1000}
              y={650}
              size={64}
              startFrame={210}
              endFrame={242}
              align="center"
              tone="coral"
              width={920}
            />
          </ScaleDiveLayer>
        ) : null}

        {/* ================= ZONE 2 (B02): COUNTER-FLYWHEEL TEST & BARS ================= */}
        {frame >= 355 && frame <= 655 ? (
          <>
            <SquashPop x={2860} y={240} width={440} height={280} startFrame={370}>
              <FlatBikeSvg
                wheelSpinDeg={gyroRollDeg}
                counterWheelDeg={-gyroRollDeg * 2.1}
                color={FLAT_COLORS.cobalt}
              />
            </SquashPop>
            <FlatHeadline
              text="反装飞轮抵消角动量"
              kicker="反向飞轮实验"
              kickerTone="mustard"
              x={3080}
              y={100}
              size={50}
              startFrame={374}
              endFrame={404}
              align="center"
              width={620}
            />

            <GrowingBarChart
              bars={[
                {label: '常规单车', value: 98, unitText: '98% 稳', tone: 'cobalt'},
                {label: '无陀螺版', value: 95, unitText: '95% 稳', tone: 'mint'},
              ]}
              maxValue={100}
              x={3640}
              y={175}
              width={660}
              height={340}
              startFrame={425}
              endFrame={510}
            />

            <FlatHeadline
              text="抵消陀螺效应依然稳稳自扶正"
              x={3600}
              y={650}
              size={60}
              startFrame={490}
              endFrame={522}
              align="center"
              tone="ink"
              width={1080}
            />
          </>
        ) : null}

        {/* ================= ZONE 3 (B03): FORK RAKE & CASTER TRAIL ================= */}
        {frame >= 635 && frame <= 965 ? (
          <ScaleDiveLayer
            startFrame={638}
            endFrame={668}
            cx={6200}
            cy={480}
            mode="emerge-in"
            worldWidth={WORLD_WIDTH}
            worldHeight={WORLD_HEIGHT}
          >
            <ShapeMorph
              pointsA={polyVert}
              pointsB={polyTri}
              startFrame={675}
              endFrame={740}
              toneA="cobalt"
              toneB="coral"
              worldWidth={WORLD_WIDTH}
              worldHeight={WORLD_HEIGHT}
            />
            <svg
              width={WORLD_WIDTH}
              height={WORLD_HEIGHT}
              style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
            >
              {/* Steering axis dashed extension hitting ground ahead of contact patch */}
              <line x1={5760} y1={140} x2={6060} y2={620} stroke={FLAT_COLORS.ink} strokeWidth={5} strokeDasharray="12 10" />
              <circle cx={5935} cy={470} r={125} fill="none" stroke={FLAT_COLORS.ink} strokeWidth={12} />
              <circle cx={5935} cy={595} r={14} fill={FLAT_COLORS.coral} />
              <circle cx={6060} cy={620} r={12} fill={FLAT_COLORS.cobalt} />
              {/* Caster trail distance indicator bracket */}
              <line x1={5935} y1={635} x2={6060} y2={635} stroke={FLAT_COLORS.coral} strokeWidth={8} strokeLinecap="round" />
            </svg>

            <FlatNumberBadge
              value="拖曳距"
              caption="接地点落在转轴后方"
              x={6640}
              y={230}
              size={84}
              startFrame={715}
              endFrame={748}
              tone="coral"
              width={540}
            />

            <FlatHeadline
              text="往哪歪就往哪边自动拐回"
              x={6200}
              y={675}
              size={60}
              startFrame={790}
              endFrame={822}
              align="center"
              tone="ink"
              width={1040}
            />
          </ScaleDiveLayer>
        ) : null}

        {/* ================= ZONE 4 (B04): BROOMSTICK ANALOGY & RING CHART ================= */}
        {frame >= 945 && frame <= 1160 ? (
          <>
            <svg
              width={WORLD_WIDTH}
              height={WORLD_HEIGHT}
              style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
            >
              {/* Tilting stick supported by fast sliding palm block (clean space above y=580) */}
              <g transform={`translate(${handShiftX.toFixed(1)}, 0)`}>
                <g transform={`rotate(${broomLean.toFixed(1)} 8420 490)`}>
                  <rect x={8408} y={195} width={24} height={295} rx={8} fill={FLAT_COLORS.cobalt} stroke={FLAT_COLORS.ink} strokeWidth={4} />
                  <circle cx={8420} cy={175} r={34} fill={FLAT_COLORS.coral} stroke={FLAT_COLORS.ink} strokeWidth={5} />
                </g>
                <rect x={8340} y={490} width={160} height={34} rx={12} fill={FLAT_COLORS.mustard} stroke={FLAT_COLORS.ink} strokeWidth={5} />
              </g>
            </svg>
            <FlatHeadline
              text="倒立摆：支点追着重心跑"
              x={8420}
              y={590}
              size={54}
              startFrame={965}
              endFrame={995}
              align="center"
              tone="coral"
              width={680}
            />

            <GrowingRingChart
              percent={100}
              cx={9180}
              cy={375}
              radius={140}
              thickness={34}
              startFrame={988}
              endFrame={1068}
              tone="mint"
              centerLabel="瞬时回正"
              worldWidth={WORLD_WIDTH}
              worldHeight={WORLD_HEIGHT}
            />
          </>
        ) : null}

        {/* ================= ZONE 5 (B05): SELF-STABLE CLOSED LOOP ================= */}
        {frame >= 1152 ? (
          <>
            <ShapeMorph
              pointsA={polyBroom}
              pointsB={polyWheel}
              startFrame={1166}
              endFrame={1245}
              toneA="coral"
              toneB="cobalt"
              worldWidth={WORLD_WIDTH}
              worldHeight={WORLD_HEIGHT}
            />
            <svg
              width={WORLD_WIDTH}
              height={WORLD_HEIGHT}
              style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
            >
              {/* Active rolling self-stability track sweeping across Zone 5 */}
              <path
                d={`M 10940 360 Q 11260 ${Math.round(300 + 50 * Math.sin((frame - 1152) * 0.08))} 11580 360 T 12060 360`}
                fill="none"
                stroke={FLAT_COLORS.mint}
                strokeWidth={14}
                strokeLinecap="round"
                opacity={0.75}
              />
              <g
                transform={`translate(${(11480 + clamp01(seg(frame, 1166, 1455)) * 460).toFixed(1)}, 360) rotate(${((frame - 1156) * 10).toFixed(1)})`}
              >
                <circle cx={0} cy={0} r={118} fill="none" stroke={FLAT_COLORS.ink} strokeWidth={14} />
                <circle cx={0} cy={0} r={86} fill="none" stroke={FLAT_COLORS.coral} strokeWidth={10} strokeDasharray="30 18" />
                <line x1={-105} y1={0} x2={105} y2={0} stroke={FLAT_COLORS.cobalt} strokeWidth={8} />
                <line x1={0} y1={-105} x2={0} y2={105} stroke={FLAT_COLORS.cobalt} strokeWidth={8} />
              </g>
            </svg>

            <FlatHeadline
              text="前轮总在追着你倒的方向跑"
              kicker="几何 × 速度自稳定闭环"
              kickerTone="mint"
              x={11400}
              y={540}
              size={64}
              startFrame={1190}
              endFrame={1226}
              align="center"
              tone="ink"
              width={1080}
            />
          </>
        ) : null}
      </FlatScrollStage>

      {/* Bold screen-space wipes between zones */}
      <SplitWipeTransition startFrame={352} endFrame={372} tone="cobalt" accentTone="mustard" />
      <SplitWipeTransition startFrame={942} endFrame={962} tone="coral" accentTone="mustard" />
      <SplitWipeTransition startFrame={1146} endFrame={1164} tone="mint" accentTone="cobalt" />

      <FlatSubtitles
        highlights={[
          {text: '陀螺效应', role: 'A'},
          {text: '角动量', role: 'B'},
          {text: '接地点', role: 'A'},
          {text: '重心', role: 'B'},
          {text: '自稳定闭环', role: 'B'},
        ]}
        emphasis={['自行车', '前叉', '前轮']}
      />
    </div>
  );
};

void FONT_SANS;

export const {Root} = defineFilm({
  style: 'flat',
  slug: 'demo-flat',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest: ({timeline, manifest}) => {
    const camAt = (f: number) => cameraAt(f, CAM_KEYS);

    // Zone 1
    manifest.event({frame: 4, type: 'pop', gain: 0.72, pan: -0.35});
    manifest.event({frame: 122, type: 'pop', gain: 0.75, pan: 0.35});
    emitFlatTextEvents(manifest, {
      id: 'b1-fall',
      text: '松手就拍倒',
      x: 560,
      y: 145,
      size: 52,
      startFrame: 18,
      endFrame: 42,
      toFrame: 358,
      align: 'center',
      pan: -0.35,
      sound: 'tick',
      cam: camAt(45),
    });
    emitFlatTextEvents(manifest, {
      id: 'b1-roll',
      text: '跑起来笔直不倒',
      x: 1400,
      y: 145,
      size: 52,
      startFrame: 126,
      endFrame: 154,
      toFrame: 358,
      align: 'center',
      pan: 0.35,
      sound: 'pop',
      cam: camAt(160),
    });
    emitFlatTextEvents(manifest, {
      id: 'b1-myth',
      text: '实验推翻：非陀螺死撑',
      x: 1000,
      y: 650,
      size: 64,
      startFrame: 210,
      endFrame: 242,
      toFrame: 358,
      align: 'center',
      sound: 'click',
      cam: camAt(250),
    });

    // Zone 2
    manifest.event({frame: 352, type: 'swipe', gain: 0.78, duration: 0.3, pan: 0});
    emitFlatTextEvents(manifest, {
      id: 'b2-flywheel',
      text: '反装飞轮抵消角动量',
      x: 3080,
      y: 145,
      size: 50,
      startFrame: 374,
      endFrame: 404,
      toFrame: 638,
      align: 'center',
      pan: -0.3,
      sound: 'pop',
      cam: camAt(410),
    });
    emitFlatTextEvents(manifest, {
      id: 'b2-res',
      text: '抵消陀螺效应依然稳稳自扶正',
      x: 3600,
      y: 650,
      size: 60,
      startFrame: 490,
      endFrame: 522,
      toFrame: 638,
      align: 'center',
      sound: 'click',
      cam: camAt(530),
    });

    // Zone 3
    manifest.event({frame: 638, type: 'whoosh', gain: 0.72, duration: 0.32, pan: 0});
    emitFlatTextEvents(manifest, {
      id: 'b3-trail',
      text: '拖曳距',
      x: 6640,
      y: 230,
      size: 84,
      startFrame: 715,
      endFrame: 748,
      toFrame: 952,
      align: 'center',
      pan: 0.3,
      sound: 'pop',
      cam: camAt(755),
    });
    emitFlatTextEvents(manifest, {
      id: 'b3-steer',
      text: '往哪歪就往哪边自动拐回',
      x: 6200,
      y: 675,
      size: 60,
      startFrame: 790,
      endFrame: 822,
      toFrame: 952,
      align: 'center',
      sound: 'click',
      cam: camAt(830),
    });

    // Zone 4
    manifest.event({frame: 942, type: 'swipe', gain: 0.78, duration: 0.3, pan: 0});
    emitFlatTextEvents(manifest, {
      id: 'b4-broom',
      text: '倒立摆：支点追着重心跑',
      x: 8420,
      y: 590,
      size: 54,
      startFrame: 965,
      endFrame: 995,
      toFrame: 1154,
      align: 'center',
      pan: -0.25,
      sound: 'pop',
      cam: camAt(1000),
    });
    emitFlatTextEvents(manifest, {
      id: 'b4-ring',
      text: '瞬时回正',
      x: 9180,
      y: 345,
      size: 48,
      startFrame: 1020,
      endFrame: 1055,
      toFrame: 1154,
      align: 'center',
      pan: 0.25,
      sound: 'click',
      cam: camAt(1065),
    });

    // Zone 5
    manifest.event({frame: 1146, type: 'swipe', gain: 0.78, duration: 0.32, pan: 0});
    emitFlatTextEvents(manifest, {
      id: 'b5-finale',
      text: '前轮总在追着你倒的方向跑',
      x: 11400,
      y: 595,
      size: 64,
      startFrame: 1190,
      endFrame: 1226,
      toFrame: timeline.totalFrames,
      align: 'center',
      sound: 'pop',
      cam: camAt(1235),
    });
  },
  Component: FlatDemoScene,
});
