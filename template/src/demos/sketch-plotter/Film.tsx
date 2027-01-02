import React from 'react';
import {
  FONT_MONO,
  cameraAt,
  collectHanziFromStrings,
  defineFilm,
  easeInOutCubic,
  easeOutCubic,
  seg,
  useFilm,
  type BuildManifestContext,
  type CameraKeyframe,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  HairlineDimension,
  HighlighterSweep,
  PLOTTER_COLORS,
  PlotterCalloutPin,
  PlotterPaperStage,
  PlotterPathDraw,
  PlotterPenTravel,
  PlotterSheetFrame,
  PlotterStrokeLine,
  PlotterSubtitles,
  emitPlotterLineEvents,
  emitPlotterMove,
  emitPlotterTextEvents,
} from '../../styles/sketch-plotter';
import {actionAt} from '../../core/narrative/action';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "一根墨线画宇宙：机械绘图仪如何用两台步进电机画圆弧",
  "title": "两根步进轴如何画圆",
  "mood": "knowledge",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "让只能平移的装置先画出一段令人意外的弧",
      "visual": "方格纸上两条垂直导轨各移动半程，滑架交点的笔尖画出细圆弧，镜头沿着墨线追过去。",
      "sourceIds": [],
      "narration": [
        "只会横移和竖移的两台电机，怎么画出一段圆弧？",
        "看这个交点，笔尖始终被两根直导轨夹着。"
      ]
    },
    {
      "id": "B02",
      "intent": "用开错的移动方式建立两个坐标轴",
      "visual": "两轴分开走时留下直角折线，同时匀速走时留下斜直线，黄笔划出两条轨迹的端点。",
      "sourceIds": [],
      "narration": [
        "先让横轴走完，再让竖轴出发，笔会拐个直角。",
        "让两轴同时匀速走，笔尖就划出一条斜直线。",
        "问题落在每一小步，两边究竟应该各走多远？"
      ]
    },
    {
      "id": "B03",
      "intent": "展示圆上采样点投到两根轴上的规律",
      "visual": "四分之一圆上的取样点依次亮起，虚线向两根轴投影，尺寸斜刻标出相邻点的横纵距离。",
      "sourceIds": [],
      "narration": [
        "从圆心拉一根半径，让它按相同的角度转几次。",
        "每转一次，记下圆周上那个点的横坐标和竖坐标。",
        "从圆的最右侧往上画，起初竖着走得多。",
        "越靠近顶端，横着走得越多，竖着走得越少。"
      ]
    },
    {
      "id": "B04",
      "intent": "放大局部，用步进粒度解释近似曲线",
      "visual": "镜头在弧上定位并放大方格，粗脉冲的阶梯和细脉冲的阶梯重合比较，薄荷色标出误差。",
      "sourceIds": [],
      "narration": [
        "控制器把这些位移换成两台电机的步进脉冲。",
        "横步和竖步交错发出，笔尖就经过一个个近似位置。",
        "放大看能找到微小的台阶，步距越小就越难察觉。",
        "当台阶比墨线还窄，纸上的弧看起来就很顺。"
      ]
    },
    {
      "id": "B05",
      "intent": "把同一种协调运动扩展到一整张图",
      "visual": "视角拉回笔尖，滑架接着画完行星弧和几条轨道，原本孤立的一段弧成为整幅线图的一角。",
      "sourceIds": [],
      "narration": [
        "把剩下的角度也走完，两根直轴就能画出整圆。",
        "再换一组坐标和步调，同一支笔还能画轨道。",
        "纸上那片星空，是两台电机一步一步走出来的。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1707,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 119,
      text: "只会横移和竖移的两台电机，怎么画出一段圆弧？",
      subs: [
        {from: 27, to: 119, text: "只会横移和竖移的两台电机，怎么画出一段圆弧？", chars: [28, 32, 36, 41, 46, 51, 55, 60, 62, 65, 70, 73, 73, 82, 88, 91, 95, 98, 102, 105, 110, 110]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 144,
      to: 222,
      text: "看这个交点，笔尖始终被两根直导轨夹着。",
      subs: [
        {from: 144, to: 222, text: "看这个交点，笔尖始终被两根直导轨夹着。", chars: [145, 149, 152, 154, 159, 159, 169, 174, 179, 183, 186, 191, 194, 199, 203, 206, 211, 216, 216]},
      ],
    },
    {
      id: "S03",
      beatId: "B02",
      from: 261,
      to: 355,
      text: "先让横轴走完，再让竖轴出发，笔会拐个直角。",
      subs: [
        {from: 261, to: 355, text: "先让横轴走完，再让竖轴出发，笔会拐个直角。", chars: [262, 266, 270, 274, 279, 282, 282, 300, 303, 306, 311, 314, 319, 319, 325, 332, 337, 340, 344, 348, 348]},
      ],
    },
    {
      id: "S04",
      beatId: "B02",
      from: 364,
      to: 441,
      text: "让两轴同时匀速走，笔尖就划出一条斜直线。",
      subs: [
        {from: 364, to: 441, text: "让两轴同时匀速走，笔尖就划出一条斜直线。", chars: [365, 369, 372, 377, 381, 386, 389, 394, 394, 403, 407, 411, 414, 417, 421, 423, 426, 431, 434, 434]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 450,
      to: 527,
      text: "问题落在每一小步，两边究竟应该各走多远？",
      subs: [
        {from: 450, to: 527, text: "问题落在每一小步，两边究竟应该各走多远？", chars: [450, 456, 460, 463, 467, 470, 471, 476, 476, 487, 491, 495, 500, 503, 506, 510, 513, 517, 521, 521]},
      ],
    },
    {
      id: "S06",
      beatId: "B03",
      from: 570,
      to: 657,
      text: "从圆心拉一根半径，让它按相同的角度转几次。",
      subs: [
        {from: 570, to: 657, text: "从圆心拉一根半径，让它按相同的角度转几次。", chars: [572, 575, 579, 584, 587, 589, 593, 596, 596, 608, 614, 617, 625, 631, 634, 636, 639, 643, 646, 651, 651]},
      ],
    },
    {
      id: "S07",
      beatId: "B03",
      from: 666,
      to: 756,
      text: "每转一次，记下圆周上那个点的横坐标和竖坐标。",
      subs: [
        {from: 666, to: 756, text: "每转一次，记下圆周上那个点的横坐标和竖坐标。", chars: [666, 671, 674, 677, 677, 689, 695, 698, 703, 707, 710, 714, 716, 719, 724, 728, 733, 737, 742, 745, 748, 748]},
      ],
    },
    {
      id: "S08",
      beatId: "B03",
      from: 765,
      to: 843,
      text: "从圆的最右侧往上画，起初竖着走得多。",
      subs: [
        {from: 765, to: 843, text: "从圆的最右侧往上画，起初竖着走得多。", chars: [766, 771, 774, 777, 781, 785, 792, 801, 804, 804, 814, 818, 822, 827, 829, 833, 836, 836]},
      ],
    },
    {
      id: "S09",
      beatId: "B03",
      from: 852,
      to: 936,
      text: "越靠近顶端，横着走得越多，竖着走得越少。",
      subs: [
        {from: 852, to: 936, text: "越靠近顶端，横着走得越多，竖着走得越少。", chars: [854, 858, 862, 866, 870, 870, 881, 886, 890, 893, 896, 900, 900, 910, 916, 919, 923, 925, 929, 929]},
      ],
    },
    {
      id: "S10",
      beatId: "B04",
      from: 981,
      to: 1066,
      text: "控制器把这些位移换成两台电机的步进脉冲。",
      subs: [
        {from: 981, to: 1066, text: "控制器把这些位移换成两台电机的步进脉冲。", chars: [983, 987, 991, 994, 997, 1001, 1004, 1007, 1015, 1026, 1029, 1034, 1038, 1042, 1047, 1049, 1053, 1055, 1060, 1060]},
      ],
    },
    {
      id: "S11",
      beatId: "B04",
      from: 1075,
      to: 1162,
      text: "横步和竖步交错发出，笔尖就经过一个个近似位置。",
      subs: [
        {from: 1075, to: 1162, text: "横步和竖步交错发出，笔尖就经过一个个近似位置。", chars: [1075, 1081, 1085, 1088, 1092, 1095, 1099, 1103, 1107, 1107, 1114, 1122, 1125, 1128, 1132, 1136, 1139, 1142, 1145, 1149, 1153, 1156, 1156]},
      ],
    },
    {
      id: "S12",
      beatId: "B04",
      from: 1171,
      to: 1272,
      text: "放大看能找到微小的台阶，步距越小就越难察觉。",
      subs: [
        {from: 1171, to: 1272, text: "放大看能找到微小的台阶，步距越小就越难察觉。", chars: [1171, 1177, 1180, 1185, 1198, 1201, 1204, 1208, 1211, 1213, 1218, 1218, 1225, 1232, 1235, 1238, 1244, 1255, 1258, 1262, 1266, 1266]},
      ],
    },
    {
      id: "S13",
      beatId: "B04",
      from: 1281,
      to: 1383,
      text: "当台阶比墨线还窄，纸上的弧看起来就很顺。",
      subs: [
        {from: 1281, to: 1383, text: "当台阶比墨线还窄，纸上的弧看起来就很顺。", chars: [1282, 1287, 1292, 1297, 1300, 1305, 1310, 1314, 1314, 1322, 1331, 1335, 1338, 1347, 1361, 1366, 1369, 1373, 1376, 1376]},
      ],
    },
    {
      id: "S14",
      beatId: "B05",
      from: 1408,
      to: 1486,
      text: "把剩下的角度也走完，两根直轴就能画出整圆。",
      subs: [
        {from: 1408, to: 1486, text: "把剩下的角度也走完，两根直轴就能画出整圆。", chars: [1408, 1413, 1417, 1421, 1423, 1426, 1430, 1432, 1436, 1436, 1443, 1450, 1454, 1458, 1463, 1465, 1468, 1471, 1475, 1479, 1479]},
      ],
    },
    {
      id: "S15",
      beatId: "B05",
      from: 1495,
      to: 1567,
      text: "再换一组坐标和步调，同一支笔还能画轨道。",
      subs: [
        {from: 1495, to: 1567, text: "再换一组坐标和步调，同一支笔还能画轨道。", chars: [1495, 1500, 1503, 1507, 1510, 1513, 1518, 1521, 1525, 1525, 1531, 1537, 1541, 1544, 1548, 1551, 1554, 1557, 1562, 1562]},
      ],
    },
    {
      id: "S16",
      beatId: "B05",
      from: 1576,
      to: 1653,
      text: "纸上那片星空，是两台电机一步一步走出来的。",
      subs: [
        {from: 1576, to: 1653, text: "纸上那片星空，是两台电机一步一步走出来的。", chars: [1578, 1581, 1586, 1588, 1591, 1596, 1596, 1608, 1612, 1616, 1619, 1623, 1627, 1630, 1633, 1636, 1639, 1643, 1647, 1649, 1649]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "让只能平移的装置先画出一段令人意外的弧", from: 1, to: 248, sentenceStartIdx: 0, sentenceCount: 2},
    {id: "B02", intent: "用开错的移动方式建立两个坐标轴", from: 249, to: 557, sentenceStartIdx: 2, sentenceCount: 3},
    {id: "B03", intent: "展示圆上采样点投到两根轴上的规律", from: 558, to: 968, sentenceStartIdx: 5, sentenceCount: 4},
    {id: "B04", intent: "放大局部，用步进粒度解释近似曲线", from: 969, to: 1395, sentenceStartIdx: 9, sentenceCount: 4},
    {id: "B05", intent: "把同一种协调运动扩展到一整张图", from: 1396, to: 1707, sentenceStartIdx: 13, sentenceCount: 3},
  ],
  beatGrid: {
    track: "classical-vibes-2-684.mp3",
    bpm: 136,
    reliable: true,
    beats_s: [0.0697, 0.4644, 0.9056, 1.3235, 1.7647, 2.1827, 2.6239, 3.0418, 3.483, 3.901, 4.3421, 4.7601, 5.178, 5.6192, 6.0372, 6.4784, 6.9195, 7.3375, 7.7555, 8.1966, 8.6146, 9.0558, 9.4737, 9.9149, 10.3329, 10.7741, 11.192, 11.61, 12.0512, 12.4691, 12.9103, 13.3283, 13.7694, 14.1874, 14.6054, 15.0465, 15.4645, 15.9057, 16.3236, 16.7648, 17.1828, 17.6239, 18.0419, 18.4831, 18.901, 19.319, 19.7602, 20.1781, 20.6193, 21.0373, 21.4785, 21.8964, 22.3376, 22.7556, 23.1967, 23.6147, 24.0559, 24.4738, 24.915, 25.333, 25.7509, 26.1921, 26.6101, 27.0512, 27.4692, 27.9104, 28.3283, 28.7695, 29.1875, 29.6287, 30.0466, 30.4878, 30.9058, 31.3237, 31.7649, 32.1829, 32.624, 33.042, 33.4832, 33.9011, 34.3423, 34.7603, 35.1782, 35.6194, 36.0374, 36.4785, 36.8965, 37.3377, 37.7556, 38.1968, 38.6148, 39.056, 39.4739, 39.9151, 40.3331, 40.751, 41.1922, 41.6102, 42.0513, 42.4693, 42.9105, 43.3284, 43.7696, 44.1876, 44.6288, 45.0467, 45.4647, 45.9059, 46.3238, 46.765, 47.1829, 47.6241, 48.0421, 48.4833, 48.9012, 49.3424, 49.7604, 50.2015, 50.6195, 51.0375, 51.4786, 51.8966, 52.3378, 52.779, 53.1969, 53.6381, 54.0561, 54.474, 54.9152, 55.3332, 55.7743, 56.1923, 56.6335, 57.0514, 57.4926, 57.9106, 58.3517, 58.7697, 59.1877, 59.6288, 60.0468, 60.488, 60.9059, 61.3239, 61.7651, 62.183, 62.6242, 63.0422, 63.4834, 63.9013, 64.3425, 64.7605, 65.2016, 65.6196, 66.0376, 66.4787, 66.8967, 67.3379, 67.7558, 68.197, 68.6382, 69.0561, 69.4741, 69.9153, 70.3332, 70.7744, 71.1924, 71.6336, 72.0515, 72.4695, 72.9107, 73.3286, 73.7698, 74.1878, 74.6289, 75.0469, 75.4881, 75.906, 76.324, 76.7652, 77.1831, 77.6243, 78.0423, 78.4834, 78.9246, 79.3426, 79.7605, 80.2017, 80.6197, 81.0609, 81.4788, 81.8968, 82.338, 82.7559, 83.1739, 83.6151, 84.033, 84.4742, 84.8922, 85.3333, 85.7745, 86.1925, 86.6104, 87.0516, 87.4696, 87.9107, 88.3287, 88.7467, 89.1878, 89.6058, 90.047, 90.4649, 90.9061, 91.3241, 91.7653, 92.2064, 92.6244, 93.0424, 93.4835, 93.9015, 94.3427, 94.7606, 95.1786, 95.6198, 96.0377, 96.4789, 96.8969, 97.338, 97.756, 98.1972, 98.6151, 99.0563, 99.4743, 99.8922, 100.3334, 100.7514, 101.1926, 101.6105, 102.0517, 102.4697, 102.9108, 103.3288, 103.77, 104.1879, 104.6291, 105.0471, 105.4883, 105.9062, 106.3242, 106.7654, 107.1833, 107.6245, 108.0424, 108.4836, 108.9016, 109.3428, 109.7607, 110.2019, 110.6199, 111.0378, 111.479, 111.897, 112.3381, 112.7561, 113.1973, 113.6152, 114.0564, 114.4744, 114.8923, 115.3335, 115.7515, 116.1927, 116.6338, 117.0518, 117.4698, 117.9109, 118.3289, 118.7701, 119.188, 119.6292, 120.0472, 120.4651, 120.9063, 121.3475, 121.7654, 122.2298, 122.6942, 123.1586, 123.623, 124.1107, 124.5518, 124.993, 125.4574, 125.8986, 126.363, 126.8042, 127.2454, 127.7098, 128.1741, 128.6385, 129.0797, 129.5209, 129.9621, 130.4033, 130.8444, 131.2856, 131.7268, 132.168, 132.6092, 133.0503, 133.4915, 133.9327, 134.3739, 134.8151, 135.2562, 135.6974, 136.1386, 136.5798, 137.021],
    downbeats_s: [0.0697, 1.7647, 3.483, 5.178, 6.9195, 8.6146, 10.3329, 12.0512, 13.7694, 15.4645, 17.1828, 18.901, 20.6193, 22.3376, 24.0559, 25.7509, 27.4692, 29.1875, 30.9058, 32.624, 34.3423, 36.0374, 37.7556, 39.4739, 41.1922, 42.9105, 44.6288, 46.3238, 48.0421, 49.7604, 51.4786, 53.1969, 54.9152, 56.6335, 58.3517, 60.0468, 61.7651, 63.4834, 65.2016, 66.8967, 68.6382, 70.3332, 72.0515, 73.7698, 75.4881, 77.1831, 78.9246, 80.6197, 82.338, 84.033, 85.7745, 87.4696, 89.1878, 90.9061, 92.6244, 94.3427, 96.0377, 97.756, 99.4743, 101.1926, 102.9108, 104.6291, 106.3242, 108.0424, 109.7607, 111.479, 113.1973, 114.8923, 116.6338, 118.3289, 120.0472, 121.7654, 123.623, 125.4574, 127.2454, 129.0797, 130.8444, 132.6092, 134.3739, 136.1386],
  },
};

type Point = readonly [number, number];

function sampleArc(cx: number, cy: number, r: number, a0Deg: number, a1Deg: number, steps: number): Point[] {
  return Array.from({length: steps + 1}, (_, i) => {
    const a = ((a0Deg + ((a1Deg - a0Deg) * i) / steps) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)] as const;
  });
}

function sampleEllipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotDeg: number,
  steps: number,
  a0Deg = 0,
  a1Deg = 360,
): Point[] {
  const rad = (rotDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return Array.from({length: steps + 1}, (_, i) => {
    const a = ((a0Deg + ((a1Deg - a0Deg) * i) / steps) * Math.PI) / 180;
    const lx = rx * Math.cos(a);
    const ly = ry * Math.sin(a);
    return [cx + lx * c - ly * s, cy + lx * s + ly * c] as const;
  });
}

function sampleStaircaseArc(cx: number, cy: number, r: number, a0Deg: number, a1Deg: number, steps: number): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((a0Deg + ((a1Deg - a0Deg) * i) / steps) * Math.PI) / 180;
    const x = cx + r * Math.cos(a);
    const y = cy - r * Math.sin(a);
    if (i > 0) {
      const prev = pts[pts.length - 1];
      pts.push([prev[0], y]);
    }
    pts.push([x, y]);
  }
  return pts;
}

function samplePulseTrain(x0: number, y0: number, width: number, amp: number, periods: number, phaseOffset: number): Point[] {
  const pts: Point[] = [[x0, y0]];
  const stepW = width / (periods * 2);
  for (let i = 0; i < periods; i++) {
    const sx = x0 + (i * 2 + phaseOffset) * stepW;
    const clampedStart = Math.min(x0 + width, Math.max(x0, sx));
    const clampedMid = Math.min(x0 + width, Math.max(x0, sx + stepW * 0.85));
    const clampedEnd = Math.min(x0 + width, Math.max(x0, sx + stepW * 1.65));
    pts.push([clampedStart, y0], [clampedStart, y0 - amp], [clampedMid, y0 - amp], [clampedMid, y0], [clampedEnd, y0]);
  }
  pts.push([x0 + width, y0]);
  return pts;
}

function polylineD(pts: readonly Point[]): string {
  return pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
}

function buildPlan(time: ReturnType<typeof useFilm>['time']) {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');

  const mArc = time.mark('圆弧', {beatId: 'B01'});
  const mCross = time.mark('交点', {beatId: 'B01'});

  const mXFirst = time.mark('横轴走完', {beatId: 'B02'});
  const mCorner = time.mark('拐个直角', {beatId: 'B02'});
  const mUniform = time.mark('同时匀速走', {beatId: 'B02'});
  const mDiag = time.mark('斜直线', {beatId: 'B02'});

  const mRadius = time.mark('半径', {beatId: 'B03'});
  const mEqualAng = time.mark('相同的角度', {beatId: 'B03'});
  const mCoords = time.mark('横坐标和竖坐标', {beatId: 'B03'});
  const mVertMore = time.mark('竖着走得多', {beatId: 'B03'});
  const mTop = time.mark('靠近顶端', {beatId: 'B03'});
  const mHorizMore = time.mark('横着走得越多', {beatId: 'B03'});

  const mPulses = time.mark('步进脉冲', {beatId: 'B04'});
  const mInterleave = time.mark('交错发出', {beatId: 'B04'});
  const mZoomIn = time.mark('放大看', {beatId: 'B04'});
  const mSmaller = time.mark('步距越小', {beatId: 'B04'});
  const mSmooth = time.mark('比墨线还窄', {beatId: 'B04'});

  const mFullCircle = time.mark('整圆', {beatId: 'B05'});
  const mOrbits = time.mark('画轨道', {beatId: 'B05'});

  const camKeys: CameraKeyframe[] = [
    {frame: 1, cx: 900, cy: 520, zoom: 0.96},
    {frame: mArc, cx: 960, cy: 490, zoom: 1.04, ease: 'inOutCubic'},
    {frame: mCross + 12, cx: 1005, cy: 508, zoom: 1.1, ease: 'inOutCubic'},
    {frame: b1.to, cx: 980, cy: 485, zoom: 1.01, ease: 'inOutCubic'},
    {frame: b2.from + 46, cx: 2860, cy: 488, zoom: 0.98, ease: 'inOutCubic'},
    {frame: mDiag, cx: 2930, cy: 480, zoom: 1.05, ease: 'inOutCubic'},
    {frame: b2.to, cx: 2880, cy: 485, zoom: 0.99, ease: 'inOutCubic'},
    {frame: b3.from + 48, cx: 4740, cy: 488, zoom: 0.98, ease: 'inOutCubic'},
    {frame: mVertMore + 10, cx: 4890, cy: 545, zoom: 1.1, ease: 'inOutCubic'},
    {frame: mTop + 12, cx: 4750, cy: 435, zoom: 1.12, ease: 'inOutCubic'},
    {frame: b3.to, cx: 4760, cy: 485, zoom: 1.0, ease: 'inOutCubic'},
    {frame: b4.from, cx: 2800, cy: 1640, zoom: 1.02, ease: 'cut'},
    {frame: mPulses, cx: 2820, cy: 1650, zoom: 1.08, ease: 'inOutCubic'},
    {frame: mInterleave, cx: 2800, cy: 1660, zoom: 1.1, ease: 'inOutCubic'},
    {frame: mZoomIn + 8, cx: 2855, cy: 1662, zoom: 1.28, ease: 'inOutCubic'},
    {frame: mSmaller + 12, cx: 2858, cy: 1665, zoom: 1.32, ease: 'inOutCubic'},
    {frame: mSmooth + 10, cx: 2825, cy: 1650, zoom: 1.08, ease: 'inOutCubic'},
    {frame: b4.to, cx: 2820, cy: 1650, zoom: 1.0, ease: 'inOutCubic'},
    {frame: b5.from + 12, cx: 960, cy: 1650, zoom: 1.06, ease: 'inOutCubic'},
    {frame: mOrbits + 6, cx: 960, cy: 1635, zoom: 0.98, ease: 'inOutCubic'},
    {frame: b5.to, cx: 960, cy: 1620, zoom: 0.92, ease: 'inOutCubic'},
  ];

  const titles = {
    b1: {id: 'b1-title', text: '两轴画圆', x: 250, y: 112, size: 74, startFrame: 12, endFrame: 56, toFrame: b1.to},
    b2: {id: 'b2-title', text: '直轴对比', x: 2150, y: 100, size: 72, startFrame: b2.from + 10, endFrame: b2.from + 54, toFrame: b2.to},
    b3: {id: 'b3-title', text: '等角投影', x: 4030, y: 100, size: 72, startFrame: b3.from + 12, endFrame: b3.from + 58, toFrame: b3.to},
    b4: {id: 'b4-title', text: '微步逼近', x: 2202, y: 1312, size: 72, startFrame: b4.from + 12, endFrame: b4.from + 58, toFrame: b4.to},
    b5: {id: 'b5-title', text: '步进成星空', x: 376, y: 1246, size: 72, startFrame: b5.from + 10, endFrame: b5.from + 64, toFrame: b5.to},
  } as const;

  const pins = {
    b1Cross: {id: 'b1-pin-cross', text: '滑架交点', x: 1175, y: 315, width: 265, height: 74, size: 48, startFrame: mCross - 6, toFrame: b1.to},
    b2Corner: {id: 'b2-pin-corner', text: '拐出直角', x: 2210, y: 275, width: 250, height: 72, size: 46, startFrame: mCorner, toFrame: b2.to},
    b2Diag: {id: 'b2-pin-diag', text: '斜直线', x: 3320, y: 645, width: 220, height: 72, size: 46, startFrame: mDiag, toFrame: b2.to},
    b3Vert: {id: 'b3-pin-vert', text: '起初竖多', x: 5060, y: 565, width: 255, height: 72, size: 46, startFrame: mVertMore, toFrame: b3.to},
    b3Horiz: {id: 'b3-pin-horiz', text: '顶端横多', x: 4990, y: 205, width: 255, height: 72, size: 46, startFrame: mTop, toFrame: b3.to},
    b4Coarse: {id: 'b4-pin-coarse', text: '粗步台阶', x: 2460, y: 1785, width: 255, height: 72, size: 46, startFrame: mInterleave, toFrame: b4.to},
    b4Fine: {id: 'b4-pin-fine', text: '微步平滑', x: 3265, y: 1335, width: 255, height: 72, size: 46, startFrame: mSmaller, toFrame: b4.to},
    b5Circle: {id: 'b5-pin-circle', text: '整圆闭环', x: 250, y: 1790, width: 255, height: 72, size: 46, startFrame: mFullCircle, toFrame: b5.to},
    b5Orbit: {id: 'b5-pin-orbit', text: '双轴轨道', x: 1410, y: 1790, width: 255, height: 72, size: 46, startFrame: mOrbits, toFrame: b5.to},
  } as const;

  return {
    b1, b2, b3, b4, b5,
    mArc, mCross,
    mXFirst, mCorner, mUniform, mDiag,
    mRadius, mEqualAng, mCoords, mVertMore, mTop, mHorizMore,
    mPulses, mInterleave, mZoomIn, mSmaller, mSmooth,
    mFullCircle, mOrbits,
    camKeys,
    titles,
    pins,
  };
}

const B1_ARC = sampleArc(640, 770, 460, 0, 90, 48);
const B2_REF_LEFT = sampleArc(2240, 700, 420, 0, 90, 36);
const B2_CORNER: Point[] = [[2240, 280], [2660, 280], [2660, 700]];
const B2_REF_RIGHT = sampleArc(3040, 700, 420, 0, 90, 36);
const B2_DIAG: Point[] = [[3040, 280], [3460, 700]];
const B3_ARC = sampleArc(4440, 740, 440, 0, 90, 54);
const B4_REF_ARC = sampleArc(2840, 1930, 500, 12, 82, 56);
const B4_COARSE = sampleStaircaseArc(2840, 1930, 500, 12, 82, 7);
const B4_MEDIUM = sampleStaircaseArc(2840, 1930, 500, 12, 82, 22);
const B4_FINE = sampleStaircaseArc(2840, 1930, 500, 12, 82, 84);
const B4_PULSE_PANEL = {x: 2192, y: 1425, width: 500, height: 315};
const B4_PULSE_LEFT = B4_PULSE_PANEL.x + 20;
const B4_PULSE_WIDTH = B4_PULSE_PANEL.width - 40;
const B4_PULSE_X = samplePulseTrain(B4_PULSE_LEFT, 1520, B4_PULSE_WIDTH, 56, 5, 0.1);
const B4_PULSE_Y = samplePulseTrain(B4_PULSE_LEFT, 1690, B4_PULSE_WIDTH, 56, 7, 0.35);
const B5_FIRST_QUAD = sampleArc(980, 1650, 195, 0, 90, 30);
const B5_REST_CIRCLE = sampleArc(980, 1650, 195, 90, 360, 72);
const B5_ORBIT_1 = sampleEllipse(980, 1650, 440, 205, -14, 96);
const B5_ORBIT_2 = sampleEllipse(980, 1650, 575, 255, 11, 108);
const B5_COMET = sampleEllipse(980, 1650, 660, 150, -32, 64, -55, 130);

const PlotterMotorBlock: React.FC<{x: number; y: number; angleDeg: number}> = ({x, y, angleDeg}) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke={PLOTTER_COLORS.ink}>
    <rect x={-30} y={-30} width={60} height={60} rx={6} fill={PLOTTER_COLORS.gantry} strokeWidth={2.2} />
    <rect x={-22} y={-22} width={44} height={44} rx={4} fill={PLOTTER_COLORS.paperLight} stroke={PLOTTER_COLORS.graphite} strokeWidth={1.2} />
    {[
      [-24, -24],
      [24, -24],
      [-24, 24],
      [24, 24],
    ].map(([sx, sy], i) => (
      <circle key={i} cx={sx} cy={sy} r={2.3} fill={PLOTTER_COLORS.graphite} stroke="none" />
    ))}
    <circle r={16} stroke={PLOTTER_COLORS.axis} strokeWidth={1.8} fill="#edf3f9" />
    <g transform={`rotate(${angleDeg.toFixed(1)})`}>
      <line x1={-13} y1={0} x2={13} y2={0} stroke={PLOTTER_COLORS.ink} strokeWidth={2.4} strokeLinecap="round" />
      <circle cx={10} cy={0} r={2.8} fill={PLOTTER_COLORS.brass} stroke={PLOTTER_COLORS.ink} strokeWidth={1.2} />
    </g>
  </g>
);

const SketchPlotterDemoScene: React.FC = () => {
  const {frame, width, height, safeBottom, time} = useFilm();
  const plan = React.useMemo(() => buildPlan(time), [time]);
  const cam = cameraAt(frame, plan.camKeys);

  // Live B01 stepper shaft rotation proportional to arc progress
  // Synchronize both axes and the drawn arc. Reach the 45-degree crossing on the cue.
  const b1Action = actionAt(frame, plan.mCross, 'inertia', {drive: 8, prep: 8, settle: 8});
  const b1P = .43 * easeInOutCubic(seg(frame,1,plan.mCross-7)) + .07*b1Action.progress
    + .5*easeInOutCubic(seg(frame,plan.mCross+3,plan.b1.to-14));
  const b1Theta = b1P * Math.PI/2;
  const b1ShaftX = (1 - Math.cos(b1Theta)) * 420;
  const b1ShaftY = Math.sin(b1Theta) * 420;

  // B03 rotating radius arm across 6 equal 15-degree steps (matches PlotterPathDraw eased progress)
  const b3Raw = seg(frame, plan.mRadius, plan.mTop + 42);
  const b3ArmP = 0.42 * b3Raw + 0.58 * easeInOutCubic(b3Raw);
  const b3AngleRad = (b3ArmP * Math.PI) / 2;
  const b3TipX = 4440 + 440 * Math.cos(b3AngleRad);
  const b3TipY = 740 - 440 * Math.sin(b3AngleRad);
  const b3Samples = [0, 15, 30, 45, 60, 75, 90];

  // B05 live orbital planets orbiting gently along drawn ellipses
  const b5OrbPhase = (frame - plan.mOrbits) * 0.032;
  const orb1A = 0.6 + b5OrbPhase;
  const orb2A = 2.4 - b5OrbPhase * 0.72;
  const rad1 = (-14 * Math.PI) / 180;
  const rad2 = (11 * Math.PI) / 180;
  const p1x = 980 + 440 * Math.cos(orb1A) * Math.cos(rad1) - 205 * Math.sin(orb1A) * Math.sin(rad1);
  const p1y = 1650 + 440 * Math.cos(orb1A) * Math.sin(rad1) + 205 * Math.sin(orb1A) * Math.cos(rad1);
  const p2x = 980 + 575 * Math.cos(orb2A) * Math.cos(rad2) - 255 * Math.sin(orb2A) * Math.sin(rad2);
  const p2y = 1650 + 575 * Math.cos(orb2A) * Math.sin(rad2) + 255 * Math.sin(orb2A) * Math.cos(rad2);
  const b5OrbitAlpha = easeOutCubic(seg(frame, plan.mOrbits + 12, plan.mOrbits + 34));

  return (
    <div className="sketch-plotter-demo" style={{position: 'relative', width, height, overflow: 'hidden'}}>
      <style>{`
        .sketch-plotter-demo pattern[id^="plotter-grid-"] > path:first-child { stroke-width: 1.05; }
        .sketch-plotter-demo pattern[id^="plotter-grid-"] > path:last-child { stroke-width: 1.9; }
        .sketch-plotter-demo [stroke-dasharray]:not([pathLength]) {
          stroke: #3a4e66;
          stroke-width: 2.7;
          opacity: 0.94;
        }
      `}</style>
      <PlotterPaperStage cam={cam} worldWidth={5800} worldHeight={2400}>
        {/* ZONE 1 (B01): Dual Straight Rails Drawing a Clean Quarter Arc */}
        <g>
          <PlotterSheetFrame x={160} y={82} width={1620} height={776} dwgNo="DWG-01" titleAscii="DUAL-AXIS ARC" />
          <HighlighterSweep x={238} y={128} width={332} height={60} tone="yellow" startFrame={1} endFrame={26} />
          <PlotterStrokeLine {...plan.titles.b1} strokeWidth={3.6} />

          {/* Mechanical XY guide rail frame */}
          <g fill="none">
            <path d="M 270 235 H 1460 M 270 245 H 1460" stroke={PLOTTER_COLORS.graphite} strokeWidth={2.2} />
            <path d="M 270 235 V 770 M 280 235 V 770" stroke={PLOTTER_COLORS.graphite} strokeWidth={2.2} />
            <circle cx={640} cy={770} r={460} strokeDasharray="8 8" />
            <path d="M 622 770 H 658 M 640 752 V 788" stroke={PLOTTER_COLORS.axis} strokeWidth={1.8} />
            <path d={`M 640 770 L ${640 + 460 * Math.cos(b1Theta)} ${770 - 460 * Math.sin(b1Theta)}`}
              strokeDasharray="5 6" />
          </g>
          <PlotterMotorBlock x={1488} y={240} angleDeg={b1ShaftX + b1Action.recoil * 7} />
          <PlotterMotorBlock x={275} y={796} angleDeg={b1ShaftY - b1Action.recoil * 5} />

          <PlotterPathDraw
            points={B1_ARC}
            travel={b1P}
            startFrame={1}
            endFrame={plan.b1.to - 14}
            stroke={PLOTTER_COLORS.ink}
            strokeWidth={5.2}
            carriage={{railX: 275, railY: 240}}
            eased
          />
          <HairlineDimension from={[640, 770]} to={[1100, 770]} offset={40} stroke={PLOTTER_COLORS.graphite} />

          {frame >= plan.pins.b1Cross.startFrame && (
            <PlotterCalloutPin {...plan.pins.b1Cross} target={[965, 445]} tone="mint" startFrame={plan.pins.b1Cross.startFrame} />
          )}
        </g>

        {/* ZONE 2 (B02): Failed Sequential L-Path vs Uniform Diagonal */}
        <g>
          <PlotterSheetFrame x={2060} y={82} width={1620} height={776} dwgNo="DWG-02" titleAscii="AXIS SYNC TEST" />
          <HighlighterSweep x={2138} y={114} width={320} height={58} tone="yellow" startFrame={plan.b2.from + 4} endFrame={plan.b2.from + 26} />
          <PlotterStrokeLine {...plan.titles.b2} strokeWidth={3.5} />

          {/* Left plot frame: X then Y -> 90-degree corner */}
          <g fill="none">
            <rect x={2155} y={225} width={600} height={530} stroke={PLOTTER_COLORS.index} strokeWidth={2.4} />
            <path d={polylineD(B2_REF_LEFT)} strokeDasharray="7 8" />
            <circle cx={2240} cy={280} r={6} fill={PLOTTER_COLORS.axis} />
            <circle cx={2660} cy={700} r={6} fill={PLOTTER_COLORS.ink} />
          </g>
          {/* Live stepper drive gauges on Zone 2 frames + sequential L-path vs uniform diagonal */}
          <PlotterMotorBlock x={2755} y={225} angleDeg={seg(frame, plan.b2.from + 10, plan.mCorner + 16) * 420} />
          <PlotterMotorBlock x={3555} y={225} angleDeg={seg(frame, plan.mCorner + 10, plan.mDiag + 26) * 420} />

          {/* Pre-stroke rapid carriage approach onto L-path origin */}
          <PlotterPenTravel
            from={[2155, 225]}
            to={B2_CORNER[0]}
            startFrame={plan.b2.from + 12}
            endFrame={plan.mXFirst - 7}
            railX={2155}
            railY={225}
          />
          <HighlighterSweep x={2595} y={240} width={115} height={95} tone="coral" startFrame={plan.mCorner} endFrame={plan.mCorner + 20} />
          <PlotterPathDraw
            points={B2_CORNER}
            startFrame={plan.mXFirst - 6}
            endFrame={plan.mCorner + 18}
            stroke={PLOTTER_COLORS.ink}
            strokeWidth={4.8}
            carriage={{railX: 2155, railY: 225}}
            eased
          />
          <PlotterPenTravel
            from={B2_CORNER[B2_CORNER.length - 1]}
            to={B2_DIAG[0]}
            startFrame={plan.mCorner + 19}
            endFrame={plan.mUniform - 5}
            railX={2155}
            railY={225}
          />
          <HairlineDimension from={[2240, 280]} to={[2660, 280]} offset={-36} stroke={PLOTTER_COLORS.graphite} />
          {frame >= plan.pins.b2Corner.startFrame && (
            <PlotterCalloutPin {...plan.pins.b2Corner} target={[2660, 280]} tone="coral" startFrame={plan.pins.b2Corner.startFrame} />
          )}

          {/* Right plot frame: Uniform X & Y -> straight 45° diagonal */}
          <g fill="none">
            <rect x={2955} y={225} width={600} height={530} stroke={PLOTTER_COLORS.index} strokeWidth={2.4} />
            <path d={polylineD(B2_REF_RIGHT)} strokeDasharray="7 8" />
            <circle cx={3040} cy={280} r={7} fill={PLOTTER_COLORS.axis} />
            <circle cx={3460} cy={700} r={7} fill={PLOTTER_COLORS.ink} />
          </g>
          <HighlighterSweep x={3175} y={445} width={155} height={74} tone="yellow" startFrame={plan.mDiag} endFrame={plan.mDiag + 20} />
          <PlotterPathDraw
            points={B2_DIAG}
            startFrame={plan.mUniform - 4}
            endFrame={plan.mDiag + 30}
            stroke={PLOTTER_COLORS.ink}
            strokeWidth={4.8}
            carriage={{railX: 2955, railY: 225}}
            eased
          />
          <HairlineDimension from={[3460, 280]} to={[3460, 700]} offset={36} stroke={PLOTTER_COLORS.graphite} />
          {frame >= plan.pins.b2Diag.startFrame && (
            <PlotterCalloutPin {...plan.pins.b2Diag} target={[3250, 490]} tone="yellow" startFrame={plan.pins.b2Diag.startFrame} />
          )}
        </g>

        {/* ZONE 3 (B03): Equal-Angle Radius Sampling & Synchronized XY Step-Rate Plots */}
        <g>
          <PlotterSheetFrame x={3920} y={82} width={1740} height={776} dwgNo="DWG-03" titleAscii="POLAR-XY RATE" specText="STEP 1/16" />
          <HighlighterSweep x={4018} y={114} width={320} height={58} tone="mint" startFrame={plan.b3.from + 6} endFrame={plan.b3.from + 28} />
          <PlotterStrokeLine {...plan.titles.b3} strokeWidth={3.5} />

          {/* Left quadrant blueprint underdrawing: gantry rails, quarter-circle construction, radial rays & axis labels */}
          <g fill="none">
            <rect x={4365} y={222} width={605} height={14} rx={3} fill={PLOTTER_COLORS.gantry} stroke={PLOTTER_COLORS.ink} strokeWidth={1.6} />
            <rect x={4365} y={222} width={14} height={518} rx={3} fill={PLOTTER_COLORS.gantry} stroke={PLOTTER_COLORS.ink} strokeWidth={1.6} />
            <path d="M 4390 740 H 4960 M 4440 236 V 790" stroke={PLOTTER_COLORS.ink} strokeWidth={2.4} />
            {/* Faint graphite compass construction quarter-circle & radial guide rays */}
            <path d={polylineD(B3_ARC)} stroke={PLOTTER_COLORS.pencil} strokeWidth={2} strokeDasharray="8 7" opacity={0.78} />
            {b3Samples.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={`ray-${deg}`}
                  x1={4440}
                  y1={740}
                  x2={4440 + 440 * Math.cos(rad)}
                  y2={740 - 440 * Math.sin(rad)}
                  stroke={PLOTTER_COLORS.pencil}
                  strokeWidth={1.2}
                  strokeDasharray="4 6"
                  opacity={0.52}
                />
              );
            })}
            <circle cx={4440} cy={740} r={7} fill={PLOTTER_COLORS.brass} stroke={PLOTTER_COLORS.ink} strokeWidth={1.8} />
            {/* Shaded live XY projection bands on axes */}
            {frame >= plan.mRadius && (
              <>
                <line x1={4440} y1={740} x2={b3TipX} y2={740} stroke={PLOTTER_COLORS.mint} strokeWidth={8} opacity={0.78} />
                <line x1={4440} y1={740} x2={4440} y2={b3TipY} stroke={PLOTTER_COLORS.yellow} strokeWidth={8} opacity={0.78} />
                <line x1={b3TipX} y1={b3TipY} x2={b3TipX} y2={740} stroke={PLOTTER_COLORS.axis} strokeWidth={1.6} strokeDasharray="5 5" />
                <line x1={b3TipX} y1={b3TipY} x2={4440} y2={b3TipY} stroke={PLOTTER_COLORS.axis} strokeWidth={1.6} strokeDasharray="5 5" />
              </>
            )}
          </g>
          <PlotterMotorBlock x={4372} y={229} angleDeg={b3ArmP * 360} />

          {/* Clean ASCII/math drafting labels for left quadrant (ZERO new Hanzi) */}
          <foreignObject x={4376} y={752} width={110} height={32}>
            <div style={{fontFamily: FONT_MONO, fontSize: 16, fontWeight: 700, color: PLOTTER_COLORS.ink}}>O(0,0)</div>
          </foreignObject>
          <foreignObject x={4882} y={748} width={96} height={32}>
            <div style={{fontFamily: FONT_MONO, fontSize: 15, fontWeight: 700, color: PLOTTER_COLORS.axis}}>X = R·cosθ</div>
          </foreignObject>
          <foreignObject x={4456} y={244} width={116} height={32}>
            <div style={{fontFamily: FONT_MONO, fontSize: 15, fontWeight: 700, color: PLOTTER_COLORS.axis}}>Y = R·sinθ</div>
          </foreignObject>
          {[0, 30, 45, 60, 90].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const lx = deg === 90 ? 4394 : 4440 + 486 * Math.cos(rad) - 20;
            const ly = deg === 90 ? 286 : 740 - 486 * Math.sin(rad) - 14;
            return (
              <foreignObject key={`lbl-${deg}`} x={lx} y={ly} width={44} height={26}>
                <div style={{fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700, color: PLOTTER_COLORS.graphite, textAlign: 'center'}}>
                  {deg}°
                </div>
              </foreignObject>
            );
          })}

          {/* Left-side supplementary drafting notes below title */}
          <g transform="translate(4005, 250)">
            <rect x={0} y={0} width={315} height={210} rx={4} fill={PLOTTER_COLORS.paperLight} stroke={PLOTTER_COLORS.index} strokeWidth={1.8} />
            <line x1={0} y1={38} x2={315} y2={38} stroke={PLOTTER_COLORS.index} strokeWidth={1.4} />
            <foreignObject x={14} y={6} width={285} height={30}>
              <div style={{fontFamily: FONT_MONO, fontSize: 15, fontWeight: 700, color: PLOTTER_COLORS.axis}}>EQUAL-ANGLE SAMPLING</div>
            </foreignObject>
            <foreignObject x={14} y={48} width={288} height={154}>
              <div style={{fontFamily: FONT_MONO, fontSize: 15, lineHeight: 1.55, color: PLOTTER_COLORS.ink}}>
                <div>RADIUS  R = 440 px</div>
                <div>STEP   Δθ = 15° (6×)</div>
                <div style={{color: PLOTTER_COLORS.axis, fontWeight: 700}}>Δy ∝ R·cos(θ)·Δθ</div>
                <div style={{color: PLOTTER_COLORS.graphite, fontWeight: 700}}>Δx ∝ R·sin(θ)·Δθ</div>
                <div>0°→90° UNIFORM ARC</div>
              </div>
            </foreignObject>
          </g>

          {/* Highlighted vertical big jump (0..15 deg) & horizontal big jump (75..90 deg) */}
          <HighlighterSweep
            x={4895}
            y={620}
            width={62}
            height={120}
            tone="mint"
            startFrame={plan.mVertMore}
            endFrame={plan.mVertMore + 20}
          />
          <HighlighterSweep
            x={4440}
            y={252}
            width={118}
            height={58}
            tone="yellow"
            startFrame={plan.mHorizMore}
            endFrame={plan.mHorizMore + 20}
          />

          {/* Zone 3 gantry pre-position & staggered protractor tick graduations */}
          {[0, 15, 30, 45, 60, 75, 90].map((deg, idx) => {
            const pTick = easeOutCubic(seg(frame, plan.b3.from + 4 + idx * 7, plan.b3.from + 18 + idx * 7));
            if (pTick <= 0) return null;
            const rad = (deg * Math.PI) / 180;
            const r0 = 426;
            const r1 = 440 + 18 * pTick;
            return (
              <line
                key={deg}
                x1={4440 + r0 * Math.cos(rad)}
                y1={740 - r0 * Math.sin(rad)}
                x2={4440 + r1 * Math.cos(rad)}
                y2={740 - r1 * Math.sin(rad)}
                stroke={PLOTTER_COLORS.axis}
                strokeWidth={2.4}
                opacity={0.82 * pTick}
              />
            );
          })}
          <PlotterPenTravel
            from={[4440, 740]}
            to={B3_ARC[0]}
            startFrame={plan.b3.from + 8}
            endFrame={plan.mRadius - 1}
            railX={4390}
            railY={245}
          />
          <PlotterPathDraw
            points={B3_ARC}
            startFrame={plan.mRadius}
            endFrame={plan.mTop + 42}
            stroke={PLOTTER_COLORS.ink}
            strokeWidth={5.2}
            carriage={{railX: 4390, railY: 245}}
            eased
          />
          {/* Live XY projection sliders riding axes during radius sweep */}
          {frame >= plan.mRadius && (
            <g>
              <circle cx={b3TipX} cy={740} r={8} fill={PLOTTER_COLORS.mint} stroke={PLOTTER_COLORS.axis} strokeWidth={2.4} />
              <circle cx={4440} cy={b3TipY} r={8} fill={PLOTTER_COLORS.yellow} stroke={PLOTTER_COLORS.axis} strokeWidth={2.4} />
            </g>
          )}

          {/* Equal-angle spokes & dashed projections */}
          {b3Samples.map((deg, idx) => {
            const reveal = plan.mRadius + (idx / 6) * (plan.mTop + 36 - plan.mRadius);
            if (frame < reveal) return null;
            const rad = (deg * Math.PI) / 180;
            const px = 4440 + 440 * Math.cos(rad);
            const py = 740 - 440 * Math.sin(rad);
            const projAlpha = easeOutCubic(seg(frame, Math.max(reveal, plan.mCoords - 12), Math.max(reveal, plan.mCoords - 12) + 18));
            return (
              <g key={deg} fill="none">
                <line x1={4440} y1={740} x2={px} y2={py} stroke={PLOTTER_COLORS.index} strokeWidth={1.8} />
                <g opacity={projAlpha}>
                  <line x1={px} y1={py} x2={px} y2={740} strokeDasharray="4 5" />
                  <line x1={px} y1={py} x2={4440} y2={py} strokeDasharray="4 5" />
                </g>
                <circle cx={px} cy={py} r={6} fill={idx === 1 || idx === 6 ? PLOTTER_COLORS.axis : PLOTTER_COLORS.ink} />
              </g>
            );
          })}

          {/* Live rotating radius arm */}
          {frame >= plan.mRadius && (
            <g fill="none">
              <line x1={4440} y1={740} x2={b3TipX} y2={b3TipY} stroke={PLOTTER_COLORS.axis} strokeWidth={3.4} />
              <circle cx={b3TipX} cy={b3TipY} r={9} fill={PLOTTER_COLORS.paperLight} stroke={PLOTTER_COLORS.axis} strokeWidth={3} />
            </g>
          )}

          {/* RIGHT PANEL: Live Synchronized Y-STEP & X-STEP Rate Charts + Polar Telemetry */}
          {(() => {
            const thetaDeg = b3ArmP * 90;
            const cosVal = Math.cos(b3AngleRad);
            const sinVal = Math.sin(b3AngleRad);
            const gx0 = 5034;
            const gw = 524;
            const chartPts = (fn: (a: number) => number, yBase: number, amp: number, maxP: number) => {
              if (maxP <= 0) return `${gx0.toFixed(1)},${(yBase - fn(0) * amp).toFixed(1)}`;
              const steps = 28;
              const n = Math.max(1, Math.round(steps * maxP));
              return Array.from({length: n + 1}, (_, i) => {
                const t = (i / n) * maxP;
                const a = (t * Math.PI) / 2;
                return `${(gx0 + t * gw).toFixed(1)},${(yBase - fn(a) * amp).toFixed(1)}`;
              }).join(' ');
            };
            const curX = gx0 + b3ArmP * gw;
            const yBaseTop = 394;
            const yBaseBot = 534;
            const amp = 56;
            const yPlotY = yBaseTop - cosVal * amp;
            const xPlotY = yBaseBot - sinVal * amp;

            return (
              <g>
                {/* Live Polar Telemetry Card (x=5265..5585, right of b3Horiz pin) */}
                <g transform="translate(5265, 176)">
                  <rect x={0} y={0} width={320} height={100} rx={4} fill={PLOTTER_COLORS.paperLight} stroke={PLOTTER_COLORS.ink} strokeWidth={2} />
                  <rect x={0} y={0} width={320} height={28} fill={PLOTTER_COLORS.axis} />
                  <foreignObject x={12} y={2} width={296} height={24}>
                    <div style={{fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700, color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '100%'}}>
                      <span>LIVE TELEMETRY</span>
                      <span>θ = {thetaDeg.toFixed(1)}°</span>
                    </div>
                  </foreignObject>
                  <foreignObject x={12} y={35} width={296} height={58}>
                    <div style={{fontFamily: FONT_MONO, fontSize: 16, fontWeight: 700, color: PLOTTER_COLORS.ink, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, alignItems: 'center', height: '100%'}}>
                      <div style={{background: PLOTTER_COLORS.mint, padding: '4px 8px', border: `1.5px solid ${PLOTTER_COLORS.ink}`}}>
                        Δy: {(cosVal * 100).toFixed(0)}%
                      </div>
                      <div style={{background: PLOTTER_COLORS.yellow, padding: '4px 8px', border: `1.5px solid ${PLOTTER_COLORS.ink}`}}>
                        Δx: {(sinVal * 100).toFixed(0)}%
                      </div>
                    </div>
                  </foreignObject>
                </g>

                {/* Top Right Chart: Y-STEP RATE (dy/dθ = cos θ, peaks at 0°) */}
                <g>
                  <rect x={5000} y={286} width={585} height={134} rx={4} fill={PLOTTER_COLORS.paperLight} stroke={PLOTTER_COLORS.ink} strokeWidth={2} />
                  <line x1={5000} y1={318} x2={5585} y2={318} stroke={PLOTTER_COLORS.index} strokeWidth={1.4} />
                  <foreignObject x={5016} y={289} width={553} height={26}>
                    <div style={{fontFamily: FONT_MONO, fontSize: 15, fontWeight: 700, color: PLOTTER_COLORS.ink, display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '100%'}}>
                      <span>Y-STEP RATE (Δy ∝ cos θ)</span>
                      <span style={{color: PLOTTER_COLORS.axis}}>PEAK @ 0°</span>
                    </div>
                  </foreignObject>
                  {[0, 1, 2, 3, 4, 5].map((bin) => {
                    const aMid = ((bin + 0.5) * 15 * Math.PI) / 180;
                    const bh = Math.cos(aMid) * (amp - 2);
                    const bx = gx0 + (bin / 6) * gw + 4;
                    const bw = gw / 6 - 8;
                    const active = b3ArmP >= bin / 6;
                    return (
                      <rect
                        key={bin}
                        x={bx}
                        y={yBaseTop - bh}
                        width={bw}
                        height={bh}
                        fill={bin === 0 ? PLOTTER_COLORS.mint : '#dce8f4'}
                        stroke={PLOTTER_COLORS.graphite}
                        strokeWidth={1.2}
                        opacity={active ? 0.85 : 0.35}
                      />
                    );
                  })}
                  <line x1={gx0} y1={yBaseTop} x2={gx0 + gw} y2={yBaseTop} stroke={PLOTTER_COLORS.ink} strokeWidth={2} />
                  <line x1={gx0} y1={328} x2={gx0} y2={yBaseTop} stroke={PLOTTER_COLORS.ink} strokeWidth={2} />
                  <polyline points={chartPts(Math.cos, yBaseTop, amp, 1)} fill="none" stroke={PLOTTER_COLORS.pencil} strokeWidth={1.8} strokeDasharray="6 6" />
                  <polyline points={chartPts(Math.cos, yBaseTop, amp, b3ArmP)} fill="none" stroke={PLOTTER_COLORS.ink} strokeWidth={3.6} strokeLinecap="round" />
                  <circle cx={curX} cy={yPlotY} r={6.8} fill={PLOTTER_COLORS.mint} stroke={PLOTTER_COLORS.ink} strokeWidth={2.2} />
                  <foreignObject x={gx0} y={396} width={gw} height={22}>
                    <div style={{fontFamily: FONT_MONO, fontSize: 12, fontWeight: 700, color: PLOTTER_COLORS.graphite, display: 'flex', justifyContent: 'space-between'}}>
                      <span>0° (MAX Δy)</span><span>30°</span><span>60°</span><span>90° (0)</span>
                    </div>
                  </foreignObject>
                </g>

                {/* Bottom Right Chart: X-STEP RATE (dx/dθ = sin θ, peaks at 90°, cleanly above b3Vert & f878 safeBottom) */}
                <g>
                  <rect x={5000} y={428} width={585} height={132} rx={4} fill={PLOTTER_COLORS.paperLight} stroke={PLOTTER_COLORS.ink} strokeWidth={2} />
                  <line x1={5000} y1={458} x2={5585} y2={458} stroke={PLOTTER_COLORS.index} strokeWidth={1.4} />
                  <foreignObject x={5016} y={430} width={553} height={26}>
                    <div style={{fontFamily: FONT_MONO, fontSize: 15, fontWeight: 700, color: PLOTTER_COLORS.ink, display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '100%'}}>
                      <span>X-STEP RATE (Δx ∝ sin θ)</span>
                      <span style={{color: PLOTTER_COLORS.axis}}>PEAK @ 90°</span>
                    </div>
                  </foreignObject>
                  {[0, 1, 2, 3, 4, 5].map((bin) => {
                    const aMid = ((bin + 0.5) * 15 * Math.PI) / 180;
                    const bh = Math.sin(aMid) * (amp - 2);
                    const bx = gx0 + (bin / 6) * gw + 4;
                    const bw = gw / 6 - 8;
                    const active = b3ArmP >= bin / 6;
                    return (
                      <rect
                        key={bin}
                        x={bx}
                        y={yBaseBot - bh}
                        width={bw}
                        height={bh}
                        fill={bin === 5 ? PLOTTER_COLORS.yellow : '#dce8f4'}
                        stroke={PLOTTER_COLORS.graphite}
                        strokeWidth={1.2}
                        opacity={active ? 0.85 : 0.35}
                      />
                    );
                  })}
                  <line x1={gx0} y1={yBaseBot} x2={gx0 + gw} y2={yBaseBot} stroke={PLOTTER_COLORS.ink} strokeWidth={2} />
                  <line x1={gx0} y1={468} x2={gx0} y2={yBaseBot} stroke={PLOTTER_COLORS.ink} strokeWidth={2} />
                  <polyline points={chartPts(Math.sin, yBaseBot, amp, 1)} fill="none" stroke={PLOTTER_COLORS.pencil} strokeWidth={1.8} strokeDasharray="6 6" />
                  <polyline points={chartPts(Math.sin, yBaseBot, amp, b3ArmP)} fill="none" stroke={PLOTTER_COLORS.ink} strokeWidth={3.6} strokeLinecap="round" />
                  <circle cx={curX} cy={xPlotY} r={6.8} fill={PLOTTER_COLORS.yellow} stroke={PLOTTER_COLORS.ink} strokeWidth={2.2} />
                  <foreignObject x={gx0} y={536} width={gw} height={22}>
                    <div style={{fontFamily: FONT_MONO, fontSize: 12, fontWeight: 700, color: PLOTTER_COLORS.graphite, display: 'flex', justifyContent: 'space-between'}}>
                      <span>0° (0)</span><span>30°</span><span>60°</span><span>90° (MAX Δx)</span>
                    </div>
                  </foreignObject>
                </g>

                {/* Instantaneous Ratio Comparison Meter (x=5336..5585, right of b3Vert pin) */}
                <g transform="translate(5336, 568)">
                  <rect x={0} y={0} width={249} height={106} rx={4} fill={PLOTTER_COLORS.paperLight} stroke={PLOTTER_COLORS.ink} strokeWidth={1.8} />
                  <foreignObject x={10} y={6} width={229} height={24}>
                    <div style={{fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700, color: PLOTTER_COLORS.axis}}>INSTANT STEP RATIO</div>
                  </foreignObject>
                  <rect x={12} y={38} width={Math.max(8, 178 * cosVal)} height={22} fill={PLOTTER_COLORS.mint} stroke={PLOTTER_COLORS.ink} strokeWidth={1.6} />
                  <rect x={12} y={68} width={Math.max(8, 178 * sinVal)} height={22} fill={PLOTTER_COLORS.yellow} stroke={PLOTTER_COLORS.ink} strokeWidth={1.6} />
                  <foreignObject x={198} y={36} width={42} height={56}>
                    <div style={{fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700, color: PLOTTER_COLORS.ink, lineHeight: '30px'}}>
                      <div>Δy</div>
                      <div>Δx</div>
                    </div>
                  </foreignObject>
                </g>
              </g>
            );
          })()}

          {/* Hairline dimensions comparing dy near 0 deg vs dx near 90 deg */}
          {frame >= plan.mVertMore - 6 && (
            <HairlineDimension from={[4880, 740]} to={[4880, 626]} offset={34} stroke={PLOTTER_COLORS.axis} />
          )}
          {frame >= plan.mTop - 6 && (
            <HairlineDimension from={[4440, 300]} to={[4554, 300]} offset={-34} stroke={PLOTTER_COLORS.axis} />
          )}

          {frame >= plan.pins.b3Vert.startFrame && (
            <PlotterCalloutPin {...plan.pins.b3Vert} target={[4880, 683]} tone="mint" startFrame={plan.pins.b3Vert.startFrame} />
          )}
          {frame >= plan.pins.b3Horiz.startFrame && (
            <PlotterCalloutPin {...plan.pins.b3Horiz} target={[4497, 300]} tone="yellow" startFrame={plan.pins.b3Horiz.startFrame} />
          )}
        </g>

        {/* ZONE 4 (B04): Stepper Pulses & Macro Staircase Zoom */}
        <g>
          <PlotterSheetFrame x={2080} y={1272} width={1560} height={740} dwgNo="DWG-04" titleAscii="MICRO-STEP ZOOM" />
          <HighlighterSweep x={2190} y={1327} width={320} height={58} tone="coral" startFrame={plan.b4.from - 4} endFrame={plan.b4.from + 22} />
          <PlotterStrokeLine {...plan.titles.b4} strokeWidth={3.8} />

          {/* Left pulse-train traces — crisp technical frame & axes ready before Beat 04 entry cut */}
          <g fill="none">
            <rect {...B4_PULSE_PANEL} stroke={PLOTTER_COLORS.ink} strokeWidth={2.8} fill="#ede6d6" fillOpacity={0.35} />
            <path d={`M${B4_PULSE_LEFT} 1520h${B4_PULSE_WIDTH} M${B4_PULSE_LEFT} 1690h${B4_PULSE_WIDTH}`}
              stroke={PLOTTER_COLORS.graphite} strokeWidth={2.2} />
          </g>
          <PlotterPathDraw
            points={B4_PULSE_X}
            startFrame={plan.b4.from - 6}
            endFrame={plan.mInterleave + 24}
            stroke={PLOTTER_COLORS.axis}
            strokeWidth={4.2}
            carriage={{railX: B4_PULSE_PANEL.x, railY: B4_PULSE_PANEL.y}}
            eased
          />
          <PlotterPathDraw
            points={B4_PULSE_Y}
            startFrame={plan.b4.from + 6}
            endFrame={plan.mInterleave + 38}
            stroke={PLOTTER_COLORS.ink}
            strokeWidth={4.2}
            eased
          />

          {/* Right macro staircase comparison stage — bold engineering frame + dark reference arc */}
          <g fill="none">
            <rect x={2740} y={1360} width={780} height={570} stroke={PLOTTER_COLORS.ink} strokeWidth={3.2} fill="#eef3f8" fillOpacity={0.38} />
            <path d="M2740 1398H3520 M2740 1645H3520 M3130 1360V1930" stroke={PLOTTER_COLORS.index} strokeWidth={1.8} />
            <path d={polylineD(B4_REF_ARC)} stroke={PLOTTER_COLORS.graphite} strokeWidth={3.4} strokeDasharray="10 8" />
          </g>

          <HighlighterSweep x={3050} y={1560} width={160} height={110} tone="coral" startFrame={plan.mZoomIn} endFrame={plan.mZoomIn + 20} />
          <PlotterPathDraw
            points={B4_COARSE}
            startFrame={plan.mInterleave - 4}
            endFrame={plan.mZoomIn + 18}
            stroke={PLOTTER_COLORS.graphite}
            strokeWidth={3.8}
            carriage={{railX: 2740, railY: 1360}}
            eased
          />
          <PlotterPenTravel
            from={B4_COARSE[B4_COARSE.length - 1]}
            to={B4_MEDIUM[0]}
            startFrame={plan.mZoomIn + 19}
            endFrame={plan.mSmaller - 5}
            railX={2740}
            railY={1360}
          />

          <PlotterPathDraw
            points={B4_MEDIUM}
            startFrame={plan.mSmaller - 4}
            endFrame={plan.mSmooth - 14}
            stroke={PLOTTER_COLORS.axis}
            strokeWidth={4.0}
            carriage={{railX: 2740, railY: 1360}}
            eased
          />
          <PlotterPenTravel
            from={B4_MEDIUM[B4_MEDIUM.length - 1]}
            to={B4_FINE[0]}
            startFrame={plan.mSmooth - 13}
            endFrame={plan.mSmooth - 5}
            railX={2740}
            railY={1360}
          />

          <HighlighterSweep x={2940} y={1450} width={330} height={68} tone="mint" startFrame={plan.mSmooth} endFrame={plan.mSmooth + 24} />
          <PlotterPathDraw
            points={B4_FINE}
            startFrame={plan.mSmooth - 4}
            endFrame={plan.b4.to - 14}
            stroke={PLOTTER_COLORS.ink}
            strokeWidth={5.6}
            carriage={{railX: 2740, railY: 1360}}
            eased
          />

          {frame >= plan.mZoomIn - 4 && (
            <HairlineDimension from={B4_COARSE[4]} to={B4_COARSE[6]} offset={-32} stroke={PLOTTER_COLORS.graphite} />
          )}

          {frame >= plan.pins.b4Coarse.startFrame && (
            <PlotterCalloutPin {...plan.pins.b4Coarse} target={B4_COARSE[4]} tone="coral" startFrame={plan.pins.b4Coarse.startFrame} />
          )}
          {frame >= plan.pins.b4Fine.startFrame && (
            <PlotterCalloutPin {...plan.pins.b4Fine} target={B4_FINE[Math.floor(B4_FINE.length * 0.65)]} tone="mint" startFrame={plan.pins.b4Fine.startFrame} />
          )}
        </g>

        {/* ZONE 5 (B05): Full Circle Closure & Orbital Star Chart */}
        <g>
          <PlotterSheetFrame x={160} y={1224} width={1620} height={796} dwgNo="DWG-05" titleAscii="ORBITAL CLOSURE" />
          <HighlighterSweep x={364} y={1260} width={396} height={58} tone="yellow" startFrame={plan.titles.b5.startFrame} endFrame={plan.b5.from + 26} />
          <PlotterStrokeLine {...plan.titles.b5} strokeWidth={3.5} />

          {/* Celestial axis crosshairs & pre-inked quarter arc callback */}
          <g fill="none">
            <path d="M 320 1650 H 1640 M 980 1320 V 1980" strokeDasharray="6 8" />
            <path d={polylineD(B5_FIRST_QUAD)} stroke={PLOTTER_COLORS.axis} strokeWidth={4.2} />
            <circle cx={980} cy={1650} r={14} fill={PLOTTER_COLORS.yellow} stroke={PLOTTER_COLORS.ink} strokeWidth={2.4} />
          </g>

          {/* Complete the full circle with live XY carriage */}
          <PlotterPathDraw
            points={B5_REST_CIRCLE}
            startFrame={plan.b5.from + 12}
            endFrame={plan.mFullCircle + 20}
            stroke={PLOTTER_COLORS.ink}
            strokeWidth={5.0}
            carriage={{railX: 320, railY: 1320}}
            eased
          />
          <PlotterPenTravel
            from={B5_REST_CIRCLE[B5_REST_CIRCLE.length - 1]}
            to={B5_ORBIT_1[0]}
            startFrame={plan.mFullCircle + 21}
            endFrame={plan.mOrbits - 4}
            railX={320}
            railY={1320}
          />
          <PlotterMotorBlock x={320} y={1320} angleDeg={seg(frame, plan.b5.from, plan.b5.to) * 900} />
          <PlotterMotorBlock x={1640} y={1320} angleDeg={-seg(frame, plan.b5.from, plan.b5.to) * 640} />

          {/* Nested elliptical orbits & comet arc */}
          <PlotterPathDraw
            points={B5_ORBIT_1}
            startFrame={plan.mOrbits - 8}
            endFrame={plan.mOrbits + 56}
            stroke={PLOTTER_COLORS.axis}
            strokeWidth={3.4}
            carriage={{railX: 320, railY: 1320}}
            eased
          />
          <PlotterPathDraw
            points={B5_ORBIT_2}
            startFrame={plan.mOrbits + 12}
            endFrame={plan.b5.to - 26}
            stroke={PLOTTER_COLORS.ink}
            strokeWidth={2.4}
          />
          <PlotterPathDraw
            points={B5_COMET}
            startFrame={plan.mOrbits + 28}
            endFrame={plan.b5.to - 12}
            stroke={PLOTTER_COLORS.graphite}
            strokeWidth={2}
          />

          {/* Deterministic plotted star crosshairs & live orbiting nodes */}
          {[
            [470, 1430], [1480, 1410], [1545, 1690], [430, 1740], [1280, 1365], [690, 1935],
          ].map(([sx, sy], i) => {
            const p = easeOutCubic(seg(frame, plan.mFullCircle + 6 + i * 9, plan.mOrbits + 28 + i * 7));
            if (p <= 0) return null;
            const pulse = 1 + 0.14 * Math.sin(frame * 0.14 + i);
            const sz = 10 * p * pulse;
            return (
              <g key={i} transform={`translate(${sx} ${sy})`} stroke={PLOTTER_COLORS.axis} strokeWidth={2.1} opacity={0.88 * p}>
                <path d={`M ${-sz} 0 H ${sz} M 0 ${-sz} V ${sz}`} />
                <circle r={2.6} fill={PLOTTER_COLORS.ink} stroke="none" />
              </g>
            );
          })}

          {b5OrbitAlpha > 0 && (
            <g opacity={b5OrbitAlpha}>
              <circle cx={p1x} cy={p1y} r={10} fill={PLOTTER_COLORS.mint} stroke={PLOTTER_COLORS.ink} strokeWidth={2.4} />
              <circle cx={p2x} cy={p2y} r={12} fill={PLOTTER_COLORS.yellow} stroke={PLOTTER_COLORS.ink} strokeWidth={2.4} />
              <line x1={980} y1={1650} x2={p1x} y2={p1y} strokeDasharray="4 6" />
              <line x1={980} y1={1650} x2={p2x} y2={p2y} strokeDasharray="4 6" />
            </g>
          )}

          <HighlighterSweep x={910} y={1622} width={140} height={56} tone="mint" startFrame={plan.mFullCircle + 6} endFrame={plan.mFullCircle + 26} />
          <HairlineDimension from={[785, 1650]} to={[1175, 1650]} offset={222} stroke={PLOTTER_COLORS.graphite} />

          {frame >= plan.pins.b5Circle.startFrame && (
            <PlotterCalloutPin {...plan.pins.b5Circle} target={[785, 1650]} tone="yellow" startFrame={plan.pins.b5Circle.startFrame} />
          )}
          {frame >= plan.pins.b5Orbit.startFrame && (
            <PlotterCalloutPin {...plan.pins.b5Orbit} target={[1405, 1595]} tone="mint" startFrame={plan.pins.b5Orbit.startFrame} />
          )}
        </g>
      </PlotterPaperStage>

      <div aria-hidden="true" style={{position: 'absolute', inset: `${safeBottom}px 0 0`, background: PLOTTER_COLORS.paper}} />
      <PlotterSubtitles
        highlights={[
          {text: '圆弧', role: 'A'},
          {text: '横坐标和竖坐标', role: 'B'},
          {text: '步进脉冲', role: 'A'},
          {text: '整圆', role: 'B'},
        ]}
        emphasis={['交点', '斜直线', '台阶', '星空']}
      />
    </div>
  );
};

