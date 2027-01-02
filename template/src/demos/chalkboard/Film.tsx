import React from 'react';
import {
  EASE,
  ManifestBuilder,
  SPRING,
  cameraPath,
  clamp01,
  defineFilm,
  seg,
  springTo,
  useFilm,
  withHandheld,
  type CameraPathKey,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  CHALK_COLORS,
  ChalkBox,
  ChalkBrace,
  ChalkColumnRule,
  ChalkDustBurst,
  ChalkJumpArc,
  ChalkPath,
  ChalkSubtitles,
  ChalkText,
  ChalkboardStage,
  SeamLine,
  SlidingPanel,
  TrackedAccentBox,
  WetStreak,
  WriteWipeRewrite,
  emitChalkLineEvents,
  makeHandCirclePath,
  makeHandRectPath,
} from '../../styles/chalkboard';
import {actionAt} from '../../core/narrative/action';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: "为什么 0 不能做除数",
  title: "为什么 0 不能做除数",
  mood: "knowledge",
  sources: [{"id": "S1", "title": "悖论", "url": "https://zh.wikipedia.org/wiki/%E6%82%96%E8%AE%BA"}, {"id": "S2", "title": "除法", "url": "https://zh.wikipedia.org/wiki/%E9%99%A4%E6%B3%95"}],
  beats: [
    {
      id: "B01",
      intent: "湿痕干透露出学生常见误解 6÷0 = ∞?",
      sourceIds: ["S1"],
      visual: "左上角湿抹痕干透露出田字格与淡黄粉笔写下的 6÷0=∞? 猜想",
      narration: ["6 除以 0 到底等于几？", "不少人第一反应会写无穷大，甚至零。", "今天在黑板上，我们把算式倒回去看。"],
    },
    {
      id: "B02",
      intent: "除法本质是重复减法（6÷3=2 例证）",
      sourceIds: ["S2"],
      visual: "近景白粉笔写下 6÷3=2 与 6-3-3=0 递推算式",
      narration: ["除法其实就是把被除数一轮轮往外减。", "6 除以 3，连续减两次 3 就正好归零。", "可如果换成除以 0，每次只拿走零。"],
    },
    {
      id: "B03",
      intent: "用橙色零粉笔当量尺证伪 6÷0",
      sourceIds: ["S2"],
      visual: "白粉笔基准长度 6 上，橙色零长量尺停在起点反复标刻度",
      narration: ["就像拿一把长度为零的粉笔去量一段长 6 的线。", "量一万次，起点一步也没往前挪。", "这个过程永远停不下来，商根本不存在。"],
    },
    {
      id: "B04",
      intent: "推拉板滑开，从乘法逆运算揭示代数矛盾",
      sourceIds: ["S2"],
      visual: "前板向右滑开，后板写下 a×0=6 的乘法逆运算推导",
      narration: ["拉开推拉板，从乘法反过来看更直白。", "除法是乘法的逆运算，商乘除数得等于被除数。", "如果 6 除以 0 等于商，那商乘 0 就得等于 6。"],
    },
    {
      id: "B05",
      intent: "跨板缝连线到右板，对比 0÷0 的无穷多解悖论",
      sourceIds: ["S1", "S2"],
      visual: "橙色粉笔线跨过中心木缝连向右板，写出 0÷0=? 与任意数×0=0",
      narration: ["可任何数乘以 0，结果永远只能是 0。", "要是换成 0 除以 0，麻烦又反过来了。", "任意数乘 0 都成立，答案瞬间冒出无穷多个。"],
    },
    {
      id: "B06",
      intent: "回到开场同构图擦除重写，拉出全教室广角收尾",
      sourceIds: ["S2"],
      visual: "回左板一笔擦掉淡黄 ∞?，原地写上无意义与橙色对勾，最后拉广角见全墙挂钟",
      narration: ["一边完全无解，另一边却有无数个解。", "为了守住唯一确定，数学只得把 0 拦在门外。", "所以记住，0 永远不能做除数。"],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1629,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 67,
      text: "6 除以 0 到底等于几？",
      subs: [
        {from: 27, to: 67, text: "6 除以 0 到底等于几？", chars: [28, 28, 34, 37, 37, 41, 41, 45, 51, 54, 57, 61, 61]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 82,
      to: 148,
      text: "不少人第一反应会写无穷大，甚至零。",
      subs: [
        {from: 82, to: 148, text: "不少人第一反应会写无穷大，甚至零。", chars: [82, 87, 90, 93, 98, 100, 103, 108, 112, 116, 118, 122, 122, 129, 138, 141, 141]},
      ],
    },
    {
      id: "S03",
      beatId: "B01",
      from: 157,
      to: 222,
      text: "今天在黑板上，我们把算式倒回去看。",
      subs: [
        {from: 157, to: 222, text: "今天在黑板上，我们把算式倒回去看。", chars: [157, 163, 166, 170, 173, 176, 176, 184, 191, 194, 198, 202, 205, 210, 212, 215, 215]},
      ],
    },
    {
      id: "S04",
      beatId: "B02",
      from: 247,
      to: 334,
      text: "除法其实就是把被除数一轮轮往外减。",
      subs: [
        {from: 247, to: 334, text: "除法其实就是把被除数一轮轮往外减。", chars: [265, 266, 267, 272, 275, 278, 282, 285, 288, 293, 302, 312, 316, 319, 323, 327, 327]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 343,
      to: 424,
      text: "6 除以 3，连续减两次 3 就正好归零。",
      subs: [
        {from: 343, to: 424, text: "6 除以 3，连续减两次 3 就正好归零。", chars: [343, 343, 349, 353, 353, 356, 356, 369, 374, 377, 380, 386, 386, 391, 391, 402, 405, 410, 413, 417, 417]},
      ],
    },
    {
      id: "S06",
      beatId: "B02",
      from: 433,
      to: 501,
      text: "可如果换成除以 0，每次只拿走零。",
      subs: [
        {from: 433, to: 501, text: "可如果换成除以 0，每次只拿走零。", chars: [433, 438, 441, 444, 448, 452, 458, 458, 460, 460, 472, 477, 483, 486, 489, 493, 493]},
      ],
    },
    {
      id: "S07",
      beatId: "B03",
      from: 526,
      to: 619,
      text: "就像拿一把长度为零的粉笔去量一段长 6 的线。",
      subs: [
        {from: 526, to: 619, text: "就像拿一把长度为零的粉笔去量一段长 6 的线。", chars: [528, 532, 535, 540, 543, 546, 553, 556, 560, 563, 565, 570, 575, 585, 590, 592, 596, 596, 604, 604, 609, 611, 611]},
      ],
    },
    {
      id: "S08",
      beatId: "B03",
      from: 628,
      to: 691,
      text: "量一万次，起点一步也没往前挪。",
      subs: [
        {from: 628, to: 691, text: "量一万次，起点一步也没往前挪。", chars: [628, 633, 637, 641, 641, 652, 658, 662, 667, 670, 673, 676, 679, 683, 683]},
      ],
    },
    {
      id: "S09",
      beatId: "B03",
      from: 700,
      to: 781,
      text: "这个过程永远停不下来，商根本不存在。",
      subs: [
        {from: 700, to: 781, text: "这个过程永远停不下来，商根本不存在。", chars: [702, 706, 709, 712, 717, 728, 732, 736, 738, 743, 743, 749, 758, 762, 767, 770, 775, 775]},
      ],
    },
    {
      id: "S10",
      beatId: "B04",
      from: 806,
      to: 878,
      text: "拉开推拉板，从乘法反过来看更直白。",
      subs: [
        {from: 806, to: 878, text: "拉开推拉板，从乘法反过来看更直白。", chars: [808, 811, 815, 818, 821, 821, 836, 840, 846, 849, 854, 857, 859, 864, 868, 872, 872]},
      ],
    },
    {
      id: "S11",
      beatId: "B04",
      from: 887,
      to: 978,
      text: "除法是乘法的逆运算，商乘除数得等于被除数。",
      subs: [
        {from: 887, to: 978, text: "除法是乘法的逆运算，商乘除数得等于被除数。", chars: [887, 893, 897, 901, 905, 909, 911, 915, 920, 920, 926, 935, 939, 945, 950, 957, 961, 964, 968, 973, 973]},
      ],
    },
    {
      id: "S12",
      beatId: "B04",
      from: 987,
      to: 1068,
      text: "如果 6 除以 0 等于商，那商乘 0 就得等于 6。",
      subs: [
        {from: 987, to: 1068, text: "如果 6 除以 0 等于商，那商乘 0 就得等于 6。", chars: [991, 995, 995, 999, 999, 1003, 1008, 1008, 1010, 1010, 1014, 1018, 1020, 1020, 1033, 1037, 1041, 1041, 1046, 1046, 1049, 1054, 1057, 1060, 1060, 1062, 1062]},
      ],
    },
    {
      id: "S13",
      beatId: "B05",
      from: 1093,
      to: 1163,
      text: "可任何数乘以 0，结果永远只能是 0。",
      subs: [
        {from: 1093, to: 1163, text: "可任何数乘以 0，结果永远只能是 0。", chars: [1094, 1099, 1102, 1108, 1112, 1117, 1117, 1120, 1120, 1132, 1136, 1140, 1144, 1147, 1151, 1154, 1154, 1157, 1157]},
      ],
    },
    {
      id: "S14",
      beatId: "B05",
      from: 1172,
      to: 1238,
      text: "要是换成 0 除以 0，麻烦又反过来了。",
      subs: [
        {from: 1172, to: 1238, text: "要是换成 0 除以 0，麻烦又反过来了。", chars: [1172, 1177, 1180, 1183, 1183, 1187, 1187, 1192, 1196, 1196, 1200, 1200, 1211, 1217, 1219, 1222, 1227, 1231, 1235, 1235]},
      ],
    },
    {
      id: "S15",
      beatId: "B05",
      from: 1247,
      to: 1326,
      text: "任意数乘 0 都成立，答案瞬间冒出无穷多个。",
      subs: [
        {from: 1247, to: 1326, text: "任意数乘 0 都成立，答案瞬间冒出无穷多个。", chars: [1247, 1253, 1257, 1260, 1260, 1265, 1265, 1268, 1273, 1277, 1277, 1286, 1289, 1292, 1298, 1302, 1306, 1309, 1312, 1316, 1320, 1320]},
      ],
    },
    {
      id: "S16",
      beatId: "B06",
      from: 1351,
      to: 1421,
      text: "一边完全无解，另一边却有无数个解。",
      subs: [
        {from: 1351, to: 1421, text: "一边完全无解，另一边却有无数个解。", chars: [1352, 1356, 1361, 1364, 1370, 1373, 1373, 1386, 1390, 1393, 1396, 1402, 1404, 1409, 1413, 1415, 1415]},
      ],
    },
    {
      id: "S17",
      beatId: "B06",
      from: 1430,
      to: 1509,
      text: "为了守住唯一确定，数学只得把 0 拦在门外。",
      subs: [
        {from: 1430, to: 1509, text: "为了守住唯一确定，数学只得把 0 拦在门外。", chars: [1430, 1435, 1437, 1441, 1445, 1449, 1451, 1456, 1456, 1468, 1472, 1478, 1480, 1484, 1484, 1487, 1487, 1490, 1495, 1499, 1503, 1503]},
      ],
    },
    {
      id: "S18",
      beatId: "B06",
      from: 1518,
      to: 1576,
      text: "所以记住，0 永远不能做除数。",
      subs: [
        {from: 1518, to: 1576, text: "所以记住，0 永远不能做除数。", chars: [1519, 1523, 1526, 1529, 1529, 1540, 1540, 1544, 1551, 1556, 1558, 1561, 1566, 1570, 1570]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "湿痕干透露出学生常见误解 6÷0 = ∞?", from: 1, to: 234, sentenceStartIdx: 0, sentenceCount: 3},
    {id: "B02", intent: "除法本质是重复减法（6÷3=2 例证）", from: 235, to: 513, sentenceStartIdx: 3, sentenceCount: 3},
    {id: "B03", intent: "用橙色零粉笔当量尺证伪 6÷0", from: 514, to: 793, sentenceStartIdx: 6, sentenceCount: 3},
    {id: "B04", intent: "推拉板滑开，从乘法逆运算揭示代数矛盾", from: 794, to: 1080, sentenceStartIdx: 9, sentenceCount: 3},
    {id: "B05", intent: "跨板缝连线到右板，对比 0÷0 的无穷多解悖论", from: 1081, to: 1338, sentenceStartIdx: 12, sentenceCount: 3},
    {id: "B06", intent: "回到开场同构图擦除重写，拉出全教室广角收尾", from: 1339, to: 1629, sentenceStartIdx: 15, sentenceCount: 3},
  ],
};

const HOLD_END = {reverse: 254, quotient: 795, noSolution: 1100, manySolutions: 1356};
const ZERO_TICKS = [588, 605, 622, 639, 656, 673];
const EACH_ZERO_Y = 670;

const CAM_KEYS: CameraPathKey[] = [
  {frame: 1, cx: 485, cy: 330, zoom: 2.3},
  {frame: 60, cx: 515, cy: 340, zoom: 2.1},
  {frame: 110, cx: 660, cy: 372, zoom: 1.62},
  {frame: 185, cx: 795, cy: 425, zoom: 1.28},
  {frame: HOLD_END.reverse, cx: 742, cy: 448, zoom: 1.33, hold: true, settle: 0.02},
  {frame: 292, cx: 1712, cy: 495, zoom: 1.42},
  {frame: 445, cx: 1720, cy: 512, zoom: 1.44, hold: true, settle: 0.02},
  {frame: 545, cx: 1410, cy: 1035, zoom: 1.26},
  {frame: 710, cx: 1425, cy: 1052, zoom: 1.22},
  {frame: HOLD_END.quotient, cx: 1440, cy: 1066, zoom: 1.26, hold: true, settle: 0.02},
  {frame: 842, cx: 1090, cy: 525, zoom: 1.09},
  {frame: 896, cx: 940, cy: 445, zoom: 1.24},
  {frame: 970, cx: 975, cy: 465, zoom: 1.18},
  {frame: HOLD_END.noSolution, cx: 955, cy: 472, zoom: 1.21, hold: true, settle: 0.02},
  {frame: 1128, cx: 2400, cy: 625, zoom: 0.88},
  {frame: 1166, cx: 3255, cy: 490, zoom: 1.16},
  {frame: HOLD_END.manySolutions, cx: 3232, cy: 512, zoom: 1.21, hold: true, settle: 0.02},
  {frame: 1384, cx: 586, cy: 382, zoom: 1.65},
  {frame: 1506, cx: 594, cy: 392, zoom: 1.69, hold: true, settle: 0.02},
  {frame: 1600, cx: 2400, cy: 800, zoom: 0.38},
  {frame: 1629, cx: 2400, cy: 780, zoom: 0.36},
];

const chalkCamAt = (f: number) =>
  withHandheld(cameraPath(f, CAM_KEYS), 'chalk-cam', f, {amp: 5, rotDeg: 0.35, freq: 0.42});

const ChalkDemoScene: React.FC = () => {
  const {frame, width, height} = useFilm();
  const cam = chalkCamAt(frame);

  // The origin stays fixed. The chalk tip touches it, then lifts off the board.
  const tick = ZERO_TICKS.find(value => frame <= value+8);
  const tap = tick === undefined ? null : actionAt(frame,tick,'strike',{drive:4,prep:4,settle:8});
  const zeroMarkRing = makeHandCirclePath(960, 1060, 17, 17, 13);
  const zeroChalkStick = makeHandRectPath(715, 1020, 68, 22, 27);
  const frontLeftPanel = (
    <g>
      <WetStreak x={150} y={165} width={960} height={385} dryStart={6} dryEnd={58} />

      {/* B01: Structured question callout cleanly inside B01 left zone (x <= 1060) */}
      <ChalkText text="#01" x={115} y={285} size={46} startFrame={14} endFrame={44} color="second" />
      <ChalkBox x={710} y={405} width={315} height={175} startFrame={115} endFrame={152} color="second" seed={14}>
        <ChalkText text="6 / 0 = ?" x={736} y={430} size={42} startFrame={136} endFrame={160} color="second" />
        <ChalkPath d="M 736 486 L 1000 486" length={270} startFrame={150} endFrame={168} color="white" strokeWidth={3} dashed="10 8" />
        <ChalkText text="a x 0 = 6 ?" x={736} y={508} size={40} startFrame={162} endFrame={188} color="accent" />
      </ChalkBox>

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
        wrongStart={14}
        wrongEnd={86}
        wipeStart={1382}
        wipeEnd={1412}
        rewriteStart={1418}
        rewriteEnd={1478}
        wrongColor="second"
        rightColor="white"
        wrongExtras={
          <>
            <ChalkText text="或 0?" x={790} y={282} size={92} startFrame={100} endFrame={136} color="second" />
            <ChalkPath
              d="M 540 388 Q 670 398 785 376"
              length={270}
              startFrame={98}
              endFrame={138}
              color="second"
              strokeWidth={4}
              dashed="14 10"
            />
          </>
        }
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
      <ChalkPath
        d="M 610 532 Q 658 518 702 494"
        length={120}
        startFrame={195}
        endFrame={224}
        color="second"
        strokeWidth={4.5}
        dashed="14 12"
      />

      {/* B02: Repeated subtraction + right-column visual bar & jump hops (stays above y=585) */}
      <ChalkColumnRule x={1805} y1={155} y2={585} startFrame={276} endFrame={315} color="white" />
      <ChalkText text="6 ÷ 3 = 2" x={1180} y={300} size={118} startFrame={278} endFrame={320} color="white" />
      <ChalkText text="6 - 3 - 3 = 0" x={1180} y={470} size={88} startFrame={330} endFrame={390} color="white" />
      <TrackedAccentBox kind="circle" x={1698} y={468} w={80} h={96} startFrame={392} endFrame={416} seed={19} />
      <ChalkText text="每次减 0" x={1180} y={EACH_ZERO_Y} size={86} startFrame={430} endFrame={478} color="white" />

      <ChalkBox x={1845} y={155} width={455} height={430} startFrame={295} endFrame={330} color="second" seed={22}>
        <ChalkPath d="M 1890 330 L 2250 330" length={380} startFrame={315} endFrame={342} color="white" strokeWidth={5} />
        <ChalkPath d="M 1890 312 L 1890 348 M 2070 312 L 2070 348 M 2250 312 L 2250 348" length={120} startFrame={328} endFrame={350} color="white" strokeWidth={4} />
        <ChalkJumpArc x1={2250} y1={308} x2={2074} y2={308} cx={2162} cy={228} startFrame={342} endFrame={370} color="second" strokeWidth={4.5} />
        <ChalkJumpArc x1={2066} y1={308} x2={1894} y2={308} cx={1980} cy={228} startFrame={365} endFrame={392} color="second" strokeWidth={4.5} />
        <ChalkText text="-3" x={2162} y={194} size={38} align="center" startFrame={348} endFrame={368} color="second" />
        <ChalkText text="-3" x={1980} y={194} size={38} align="center" startFrame={370} endFrame={390} color="second" />
        <ChalkText text="0" x={1890} y={362} size={36} align="center" startFrame={335} endFrame={350} color="white" />
        <ChalkText text="3" x={2070} y={362} size={36} align="center" startFrame={340} endFrame={355} color="white" />
        <ChalkText text="6" x={2250} y={362} size={36} align="center" startFrame={345} endFrame={360} color="white" />
        <ChalkText text="2 x 3 = 6" x={2070} y={462} size={50} align="center" startFrame={372} endFrame={404} color="accent" />
      </ChalkBox>

      {/* B03: Structured chalk ruler + zero self-loops + right theorem proof box */}
      <ChalkPath d="M 690 790 L 2145 790" length={1480} startFrame={490} endFrame={525} color="white" strokeWidth={3.5} dashed="18 12" />
      <ChalkText text="#03" x={695} y={855} size={52} startFrame={492} endFrame={518} color="second" />
      <ChalkText text="拿 0 去量 6" x={960} y={850} size={92} startFrame={495} endFrame={555} color="white" />

      {/* Left margin zero-length chalk stick callout */}
      <ChalkPath d={zeroChalkStick.d} length={zeroChalkStick.length} startFrame={545} endFrame={575} color="accent" strokeWidth={4.5} />
      <ChalkPath d="M 795 1031 L 915 1052" length={130} startFrame={565} endFrame={588} color="accent" strokeWidth={3.5} dashed="10 8" />
      <ChalkText text="0 x 10000" x={690} y={1118} size={36} startFrame={585} endFrame={628} color="accent" />
      <ChalkText text="= 0" x={735} y={1172} size={42} startFrame={620} endFrame={652} color="accent" />

      {/* Number line 0..6 + L=6 brace */}
      <ChalkBrace x1={960} y1={1014} x2={1728} y2={1014} depth={22} startFrame={554} endFrame={586} color="second" />
      <ChalkText text="L = 6" x={1344} y={952} size={38} align="center" startFrame={566} endFrame={592} color="second" />
      <ChalkPath d="M 960 1060 L 1728 1060" length={780} startFrame={545} endFrame={584} color="white" strokeWidth={5} />
      {Array.from({length: 7}, (_, i) => {
        const tStart = 556 + i * 4;
        const tx = 960 + 128 * i;
        return (
          <g key={i}>
            <ChalkPath
              d={`M ${tx} 1044 L ${tx} 1076`}
              length={36}
              startFrame={tStart}
              endFrame={tStart + 5}
              color="white"
              strokeWidth={4.5}
            />
            <ChalkText
              text={String(i)}
              x={tx}
              y={1094}
              size={32}
              align="center"
              startFrame={tStart + 2}
              endFrame={tStart + 14}
              color={i === 0 ? 'accent' : 'second'}
            />
          </g>
        );
      })}
      {/* Hand-sketched powdery orange zero origin + clean wide curving chalk self-loop arrow */}
      <g>
        <ChalkPath d="M 960 1036 L 960 1082" length={52} startFrame={570} endFrame={586} color="accent" strokeWidth={6.5} />
        <ChalkPath d={zeroMarkRing.d} length={zeroMarkRing.length} startFrame={576} endFrame={596} color="accent" strokeWidth={3.8} />
      </g>
      <ChalkPath
        d="M 944 1034 C 874 946, 1046 946, 976 1032 M 964 1016 L 976 1032 L 994 1022"
        length={290}
        startFrame={586}
        endFrame={624}
        color="accent"
        strokeWidth={4.5}
      />
      <ChalkPath
        d="M 936 1030 C 850 916, 1070 916, 988 1026"
        length={320}
        startFrame={616}
        endFrame={652}
        color="second"
        strokeWidth={3}
        dashed="10 10"
      />
      <ChalkText text="+0" x={1030} y={962} size={38} startFrame={596} endFrame={620} color="accent" />
      {tap && tap.dt >= -8 && <g opacity={Math.max(0,Math.min(1,(tap.dt+8)/3,(8-tap.dt)/5))}
        transform={`translate(960 1060) rotate(${-38-7*tap.windup+6*tap.recoil}) translate(${54*(1-tap.pose)+36*(1-tap.impulse)*Number(tap.dt>0)} 0)`}>
        <path d="M0 -7 L14 -12 L103 -12 L106 11 L15 12 L0 6 Z" fill="#efddba" stroke="#332d24" strokeWidth={3}/>
        <path d="M14 -8 L99 -8 M6 3 L22 8" stroke="#fff6e6" strokeWidth={3} />
      </g>}
      {ZERO_TICKS.map((tick) => (
        <ChalkDustBurst
          key={tick}
          x={960}
          y={1060}
          startFrame={tick}
          endFrame={tick + 14}
          mode="impact"
          radius={56}
          color="accent"
          seed={tick}
        />
      ))}
      <ChalkText text="步长=0" x={960} y={1145} size={78} startFrame={628} endFrame={675} color="white" />
      <ChalkText text="无商!" x={1440} y={1140} size={88} startFrame={705} endFrame={750} color="white" />

      {/* Right theorem proof box filling B03 right half cleanly */}
      <ChalkColumnRule x={1765} y1={812} y2={1255} startFrame={522} endFrame={555} color="white" />
      <ChalkBox x={1795} y={822} width={360} height={420} startFrame={536} endFrame={574} color="second" seed={63}>
        <ChalkText text="6 - 0 = 6" x={1832} y={862} size={44} startFrame={584} endFrame={614} color="white" />
        <ChalkText text="6 - 0 - 0 = 6" x={1832} y={934} size={40} startFrame={610} endFrame={640} color="white" />
        <ChalkText text="... x 10000" x={1832} y={1006} size={38} startFrame={636} endFrame={664} color="second" />
        <ChalkPath d="M 1830 1074 L 2120 1074" length={300} startFrame={652} endFrame={670} color="second" strokeWidth={3.5} dashed="12 8" />
        <ChalkText text="6" x={1888} y={1112} size={62} startFrame={658} endFrame={672} color="accent" />
        {/* Hand-sketched not-equal symbol (≠) */}
        <ChalkPath d="M 1954 1134 L 2002 1134 M 1954 1154 L 2002 1154 M 1992 1118 L 1964 1170" length={170} startFrame={662} endFrame={676} color="accent" strokeWidth={5} />
        <ChalkText text="0" x={2026} y={1112} size={62} startFrame={664} endFrame={678} color="accent" />
        <ChalkPath d="M 1882 1192 L 2070 1192 M 1882 1204 L 2070 1204" length={390} startFrame={668} endFrame={682} color="accent" strokeWidth={3.5} />
      </ChalkBox>
    </g>
  );

  const backBoard = (
    <g>
      <ChalkText text="乘法逆运算" x={540} y={145} size={82} startFrame={806} endFrame={858} color="white" />
      <ChalkPath d="M 530 250 L 1460 250" length={940} startFrame={808} endFrame={842} color="white" strokeWidth={5} />
      <ChalkText text="a × 0 = 6" x={540} y={310} size={160} startFrame={872} endFrame={944} color="white" />
      <TrackedAccentBox kind="circle" x={901} y={312} w={124} h={162} startFrame={958} endFrame={990} seed={42} />
      <ChalkText text="无解!" x={640} y={555} size={130} startFrame={1008} endFrame={1055} color="white" />

      {/* Right algebraic contradiction proof box */}
      <ChalkColumnRule x={1365} y1={255} y2={695} startFrame={865} endFrame={905} color="white" />
      <ChalkBox x={1395} y={265} width={355} height={410} startFrame={880} endFrame={918} color="second" seed={88}>
        <ChalkText text="a x 0 = 0" x={1428} y={315} size={48} startFrame={915} endFrame={948} color="white" />
        <ChalkPath d="M 1428 400 L 1715 400" length={300} startFrame={945} endFrame={968} color="second" strokeWidth={3.5} dashed="10 8" />
        <ChalkText text="0" x={1495} y={445} size={66} startFrame={958} endFrame={982} color="accent" />
        <ChalkPath d="M 1554 472 L 1600 472 M 1554 492 L 1600 492 M 1590 456 L 1564 508" length={170} startFrame={966} endFrame={990} color="accent" strokeWidth={5} />
        <ChalkText text="6" x={1622} y={445} size={66} startFrame={972} endFrame={995} color="accent" />
        <ChalkPath d="M 1475 568 L 1680 606 M 1680 568 L 1475 606" length={450} startFrame={988} endFrame={1012} color="accent" strokeWidth={5.5} />
      </ChalkBox>
    </g>
  );

  const slideDistance = (1 - EASE.glide(seg(frame, HOLD_END.manySolutions + 1, 1382))) * -2390;

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden'}}>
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
          <ChalkPath d="M 3100 355 L 3100 415" length={80} startFrame={1146} endFrame={1168} color="second" strokeWidth={4.5} />
          <ChalkText text="0 ÷ 0 = ?" x={2820} y={435} size={146} startFrame={1162} endFrame={1218} color="white" />
          <TrackedAccentBox kind="circle" x={2812} y={432} w={106} h={150} startFrame={1220} endFrame={1242} seed={73} />
          <ChalkText text="无穷多解!" x={2820} y={665} size={108} startFrame={1245} endFrame={1298} color="white" />
          <ChalkPath
            d="M 2780 815 L 3680 815"
            length={920}
            startFrame={1298}
            endFrame={1322}
            color="white"
            strokeWidth={6}
          />
          <ChalkColumnRule x={3515} y1={225} y2={760} startFrame={1155} endFrame={1195} color="white" />
          <ChalkBox x={3550} y={230} width={440} height={515} startFrame={1165} endFrame={1196} color="second" seed={94}>
            <ChalkText text="1 x 0 = 0" x={3595} y={272} size={46} startFrame={1185} endFrame={1208} color="white" />
            <ChalkText text="2 x 0 = 0" x={3595} y={356} size={46} startFrame={1200} endFrame={1224} color="white" />
            <ChalkText text="7 x 0 = 0" x={3595} y={440} size={46} startFrame={1216} endFrame={1240} color="second" />
            <ChalkText text="99 x 0 = 0" x={3595} y={524} size={46} startFrame={1230} endFrame={1254} color="accent" />
            <ChalkText text="..." x={3740} y={605} size={50} startFrame={1248} endFrame={1268} color="white" />
          </ChalkBox>
        </g>

        {/* Native move 4: Continuous seam line drawn from back board across x=2400 seam to right panel */}
        <SeamLine
          x1={1470}
          y1={224}
          cx={2240}
          cy={120}
          x2={2760}
          y2={470}
          startFrame={1102}
          endFrame={1160}
          color="accent"
        />
      </ChalkboardStage>

      <ChalkSubtitles highlights={[{text: '0', role: 'A'}, {text: '起点', role: 'B'}]} emphasis={['除法', '乘法的逆运算', '无解', '无穷多', '一万次']} />
    </div>
  );
};

// SlidingPanel handles open and close deterministically via slideDistance.

export const {Root} = defineFilm({
  style: 'chalkboard',
  slug: 'demo-chalkboard',
  defaultAudioSrc: 'demo-audio/chalkboard.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  collectHanziChars: ({manifest}) => manifest.texts.map((line) => line.text),
  buildManifest: ({timeline, manifest, width, height}) => {
    const camAt = (f: number) => chalkCamAt(f);
    manifest.event({frame: 12, type: 'bell', gain: 0.35, duration: 0.9});

    emitChalkLineEvents(manifest, {
      id: 'wrong-claim',
      text: '6÷0 = ∞?',
      x: 230,
      y: 270,
      size: 114,
      startFrame: 14,
      endFrame: 86,
      toFrame: 1380,
      cam: camAt(120),
      screenWidth: width,
      screenHeight: height,
    });
    emitChalkLineEvents(manifest, {
      id: 'wrong-claim-2',
      text: '或 0?',
      x: 790,
      y: 282,
      size: 92,
      startFrame: 100,
      endFrame: 136,
      toFrame: 1380,
      cam: camAt(140),
      screenWidth: width,
      screenHeight: height,
    });
    emitChalkLineEvents(manifest, {
      id: 'sub-head',
      text: '倒推看看',
      x: 240,
      y: 495,
      size: 86,
      startFrame: 148,
      endFrame: 198,
      toFrame: HOLD_END.reverse,
      cam: camAt(198),
      screenWidth: width,
      screenHeight: height,
    });
    emitChalkLineEvents(manifest, {
      id: 'div-6-3',
      text: '6 ÷ 3 = 2',
      x: 1180,
      y: 300,
      size: 118,
      startFrame: 278,
      endFrame: 320,
      toFrame: 790,
      cam: camAt(320),
      screenWidth: width,
      screenHeight: height,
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
      screenWidth: width,
      screenHeight: height,
    });
    emitChalkLineEvents(manifest, {
      id: 'each-0',
      text: '每次减 0',
      x: 1180,
      y: EACH_ZERO_Y,
      size: 86,
      startFrame: 430,
      endFrame: 478,
      toFrame: 790,
      cam: camAt(490),
      screenWidth: width,
      screenHeight: height,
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
      screenWidth: width,
      screenHeight: height,
    });
    for (const frame of ZERO_TICKS) {
      manifest.event({frame, type: 'chalk_tick', gain: 0.5, duration: 0.05, pan: -0.2});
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
      screenWidth: width,
      screenHeight: height,
    });
    emitChalkLineEvents(manifest, {
      id: 'no-quotient',
      text: '无商!',
      x: 1440,
      y: 1140,
      size: 88,
      startFrame: 705,
      endFrame: 750,
      toFrame: HOLD_END.quotient,
      cam: camAt(760),
      screenWidth: width,
      screenHeight: height,
    });

    manifest.event({frame: 798, type: 'panel_slide', gain: 0.75, duration: 1.1, pan: -0.2});
    emitChalkLineEvents(manifest, {
      id: 'back-title',
      text: '乘法逆运算',
      x: 540,
      y: 145,
      size: 82,
      startFrame: 806,
      endFrame: 858,
      toFrame: 1150,
      cam: camAt(850),
      screenWidth: width,
      screenHeight: height,
    });
    emitChalkLineEvents(manifest, {
      id: 'back-eq',
      text: 'a × 0 = 6',
      x: 540,
      y: 310,
      size: 160,
      startFrame: 872,
      endFrame: 944,
      toFrame: 1150,
      cam: camAt(950),
      screenWidth: width,
      screenHeight: height,
    });
    emitChalkLineEvents(manifest, {
      id: 'back-none',
      text: '无解!',
      x: 640,
      y: 555,
      size: 130,
      startFrame: 1010,
      endFrame: 1055,
      toFrame: HOLD_END.noSolution,
      cam: camAt(1065),
      screenWidth: width,
      screenHeight: height,
    });

    manifest.event({frame: 1102, type: 'chalk_stroke', gain: 0.8, duration: 0.8, pan: 0.1});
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
      screenWidth: width,
      screenHeight: height,
    });
    emitChalkLineEvents(manifest, {
      id: 'right-0div0',
      text: '0 ÷ 0 = ?',
      x: 2820,
      y: 435,
      size: 146,
      startFrame: 1162,
      endFrame: 1218,
      toFrame: 1365,
      cam: camAt(1260),
      screenWidth: width,
      screenHeight: height,
    });
    emitChalkLineEvents(manifest, {
      id: 'right-inf',
      text: '无穷多解!',
      x: 2820,
      y: 665,
      size: 108,
      startFrame: 1245,
      endFrame: 1298,
      toFrame: HOLD_END.manySolutions,
      cam: camAt(1310),
      screenWidth: width,
      screenHeight: height,
    });

    manifest.event({frame: HOLD_END.manySolutions + 1, type: 'panel_slide', gain: 0.7, duration: 0.9, pan: 0.2});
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
      screenWidth: width,
      screenHeight: height,
    });
    manifest.event({frame: 1580, type: 'bell', gain: 0.3, duration: 1.0});
  },
  Component: ChalkDemoScene,
});
