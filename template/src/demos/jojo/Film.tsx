import React from 'react';
import {
  EASE,
  FONT_SANS,
  breathe,
  cameraCssTransform,
  cameraPath,
  clamp01,
  defineFilm,
  drift,
  easeOutBack,
  seg,
  SPRING,
  springTo,
  useFilm,
  type BuildManifestContext,
  type CameraPathKey,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  ColorInvertFreeze,
  DiagonalPanelTear,
  JojoSubtitles,
  MangaAssetFrame,
  MangaPageStage,
  MenacingAura,
  OnomatopoeiaSlam,
  SCREENTONE,
  SpeedlineBurst,
  emitJojoMoveEvent,
  emitJojoTextEvents,
  useMangaFrame,
  useMangaPalette,
} from '../../styles/jojo';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "心理博弈中的纳什均衡：为什么两个囚徒明明合作更好却互相背叛",
  "title": "背叛才是必胜解？",
  "mood": "upbeat",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "把个人得利与集体吃亏的矛盾摆在开场",
      "visual": "两张斜切的审讯漫画格互撞，一把空椅留在中线，最后一格把两份判决书劈到中央。",
      "sourceIds": [],
      "narration": [
        "你把同伴供出去，能比守口如瓶少坐牢。",
        "偏偏两个人都这样想，刑期反而更长。",
        "你们被分开审问，只有一次选择，也不能商量。"
      ]
    },
    {
      "id": "B02",
      "intent": "先比较对方沉默时的两种结果",
      "visual": "左格锁住同伴的闭嘴剪影，右格从一年裁到零，另一份判决书翻出五年。",
      "sourceIds": [],
      "narration": [
        "先假设对方闭嘴。你也闭嘴，两人各坐一年。",
        "你若供出他，你当场走人，他要坐五年。",
        "只算你这一张判决书，开口比沉默划算。"
      ]
    },
    {
      "id": "B03",
      "intent": "再比较对方供出自己时的两种结果",
      "visual": "画面撕向另一侧，两个刑期五年和三年迎头撞上，拟声字砸向三年的一格。",
      "sourceIds": [],
      "narration": [
        "再假设他选择开口，你闭嘴，就轮到你坐五年。",
        "你也供出他，两人各坐三年，你依然能少坐两年。",
        "他坐在隔壁，算的恰好也是同一本账。"
      ]
    },
    {
      "id": "B04",
      "intent": "用单方改选的代价给出纳什均衡",
      "visual": "两份三年判决书反色定格，只翻动其中一张便显出五年，复位后两个三紧贴在斜线两侧。",
      "sourceIds": [],
      "narration": [
        "所以两人都开口。谁单独改口，谁就从三年变五年。",
        "在别人的选择不变时，没人愿意自己先换。",
        "这就是这个局里的纳什均衡。"
      ]
    },
    {
      "id": "B05",
      "intent": "回到合作结果并指出规则变化会改变局面",
      "visual": "漫画拉远露出两份一年判决书，镜头沿黑墨沟回到审讯室，中间新添一扇可再见面的门。",
      "sourceIds": [],
      "narration": [
        "两人若能同时闭嘴，各坐一年，明明两边都更好。",
        "可在这场只玩一次的局里，你守约也改不了他的答案。",
        "如果下回还要见面，算账时就得加上下一回。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1474,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 102,
      text: "你把同伴供出去，能比守口如瓶少坐牢。",
      subs: [
        {from: 27, to: 102, text: "你把同伴供出去，能比守口如瓶少坐牢。", chars: [29, 32, 34, 39, 42, 47, 50, 50, 63, 68, 71, 76, 79, 82, 86, 91, 96, 96]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 111,
      to: 175,
      text: "偏偏两个人都这样想，刑期反而更长。",
      subs: [
        {from: 111, to: 175, text: "偏偏两个人都这样想，刑期反而更长。", chars: [111, 116, 119, 122, 124, 128, 131, 134, 137, 137, 145, 154, 158, 161, 163, 168, 168]},
      ],
    },
    {
      id: "S03",
      beatId: "B01",
      from: 184,
      to: 268,
      text: "你们被分开审问，只有一次选择，也不能商量。",
      subs: [
        {from: 184, to: 268, text: "你们被分开审问，只有一次选择，也不能商量。", chars: [184, 189, 192, 195, 199, 202, 206, 206, 222, 225, 227, 231, 234, 239, 239, 248, 253, 255, 258, 263, 263]},
      ],
    },
    {
      id: "S04",
      beatId: "B02",
      from: 317,
      to: 392,
      text: "先假设对方闭嘴。你也闭嘴，两人各坐一年。",
      subs: [
        {from: 317, to: 392, text: "先假设对方闭嘴。你也闭嘴，两人各坐一年。", chars: [318, 322, 327, 331, 334, 337, 341, 341, 351, 354, 356, 360, 360, 368, 372, 375, 378, 382, 385, 385]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 401,
      to: 470,
      text: "你若供出他，你当场走人，他要坐五年。",
      subs: [
        {from: 401, to: 470, text: "你若供出他，你当场走人，他要坐五年。", chars: [401, 405, 408, 412, 415, 415, 423, 429, 432, 436, 440, 440, 450, 453, 456, 459, 463, 463]},
      ],
    },
    {
      id: "S06",
      beatId: "B02",
      from: 479,
      to: 553,
      text: "只算你这一张判决书，开口比沉默划算。",
      subs: [
        {from: 479, to: 553, text: "只算你这一张判决书，开口比沉默划算。", chars: [480, 485, 489, 493, 496, 498, 503, 506, 511, 511, 521, 526, 531, 534, 539, 542, 546, 546]},
      ],
    },
    {
      id: "S07",
      beatId: "B03",
      from: 578,
      to: 667,
      text: "再假设他选择开口，你闭嘴，就轮到你坐五年。",
      subs: [
        {from: 578, to: 667, text: "再假设他选择开口，你闭嘴，就轮到你坐五年。", chars: [579, 584, 588, 593, 596, 601, 603, 607, 607, 620, 624, 628, 628, 635, 640, 645, 648, 651, 655, 659, 659]},
      ],
    },
    {
      id: "S08",
      beatId: "B03",
      from: 676,
      to: 766,
      text: "你也供出他，两人各坐三年，你依然能少坐两年。",
      subs: [
        {from: 676, to: 766, text: "你也供出他，两人各坐三年，你依然能少坐两年。", chars: [678, 681, 685, 690, 693, 693, 699, 707, 711, 714, 717, 722, 722, 734, 737, 740, 744, 747, 751, 755, 758, 758]},
      ],
    },
    {
      id: "S09",
      beatId: "B03",
      from: 775,
      to: 841,
      text: "他坐在隔壁，算的恰好也是同一本账。",
      subs: [
        {from: 775, to: 841, text: "他坐在隔壁，算的恰好也是同一本账。", chars: [777, 780, 784, 787, 790, 790, 803, 809, 811, 815, 819, 821, 824, 829, 831, 834, 834]},
      ],
    },
    {
      id: "S10",
      beatId: "B04",
      from: 866,
      to: 967,
      text: "所以两人都开口。谁单独改口，谁就从三年变五年。",
      subs: [
        {from: 866, to: 967, text: "所以两人都开口。谁单独改口，谁就从三年变五年。", chars: [867, 871, 873, 876, 879, 884, 887, 887, 895, 905, 908, 913, 916, 916, 932, 936, 940, 944, 948, 952, 955, 960, 960]},
      ],
    },
    {
      id: "S11",
      beatId: "B04",
      from: 976,
      to: 1054,
      text: "在别人的选择不变时，没人愿意自己先换。",
      subs: [
        {from: 976, to: 1054, text: "在别人的选择不变时，没人愿意自己先换。", chars: [976, 981, 985, 988, 990, 995, 998, 1001, 1006, 1006, 1023, 1026, 1029, 1034, 1038, 1041, 1045, 1048, 1048]},
      ],
    },
    {
      id: "S12",
      beatId: "B04",
      from: 1063,
      to: 1109,
      text: "这就是这个局里的纳什均衡。",
      subs: [
        {from: 1063, to: 1109, text: "这就是这个局里的纳什均衡。", chars: [1063, 1069, 1073, 1075, 1077, 1079, 1084, 1087, 1090, 1094, 1097, 1101, 1101]},
      ],
    },
    {
      id: "S13",
      beatId: "B05",
      from: 1134,
      to: 1230,
      text: "两人若能同时闭嘴，各坐一年，明明两边都更好。",
      subs: [
        {from: 1134, to: 1230, text: "两人若能同时闭嘴，各坐一年，明明两边都更好。", chars: [1135, 1140, 1143, 1146, 1150, 1154, 1158, 1162, 1162, 1175, 1179, 1182, 1185, 1185, 1194, 1201, 1206, 1209, 1213, 1217, 1220, 1220]},
      ],
    },
    {
      id: "S14",
      beatId: "B05",
      from: 1239,
      to: 1325,
      text: "可在这场只玩一次的局里，你守约也改不了他的答案。",
      subs: [
        {from: 1239, to: 1325, text: "可在这场只玩一次的局里，你守约也改不了他的答案。", chars: [1242, 1246, 1249, 1252, 1256, 1260, 1264, 1268, 1271, 1273, 1278, 1278, 1286, 1290, 1296, 1299, 1301, 1306, 1307, 1310, 1314, 1317, 1320, 1320]},
      ],
    },
    {
      id: "S15",
      beatId: "B05",
      from: 1334,
      to: 1420,
      text: "如果下回还要见面，算账时就得加上下一回。",
      subs: [
        {from: 1334, to: 1420, text: "如果下回还要见面，算账时就得加上下一回。", chars: [1335, 1339, 1343, 1346, 1349, 1353, 1356, 1360, 1360, 1369, 1375, 1379, 1386, 1397, 1400, 1403, 1408, 1412, 1414, 1414]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "把个人得利与集体吃亏的矛盾摆在开场", from: 1, to: 304, sentenceStartIdx: 0, sentenceCount: 3},
    {id: "B02", intent: "先比较对方沉默时的两种结果", from: 305, to: 565, sentenceStartIdx: 3, sentenceCount: 3},
    {id: "B03", intent: "再比较对方供出自己时的两种结果", from: 566, to: 853, sentenceStartIdx: 6, sentenceCount: 3},
    {id: "B04", intent: "用单方改选的代价给出纳什均衡", from: 854, to: 1121, sentenceStartIdx: 9, sentenceCount: 3},
    {id: "B05", intent: "回到合作结果并指出规则变化会改变局面", from: 1122, to: 1474, sentenceStartIdx: 12, sentenceCount: 3},
  ],
  beatGrid: {
    track: "tapis-615.mp3",
    bpm: 117.45,
    reliable: true,
    beats_s: [0.2322, 0.7663, 1.2771, 1.7647, 2.2523, 2.74, 3.2276, 3.7384, 4.2493, 4.7601, 5.2941, 5.805, 6.2926, 6.8034, 7.3375, 7.8483, 8.3592, 8.87, 9.4041, 9.9381, 10.4722, 10.983, 11.5171, 12.0279, 12.5156, 13.0264, 13.5372, 14.0481, 14.5589, 15.0698, 15.5574, 16.045, 16.5558, 17.0667, 17.5775, 18.0651, 18.5527, 19.0404, 19.528, 20.0156, 20.5264, 21.0141, 21.5017, 22.0125, 22.5466, 23.0806, 23.5915, 24.1023, 24.5899, 25.1008, 25.6116, 26.1224, 26.6333, 27.1441, 27.6782, 28.1658, 28.6534, 29.141, 29.6519, 30.1395, 30.6271, 31.1147, 31.6488, 32.1364, 32.6473, 33.1349, 33.6225, 34.1333, 34.6442, 35.1782, 35.6891, 36.2231, 36.734, 37.2448, 37.7556, 38.2433, 38.7309, 39.2417, 39.7526, 40.2634, 40.751, 41.2619, 41.7727, 42.2835, 42.7712, 43.282, 43.7696, 44.2805, 44.7449, 45.2325, 45.7433, 46.2774, 46.8114, 47.299, 47.8099, 48.3207, 48.8316, 49.296, 49.7836, 50.2944, 50.8053, 51.2929, 51.8037, 52.2913, 52.8022, 53.313, 53.8006, 54.3115, 54.8223, 55.3099, 55.7976, 56.3084, 56.8424, 57.3301, 57.8409, 58.3285, 58.8394, 59.3502, 59.861, 60.3487, 60.8363, 61.3471, 61.8347, 62.3224, 62.8332, 63.3208, 63.8084, 64.3193, 64.8069, 65.3177, 65.8286, 66.3626, 66.8735, 67.3843, 67.8719, 68.4292, 68.94, 69.4509, 69.9617, 70.4958, 71.0298, 71.5639, 72.0515, 72.5856, 73.0732, 73.6073, 74.1413, 74.6522, 75.1398, 75.6506, 76.1847, 76.7187, 77.2296, 77.7172, 78.2048, 78.7156, 79.2729, 79.7838, 80.2714, 80.8287, 81.3395, 81.8503, 82.4076, 82.9185, 83.3829, 83.9169, 84.4278, 84.9386, 85.4494, 85.9835, 86.4943, 87.0516, 87.5392, 88.0501, 88.5841, 89.1414, 89.629, 90.0702, 90.5346, 90.9526, 91.4634, 91.9975, 92.5083, 93.0191, 93.53, 94.064, 94.5749, 95.0857, 95.643, 96.1306, 96.6415, 97.1523, 97.6863, 98.1972, 98.708, 99.2189, 99.6368, 100.1244, 100.6353, 101.1229, 101.5873, 102.0749, 102.5625, 103.0502, 103.561, 104.0486, 104.5595, 105.0703, 105.5811, 106.092, 106.6028, 107.0672, 107.578, 108.0889, 108.5997, 109.1106, 109.5982, 110.0858, 110.5966, 111.1075, 111.5951, 112.0595, 112.5239, 113.0115, 113.5224, 114.0332, 114.5905, 115.1013, 115.6122, 116.123, 116.6338, 117.1215, 117.6323, 118.1431, 118.6307, 119.1416, 119.6524, 120.1633, 120.6741, 121.1617, 121.6493, 122.1602, 122.6942, 123.2051, 123.7159, 124.2268, 124.7376, 125.2717, 125.8057, 126.2933, 126.8042, 127.315, 127.7794, 128.267, 128.7546, 129.2423, 129.7531, 130.2407, 130.7283, 131.216, 131.7268, 132.2144, 132.702, 133.2129, 133.7005, 134.2113, 134.7222, 135.233, 135.7206, 136.2315, 136.7191, 137.2299, 137.7176, 138.2052, 138.6928, 139.2036, 139.7145, 140.2253, 140.7361, 141.247, 141.7578, 142.2454, 142.7563, 143.2671, 143.778, 144.2656, 144.7532, 145.264, 145.7517, 146.2625, 146.7733, 147.2842, 147.795, 148.3059, 148.8167, 149.3043, 149.8151, 150.326, 150.8368, 151.3477, 151.8585, 152.3693, 152.8802],
    downbeats_s: [0.2322, 2.2523, 4.2493, 6.2926, 8.3592, 10.4722, 12.5156, 14.5589, 16.5558, 18.5527, 20.5264, 22.5466, 24.5899, 26.6333, 28.6534, 30.6271, 32.6473, 34.6442, 36.734, 38.7309, 40.751, 42.7712, 44.7449, 46.8114, 48.8316, 50.8053, 52.8022, 54.8223, 56.8424, 58.8394, 60.8363, 62.8332, 64.8069, 66.8735, 68.94, 71.0298, 73.0732, 75.1398, 77.2296, 79.2729, 81.3395, 83.3829, 85.4494, 87.5392, 89.629, 91.4634, 93.53, 95.643, 97.6863, 99.6368, 101.5873, 103.561, 105.5811, 107.578, 109.5982, 111.5951, 113.5224, 115.6122, 117.6323, 119.6524, 121.6493, 123.7159, 125.8057, 127.7794, 129.7531, 131.7268, 133.7005, 135.7206, 137.7176, 139.7145, 141.7578, 143.778, 145.7517, 147.795, 149.8151, 151.8585],
  },
};

function buildPlan(time: ReturnType<typeof useFilm>['time']) {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');

  const mSnitch = time.mark('供出去', {beatId: 'B01'});
  const mLonger = time.mark('反而更长', {beatId: 'B01'});
  const mSplit = time.mark('分开审问', {beatId: 'B01'});

  const mSilent = time.mark('对方闭嘴', {beatId: 'B02'});
  const mOneYr = time.mark('各坐一年', {beatId: 'B02'});
  const mWalkFree = time.mark('当场走人', {beatId: 'B02'});
  const mBetter = time.mark('开口比沉默划算', {beatId: 'B02'});

  const mTalk = time.mark('选择开口', {beatId: 'B03'});
  const mFive = time.mark('坐五年', {beatId: 'B03'});
  const mThree = time.mark('各坐三年', {beatId: 'B03'});
  const mSameBook = time.mark('同一本账', {beatId: 'B03'});

  const mBothTalk = time.mark('两人都开口', {beatId: 'B04'});
  const mThreeToFive = time.mark('三年变五年', {beatId: 'B04'});
  const mNoOne = time.mark('没人愿意', {beatId: 'B04'});
  const mNash = time.mark('纳什均衡', {beatId: 'B04'});

  const mBothSilent = time.mark('同时闭嘴', {beatId: 'B05'});
  const mOneShot = time.mark('只玩一次', {beatId: 'B05'});
  const mNextTime = time.mark('下回还要见面', {beatId: 'B05'});

  const freezeStart = mThreeToFive;
  const freezeEnd = mThreeToFive + 13;

  return {
    b1, b2, b3, b4, b5,
    mSnitch, mLonger, mSplit,
    mSilent, mOneYr, mWalkFree, mBetter,
    mTalk, mFive, mThree, mSameBook,
    mBothTalk, mThreeToFive, mNoOne, mNash,
    mBothSilent, mOneShot, mNextTime,
    freezeStart, freezeEnd,
  };
}

const MangaBanner: React.FC<{
  text: string;
  x: number;
  y: number;
  width: number;
  height?: number;
  size?: number;
  accent?: boolean;
  tilt?: number;
  startFrame?: number;
}> = ({text, x, y, width, height = 78, size = 50, accent = false, tilt = -2, startFrame}) => {
  const frame = useMangaFrame();
  const colors = useMangaPalette();
  const pop = startFrame !== undefined ? springTo(frame, startFrame, 0.82, 1.0, SPRING.snappy) : 1;
  const op = startFrame !== undefined ? clamp01(seg(frame, startFrame, startFrame + 4)) : 1;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        opacity: op,
        transform: `skewX(-8deg) rotate(${tilt}deg) scale(${pop.toFixed(4)})`,
        background: accent ? colors.accent : colors.ink,
        color: accent ? colors.ink : colors.light,
        border: `6px solid ${colors.ink}`,
        boxShadow: `-9px 9px 0 ${accent ? colors.counter : colors.accent}`,
        clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: FONT_SANS,
        fontSize: size,
        fontWeight: 900,
        letterSpacing: '0.02em',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          color: accent ? colors.ink : colors.counter,
          opacity: 0.16,
          backgroundImage: SCREENTONE,
          backgroundSize: '7px 7px',
          clipPath: 'polygon(78% 0, 100% 0, 100% 100%, 66% 100%)',
          pointerEvents: 'none',
        }}
      />
      <span style={{position: 'relative'}}>{text}</span>
    </div>
  );
};

interface JojoTextSlot {
  readonly x: number;
  readonly y: number;
  readonly width?: number;
  readonly size: number;
  readonly box: [number, number, number, number];
}

function getJojoTextLayout(portrait: boolean) {
  if (!portrait) {
    return {
      b1Slam: {x: 650, y: 112, size: 134, box: [610, 82, 1180, 275]} as JojoTextSlot,
      b2Slam: {x: 965, y: 104, size: 122, box: [925, 76, 1620, 265]} as JojoTextSlot,
      b3Slam: {x: 820, y: 102, size: 118, box: [790, 74, 1580, 260]} as JojoTextSlot,
      b4Slam: {x: 570, y: 50, size: 128, box: [530, 32, 1340, 225]} as JojoTextSlot,
      b5Slam: {x: 685, y: 76, size: 132, box: [650, 56, 1290, 245]} as JojoTextSlot,
      b1Banner: {x: 555, y: 745, width: 810, size: 50, box: [555, 745, 1365, 825]} as JojoTextSlot,
      b2Left: {x: 110, y: 748, width: 630, size: 48, box: [110, 748, 740, 826]} as JojoTextSlot,
      b2Tally: {x: 910, y: 748, width: 860, size: 50, box: [910, 748, 1770, 826]} as JojoTextSlot,
      b3Tally: {x: 85, y: 745, width: 820, size: 48, box: [85, 745, 905, 825]} as JojoTextSlot,
      b3Mirror: {x: 990, y: 745, width: 810, size: 48, box: [990, 745, 1800, 825]} as JojoTextSlot,
      b4Lock: {x: 300, y: 778, width: 1320, size: 48, box: [300, 778, 1620, 856]} as JojoTextSlot,
      b5Regret: {x: 355, y: 762, width: 1210, size: 50, box: [355, 762, 1565, 840]} as JojoTextSlot,
      b5Open: {x: 450, y: 762, width: 1020, size: 52, box: [450, 762, 1470, 840]} as JojoTextSlot,
    };
  }
  return {
    b1Slam: {x: 135, y: 32, size: 108, box: [110, 24, 920, 170]} as JojoTextSlot,
    b2Slam: {x: 120, y: 32, size: 102, box: [96, 24, 960, 165]} as JojoTextSlot,
    b3Slam: {x: 115, y: 28, size: 102, box: [92, 20, 965, 162]} as JojoTextSlot,
    b4Slam: {x: 95, y: 32, size: 102, box: [78, 24, 980, 165]} as JojoTextSlot,
    b5Slam: {x: 135, y: 32, size: 106, box: [110, 24, 940, 168]} as JojoTextSlot,
    b1Banner: {x: 90, y: 1250, width: 900, size: 46, box: [90, 1250, 990, 1330]} as JojoTextSlot,
    b2Left: {x: 90, y: 662, width: 900, size: 42, box: [90, 662, 990, 740]} as JojoTextSlot,
    b2Tally: {x: 90, y: 1252, width: 900, size: 44, box: [90, 1252, 990, 1330]} as JojoTextSlot,
    b3Tally: {x: 70, y: 1185, width: 940, size: 42, box: [70, 1185, 1010, 1265]} as JojoTextSlot,
    b3Mirror: {x: 70, y: 1292, width: 940, size: 42, box: [70, 1292, 1010, 1372]} as JojoTextSlot,
    b4Lock: {x: 60, y: 1155, width: 960, size: 42, box: [60, 1155, 1020, 1235]} as JojoTextSlot,
    b5Regret: {x: 65, y: 1205, width: 950, size: 42, box: [65, 1205, 1015, 1285]} as JojoTextSlot,
    b5Open: {x: 65, y: 1205, width: 950, size: 44, box: [65, 1205, 1015, 1285]} as JojoTextSlot,
  };
}

const VerdictCard: React.FC<{
  title: string;
  years: string;
  x: number;
  y: number;
  width: number;
  height: number;
  highlight?: boolean;
  crossed?: boolean;
  badge?: string;
  tilt?: number;
  startFrame?: number;
  seed?: number;
}> = ({title, years, x, y, width, height, highlight = false, crossed = false, badge, tilt = 0, startFrame, seed = 11}) => {
  const frame = useMangaFrame();
  const colors = useMangaPalette();
  const pop = startFrame !== undefined ? springTo(frame, startFrame, 0.72, 1.0, SPRING.bouncy) : 1;
  const sway = drift(seed, frame, {amp: 3.2, rotAmp: 0.9, freq: 0.52});
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        transform: `translate(${sway.dx.toFixed(1)}px, ${sway.dy.toFixed(1)}px) rotate(${(tilt + sway.rot).toFixed(2)}deg) scale(${pop.toFixed(4)})`,
        background: highlight
          ? `linear-gradient(150deg, ${colors.accent} 58%, ${colors.counter} 125%)`
          : `linear-gradient(158deg, ${colors.light} 66%, #e7d9bf 100%)`,
        color: colors.ink,
        border: `10px solid ${colors.ink}`,
        boxShadow: `-15px 15px 0 ${highlight ? colors.counter : colors.ink}`,
        clipPath: 'polygon(3% 0, 100% 0, 97% 100%, 0 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          color: colors.ink,
          opacity: highlight ? 0.16 : 0.24,
          backgroundImage: SCREENTONE,
          backgroundSize: '8px 8px',
          clipPath: 'polygon(0 58%, 100% 30%, 100% 100%, 0 100%)',
          pointerEvents: 'none',
        }}
      />
      <svg width={width} height={height} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
        <polygon
          points={`14,14 ${width - 14},14 ${width - 22},${height - 14} 10,${height - 14}`}
          fill="none"
          stroke={highlight ? colors.ink : colors.field}
          strokeWidth={3}
          opacity={0.45}
        />
        <g stroke={colors.ink} strokeWidth={2.5} opacity={0.18}>
          <line x1={0} y1={0} x2={width * 0.24} y2={height * 0.24} />
          <line x1={width} y1={0} x2={width * 0.76} y2={height * 0.24} />
          <line x1={0} y1={height} x2={width * 0.24} y2={height * 0.76} />
          <line x1={width} y1={height} x2={width * 0.76} y2={height * 0.76} />
        </g>
      </svg>
      <div
        style={{
          position: 'relative',
          padding: '6px 26px',
          background: highlight ? colors.ink : colors.field,
          color: highlight ? colors.accent : colors.light,
          border: `4px solid ${colors.ink}`,
          transform: 'skewX(-10deg)',
          fontFamily: FONT_SANS,
          fontSize: 38,
          fontWeight: 900,
          letterSpacing: '0.04em',
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontFamily: FONT_SANS,
          fontSize: 138,
          fontWeight: 900,
          lineHeight: 0.96,
          marginTop: 18,
          color: highlight ? colors.light : colors.field,
          WebkitTextStroke: `7px ${colors.ink}`,
          paintOrder: 'stroke fill',
          textShadow: `-6px 6px 0 ${colors.ink}, -11px 11px 0 ${highlight ? colors.counter : colors.accent}`,
          transform: 'skewX(-8deg)',
          position: 'relative',
        }}
      >
        {years}
      </div>
      {badge && (
        <div
          style={{
            position: 'absolute',
            right: 18,
            bottom: 16,
            padding: '4px 14px',
            background: colors.ink,
            color: colors.accent,
            fontFamily: FONT_SANS,
            fontSize: 22,
            fontWeight: 900,
            transform: 'rotate(-6deg)',
          }}
        >
          {badge}
        </div>
      )}
      {crossed && (
        <div
          style={{
            position: 'absolute',
            right: 16,
            top: 16,
            padding: '5px 14px',
            background: colors.counter,
            color: colors.light,
            border: `4px solid ${colors.ink}`,
            boxShadow: `-4px 4px 0 ${colors.ink}`,
            fontFamily: FONT_SANS,
            fontSize: 22,
            fontWeight: 900,
            transform: 'rotate(8deg)',
            pointerEvents: 'none',
          }}
        >
          失策 ✕
        </div>
      )}
    </div>
  );
};

