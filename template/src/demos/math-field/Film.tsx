import React from 'react';
import {
  FONT_SANS,
  cameraPath,
  clamp01,
  defineFilm,
  easeInOutCubic,
  easeOutCubic,
  followChain,
  seg,
  shutterSamples,
  smooth,
  springStep,
  SPRING,
  stagger,
  useFilm,
  type BuildManifestContext,
  type CameraPathKey,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  DeformingGrid,
  FormulaMorph,
  MATH_COLORS,
  MATH_FONT,
  MathFieldStage,
  MathSubtitles,
  VectorFieldPlot,
  WaveDistribution,
  emitMathMoveEvent,
  emitMathTextEvents,
  type FormulaStep,
  type Harmonic,
  type VectorField,
} from '../../styles/math-field';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "傅里叶变换的直觉：任何复杂波形如何拆成旋转的圆",
  "title": "把波形拆成旋转的圆",
  "mood": "tech",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "让一条难以描述的波形和一个极简单的圆相遇",
      "visual": "黑蓝坐标中一条金色碎浪掠过，急停后镜头横移，露出左侧旋转的青色圆点。",
      "sourceIds": [],
      "narration": [
        "这条弯弯绕绕的波形，能用几个转圈的点画出来吗？",
        "先把目光挪到左边，盯住圆周上这一点。",
        "它匀速绕圈，我们只记下它每一刻的高度。"
      ]
    },
    {
      "id": "B02",
      "intent": "用圆周运动的投影建立基本波形",
      "visual": "一根横向虚线连接圆端和时间轴动点，展开一条正弦波，换第二个不同半径和转速的圆。",
      "sourceIds": [],
      "narration": [
        "横轴记时间，纵轴记高度，点就画出一条正弦波。",
        "圆越大，波的起伏越高，转得越快，波峰越密。",
        "把起点转过一个角度，波峰出现的时刻也会挪动。"
      ]
    },
    {
      "id": "B03",
      "intent": "把投影叠加成一个有明显细节的合成波形",
      "visual": "第二个圆扣在第一根半径的末端，小圈转得更快，最后一个端点和右侧的波形保持同高。",
      "sourceIds": [],
      "narration": [
        "再把第二个圆的圆心，钉在第一个点上。",
        "最后那个点的高度，就是两次起伏加在一起。",
        "接上更多大小各异的小圆，尖峰和细纹就接连冒出来。"
      ]
    },
    {
      "id": "B04",
      "intent": "用反向旋转与平均解释怎么找到单个频率",
      "visual": "网格反向旋转，失配转速的样本绕原点散开，匹配转速的部分聚到偏心位置。",
      "sourceIds": [],
      "narration": [
        "要从波里找回这些圆，可以试着反向旋转。",
        "在完整的周期里，转速不合的分量向各处转散。",
        "把这些位置取平均，只有转速对上的分量留下来。"
      ]
    },
    {
      "id": "B05",
      "intent": "让合成回到开场，并点出周期波与短声的区别",
      "visual": "离散频率竖线复原开场的波形，镜头拉远后旁边展开一段短声和它的连续频谱。",
      "sourceIds": [],
      "narration": [
        "逐个换转速，就能量出每个圆的大小和起点。",
        "重复的波用一列频率，孤立的短声可以铺成连续频谱。",
        "开头那条乱线还在，只是现在你看得见里面的转动。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1591,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 113,
      text: "这条弯弯绕绕的波形，能用几个转圈的点画出来吗？",
      subs: [
        {from: 27, to: 113, text: "这条弯弯绕绕的波形，能用几个转圈的点画出来吗？", chars: [29, 32, 36, 40, 44, 48, 51, 53, 58, 58, 72, 75, 79, 82, 84, 88, 92, 94, 99, 102, 107, 109, 109]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 129,
      to: 197,
      text: "先把目光挪到左边，盯住圆周上这一点。",
      subs: [
        {from: 129, to: 197, text: "先把目光挪到左边，盯住圆周上这一点。", chars: [130, 135, 138, 142, 146, 149, 153, 157, 157, 166, 172, 175, 178, 183, 186, 190, 192, 192]},
      ],
    },
    {
      id: "S03",
      beatId: "B01",
      from: 206,
      to: 274,
      text: "它匀速绕圈，我们只记下它每一刻的高度。",
      subs: [
        {from: 206, to: 274, text: "它匀速绕圈，我们只记下它每一刻的高度。", chars: [207, 211, 216, 219, 222, 222, 230, 237, 239, 243, 247, 250, 253, 257, 259, 262, 264, 269, 269]},
      ],
    },
    {
      id: "S04",
      beatId: "B02",
      from: 315,
      to: 407,
      text: "横轴记时间，纵轴记高度，点就画出一条正弦波。",
      subs: [
        {from: 315, to: 407, text: "横轴记时间，纵轴记高度，点就画出一条正弦波。", chars: [317, 321, 326, 330, 333, 333, 346, 350, 355, 358, 362, 362, 369, 375, 379, 382, 385, 388, 391, 395, 399, 399]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 416,
      to: 505,
      text: "圆越大，波的起伏越高，转得越快，波峰越密。",
      subs: [
        {from: 416, to: 505, text: "圆越大，波的起伏越高，转得越快，波峰越密。", chars: [416, 421, 425, 425, 436, 439, 442, 446, 449, 454, 454, 462, 469, 471, 475, 475, 488, 491, 494, 499, 499]},
      ],
    },
    {
      id: "S06",
      beatId: "B02",
      from: 514,
      to: 604,
      text: "把起点转过一个角度，波峰出现的时刻也会挪动。",
      subs: [
        {from: 514, to: 604, text: "把起点转过一个角度，波峰出现的时刻也会挪动。", chars: [514, 519, 523, 527, 531, 534, 537, 539, 543, 543, 554, 557, 560, 565, 568, 570, 574, 579, 592, 595, 599, 599]},
      ],
    },
    {
      id: "S07",
      beatId: "B03",
      from: 629,
      to: 699,
      text: "再把第二个圆的圆心，钉在第一个点上。",
      subs: [
        {from: 629, to: 699, text: "再把第二个圆的圆心，钉在第一个点上。", chars: [631, 634, 639, 642, 644, 647, 651, 653, 657, 657, 672, 677, 680, 685, 686, 689, 692, 692]},
      ],
    },
    {
      id: "S08",
      beatId: "B03",
      from: 708,
      to: 790,
      text: "最后那个点的高度，就是两次起伏加在一起。",
      subs: [
        {from: 708, to: 790, text: "最后那个点的高度，就是两次起伏加在一起。", chars: [708, 714, 719, 721, 723, 726, 730, 734, 734, 748, 751, 753, 759, 763, 769, 773, 777, 780, 783, 783]},
      ],
    },
    {
      id: "S09",
      beatId: "B03",
      from: 799,
      to: 905,
      text: "接上更多大小各异的小圆，尖峰和细纹就接连冒出来。",
      subs: [
        {from: 799, to: 905, text: "接上更多大小各异的小圆，尖峰和细纹就接连冒出来。", chars: [801, 804, 809, 814, 818, 822, 827, 831, 835, 837, 841, 841, 852, 858, 862, 867, 871, 874, 885, 890, 893, 898, 901, 901]},
      ],
    },
    {
      id: "S10",
      beatId: "B04",
      from: 933,
      to: 1009,
      text: "要从波里找回这些圆，可以试着反向旋转。",
      subs: [
        {from: 933, to: 1009, text: "要从波里找回这些圆，可以试着反向旋转。", chars: [935, 938, 943, 947, 951, 954, 957, 961, 964, 964, 972, 979, 981, 986, 989, 994, 998, 1003, 1003]},
      ],
    },
    {
      id: "S11",
      beatId: "B04",
      from: 1018,
      to: 1121,
      text: "在完整的周期里，转速不合的分量向各处转散。",
      subs: [
        {from: 1018, to: 1121, text: "在完整的周期里，转速不合的分量向各处转散。", chars: [1018, 1024, 1028, 1034, 1036, 1041, 1045, 1045, 1054, 1062, 1068, 1073, 1077, 1079, 1084, 1088, 1099, 1106, 1111, 1114, 1114]},
      ],
    },
    {
      id: "S12",
      beatId: "B04",
      from: 1130,
      to: 1221,
      text: "把这些位置取平均，只有转速对上的分量留下来。",
      subs: [
        {from: 1130, to: 1221, text: "把这些位置取平均，只有转速对上的分量留下来。", chars: [1130, 1135, 1139, 1143, 1146, 1150, 1153, 1157, 1157, 1170, 1173, 1176, 1183, 1189, 1193, 1197, 1200, 1204, 1208, 1212, 1216, 1216]},
      ],
    },
    {
      id: "S13",
      beatId: "B05",
      from: 1246,
      to: 1327,
      text: "逐个换转速，就能量出每个圆的大小和起点。",
      subs: [
        {from: 1246, to: 1327, text: "逐个换转速，就能量出每个圆的大小和起点。", chars: [1247, 1252, 1255, 1259, 1265, 1265, 1276, 1281, 1284, 1287, 1292, 1295, 1297, 1301, 1303, 1307, 1313, 1316, 1321, 1321]},
      ],
    },
    {
      id: "S14",
      beatId: "B05",
      from: 1336,
      to: 1445,
      text: "重复的波用一列频率，孤立的短声可以铺成连续频谱。",
      subs: [
        {from: 1336, to: 1445, text: "重复的波用一列频率，孤立的短声可以铺成连续频谱。", chars: [1336, 1342, 1347, 1349, 1360, 1365, 1370, 1373, 1377, 1377, 1384, 1391, 1394, 1398, 1401, 1408, 1417, 1419, 1423, 1427, 1431, 1434, 1438, 1438]},
      ],
    },
    {
      id: "S15",
      beatId: "B05",
      from: 1454,
      to: 1537,
      text: "开头那条乱线还在，只是现在你看得见里面的转动。",
      subs: [
        {from: 1454, to: 1537, text: "开头那条乱线还在，只是现在你看得见里面的转动。", chars: [1455, 1460, 1463, 1465, 1470, 1473, 1478, 1482, 1482, 1488, 1496, 1499, 1503, 1506, 1509, 1513, 1515, 1518, 1523, 1525, 1527, 1531, 1531]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "让一条难以描述的波形和一个极简单的圆相遇", from: 1, to: 302, sentenceStartIdx: 0, sentenceCount: 3},
    {id: "B02", intent: "用圆周运动的投影建立基本波形", from: 303, to: 616, sentenceStartIdx: 3, sentenceCount: 3},
    {id: "B03", intent: "把投影叠加成一个有明显细节的合成波形", from: 617, to: 920, sentenceStartIdx: 6, sentenceCount: 3},
    {id: "B04", intent: "用反向旋转与平均解释怎么找到单个频率", from: 921, to: 1233, sentenceStartIdx: 9, sentenceCount: 3},
    {id: "B05", intent: "让合成回到开场，并点出周期波与短声的区别", from: 1234, to: 1591, sentenceStartIdx: 12, sentenceCount: 3},
  ],
  beatGrid: {
    track: "staring-at-the-night-sky-168.mp3",
    bpm: 117.45,
    reliable: true,
    beats_s: [0.1625, 0.6966, 1.2307, 1.7647, 2.2523, 2.7632, 3.274, 3.7849, 4.2725, 4.7833, 5.2941, 5.805, 6.339, 6.8499, 7.3375, 7.8483, 8.3592, 8.8468, 9.3576, 9.8917, 10.4258, 10.9366, 11.4474, 11.9583, 12.4923, 13.0264, 13.5372, 14.0481, 14.5589, 15.093, 15.6502, 16.1611, 16.6719, 17.1828, 17.7168, 18.2044, 18.6921, 19.2261, 19.737, 20.2478, 20.8051, 21.3391, 21.8268, 22.3608, 22.8484, 23.3825, 23.8701, 24.381, 24.8686, 25.4026, 25.9135, 26.4243, 26.9351, 27.4692, 27.98, 28.4677, 28.9785, 29.4893, 30.0234, 30.511, 31.0219, 31.5095, 32.0203, 32.5544, 33.0652, 33.5528, 34.0405, 34.5281, 35.0389, 35.5265, 36.0374, 36.525, 37.059, 37.5699, 38.0807, 38.5916, 39.1024, 39.59, 40.1009, 40.5885, 41.1225, 41.6334, 42.1442, 42.6783, 43.1659, 43.6535, 44.1411, 44.6288, 45.0932, 45.5343, 45.9987, 46.5096, 47.0436, 47.5545, 48.0653, 48.5761, 49.087, 49.5978, 50.0854, 50.5963, 51.0607, 51.5483, 52.0824, 52.6164, 53.1969, 53.7542, 54.2418, 54.7527, 55.2635, 55.7743, 56.2852, 56.7728, 57.2604, 57.748, 58.2356, 58.7233, 59.2341, 59.7682, 60.279, 60.7898, 61.3007, 61.7883, 62.2991, 62.7868, 63.2976, 63.8084, 64.3193, 64.8069, 65.3177, 65.8286, 66.3394, 66.7806, 67.2218, 67.6862, 68.197, 68.6846, 69.1722, 69.6599, 70.1939, 70.6815, 71.1692, 71.68, 72.2141, 72.7249, 73.2357, 73.7234, 74.211, 74.7218, 75.2559, 75.7667, 76.3008, 76.8116, 77.2992, 77.8101, 78.3441, 78.8317, 79.3426, 79.8534, 80.3875, 80.8983, 81.4324, 81.9432, 82.4541, 82.9649, 83.4757, 83.9634, 84.5206, 85.0315, 85.5423, 86.0764, 86.6104, 87.1445, 87.6321, 88.1429, 88.6306, 89.1414, 89.6522, 90.1631, 90.6507, 91.1848, 91.7188, 92.2297, 92.7405, 93.2281, 93.6925, 94.1801, 94.7142, 95.225, 95.7359, 96.2467, 96.7808, 97.2916, 97.7792, 98.2901, 98.7777, 99.2653, 99.7994, 100.2638, 100.7978, 101.3087, 101.8195, 102.3303, 102.8644, 103.3752, 103.8861, 104.4201, 104.9542, 105.4418, 105.9294, 106.4403, 106.9511, 107.462, 107.9496, 108.4604, 108.948, 109.4124, 109.8536, 110.318, 110.7824, 111.27, 111.7576, 112.2685, 112.7561, 113.2902, 113.801, 114.2886, 114.7995, 115.3103, 115.8211, 116.332, 116.8196, 117.3537, 117.9109, 118.4218, 118.8862, 119.3738, 119.8846, 120.4187, 120.976, 121.5332, 122.0441, 122.5549, 123.089, 123.5998, 124.1107, 124.6447, 125.0859, 125.5967, 126.1308, 126.6649, 127.2221, 127.7562, 128.2902, 128.8011, 129.3119, 129.8228, 130.3336, 130.8212, 131.3553, 131.8661, 132.377, 132.8878, 133.3986, 133.9095, 134.4203, 134.9312, 135.442, 135.9528, 136.4637, 136.9513, 137.4621, 137.973, 138.4838, 138.9946, 139.5055, 140.0163],
    downbeats_s: [0.1625, 2.2523, 4.2725, 6.339, 8.3592, 10.4258, 12.4923, 14.5589, 16.6719, 18.6921, 20.8051, 22.8484, 24.8686, 26.9351, 28.9785, 31.0219, 33.0652, 35.0389, 37.059, 39.1024, 41.1225, 43.1659, 45.0932, 47.0436, 49.087, 51.0607, 53.1969, 55.2635, 57.2604, 59.2341, 61.3007, 63.2976, 65.3177, 67.2218, 69.1722, 71.1692, 73.2357, 75.2559, 77.2992, 79.3426, 81.4324, 83.4757, 85.5423, 87.6321, 89.6522, 91.7188, 93.6925, 95.7359, 97.7792, 99.7994, 101.8195, 103.8861, 105.9294, 107.9496, 109.8536, 111.7576, 113.801, 115.8211, 117.9109, 119.8846, 122.0441, 124.1107, 126.1308, 128.2902, 130.3336, 132.377, 134.4203, 136.4637, 138.4838],
  },
};

const HERO_HARMONICS: readonly Harmonic[] = [
  {amplitude: 1.0, frequency: 1, phase: 0},
  {amplitude: 0.52, frequency: 2, phase: 0.65},
  {amplitude: 0.34, frequency: 3, phase: -0.45},
  {amplitude: 0.24, frequency: -5, phase: 1.1},
  {amplitude: 0.16, frequency: 7, phase: -0.9},
];

const REVERSE_SWIRL: VectorField = (x, y, t) => {
  const r2 = x * x + y * y + 0.14;
  return [y / (0.65 + r2) + 0.16 * Math.cos(2 * y - t), -x / (0.65 + r2) + 0.16 * Math.sin(2 * x + t)];
};

function buildPlan(time: ReturnType<typeof useFilm>['time']) {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');

  const mWavy = time.mark('弯弯绕绕', {beatId: 'B01'});
  const mLeft = time.mark('挪到左边', {beatId: 'B01'});
  const mOrbit = time.mark('匀速绕圈', {beatId: 'B01'});

  const mSine = time.mark('正弦波', {beatId: 'B02'});
  const mBigger = time.mark('圆越大', {beatId: 'B02'});
  const mFaster = time.mark('转得越快', {beatId: 'B02'});
  const mPhase = time.mark('转过一个角度', {beatId: 'B02'});

  const mSecond = time.mark('第二个圆', {beatId: 'B03'});
  const mAdd = time.mark('加在一起', {beatId: 'B03'});
  const mMore = time.mark('更多大小各异', {beatId: 'B03'});
  const mSpikes = time.mark('尖峰和细纹', {beatId: 'B03'});

  const mReverse = time.mark('反向旋转', {beatId: 'B04'});
  const mMismatch = time.mark('转速不合', {beatId: 'B04'});
  const mAverage = time.mark('取平均', {beatId: 'B04'});
  const mRemain = time.mark('留下来', {beatId: 'B04'});

  const mScan = time.mark('换转速', {beatId: 'B05'});
  const mDiscrete = time.mark('一列频率', {beatId: 'B05'});
  const mContinuous = time.mark('连续频谱', {beatId: 'B05'});
  const mInside = time.mark('里面的转动', {beatId: 'B05'});

  const camKeys: CameraPathKey[] = [
    {frame: 1, cx: 1004, cy: 528, zoom: 1.04, rot: -0.2, hold: true},
    {frame: mLeft, cx: 944, cy: 532, zoom: 1.02, rot: 0.15},
    {frame: b1.to, cx: 960, cy: 540, zoom: 1.0, rot: 0, hold: true, settle: 0.02},
    {frame: mBigger, cx: 960, cy: 535, zoom: 1.045, rot: 0.18},
    {frame: mPhase, cx: 970, cy: 535, zoom: 1.02, rot: -0.15},
    {frame: b2.to, cx: 960, cy: 540, zoom: 1.0, rot: 0, hold: true, settle: 0.02},
    {frame: mMore, cx: 952, cy: 532, zoom: 1.045, rot: 0.16},
    {frame: b3.to, cx: 960, cy: 540, zoom: 1.0, rot: 0, hold: true, settle: 0.02},
    {frame: mAverage, cx: 978, cy: 534, zoom: 1.05, rot: -0.2, hold: true, settle: 0.025},
    {frame: b4.to, cx: 960, cy: 540, zoom: 1.0, rot: 0, hold: true},
    {frame: mContinuous, cx: 960, cy: 536, zoom: 1.035, rot: 0.12},
    {frame: b5.to, cx: 960, cy: 540, zoom: 0.98, rot: 0, hold: true},
  ];

  const b1Steps: readonly FormulaStep[] = [
    {
      frame: 1,
      terms: [
        {id: 'f', text: 'f(t)', x: 0, tone: 'gold', italic: true},
        {id: 'eq', text: '=', x: 1.75},
        {id: 'q', text: '?', x: 2.85, tone: 'cyan'},
      ],
    },
    {
      frame: mOrbit - 12,
      terms: [
        {id: 'f', text: 'y(t)', x: 0, tone: 'cyan', italic: true},
        {id: 'eq', text: '=', x: 1.75},
        {id: 'r', text: 'R', x: 2.8, tone: 'gold', italic: true},
        {id: 'sin', text: '· sin(ω t)', x: 3.75, tone: 'cyan'},
      ],
    },
  ];

  const b2Steps: readonly FormulaStep[] = [
    {
      frame: b2.from,
      terms: [
        {id: 'y', text: 'y(t)', x: 0, tone: 'cyan', italic: true},
        {id: 'eq', text: '=', x: 1.75},
        {id: 'a', text: 'A', x: 2.8, tone: 'gold', italic: true},
        {id: 'sin', text: 'sin(', x: 3.85},
        {id: 'w', text: 'ω', x: 5.55, tone: 'magenta', italic: true},
        {id: 't', text: 't)', x: 6.45},
      ],
    },
    {
      frame: mPhase - 14,
      terms: [
        {id: 'y', text: 'y(t)', x: 0, tone: 'cyan', italic: true},
        {id: 'eq', text: '=', x: 1.75},
        {id: 'a', text: 'A', x: 2.8, tone: 'gold', italic: true},
        {id: 'sin', text: 'sin(', x: 3.85},
        {id: 'w', text: 'ω', x: 5.55, tone: 'magenta', italic: true},
        {id: 't', text: 't +', x: 6.45},
        {id: 'phi', text: 'φ)', x: 7.9, tone: 'emerald', italic: true},
      ],
    },
  ];

  const b3Steps: readonly FormulaStep[] = [
    {
      frame: b3.from,
      terms: [
        {id: 'lhs', text: 'y(t)', x: 0, tone: 'cyan', italic: true},
        {id: 'eq', text: '=', x: 1.75},
        {id: 't1', text: 'A₁ sin(ω₁ t)', x: 2.8, tone: 'gold'},
        {id: 't2', text: '+ A₂ sin(ω₂ t)', x: 7.7, tone: 'magenta'},
      ],
    },
    {
      frame: mMore - 12,
      terms: [
        {id: 'lhs', text: 'f(t)', x: 0, tone: 'gold', italic: true},
        {id: 'eq', text: '=', x: 1.75},
        {id: 'sum', text: 'Σ Aₙ sin(ωₙ t + φₙ)', x: 2.8, tone: 'emerald'},
      ],
    },
  ];

  const b4Steps: readonly FormulaStep[] = [
    {
      frame: b4.from,
      terms: [
        {id: 'w', text: 'g(t)', x: 0, tone: 'cyan', italic: true},
        {id: 'mul', text: '·', x: 1.75},
        {id: 'exp', text: 'e⁻ⁱʷᵗ', x: 2.35, tone: 'magenta'},
      ],
    },
    {
      frame: mAverage - 20,
      terms: [
        {id: 'F', text: 'F(ω)', x: 0, tone: 'gold', italic: true},
        {id: 'eq', text: '=', x: 2.15},
        {id: 'int', text: '∫ g(t) ·', x: 3.15, tone: 'cyan'},
        {id: 'exp', text: 'e⁻ⁱʷᵗ dt', x: 6.1, tone: 'magenta'},
      ],
    },
  ];

  const b5Steps: readonly FormulaStep[] = [
    {
      frame: b5.from,
      terms: [
        {id: 'p1', text: '周期波', x: 0, tone: 'gold'},
        {id: 'ar1', text: '→', x: 3.3},
        {id: 's1', text: '离散频率谱', x: 4.5, tone: 'cyan'},
      ],
    },
    {
      frame: mContinuous - 18,
      terms: [
        {id: 'p1', text: '短脉冲', x: 0, tone: 'emerald'},
        {id: 'ar1', text: '→', x: 3.3},
        {id: 's1', text: '连续频谱', x: 4.5, tone: 'magenta'},
      ],
    },
  ];

  return {
    b1, b2, b3, b4, b5,
    mWavy, mLeft, mOrbit,
    mSine, mBigger, mFaster, mPhase,
    mSecond, mAdd, mMore, mSpikes,
    mReverse, mMismatch, mAverage, mRemain,
    mScan, mDiscrete, mContinuous, mInside,
    camKeys,
    b1Steps, b2Steps, b3Steps, b4Steps, b5Steps,
  };
}

const ObservatoryBackdrop: React.FC = () => (
  <div
    aria-hidden="true"
    style={{
      position: 'absolute', left: 0, top: 0, width: 1920, height: 910, pointerEvents: 'none',
      backgroundImage: [
        'radial-gradient(circle at 24px 24px, rgba(88, 109, 143, 0.34) 1px, transparent 1.6px)',
        'radial-gradient(ellipse at 48% 46%, rgba(44, 72, 134, 0.42) 0%, rgba(22, 36, 74, 0.36) 54%, rgba(7, 10, 21, 0.28) 100%)',
      ].join(', '),
      backgroundSize: '56px 56px, 100% 100%',
    }}
  />
);

const PillBadge: React.FC<{
  text: string;
  x: number;
  y: number;
  width: number;
  tone: keyof typeof MATH_COLORS;
  startFrame?: number;
  delayIndex?: number;
  opacity?: number;
}> = ({text, x, y, width, tone, startFrame, delayIndex = 0, opacity = 1}) => {
  const {frame} = useFilm();
  const localStart = startFrame !== undefined ? startFrame + stagger(delayIndex, 3, {spread: 12}) : 0;
  const sp = startFrame !== undefined ? springStep(Math.max(0, frame - localStart) / 30, SPRING.snappy) : 1;
  const env = startFrame !== undefined ? clamp01((frame - localStart + 1) / 4) : 1;
  const dy = (1 - sp) * 20;
  const scale = 0.9 + 0.1 * sp;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height: 68,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: FONT_SANS,
        fontSize: 46,
        fontWeight: 700,
        color: MATH_COLORS[tone],
        borderBottom: `3px solid ${MATH_COLORS[tone]}`,
        background: 'rgba(13, 24, 52, 0.78)',
        transform: `translateY(${dy.toFixed(1)}px) scale(${scale.toFixed(4)})`,
        opacity: opacity * clamp01(env * Math.max(0.25, sp)),
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};

const WindingMachinePlot: React.FC<{
  frame: number;
  b4Start: number;
  mAverage: number;
  mRemain: number;
}> = ({frame, b4Start, mAverage, mRemain}) => {
  const cx = 440;
  const cy = 320;
  const scale = 250;

  const evalWinding = (f: number) => {
    const lockP = smooth(seg(f, mAverage - 28, mRemain + 12));
    const scanDrift = 0.24 * Math.sin((f - b4Start) * 0.065) * (1 - lockP);
    const fTest = 1.44 + scanDrift + (2.0 - 1.44) * lockP;
    const phaseDrift = (f - b4Start) * 0.015 * (1 - lockP);
    const count = 160;
    let sumX = 0;
    let sumY = 0;
    const pts: [number, number][] = [];
    for (let i = 0; i <= count; i++) {
      const t = (i / count) * 2.0;
      const signal = 0.52 + 0.42 * Math.cos(2 * Math.PI * 2.0 * t);
      const angle = -2 * Math.PI * fTest * t + phaseDrift;
      const wx = signal * Math.cos(angle);
      const wy = signal * Math.sin(angle);
      sumX += wx;
      sumY += wy;
      pts.push([cx + wx * scale, cy - wy * scale]);
    }
    const meanX = cx + (sumX / (count + 1)) * scale * (0.9 + 0.55 * lockP);
    const meanY = cy - (sumY / (count + 1)) * scale * (0.9 + 0.55 * lockP);
    const pathD = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    return {lockP, meanX, meanY, pathD};
  };

  const cur = evalWinding(frame);
  const trails = followChain(frame, evalWinding, 3, 2.2);
  const shutter = shutterSamples(frame, {shutterAngle: 200, samples: 4});
  const ringR = 16 + 18 * cur.lockP + 5 * Math.sin(frame * 0.24);
  const lockPulse = frame >= mRemain && frame <= mRemain + 24 ? easeOutCubic(seg(frame, mRemain, mRemain + 24)) : -1;

  return (
    <svg
      width={880}
      height={640}
      viewBox="0 0 880 640"
      aria-hidden="true"
      style={{position: 'absolute', left: 950, top: 215}}
    >
      <circle cx={cx} cy={cy} r={scale * 0.96} fill="rgba(20, 42, 80, 0.38)" stroke={MATH_COLORS.axis} strokeWidth={1.6} strokeDasharray="6 7" />
      <circle cx={cx} cy={cy} r={scale * 0.5} fill="none" stroke={MATH_COLORS.grid} strokeWidth={1.3} strokeDasharray="4 6" />
      <line x1={cx - scale - 30} y1={cy} x2={cx + scale + 30} y2={cy} stroke={MATH_COLORS.axis} strokeWidth={1.8} />
      <line x1={cx} y1={cy - scale - 24} x2={cx} y2={cy + scale + 24} stroke={MATH_COLORS.axis} strokeWidth={1.8} />

      {trails.slice().reverse().map(({value, index, alpha}) => (
        <path
          key={index}
          d={value.pathD}
          fill={index === 0 ? MATH_COLORS.cyan : 'none'}
          fillOpacity={index === 0 ? 0.14 + 0.14 * value.lockP : 0}
          stroke={index === 0 ? MATH_COLORS.cyan : MATH_COLORS.magenta}
          strokeWidth={index === 0 ? 3.8 : 1.8}
          strokeLinejoin="round"
          opacity={index === 0 ? 1 : alpha * 0.45}
        />
      ))}

      {shutter.slice(0, -1).map((s, idx) => {
        const st = evalWinding(s.frame);
        return (
          <g key={idx} opacity={s.weight * 0.65}>
            <line x1={cx} y1={cy} x2={st.meanX} y2={st.meanY} stroke={MATH_COLORS.gold} strokeWidth={2.6} strokeLinecap="round" />
            <circle cx={st.meanX} cy={st.meanY} r={7.5} fill={MATH_COLORS.gold} />
          </g>
        );
      })}

      <line x1={cx} y1={cy} x2={cur.meanX} y2={cur.meanY} stroke={MATH_COLORS.gold} strokeWidth={4.5} strokeLinecap="round" />
      <circle cx={cur.meanX} cy={cur.meanY} r={ringR} fill="none" stroke={MATH_COLORS.gold} strokeWidth={2.5} opacity={0.45 + 0.5 * cur.lockP} />
      {lockPulse >= 0 && (
        <circle cx={cur.meanX} cy={cur.meanY} r={22 + 96 * lockPulse} fill="none" stroke={MATH_COLORS.emerald} strokeWidth={3.2 * (1 - lockPulse)} opacity={1 - lockPulse} />
      )}
      <circle cx={cur.meanX} cy={cur.meanY} r={10} fill={MATH_COLORS.gold} stroke={MATH_COLORS.void} strokeWidth={2.5} />
      <circle cx={cx} cy={cy} r={5} fill={MATH_COLORS.text} />
    </svg>
  );
};

const MathFieldDemoScene: React.FC = () => {
  const {frame, fps, time, width, height} = useFilm();
  const plan = React.useMemo(() => buildPlan(time), [time]);
  const cam = cameraPath(frame, plan.camKeys, fps);
  const portrait = height > width;
  const stageScale = portrait ? width / 1920 : 1;
  const stageTop = portrait ? Math.round((height * 0.84 - 1080 * stageScale) / 2) : 0;

  // B01 animated values (larger hero circle >= 1/3 frame height)
  const b1LeftReveal = easeInOutCubic(seg(frame, plan.mLeft - 10, plan.mLeft + 26));
  const b1Angle = ((frame - 1) / fps) * 2 * Math.PI * 0.65;
  const b1DotX = 395 + 215 * Math.cos(b1Angle);
  const b1DotY = 540 - 215 * Math.sin(b1Angle);

  // B02 dynamic amplitude / frequency / phase modulation
  const b2Amp = 0.78 + 0.44 * easeInOutCubic(seg(frame, plan.mBigger - 4, plan.mFaster - 14));
  const b2Freq = 0.85 + 1.15 * easeInOutCubic(seg(frame, plan.mFaster - 4, plan.mPhase - 14));
  const b2Phase = 1.65 * easeInOutCubic(seg(frame, plan.mPhase - 4, plan.b2.to - 24));
  const b2Harmonics: readonly Harmonic[] = [{amplitude: b2Amp, frequency: b2Freq, phase: b2Phase}];

  // B03 progressive epicycle addition
  const h2 = easeOutCubic(seg(frame, plan.mSecond - 4, plan.mSecond + 20));
  const h3 = easeOutCubic(seg(frame, plan.mMore - 4, plan.mMore + 16));
  const h4 = easeOutCubic(seg(frame, plan.mMore + 12, plan.mMore + 32));
  const h5 = easeOutCubic(seg(frame, plan.mSpikes - 4, plan.mSpikes + 18));
  const b3Harmonics: readonly Harmonic[] = [
    {amplitude: 1.0, frequency: 1, phase: 0},
    ...(h2 > 0.01 ? [{amplitude: 0.52 * h2, frequency: 2, phase: 0.65}] : []),
    ...(h3 > 0.01 ? [{amplitude: 0.34 * h3, frequency: 3, phase: -0.45}] : []),
    ...(h4 > 0.01 ? [{amplitude: 0.24 * h4, frequency: -5, phase: 1.1}] : []),
    ...(h5 > 0.01 ? [{amplitude: 0.16 * h5, frequency: 7, phase: -0.9}] : []),
  ];

  // B05 discrete frequency spectrum scanner
  const scanP = seg(frame, plan.mScan - 4, plan.mDiscrete + 24);
  const specBars = [
    {label: 'ω₁', amp: 1.0, tone: MATH_COLORS.gold, at: 0.14},
    {label: 'ω₂', amp: 0.56, tone: MATH_COLORS.magenta, at: 0.32},
    {label: 'ω₃', amp: 0.4, tone: MATH_COLORS.emerald, at: 0.5},
    {label: 'ω₅', amp: 0.31, tone: MATH_COLORS.cyan, at: 0.68},
    {label: 'ω₇', amp: 0.22, tone: MATH_COLORS.gold, at: 0.86},
  ];
  const b5Sigma = 0.25 + 0.07 * Math.sin((frame - plan.mContinuous) * 0.09);

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', background: MATH_COLORS.void}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: stageTop,
          width: 1920,
          height: 1080,
          transformOrigin: '0 0',
          transform: stageScale !== 1 ? `scale(${stageScale.toFixed(6)})` : undefined,
        }}
      >
      <MathFieldStage cam={cam}>
        <ObservatoryBackdrop />

        {/* BEAT 01: Mysterious Complex Wave Meets One Rotating Circle */}
        {frame <= plan.b1.to + 8 && (
          <div style={{position: 'absolute', inset: 0, opacity: frame > plan.b1.to ? 1 - easeOutCubic(seg(frame, plan.b1.to, plan.b1.to + 8)) : 1}}>
            {/* Opening gold composite wave that slides right when focus moves to left circle */}
            <div
              style={{
                position: 'absolute',
                left: Math.round(b1LeftReveal * 420),
                top: 0,
                width: 1920,
                height: 910,
                opacity: 1 - 0.18 * b1LeftReveal,
              }}
            >
              <WaveDistribution
                mode="epicycles"
                harmonics={HERO_HARMONICS}
                startFrame={1}
                x={80}
                y={180}
                width={1760 - Math.round(b1LeftReveal * 440)}
                height={650}
                tone="gold"
              />
            </div>

            {/* Single luminous left circle + live height projection (>= 430px diameter) */}
            {b1LeftReveal > 0.01 && (
              <svg
                width={780}
                height={660}
                viewBox="0 0 780 660"
                aria-hidden="true"
                style={{position: 'absolute', left: 30, top: 200, opacity: b1LeftReveal}}
              >
                <circle cx={395} cy={330} r={215} fill="rgba(82, 184, 232, 0.14)" stroke={MATH_COLORS.cyan} strokeWidth={4.2} />
                <line x1={155} y1={330} x2={635} y2={330} stroke={MATH_COLORS.axis} strokeWidth={1.8} />
                <line x1={395} y1={90} x2={395} y2={570} stroke={MATH_COLORS.axis} strokeWidth={1.8} />
                <line x1={395} y1={330} x2={b1DotX} y2={b1DotY - 210} stroke={MATH_COLORS.gold} strokeWidth={4.5} />
                <line
                  x1={b1DotX}
                  y1={330}
                  x2={b1DotX}
                  y2={b1DotY - 210}
                  stroke={MATH_COLORS.magenta}
                  strokeWidth={6.5}
                  strokeLinecap="round"
                />
                <line
                  x1={b1DotX}
                  y1={b1DotY - 210}
                  x2={740}
                  y2={b1DotY - 210}
                  stroke={MATH_COLORS.gold}
                  strokeWidth={2.4}
                  strokeDasharray="7 7"
                />
                <circle cx={b1DotX} cy={b1DotY - 210} r={12} fill={MATH_COLORS.gold} stroke={MATH_COLORS.void} strokeWidth={3} />
              </svg>
            )}

            <FormulaMorph steps={plan.b1Steps} toFrame={plan.b1.to + 8} x={150} y={76} size={74} />
          </div>
        )}

        {/* BEAT 02: Circle Projection -> Sine Wave (Amplitude, Frequency, Phase) */}
        {frame >= plan.b2.from && frame <= plan.b2.to + 8 && (
          <div style={{position: 'absolute', inset: 0, opacity: frame > plan.b2.to ? 1 - easeOutCubic(seg(frame, plan.b2.to, plan.b2.to + 8)) : 1}}>
            <WaveDistribution
              mode="epicycles"
              harmonics={b2Harmonics}
              startFrame={plan.b2.from}
              x={65}
              y={175}
              width={1790}
              height={600}
              tone="cyan"
            />
            <FormulaMorph steps={plan.b2Steps} toFrame={plan.b2.to + 8} x={150} y={74} size={72} />

            {frame >= plan.mBigger - 8 && (
              <PillBadge text="半径 → 振幅 A" x={180} y={792} width={360} tone="gold" startFrame={plan.mBigger - 8} delayIndex={0} />
            )}
            {frame >= plan.mFaster - 8 && (
              <PillBadge text="转速 → 频率 ω" x={760} y={792} width={360} tone="magenta" startFrame={plan.mFaster - 8} delayIndex={1} />
            )}
            {frame >= plan.mPhase - 8 && (
              <PillBadge text="起角 → 相位 φ" x={1340} y={792} width={360} tone="emerald" startFrame={plan.mPhase - 8} delayIndex={2} />
            )}
          </div>
        )}

        {/* BEAT 03: Epicycle Chain Stacking (1 -> 2 -> 5 Circles) */}
        {frame >= plan.b3.from && frame <= plan.b3.to + 8 && (
          <div style={{position: 'absolute', inset: 0, opacity: frame > plan.b3.to ? 1 - easeOutCubic(seg(frame, plan.b3.to, plan.b3.to + 8)) : 1}}>
            <WaveDistribution
              mode="epicycles"
              harmonics={b3Harmonics}
              startFrame={plan.b3.from - 4}
              x={65}
              y={170}
              width={1790}
              height={640}
              tone="gold"
            />
            <FormulaMorph steps={plan.b3Steps} toFrame={plan.b3.to + 8} x={140} y={74} size={68} />
            {frame >= plan.mSecond - 4 && (
              <PillBadge
                text={frame >= plan.mMore - 4 ? '五圆叠加合成' : '双圆叠加'}
                x={1360}
                y={78}
                width={390}
                tone={frame >= plan.mMore - 4 ? 'emerald' : 'magenta'}
                startFrame={plan.mSecond - 4}
              />
            )}
          </div>
        )}

        {/* BEAT 04: Reverse Rotation Winding & Centroid Resonance (active immediately at b4.from) */}
        {frame >= plan.b4.from && frame <= plan.b4.to + 8 && (
          <div style={{position: 'absolute', inset: 0, opacity: frame > plan.b4.to ? 1 - easeOutCubic(seg(frame, plan.b4.to, plan.b4.to + 8)) : 1}}>
            <DeformingGrid
              mode="rotation"
              startFrame={plan.b4.from - 2}
              endFrame={plan.mRemain + 12}
              strength={-1.35}
              tone="magenta"
              x={85}
              y={215}
              width={790}
              height={635}
            />
            <VectorFieldPlot
              field={REVERSE_SWIRL}
              show="streamlines"
              tone="emerald"
              x={85}
              y={215}
              width={790}
              height={635}
            />
            <WindingMachinePlot
              frame={frame}
              b4Start={plan.b4.from}
              mAverage={plan.mAverage}
              mRemain={plan.mRemain}
            />
            <FormulaMorph steps={plan.b4Steps} toFrame={plan.b4.to + 8} x={135} y={74} size={68} />
            {frame >= plan.b4.from + 10 && frame < plan.mAverage - 12 && (
              <PillBadge text="失配归零" x={1440} y={78} width={310} tone="cyan" startFrame={plan.b4.from + 10} />
            )}
            {frame >= plan.mAverage - 12 && (
              <PillBadge text="共振偏心" x={1440} y={78} width={310} tone="gold" startFrame={plan.mAverage - 12} />
            )}
          </div>
        )}

        {/* BEAT 05: Opening Callback + Discrete Line Spectrum vs Continuous Spectrum */}
        {frame >= plan.b5.from && (
          <div style={{position: 'absolute', inset: 0}}>
            {/* Top half: exact opening composite wave now explained by its 5 rotating epicycles (>= 1/3 height) */}
            <WaveDistribution
              mode="epicycles"
              harmonics={HERO_HARMONICS}
              startFrame={plan.b5.from}
              x={80}
              y={142}
              width={1760}
              height={392}
              tone="gold"
            />

            {/* Bottom-left: Discrete Frequency Stem Spectrum */}
            <svg
              width={810}
              height={298}
              viewBox="0 0 810 298"
              aria-hidden="true"
              style={{position: 'absolute', left: 100, top: 552}}
            >
              <rect x={0} y={0} width={810} height={298} fill="rgba(16, 33, 64, 0.55)" stroke={MATH_COLORS.axis} strokeWidth={1.6} />
              <line x1={40} y1={258} x2={770} y2={258} stroke={MATH_COLORS.axis} strokeWidth={2.4} />
              {/* Scanner beam */}
              <line
                x1={40 + 730 * scanP}
                y1={20}
                x2={40 + 730 * scanP}
                y2={258}
                stroke={MATH_COLORS.gold}
                strokeWidth={2.5}
                strokeDasharray="6 6"
                opacity={0.75}
              />
              {specBars.map((bar, i) => {
                const localHit = plan.mScan - 8 + (bar.at - 0.14) * (plan.mDiscrete + 24 - plan.mScan);
                const sp = springStep(Math.max(0, frame - localHit) / 30, SPRING.bouncy);
                const grow = clamp01(sp);
                const bx = 95 + i * 150;
                const bh = 200 * bar.amp * sp;
                return (
                  <g key={bar.label}>
                    <rect x={bx - 16} y={258 - Math.max(0, bh)} width={32} height={Math.max(0, bh)} fill={bar.tone} fillOpacity={0.34} />
                    <line x1={bx} y1={258} x2={bx} y2={258 - Math.max(0, bh)} stroke={bar.tone} strokeWidth={6} strokeLinecap="round" opacity={0.4 + 0.6 * grow} />
                    <circle cx={bx} cy={258 - Math.max(0, bh)} r={8.5 * clamp01(grow * 1.4)} fill={bar.tone} />
                  </g>
                );
              })}
            </svg>

            {/* Bottom-right: Continuous Spectrum via Gaussian WaveDistribution */}
            {frame >= plan.mContinuous - 20 && (
              <div
                style={{
                  position: 'absolute',
                  left: 980,
                  top: 552,
                  width: 840,
                  height: 298,
                  background: 'rgba(16, 33, 64, 0.55)',
                  border: `1.6px solid ${MATH_COLORS.axis}`,
                  opacity: easeOutCubic(seg(frame, plan.mContinuous - 20, plan.mContinuous + 4)),
                }}
              >
                <WaveDistribution
                  mode="gaussian"
                  mean={0}
                  sigma={b5Sigma}
                  densityMax={2.1}
                  startFrame={plan.mContinuous - 20}
                  x={10}
                  y={10}
                  width={820}
                  height={278}
                  tone="emerald"
                />
              </div>
            )}

            <FormulaMorph steps={plan.b5Steps} toFrame={plan.b5.to} x={140} y={66} size={66} />
            <PillBadge text="离散频率" x={125} y={548} width={250} tone="cyan" />
            {frame >= plan.mContinuous - 18 && (
              <PillBadge text="连续频谱" x={1540} y={548} width={250} tone="emerald" />
            )}

            {/* Subtle equation watermark label at top right */}
            <div
              style={{
                position: 'absolute',
                right: 110,
                top: 74,
                fontFamily: MATH_FONT,
                fontSize: 48,
                color: MATH_COLORS.gold,
                opacity: 0.92,
              }}
            >
              F(ω) = ∫ f(t)e⁻ⁱʷᵗ dt
            </div>
          </div>
        )}
      </MathFieldStage>
      </div>

      <MathSubtitles
        highlights={[
          {text: '正弦波', role: 'A'},
          {text: '反向旋转', role: 'B'},
          {text: '连续频谱', role: 'A'},
          {text: '转动', role: 'B'},
        ]}
        emphasis={['高度', '加在一起', '取平均', '一列频率']}
      />
    </div>
  );
};

function buildManifest({time, manifest}: BuildManifestContext) {
  const plan = buildPlan(time);

  // FormulaMorph tracks (each step emits harmonic_ping + readable text block)
  emitMathTextEvents(manifest, {
    id: 'b1-eq',
    steps: plan.b1Steps,
    toFrame: plan.b1.to,
    fontSize: 74,
    box: [140, 72, 1180, 178],
  });
  emitMathTextEvents(manifest, {
    id: 'b2-eq',
    steps: plan.b2Steps,
    toFrame: plan.b2.to,
    fontSize: 72,
    box: [140, 70, 1340, 174],
  });
  emitMathTextEvents(manifest, {
    id: 'b3-eq',
    steps: plan.b3Steps,
    toFrame: plan.b3.to,
    fontSize: 68,
    box: [130, 70, 1320, 170],
  });
  emitMathTextEvents(manifest, {
    id: 'b4-eq',
    steps: plan.b4Steps,
    toFrame: plan.b4.to,
    fontSize: 68,
    box: [125, 70, 1360, 170],
  });
  emitMathTextEvents(manifest, {
    id: 'b5-eq',
    steps: plan.b5Steps,
    toFrame: plan.b5.to,
    fontSize: 66,
    box: [130, 62, 1080, 162],
  });

  // Pill labels (all >= 46px, strictly inside [20, 20, 1900, 890])
  manifest.text({
    id: 'b2-amp',
    text: '半径 → 振幅 A',
    fromFrame: plan.mBigger - 8,
    writeEndFrame: plan.mBigger + 8,
    toFrame: plan.b2.to,
    fontSize: 46,
    box: [180, 792, 540, 860],
  });
  manifest.text({
    id: 'b2-freq',
    text: '转速 → 频率 ω',
    fromFrame: plan.mFaster - 8,
    writeEndFrame: plan.mFaster + 8,
    toFrame: plan.b2.to,
    fontSize: 46,
    box: [760, 792, 1120, 860],
  });
  manifest.text({
    id: 'b2-phase',
    text: '起角 → 相位 φ',
    fromFrame: plan.mPhase - 8,
    writeEndFrame: plan.mPhase + 8,
    toFrame: plan.b2.to,
    fontSize: 46,
    box: [1340, 792, 1700, 860],
  });
  manifest.text({
    id: 'b3-sum',
    text: '双圆叠加',
    fromFrame: plan.mSecond - 4,
    writeEndFrame: plan.mSecond + 2,
    toFrame: plan.mMore - 5,
    fontSize: 46,
    box: [1360, 78, 1750, 146],
  });
  manifest.text({
    id: 'b3-five',
    text: '五圆叠加合成',
    fromFrame: plan.mMore - 4,
    writeEndFrame: plan.mMore + 2,
    toFrame: plan.b3.to,
    fontSize: 46,
    box: [1360, 78, 1750, 146],
  });
  manifest.text({
    id: 'b4-miss',
    text: '失配归零',
    fromFrame: plan.b4.from + 18,
    writeEndFrame: plan.b4.from + 24,
    toFrame: plan.mAverage - 13,
    fontSize: 46,
    box: [1440, 78, 1750, 146],
  });
  manifest.text({
    id: 'b4-res',
    text: '共振偏心',
    fromFrame: plan.mAverage - 12,
    writeEndFrame: plan.mAverage - 6,
    toFrame: plan.b4.to,
    fontSize: 46,
    box: [1440, 78, 1750, 146],
  });
  manifest.text({
    id: 'b5-disc',
    text: '离散频率',
    fromFrame: plan.b5.from,
    writeEndFrame: plan.b5.from + 8,
    toFrame: plan.b5.to,
    fontSize: 46,
    box: [125, 548, 375, 616],
  });
  manifest.text({
    id: 'b5-cont',
    text: '连续频谱',
    fromFrame: plan.mContinuous - 18,
    writeEndFrame: plan.mContinuous - 10,
    toFrame: plan.b5.to,
    fontSize: 46,
    box: [1540, 548, 1790, 616],
  });

  // Mathematical sound palette: grid_morph, pulse_tone, tick (harmonic_ping already emitted by emitMathTextEvents)
  emitMathMoveEvent(manifest, 'grid_morph', plan.mLeft - 10, -0.35);
  emitMathMoveEvent(manifest, 'pulse_tone', plan.mSine, 0.2);
  emitMathMoveEvent(manifest, 'pulse_tone', plan.mBigger, -0.2);
  emitMathMoveEvent(manifest, 'pulse_tone', plan.mFaster, 0.2);
  emitMathMoveEvent(manifest, 'grid_morph', plan.b3.from, 0);
  emitMathMoveEvent(manifest, 'pulse_tone', plan.mSecond, -0.15);
  emitMathMoveEvent(manifest, 'pulse_tone', plan.mSpikes, 0.25);
  emitMathMoveEvent(manifest, 'grid_morph', plan.mReverse - 6, -0.25);
  emitMathMoveEvent(manifest, 'pulse_tone', plan.mRemain, 0.35);
  manifest.event({type: 'tick', frame: plan.mScan, gain: 0.5, pan: -0.3});
  manifest.event({type: 'tick', frame: plan.mScan + 22, gain: 0.5, pan: -0.15});
  manifest.event({type: 'tick', frame: plan.mDiscrete, gain: 0.52, pan: 0});
  emitMathMoveEvent(manifest, 'grid_morph', plan.mContinuous - 18, 0.3);
  emitMathMoveEvent(manifest, 'pulse_tone', plan.mInside, 0);
}

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'math-field',
  slug: 'demo-math-field',
  defaultAudioSrc: 'demo-audio/math-field.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: MathFieldDemoScene,
});