function buildManifest({time, manifest, width, height}: BuildManifestContext) {
  const plan = buildPlan(time);
  const camAt = (f: number) => cameraAt(f, plan.camKeys);

  // Stroke titles (emitPlotterLineEvents emits pen_stroke on each glyph onset + text block)
  emitPlotterLineEvents(manifest, {...plan.titles.b1, cam: camAt(plan.titles.b1.endFrame), screenWidth: width, screenHeight: height});
  emitPlotterLineEvents(manifest, {...plan.titles.b2, cam: camAt(plan.titles.b2.endFrame), screenWidth: width, screenHeight: height});
  emitPlotterLineEvents(manifest, {...plan.titles.b3, cam: camAt(plan.titles.b3.endFrame), screenWidth: width, screenHeight: height});
  emitPlotterLineEvents(manifest, {...plan.titles.b4, cam: camAt(plan.titles.b4.endFrame), screenWidth: width, screenHeight: height});
  emitPlotterLineEvents(manifest, {...plan.titles.b5, cam: camAt(plan.titles.b5.endFrame), screenWidth: width, screenHeight: height});

  // Static callout pins
  const registerPin = (
    pin: {id: string; text: string; x: number; y: number; width: number; height: number; size: number; startFrame: number; toFrame: number},
    evalFrame: number,
  ) => {
    emitPlotterTextEvents(manifest, {
      ...pin,
      box: [pin.x, pin.y, pin.x + pin.width, pin.y + pin.height],
      cam: camAt(evalFrame),
      screenWidth: width,
      screenHeight: height,
    });
  };
  registerPin(plan.pins.b1Cross, Math.min(plan.b1.to, plan.pins.b1Cross.startFrame + 20));
  registerPin(plan.pins.b2Corner, plan.mCorner + 20);
  registerPin(plan.pins.b2Diag, plan.mDiag + 20);
  registerPin(plan.pins.b3Vert, plan.mVertMore + 15);
  registerPin(plan.pins.b3Horiz, plan.mTop + 15);
  registerPin(plan.pins.b4Coarse, plan.mInterleave + 15);
  registerPin(plan.pins.b4Fine, plan.mSmooth + 15);
  registerPin(plan.pins.b5Circle, plan.mFullCircle + 15);
  registerPin(plan.pins.b5Orbit, plan.mOrbits + 15);

  // Mechanical plotter servo, highlighter sweeps & dimension ticks
  emitPlotterMove(manifest, {type: 'highlighter_sweep', startFrame: 1, endFrame: 26, pan: -0.3});
  emitPlotterMove(manifest, {type: 'plotter_servo', startFrame: 1, endFrame: 96, pan: 0});
  emitPlotterMove(manifest, {type: 'plotter_servo', startFrame: plan.mXFirst - 6, endFrame: plan.mCorner + 16, pan: -0.35});
  emitPlotterMove(manifest, {type: 'highlighter_sweep', startFrame: plan.mCorner, endFrame: plan.mCorner + 20, pan: -0.25});
  emitPlotterMove(manifest, {type: 'plotter_servo', startFrame: plan.mUniform - 4, endFrame: plan.mDiag + 18, pan: 0.35});
  emitPlotterMove(manifest, {type: 'highlighter_sweep', startFrame: plan.mDiag, endFrame: plan.mDiag + 20, pan: 0.3});
  emitPlotterMove(manifest, {type: 'plotter_servo', startFrame: plan.mRadius, endFrame: plan.mEqualAng + 36, pan: 0});
  manifest.event({type: 'click', frame: plan.mVertMore, gain: 0.56, pan: 0.25});
  emitPlotterMove(manifest, {type: 'highlighter_sweep', startFrame: plan.mHorizMore, endFrame: plan.mHorizMore + 20, pan: -0.15});
  emitPlotterMove(manifest, {type: 'plotter_servo', startFrame: plan.mInterleave - 4, endFrame: plan.mZoomIn + 18, pan: 0.15});
  manifest.event({type: 'click', frame: plan.mZoomIn, gain: 0.6, pan: 0.1});
  emitPlotterMove(manifest, {type: 'highlighter_sweep', startFrame: plan.mSmooth, endFrame: plan.mSmooth + 24, pan: 0.1});
  emitPlotterMove(manifest, {type: 'plotter_servo', startFrame: plan.b5.from + 12, endFrame: plan.mFullCircle + 20, pan: 0});
  manifest.event({type: 'click', frame: plan.mOrbits, gain: 0.58, pan: 0});
}

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'sketch-plotter',
  slug: 'demo-sketch-plotter',
  defaultAudioSrc: 'demo-audio/sketch-plotter.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  collectHanziChars: ({manifest}) => collectHanziFromStrings(manifest.texts.map((line) => line.text)),
  buildManifest,
  Component: SketchPlotterDemoScene,
});