const InterrogationChairGraphic: React.FC = () => {
  const colors = useMangaPalette();
  return (
    <svg width={360} height={455} viewBox="0 0 360 540" aria-hidden="true" style={{position: 'absolute', left: 780, top: 235}}>
      <polygon points="180,10 30,520 330,520" fill={colors.accent} fillOpacity={0.26} />
      <rect x={140} y={0} width={80} height={24} fill={colors.ink} />
      <polygon points="122,24 238,24 260,54 100,54" fill={colors.ink} stroke={colors.light} strokeWidth={4} />
      <path
        d="M115 215 H245 V330 H115 Z M115 255 H245 M115 292 H245 M100 330 H260 L272 356 H88 Z M116 356 L104 495 M244 356 L256 495 M138 356 L132 465 M222 356 L228 465"
        fill="none"
        stroke={colors.ink}
        strokeWidth={14}
        strokeLinejoin="miter"
      />
      <path d="M100 330 H260 L272 356 H88 Z" fill={colors.light} stroke={colors.ink} strokeWidth={8} />
    </svg>
  );
};

const JojoStageContent: React.FC<{plan: ReturnType<typeof buildPlan>; portrait?: boolean}> = ({plan, portrait = false}) => {
  const frame = useMangaFrame();
  const colors = useMangaPalette();

  // B01 dramatic push-in
  const b1Push = 1 + 0.085 * (0.72 * seg(frame, 1, plan.mSplit) + 0.28 * EASE.standard(seg(frame, 1, plan.mSplit)));
  // B04 deviation arrow snap progress
  const devRaw = seg(frame, plan.mThreeToFive - 14, plan.mThreeToFive + 2);
  const devP = 0.72 * devRaw + 0.28 * EASE.snap(devRaw);
  // B05 interrogation door opening angle
  const doorP = easeOutBack(seg(frame, plan.mNextTime - 12, plan.mNextTime + 24), 1.25);

  const stageBgBackdrop = (bgColor: string, counterColor: string, inkColor: string) => (
    <div aria-hidden="true" style={{position: 'absolute', inset: 0, background: bgColor, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', inset: 0, clipPath: 'polygon(0 62%, 100% 16%, 100% 65%, 0 96%)', backgroundColor: counterColor}} />
      <div style={{
        position: 'absolute', inset: 0, clipPath: 'polygon(0 38%, 100% 10%, 100% 34%, 0 83%)',
        color: inkColor, opacity: 0.55, backgroundImage: SCREENTONE, backgroundSize: '7px 7px',
      }} />
    </div>
  );

  const renderPayoffMatrix = (animated: boolean) => (
    <div style={{position: 'absolute', left: 260, top: 185, width: 1400, height: 570}}>
      <div
        style={{
          position: 'absolute', left: 0, top: 0, width: 675, height: 268,
          transform: `rotate(-1.2deg) scale(${(animated ? springTo(frame, plan.b4.from + 4, 0.8, 1.0, SPRING.bouncy) : 1).toFixed(4)})`,
          background: `linear-gradient(148deg, ${colors.light} 72%, ${colors.counter} 135%)`,
          border: `9px solid ${colors.ink}`, boxShadow: `-10px 10px 0 ${colors.ink}`,
          clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: colors.ink, fontFamily: FONT_SANS, overflow: 'hidden',
        }}
      >
        <div aria-hidden="true" style={{position: 'absolute', inset: 0, color: colors.ink, opacity: 0.16,
          backgroundImage: SCREENTONE, backgroundSize: '8px 8px', clipPath: 'polygon(0 65%, 100% 42%, 100% 100%, 0 100%)'}} />
        <div style={{fontSize: 44, fontWeight: 900, position: 'relative'}}>同沉默</div>
        <div style={{fontSize: 72, fontWeight: 900, color: colors.field, position: 'relative'}}>1年 / 1年</div>
      </div>

      <div
        style={{
          position: 'absolute', left: 715, top: 0, width: 685, height: 268,
          transform: `rotate(1.2deg) scale(${(animated ? springTo(frame, plan.b4.from + 8, 0.8, 1.0, SPRING.bouncy) : 1).toFixed(4)})`,
          background: `linear-gradient(155deg, ${colors.light} 70%, ${colors.field} 150%)`,
          border: `9px solid ${colors.ink}`, boxShadow: `-10px 10px 0 ${colors.ink}`,
          clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: colors.ink, fontFamily: FONT_SANS, overflow: 'hidden',
        }}
      >
        <div aria-hidden="true" style={{position: 'absolute', inset: 0, color: colors.ink, opacity: 0.16,
          backgroundImage: SCREENTONE, backgroundSize: '8px 8px', clipPath: 'polygon(0 65%, 100% 42%, 100% 100%, 0 100%)'}} />
        <div style={{fontSize: 44, fontWeight: 900, position: 'relative'}}>单方开口</div>
        <div style={{fontSize: 72, fontWeight: 900, position: 'relative'}}>0年 / 5年</div>
      </div>

      <div
        style={{
          position: 'absolute', left: 0, top: 298, width: 675, height: 272,
          transform: `rotate(1.0deg) scale(${(animated ? springTo(frame, plan.b4.from + 12, 0.8, 1.0, SPRING.bouncy) : 1).toFixed(4)})`,
          background: !animated || frame >= plan.mThreeToFive - 6
            ? `linear-gradient(150deg, ${colors.counter} 75%, ${colors.ink} 150%)`
            : `linear-gradient(150deg, ${colors.light} 72%, ${colors.counter} 130%)`,
          border: `9px solid ${colors.ink}`, boxShadow: `-10px 10px 0 ${colors.ink}`,
          clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: colors.ink, fontFamily: FONT_SANS, overflow: 'hidden',
        }}
      >
        <div aria-hidden="true" style={{position: 'absolute', inset: 0, color: colors.ink, opacity: 0.2,
          backgroundImage: SCREENTONE, backgroundSize: '8px 8px', clipPath: 'polygon(0 58%, 100% 34%, 100% 100%, 0 100%)'}} />
        <div style={{fontSize: 44, fontWeight: 900, position: 'relative'}}>单独改口 → 吃亏</div>
        <div style={{fontSize: 78, fontWeight: 900, position: 'relative'}}>5年 / 0年</div>
      </div>

      <div
        style={{
          position: 'absolute', left: 715, top: 298, width: 685, height: 272,
          background: `linear-gradient(146deg, ${colors.accent} 65%, ${colors.counter} 120%)`,
          border: `11px solid ${colors.ink}`, boxShadow: `-13px 13px 0 ${colors.counter}`,
          clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: colors.ink, fontFamily: FONT_SANS,
          transform: `rotate(-1.4deg) scale(${(animated ? breathe(41, frame, 0.03, 1.35) * springTo(frame, plan.b4.from + 14, 0.82, 1.0, SPRING.bouncy) : 1).toFixed(4)})`,
          overflow: 'hidden',
        }}
      >
        <div aria-hidden="true" style={{position: 'absolute', inset: 0, color: colors.ink, opacity: 0.16,
          backgroundImage: SCREENTONE, backgroundSize: '8px 8px', clipPath: 'polygon(0 58%, 100% 34%, 100% 100%, 0 100%)'}} />
        <div style={{fontSize: 44, fontWeight: 900, position: 'relative'}}>双双开口 · 死锁</div>
        <div style={{fontSize: 84, fontWeight: 900, position: 'relative'}}>3年 / 3年</div>
      </div>

      {(!animated || devP > 0) && (
        <svg width={1400} height={570} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <path d={`M 755 435 H ${755 - 220 * (animated ? devP : 1)}`} stroke={colors.ink} strokeWidth={22} strokeLinecap="round" />
          <path d={`M 755 435 H ${755 - 220 * (animated ? devP : 1)}`} stroke={colors.light} strokeWidth={8} strokeLinecap="round" />
          <polygon
            points={`${755 - 220 * (animated ? devP : 1) - 24},435 ${755 - 220 * (animated ? devP : 1) + 18},406 ${755 - 220 * (animated ? devP : 1) + 18},464`}
            fill={colors.ink}
          />
        </svg>
      )}
    </div>
  );

  const silentSealBadge = (left: number, top: number) => (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        padding: '8px 18px',
        background: colors.accent,
        color: colors.ink,
        border: `5px solid ${colors.ink}`,
        boxShadow: `-6px 6px 0 ${colors.ink}`,
        fontFamily: FONT_SANS,
        fontSize: 28,
        fontWeight: 900,
        transform: 'rotate(-5deg)',
        pointerEvents: 'none',
      }}
    >
      沉默 · ✕
    </div>
  );

  const renderPerspectiveDoorway = (left: number, top: number, doorWidth: number, doorHeight: number) => {
    const preCrack = doorP > 0 ? doorP : 0.08 * (0.5 + 0.5 * Math.sin((frame - plan.b5.from) * 0.18));
    const leafRightX = 165 + 350 * (1 - 0.72 * preCrack);
    const leafTopY = 40 + 42 * preCrack;
    const leafBotY = 510 - 38 * preCrack;
    const steps = [0, 1, 2, 3];
    return (
      <svg width={doorWidth} height={doorHeight} viewBox="0 0 680 580" aria-hidden="true" style={{position: 'absolute', left, top}}>
        <rect x={148} y={24} width={384} height={502} fill={colors.ink} />
        <rect x={165} y={40} width={350} height={470} fill={colors.accent} stroke={colors.ink} strokeWidth={12} />
        <polygon points="165,40 515,40 426,154 254,154" fill={colors.counter} fillOpacity={0.28} />
        <polygon points="165,510 515,510 426,386 254,386" fill={colors.field} fillOpacity={0.35} />
        <line x1={165} y1={40} x2={254} y2={154} stroke={colors.ink} strokeWidth={5} />
        <line x1={515} y1={40} x2={426} y2={154} stroke={colors.ink} strokeWidth={5} />
        <line x1={165} y1={510} x2={254} y2={386} stroke={colors.ink} strokeWidth={5} />
        <line x1={515} y1={510} x2={426} y2={386} stroke={colors.ink} strokeWidth={5} />
        {steps.map((idx) => {
          const t = (idx + 1) / 5;
          const x0 = 165 + 175 * t;
          const y0 = 40 + 185 * t;
          const rw = 350 * (1 - t);
          const rh = 470 * (1 - 0.78 * t);
          const s = seg(frame, plan.mNextTime - 4 + idx * 6, plan.mNextTime + 12 + idx * 6);
          const reveal = doorP > 0.12 ? s : 0.35;
          return (
            <rect
              key={idx}
              x={x0}
              y={y0}
              width={rw}
              height={rh}
              fill={idx === steps.length - 1 ? colors.light : 'none'}
              fillOpacity={idx === steps.length - 1 ? 0.85 * reveal : 0}
              stroke={colors.ink}
              strokeWidth={6 - idx}
              opacity={reveal}
            />
          );
        })}
        <polygon
          points={`165,40 ${leafRightX},${leafTopY} ${leafRightX},${leafBotY} 165,510`}
          fill={colors.field}
          stroke={colors.ink}
          strokeWidth={12}
        />
        <line x1={195} y1={130} x2={195 + (leafRightX - 195) * 0.78} y2={130 + 24 * preCrack} stroke={colors.ink} strokeWidth={6} />
        <line x1={195} y1={420} x2={195 + (leafRightX - 195) * 0.78} y2={420 - 20 * preCrack} stroke={colors.ink} strokeWidth={6} />
        <rect x={165} y={96} width={14} height={42} fill={colors.ink} />
        <rect x={165} y={404} width={14} height={42} fill={colors.ink} />
        <circle
          cx={165 + 290 * (1 - 0.72 * preCrack)}
          cy={285}
          r={15}
          fill={colors.light}
          stroke={colors.ink}
          strokeWidth={5}
        />
      </svg>
    );
  };

  const renderPortraitPayoffMatrix = (animated: boolean) => (
    <div style={{position: 'absolute', left: 45, top: 215, width: 990, height: 830}}>
      <div
        style={{
          position: 'absolute', left: 0, top: 0, width: 475, height: 390,
          transform: `rotate(-1.2deg) scale(${(animated ? springTo(frame, plan.b4.from + 4, 0.8, 1.0, SPRING.bouncy) : 1).toFixed(4)})`,
          background: `linear-gradient(148deg, ${colors.light} 72%, ${colors.counter} 135%)`,
          border: `9px solid ${colors.ink}`, boxShadow: `-10px 10px 0 ${colors.ink}`,
          clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: colors.ink, fontFamily: FONT_SANS, overflow: 'hidden',
        }}
      >
        <div aria-hidden="true" style={{position: 'absolute', inset: 0, color: colors.ink, opacity: 0.16,
          backgroundImage: SCREENTONE, backgroundSize: '8px 8px', clipPath: 'polygon(0 65%, 100% 42%, 100% 100%, 0 100%)'}} />
        <div style={{fontSize: 38, fontWeight: 900, position: 'relative'}}>同沉默</div>
        <div style={{fontSize: 64, fontWeight: 900, color: colors.field, position: 'relative'}}>1年 / 1年</div>
      </div>

      <div
        style={{
          position: 'absolute', left: 515, top: 0, width: 475, height: 390,
          transform: `rotate(1.2deg) scale(${(animated ? springTo(frame, plan.b4.from + 8, 0.8, 1.0, SPRING.bouncy) : 1).toFixed(4)})`,
          background: `linear-gradient(155deg, ${colors.light} 70%, ${colors.field} 150%)`,
          border: `9px solid ${colors.ink}`, boxShadow: `-10px 10px 0 ${colors.ink}`,
          clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: colors.ink, fontFamily: FONT_SANS, overflow: 'hidden',
        }}
      >
        <div aria-hidden="true" style={{position: 'absolute', inset: 0, color: colors.ink, opacity: 0.16,
          backgroundImage: SCREENTONE, backgroundSize: '8px 8px', clipPath: 'polygon(0 65%, 100% 42%, 100% 100%, 0 100%)'}} />
        <div style={{fontSize: 38, fontWeight: 900, position: 'relative'}}>单方开口</div>
        <div style={{fontSize: 64, fontWeight: 900, position: 'relative'}}>0年 / 5年</div>
      </div>

      <div
        style={{
          position: 'absolute', left: 0, top: 430, width: 475, height: 390,
          transform: `rotate(1.0deg) scale(${(animated ? springTo(frame, plan.b4.from + 12, 0.8, 1.0, SPRING.bouncy) : 1).toFixed(4)})`,
          background: !animated || frame >= plan.mThreeToFive - 6
            ? `linear-gradient(150deg, ${colors.counter} 75%, ${colors.ink} 150%)`
            : `linear-gradient(150deg, ${colors.light} 72%, ${colors.counter} 130%)`,
          border: `9px solid ${colors.ink}`, boxShadow: `-10px 10px 0 ${colors.ink}`,
          clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: colors.ink, fontFamily: FONT_SANS, overflow: 'hidden',
        }}
      >
        <div aria-hidden="true" style={{position: 'absolute', inset: 0, color: colors.ink, opacity: 0.2,
          backgroundImage: SCREENTONE, backgroundSize: '8px 8px', clipPath: 'polygon(0 58%, 100% 34%, 100% 100%, 0 100%)'}} />
        <div style={{fontSize: 36, fontWeight: 900, position: 'relative'}}>单独改口 → 吃亏</div>
        <div style={{fontSize: 68, fontWeight: 900, position: 'relative'}}>5年 / 0年</div>
      </div>

      <div
        style={{
          position: 'absolute', left: 515, top: 430, width: 475, height: 390,
          background: `linear-gradient(146deg, ${colors.accent} 65%, ${colors.counter} 120%)`,
          border: `11px solid ${colors.ink}`, boxShadow: `-13px 13px 0 ${colors.counter}`,
          clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: colors.ink, fontFamily: FONT_SANS,
          transform: `rotate(-1.4deg) scale(${(animated ? breathe(41, frame, 0.03, 1.35) * springTo(frame, plan.b4.from + 14, 0.82, 1.0, SPRING.bouncy) : 1).toFixed(4)})`,
          overflow: 'hidden',
        }}
      >
        <div aria-hidden="true" style={{position: 'absolute', inset: 0, color: colors.ink, opacity: 0.16,
          backgroundImage: SCREENTONE, backgroundSize: '8px 8px', clipPath: 'polygon(0 58%, 100% 34%, 100% 100%, 0 100%)'}} />
        <div style={{fontSize: 38, fontWeight: 900, position: 'relative'}}>双双开口 · 死锁</div>
        <div style={{fontSize: 72, fontWeight: 900, position: 'relative'}}>3年 / 3年</div>
      </div>

      {(!animated || devP > 0) && (
        <svg width={990} height={830} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <path d={`M 555 625 H ${555 - 150 * (animated ? devP : 1)}`} stroke={colors.ink} strokeWidth={20} strokeLinecap="round" />
          <path d={`M 555 625 H ${555 - 150 * (animated ? devP : 1)}`} stroke={colors.light} strokeWidth={7} strokeLinecap="round" />
          <polygon
            points={`${555 - 150 * (animated ? devP : 1) - 22},625 ${555 - 150 * (animated ? devP : 1) + 16},598 ${555 - 150 * (animated ? devP : 1) + 16},652`}
            fill={colors.ink}
          />
        </svg>
      )}
    </div>
  );

  const lay = getJojoTextLayout(portrait);

  if (portrait) {
    return (
      <>
        {frame <= plan.b1.to && (
          <OnomatopoeiaSlam text="背叛?!" x={lay.b1Slam.x} y={lay.b1Slam.y} size={lay.b1Slam.size} tilt={-8} startFrame={plan.mLonger - 4} toFrame={plan.b1.to}>
            <SpeedlineBurst x={540} y={660} strength={0.84} startFrame={1} toFrame={plan.b1.to} />
            <DiagonalPanelTear
              startFrame={plan.mSplit - 8}
              endFrame={plan.mSplit + 16}
              first={
                <div style={{position: 'absolute', inset: 0, transform: `scale(${b1Push.toFixed(4)})`, transformOrigin: '50% 48%'}}>
                  <MangaAssetFrame x={75} y={175} width={930} height={470} facing="right" zoom={1.18} panY={18} tiltDeg={-1.8} posePhase={0} />
                  <MangaAssetFrame x={75} y={700} width={930} height={470} facing="left" zoom={1.18} panY={16} tiltDeg={1.8} posePhase={2.1} />
                </div>
              }
              second={
                <div style={{position: 'absolute', inset: 0}}>
                  <svg viewBox="0 0 1080 1520" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true" style={{position: 'absolute', inset: 0}}>
                    <polygon points="0,675 1080,605 1080,685 0,755" fill={colors.ink} />
                    <line x1={0} y1={715} x2={1080} y2={645} stroke={colors.light} strokeWidth={5} strokeDasharray="24 18" />
                  </svg>
                  <VerdictCard title="判决书 A" years="?" x={95} y={185} width={450} height={420} tilt={-4} startFrame={plan.mSplit - 6} seed={1} />
                  <VerdictCard title="判决书 B" years="?" x={535} y={760} width={450} height={420} highlight tilt={4} startFrame={plan.mSplit - 2} seed={2} />
                </div>
              }
            />
            {frame >= plan.mSplit - 4 && (
              <MangaBanner text="隔离审问 · 仅此一次" x={lay.b1Banner.x} y={lay.b1Banner.y} width={lay.b1Banner.width!} size={lay.b1Banner.size} accent startFrame={plan.mSplit - 4} />
            )}
            <MenacingAura
              startFrame={10}
              toFrame={plan.b1.to}
              glyph="ゴ"
              slots={[
                {x: 0.015, y: 0.025, size: 0.50, delay: 0, tilt: -14},
                {x: 0.91, y: 0.025, size: 0.50, delay: 8, tilt: 12},
                {x: 0.015, y: 0.80, size: 0.48, delay: 16, tilt: -10},
                {x: 0.912, y: 0.80, size: 0.48, delay: 22, tilt: 10},
              ]}
            />
          </OnomatopoeiaSlam>
        )}

        {frame >= plan.b2.from && frame <= plan.b2.to && (
          <OnomatopoeiaSlam text="0年释放!" x={lay.b2Slam.x} y={lay.b2Slam.y} size={lay.b2Slam.size} tilt={-6} startFrame={plan.mWalkFree - 4} toFrame={plan.b2.to}>
            <DiagonalPanelTear
              startFrame={plan.b2.from}
              endFrame={plan.b2.from + 14}
              first={
                <div style={{position: 'absolute', inset: 0}}>
                  {stageBgBackdrop('#4c1d95', '#ec4899', colors.ink)}
                  <VerdictCard title="判决书 A" years="?" x={95} y={205} width={445} height={410} tilt={-4} seed={1} />
                  <VerdictCard title="判决书 B" years="?" x={540} y={725} width={445} height={410} highlight tilt={4} seed={2} />
                </div>
              }
              second={
                <div style={{position: 'absolute', inset: 0}}>
                  {stageBgBackdrop('#173d82', '#ec4899', colors.ink)}
                  <SpeedlineBurst x={540} y={640} strength={0.86} startFrame={plan.mWalkFree - 6} toFrame={plan.b2.to} />
                  <MangaAssetFrame x={65} y={160} width={950} height={475} facing="right" zoom={1.34} panX={-24} panY={26} tiltDeg={-2.2} posePhase={0.9} />
                  {silentSealBadge(88, 182)}
                  <MangaBanner text="假设：对方闭嘴" x={lay.b2Left.x} y={lay.b2Left.y} width={lay.b2Left.width!} size={lay.b2Left.size} startFrame={plan.b2.from + 4} />
                  <DiagonalPanelTear
                    x={45}
                    y={765}
                    width={990}
                    height={455}
                    startFrame={plan.mWalkFree - 10}
                    endFrame={plan.mWalkFree + 6}
                    first={
                      <div style={{position: 'absolute', inset: 0}}>
                        <VerdictCard title="你闭嘴" years="1年" x={18} y={22} width={455} height={410} tilt={-3} startFrame={plan.b2.from + 8} seed={3} />
                        <VerdictCard title="他闭嘴" years="1年" x={515} y={22} width={455} height={410} tilt={3} startFrame={plan.b2.from + 12} seed={4} />
                      </div>
                    }
                    second={
                      <div style={{position: 'absolute', inset: 0}}>
                        <VerdictCard title="你开口" years="0年" x={18} y={22} width={460} height={410} highlight badge="占优!" tilt={-4} startFrame={plan.mWalkFree - 6} seed={5} />
                        <VerdictCard title="他闭嘴" years="5年" x={515} y={22} width={455} height={410} crossed tilt={4} startFrame={plan.mWalkFree - 2} seed={6} />
                      </div>
                    }
                  />
                  {frame >= plan.mOneYr && (
                    <MangaBanner text="沉默 1年 → 开口 0年" x={lay.b2Tally.x} y={lay.b2Tally.y} width={lay.b2Tally.width!} size={lay.b2Tally.size} accent startFrame={plan.mOneYr} />
                  )}
                  <MenacingAura
                    startFrame={plan.b2.from}
                    toFrame={plan.mWalkFree}
                    glyph="咚"
                    slots={[
                      {x: 0.015, y: 0.025, size: 0.49, delay: 0, tilt: -14},
                      {x: 0.914, y: 0.025, size: 0.49, delay: 6, tilt: 12},
                      {x: 0.015, y: 0.80, size: 0.48, delay: 14, tilt: -10},
                      {x: 0.914, y: 0.80, size: 0.48, delay: 20, tilt: 10},
                    ]}
                  />
                </div>
              }
            />
          </OnomatopoeiaSlam>
        )}

        {frame >= plan.b3.from && frame <= plan.b3.to && (
          <OnomatopoeiaSlam text="3年胜5年!" x={lay.b3Slam.x} y={lay.b3Slam.y} size={lay.b3Slam.size} tilt={-6} startFrame={plan.mThree - 6} toFrame={plan.b3.to}>
            <DiagonalPanelTear
              startFrame={plan.b3.from}
              endFrame={plan.b3.from + 16}
              first={
                <div style={{position: 'absolute', inset: 0}}>
                  {stageBgBackdrop('#173d82', '#ec4899', colors.ink)}
                  <SpeedlineBurst x={540} y={640} strength={0.8} startFrame={plan.b3.from} toFrame={plan.b3.from + 16} />
                  <MangaAssetFrame x={135} y={165} width={810} height={505} facing="right" zoom={1.32} panX={-24} panY={24} tiltDeg={-2.2} />
                  <VerdictCard title="你开口" years="0年" x={48} y={715} width={466} height={415} highlight badge="占优!" tilt={-4} seed={5} />
                  <VerdictCard title="他闭嘴" years="5年" x={566} y={715} width={466} height={415} crossed tilt={4} seed={6} />
                </div>
              }
              second={
                <div style={{position: 'absolute', inset: 0}}>
                  {stageBgBackdrop('#8f163f', '#35ead1', colors.ink)}
                  <SpeedlineBurst x={540} y={560} strength={0.88} startFrame={plan.b3.from + 6} toFrame={plan.b3.to} />
                  <MangaAssetFrame x={135} y={165} width={810} height={505} facing="left" zoom={1.34} panX={32} panY={14} tiltDeg={2.2} invert posePhase={2.4} />
                  <svg width={810} height={505} aria-hidden="true" style={{position: 'absolute', left: 135, top: 165, pointerEvents: 'none'}}>
                    <polygon
                      points="345,134 354,158 388,162 357,174 368,200 345,179 316,197 332,172 300,162 336,158"
                      fill={colors.accent}
                      stroke={colors.ink}
                      strokeWidth={4}
                      strokeLinejoin="miter"
                    />
                    <path d="M220 112 L298 148 M204 196 L292 182 M236 242 L310 206" stroke={colors.ink} strokeWidth={5} strokeLinecap="round" />
                  </svg>
                  <VerdictCard
                    title="你闭嘴"
                    years="5年"
                    x={48}
                    y={715}
                    width={466}
                    height={415}
                    crossed={frame >= plan.mTalk}
                    tilt={-4}
                    startFrame={plan.b3.from + 12}
                    seed={7}
                  />
                  <VerdictCard
                    title="你也开口"
                    years="3年"
                    x={566}
                    y={705}
                    width={466}
                    height={425}
                    highlight={frame >= plan.mTalk}
                    badge={frame >= plan.mTalk ? '占优!' : undefined}
                    tilt={3}
                    startFrame={plan.mTalk - 4}
                    seed={8}
                  />
                  {frame >= plan.mTalk && (
                    <svg width={132} height={82} viewBox="0 0 180 110" aria-hidden="true" style={{position: 'absolute', left: 474, top: 876, pointerEvents: 'none'}}>
                      <path d="M12 58 H126 L112 24 L170 58 L112 92 L126 68 H12 Z" fill={colors.accent} stroke={colors.ink} strokeWidth={8} strokeLinejoin="miter" />
                    </svg>
                  )}
                  {frame >= plan.mTalk && (
                    <MangaBanner text="对方开口：5年 → 3年" x={lay.b3Tally.x} y={lay.b3Tally.y} width={lay.b3Tally.width!} size={lay.b3Tally.size} accent startFrame={plan.mTalk} />
                  )}
                  {frame >= plan.mSameBook - 24 && (
                    <MangaBanner text="隔壁也在算同一本账" x={lay.b3Mirror.x} y={lay.b3Mirror.y} width={lay.b3Mirror.width!} size={lay.b3Mirror.size} startFrame={plan.mSameBook - 24} />
                  )}
                  <MenacingAura
                    startFrame={plan.b3.from + 8}
                    toFrame={plan.b3.to}
                    glyph="咚"
                    slots={[
                      {x: 0.015, y: 0.11, size: 0.50, delay: 0, tilt: -14},
                      {x: 0.916, y: 0.11, size: 0.50, delay: 6, tilt: 12},
                      {x: 0.015, y: 0.37, size: 0.48, delay: 12, tilt: 10},
                      {x: 0.916, y: 0.37, size: 0.48, delay: 18, tilt: -12},
                    ]}
                  />
                </div>
              }
            />
          </OnomatopoeiaSlam>
        )}

        {frame >= plan.b4.from && frame <= plan.b4.to && (
          <OnomatopoeiaSlam text="纳什均衡!" x={lay.b4Slam.x} y={lay.b4Slam.y} size={lay.b4Slam.size} tilt={-5} startFrame={plan.mNoOne - 12} toFrame={plan.b4.to}>
            <DiagonalPanelTear
              startFrame={plan.b4.from}
              endFrame={plan.b4.from + 14}
              first={
                <div style={{position: 'absolute', inset: 0}}>
                  {stageBgBackdrop('#8f163f', '#35ead1', colors.ink)}
                  <SpeedlineBurst x={540} y={560} strength={0.88} startFrame={plan.b4.from} toFrame={plan.b4.from + 14} />
                  <MangaAssetFrame x={135} y={165} width={810} height={505} facing="left" zoom={1.34} panX={32} panY={14} tiltDeg={2.2} invert posePhase={2.4} />
                  <VerdictCard title="你闭嘴" years="5年" x={48} y={715} width={466} height={415} crossed tilt={-4} seed={7} />
                  <VerdictCard title="你也开口" years="3年" x={566} y={705} width={466} height={425} highlight badge="占优!" tilt={3} seed={8} />
                </div>
              }
              second={
                <div style={{position: 'absolute', inset: 0}}>
                  {stageBgBackdrop('#4c1d95', '#ec4899', colors.ink)}
                  <SpeedlineBurst x={720} y={840} strength={0.9} startFrame={plan.b4.from + 4} toFrame={plan.b4.to} impactFrames={[plan.b4.from + 4, plan.mNoOne - 12]} />
                  {renderPortraitPayoffMatrix(true)}
                  {frame >= plan.mBothTalk && (
                    <MangaBanner text="双双开口 3年 · 独改必变 5年" x={lay.b4Lock.x} y={lay.b4Lock.y} width={lay.b4Lock.width!} size={lay.b4Lock.size} accent startFrame={plan.mBothTalk} />
                  )}
                  <MenacingAura
                    startFrame={plan.b4.from}
                    toFrame={plan.b4.to}
                    glyph="ゴ"
                    slots={[
                      {x: 0.015, y: 0.025, size: 0.49, delay: 0, tilt: -14},
                      {x: 0.914, y: 0.025, size: 0.49, delay: 6, tilt: 12},
                      {x: 0.015, y: 0.81, size: 0.48, delay: 12, tilt: 10},
                      {x: 0.914, y: 0.81, size: 0.48, delay: 18, tilt: -10},
                    ]}
                  />
                </div>
              }
            />
          </OnomatopoeiaSlam>
        )}

        {frame >= plan.b5.from && (
          <OnomatopoeiaSlam text="下一回!" x={lay.b5Slam.x} y={lay.b5Slam.y} size={lay.b5Slam.size} tilt={-7} startFrame={plan.mNextTime - 10} toFrame={plan.b5.to}>
            <DiagonalPanelTear
              startFrame={plan.b5.from}
              endFrame={plan.b5.from + 16}
              first={
                <div style={{position: 'absolute', inset: 0}}>
                  {stageBgBackdrop('#4c1d95', '#ec4899', colors.ink)}
                  <SpeedlineBurst x={720} y={840} strength={0.85} startFrame={plan.b5.from} toFrame={plan.b5.from + 16} />
                  {renderPortraitPayoffMatrix(false)}
                  <MangaBanner text="双双开口 3年 · 独改必变 5年" x={lay.b4Lock.x} y={lay.b4Lock.y} width={lay.b4Lock.width!} size={lay.b4Lock.size} accent />
                </div>
              }
              second={
                <div style={{position: 'absolute', inset: 0}}>
                  {stageBgBackdrop(frame >= plan.mNextTime - 6 ? '#8f163f' : '#173d82', frame >= plan.mNextTime - 6 ? '#35ead1' : '#ec4899', colors.ink)}
                  <SpeedlineBurst x={540} y={540} strength={0.88} startFrame={plan.b5.from + 8} toFrame={plan.b5.to} />
                  {renderPerspectiveDoorway(200, 155, 680, 520)}
                  <VerdictCard title="同时闭嘴" years="1年" x={48} y={715} width={466} height={420} highlight badge="占优!" tilt={-3 + Math.sin((frame - plan.b5.from) * 0.14) * 1.4} startFrame={plan.b5.from + 10} seed={12} />
                  <VerdictCard
                    title={frame >= plan.mNextTime - 12 ? '重复博弈' : '只玩一次'}
                    years={frame >= plan.mNextTime - 12 ? '∞局' : '1局'}
                    x={566}
                    y={715}
                    width={466}
                    height={420}
                    highlight={frame >= plan.mNextTime - 12}
                    crossed={frame < plan.mNextTime - 12 && frame >= plan.mOneShot}
                    tilt={3 - Math.sin((frame - plan.b5.from) * 0.14) * 1.4}
                    startFrame={plan.b5.from + 12}
                    seed={13}
                  />
                  {frame < plan.mNextTime - 12 ? (
                    <MangaBanner text="同沉默各1年 · 单局难守约" x={lay.b5Regret.x} y={lay.b5Regret.y} width={lay.b5Regret.width!} size={lay.b5Regret.size} startFrame={plan.b5.from + 12} />
                  ) : (
                    <MangaBanner text="下回再见 · 合作重开" x={lay.b5Open.x} y={lay.b5Open.y} width={lay.b5Open.width!} size={lay.b5Open.size} accent startFrame={plan.mNextTime - 12} />
                  )}
                  <MenacingAura
                    startFrame={plan.b5.from + 10}
                    toFrame={plan.b5.to}
                    glyph="ゴ"
                    slots={[
                      {x: 0.015, y: 0.12, size: 0.52, delay: 0, tilt: -14},
                      {x: 0.916, y: 0.12, size: 0.52, delay: 6, tilt: 14},
                      {x: 0.015, y: 0.35, size: 0.49, delay: 12, tilt: 12},
                      {x: 0.916, y: 0.35, size: 0.49, delay: 18, tilt: -12},
                    ]}
                  />
                </div>
              }
            />
          </OnomatopoeiaSlam>
        )}
      </>
    );
  }

  return (
    <>
      {frame <= plan.b1.to && (
        <OnomatopoeiaSlam
          text="背叛?!"
          x={lay.b1Slam.x}
          y={lay.b1Slam.y}
          size={lay.b1Slam.size}
          tilt={-9}
          startFrame={plan.mLonger - 4}
          toFrame={plan.b1.to}
        >
          <SpeedlineBurst x={960} y={425} strength={0.86} startFrame={1} toFrame={plan.b1.to} />
          <DiagonalPanelTear
            startFrame={plan.mSplit - 8}
            endFrame={plan.mSplit + 16}
            first={
              <div style={{position: 'absolute', inset: 0, transform: `scale(${b1Push.toFixed(4)})`, transformOrigin: '50% 48%'}}>
                <MangaAssetFrame x={60} y={135} width={710} height={580} facing="right"
                  zoom={1.16} panY={20} tiltDeg={-1.8} posePhase={0} />
                <MangaAssetFrame x={1150} y={135} width={710} height={580} facing="left"
                  zoom={1.18} panY={16} tiltDeg={1.8} posePhase={2.1} />
                <InterrogationChairGraphic />
              </div>
            }
            second={
              <div style={{position: 'absolute', inset: 0}}>
                <svg viewBox="0 0 1920 910" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true" style={{position: 'absolute', inset: 0}}>
                  <polygon points="920,0 1005,0 955,910 870,910" fill={colors.ink} />
                  <line x1={962} y1={0} x2={912} y2={910} stroke={colors.light} strokeWidth={6} strokeDasharray="24 18" />
                </svg>
                <VerdictCard title="判决书 A" years="?" x={240} y={240} width={500} height={410} tilt={-4} startFrame={plan.mSplit - 6} seed={1} />
                <VerdictCard title="判决书 B" years="?" x={1175} y={240} width={500} height={410} highlight tilt={4} startFrame={plan.mSplit - 2} seed={2} />
              </div>
            }
          />

          {frame >= plan.mSplit - 4 && (
            <MangaBanner text="隔离审问 · 仅此一次" x={lay.b1Banner.x} y={lay.b1Banner.y} width={lay.b1Banner.width!} size={lay.b1Banner.size} accent startFrame={plan.mSplit - 4} />
          )}

          <MenacingAura
            startFrame={10}
            toFrame={plan.b1.to}
            glyph="ゴ"
            slots={[
              {x: 0.012, y: 0.052, size: 0.66, delay: 0, tilt: -14},
              {x: 0.94, y: 0.052, size: 0.66, delay: 6, tilt: 12},
              {x: 0.012, y: 0.82, size: 0.64, delay: 12, tilt: -10},
              {x: 0.94, y: 0.82, size: 0.64, delay: 18, tilt: 10},
            ]}
          />
        </OnomatopoeiaSlam>
      )}

      {frame >= plan.b2.from && frame <= plan.b2.to && (
        <OnomatopoeiaSlam
          text="0年释放!"
          x={lay.b2Slam.x}
          y={lay.b2Slam.y}
          size={lay.b2Slam.size}
          tilt={-7}
          startFrame={plan.mWalkFree - 4}
          toFrame={plan.b2.to}
        >
          <DiagonalPanelTear
            startFrame={plan.b2.from}
            endFrame={plan.b2.from + 14}
            first={
              <div style={{position: 'absolute', inset: 0}}>
                {stageBgBackdrop('#4c1d95', '#ec4899', colors.ink)}
                <VerdictCard title="判决书 A" years="?" x={240} y={240} width={500} height={410} tilt={-4} seed={1} />
                <VerdictCard title="判决书 B" years="?" x={1175} y={240} width={500} height={410} highlight tilt={4} seed={2} />
              </div>
            }
            second={
              <div style={{position: 'absolute', inset: 0}}>
                {stageBgBackdrop('#173d82', '#ec4899', colors.ink)}
                <SpeedlineBurst x={1350} y={440} strength={0.9} startFrame={plan.mWalkFree - 6} toFrame={plan.b2.to} />

                <MangaAssetFrame x={65} y={120} width={720} height={600} facing="right"
                  zoom={1.36} panX={-34} panY={36} tiltDeg={-2.8} posePhase={0.9} />
                {silentSealBadge(88, 142)}
                <MangaBanner text="假设：对方闭嘴" x={lay.b2Left.x} y={lay.b2Left.y} width={lay.b2Left.width!} size={lay.b2Left.size} startFrame={plan.b2.from + 4} />

                <DiagonalPanelTear
                  x={820}
                  y={105}
                  width={1040}
                  height={635}
                  startFrame={plan.mWalkFree - 10}
                  endFrame={plan.mWalkFree + 6}
                  first={
                    <div style={{position: 'absolute', inset: 0}}>
                      <VerdictCard title="你闭嘴" years="1年" x={75} y={145} width={410} height={390} tilt={-3} startFrame={plan.b2.from + 8} seed={3} />
                      <VerdictCard title="他闭嘴" years="1年" x={545} y={145} width={410} height={390} tilt={3} startFrame={plan.b2.from + 12} seed={4} />
                    </div>
                  }
                  second={
                    <div style={{position: 'absolute', inset: 0}}>
                      <VerdictCard title="你开口" years="0年" x={75} y={155} width={425} height={405} highlight badge="占优!" tilt={-4} startFrame={plan.mWalkFree - 6} seed={5} />
                      <VerdictCard title="他闭嘴" years="5年" x={555} y={155} width={410} height={405} crossed tilt={4} startFrame={plan.mWalkFree - 2} seed={6} />
                    </div>
                  }
                />

                {frame >= plan.mOneYr && (
                  <MangaBanner text="沉默 1年 → 开口 0年" x={lay.b2Tally.x} y={lay.b2Tally.y} width={lay.b2Tally.width!} size={lay.b2Tally.size} accent startFrame={plan.mOneYr} />
                )}

                <MenacingAura
                  startFrame={plan.b2.from}
                  toFrame={plan.mWalkFree}
                  glyph="咚"
                  slots={[
                    {x: 0.012, y: 0.055, size: 0.65, delay: 0, tilt: -14},
                    {x: 0.942, y: 0.055, size: 0.65, delay: 6, tilt: 12},
                    {x: 0.012, y: 0.82, size: 0.62, delay: 12, tilt: -10},
                    {x: 0.942, y: 0.82, size: 0.62, delay: 18, tilt: 10},
                  ]}
                />
              </div>
            }
          />
        </OnomatopoeiaSlam>
      )}

      {frame >= plan.b3.from && frame <= plan.b3.to && (
        <OnomatopoeiaSlam
          text="3年胜5年!"
          x={lay.b3Slam.x}
          y={lay.b3Slam.y}
          size={lay.b3Slam.size}
          tilt={-7}
          startFrame={plan.mThree - 6}
          toFrame={plan.b3.to}
        >
          <DiagonalPanelTear
            startFrame={plan.b3.from}
            endFrame={plan.b3.from + 16}
            first={
              <div style={{position: 'absolute', inset: 0}}>
                {stageBgBackdrop('#173d82', '#ec4899', colors.ink)}
                <SpeedlineBurst x={960} y={445} strength={0.8} startFrame={plan.b3.from} toFrame={plan.b3.from + 16} />
                <MangaAssetFrame x={65} y={120} width={720} height={600} facing="right" zoom={1.36} panX={-34} panY={36} tiltDeg={-2.8} />
                <VerdictCard title="你开口" years="0年" x={895} y={245} width={425} height={405} highlight badge="占优!" tilt={-4} seed={5} />
                <VerdictCard title="他闭嘴" years="5年" x={1375} y={245} width={410} height={405} crossed tilt={4} seed={6} />
              </div>
            }
            second={
              <div style={{position: 'absolute', inset: 0}}>
                {stageBgBackdrop('#8f163f', '#35ead1', colors.ink)}
                <SpeedlineBurst x={1150} y={445} strength={0.88} startFrame={plan.b3.from + 6} toFrame={plan.b3.to} />

                <MangaAssetFrame x={55} y={120} width={660} height={585} facing="left"
                  zoom={1.44} panX={38} panY={16} tiltDeg={2.6} invert posePhase={2.4} />
                <svg width={660} height={585} aria-hidden="true" style={{position: 'absolute', left: 55, top: 120, pointerEvents: 'none'}}>
                  <polygon
                    points="256,154 266,181 304,185 270,199 282,229 256,205 224,225 242,197 206,185 246,181"
                    fill={colors.accent}
                    stroke={colors.ink}
                    strokeWidth={5}
                    strokeLinejoin="miter"
                  />
                  <path d="M122 126 L208 170 M106 218 L202 204 M142 266 L218 228" stroke={colors.ink} strokeWidth={6} strokeLinecap="round" />
                </svg>

                <VerdictCard
                  title="你闭嘴"
                  years="5年"
                  x={785}
                  y={250}
                  width={435}
                  height={415}
                  crossed={frame >= plan.mTalk}
                  tilt={-4}
                  startFrame={plan.b3.from + 12}
                  seed={7}
                />
                <VerdictCard
                  title="你也开口"
                  years="3年"
                  x={1295}
                  y={240}
                  width={460}
                  height={430}
                  highlight={frame >= plan.mTalk}
                  badge={frame >= plan.mTalk ? '占优!' : undefined}
                  tilt={3}
                  startFrame={plan.mTalk - 4}
                  seed={8}
                />
                {frame >= plan.mTalk && (
                  <svg width={180} height={110} viewBox="0 0 180 110" aria-hidden="true" style={{position: 'absolute', left: 1175, top: 410, pointerEvents: 'none'}}>
                    <path d="M12 58 H126 L112 24 L170 58 L112 92 L126 68 H12 Z" fill={colors.accent} stroke={colors.ink} strokeWidth={7} strokeLinejoin="miter" />
                  </svg>
                )}

                {frame >= plan.mSameBook - 24 && (
                  <MangaBanner text="隔壁也在算同一本账" x={lay.b3Mirror.x} y={lay.b3Mirror.y} width={lay.b3Mirror.width!} size={lay.b3Mirror.size} startFrame={plan.mSameBook - 24} />
                )}
                {frame >= plan.mTalk && (
                  <MangaBanner text="对方开口：5年 → 3年" x={lay.b3Tally.x} y={lay.b3Tally.y} width={lay.b3Tally.width!} size={lay.b3Tally.size} accent startFrame={plan.mTalk} />
                )}

                <MenacingAura
                  startFrame={plan.b3.from + 8}
                  toFrame={plan.b3.to}
                  glyph="咚"
                  slots={[
                    {x: 0.01, y: 0.052, size: 0.64, delay: 0, tilt: -14},
                    {x: 0.382, y: 0.05, size: 0.58, delay: 4, tilt: 8},
                    {x: 0.935, y: 0.14, size: 0.72, delay: 8, tilt: 12},
                    {x: 0.94, y: 0.82, size: 0.62, delay: 14, tilt: -10},
                  ]}
                />
              </div>
            }
          />
        </OnomatopoeiaSlam>
      )}

      {frame >= plan.b4.from && frame <= plan.b4.to && (
        <OnomatopoeiaSlam
          text="纳什均衡!"
          x={lay.b4Slam.x}
          y={lay.b4Slam.y}
          size={lay.b4Slam.size}
          tilt={-6}
          startFrame={plan.mNoOne - 12}
          toFrame={plan.b4.to}
        >
          <DiagonalPanelTear
            startFrame={plan.b4.from}
            endFrame={plan.b4.from + 14}
            first={
              <div style={{position: 'absolute', inset: 0}}>
                {stageBgBackdrop('#8f163f', '#35ead1', colors.ink)}
                <SpeedlineBurst x={1150} y={445} strength={0.88} startFrame={plan.b4.from} toFrame={plan.b4.from + 14} />
                <MangaAssetFrame x={55} y={120} width={660} height={585} facing="left"
                  zoom={1.44} panX={38} panY={16} tiltDeg={2.6} invert posePhase={2.4} />
                <svg width={660} height={585} aria-hidden="true" style={{position: 'absolute', left: 55, top: 120, pointerEvents: 'none'}}>
                  <polygon points="30,65 205,120 115,175 265,245 70,225 140,150" fill={colors.accent} stroke={colors.ink} strokeWidth={7} />
                </svg>
                <VerdictCard title="你闭嘴" years="5年" x={785} y={250} width={435} height={415} crossed tilt={-4} seed={7} />
                <VerdictCard title="你也开口" years="3年" x={1295} y={240} width={460} height={430} highlight badge="占优!" tilt={3} seed={8} />
                <MangaBanner text="隔壁也在算同一本账" x={lay.b3Mirror.x} y={lay.b3Mirror.y} width={lay.b3Mirror.width!} size={lay.b3Mirror.size} />
                <MangaBanner text="对方开口：5年 → 3年" x={lay.b3Tally.x} y={lay.b3Tally.y} width={lay.b3Tally.width!} size={lay.b3Tally.size} accent />
              </div>
            }
            second={
              <div style={{position: 'absolute', inset: 0}}>
                {stageBgBackdrop('#4c1d95', '#ec4899', colors.ink)}
                <SpeedlineBurst x={1255} y={585} strength={0.92} startFrame={plan.b4.from + 4} toFrame={plan.b4.to} impactFrames={[plan.b4.from + 4, plan.mNoOne - 12]} />

                {renderPayoffMatrix(true)}

                {frame >= plan.mBothTalk && (
                  <MangaBanner text="双双开口 3年 · 独改必变 5年" x={lay.b4Lock.x} y={lay.b4Lock.y} width={lay.b4Lock.width!} size={lay.b4Lock.size} accent startFrame={plan.mBothTalk} />
                )}

                <MenacingAura
                  startFrame={plan.b4.from}
                  toFrame={plan.b4.to}
                  glyph="ゴ"
                  slots={[
                    {x: 0.028, y: 0.195, size: 0.82, delay: 0, tilt: -14},
                    {x: 0.04, y: 0.61, size: 0.76, delay: 8, tilt: 12},
                    {x: 0.902, y: 0.21, size: 0.82, delay: 4, tilt: 14},
                    {x: 0.90, y: 0.62, size: 0.76, delay: 12, tilt: -10},
                  ]}
                />
              </div>
            }
          />
        </OnomatopoeiaSlam>
      )}

      {frame >= plan.b5.from && (
        <OnomatopoeiaSlam
          text="下一回!"
          x={lay.b5Slam.x}
          y={lay.b5Slam.y}
          size={lay.b5Slam.size}
          tilt={-8}
          startFrame={plan.mNextTime - 10}
          toFrame={plan.b5.to}
        >
          <DiagonalPanelTear
            startFrame={plan.b5.from}
            endFrame={plan.b5.from + 16}
            first={
              <div style={{position: 'absolute', inset: 0}}>
                {stageBgBackdrop('#4c1d95', '#ec4899', colors.ink)}
                <SpeedlineBurst x={1255} y={585} strength={0.85} startFrame={plan.b5.from} toFrame={plan.b5.from + 16} />
                {renderPayoffMatrix(false)}
                <MangaBanner text="双双开口 3年 · 独改必变 5年" x={lay.b4Lock.x} y={lay.b4Lock.y} width={lay.b4Lock.width!} size={lay.b4Lock.size} accent />
              </div>
            }
            second={
              <div style={{position: 'absolute', inset: 0}}>
                {stageBgBackdrop(frame >= plan.mNextTime - 6 ? '#8f163f' : '#173d82', frame >= plan.mNextTime - 6 ? '#35ead1' : '#ec4899', colors.ink)}
                <SpeedlineBurst x={960} y={445} strength={0.9} startFrame={plan.b5.from + 8} toFrame={plan.b5.to} />

                <VerdictCard title="同时闭嘴" years="1年" x={120} y={205} width={455} height={445} highlight badge="占优!" tilt={-3 + Math.sin((frame - plan.b5.from) * 0.14) * 1.4} startFrame={plan.b5.from + 10} seed={12} />

                <VerdictCard
                  title={frame >= plan.mNextTime - 12 ? '重复博弈' : '只玩一次'}
                  years={frame >= plan.mNextTime - 12 ? '∞局' : '1局'}
                  x={1345}
                  y={205}
                  width={455}
                  height={445}
                  highlight={frame >= plan.mNextTime - 12}
                  crossed={frame < plan.mNextTime - 12 && frame >= plan.mOneShot}
                  tilt={3 - Math.sin((frame - plan.b5.from) * 0.14) * 1.4}
                  startFrame={plan.b5.from + 12}
                  seed={13}
                />

                {renderPerspectiveDoorway(620, 155, 680, 580)}

                {frame < plan.mNextTime - 12 ? (
                  <MangaBanner text="同沉默各1年 · 单局难守约" x={lay.b5Regret.x} y={lay.b5Regret.y} width={lay.b5Regret.width!} size={lay.b5Regret.size} startFrame={plan.b5.from + 12} />
                ) : (
                  <MangaBanner text="下回再见 · 合作重开" x={lay.b5Open.x} y={lay.b5Open.y} width={lay.b5Open.width!} size={lay.b5Open.size} accent startFrame={plan.mNextTime - 12} />
                )}

                <MenacingAura
                  startFrame={plan.b5.from + 10}
                  toFrame={plan.b5.to}
                  glyph="ゴ"
                  slots={[
                    {x: 0.012, y: 0.155, size: 0.70, delay: 0, tilt: -14},
                    {x: 0.015, y: 0.63, size: 0.67, delay: 8, tilt: 12},
                    {x: 0.94, y: 0.16, size: 0.70, delay: 4, tilt: 14},
                    {x: 0.94, y: 0.64, size: 0.67, delay: 12, tilt: -10},
                  ]}
                />
              </div>
            }
          />
        </OnomatopoeiaSlam>
      )}
    </>
  );
};

