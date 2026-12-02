import React from 'react';
import {
  ManifestBuilder,
  cameraAt,
  defineFilm,
  mulberry32,
  seg,
  useFilm,
  type CameraKeyframe,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  FingerTrace,
  FingerTraceText,
  PalmSweep,
  SAND_COLORS,
  SandBlow,
  SandLightboxStage,
  SandPour,
  SandSift,
  SandSubtitles,
  emitSandLineEvents,
} from '../../styles/sand';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: "沙漏为什么能均匀计时",
  title: "沙漏为什么能均匀计时",
  mood: "epic",
  sources: [{"id": "S2", "title": "沙漏", "url": "https://zh.wikipedia.org/wiki/%E6%B2%99%E6%BC%8F"}, {"id": "S4", "title": "懸浮粒子", "url": "https://zh.wikipedia.org/wiki/%E6%87%B8%E6%B5%AE%E7%B2%92%E5%AD%90"}],
  beats: [
    {
      id: "B01",
      intent: "对比水钟越漏越慢而沙漏始终匀速，抛出现象反差",
      sourceIds: ["S2"],
      visual: "背光沙盘掌扫抹出两条流速对比槽：漏刻急降与沙漏平直，倒沙淹没水钟旧线",
      narration: ["同是倒过来计时，", "水钟和沙漏的脾气为什么截然相反？", "水越少底压越小，水钟总是前快后慢；", "可沙漏从头漏到尾，速度却始终平稳。"],
    },
    {
      id: "B02",
      intent: "指出液柱传压直抵容器底部，而沙粒摩擦会把力导偏",
      sourceIds: ["S2", "S4"],
      visual: "沙盘右半抹出直柱液体静压箭头，对比颗粒之间带角力的粗糙接触点",
      narration: ["在液体里，整柱水的重量", "会直直压向容器最底端；", "可一盘干沙不是流体，颗粒之间满是摩擦。"],
    },
    {
      id: "B03",
      intent: "揭示扬森侧向分担与微拱结构将上方重力锁死在玻璃壁上",
      sourceIds: ["S2", "S4"],
      visual: "沙盘中央指尖刻出漏斗上腹，筛沙堆积成弧形力拱并斜箭指向侧壁",
      narration: ["每当沙子开始下落，", "上层的重量刚向下传出几厘米，", "就被斜向挤给了四周玻璃壁，", "颗粒彼此卡成微小的力拱，把压强就地锁死。"],
    },
    {
      id: "B04",
      intent: "说明高度不再决定出口压强，真正推沙的只剩瓶颈恒定微区",
      sourceIds: ["S2", "S4"],
      visual: "相机下推聚焦瓶颈细口，吹散上部冗余标注，唯留底部小半圆强透光区",
      narration: ["所以顶部再怎么加高堆沙，", "瓶颈处的压力也不会继续暴涨；", "真正驱动流沙的，", "只剩贴近出口那一小撮恒定的重量。"],
    },
    {
      id: "B05",
      intent: "总结耐寒抗晃的航海实用价值并定格全盘沙刻结论",
      sourceIds: ["S2"],
      visual: "全木框全景拉起，大掌扫出亮窗刻出「恒压恒流 · 分毫不差」收束",
      narration: ["它既不挑水柱高度，也不怕海上结冰和摇晃。", "麦哲伦环球航行时，每艘船上都备了十八只沙漏。", "只要瓶颈孔径不变，每次流尽自然分毫不差。"],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1414,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 56,
      text: "同是倒过来计时，",
      subs: [
        {from: 27, to: 56, text: "同是倒过来计时，", chars: [29, 33, 37, 40, 43, 46, 49, 49]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 62,
      to: 128,
      text: "水钟和沙漏的脾气为什么截然相反？",
      subs: [
        {from: 62, to: 128, text: "水钟和沙漏的脾气为什么截然相反？", chars: [63, 70, 74, 76, 81, 84, 86, 91, 95, 105, 108, 110, 114, 118, 122, 122]},
      ],
    },
    {
      id: "S03",
      beatId: "B01",
      from: 143,
      to: 226,
      text: "水越少底压越小，水钟总是前快后慢；",
      subs: [
        {from: 143, to: 226, text: "水越少底压越小，水钟总是前快后慢；", chars: [143, 149, 154, 159, 171, 175, 178, 178, 186, 195, 200, 205, 207, 212, 216, 220, 220]},
      ],
    },
    {
      id: "S04",
      beatId: "B01",
      from: 232,
      to: 318,
      text: "可沙漏从头漏到尾，速度却始终平稳。",
      subs: [
        {from: 232, to: 318, text: "可沙漏从头漏到尾，速度却始终平稳。", chars: [233, 236, 242, 246, 259, 264, 268, 271, 271, 280, 286, 291, 299, 303, 308, 311, 311]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 343,
      to: 393,
      text: "在液体里，整柱水的重量",
      subs: [
        {from: 343, to: 393, text: "在液体里，整柱水的重量", chars: [345, 348, 352, 356, 356, 366, 370, 375, 379, 382, 386]},
      ],
    },
    {
      id: "S06",
      beatId: "B02",
      from: 402,
      to: 447,
      text: "会直直压向容器最底端；",
      subs: [
        {from: 402, to: 447, text: "会直直压向容器最底端；", chars: [402, 408, 411, 415, 420, 424, 428, 432, 437, 441, 441]},
      ],
    },
    {
      id: "S07",
      beatId: "B02",
      from: 453,
      to: 543,
      text: "可一盘干沙不是流体，颗粒之间满是摩擦。",
      subs: [
        {from: 453, to: 543, text: "可一盘干沙不是流体，颗粒之间满是摩擦。", chars: [454, 459, 462, 465, 471, 475, 479, 482, 486, 486, 497, 500, 504, 507, 512, 528, 533, 536, 536]},
      ],
    },
    {
      id: "S08",
      beatId: "B03",
      from: 568,
      to: 601,
      text: "每当沙子开始下落，",
      subs: [
        {from: 568, to: 601, text: "每当沙子开始下落，", chars: [570, 573, 577, 581, 583, 587, 590, 595, 595]},
      ],
    },
    {
      id: "S09",
      beatId: "B03",
      from: 607,
      to: 664,
      text: "上层的重量刚向下传出几厘米，",
      subs: [
        {from: 607, to: 664, text: "上层的重量刚向下传出几厘米，", chars: [607, 614, 619, 621, 624, 629, 634, 640, 644, 648, 652, 656, 659, 659]},
      ],
    },
    {
      id: "S10",
      beatId: "B03",
      from: 670,
      to: 717,
      text: "就被斜向挤给了四周玻璃壁，",
      subs: [
        {from: 670, to: 717, text: "就被斜向挤给了四周玻璃壁，", chars: [670, 676, 679, 683, 687, 691, 695, 697, 700, 705, 708, 711, 711]},
      ],
    },
    {
      id: "S11",
      beatId: "B03",
      from: 723,
      to: 807,
      text: "颗粒彼此卡成微小的力拱，把压强就地锁死。",
      subs: [
        {from: 723, to: 807, text: "颗粒彼此卡成微小的力拱，把压强就地锁死。", chars: [725, 730, 734, 737, 743, 747, 750, 755, 758, 760, 765, 765, 772, 779, 782, 787, 792, 796, 800, 800]},
      ],
    },
    {
      id: "S12",
      beatId: "B04",
      from: 832,
      to: 880,
      text: "所以顶部再怎么加高堆沙，",
      subs: [
        {from: 832, to: 880, text: "所以顶部再怎么加高堆沙，", chars: [833, 838, 841, 845, 850, 855, 857, 860, 864, 867, 872, 872]},
      ],
    },
    {
      id: "S13",
      beatId: "B04",
      from: 886,
      to: 945,
      text: "瓶颈处的压力也不会继续暴涨；",
      subs: [
        {from: 886, to: 945, text: "瓶颈处的压力也不会继续暴涨；", chars: [886, 891, 897, 900, 902, 907, 911, 921, 925, 928, 933, 936, 939, 939]},
      ],
    },
    {
      id: "S14",
      beatId: "B04",
      from: 951,
      to: 985,
      text: "真正驱动流沙的，",
      subs: [
        {from: 951, to: 985, text: "真正驱动流沙的，", chars: [953, 956, 962, 966, 969, 974, 979, 979]},
      ],
    },
    {
      id: "S15",
      beatId: "B04",
      from: 991,
      to: 1062,
      text: "只剩贴近出口那一小撮恒定的重量。",
      subs: [
        {from: 991, to: 1062, text: "只剩贴近出口那一小撮恒定的重量。", chars: [991, 996, 1000, 1005, 1009, 1015, 1022, 1030, 1032, 1036, 1041, 1046, 1050, 1053, 1056, 1056]},
      ],
    },
    {
      id: "S16",
      beatId: "B05",
      from: 1087,
      to: 1169,
      text: "它既不挑水柱高度，也不怕海上结冰和摇晃。",
      subs: [
        {from: 1087, to: 1169, text: "它既不挑水柱高度，也不怕海上结冰和摇晃。", chars: [1088, 1092, 1096, 1098, 1102, 1107, 1110, 1115, 1115, 1125, 1130, 1134, 1138, 1143, 1147, 1152, 1155, 1158, 1163, 1163]},
      ],
    },
    {
      id: "S17",
      beatId: "B05",
      from: 1178,
      to: 1264,
      text: "麦哲伦环球航行时，每艘船上都备了十八只沙漏。",
      subs: [
        {from: 1178, to: 1264, text: "麦哲伦环球航行时，每艘船上都备了十八只沙漏。", chars: [1178, 1182, 1186, 1190, 1193, 1198, 1202, 1207, 1207, 1214, 1222, 1226, 1229, 1235, 1238, 1241, 1244, 1247, 1250, 1254, 1258, 1258]},
      ],
    },
    {
      id: "S18",
      beatId: "B05",
      from: 1273,
      to: 1361,
      text: "只要瓶颈孔径不变，每次流尽自然分毫不差。",
      subs: [
        {from: 1273, to: 1361, text: "只要瓶颈孔径不变，每次流尽自然分毫不差。", chars: [1274, 1277, 1281, 1285, 1289, 1295, 1299, 1303, 1303, 1309, 1317, 1320, 1325, 1329, 1340, 1343, 1348, 1352, 1354, 1354]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "对比水钟越漏越慢而沙漏始终匀速，抛出现象反差", from: 1, to: 330, sentenceStartIdx: 0, sentenceCount: 4},
    {id: "B02", intent: "指出液柱传压直抵容器底部，而沙粒摩擦会把力导偏", from: 331, to: 555, sentenceStartIdx: 4, sentenceCount: 3},
    {id: "B03", intent: "揭示扬森侧向分担与微拱结构将上方重力锁死在玻璃壁上", from: 556, to: 819, sentenceStartIdx: 7, sentenceCount: 4},
    {id: "B04", intent: "说明高度不再决定出口压强，真正推沙的只剩瓶颈恒定微区", from: 820, to: 1074, sentenceStartIdx: 11, sentenceCount: 4},
    {id: "B05", intent: "总结耐寒抗晃的航海实用价值并定格全盘沙刻结论", from: 1075, to: 1414, sentenceStartIdx: 15, sentenceCount: 3},
  ],
};

const STEADY_SETTLED = 266;
const FIRST_POUR = STEADY_SETTLED + 57;
const FIRST_POUR_END = 345;

const CAM_KEYS: CameraKeyframe[] = [
  {frame: 1, cx: 960, cy: 500, zoom: 0.94},
  {frame: 120, cx: 960, cy: 485, zoom: 0.99, ease: 'inOutCubic'},
  {frame: 295, cx: 960, cy: 475, zoom: 1.02, ease: 'inOutCubic'},
  {frame: 360, cx: 960, cy: 470, zoom: 1.04, ease: 'inOutCubic'},
  {frame: 540, cx: 960, cy: 470, zoom: 1.06, ease: 'inOutCubic'},
  {frame: 595, cx: 960, cy: 460, zoom: 1.09, ease: 'inOutCubic'},
  {frame: 810, cx: 960, cy: 485, zoom: 1.14, ease: 'inOutCubic'},
  {frame: 860, cx: 960, cy: 560, zoom: 1.22, ease: 'inOutCubic'},
  {frame: 1065, cx: 960, cy: 565, zoom: 1.24, ease: 'inOutCubic'},
  {frame: 1125, cx: 960, cy: 525, zoom: 0.96, ease: 'inOutCubic'},
  {frame: 1270, cx: 960, cy: 518, zoom: 0.92, ease: 'inOutCubic'},
  {frame: 1414, cx: 960, cy: 512, zoom: 0.88, ease: 'linear'},
];

const SandDemoScene: React.FC = () => {
  const {frame} = useFilm();
  const cam = cameraAt(frame, CAM_KEYS);
  const fallingStream = frame >= 200 && frame <= 325;
  const rng = mulberry32(42 + Math.floor(frame / 2));

  return (
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <SandLightboxStage cam={cam}>
        {/* B01 (f1..330): Water clock steep drop vs Hourglass steady line */}
        {frame < FIRST_POUR_END ? (
          <g>
            <PalmSweep id="b1-left" x={150} y={140} width={740} height={630} startFrame={4} endFrame={46} />
            <PalmSweep id="b1-right" x={1020} y={140} width={740} height={630} startFrame={32} endFrame={74} direction="left" />

            <FingerTraceText
              text="水钟"
              x={520}
              y={170}
              size={92}
              align="center"
              startFrame={48}
              endFrame={94}
              tone="warm"
            />
            <FingerTrace
              d="M 240 360 Q 430 400 780 680"
              length={660}
              startFrame={105}
              endFrame={185}
              tone="amber"
              strokeWidth={11}
            />
            <FingerTraceText
              text="前快后慢"
              x={520}
              y={665}
              size={64}
              align="center"
              startFrame={148}
              endFrame={204}
              tone="warm"
            />

            <FingerTraceText
              text="沙漏"
              x={1390}
              y={170}
              size={92}
              align="center"
              startFrame={80}
              endFrame={126}
              tone="bright"
            />
            <FingerTrace
              d="M 1110 470 L 1670 470"
              length={560}
              startFrame={210}
              endFrame={265}
              tone="bright"
              strokeWidth={13}
            />
            <FingerTraceText
              text="始终匀速"
              x={1390}
              y={665}
              size={64}
              align="center"
              startFrame={215}
              endFrame={STEADY_SETTLED}
              tone="bright"
            />

            {fallingStream ? (
              <g>
                {[0, 1, 2, 3, 4, 5].map((i) => {
                  const fy = 490 + ((frame * 12 + i * 28) % 140);
                  const fx = 1390 + (rng() - 0.5) * 16;
                  return <circle key={i} cx={fx} cy={fy} r={4.5} fill={SAND_COLORS.backlitCore} opacity={0.85} />;
                })}
              </g>
            ) : null}

            {/* Divider trench */}
            <FingerTrace d="M 960 160 L 960 760" length={600} startFrame={42} endFrame={78} tone="soft" strokeWidth={5} />
          </g>
        ) : null}

        {/* Pour curtain resetting tray between B01 and B02 */}
        {frame >= FIRST_POUR && frame < 370 ? (
          <SandPour startFrame={FIRST_POUR} endFrame={FIRST_POUR_END} height={770} direction="down" seed={108} />
        ) : null}

        {/* B02 (f331..555): Hydrostatic depth pressure vs dry grain friction */}
        {frame >= FIRST_POUR_END && frame < 586 ? (
          <g>
            <PalmSweep id="b2-open" x={180} y={130} width={1560} height={670} startFrame={FIRST_POUR_END} endFrame={374} />
            {/* Left schematic: vertical fluid column pressure arrows to bottom */}
            <FingerTrace d="M 330 220 L 330 690 L 690 690 L 690 220" length={1300} startFrame={352} endFrame={406} tone="amber" strokeWidth={9} />
            <FingerTrace d="M 510 260 L 510 640 M 470 595 L 510 645 L 550 595" length={520} startFrame={390} endFrame={436} tone="warm" strokeWidth={11} />
            <FingerTraceText text="水压直抵底端" x={530} y={704} size={80} align="center" startFrame={402} endFrame={446} tone="bright" luminous />

            {/* Right schematic: rough sand grains with lateral friction contacts */}
            <SandSift cx={1400} cy={430} rx={210} ry={175} startFrame={442} endFrame={508} count={95} tone="light" seed={442} />
            <FingerTrace d="M 1220 220 L 1220 690 L 1580 690 L 1580 220" length={1300} startFrame={442} endFrame={488} tone="bright" strokeWidth={9} />
            <FingerTrace d="M 1400 320 L 1255 445 M 1400 320 L 1545 445" length={380} startFrame={486} endFrame={525} tone="bright" strokeWidth={10} />
            <FingerTraceText text="沙粒满是摩擦" x={1380} y={704} size={80} align="center" startFrame={446} endFrame={492} tone="bright" luminous />
          </g>
        ) : null}

        {/* Pour curtain before B03 central funnel */}
        {frame >= 544 && frame < 600 ? (
          <SandPour startFrame={544} endFrame={576} height={770} direction="right" seed={544} />
        ) : null}

        {/* B03 & B04 (f556..1074): Central hourglass hopper -> Janssen lateral arches -> Constant bottleneck zone */}
        {frame >= 568 && frame < 1108 ? (
          <g>
            <PalmSweep id="b3-open" x={320} y={115} width={1280} height={745} startFrame={572} endFrame={612} />

            {/* Upper & lower hourglass funnel contour carved cleanly above y=790 */}
            <FingerTrace
              d="M 580 250 L 1340 250 L 1012 560 L 1012 615 L 1280 790 L 640 790 L 908 615 L 908 560 Z"
              length={3053}
              startFrame={584}
              endFrame={652}
              tone="warm"
              strokeWidth={11}
            />

            {/* Janssen lateral force arches redirecting downward load into glass side walls */}
            <FingerTrace
              d="M 700 375 Q 960 285 1220 375"
              length={560}
              startFrame={630}
              endFrame={676}
              tone="bright"
              strokeWidth={12}
            />
            <FingerTrace
              d="M 760 455 Q 960 365 1160 455"
              length={440}
              startFrame={660}
              endFrame={704}
              tone="bright"
              strokeWidth={11}
            />
            <FingerTrace d="M 960 325 L 725 405 M 960 325 L 1195 405" length={520} startFrame={668} endFrame={712} tone="amber" strokeWidth={8} />

            {/* Dense sifted arch crown strictly inside funnel */}
            <SandSift cx={960} cy={370} rx={220} ry={68} startFrame={645} endFrame={735} count={130} tone="dark" seed={645} />

            {frame < 878 ? (
              <FingerTraceText
                text="微拱锁死压强"
                x={960}
                y={144}
                size={74}
                align="center"
                startFrame={720}
                endFrame={776}
                tone="bright"
              />
            ) : null}

            {/* Active falling grains exiting bottleneck in B03/B04 */}
            {Array.from({length: 7}).map((_, idx) => {
              const fy = 605 + ((frame * 9 + idx * 34) % 165);
              const fx = 960 + ((idx % 3) - 1) * 14 + Math.sin(frame * 0.2 + idx) * 4;
              return <circle key={idx} cx={fx} cy={fy} r={5} fill={SAND_COLORS.backlitCore} opacity={0.9} />;
            })}

            {/* B04: Feathered SandBlow obscures top stack while placing label cleanly to the left of luminous neck */}
            {frame >= 830 ? (
              <>
                <SandBlow x={540} y={230} width={840} height={225} startFrame={832} endFrame={892} directionDeg={-12} seed={832} />
                <FingerTrace
                  d="M 880 545 Q 960 475 1040 545"
                  length={210}
                  startFrame={895}
                  endFrame={938}
                  tone="bright"
                  strokeWidth={14}
                />
                <FingerTrace
                  d="M 655 510 Q 760 515 865 535"
                  length={220}
                  startFrame={920}
                  endFrame={965}
                  tone="bright"
                  strokeWidth={8}
                />
                <FingerTraceText
                  text="顶部无关"
                  x={1530}
                  y={175}
                  size={64}
                  align="center"
                  startFrame={870}
                  endFrame={912}
                  tone="warm"
                />
                <FingerTraceText
                  text="恒定微区"
                  x={490}
                  y={470}
                  size={76}
                  align="center"
                  startFrame={945}
                  endFrame={998}
                  tone="bright"
                />
              </>
            ) : null}
          </g>
        ) : null}

        {/* Pour reset to B05 full frame */}
        {frame >= 1072 && frame < 1122 ? (
          <SandPour startFrame={1072} endFrame={1106} height={770} direction="down" seed={1072} />
        ) : null}

        {/* B05 (f1075..1414): Full wooden sandbox pullout, Magellan 18 hourglasses data cue, crisp backlit verdict */}
        {frame >= 1098 ? (
          <g>
            <PalmSweep id="b5-wide" x={180} y={150} width={1560} height={630} startFrame={1102} endFrame={1146} />

            {/* Left clean schematic hourglass */}
            <FingerTrace
              d="M 320 230 L 660 230 L 505 490 L 660 740 L 320 740 L 475 490 Z"
              length={1950}
              startFrame={1126}
              endFrame={1178}
              tone="warm"
              strokeWidth={10}
            />
            <SandSift cx={490} cy={670} rx={120} ry={48} startFrame={1165} endFrame={1225} count={70} tone="light" seed={1165} />

            {/* Magellan numerical fact + compass hairlines (pure graphic, zero ship illustration) */}
            <FingerTrace d="M 880 285 L 1600 285" length={720} startFrame={1165} endFrame={1204} tone="amber" strokeWidth={5} />
            <FingerTraceText
              text="航海 18 只"
              x={1240}
              y={178}
              size={82}
              align="center"
              startFrame={1180}
              endFrame={1232}
              tone="warm"
            />

            {/* B05 continuous backlit sand stream + verdict framing arc */}
            <FingerTrace
              d="M 880 515 L 1610 515"
              length={730}
              startFrame={1275}
              endFrame={1360}
              tone="amber"
              strokeWidth={7}
            />
            {Array.from({length: 6}).map((_, idx) => {
              const fy = 498 + ((frame * 8 + idx * 32) % 180);
              const fx = 490 + ((idx % 3) - 1) * 10;
              return <circle key={idx} cx={fx} cy={fy} r={4.5} fill={SAND_COLORS.backlitCore} opacity={0.9} />;
            })}

            {/* Main backlit verdict */}
            <FingerTraceText
              text="恒压恒流"
              x={1240}
              y={355}
              size={132}
              align="center"
              startFrame={1245}
              endFrame={1308}
              tone="bright"
            />
            <FingerTraceText
              text="分毫不差"
              x={1240}
              y={555}
              size={84}
              align="center"
              startFrame={1300}
              endFrame={1344}
              tone="warm"
            />
          </g>
        ) : null}
      </SandLightboxStage>

      <SandSubtitles
        highlights={[
          {text: '摩擦力', role: 'A'},
          {text: '恒定', role: 'A'},
          {text: '十八只', role: 'B'},
        ]}
        emphasis={['沙漏', '微小的力拱', '分毫不差']}
      />
    </div>
  );
};

export const {Root} = defineFilm({
  style: 'sand',
  slug: 'demo-sand',
  defaultAudioSrc: 'demo-audio/sand.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  collectHanziChars: ({manifest}) => manifest.texts.map((line) => line.text),
  buildManifest: ({timeline, manifest}) => {
    const camAt = (f: number) => cameraAt(f, CAM_KEYS);

    // B01 events & readcheck texts
    manifest.event({frame: 4, type: 'sand_sweep', gain: 0.78, duration: 0.85, pan: -0.35});
    manifest.event({frame: 32, type: 'sand_sweep', gain: 0.72, duration: 0.8, pan: 0.35});
    emitSandLineEvents(manifest, {
      id: 'b1-water',
      text: '水钟',
      x: 520,
      y: 170,
      size: 92,
      startFrame: 48,
      endFrame: 94,
      toFrame: 294,
      align: 'center',
      pan: -0.35,
      cam: camAt(72),
    });
    emitSandLineEvents(manifest, {
      id: 'b1-sand',
      text: '沙漏',
      x: 1390,
      y: 170,
      size: 92,
      startFrame: 80,
      endFrame: 126,
      toFrame: 294,
      align: 'center',
      pan: 0.35,
      cam: camAt(105),
    });
    emitSandLineEvents(manifest, {
      id: 'b1-drop',
      text: '前快后慢',
      x: 520,
      y: 665,
      size: 64,
      startFrame: 148,
      endFrame: 204,
      toFrame: 294,
      align: 'center',
      pan: -0.35,
      cam: camAt(190),
    });
    emitSandLineEvents(manifest, {
      id: 'b1-steady',
      text: '始终匀速',
      x: 1390,
      y: 665,
      size: 64,
      startFrame: 215,
      endFrame: STEADY_SETTLED,
      toFrame: FIRST_POUR - 1,
      align: 'center',
      pan: 0.35,
      cam: camAt(250),
    });
    manifest.event({frame: FIRST_POUR, type: 'sand_pour', gain: 0.85, duration: 0.9, pan: 0});

    // B02 events & texts
    manifest.event({frame: FIRST_POUR_END, type: 'sand_sweep', gain: 0.75, duration: 0.8, pan: 0});
    emitSandLineEvents(manifest, {
      id: 'b2-hydro',
      text: '水压直抵底端',
      x: 530,
      y: 704,
      size: 80,
      startFrame: 402,
      endFrame: 446,
      toFrame: 544,
      align: 'center',
      pan: -0.35,
      cam: camAt(430),
    });
    manifest.event({frame: 442, type: 'sand_sift', gain: 0.6, duration: 1.0, pan: 0.35});
    emitSandLineEvents(manifest, {
      id: 'b2-fric',
      text: '沙粒满是摩擦',
      x: 1380,
      y: 704,
      size: 80,
      startFrame: 446,
      endFrame: 492,
      toFrame: 584,
      align: 'center',
      pan: 0.35,
      cam: camAt(488),
    });
    manifest.event({frame: 544, type: 'sand_pour', gain: 0.82, duration: 0.85, pan: 0.1});

    // B03 events & texts
    manifest.event({frame: 572, type: 'sand_sweep', gain: 0.72, duration: 0.75, pan: 0});
    manifest.event({frame: 645, type: 'sand_sift', gain: 0.65, duration: 1.1, pan: 0});
    emitSandLineEvents(manifest, {
      id: 'b3-arch',
      text: '微拱锁死压强',
      x: 960,
      y: 144,
      size: 74,
      startFrame: 720,
      endFrame: 776,
      toFrame: 876,
      align: 'center',
      pan: 0,
      cam: camAt(760),
    });

    // B04 events & texts
    manifest.event({frame: 832, type: 'sand_blow', gain: 0.85, duration: 1.1, pan: 0.15});
    emitSandLineEvents(manifest, {
      id: 'b4-top',
      text: '顶部无关',
      x: 1530,
      y: 175,
      size: 64,
      startFrame: 870,
      endFrame: 912,
      toFrame: 1072,
      align: 'center',
      pan: 0.3,
      cam: camAt(900),
    });
    emitSandLineEvents(manifest, {
      id: 'b4-zone',
      text: '恒定微区',
      x: 490,
      y: 470,
      size: 76,
      startFrame: 945,
      endFrame: 998,
      toFrame: 1074,
      align: 'center',
      pan: -0.25,
      cam: camAt(995),
    });
    manifest.event({frame: 1072, type: 'sand_pour', gain: 0.85, duration: 0.9, pan: 0});

    // B05 events & texts
    manifest.event({frame: 1102, type: 'sand_sweep', gain: 0.82, duration: 0.85, pan: 0.1});
    manifest.event({frame: 1165, type: 'sand_sift', gain: 0.55, duration: 0.85, pan: -0.35});
    emitSandLineEvents(manifest, {
      id: 'b5-ship',
      text: '航海 18 只',
      x: 1240,
      y: 178,
      size: 82,
      startFrame: 1180,
      endFrame: 1232,
      toFrame: timeline.totalFrames,
      align: 'center',
      pan: 0.25,
      cam: camAt(1230),
    });
    emitSandLineEvents(manifest, {
      id: 'b5-verdict',
      text: '恒压恒流',
      x: 1240,
      y: 355,
      size: 132,
      startFrame: 1245,
      endFrame: 1308,
      toFrame: timeline.totalFrames,
      align: 'center',
      pan: 0.2,
      cam: camAt(1310),
    });
    emitSandLineEvents(manifest, {
      id: 'b5-sub',
      text: '分毫不差',
      x: 1240,
      y: 555,
      size: 84,
      startFrame: 1300,
      endFrame: 1344,
      toFrame: timeline.totalFrames,
      align: 'center',
      pan: 0.2,
      cam: camAt(1350),
    });
  },
  Component: SandDemoScene,
});
