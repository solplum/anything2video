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
  topic: "自行车为什么骑起来不会倒",
  title: "自行车为什么骑起来不会倒",
  mood: "upbeat",
  sources: [],
  beats: [
    {
      id: "B01",
      intent: "推翻自行车不倒全靠陀螺效应的直觉误区",
      sourceIds: [],
      visual: "珊瑚红几何单车静止倒下，前冲启动却稳稳立住",
      narration: ["你刚撒手扶正自行车，车把一松它就啪嗒拍倒。", "可一旦蹬脚踏跑起来，没支架反而自己稳得笔直！", "真以为全靠车轮陀螺效应撑着？科学家实验早推翻了。"],
    },
    {
      id: "B02",
      intent: "用双柱图展示抵消陀螺效应的反向飞轮实验",
      sourceIds: [],
      visual: "分屏擦除切出反向飞轮抵消试验与平衡成功率柱图",
      narration: ["把前轮配上一只反方向高速空转的小飞轮，", "彻底抵消陀螺角动量之后再推出去，", "这辆车居然照样自己转弯扶正、稳稳前进！"],
    },
    {
      id: "B03",
      intent: "钻入车头局部拆解前叉倾角与拖曳距力学原理",
      sourceIds: [],
      visual: "ScaleDive 钻入前叉接地点与形状变形出向心纠偏矢量",
      narration: ["真正的功臣藏在车头几何里：前叉轴线略微前倾，", "车轮接地点总是拖在旋转轴线后方半指距离。", "车身往哪边歪，地面就推着前轮往哪边自动拐回！"],
    },
    {
      id: "B04",
      intent: "扫帚倒向纠偏比喻解释重心回到支撑点上方",
      sourceIds: [],
      visual: "圆环进度与动态支点向左滑移把倾斜杆重新顶直",
      narration: ["就像扫帚歪向左边，你手腕本能向左猛抽一步，", "把接地点重新塞回重心正下方，车架立刻回正。"],
    },
    {
      id: "B05",
      intent: "总结速度与前叉拖曳距的自稳定闭环",
      sourceIds: [],
      visual: "几何形状合一成闭环轮辐轨迹平稳滑过横轴终点",
      narration: ["前叉拖曳距和质量分布配合速度形成自稳定闭环，", "骑车不倒不在轮子死撑，", "而在前轮总在追着你倒的方向跑。"],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1471,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 123,
      text: "你刚撒手扶正自行车，车把一松它就啪嗒拍倒。",
      subs: [
        {from: 27, to: 123, text: "你刚撒手扶正自行车，车把一松它就啪嗒拍倒。", chars: [28, 32, 36, 42, 47, 51, 55, 59, 62, 62, 73, 78, 81, 84, 90, 102, 106, 110, 113, 118, 118]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 132,
      to: 229,
      text: "可一旦蹬脚踏跑起来，没支架反而自己稳得笔直！",
      subs: [
        {from: 132, to: 229, text: "可一旦蹬脚踏跑起来，没支架反而自己稳得笔直！", chars: [134, 137, 139, 142, 148, 152, 157, 161, 166, 166, 178, 181, 186, 190, 201, 205, 208, 211, 215, 218, 221, 221]},
      ],
    },
    {
      id: "S03",
      beatId: "B01",
      from: 251,
      to: 349,
      text: "真以为全靠车轮陀螺效应撑着？科学家实验早推翻了。",
      subs: [
        {from: 251, to: 349, text: "真以为全靠车轮陀螺效应撑着？科学家实验早推翻了。", chars: [258, 262, 264, 268, 272, 277, 281, 283, 288, 291, 294, 298, 302, 302, 310, 315, 319, 323, 327, 330, 335, 340, 344, 344]},
      ],
    },
    {
      id: "S04",
      beatId: "B02",
      from: 374,
      to: 454,
      text: "把前轮配上一只反方向高速空转的小飞轮，",
      subs: [
        {from: 374, to: 454, text: "把前轮配上一只反方向高速空转的小飞轮，", chars: [376, 379, 383, 387, 392, 397, 399, 403, 408, 413, 418, 422, 427, 431, 436, 438, 441, 446, 446]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 460,
      to: 534,
      text: "彻底抵消陀螺角动量之后再推出去，",
      subs: [
        {from: 460, to: 534, text: "彻底抵消陀螺角动量之后再推出去，", chars: [460, 467, 470, 475, 479, 483, 486, 491, 494, 498, 503, 508, 518, 523, 528, 528]},
      ],
    },
    {
      id: "S06",
      beatId: "B02",
      from: 540,
      to: 627,
      text: "这辆车居然照样自己转弯扶正、稳稳前进！",
      subs: [
        {from: 540, to: 627, text: "这辆车居然照样自己转弯扶正、稳稳前进！", chars: [542, 545, 549, 554, 558, 561, 567, 571, 575, 579, 583, 589, 593, 593, 601, 608, 614, 619, 619]},
      ],
    },
    {
      id: "S07",
      beatId: "B03",
      from: 652,
      to: 742,
      text: "真正的功臣藏在车头几何里：前叉轴线略微前倾，",
      subs: [
        {from: 652, to: 742, text: "真正的功臣藏在车头几何里：前叉轴线略微前倾，", chars: [653, 658, 661, 663, 668, 671, 677, 680, 683, 687, 691, 696, 696, 704, 710, 715, 719, 724, 727, 730, 734, 734]},
      ],
    },
    {
      id: "S08",
      beatId: "B03",
      from: 748,
      to: 832,
      text: "车轮接地点总是拖在旋转轴线后方半指距离。",
      subs: [
        {from: 748, to: 832, text: "车轮接地点总是拖在旋转轴线后方半指距离。", chars: [750, 755, 758, 761, 765, 771, 779, 782, 787, 790, 794, 799, 803, 807, 811, 816, 820, 823, 828, 828]},
      ],
    },
    {
      id: "S09",
      beatId: "B03",
      from: 841,
      to: 941,
      text: "车身往哪边歪，地面就推着前轮往哪边自动拐回！",
      subs: [
        {from: 841, to: 941, text: "车身往哪边歪，地面就推着前轮往哪边自动拐回！", chars: [843, 848, 851, 854, 858, 861, 861, 877, 880, 884, 887, 891, 893, 898, 901, 916, 919, 922, 926, 929, 933, 933]},
      ],
    },
    {
      id: "S10",
      beatId: "B04",
      from: 966,
      to: 1052,
      text: "就像扫帚歪向左边，你手腕本能向左猛抽一步，",
      subs: [
        {from: 966, to: 1052, text: "就像扫帚歪向左边，你手腕本能向左猛抽一步，", chars: [967, 971, 974, 978, 982, 985, 988, 994, 994, 1004, 1008, 1013, 1016, 1021, 1026, 1031, 1036, 1039, 1045, 1048, 1048]},
      ],
    },
    {
      id: "S11",
      beatId: "B04",
      from: 1058,
      to: 1143,
      text: "把接地点重新塞回重心正下方，车架立刻回正。",
      subs: [
        {from: 1058, to: 1143, text: "把接地点重新塞回重心正下方，车架立刻回正。", chars: [1058, 1064, 1068, 1070, 1074, 1079, 1083, 1088, 1091, 1096, 1099, 1103, 1108, 1108, 1119, 1123, 1126, 1131, 1134, 1138, 1138]},
      ],
    },
    {
      id: "S12",
      beatId: "B05",
      from: 1168,
      to: 1279,
      text: "前叉拖曳距和质量分布配合速度形成自稳定闭环，",
      subs: [
        {from: 1168, to: 1279, text: "前叉拖曳距和质量分布配合速度形成自稳定闭环，", chars: [1170, 1175, 1182, 1186, 1190, 1196, 1201, 1205, 1209, 1213, 1216, 1221, 1224, 1230, 1234, 1249, 1254, 1259, 1262, 1266, 1271, 1271]},
      ],
    },
    {
      id: "S13",
      beatId: "B05",
      from: 1285,
      to: 1343,
      text: "骑车不倒不在轮子死撑，",
      subs: [
        {from: 1285, to: 1343, text: "骑车不倒不在轮子死撑，", chars: [1285, 1292, 1295, 1299, 1305, 1320, 1323, 1327, 1331, 1335, 1335]},
      ],
    },
    {
      id: "S14",
      beatId: "B05",
      from: 1349,
      to: 1418,
      text: "而在前轮总在追着你倒的方向跑。",
      subs: [
        {from: 1349, to: 1418, text: "而在前轮总在追着你倒的方向跑。", chars: [1349, 1354, 1357, 1361, 1368, 1382, 1386, 1390, 1393, 1396, 1400, 1403, 1406, 1410, 1410]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "推翻自行车不倒全靠陀螺效应的直觉误区", from: 1, to: 361, sentenceStartIdx: 0, sentenceCount: 3},
    {id: "B02", intent: "用双柱图展示抵消陀螺效应的反向飞轮实验", from: 362, to: 639, sentenceStartIdx: 3, sentenceCount: 3},
    {id: "B03", intent: "钻入车头局部拆解前叉倾角与拖曳距力学原理", from: 640, to: 953, sentenceStartIdx: 6, sentenceCount: 3},
    {id: "B04", intent: "扫帚倒向纠偏比喻解释重心回到支撑点上方", from: 954, to: 1155, sentenceStartIdx: 9, sentenceCount: 2},
    {id: "B05", intent: "总结速度与前叉拖曳距的自稳定闭环", from: 1156, to: 1471, sentenceStartIdx: 11, sentenceCount: 3},
  ],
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
  color: string;
  counterWheelDeg?: number;
}> = ({wheelSpinDeg, color, counterWheelDeg}) => (
  <svg width={440} height={280} viewBox="0 0 440 280" style={{overflow: 'visible'}}>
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
  </svg>
);

const FlatDemoScene: React.FC = () => {
  const {frame} = useFilm();
  const cam = cameraAt(frame, CAM_KEYS);

  const staticTipDeg = easeOutCubic(seg(frame, 40, 96)) * -68;
  const groundY = 620;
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
              <svg width={440} height={280} viewBox="0 0 440 280">
                <line x1={40} y1={262} x2={400} y2={262} stroke={FLAT_COLORS.ink} strokeWidth={3} />
                <g transform={`rotate(${staticTipDeg} 220 262)`}>
                  <ellipse cx={220} cy={206} rx={13} ry={56} fill={FLAT_COLORS.ink} />
                  <path d="M 203 205 L 201 166 Q 201 143 220 143 Q 239 143 239 166 L 237 205 M 220 143 V 90"
                    fill="none" stroke={FLAT_COLORS.coral} strokeWidth={9} strokeLinecap="round" />
                  <path d="M 164 83 H 181 L 195 95 H 245 L 259 83 H 276"
                    fill="none" stroke={FLAT_COLORS.ink} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
                </g>
              </svg>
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
                {label: '常规单车', value: 1, unitText: '可自扶正', tone: 'cobalt'},
                {label: '反向飞轮', value: 1, unitText: '可自扶正', tone: 'mint'},
              ]}
              maxValue={1}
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
              <line x1={5710} y1={groundY} x2={6210} y2={groundY} stroke={FLAT_COLORS.ink} strokeWidth={3} />
              <line x1={5760} y1={140} x2={6060} y2={groundY} stroke={FLAT_COLORS.ink} strokeWidth={5} strokeDasharray="12 10" />
              <circle cx={5935} cy={groundY - 131} r={125} fill="none" stroke={FLAT_COLORS.ink} strokeWidth={12} />
              <circle cx={5935} cy={groundY} r={14} fill={FLAT_COLORS.coral} />
              <circle cx={6060} cy={groundY} r={12} fill={FLAT_COLORS.cobalt} />
              {/* Caster trail distance indicator bracket */}
              {[5935, 6060].map((x) => (
                <line key={x} x1={x} y1={630} x2={x} y2={656} stroke={FLAT_COLORS.coral} strokeWidth={3} />
              ))}
              <line x1={5935} y1={650} x2={6060} y2={650} stroke={FLAT_COLORS.coral} strokeWidth={8} strokeLinecap="round" />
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
  defaultAudioSrc: 'demo-audio/flat.mp3',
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

    for (const [index, x] of [3805, 4135].entries()) {
      emitFlatTextEvents(manifest, {
        id: `b2-bar-${index + 1}`,
        text: '可自扶正',
        x, y: 183, size: 42,
        startFrame: 425 + index * 15,
        endFrame: 510, toFrame: 625,
        align: 'center', sound: 'none', cam: camAt(510),
      });
    }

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