const JojoDemoScene: React.FC = () => {
  const {frame, fps, time, width, height} = useFilm();
  const plan = React.useMemo(() => buildPlan(time), [time]);
  const portrait = height > width;
  const cx0 = width / 2;
  const cy0 = height / 2;
  const camKeys = React.useMemo<CameraPathKey[]>(() => {
    const raw: CameraPathKey[] = [
      {frame: 1, cx: cx0, cy: cy0, zoom: 1.0, rot: 0, hold: true},
      {frame: plan.mSplit - 6, cx: cx0, cy: cy0, zoom: 1.025, rot: -0.35},
      {frame: plan.b2.from + 12, cx: cx0, cy: cy0, zoom: 1.0, rot: 0, hold: true, settle: 0.02},
      {frame: plan.mWalkFree - 4, cx: cx0 + 18, cy: cy0 - (portrait ? 0 : 10), zoom: portrait ? 1.015 : 1.04, rot: 0.45, hold: true, settle: 0.025},
      {frame: plan.b3.from + 14, cx: cx0, cy: cy0, zoom: 1.01, rot: 0},
      {frame: plan.mThree - 6, cx: cx0 - 16, cy: cy0 - 10, zoom: 1.045, rot: -0.45, hold: true, settle: 0.025},
      {frame: plan.b4.from + 14, cx: cx0, cy: cy0, zoom: 1.01, rot: 0},
      {frame: plan.freezeStart, cx: cx0, cy: cy0 - (portrait ? 0 : 8), zoom: portrait ? 1.0 : 1.04, rot: portrait ? 0 : -0.4, hold: true, settle: portrait ? 0 : 0.02},
      {frame: plan.freezeEnd + 8, cx: cx0, cy: cy0, zoom: 1.0, rot: 0, hold: true},
      {frame: plan.mNextTime - 10, cx: cx0, cy: cy0 - 12, zoom: 1.035, rot: 0.3, hold: true, settle: 0.02},
      {frame: time.totalFrames, cx: cx0, cy: cy0, zoom: 1.0, rot: 0, hold: true},
    ];
    // Deduplicate coincident timestamps (preferring later cue) so arbitrary retimed timelines never fail cameraPath().
    const byFrame = new Map<number, CameraPathKey>();
    for (const k of raw) byFrame.set(k.frame, k);
    return [...byFrame.values()].sort((a, b) => a.frame - b.frame);
  }, [cx0, cy0, plan, portrait, time.totalFrames]);
  const cam = cameraPath(frame, camKeys, fps);

  const paletteCuts = React.useMemo(
    () => [
      {frame: 1, palette: 'clash' as const},
      {frame: plan.b2.from + 12, palette: 'electric' as const},
      {frame: plan.b3.from + 14, palette: 'vendetta' as const},
      {frame: plan.b4.from + 12, palette: 'clash' as const},
      {frame: plan.b5.from + 14, palette: 'electric' as const},
      {frame: plan.mNextTime - 6, palette: 'vendetta' as const},
    ],
    [plan],
  );

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          width,
          height,
          transformOrigin: '0 0',
          transform: cameraCssTransform(cam, width, height),
        }}
      >
        <ColorInvertFreeze startFrame={plan.freezeStart} endFrame={plan.freezeEnd} zoom={portrait ? 1.05 : 1.12} focus={[0.5, 0.52]}>
          <MangaPageStage paletteCuts={paletteCuts}>
            <JojoStageContent plan={plan} portrait={portrait} />
          </MangaPageStage>
        </ColorInvertFreeze>
      </div>

      <JojoSubtitles
        highlights={[
          {text: '供出去', role: 'A'},
          {text: '当场走人', role: 'B'},
          {text: '纳什均衡', role: 'A'},
          {text: '下一回', role: 'B'},
        ]}
        emphasis={['反而更长', '各坐三年', '三年变五年', '各坐一年']}
      />
    </div>
  );
};

