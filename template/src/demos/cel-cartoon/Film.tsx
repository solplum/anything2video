import React from 'react';
import {
  FONT_MONO,
  SPRING,
  areaScale,
  cameraAt,
  clamp01,
  defineFilm,
  easeInOutCubic,
  followChain,
  hitstopWarp,
  seg,
  shockwaveRing,
  springImpulse,
  springStep,
  stepFrame,
  useFilm,
  velocityGate,
  velocityStretch,
  withHandheld,
  type BuildManifestContext,
  type CameraKeyframe,
  type ScriptJson,
  type ShockwaveRingState,
  type TimeHelper,
  type Timeline,
} from '../../core';
import {
  CEL_COLORS as paint,
  CelActionBubble,
  CelAnticipationSlide,
  CelBarChart,
  CelBoilFrame,
  CelElasticMorph,
  CelMacroZoom,
  CelPegbarHeader,
  CelSquashPop,
  CelStage,
  CelSubtitles,
  celImpactRebound,
  emitCelMove,
  emitCelTextEvents,
  type CelTone,
} from '../../styles/cel-cartoon';
import {actionAt} from '../../core/narrative/action';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "动画师的十二法则：为什么小球落地前必须先拉长再压扁",
  "title": "会呼吸的橡皮球",
  "mood": "upbeat",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "两颗球共用同一轨迹，单看形状竞猜哪颗更软",
      "visual": "两颗赛璐璐球同时坠落。蓝球保持圆形，珊瑚球拉成长椭圆再拍扁，停在撞地处对照。",
      "sourceIds": [],
      "narration": ["闭上眼听不出差别，睁眼却知道哪颗球更软。", "这两颗球同时落地，弹回去的高度也一样。", "为什么一颗像石头，另一颗像装满水的气球？"]
    },
    {
      "id": "B02",
      "intent": "在弹跳的预备姿势里建立动作方向",
      "visual": "定格球贴住地面的位置，用一格浅色旧轮廓对照它先向下缩，再沿上方弹出去。",
      "sourceIds": [],
      "narration": ["它先贴着地面缩一下，像人跳起前先屈膝。", "眼睛跟上这一缩，下一拍的弹起就有了方向。", "这叫预备动作，观众可以先猜到东西要往哪走。"]
    },
    {
      "id": "B03",
      "intent": "对照离地、下落和撞击时各帧的轮廓",
      "visual": "镜头钻进落点，把同一球的三张姿态分格排开，落地接触点保持在同一条线上。",
      "sourceIds": [],
      "narration": ["球冲得最快的那几帧，轮廓沿速度方向拉长。", "下落时拖成细长一滴，碰到地面才向两边摊开。", "地面把朝下的运动截住，压扁的一瞬因此特别脆。", "反弹变慢以后，球就收回原来的圆形。"]
    },
    {
      "id": "B04",
      "intent": "比较面积守恒和只改高度的形变",
      "visual": "把球套进透明方格窗，压低后沿横向放宽，用同样的网格面积对照只压高度的球。",
      "sourceIds": [],
      "narration": ["现在把球的高度压到一半，横向就得撑到两倍。", "这样画，球在画面上占的面积还是原来那么大。", "只改高度的话，球就像突然少了一块。", "守住面积，眼睛才会把三个形状认成同一颗球。"]
    },
    {
      "id": "B05",
      "intent": "用材质反差回收开场的猜谜",
      "visual": "重放同轨弹跳，这次只交换两颗球的形变设置，观众看到软硬印象也随之交换。",
      "sourceIds": [],
      "narration": ["真实的硬球几乎看不出拉伸，动画也可以这么画。", "想让软球弹得有劲，就给最快处一瞬拉长。", "现在把两颗球的画法交换，猜猜哪颗变软了。"]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1755,
  "sentences": [
    {
      "id": "S01",
      "from": 27,
      "to": 111,
      "text": "闭上眼听不出差别，睁眼却知道哪颗球更软。",
      "subs": [
        {
          "from": 27,
          "to": 111,
          "text": "闭上眼听不出差别，睁眼却知道哪颗球更软。",
          "chars": [29, 32, 36, 41, 46, 48, 51, 57, 57, 70, 75, 79, 84, 87, 90, 94, 96, 100, 105, 105]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 120,
      "to": 191,
      "text": "这两颗球同时落地，弹回去的高度也一样。",
      "subs": [
        {
          "from": 120,
          "to": 191,
          "text": "这两颗球同时落地，弹回去的高度也一样。",
          "chars": [120, 124, 129, 132, 135, 140, 143, 147, 147, 157, 161, 165, 168, 170, 175, 178, 181, 186, 186]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 206,
      "to": 286,
      "text": "为什么一颗像石头，另一颗像装满水的气球？",
      "subs": [
        {
          "from": 206,
          "to": 286,
          "text": "为什么一颗像石头，另一颗像装满水的气球？",
          "chars": [206, 211, 214, 216, 219, 222, 227, 231, 231, 246, 249, 251, 256, 260, 264, 267, 271, 274, 278, 278]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S04",
      "from": 317,
      "to": 410,
      "text": "它先贴着地面缩一下，像人跳起前先屈膝。",
      "subs": [
        {
          "from": 317,
          "to": 410,
          "text": "它先贴着地面缩一下，像人跳起前先屈膝。",
          "chars": [318, 322, 327, 333, 337, 340, 344, 350, 352, 352, 358, 366, 371, 376, 380, 385, 397, 402, 402]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 419,
      "to": 505,
      "text": "眼睛跟上这一缩，下一拍的弹起就有了方向。",
      "subs": [
        {
          "from": 419,
          "to": 505,
          "text": "眼睛跟上这一缩，下一拍的弹起就有了方向。",
          "chars": [419, 425, 428, 431, 436, 439, 443, 443, 454, 459, 462, 466, 468, 472, 478, 490, 493, 495, 500, 500]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S06",
      "from": 514,
      "to": 595,
      "text": "这叫预备动作，观众可以先猜到东西要往哪走。",
      "subs": [
        {
          "from": 514,
          "to": 595,
          "text": "这叫预备动作，观众可以先猜到东西要往哪走。",
          "chars": [514, 519, 523, 526, 530, 533, 533, 542, 547, 552, 555, 557, 563, 568, 571, 575, 579, 582, 585, 590, 590]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S07",
      "from": 620,
      "to": 708,
      "text": "球冲得最快的那几帧，轮廓沿速度方向拉长。",
      "subs": [
        {
          "from": 620,
          "to": 708,
          "text": "球冲得最快的那几帧，轮廓沿速度方向拉长。",
          "chars": [621, 627, 630, 634, 637, 642, 645, 648, 652, 652, 668, 673, 677, 682, 686, 688, 692, 696, 699, 699]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S08",
      "from": 717,
      "to": 810,
      "text": "下落时拖成细长一滴，碰到地面才向两边摊开。",
      "subs": [
        {
          "from": 717,
          "to": 810,
          "text": "下落时拖成细长一滴，碰到地面才向两边摊开。",
          "chars": [717, 723, 727, 732, 736, 739, 744, 747, 751, 751, 757, 764, 768, 771, 777, 788, 792, 796, 799, 802, 802]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S09",
      "from": 819,
      "to": 919,
      "text": "地面把朝下的运动截住，压扁的一瞬因此特别脆。",
      "subs": [
        {
          "from": 819,
          "to": 919,
          "text": "地面把朝下的运动截住，压扁的一瞬因此特别脆。",
          "chars": [819, 824, 828, 831, 835, 839, 841, 844, 849, 853, 853, 869, 873, 878, 880, 883, 888, 899, 903, 908, 912, 912]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S10",
      "from": 928,
      "to": 1005,
      "text": "反弹变慢以后，球就收回原来的圆形。",
      "subs": [
        {
          "from": 928,
          "to": 1005,
          "text": "反弹变慢以后，球就收回原来的圆形。",
          "chars": [928, 934, 937, 942, 946, 949, 949, 966, 972, 976, 981, 984, 988, 992, 994, 997, 997]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S11",
      "from": 1042,
      "to": 1133,
      "text": "现在把球的高度压到一半，横向就得撑到两倍。",
      "subs": [
        {
          "from": 1042,
          "to": 1133,
          "text": "现在把球的高度压到一半，横向就得撑到两倍。",
          "chars": [1044, 1047, 1050, 1054, 1058, 1060, 1064, 1067, 1072, 1075, 1078, 1078, 1090, 1097, 1103, 1112, 1115, 1118, 1122, 1126, 1126]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S12",
      "from": 1142,
      "to": 1220,
      "text": "这样画，球在画面上占的面积还是原来那么大。",
      "subs": [
        {
          "from": 1142,
          "to": 1220,
          "text": "这样画，球在画面上占的面积还是原来那么大。",
          "chars": [1143, 1146, 1150, 1150, 1160, 1166, 1169, 1172, 1176, 1182, 1187, 1189, 1192, 1198, 1202, 1205, 1208, 1210, 1212, 1216, 1216]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S13",
      "from": 1229,
      "to": 1300,
      "text": "只改高度的话，球就像突然少了一块。",
      "subs": [
        {
          "from": 1229,
          "to": 1300,
          "text": "只改高度的话，球就像突然少了一块。",
          "chars": [1231, 1235, 1239, 1243, 1248, 1250, 1250, 1265, 1269, 1272, 1276, 1280, 1284, 1289, 1292, 1295, 1295]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S14",
      "from": 1309,
      "to": 1405,
      "text": "守住面积，眼睛才会把三个形状认成同一颗球。",
      "subs": [
        {
          "from": 1309,
          "to": 1405,
          "text": "守住面积，眼睛才会把三个形状认成同一颗球。",
          "chars": [1311, 1317, 1321, 1324, 1324, 1333, 1340, 1345, 1348, 1352, 1355, 1359, 1362, 1366, 1371, 1381, 1385, 1391, 1393, 1398, 1398]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S15",
      "from": 1430,
      "to": 1516,
      "text": "真实的硬球几乎看不出拉伸，动画也可以这么画。",
      "subs": [
        {
          "from": 1430,
          "to": 1516,
          "text": "真实的硬球几乎看不出拉伸，动画也可以这么画。",
          "chars": [1431, 1436, 1439, 1441, 1446, 1453, 1457, 1460, 1465, 1467, 1470, 1474, 1474, 1486, 1489, 1496, 1499, 1503, 1504, 1507, 1509, 1509]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S16",
      "from": 1525,
      "to": 1611,
      "text": "想让软球弹得有劲，就给最快处一瞬拉长。",
      "subs": [
        {
          "from": 1525,
          "to": 1611,
          "text": "想让软球弹得有劲，就给最快处一瞬拉长。",
          "chars": [1525, 1531, 1534, 1540, 1545, 1550, 1552, 1555, 1555, 1569, 1572, 1575, 1580, 1585, 1590, 1594, 1599, 1602, 1602]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S17",
      "from": 1620,
      "to": 1702,
      "text": "现在把两颗球的画法交换，猜猜哪颗变软了。",
      "subs": [
        {
          "from": 1620,
          "to": 1702,
          "text": "现在把两颗球的画法交换，猜猜哪颗变软了。",
          "chars": [1620, 1627, 1632, 1635, 1639, 1643, 1647, 1649, 1654, 1657, 1662, 1662, 1672, 1677, 1680, 1684, 1688, 1691, 1696, 1696]
        }
      ],
      "beatId": "B05"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "两颗球共用同一轨迹，单看形状竞猜哪颗更软",
      "from": 1,
      "to": 304,
      "sentenceStartIdx": 0,
      "sentenceCount": 3
    },
    {
      "id": "B02",
      "intent": "在弹跳的预备姿势里建立动作方向",
      "from": 305,
      "to": 607,
      "sentenceStartIdx": 3,
      "sentenceCount": 3
    },
    {
      "id": "B03",
      "intent": "对照离地、下落和撞击时各帧的轮廓",
      "from": 608,
      "to": 1029,
      "sentenceStartIdx": 6,
      "sentenceCount": 4
    },
    {
      "id": "B04",
      "intent": "比较面积守恒和只改高度的形变",
      "from": 1030,
      "to": 1417,
      "sentenceStartIdx": 10,
      "sentenceCount": 4
    },
    {
      "id": "B05",
      "intent": "用材质反差回收开场的猜谜",
      "from": 1418,
      "to": 1755,
      "sentenceStartIdx": 14,
      "sentenceCount": 3
    }
  ],
  "beatGrid": {
    "track": "tapis-615.mp3",
    "bpm": 117.45,
    "reliable": true,
    "beats_s": [0.2322, 0.7663, 1.2771, 1.7647, 2.2523, 2.74, 3.2276, 3.7384, 4.2493, 4.7601, 5.2941, 5.805, 6.2926, 6.8034, 7.3375, 7.8483, 8.3592, 8.87, 9.4041, 9.9381, 10.4722, 10.983, 11.5171, 12.0279, 12.5156, 13.0264, 13.5372, 14.0481, 14.5589, 15.0698, 15.5574, 16.045, 16.5558, 17.0667, 17.5775, 18.0651, 18.5527, 19.0404, 19.528, 20.0156, 20.5264, 21.0141, 21.5017, 22.0125, 22.5466, 23.0806, 23.5915, 24.1023, 24.5899, 25.1008, 25.6116, 26.1224, 26.6333, 27.1441, 27.6782, 28.1658, 28.6534, 29.141, 29.6519, 30.1395, 30.6271, 31.1147, 31.6488, 32.1364, 32.6473, 33.1349, 33.6225, 34.1333, 34.6442, 35.1782, 35.6891, 36.2231, 36.734, 37.2448, 37.7556, 38.2433, 38.7309, 39.2417, 39.7526, 40.2634, 40.751, 41.2619, 41.7727, 42.2835, 42.7712, 43.282, 43.7696, 44.2805, 44.7449, 45.2325, 45.7433, 46.2774, 46.8114, 47.299, 47.8099, 48.3207, 48.8316, 49.296, 49.7836, 50.2944, 50.8053, 51.2929, 51.8037, 52.2913, 52.8022, 53.313, 53.8006, 54.3115, 54.8223, 55.3099, 55.7976, 56.3084, 56.8424, 57.3301, 57.8409, 58.3285, 58.8394, 59.3502, 59.861, 60.3487, 60.8363, 61.3471, 61.8347, 62.3224, 62.8332, 63.3208, 63.8084, 64.3193, 64.8069, 65.3177, 65.8286, 66.3626, 66.8735, 67.3843, 67.8719, 68.4292, 68.94, 69.4509, 69.9617, 70.4958, 71.0298, 71.5639, 72.0515, 72.5856, 73.0732, 73.6073, 74.1413, 74.6522, 75.1398, 75.6506, 76.1847, 76.7187, 77.2296, 77.7172, 78.2048, 78.7156, 79.2729, 79.7838, 80.2714, 80.8287, 81.3395, 81.8503, 82.4076, 82.9185, 83.3829, 83.9169, 84.4278, 84.9386, 85.4494, 85.9835, 86.4943, 87.0516, 87.5392, 88.0501, 88.5841, 89.1414, 89.629, 90.0702, 90.5346, 90.9526, 91.4634, 91.9975, 92.5083, 93.0191, 93.53, 94.064, 94.5749, 95.0857, 95.643, 96.1306, 96.6415, 97.1523, 97.6863, 98.1972, 98.708, 99.2189, 99.6368, 100.1244, 100.6353, 101.1229, 101.5873, 102.0749, 102.5625, 103.0502, 103.561, 104.0486, 104.5595, 105.0703, 105.5811, 106.092, 106.6028, 107.0672, 107.578, 108.0889, 108.5997, 109.1106, 109.5982, 110.0858, 110.5966, 111.1075, 111.5951, 112.0595, 112.5239, 113.0115, 113.5224, 114.0332, 114.5905, 115.1013, 115.6122, 116.123, 116.6338, 117.1215, 117.6323, 118.1431, 118.6307, 119.1416, 119.6524, 120.1633, 120.6741, 121.1617, 121.6493, 122.1602, 122.6942, 123.2051, 123.7159, 124.2268, 124.7376, 125.2717, 125.8057, 126.2933, 126.8042, 127.315, 127.7794, 128.267, 128.7546, 129.2423, 129.7531, 130.2407, 130.7283, 131.216, 131.7268, 132.2144, 132.702, 133.2129, 133.7005, 134.2113, 134.7222, 135.233, 135.7206, 136.2315, 136.7191, 137.2299, 137.7176, 138.2052, 138.6928, 139.2036, 139.7145, 140.2253, 140.7361, 141.247, 141.7578, 142.2454, 142.7563, 143.2671, 143.778, 144.2656, 144.7532, 145.264, 145.7517, 146.2625, 146.7733, 147.2842, 147.795, 148.3059, 148.8167, 149.3043, 149.8151, 150.326, 150.8368, 151.3477, 151.8585, 152.3693, 152.8802],
    "downbeats_s": [0.2322, 2.2523, 4.2493, 6.2926, 8.3592, 10.4722, 12.5156, 14.5589, 16.5558, 18.5527, 20.5264, 22.5466, 24.5899, 26.6333, 28.6534, 30.6271, 32.6473, 34.6442, 36.734, 38.7309, 40.751, 42.7712, 44.7449, 46.8114, 48.8316, 50.8053, 52.8022, 54.8223, 56.8424, 58.8394, 60.8363, 62.8332, 64.8069, 66.8735, 68.94, 71.0298, 73.0732, 75.1398, 77.2296, 79.2729, 81.3395, 83.3829, 85.4494, 87.5392, 89.629, 91.4634, 93.53, 95.643, 97.6863, 99.6368, 101.5873, 103.561, 105.5811, 107.578, 109.5982, 111.5951, 113.5224, 115.6122, 117.6323, 119.6524, 121.6493, 123.7159, 125.8057, 127.7794, 129.7531, 131.7268, 133.7005, 135.7206, 137.7176, 139.7145, 141.7578, 143.778, 145.7517, 147.795, 149.8151, 151.8585]
  }
};

const WORLD_WIDTH = 10800;
const WORLD_HEIGHT = 1200;

const Z1 = 960;
const Z2 = 3060;
const Z3 = 5160;
const Z4 = 7260;
const Z5 = 9360;

// Clean hand-inked circle path in a 220x220 box
const BALL_D = 'M110 10 C166 10 210 54 210 110 C210 166 166 210 110 210 C54 210 10 166 10 110 C10 54 54 10 110 10 Z';
const BALL_SHADE = 'M162 24 Q225 148 56 205 L220 220 V14 Z';

function ellipsePoints(cx: number, cy: number, rx: number, ry: number, count = 24): Array<readonly [number, number]> {
  return Array.from({length: count}, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as const;
  });
}

function computeCues(time: TimeHelper) {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');
  return {
    b1,
    b2,
    b3,
    b4,
    b5,
    m: {
      softer: time.mark('更软', {beatId: 'B01'}),
      landSame: time.mark('同时落地', {beatId: 'B01'}),
      sameHeight: time.mark('高度也一样', {beatId: 'B01'}),
      stone: time.mark('石头', {beatId: 'B01'}),
      waterBalloon: time.mark('装满水的气球', {beatId: 'B01'}),
      crouchGround: time.mark('贴着地面缩一下', {beatId: 'B02'}),
      bendKnees: time.mark('屈膝', {beatId: 'B02'}),
      springUp: time.mark('弹起', {beatId: 'B02'}),
      direction: time.mark('方向', {beatId: 'B02'}),
      anticipation: time.mark('预备动作', {beatId: 'B02'}),
      fastest: time.mark('最快', {beatId: 'B03'}),
      stretch: time.mark('拉长', {beatId: 'B03'}),
      slenderDrop: time.mark('细长一滴', {beatId: 'B03'}),
      spreadOut: time.mark('向两边摊开', {beatId: 'B03'}),
      squash: time.mark('压扁', {beatId: 'B03'}),
      backCircle: time.mark('收回原来的圆形', {beatId: 'B03'}),
      halfHeight: time.mark('压到一半', {beatId: 'B04'}),
      doubleWidth: time.mark('撑到两倍', {beatId: 'B04'}),
      area: time.mark('面积', {beatId: 'B04'}),
      heightOnly: time.mark('只改高度', {beatId: 'B04'}),
      missingPiece: time.mark('少了一块', {beatId: 'B04'}),
      keepArea: time.mark('守住面积', {beatId: 'B04'}),
      hardBall: time.mark('硬球', {beatId: 'B05'}),
      softBall: time.mark('软球', {beatId: 'B05'}),
      momentStretch: time.mark('一瞬拉长', {beatId: 'B05'}),
      swapMethod: time.mark('画法交换', {beatId: 'B05'}),
      whichSoft: time.mark('哪颗变软了', {beatId: 'B05'}),
    },
  };
}

function buildCamKeys(cues: ReturnType<typeof computeCues>): CameraKeyframe[] {
  const {b1, b2, b3, b4, b5, m} = cues;
  return [
    // Zone 1: Twin balls dropping & bouncing -> push into impact -> pull back for height ruler
    {frame: b1.from, cx: Z1, cy: 525, zoom: 0.96},
    {frame: m.landSame + 12, cx: Z1, cy: 545, zoom: 1.05, ease: 'inOutCubic'},
    {frame: b1.to, cx: Z1, cy: 525, zoom: 0.98, ease: 'inOutCubic'},
    // Zone 2: Anticipation crouch & spring launch
    {frame: b2.from, cx: Z2, cy: 525, zoom: 0.97, ease: 'cut'},
    {frame: m.springUp, cx: Z2 + 30, cy: 495, zoom: 1.05, ease: 'inOutCubic'},
    {frame: b2.to, cx: Z2, cy: 525, zoom: 0.98, ease: 'inOutCubic'},
    // Zone 3: Macro zoom dive -> pan across 3 stroboscopic poses
    {frame: b3.from, cx: Z3, cy: 525, zoom: 0.98, ease: 'cut'},
    {frame: m.slenderDrop, cx: Z3 - 55, cy: 515, zoom: 1.04, ease: 'inOutCubic'},
    {frame: m.squash, cx: Z3, cy: 525, zoom: 1.06, ease: 'inOutCubic'},
    {frame: b3.to, cx: Z3 + 45, cy: 520, zoom: 0.98, ease: 'inOutCubic'},
    // Zone 4: Area conservation grid & CelBarChart
    {frame: b4.from, cx: Z4, cy: 525, zoom: 0.97, ease: 'cut'},
    {frame: m.missingPiece, cx: Z4 - 20, cy: 515, zoom: 1.03, ease: 'inOutCubic'},
    {frame: b4.to, cx: Z4, cy: 525, zoom: 0.98, ease: 'inOutCubic'},
    // Zone 5: Twin ball callback -> swap methods
    {frame: b5.from, cx: Z5, cy: 525, zoom: 0.98, ease: 'cut'},
    {frame: m.swapMethod, cx: Z5, cy: 510, zoom: 1.05, ease: 'inOutCubic'},
    {frame: b5.to, cx: Z5, cy: 525, zoom: 0.97, ease: 'inOutCubic'},
  ];
}

interface CelBounceState {
  alt: number;
  scaleY: number;
  scaleX: number;
  impactFlash: number;
  inHitstop: boolean;
  floorSag: number;
  wave?: ShockwaveRingState;
  vyDisplay: number;
}

// Compute repeating parabolic bounce state with 2f hitstop pancake squash,
// damped jelly rebound, floor recoil, and velocity-driven area-conserved stretch.
function bouncePhysics(frame: number, cycleStart: number, period = 54, elastic = true): CelBounceState {
  if (frame < cycleStart) {
    return {
      alt: 0,
      scaleY: 1,
      scaleX: 1,
      impactFlash: 0,
      inHitstop: false,
      floorSag: 0,
      vyDisplay: 0,
    };
  }
  const rel = frame - cycleStart;
  const localF = rel % period;
  const phase = localF / period;

  if (!elastic) {
    const flight = phase < 0.14 ? 0 : (phase - 0.14) / 0.86;
    const alt = 4 * flight * (1 - flight);
    return {
      alt,
      scaleY: 1,
      scaleX: 1,
      impactFlash: phase < 0.08 ? 1 - phase / 0.08 : 0,
      inHitstop: false,
      floorSag: 0,
      vyDisplay: 0,
    };
  }

  const evalElasticAt = (fEval: number) => {
    if (fEval < cycleStart) {
      return {alt: 0, syBase: 1, inHitstop: false, lf: -1};
    }
    const rEval = fEval - cycleStart;
    const lf = rEval % period;
    const contactDur = 0.14 * period;
    const hw = hitstopWarp(lf, [{at: 0, holdFrames: 2}]);
    const wf = hw.warpedFrame;
    if (wf < contactDur - 2) {
      const elapsedSec = Math.max(0, wf / 30);
      const rebound = 1 - springStep(elapsedSec, {f: 4.6, zeta: 0.32, r: 0});
      return {alt: 0, syBase: 1 - 0.44 * rebound, inHitstop: hw.inHitstop, lf};
    }
    const flight = seg(wf, contactDur - 2, period - 2);
    const alt = 4 * flight * (1 - flight);
    return {alt, syBase: 1, inHitstop: false, lf};
  };

  const cur = evalElasticAt(frame);
  const prev = evalElasticAt(frame - 1);
  const vyDisplay = cur.inHitstop ? 0 : -(cur.alt - prev.alt) * 300;
  let rawSy = cur.syBase;
  if (cur.alt > 0.001) {
    const vs = velocityStretch(0, vyDisplay, {gain: 0.018, maxStretch: 1.46, threshold: 2.0});
    rawSy = vs.sx;
  }
  const {sx, sy} = areaScale(rawSy, 0.48, 1.82);
  const impactFlash = phase < 0.18 ? clamp01(1 - cur.lf / 10) : 0;
  const floorSag = springImpulse(cur.lf + 1, 0, {amp: 18, f: 4.0, zeta: 0.34, fps: 30});
  const wave = shockwaveRing(cur.lf, 0, {durationFrames: 16, baseRadius: 34, maxRadius: 195, maxStroke: 8});

  return {
    alt: cur.alt,
    scaleY: sy,
    scaleX: sx,
    impactFlash,
    inHitstop: cur.inHitstop,
    floorSag,
    wave,
    vyDisplay,
  };
}

interface BallTrailTap {
  cx: number;
  y: number;
  sx: number;
  sy: number;
  alpha: number;
}

function buildBounceTrailTaps(
  frame: number,
  state: CelBounceState,
  cx: number,
  groundY: number,
  jumpHeight: number,
  size: number,
  cycleStart: number,
  period: number,
): BallTrailTap[] {
  if (frame < cycleStart || state.inHitstop) return [];
  const yAt = (fEval: number) => {
    const b = bouncePhysics(fEval, cycleStart, period, true);
    return groundY - size - b.alt * jumpHeight;
  };
  const actualVy = yAt(frame) - yAt(frame - 1);
  const gate = velocityGate(Math.abs(actualVy), 10, 32);
  if (gate <= 0.04) return [];
  return followChain(
    frame,
    (f) => {
      const b = bouncePhysics(f, cycleStart, period, true);
      return {
        cx,
        y: groundY - size - b.alt * jumpHeight,
        sx: b.scaleX,
        sy: b.scaleY,
      };
    },
    3,
    1.45,
  )
    .slice(1)
    .map((tap) => ({
      ...tap.value,
      alpha: tap.alpha * 0.82 * gate,
    }));
}

const CelBallProp: React.FC<{
  cx: number;
  groundY: number;
  jumpHeight: number;
  alt: number;
  scaleX: number;
  scaleY: number;
  tone: CelTone;
  seed: number;
  impactFlash?: number;
  size?: number;
  mood?: 'stone' | 'elastic' | 'none';
  inHitstop?: boolean;
  floorSag?: number;
  wave?: ShockwaveRingState;
  trailTaps?: readonly BallTrailTap[];
}> = ({
  cx,
  groundY,
  jumpHeight,
  alt,
  scaleX,
  scaleY,
  tone,
  seed,
  impactFlash = 0,
  size = 190,
  mood = 'elastic',
  inHitstop = false,
  floorSag = 0,
  wave,
  trailTaps,
}) => {
  const {frame, fps = 30} = useFilm();
  const y = groundY - size - alt * jumpHeight + (alt < 0.02 ? floorSag * 0.45 : 0);
  const shadowRx = (size * 0.44) * (1 - alt * 0.42) * Math.sqrt(scaleX);
  const blinkMod = (frame + seed * 11) % 68;
  const isBlink = blinkMod >= 64;
  const isSquashed = scaleY < 0.84;
  const isStretched = scaleY > 1.18;
  const tick = stepFrame(frame, 12, fps);
  const pupilShift = mood === 'elastic' ? Math.sin(tick * 0.35 + seed) * 2.5 : 0;
  return (
    <>
      {/* Ground contact shadow + shockwave ring + cel dust puffs */}
      <svg
        width={size * 2.6}
        height={84}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: cx - size * 1.3,
          top: groundY - 28 + floorSag * 0.5,
          overflow: 'visible',
          pointerEvents: 'none',
        }}
      >
        <ellipse cx={size * 1.3} cy={28} rx={shadowRx} ry={11} fill={paint.ink} opacity={0.22 + (1 - alt) * 0.18} />
        {wave && wave.active && (
          <ellipse
            cx={size * 1.3}
            cy={26}
            rx={wave.radius}
            ry={wave.radius * 0.23}
            fill="none"
            stroke={paint.tealShade}
            strokeWidth={wave.strokeWidth}
            opacity={wave.opacity * 0.82}
          />
        )}
        {impactFlash > 0.08 && (
          <g opacity={impactFlash} stroke={paint.ink} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
            <line x1={size * 1.3 - shadowRx - 18} y1={16} x2={size * 1.3 - shadowRx - 54} y2={-6} />
            <line x1={size * 1.3 + shadowRx + 18} y1={16} x2={size * 1.3 + shadowRx + 54} y2={-6} />
            <path
              d={`M${size * 1.3 - shadowRx - 8} 26 Q${size * 1.3 - shadowRx - 16} ${4 - 10 * impactFlash} ${size * 1.3 - shadowRx - 34} ${10 - 8 * impactFlash} Q${size * 1.3 - shadowRx - 54} ${6 - 6 * impactFlash} ${size * 1.3 - shadowRx - 56} 26 Z`}
              fill={paint.paper}
            />
            <path
              d={`M${size * 1.3 + shadowRx + 8} 26 Q${size * 1.3 + shadowRx + 16} ${4 - 10 * impactFlash} ${size * 1.3 + shadowRx + 34} ${10 - 8 * impactFlash} Q${size * 1.3 + shadowRx + 54} ${6 - 6 * impactFlash} ${size * 1.3 + shadowRx + 56} 26 Z`}
              fill={paint.paper}
            />
          </g>
        )}
      </svg>
      {/* Animator's blue-pencil rough-sketch onion-skin ghosts gated by true display velocity */}
      {trailTaps &&
        trailTaps.map((tap, idx) => (
          <svg
            key={idx}
            width={size}
            height={size}
            viewBox="0 0 220 220"
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: tap.cx - size / 2,
              top: tap.y,
              overflow: 'visible',
              transformOrigin: '50% 100%',
              transform: `scale(${tap.sx.toFixed(4)}, ${tap.sy.toFixed(4)})`,
              opacity: Number(tap.alpha.toFixed(3)),
              pointerEvents: 'none',
            }}
          >
            <circle
              cx={110}
              cy={110}
              r={98}
              fill="rgba(79, 134, 198, 0.08)"
              stroke={paint.pencilBlue}
              strokeWidth={4}
              strokeDasharray={idx === 0 ? '18 8' : '8 10'}
            />
            <line x1={30} y1={110} x2={190} y2={110} stroke={paint.pencilBlue} strokeWidth={2.2} strokeDasharray="8 6" />
            <line x1={110} y1={30} x2={110} y2={190} stroke={paint.pencilBlue} strokeWidth={2.2} strokeDasharray="8 6" />
          </svg>
        ))}
      {/* Upward fan impact burst rays during collision hitstop */}
      {inHitstop && (
        <svg
          width={320}
          height={180}
          viewBox="-160 -160 320 180"
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: cx - 160,
            top: groundY - 172,
            pointerEvents: 'none',
          }}
        >
          {[-162, -138, -112, -68, -42, -18].map((deg, idx) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={idx}
                x1={Math.cos(rad) * 94}
                y1={Math.sin(rad) * 94}
                x2={Math.cos(rad) * 136}
                y2={Math.sin(rad) * 136}
                stroke={paint.pencilBlue}
                strokeWidth={5.5}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      )}
      {/* Hand-inked boiling ball anchored to bottom contact point */}
      <div
        style={{
          position: 'absolute',
          left: cx - size / 2,
          top: y,
          width: size,
          height: size,
          transformOrigin: '50% 100%',
          transform: `scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`,
        }}
      >
        <div style={{transform: `scale(${(size / 220).toFixed(4)})`, transformOrigin: '0 0'}}>
          <CelBoilFrame d={BALL_D} shadowPath={BALL_SHADE} width={220} height={220} tone={tone} seed={seed} />
        </div>
        {/* Specular highlight + expressive two-tone cel face */}
        <svg width={size} height={size} viewBox="0 0 220 220" aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <ellipse cx={74} cy={62} rx={22} ry={11} transform="rotate(-32 74 62)" fill="#ffffff" opacity={0.74} />
          {mood !== 'none' && (
            <g stroke={paint.ink} strokeLinecap="round" strokeLinejoin="round">
              {mood === 'stone' ? (
                <>
                  <line x1={68} y1={92} x2={98} y2={98} strokeWidth={5} />
                  <line x1={122} y1={98} x2={152} y2={92} strokeWidth={5} />
                  {isBlink ? (
                    <>
                      <line x1={74} y1={112} x2={96} y2={112} strokeWidth={4.5} />
                      <line x1={124} y1={112} x2={146} y2={112} strokeWidth={4.5} />
                    </>
                  ) : (
                    <>
                      <circle cx={85} cy={112} r={8.5} fill="#ffffff" strokeWidth={3.5} />
                      <circle cx={135} cy={112} r={8.5} fill="#ffffff" strokeWidth={3.5} />
                      <circle cx={86} cy={112} r={4} fill={paint.ink} stroke="none" />
                      <circle cx={136} cy={112} r={4} fill={paint.ink} stroke="none" />
                    </>
                  )}
                  <line x1={94} y1={142} x2={126} y2={142} strokeWidth={4.5} />
                </>
              ) : isSquashed ? (
                <>
                  <path d="M72 104 L92 112 L72 120" fill="none" strokeWidth={5} />
                  <path d="M148 104 L128 112 L148 120" fill="none" strokeWidth={5} />
                  <path d="M90 138 Q110 152 130 138" fill="none" strokeWidth={5} />
                </>
              ) : isBlink ? (
                <>
                  <path d="M73 110 Q85 118 97 110" fill="none" strokeWidth={4.5} />
                  <path d="M123 110 Q135 118 147 110" fill="none" strokeWidth={4.5} />
                  <path d="M96 138 Q110 148 124 138" fill="none" strokeWidth={4.5} />
                </>
              ) : (
                <>
                  <ellipse cx={85} cy={110} rx={11} ry={isStretched ? 15 : 12} fill="#ffffff" strokeWidth={3.5} />
                  <ellipse cx={135} cy={110} rx={11} ry={isStretched ? 15 : 12} fill="#ffffff" strokeWidth={3.5} />
                  <circle cx={86 + pupilShift} cy={110} r={5} fill={paint.ink} stroke="none" />
                  <circle cx={136 + pupilShift} cy={110} r={5} fill={paint.ink} stroke="none" />
                  <circle cx={89 + pupilShift} cy={106} r={2} fill="#ffffff" stroke="none" />
                  <circle cx={139 + pupilShift} cy={106} r={2} fill="#ffffff" stroke="none" />
                  {isStretched ? (
                    <ellipse cx={110} cy={142} rx={8} ry={11} fill={paint.coralShade} strokeWidth={4} />
                  ) : (
                    <path d="M95 136 Q110 150 125 136" fill="none" strokeWidth={4.5} />
                  )}
                </>
              )}
            </g>
          )}
        </svg>
      </div>
    </>
  );
};

const StudioPegbarBand: React.FC<{zoneX: number}> = ({zoneX}) => (
  <CelPegbarHeader x={zoneX - 960} y={14} width={1920} />
);

const CelCartoonDemoScene: React.FC = () => {
  const {frame, fps = 30, time, width, height} = useFilm();
  const cues = React.useMemo(() => computeCues(time), [time]);
  const camKeys = React.useMemo(() => buildCamKeys(cues), [cues]);
  const {b1, b2, b3, b4, b5, m} = cues;
  const cam = withHandheld(cameraAt(frame, camKeys), 'cel-handheld', frame, {amp: 3.5, rotDeg: 0.18, freq: 0.55, fps});
  const tick12 = stepFrame(frame, 12, fps);

  // Zone 1 twin balls: stone heavy thud vs water balloon elastic jiggle settle (zero dead freeze!)
  const inZ1Pause = frame >= m.stone + 8 && frame <= m.waterBalloon + 28;
  const z1PauseSec = inZ1Pause ? (frame - (m.stone + 8)) / fps : 0;
  const z1RawHard = bouncePhysics(frame, 12, 54, false);
  const z1RawSoft = bouncePhysics(frame, 12, 54, true);
  const z1Hard: CelBounceState = inZ1Pause
    ? {
        alt: Math.abs(Math.sin(z1PauseSec * 22)) * 0.04 * Math.exp(-z1PauseSec * 4.5),
        scaleY: 1,
        scaleX: 1,
        impactFlash: Math.max(0, 0.7 - z1PauseSec * 2),
        inHitstop: false,
        floorSag: 0,
        vyDisplay: 0,
      }
    : z1RawHard;
  const z1Jiggle = inZ1Pause
    ? 0.28 * Math.cos(z1PauseSec * 16) * Math.exp(-z1PauseSec * 1.9)
    : 0;
  const z1Soft: CelBounceState = inZ1Pause
    ? {
        alt: 0,
        scaleY: 0.72 + z1Jiggle,
        scaleX: 1 / (0.72 + z1Jiggle),
        impactFlash: 0.35 + 0.35 * Math.abs(Math.sin(tick12 * 0.6)),
        inHitstop: false,
        floorSag: 0,
        vyDisplay: 0,
      }
    : z1RawSoft;
  const z1Trail = inZ1Pause || frame > b1.to + 8
    ? undefined
    : buildBounceTrailTaps(frame, z1Soft, Z1 + 400, 735, 300, 190, 12, 54);

  // Zone 2 jumper character physics: deep crouch -> spring launch -> 2f hitstop landing -> breathing idle
  const z2Launch = actionAt(frame, m.springUp, 'elastic', {
    drive: 7,
    prep: 12,
    settle: 18,
    anticipation: 0.12,
    lag: 3,
  });
  // `impulse` is a one-frame contact marker, not a positional offset. Keep the
  // launch on the authored ballistic arc and use only the short post-contact
  // recoil for the paper character's body and scarf.
  const launchRecoil = z2Launch.dt >= 0 ? z2Launch.recoil : 0;
  const z2CrouchP = Math.max(
    seg(frame, m.crouchGround - 6, m.bendKnees + 18) * (1 - seg(frame, m.springUp - 4, m.springUp + 8)),
    z2Launch.windup * 0.82,
  );
  const z2JumpSec = Math.max(0, (frame - (m.springUp - 4)) / fps);
  const z2FlightP = seg(frame, m.springUp - 4, m.direction + 26);
  const z2Arc = 4 * 220 * z2FlightP * (1 - z2FlightP);
  const z2LandRebound = frame >= m.direction + 26
    ? celImpactRebound(frame, m.direction + 26, {holdFrames: 2, squashAmp: 0.26, f: 3.8, zeta: 0.34, fps})
    : null;
  const z2LandFollow = z2LandRebound ? 1 - z2LandRebound.sy : 0;
  const z2Breath = 4.5 * Math.sin(tick12 * 0.45);
  const z2CharY = 535 + z2CrouchP * 54 - z2Arc - launchRecoil * 10 + Math.max(0, z2LandFollow) * 58 + z2Breath;
  const z2ScarfLag = Math.max(-28, Math.min(34, (z2FlightP > 0 && z2FlightP < 1 ? (z2FlightP < 0.5 ? 28 : -24) : -14 * z2LandFollow) +
    6 * Math.sin(tick12 * 0.55) + launchRecoil * 6));
  const z2StretchY = z2CrouchP > 0.05
    ? 1 - 0.18 * z2CrouchP
    : z2FlightP > 0 && z2FlightP < 1
      ? 1 + 0.18 * Math.sin(z2FlightP * Math.PI) + z2Launch.recoil * 0.035
      : (z2LandRebound ? z2LandRebound.sy : 1) + 0.02 * Math.sin(tick12 * 0.45);
  const z2EyeBlink = (frame % 70) >= 66;
  const z2HeroPreIdle = frame < m.crouchGround - 4;
  const z2IdleSy = 1 + 0.045 * Math.sin(tick12 * 0.5);

  // Zone 3 live stroboscopic drop cycle + impact bounce + morph silhouettes
  const z3DropPhase = (Math.max(0, frame - (b3.from + 4)) % 36) / 36;
  const z3DropFast = z3DropPhase < 0.72 ? z3DropPhase / 0.72 : 1 - (z3DropPhase - 0.72) / 0.28;
  const z3Drop = {
    alt: 0.78 * (1 - z3DropFast * z3DropFast),
    scaleY: 1.38 + 0.24 * Math.sin(z3DropFast * Math.PI),
    scaleX: 1 / (1.38 + 0.24 * Math.sin(z3DropFast * Math.PI)),
    impactFlash: z3DropPhase > 0.66 && z3DropPhase < 0.8 ? 0.85 : 0,
  };
  const z3Impact = bouncePhysics(frame, m.slenderDrop, 38, true);
  const z3ImpactTrail = frame >= m.slenderDrop - 6 && frame >= b3.from - 6 && frame <= b3.to + 8
    ? buildBounceTrailTaps(frame, z3Impact, Z3, 718, 44, 172, m.slenderDrop, 38)
    : undefined;
  const morphSquash = React.useMemo(() => ellipsePoints(160, 210, 138, 62, 24), []);
  const morphCircle = React.useMemo(() => ellipsePoints(160, 155, 92, 92, 24), []);

  // Zone 4 area conservation vs broken height-only squash + beat-tail elasticity test
  const z4Squash1 = easeInOutCubic(seg(frame, m.halfHeight - 6, m.doubleWidth + 16));
  const z4BounceBack = frame >= m.keepArea - 6 ? springStep((frame - (m.keepArea - 6)) / fps, SPRING.bouncy) : 0;
  const z4TailPulse = frame >= b4.to - 45 ? 0.10 * Math.sin((frame - (b4.to - 45)) * 0.22) : 0;
  const z4ScaleY = Math.max(0.5, 1 - 0.5 * z4Squash1 * (1 - z4BounceBack * 0.72) + z4TailPulse);
  const z4GoodScaleX = 1 / z4ScaleY;
  const z4BadSquash = easeInOutCubic(seg(frame, m.heightOnly - 6, m.missingPiece + 16)) * (1 - z4BounceBack * 0.35);
  const z4BadScaleY = 1 - 0.5 * z4BadSquash;

  // Zone 5 callback with method swap
  const swapped = frame >= m.swapMethod;
  const z5Blue = bouncePhysics(frame, b5.from + 4, 50, swapped);
  const z5Coral = bouncePhysics(frame, b5.from + 4, 50, !swapped);
  const z5BlueTrail = swapped && frame >= b5.from - 6
    ? buildBounceTrailTaps(frame, z5Blue, Z5 - 400, 735, 300, 190, b5.from + 4, 50)
    : undefined;
  const z5CoralTrail = !swapped && frame >= b5.from - 6
    ? buildBounceTrailTaps(frame, z5Coral, Z5 + 400, 735, 300, 190, b5.from + 4, 50)
    : undefined;
  const z5FloorSag = swapped ? z5Blue.floorSag : z5Coral.floorSag;
  const z5FloorCx = swapped ? 560 : 1360;
  const swapRibbonP = frame >= m.swapMethod - 14 ? springStep((frame - (m.swapMethod - 14)) / fps, SPRING.bouncy) : 0;

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', background: paint.paper}}>
      <CelStage cam={cam} worldWidth={WORLD_WIDTH} worldHeight={WORLD_HEIGHT}>
        {/* ================= ZONE 1 (B01): TWIN BALLS SAME ARC — STONE vs WATER BALLOON ================= */}
        {frame <= b1.to + 8 && (
          <>
            <StudioPegbarBand zoneX={Z1} />
            <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', left: Z1 - 960, top: 0, pointerEvents: 'none'}}>
              <rect x={148} y={228} width={1624} height={536} rx={20} fill={paint.ink} opacity={0.12} />
              <rect x={140} y={220} width={1624} height={536} rx={20} fill={paint.paper} stroke={paint.ink} strokeWidth={4} />
              <rect x={154} y={234} width={1596} height={378} rx={12} fill="#e9f1f8" />
              <rect x={154} y={612} width={1596} height={130} rx={12} fill="#eedbb4" />
              {/* Shared apex height line */}
              <line x1={180} y1={264} x2={1740} y2={264} stroke={paint.tealShade} strokeWidth={4} strokeDasharray="16 12" />
              {/* Reactive elastic ground plank bowing under coral water-balloon impact */}
              <path
                d={`M176 726 L960 726 Q1360 ${(726 + z1Soft.floorSag * 1.35).toFixed(2)} 1744 726 L1744 744 Q1360 ${(744 + z1Soft.floorSag * 1.35).toFixed(2)} 960 744 L176 744 Z`}
                fill={paint.yellow}
                stroke={paint.ink}
                strokeWidth={4}
                strokeLinejoin="round"
              />
              {/* Vertical track guides */}
              <line x1={560} y1={264} x2={560} y2={726} stroke={paint.ink} strokeWidth={2.5} strokeDasharray="8 10" opacity={0.35} />
              <line x1={1360} y1={264} x2={1360} y2={726} stroke={paint.ink} strokeWidth={2.5} strokeDasharray="8 10" opacity={0.35} />
            </svg>

            <CelBallProp
              cx={Z1 - 400}
              groundY={735}
              jumpHeight={300}
              alt={z1Hard.alt}
              scaleX={z1Hard.scaleX}
              scaleY={z1Hard.scaleY}
              tone="blue"
              seed={11}
              mood="stone"
              impactFlash={z1Hard.impactFlash}
            />
            <CelBallProp
              cx={Z1 + 400}
              groundY={735}
              jumpHeight={300}
              alt={z1Soft.alt}
              scaleX={z1Soft.scaleX}
              scaleY={z1Soft.scaleY}
              tone="coral"
              seed={23}
              mood="elastic"
              impactFlash={z1Soft.impactFlash}
              inHitstop={z1Soft.inHitstop}
              floorSag={z1Soft.floorSag}
              wave={z1Soft.wave}
              trailTaps={z1Trail}
            />

            <CelActionBubble
              text="像石头？"
              x={Z1 - 600}
              y={98}
              width={380}
              height={112}
              size={56}
              tone="blue"
              startFrame={m.stone - 10}
              seed={12}
            />
            <CelActionBubble
              text="像水气球！"
              x={Z1 + 190}
              y={98}
              width={420}
              height={112}
              size={56}
              tone="coral"
              startFrame={m.softer - 6}
              seed={14}
            />
          </>
        )}

        {/* ================= ZONE 2 (B02): ANTICIPATION CROUCH & LAUNCH ================= */}
        {frame >= b2.from - 6 && frame <= b2.to + 8 && (
          <>
            <StudioPegbarBand zoneX={Z2} />
            <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', left: Z2 - 960, top: 0, pointerEvents: 'none'}}>
              <rect x={148} y={228} width={1624} height={536} rx={20} fill={paint.ink} opacity={0.12} />
              <rect x={140} y={220} width={1624} height={536} rx={20} fill={paint.paper} stroke={paint.ink} strokeWidth={4} />
              <rect x={154} y={234} width={1596} height={378} rx={12} fill="#e7f3ef" />
              <rect x={154} y={612} width={1596} height={130} rx={12} fill="#eee0ba" />
              <rect x={176} y={726} width={1568} height={18} rx={9} fill={paint.teal} stroke={paint.ink} strokeWidth={4} />
              {/* Onion-skin resting circle ghost showing how far the ball compressed downward */}
              <circle cx={620} cy={622} r={104} fill="none" stroke={paint.blueShade} strokeWidth={5} strokeDasharray="14 10" opacity={0.75} />
              {/* Upward trajectory arc preview */}
              <path
                d="M620 560 Q790 240 1010 320"
                fill="none"
                stroke={paint.coral}
                strokeWidth={7}
                strokeDasharray="18 14"
                opacity={0.35 + z2FlightP * 0.65}
              />
              <polygon points="1015,322 982,294 988,338" fill={paint.coral} stroke={paint.ink} strokeWidth={3} opacity={0.35 + z2FlightP * 0.65} />

              {/* Expressive two-tone chunky cel mascot jumper with lagging scarf tail & crouch-launch-land follow-through */}
              <ellipse
                cx={1355}
                cy={730}
                rx={64 * (1 - z2Arc / 500) * (1 + z2CrouchP * 0.25)}
                ry={11}
                fill={paint.ink}
                opacity={0.26}
              />
              <g transform={`translate(1355 ${z2CharY.toFixed(1)}) scale(${(1 / z2StretchY).toFixed(3)}, ${z2StretchY.toFixed(3)})`}>
                {/* Trailing coral scarf showing real follow-through velocity drag */}
                <path
                  d={`M-18 -38 Q-76 ${-32 + z2ScarfLag} -118 ${-12 + z2ScarfLag * 1.4} Q-82 ${10 + z2ScarfLag} -18 -20 Z`}
                  fill={paint.coral}
                  stroke={paint.ink}
                  strokeWidth={5}
                  strokeLinejoin="round"
                />
                {/* Chunky two-tone boots & bent knees */}
                <path
                  d={`M-22 36 Q${-48 - z2CrouchP * 26} 76 -26 ${122 - z2CrouchP * 38} M22 36 Q${48 + z2CrouchP * 26} 76 26 ${122 - z2CrouchP * 38}`}
                  fill="none"
                  stroke={paint.ink}
                  strokeWidth={14}
                  strokeLinecap="round"
                />
                <ellipse cx={-30} cy={126 - z2CrouchP * 38} rx={22} ry={11} fill={paint.yellow} stroke={paint.ink} strokeWidth={4.5} />
                <ellipse cx={30} cy={126 - z2CrouchP * 38} rx={22} ry={11} fill={paint.yellow} stroke={paint.ink} strokeWidth={4.5} />
                {/* Two-tone hoodie torso */}
                <path
                  d="M-40 -42 Q0 -52 40 -42 L46 42 Q0 54 -46 42 Z"
                  fill={paint.blue}
                  stroke={paint.ink}
                  strokeWidth={5}
                  strokeLinejoin="round"
                />
                <path d="M10 -44 L40 -42 L46 42 Q26 48 8 46 Z" fill={paint.blueShade} />
                {/* Swinging expressive arms */}
                <path
                  d={`M-40 -26 Q${-78 - z2Arc * 0.08} ${-8 + z2CrouchP * 32 - z2Arc * 0.18} -66 ${18 - z2Arc * 0.25}
                      M40 -26 Q${78 + z2Arc * 0.08} ${-8 + z2CrouchP * 32 - z2Arc * 0.18} 66 ${18 - z2Arc * 0.25}`}
                  fill="none"
                  stroke={paint.ink}
                  strokeWidth={12}
                  strokeLinecap="round"
                />
                {/* Head + hair tuft + blinking eyes */}
                <circle cx={0} cy={-86} r={44} fill={paint.yellow} stroke={paint.ink} strokeWidth={5} />
                <path d="M-24 -124 Q-4 -148 16 -126 Q28 -144 38 -116 Q10 -122 -24 -124 Z" fill={paint.coral} stroke={paint.ink} strokeWidth={4} strokeLinejoin="round" />
                {z2EyeBlink ? (
                  <>
                    <path d="M-22 -86 Q-14 -79 -6 -86" fill="none" stroke={paint.ink} strokeWidth={4.5} strokeLinecap="round" />
                    <path d="M8 -86 Q16 -79 24 -86" fill="none" stroke={paint.ink} strokeWidth={4.5} strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    <circle cx={-14} cy={-86} r={7.5} fill="#ffffff" stroke={paint.ink} strokeWidth={3.5} />
                    <circle cx={16} cy={-86} r={7.5} fill="#ffffff" stroke={paint.ink} strokeWidth={3.5} />
                    <circle cx={-12} cy={-86} r={3.5} fill={paint.ink} />
                    <circle cx={18} cy={-86} r={3.5} fill={paint.ink} />
                  </>
                )}
                <path d={z2JumpSec > 0 && z2FlightP < 0.8 ? 'M-8 -66 Q2 -54 12 -66 Z' : 'M-9 -66 Q2 -58 13 -66'} fill="none" stroke={paint.ink} strokeWidth={4} strokeLinecap="round" />
              </g>
            </svg>

            {/* Pre-crouch breathing ball before anticipation trigger */}
            {z2HeroPreIdle && (
              <CelBallProp
                cx={Z2 - 338}
                groundY={738}
                jumpHeight={0}
                alt={0}
                scaleX={1 / z2IdleSy}
                scaleY={z2IdleSy}
                tone="coral"
                seed={30}
                size={220}
              />
            )}

            {/* Primary CelSquashPop hero ball performing full anticipation -> stretch launch -> squash landing */}
            {frame >= m.crouchGround - 4 && frame < m.anticipation + 38 && (
              <CelSquashPop
                x={Z2 - 448}
                y={518}
                jump={265}
                startFrame={m.crouchGround - 4}
                endFrame={m.anticipation + 36}
              >
                <CelBoilFrame d={BALL_D} shadowPath={BALL_SHADE} width={220} height={220} tone="coral" seed={31} />
              </CelSquashPop>
            )}

            {/* Repeating second hop at beat tail so screen never settles dead */}
            {frame >= m.anticipation + 38 && (
              <CelSquashPop
                x={Z2 - 448}
                y={518}
                jump={220}
                startFrame={m.anticipation + 38}
                endFrame={b2.to + 4}
              >
                <CelBoilFrame d={BALL_D} shadowPath={BALL_SHADE} width={220} height={220} tone="coral" seed={35} />
              </CelSquashPop>
            )}

            {/* Sliding directional arrow ribbon */}
            <div style={{position: 'absolute', left: Z2 - 140, top: 375}}>
              <CelAnticipationSlide dx={150} dy={-95} startFrame={m.springUp - 16} endFrame={m.direction + 20}>
                <svg width={180} height={110} aria-hidden="true">
                  <path d="M12 72 L112 36 L100 12 L166 26 L124 78 L118 54 L20 90 Z"
                    fill={paint.yellow} stroke={paint.ink} strokeWidth={4} strokeLinejoin="round" />
                </svg>
              </CelAnticipationSlide>
            </div>

            <CelActionBubble
              text="先缩后弹"
              x={Z2 - 730}
              y={98}
              width={390}
              height={112}
              size={58}
              tone="teal"
              startFrame={b2.from + 4}
              seed={21}
            />
            <CelActionBubble
              text="预备动作"
              x={Z2 + 305}
              y={98}
              width={420}
              height={116}
              size={60}
              tone="yellow"
              startFrame={m.anticipation - 10}
              seed={22}
            />
          </>
        )}

        {/* ================= ZONE 3 (B03): MACRO-MICRO ZOOM INTO 3-PHASE IMPACT BREAKDOWN ================= */}
        {frame >= b3.from - 6 && frame <= b3.to + 8 && (
          <CelMacroZoom
            cx={Z3}
            cy={560}
            startFrame={b3.from + 4}
            endFrame={b3.from + 54}
            scaleTo={3.0}
            worldWidth={WORLD_WIDTH}
            worldHeight={WORLD_HEIGHT}
            macro={
              <>
                <StudioPegbarBand zoneX={Z3} />
                <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', left: Z3 - 960, top: 0}}>
                  <rect x={160} y={715} width={1600} height={22} rx={11} fill={paint.yellow} stroke={paint.ink} strokeWidth={4} />
                  <circle cx={960} cy={560} r={160} fill="none" stroke={paint.coral} strokeWidth={6} strokeDasharray="16 12" />
                </svg>
                <CelBallProp
                  cx={Z3}
                  groundY={715}
                  jumpHeight={280}
                  alt={1 - easeInOutCubic(seg(frame, b3.from + 2, b3.from + 42))}
                  scaleX={0.72}
                  scaleY={1.38}
                  tone="coral"
                  seed={41}
                />
              </>
            }
            micro={
              <>
                <StudioPegbarBand zoneX={Z3} />
                {/* 3 Illustrated animator's storyboard panels + arc-of-action guides */}
                <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', left: Z3 - 960, top: 0, pointerEvents: 'none'}}>
                  {[
                    {x: 118, w: 472, sky: '#e6eff7', floor: '#eddab4', accent: paint.yellow},
                    {x: 688, w: 544, sky: '#f8ebe6', floor: '#f2d3b5', accent: paint.coral},
                    {x: 1330, w: 472, sky: '#e4f4ef', floor: '#e4dec1', accent: paint.teal},
                  ].map((pan, pIdx) => (
                    <g key={pIdx}>
                      <rect x={pan.x + 8} y={248} width={pan.w} height={520} rx={18} fill={paint.ink} opacity={0.16} />
                      <rect x={pan.x} y={240} width={pan.w} height={520} rx={18} fill={paint.paper} stroke={paint.ink} strokeWidth={4.5} />
                      <rect x={pan.x + 12} y={252} width={pan.w - 24} height={360} rx={10} fill={pan.sky} />
                      <rect x={pan.x + 12} y={612} width={pan.w - 24} height={136} rx={10} fill={pan.floor} />
                      <line x1={pan.x + 12} y1={612} x2={pan.x + pan.w - 12} y2={612} stroke={paint.ink} strokeWidth={2.5} opacity={0.25} />
                      <rect x={pan.x + 18} y={256} width={156} height={34} rx={8} fill={pan.accent} stroke={paint.ink} strokeWidth={3} />
                      <line x1={pan.x + pan.w / 2} y1={270} x2={pan.x + pan.w / 2} y2={735} stroke={paint.pencilBlue} strokeWidth={1.6} strokeDasharray="8 8" opacity={0.38} />
                    </g>
                  ))}

                  {/* Shared contact floor line across all 3 stroboscopic breakdown frames */}
                  <rect x={142} y={718} width={424} height={16} rx={8} fill={paint.yellow} stroke={paint.ink} strokeWidth={3.5} />
                  <rect x={712} y={718} width={496} height={16} rx={8} fill={paint.coral} stroke={paint.ink} strokeWidth={3.5} />
                  <rect x={1354} y={718} width={424} height={16} rx={8} fill={paint.teal} stroke={paint.ink} strokeWidth={3.5} />

                  {/* Panel 1 speed streaks + teardrop motion guides */}
                  <g stroke={paint.ink} strokeWidth={4.5} strokeLinecap="round" opacity={0.82}>
                    {[245, 290, 420, 462].map((lx, i) => (
                      <line key={i} x1={lx} y1={310 + ((frame * 11 + i * 32) % 90)} x2={lx} y2={430 + ((frame * 11 + i * 32) % 90)} />
                    ))}
                  </g>

                  {/* Bold comic inked arrows linking the 3 storyboard frames */}
                  {[
                    {x: 604, y: 496},
                    {x: 1246, y: 496},
                  ].map((arr, idx) => (
                    <g key={idx} transform={`translate(${arr.x}, ${arr.y})`}>
                      <path
                        d="M0 -14 H46 V-30 L74 0 L46 30 V14 H0 Z"
                        fill={paint.ink}
                        opacity={0.2}
                        transform="translate(4, 5)"
                      />
                      <path
                        d="M0 -14 H46 V-30 L74 0 L46 30 V14 H0 Z"
                        fill={paint.yellow}
                        stroke={paint.ink}
                        strokeWidth={4}
                        strokeLinejoin="round"
                      />
                    </g>
                  ))}

                  {/* Impact starburst behind frame 2 */}
                  <g transform="translate(960 658)" opacity={frame >= m.spreadOut - 6 ? 0.92 : 0.65}>
                    {[-78, -50, -22, 22, 50, 78].map((ang, i) => {
                      const rad = ((ang - 90) * Math.PI) / 180;
                      const pulse = 1 + 0.14 * Math.sin(frame * 0.35 + i);
                      return (
                        <line
                          key={i}
                          x1={Math.cos(rad) * 140}
                          y1={Math.sin(rad) * 90}
                          x2={Math.cos(rad) * 208 * pulse}
                          y2={Math.sin(rad) * 132 * pulse}
                          stroke={paint.yellowShade}
                          strokeWidth={7.5}
                          strokeLinecap="round"
                        />
                      );
                    })}
                  </g>

                  {/* Panel 3 animator's blue-pencil rough keyframe sketch before full ink morph */}
                  {frame < m.squash + 10 && (
                    <g transform="translate(1566 575)" opacity={0.92}>
                      <ellipse cx={0} cy={96} rx={118} ry={44} fill="rgba(86, 216, 180, 0.14)" stroke={paint.pencilBlue} strokeWidth={2.8} strokeDasharray="10 8" />
                      <path d="M-90 88 Q-108 16 -64 -26 M90 88 Q108 16 64 -26" fill="none" stroke={paint.pencilBlue} strokeWidth={2.8} strokeDasharray="8 6" />
                      <circle cx={0} cy={-16} r={82} fill="rgba(86, 216, 180, 0.24)" stroke={paint.pencilBlue} strokeWidth={4.2} strokeDasharray="16 7" />
                      <circle cx={0} cy={-16} r={74} fill="none" stroke={paint.ink} strokeWidth={2} strokeDasharray="24 12" opacity={0.45} />
                      <line x1={-96} y1={-16} x2={96} y2={-16} stroke={paint.pencilBlue} strokeWidth={1.8} opacity={0.65} />
                      <line x1={0} y1={-110} x2={0} y2={78} stroke={paint.pencilBlue} strokeWidth={1.8} opacity={0.65} />
                      {/* Rough penciled face & specular guide so Panel 3 matches Panels 1 & 2's character life */}
                      <ellipse cx={-28} cy={-56} rx={18} ry={8} transform="rotate(-28 -28 -56)" fill="#ffffff" opacity={0.65} />
                      <ellipse cx={-22} cy={-18} rx={9} ry={11} fill="#ffffff" stroke={paint.pencilBlue} strokeWidth={3} />
                      <ellipse cx={22} cy={-18} rx={9} ry={11} fill="#ffffff" stroke={paint.pencilBlue} strokeWidth={3} />
                      <circle cx={-21} cy={-18} r={4} fill={paint.pencilBlue} />
                      <circle cx={23} cy={-18} r={4} fill={paint.pencilBlue} />
                      <path d="M-14 6 Q0 18 14 6" fill="none" stroke={paint.pencilBlue} strokeWidth={3.5} strokeLinecap="round" />
                      <path d="M-24 -130 Q0 -160 24 -130" fill="none" stroke={paint.coral} strokeWidth={4.5} strokeLinecap="round" />
                      <polygon points="0,-168 -11,-146 11,-146" fill={paint.coral} />
                    </g>
                  )}
                </svg>

                {/* Exposure-sheet panel badges (HTML divs outside transformed <g>) */}
                {[
                  {x: Z3 - 818, text: 'KEY 01 · STRETCH'},
                  {x: Z3 - 248, text: 'KEY 02 · IMPACT'},
                  {x: Z3 + 394, text: 'KEY 03 · REBOUND'},
                ].map((tag, ti) => (
                  <div
                    key={ti}
                    style={{
                      position: 'absolute',
                      left: tag.x,
                      top: 256,
                      width: 156,
                      height: 34,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: FONT_MONO,
                      fontSize: 13,
                      fontWeight: 800,
                      color: paint.ink,
                      letterSpacing: '0.04em',
                      pointerEvents: 'none',
                    }}
                  >
                    {tag.text}
                  </div>
                ))}

                {/* Pose 1 (Left): Unmistakable elongated teardrop velocity stretch-drop cycle */}
                <CelBallProp
                  cx={Z3 - 606}
                  groundY={718}
                  jumpHeight={235}
                  alt={z3Drop.alt}
                  scaleX={z3Drop.scaleX}
                  scaleY={z3Drop.scaleY}
                  tone="coral"
                  seed={51}
                  size={168}
                  impactFlash={z3Drop.impactFlash}
                />

                {/* Pose 2 (Center): Crisp live impact pancake squash & spring bounce */}
                <CelBallProp
                  cx={Z3}
                  groundY={718}
                  jumpHeight={125}
                  alt={frame >= m.slenderDrop - 6 ? z3Impact.alt * 0.35 : 0}
                  scaleX={frame >= m.slenderDrop - 6 ? z3Impact.scaleX * 1.18 : 1.38}
                  scaleY={frame >= m.slenderDrop - 6 ? z3Impact.scaleY * 0.84 : 0.72}
                  tone="coral"
                  seed={52}
                  impactFlash={Math.max(z3Impact.impactFlash, 0.55)}
                  inHitstop={frame >= m.slenderDrop - 6 && z3Impact.inHitstop}
                  wave={frame >= m.slenderDrop - 6 ? z3Impact.wave : undefined}
                  trailTaps={z3ImpactTrail}
                  size={172}
                />

                {/* Pose 3 (Right): Native CelElasticMorph springing from pancake back into pure circle */}
                {frame >= m.squash + 10 && (
                  <div style={{position: 'absolute', left: Z3 + 446, top: 425}}>
                    <CelElasticMorph
                      from={morphSquash}
                      to={morphCircle}
                      width={320}
                      height={295}
                      tone="teal"
                      seed={53}
                      startFrame={m.backCircle - 14}
                      endFrame={m.backCircle + 32}
                    />
                  </div>
                )}

                <CelActionBubble
                  text="速度拉长"
                  x={Z3 - 765}
                  y={105}
                  width={370}
                  height={108}
                  size={54}
                  tone="yellow"
                  startFrame={m.fastest - 4}
                  seed={31}
                />
                <CelActionBubble
                  text="触地拍扁"
                  x={Z3 - 185}
                  y={105}
                  width={370}
                  height={108}
                  size={54}
                  tone="coral"
                  startFrame={m.spreadOut - 6}
                  seed={32}
                />
                <CelActionBubble
                  text="减速复圆"
                  x={Z3 + 400}
                  y={105}
                  width={370}
                  height={108}
                  size={54}
                  tone="teal"
                  startFrame={m.backCircle - 32}
                  seed={33}
                />
              </>
            }
          />
        )}

        {/* ================= ZONE 4 (B04): AREA CONSERVATION GRID & CEL BAR CHART ================= */}
        {frame >= b4.from - 6 && frame <= b4.to + 8 && (
          <>
            <StudioPegbarBand zoneX={Z4} />
            {/* Left measurement panel: Transparent square grids comparing Conserved Area vs Height-Only Squash */}
            <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', left: Z4 - 960, top: 0, pointerEvents: 'none'}}>
              {[
                {gx: 140, color: paint.tealShade},
                {gx: 660, color: paint.coralShade},
              ].map(({gx, color}, boxIdx) => (
                <g key={boxIdx} transform={`translate(${gx} 260)`}>
                  <rect x={0} y={0} width={450} height={450} rx={12} fill="#fffdf3" stroke={paint.ink} strokeWidth={4} />
                  {Array.from({length: 8}, (_, i) => (
                    <React.Fragment key={i}>
                      <line x1={(i + 1) * 50} y1={0} x2={(i + 1) * 50} y2={450} stroke={color} strokeWidth={1.6} opacity={0.35} />
                      <line x1={0} y1={(i + 1) * 50} x2={450} y2={(i + 1) * 50} stroke={color} strokeWidth={1.6} opacity={0.35} />
                    </React.Fragment>
                  ))}
                  <line x1={18} y1={410} x2={432} y2={410} stroke={paint.ink} strokeWidth={4} />
                </g>
              ))}
              {/* Dashed missing-area warning ring inside the height-only box */}
              {z4BadSquash > 0.2 && (
                <ellipse
                  cx={885}
                  cy={670 - 95 * z4BadScaleY}
                  rx={95 * (1 / z4BadScaleY)}
                  ry={95 * z4BadScaleY}
                  fill="none"
                  stroke={paint.coral}
                  strokeWidth={5}
                  strokeDasharray="12 8"
                  opacity={z4BadSquash * 0.9}
                />
              )}
            </svg>

            {/* Box A: Area-Conserved ball (height x0.5 -> width x2.0) */}
            <CelBallProp
              cx={Z4 - 595}
              groundY={670}
              jumpHeight={0}
              alt={0}
              scaleX={z4GoodScaleX}
              scaleY={z4ScaleY}
              tone="teal"
              seed={61}
              size={180}
            />

            {/* Box B: Broken height-only ball (height x0.5, width stays x1.0 -> loses half its area!) */}
            <CelBallProp
              cx={Z4 - 75}
              groundY={670}
              jumpHeight={0}
              alt={0}
              scaleX={1}
              scaleY={z4BadScaleY}
              tone="blue"
              seed={62}
              size={180}
            />

            {/* Right panel: Native CelBarChart quantifying preserved area (100% vs 50%) */}
            <CelBarChart
              x={Z4 + 275}
              y={275}
              width={530}
              height={395}
              bars={[
                {label: '面积守恒', value: 100, tone: 'teal'},
                {label: '只压高度', value: 50, tone: 'coral'},
              ]}
              maxValue={100}
              startFrame={m.area - 10}
              endFrame={m.missingPiece + 20}
              size={46}
            />

            <CelActionBubble
              text="高减半 · 宽加倍"
              x={Z4 - 815}
              y={96}
              width={520}
              height={112}
              size={54}
              tone="yellow"
              startFrame={b4.from + 4}
              seed={41}
            />
            <CelActionBubble
              text="守住面积 100%"
              x={Z4 + 255}
              y={96}
              width={540}
              height={112}
              size={54}
              tone="teal"
              startFrame={m.keepArea - 20}
              seed={42}
            />
          </>
        )}

        {/* ================= ZONE 5 (B05): CALLBACK FINALE — SWAP THE METHOD! ================= */}
        {frame >= b5.from - 6 && (
          <>
            <StudioPegbarBand zoneX={Z5} />
            <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', left: Z5 - 960, top: 0, pointerEvents: 'none'}}>
              <line x1={180} y1={250} x2={1740} y2={250} stroke={paint.tealShade} strokeWidth={4} strokeDasharray="16 12" />
              <path
                d={`M140 735 L${z5FloorCx - 380} 735 Q${z5FloorCx} ${(735 + z5FloorSag * 1.35).toFixed(2)} ${z5FloorCx + 380} 735 L1780 735 L1780 753 L${z5FloorCx + 380} 753 Q${z5FloorCx} ${(753 + z5FloorSag * 1.35).toFixed(2)} ${z5FloorCx - 380} 753 L140 753 Z`}
                fill={paint.yellow}
                stroke={paint.ink}
                strokeWidth={4}
                strokeLinejoin="round"
              />
              {/* Bold cartoon double-headed swap arrows flashing at swap moment */}
              {swapRibbonP > 0 && (
                <g
                  transform={`translate(960 445) scale(${(0.4 + 0.72 * swapRibbonP).toFixed(3)})`}
                  opacity={Math.min(1, swapRibbonP * 2)}
                >
                  <path
                    d="M-135 -28 Q0 -98 135 -28 L108 -54 M135 -28 L104 -2"
                    fill="none"
                    stroke={paint.coral}
                    strokeWidth={12}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M135 28 Q0 98 -135 28 L-108 54 M-135 28 L-104 2"
                    fill="none"
                    stroke={paint.blueShade}
                    strokeWidth={12}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              )}
            </svg>

            {/* Left Blue Ball — starts rigid, BECOMES ELASTIC SOFT after mark('画法交换') */}
            <CelBallProp
              cx={Z5 - 400}
              groundY={735}
              jumpHeight={300}
              alt={z5Blue.alt}
              scaleX={z5Blue.scaleX}
              scaleY={z5Blue.scaleY}
              tone="blue"
              seed={71}
              mood={swapped ? 'elastic' : 'stone'}
              impactFlash={z5Blue.impactFlash}
              inHitstop={z5Blue.inHitstop}
              floorSag={z5Blue.floorSag}
              wave={z5Blue.wave}
              trailTaps={z5BlueTrail}
            />
            {/* Right Coral Ball — starts elastic, BECOMES RIGID STONE after mark('画法交换') */}
            <CelBallProp
              cx={Z5 + 400}
              groundY={735}
              jumpHeight={300}
              alt={z5Coral.alt}
              scaleX={z5Coral.scaleX}
              scaleY={z5Coral.scaleY}
              tone="coral"
              seed={72}
              mood={!swapped ? 'elastic' : 'stone'}
              impactFlash={z5Coral.impactFlash}
              inHitstop={z5Coral.inHitstop}
              floorSag={z5Coral.floorSag}
              wave={z5Coral.wave}
              trailTaps={z5CoralTrail}
            />

            <CelActionBubble
              text="拉长压扁定软硬"
              x={Z5 - 760}
              y={98}
              width={540}
              height={112}
              size={54}
              tone="yellow"
              startFrame={b5.from + 4}
              seed={51}
            />
            <CelActionBubble
              text="蓝球变软了！"
              x={Z5 + 225}
              y={98}
              width={470}
              height={112}
              size={56}
              tone="blue"
              startFrame={m.swapMethod - 28}
              seed={52}
            />
          </>
        )}
      </CelStage>

      <CelSubtitles
        highlights={[
          {text: '石头', role: 'A'},
          {text: '气球', role: 'B'},
          {text: '更软', role: 'B'},
          {text: '屈膝', role: 'B'},
          {text: '预备动作', role: 'A'},
          {text: '细长一滴', role: 'A'},
          {text: '向两边摊开', role: 'B'},
          {text: '拉长', role: 'A'},
          {text: '压扁', role: 'B'},
          {text: '面积', role: 'B'},
          {text: '画法交换', role: 'A'},
        ]}
        emphasis={['守住面积', '变软']}
      />
    </div>
  );
};

function buildManifest({time, timeline, manifest}: BuildManifestContext) {
  const cues = computeCues(time);
  const camKeys = buildCamKeys(cues);
  const {b1, b2, b3, b4, b5, m} = cues;
  const camAt = (f: number) => cameraAt(f, camKeys);

  // Zone 1 foley & bubbles
  manifest.event({frame: 12, type: 'pop', gain: 0.62, pan: -0.3, pitch: 0.72});
  emitCelMove(manifest, {type: 'pop_stretch', startFrame: 12, endFrame: 32, pan: 0.3});
  manifest.event({frame: 66, type: 'pop', gain: 0.62, pan: -0.3, pitch: 0.72});
  emitCelMove(manifest, {type: 'boing', startFrame: 66, endFrame: 92, pan: 0.3});
  manifest.event({frame: m.landSame, type: 'pop', gain: 0.66, pan: -0.3, pitch: 0.7});
  emitCelMove(manifest, {type: 'pop_stretch', startFrame: m.landSame, endFrame: m.landSame + 24, pan: 0.3});
  emitCelMove(manifest, {type: 'boing', startFrame: m.waterBalloon - 8, endFrame: m.waterBalloon + 18, pan: 0.3});
  emitCelTextEvents(manifest, {
    id: 'cel-b1-balloon',
    text: '像水气球！',
    x: Z1 + 190,
    y: 98,
    width: 420,
    height: 112,
    size: 56,
    startFrame: m.softer - 6,
    endFrame: m.softer,
    toFrame: b1.to - 4,
    cam: camAt(m.softer),
  });
  emitCelTextEvents(manifest, {
    id: 'cel-b1-stone',
    text: '像石头？',
    x: Z1 - 600,
    y: 98,
    width: 380,
    height: 112,
    size: 56,
    startFrame: m.stone - 10,
    endFrame: m.stone - 4,
    toFrame: b1.to - 4,
    cam: camAt(m.stone),
  });

  // Zone 2 foley & bubbles
  emitCelMove(manifest, {type: 'zip_pan', startFrame: b2.from, endFrame: b2.from + 18, pan: 0});
  emitCelMove(manifest, {type: 'pop_stretch', startFrame: m.crouchGround - 4, endFrame: m.anticipation + 36, pan: -0.25});
  emitCelMove(manifest, {type: 'boing', startFrame: m.springUp - 16, endFrame: m.direction + 20, pan: 0.15});
  emitCelMove(manifest, {type: 'pop_stretch', startFrame: m.anticipation + 38, endFrame: b2.to, pan: -0.25});
  emitCelTextEvents(manifest, {
    id: 'cel-b2-crouch',
    text: '先缩后弹',
    x: Z2 - 730,
    y: 98,
    width: 390,
    height: 112,
    size: 58,
    startFrame: b2.from + 10,
    endFrame: b2.from + 16,
    toFrame: b2.to - 4,
    cam: camAt(b2.from + 20),
  });
  emitCelTextEvents(manifest, {
    id: 'cel-b2-antic',
    text: '预备动作',
    x: Z2 + 305,
    y: 98,
    width: 420,
    height: 116,
    size: 60,
    startFrame: m.anticipation - 10,
    endFrame: m.anticipation - 4,
    toFrame: b2.to - 4,
    cam: camAt(m.anticipation),
  });

  // Zone 3 foley & bubbles
  emitCelMove(manifest, {type: 'zip_pan', startFrame: b3.from + 4, endFrame: b3.from + 54, pan: 0});
  emitCelMove(manifest, {type: 'pop_stretch', startFrame: m.slenderDrop - 6, endFrame: m.slenderDrop + 24, pan: -0.35});
  emitCelMove(manifest, {type: 'boing', startFrame: m.squash - 6, endFrame: m.squash + 22, pan: 0});
  manifest.event({frame: m.backCircle, type: 'pop', gain: 0.65, pan: 0.35, pitch: 1.15});
  emitCelTextEvents(manifest, {
    id: 'cel-b3-stretch',
    text: '速度拉长',
    x: Z3 - 765,
    y: 105,
    width: 370,
    height: 108,
    size: 54,
    startFrame: m.fastest - 4,
    endFrame: m.fastest + 4,
    toFrame: b3.to - 4,
    cam: camAt(m.fastest + 8),
  });
  emitCelTextEvents(manifest, {
    id: 'cel-b3-squash',
    text: '触地拍扁',
    x: Z3 - 185,
    y: 105,
    width: 370,
    height: 108,
    size: 54,
    startFrame: m.spreadOut - 6,
    endFrame: m.spreadOut + 2,
    toFrame: b3.to - 4,
    cam: camAt(m.spreadOut + 6),
  });
  emitCelTextEvents(manifest, {
    id: 'cel-b3-circle',
    text: '减速复圆',
    x: Z3 + 400,
    y: 105,
    width: 370,
    height: 108,
    size: 54,
    startFrame: m.backCircle - 32,
    endFrame: m.backCircle - 24,
    toFrame: b3.to - 4,
    cam: camAt(m.backCircle - 16),
  });

  // Zone 4 foley & bubbles
  emitCelMove(manifest, {type: 'zip_pan', startFrame: b4.from, endFrame: b4.from + 18, pan: 0});
  emitCelMove(manifest, {type: 'pop_stretch', startFrame: m.halfHeight - 6, endFrame: m.doubleWidth + 16, pan: -0.35});
  manifest.event({frame: m.heightOnly, type: 'pop', gain: 0.66, pan: -0.05, pitch: 0.78});
  emitCelMove(manifest, {type: 'boing', startFrame: m.keepArea - 6, endFrame: m.keepArea + 24, pan: 0.25});
  emitCelTextEvents(manifest, {
    id: 'cel-b4-ratio',
    text: '高减半 · 宽加倍',
    x: Z4 - 815,
    y: 96,
    width: 520,
    height: 112,
    size: 54,
    startFrame: b4.from + 10,
    endFrame: b4.from + 16,
    toFrame: b4.to - 4,
    cam: camAt(b4.from + 20),
  });
  emitCelTextEvents(manifest, {
    id: 'cel-b4-keep',
    text: '守住面积 100%',
    x: Z4 + 255,
    y: 96,
    width: 540,
    height: 112,
    size: 54,
    startFrame: m.keepArea - 20,
    endFrame: m.keepArea - 12,
    toFrame: b4.to - 4,
    cam: camAt(m.keepArea),
  });
  emitCelTextEvents(manifest, {
    id: 'cel-b4-bar1',
    text: '面积守恒',
    x: Z4 + 275,
    y: 675,
    width: 265,
    height: 64,
    size: 46,
    startFrame: m.area - 10,
    endFrame: m.missingPiece + 20,
    toFrame: b4.to - 4,
    cam: camAt(m.missingPiece + 24),
  });
  emitCelTextEvents(manifest, {
    id: 'cel-b4-bar2',
    text: '只压高度',
    x: Z4 + 540,
    y: 675,
    width: 265,
    height: 64,
    size: 46,
    startFrame: m.area - 10,
    endFrame: m.missingPiece + 20,
    toFrame: b4.to - 4,
    cam: camAt(m.missingPiece + 24),
  });

  // Zone 5 foley & bubbles
  emitCelMove(manifest, {type: 'zip_pan', startFrame: b5.from, endFrame: b5.from + 18, pan: 0});
  manifest.event({frame: m.hardBall, type: 'pop', gain: 0.62, pan: -0.3, pitch: 0.72});
  emitCelMove(manifest, {type: 'pop_stretch', startFrame: m.momentStretch - 4, endFrame: m.momentStretch + 22, pan: 0.3});
  emitCelMove(manifest, {type: 'zip_pan', startFrame: m.swapMethod - 10, endFrame: m.swapMethod + 12, pan: 0});
  emitCelMove(manifest, {type: 'boing', startFrame: m.swapMethod + 8, endFrame: m.swapMethod + 34, pan: -0.3});
  manifest.event({frame: m.whichSoft, type: 'pop', gain: 0.68, pan: 0.3, pitch: 0.72});
  emitCelTextEvents(manifest, {
    id: 'cel-b5-rule',
    text: '拉长压扁定软硬',
    x: Z5 - 760,
    y: 98,
    width: 540,
    height: 112,
    size: 54,
    startFrame: b5.from + 10,
    endFrame: b5.from + 16,
    toFrame: timeline.totalFrames,
    cam: camAt(b5.from + 20),
  });
  emitCelTextEvents(manifest, {
    id: 'cel-b5-swap',
    text: '蓝球变软了！',
    x: Z5 + 225,
    y: 98,
    width: 470,
    height: 112,
    size: 56,
    startFrame: m.swapMethod - 28,
    endFrame: m.swapMethod - 20,
    toFrame: timeline.totalFrames,
    cam: camAt(m.swapMethod),
  });
}

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'cel-cartoon',
  slug: 'demo-cel-cartoon',
  defaultAudioSrc: 'demo-audio/cel-cartoon.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: CelCartoonDemoScene,
});
