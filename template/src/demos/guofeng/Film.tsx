import React from 'react';
import {
  EASE,
  ManifestBuilder,
  breathe,
  cameraPath,
  defineFilm,
  seg,
  useFilm,
  withHandheld,
  type CameraPathKey,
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
  InkWashCloud,
  ScrollUnroll,
  VermilionSeal,
  WuSiLanColumns,
  XuanScrollStage,
  emitBrushLineEvents,
} from '../../styles/guofeng';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: "二十四节气为什么不是按农历算的",
  title: "二十四节气为什么不是按农历算的",
  mood: "epic",
  sources: [{"id": "S1", "title": "崇祯历书", "url": "https://zh.wikipedia.org/wiki/%E5%B4%87%E7%A5%AF%E5%8E%86%E4%B9%A6"}, {"id": "S2", "title": "节气", "url": "https://zh.wikipedia.org/wiki/%E8%8A%82%E6%B0%94"}, {"id": "S3", "title": "黄道", "url": "https://zh.wikipedia.org/wiki/%E9%BB%84%E9%81%93"}, {"id": "S4", "title": "農曆", "url": "https://zh.wikipedia.org/wiki/%E8%BE%B2%E6%9B%86"}],
  beats: [
    {
      id: "B01",
      intent: "从清明立春固定在公历几号而非农历初几抛出日常反常",
      sourceIds: ["S2", "S4"],
      visual: "手卷舒展，乌丝栏竖排从右向左书写「清明何以认公历」，随后浓墨落滴晕散旧误区",
      narration: ["为什么清明和冬至，几乎年年都在公历那两天？", "不少人以为二十四节气跟着农历走，", "可真去翻月历，它的农历日子却年年乱跑。"],
    },
    {
      id: "B02",
      intent: "拆解阴历按月相圆缺算一年只有三百五十四天，慢了太阳十一天",
      sourceIds: ["S2", "S4"],
      visual: "长卷横移至中前段，青墨环绘出朔望月圆缺与太阳年之间十一日的空缺",
      narration: ["因为农历的月份按月亮圆缺来算，", "十二个朔望月总共只有三百五十四天；", "而庄稼发芽、寒暑交替只听太阳的，", "月亮走完十二圈，比太阳年整整慢了十一天。"],
    },
    {
      id: "B03",
      intent: "引出中国古代农耕必须追赶太阳直射点的真实需求",
      sourceIds: ["S2"],
      visual: "手卷再左移，干笔飞白拉出南北日影标尺与「春生夏长秋收冬藏」四象",
      narration: ["如果硬靠月亮日期安排农时，", "不出几年，正月就要穿着短袖过年；", "古人必须另找一把贴合四季的精准尺子。"],
    },
    {
      id: "B04",
      intent: "揭示黄道三百六十度每十五度立一节气的纯粹太阳历原理",
      sourceIds: ["S2", "S3"],
      visual: "飞白长笔划出黄道三百六十度圆环，十五度一格逐格生长并带吸墨扩散边",
      narration: ["于是古人仰头盯死太阳走过的黄道，", "把三百六十度周天均分成二十四格，", "太阳每前进十五度，就定下一个节气。"],
    },
    {
      id: "B05",
      intent: "阐明节气反充农历置闰标尺成就阴阳合历并用朱砂印定论",
      sourceIds: ["S1", "S2", "S4"],
      visual: "长卷尾端横书「阴阳合历」并连落两枚朱砂方印「阳历定气」「无中置闰」",
      narration: ["所以二十四节气骨子里是纯粹的太阳历；", "古人反用它做标尺给农历安插闰月，", "才合出了兼顾日月的阴阳合历。"],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1428,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 112,
      text: "为什么清明和冬至，几乎年年都在公历那两天？",
      subs: [
        {from: 27, to: 112, text: "为什么清明和冬至，几乎年年都在公历那两天？", chars: [29, 33, 37, 39, 43, 47, 50, 53, 53, 68, 72, 75, 79, 83, 87, 90, 93, 98, 100, 104, 104]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 127,
      to: 186,
      text: "不少人以为二十四节气跟着农历走，",
      subs: [
        {from: 127, to: 186, text: "不少人以为二十四节气跟着农历走，", chars: [127, 132, 136, 139, 143, 146, 150, 153, 157, 160, 165, 168, 171, 175, 178, 178]},
      ],
    },
    {
      id: "S03",
      beatId: "B01",
      from: 192,
      to: 269,
      text: "可真去翻月历，它的农历日子却年年乱跑。",
      subs: [
        {from: 192, to: 269, text: "可真去翻月历，它的农历日子却年年乱跑。", chars: [193, 196, 201, 205, 210, 215, 215, 225, 228, 230, 235, 238, 241, 245, 248, 252, 257, 260, 260]},
      ],
    },
    {
      id: "S04",
      beatId: "B02",
      from: 294,
      to: 361,
      text: "因为农历的月份按月亮圆缺来算，",
      subs: [
        {from: 294, to: 361, text: "因为农历的月份按月亮圆缺来算，", chars: [296, 299, 301, 306, 310, 312, 317, 321, 333, 337, 341, 345, 351, 354, 354]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 367,
      to: 445,
      text: "十二个朔望月总共只有三百五十四天；",
      subs: [
        {from: 367, to: 445, text: "十二个朔望月总共只有三百五十四天；", chars: [368, 374, 377, 379, 384, 387, 393, 403, 409, 413, 417, 422, 427, 431, 434, 439, 439]},
      ],
    },
    {
      id: "S06",
      beatId: "B02",
      from: 451,
      to: 535,
      text: "而庄稼发芽、寒暑交替只听太阳的，",
      subs: [
        {from: 451, to: 535, text: "而庄稼发芽、寒暑交替只听太阳的，", chars: [451, 456, 460, 466, 470, 470, 480, 488, 495, 500, 506, 516, 519, 525, 529, 529]},
      ],
    },
    {
      id: "S07",
      beatId: "B02",
      from: 541,
      to: 641,
      text: "月亮走完十二圈，比太阳年整整慢了十一天。",
      subs: [
        {from: 541, to: 641, text: "月亮走完十二圈，比太阳年整整慢了十一天。", chars: [542, 546, 550, 553, 557, 561, 564, 564, 573, 580, 585, 588, 595, 611, 619, 624, 626, 631, 635, 635]},
      ],
    },
    {
      id: "S08",
      beatId: "B03",
      from: 666,
      to: 714,
      text: "如果硬靠月亮日期安排农时，",
      subs: [
        {from: 666, to: 714, text: "如果硬靠月亮日期安排农时，", chars: [667, 671, 673, 676, 681, 684, 687, 691, 695, 697, 701, 705, 705]},
      ],
    },
    {
      id: "S09",
      beatId: "B03",
      from: 720,
      to: 786,
      text: "不出几年，正月就要穿着短袖过年；",
      subs: [
        {from: 720, to: 786, text: "不出几年，正月就要穿着短袖过年；", chars: [720, 724, 728, 732, 732, 748, 752, 757, 760, 761, 765, 768, 772, 775, 780, 780]},
      ],
    },
    {
      id: "S10",
      beatId: "B03",
      from: 792,
      to: 856,
      text: "古人必须另找一把贴合四季的精准尺子。",
      subs: [
        {from: 792, to: 856, text: "古人必须另找一把贴合四季的精准尺子。", chars: [792, 797, 800, 804, 807, 810, 814, 817, 820, 824, 827, 831, 835, 837, 840, 845, 850, 850]},
      ],
    },
    {
      id: "S11",
      beatId: "B04",
      from: 881,
      to: 965,
      text: "于是古人仰头盯死太阳走过的黄道，",
      subs: [
        {from: 881, to: 965, text: "于是古人仰头盯死太阳走过的黄道，", chars: [883, 887, 893, 906, 909, 915, 921, 927, 935, 939, 942, 948, 951, 953, 958, 958]},
      ],
    },
    {
      id: "S12",
      beatId: "B04",
      from: 971,
      to: 1050,
      text: "把三百六十度周天均分成二十四格，",
      subs: [
        {from: 971, to: 1050, text: "把三百六十度周天均分成二十四格，", chars: [971, 977, 982, 986, 991, 994, 997, 1002, 1007, 1020, 1024, 1030, 1034, 1037, 1043, 1043]},
      ],
    },
    {
      id: "S13",
      beatId: "B04",
      from: 1056,
      to: 1127,
      text: "太阳每前进十五度，就定下一个节气。",
      subs: [
        {from: 1056, to: 1127, text: "太阳每前进十五度，就定下一个节气。", chars: [1058, 1061, 1064, 1069, 1073, 1078, 1082, 1087, 1087, 1096, 1101, 1105, 1109, 1112, 1115, 1119, 1119]},
      ],
    },
    {
      id: "S14",
      beatId: "B05",
      from: 1152,
      to: 1231,
      text: "所以二十四节气骨子里是纯粹的太阳历；",
      subs: [
        {from: 1152, to: 1231, text: "所以二十四节气骨子里是纯粹的太阳历；", chars: [1154, 1159, 1162, 1167, 1170, 1173, 1178, 1184, 1195, 1199, 1202, 1205, 1210, 1214, 1217, 1222, 1225, 1225]},
      ],
    },
    {
      id: "S15",
      beatId: "B05",
      from: 1237,
      to: 1311,
      text: "古人反用它做标尺给农历安插闰月，",
      subs: [
        {from: 1237, to: 1311, text: "古人反用它做标尺给农历安插闰月，", chars: [1237, 1242, 1245, 1251, 1254, 1257, 1261, 1266, 1273, 1285, 1288, 1292, 1295, 1300, 1304, 1304]},
      ],
    },
    {
      id: "S16",
      beatId: "B05",
      from: 1317,
      to: 1374,
      text: "才合出了兼顾日月的阴阳合历。",
      subs: [
        {from: 1317, to: 1374, text: "才合出了兼顾日月的阴阳合历。", chars: [1317, 1322, 1327, 1332, 1334, 1339, 1344, 1349, 1353, 1355, 1360, 1363, 1369, 1369]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "从清明立春固定在公历几号而非农历初几抛出日常反常", from: 1, to: 281, sentenceStartIdx: 0, sentenceCount: 3},
    {id: "B02", intent: "拆解阴历按月相圆缺算一年只有三百五十四天，慢了太阳十一天", from: 282, to: 653, sentenceStartIdx: 3, sentenceCount: 4},
    {id: "B03", intent: "引出中国古代农耕必须追赶太阳直射点的真实需求", from: 654, to: 868, sentenceStartIdx: 7, sentenceCount: 3},
    {id: "B04", intent: "揭示黄道三百六十度每十五度立一节气的纯粹太阳历原理", from: 869, to: 1139, sentenceStartIdx: 10, sentenceCount: 3},
    {id: "B05", intent: "阐明节气反充农历置闰标尺成就阴阳合历并用朱砂印定论", from: 1140, to: 1428, sentenceStartIdx: 13, sentenceCount: 3},
  ],
};

const WORLD_WIDTH = 5600;

const CAM_KEYS: CameraPathKey[] = [
  {frame: 1, cx: 850, cy: 526, zoom: 0.92, rot: -0.6, settle: 0.018},
  {frame: 70, cx: 945, cy: 502, zoom: 1.0, rot: -0.35},
  {frame: 245, cx: 1125, cy: 482, zoom: 1.13, rot: 0.55},
  {frame: 325, cx: 1850, cy: 504, zoom: 0.98, rot: -0.55},
  {frame: 625, cx: 2115, cy: 484, zoom: 1.11, rot: 0.55},
  {frame: 695, cx: 2910, cy: 504, zoom: 0.98, rot: -0.4},
  {frame: 845, cx: 3075, cy: 488, zoom: 1.09, rot: 0.4},
  {frame: 915, cx: 3915, cy: 502, zoom: 0.99, rot: -0.3},
  {frame: 1110, cx: 4055, cy: 486, zoom: 1.09, rot: 0.3},
  {frame: 1190, cx: 4680, cy: 504, zoom: 0.96, rot: -0.2},
  {frame: 1428, cx: 4835, cy: 520, zoom: 0.87, rot: 0.25},
];

function scrollCamAt(frame: number) {
  return withHandheld(cameraPath(frame, CAM_KEYS), 17, frame, {amp: 5.5, rotDeg: 0.35, freq: 0.42});
}

const GuofengDemoScene: React.FC = () => {
  const {frame} = useFilm();
  const cam = scrollCamAt(frame);
  const eclipticTicks = 24;
  const solarRaw = seg(frame, 945, 1025);
  const solarAngle = 360 * (0.76 * solarRaw + 0.24 * EASE.standard(solarRaw));
  const moonP = 0.75 * seg(frame, 332, 375) + 0.25 * EASE.standard(seg(frame, 332, 375));
  const eclipticGlow = breathe(44, frame, 0.04, 0.75);
  const gnomonShadowP = 0.78 * seg(frame, 735, 865) + 0.22 * EASE.standard(seg(frame, 735, 865));

  return (
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <XuanScrollStage cam={cam} worldWidth={WORLD_WIDTH}>
        <ScrollUnroll worldWidth={WORLD_WIDTH} openStart={1} openEnd={42}>
          {/* Subtle upper/lower classical margin rule lines (天头地脚) spanning the scroll cleanly */}
          <line x1={120} y1={96} x2={5480} y2={96} stroke={GUOFENG_COLORS.ruleLine} strokeWidth={2} opacity={0.48} />
          <line x1={120} y1={844} x2={5480} y2={844} stroke={GUOFENG_COLORS.ruleLine} strokeWidth={2} opacity={0.48} />

          {/* Clean delicate edge mist washes (opacity <= 0.12, zero muddy blotches over hero marks) */}
          <InkWashCloud x={1440} y={190} startFrame={16} endFrame={120} radius={260} tone="light" opacity={0.11} seed={109} />
          <InkWashCloud x={3460} y={200} startFrame={830} endFrame={920} radius={240} tone="light" opacity={0.11} seed={404} />

          {/* B01 (x=280..1500): Unrolling vertical-rl classical inquiry in WuSiLan columns + ink-drop misconception fade */}
          <g opacity={1 - seg(frame, 265, 290)}>
            <WuSiLanColumns x={540} y={125} colWidth={150} cols={5} height={690} opacity={0.46} startFrame={20} endFrame={120} />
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
            {/* Flowing inquiry arc bridging vertical question to '阴历?' + outer classical frame rail */}
            <InkBrushPath d="M 330 220 L 330 680" length={460} startFrame={32} endFrame={124} tone="light" strokeWidth={3.5} bleed={0.5} />
            <DryBrushConnector d="M 940 310 Q 775 260 615 365" length={360} startFrame={106} endFrame={182} tone="mid" strokeWidth={7} />
          </g>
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
          <g opacity={1 - seg(frame, 648, 658)}>
            <InkBleedRing id="b2-lunar-ring" cx={1760} cy={380} rx={155} ry={155} startFrame={308} endFrame={356} tone="mineral" />
            {/* Slow continuous orbital ring + 12 lunar month phase ticks + solar guide */}
            {frame >= 306 && (
              <g>
                <circle
                  cx={1760}
                  cy={380}
                  r={184}
                  fill="none"
                  stroke={GUOFENG_COLORS.mineralBlue}
                  strokeWidth={2.6}
                  strokeDasharray="18 14 7 12"
                  opacity={0.44 * seg(frame, 306, 336)}
                  transform={`rotate(${((frame - 306) * 0.24).toFixed(2)} 1760 380)`}
                />
                {Array.from({length: 12}, (_, mIdx) => {
                  const mp = seg(frame, 314 + mIdx * 11, 326 + mIdx * 11);
                  if (mp <= 0) return null;
                  const ang = ((mIdx / 12) * Math.PI * 2) - Math.PI / 2;
                  const bx = 1760 + Math.cos(ang) * 184;
                  const by = 380 + Math.sin(ang) * 184;
                  return (
                    <circle
                      key={mIdx}
                      cx={bx.toFixed(1)}
                      cy={by.toFixed(1)}
                      r={(5.5 * mp).toFixed(2)}
                      fill={mIdx % 3 === 0 ? GUOFENG_COLORS.vermilion : GUOFENG_COLORS.mineralBlue}
                      opacity={0.78 * mp}
                    />
                  );
                })}
                <path
                  d={`M 1970 380 L ${(1970 + 410 * seg(frame, 345, 448)).toFixed(1)} 380`}
                  stroke={GUOFENG_COLORS.ruleLine}
                  strokeWidth={3}
                  strokeDasharray="10 8"
                  opacity={0.75 * seg(frame, 345, 370)}
                />
              </g>
            )}
            {frame >= 332 ? (
              <path
                d="M 1760 270 A 110 110 0 1 1 1760 490 A 75 110 0 1 0 1760 270 Z"
                fill={GUOFENG_COLORS.mineralBlue}
                fillOpacity={0.28 * moonP}
                transform={`translate(1760 380) scale(${breathe(22, frame, 0.025, 0.7)}) translate(-1760 -380)`}
              />
            ) : null}
            <InkBrushText text="阴历 354 日" x={1760} y={595} size={66} align="center" startFrame={348} endFrame={412} tone="mineral" />

            <InkBrushPath d="M 1970 380 L 2380 380" length={420} startFrame={452} endFrame={502} tone="dense" strokeWidth={10} />
            <InkBrushText text="公转 365 日" x={2175} y={255} size={66} align="center" startFrame={468} endFrame={526} tone="dense" />
            <InkBrushText text="慢 11 日" x={2175} y={460} size={96} align="center" startFrame={540} endFrame={588} tone="vermilion" />
          </g>

          <DryBrushConnector d="M 2410 475 Q 2560 410 2700 465" length={320} startFrame={620} endFrame={668} tone="heavy" strokeWidth={9} />

          {/* B03 (x=2560..3460): Farming must follow solar declination + animated gnomon shadow scale (圭表日影) */}
          <g opacity={1 - seg(frame, 873, 883)}>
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
            {/* Animated solar gnomon shadow indicator sweeping along ruler across B03 (continuous motion past f816!) */}
            {frame >= 735 && (
              <g>
                {[0, 1, 2, 3, 4].map((idx) => {
                  const tickY = 300 + idx * 92;
                  const tickP = seg(frame, 735 + idx * 14, 755 + idx * 14);
                  return (
                    <line
                      key={idx}
                      x1={2710}
                      y1={tickY}
                      x2={2710 + (idx === 2 ? 44 : 28) * tickP}
                      y2={tickY}
                      stroke={GUOFENG_COLORS.inkHeavy}
                      strokeWidth={idx === 2 ? 4.5 : 3}
                      strokeLinecap="round"
                      opacity={0.78 * tickP}
                    />
                  );
                })}
                <line
                  x1={2710}
                  y1={280 + gnomonShadowP * 400}
                  x2={2774}
                  y2={280 + gnomonShadowP * 400}
                  stroke={GUOFENG_COLORS.vermilion}
                  strokeWidth={5}
                  strokeLinecap="round"
                />
                <circle
                  cx={2774}
                  cy={280 + gnomonShadowP * 400}
                  r={10 * breathe(77, frame, 0.14, 1.4)}
                  fill={GUOFENG_COLORS.vermilion}
                />
              </g>
            )}
            <InkBrushText text="不按月相" x={2860} y={670} size={66} align="center" startFrame={772} endFrame={816} tone="mid" />
            <InkBrushPath d="M 2730 762 L 2995 762" length={280} startFrame={812} endFrame={856} tone="vermilion" strokeWidth={6} />
          </g>

          {/* Bridge ink bloom into B04 ecliptic geometry */}
          <InkDropTransition cx={3520} cy={440} maxRadius={210} startFrame={842} endFrame={895} tone="light" seed={842} />

          {/* B04 (x=3480..4460): 360° Ecliptic Ring split every 15° */}
          <InkBleedRing id="b4-ecliptic" cx={3960} cy={430} rx={210} ry={210} startFrame={896} endFrame={950} tone="dense" />
          {frame >= 945 && (
            <g transform={`translate(3960 430) scale(${eclipticGlow})`}>
              {Array.from({length: eclipticTicks}, (_, i) => {
                const rawRev = seg(frame, 945 + i * 3, 956 + i * 3);
                const reveal = 0.78 * rawRev + 0.22 * EASE.standard(rawRev);
                const quarter = i % 6 === 0;
                return (
                  <g key={i} transform={`rotate(${i * 15})`} opacity={reveal}>
                    <path
                      d="M 0 0 V -198 A 198 198 0 0 1 51.25 -191.25 Z"
                      fill={i % 12 < 6 ? GUOFENG_COLORS.mineralBlue : GUOFENG_COLORS.vermilion}
                      fillOpacity={0.52} stroke={GUOFENG_COLORS.paper} strokeWidth={2}
                    />
                    <line x1={0} y1={quarter ? -168 : -184} x2={0} y2={-212}
                      stroke={quarter ? GUOFENG_COLORS.vermilion : GUOFENG_COLORS.inkDense}
                      strokeWidth={quarter ? 6 : 3.5} />
                  </g>
                );
              })}
              <g transform={`rotate(${solarAngle})`}>
                <path d="M 0 0 V -192" stroke={GUOFENG_COLORS.inkHeavy} strokeWidth={5} />
                <circle cy={-192} r={12 * breathe(99, frame, 0.12, 1.4)} fill={GUOFENG_COLORS.vermilion} />
              </g>
            </g>
          )}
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
  defaultAudioSrc: 'demo-audio/guofeng.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  collectHanziChars: ({manifest}) => [...manifest.texts.map((line) => line.text), '阳历定气', '无中置闰'],
  buildManifest: ({timeline, manifest}) => {
    const camAt = (f: number) => scrollCamAt(f);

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
      toFrame: 648,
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
      toFrame: 648,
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
      toFrame: 648,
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
      toFrame: 873,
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
      toFrame: 873,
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