function buildManifest({time, manifest, width, height}: BuildManifestContext) {
  const plan = buildPlan(time);
  const lay = getJojoTextLayout(height > width);

  emitJojoTextEvents(manifest, {
    id: 'b1-slam',
    text: '背叛?!',
    startFrame: plan.mLonger - 4,
    toFrame: plan.b1.to,
    fontSize: lay.b1Slam.size,
    box: lay.b1Slam.box,
  });
  emitJojoTextEvents(manifest, {
    id: 'b2-slam',
    text: '0年释放!',
    startFrame: plan.mWalkFree - 4,
    toFrame: plan.b2.to,
    fontSize: lay.b2Slam.size,
    box: lay.b2Slam.box,
    pan: 0.25,
  });
  emitJojoTextEvents(manifest, {
    id: 'b3-slam',
    text: '3年胜5年!',
    startFrame: plan.mThree - 6,
    toFrame: plan.b3.to,
    fontSize: lay.b3Slam.size,
    box: lay.b3Slam.box,
    pan: 0.2,
  });
  emitJojoTextEvents(manifest, {
    id: 'b4-slam',
    text: '纳什均衡!',
    startFrame: plan.mNoOne - 12,
    toFrame: plan.b4.to,
    fontSize: lay.b4Slam.size,
    box: lay.b4Slam.box,
  });
  emitJojoTextEvents(manifest, {
    id: 'b5-slam',
    text: '下一回!',
    startFrame: plan.mNextTime - 10,
    toFrame: plan.b5.to,
    fontSize: lay.b5Slam.size,
    box: lay.b5Slam.box,
  });

  emitJojoTextEvents(manifest, {
    id: 'b1-banner',
    text: '隔离审问 · 仅此一次',
    startFrame: plan.mSplit - 4,
    toFrame: plan.b1.to,
    impactFrames: 4,
    fontSize: lay.b1Banner.size,
    box: lay.b1Banner.box,
    sound: 'none',
  });
  emitJojoTextEvents(manifest, {
    id: 'b2-left',
    text: '假设：对方闭嘴',
    startFrame: plan.b2.from + 4,
    toFrame: plan.b2.to,
    impactFrames: 4,
    fontSize: lay.b2Left.size,
    box: lay.b2Left.box,
    sound: 'none',
  });
  emitJojoTextEvents(manifest, {
    id: 'b2-tally',
    text: '沉默 1年 → 开口 0年',
    startFrame: plan.mOneYr,
    toFrame: plan.b2.to,
    impactFrames: 4,
    fontSize: lay.b2Tally.size,
    box: lay.b2Tally.box,
    sound: 'none',
  });
  emitJojoTextEvents(manifest, {
    id: 'b3-tally',
    text: '对方开口：5年 → 3年',
    startFrame: plan.mTalk,
    toFrame: plan.b3.to,
    impactFrames: 4,
    fontSize: lay.b3Tally.size,
    box: lay.b3Tally.box,
    sound: 'none',
  });
  emitJojoTextEvents(manifest, {
    id: 'b4-lock',
    text: '双双开口 3年 · 独改必变 5年',
    startFrame: plan.mBothTalk,
    toFrame: plan.b4.to,
    impactFrames: 4,
    fontSize: lay.b4Lock.size,
    box: lay.b4Lock.box,
    sound: 'none',
  });
  emitJojoTextEvents(manifest, {
    id: 'b5-regret',
    text: '同沉默各1年 · 单局难守约',
    startFrame: plan.b5.from + 12,
    toFrame: plan.mNextTime - 13,
    impactFrames: 4,
    fontSize: lay.b5Regret.size,
    box: lay.b5Regret.box,
    sound: 'none',
  });
  emitJojoTextEvents(manifest, {
    id: 'b5-open',
    text: '下回再见 · 合作重开',
    startFrame: plan.mNextTime - 12,
    toFrame: plan.b5.to,
    impactFrames: 4,
    fontSize: lay.b5Open.size,
    box: lay.b5Open.box,
    sound: 'none',
  });

  // JoJo manga foley events: menacing_rumble, speed_whoosh, freeze_sting, click
  emitJojoMoveEvent(manifest, 'menacing_rumble', 10, 0);
  emitJojoMoveEvent(manifest, 'speed_whoosh', plan.mSplit - 8, 0);
  emitJojoMoveEvent(manifest, 'speed_whoosh', plan.b2.from, -0.2);
  emitJojoMoveEvent(manifest, 'speed_whoosh', plan.mWalkFree - 8, 0.3);
  manifest.event({type: 'click', frame: plan.mBetter, gain: 0.55, pan: 0.2});
  emitJojoMoveEvent(manifest, 'speed_whoosh', plan.b3.from, 0);
  emitJojoMoveEvent(manifest, 'menacing_rumble', plan.mThree, 0.15);
  manifest.event({type: 'click', frame: plan.mSameBook - 24, gain: 0.56, pan: -0.25});
  emitJojoMoveEvent(manifest, 'menacing_rumble', plan.b4.from, 0);
  emitJojoMoveEvent(manifest, 'freeze_sting', plan.freezeStart, 0);
  manifest.event({type: 'click', frame: plan.mNash, gain: 0.6, pan: 0});
  emitJojoMoveEvent(manifest, 'speed_whoosh', plan.b5.from, 0);
  emitJojoMoveEvent(manifest, 'speed_whoosh', plan.mNextTime - 12, 0);
  emitJojoMoveEvent(manifest, 'menacing_rumble', plan.mNextTime - 8, 0);
}

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'jojo',
  slug: 'demo-jojo',
  defaultAudioSrc: 'demo-audio/jojo.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: JojoDemoScene,
});
