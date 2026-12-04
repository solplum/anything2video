import React from 'react';
import {
  EASE,
  FONT_SANS,
  breathe,
  clamp01,
  defineFilm,
  drift,
  easeOutBack,
  seg,
  SPRING,
  springTo,
  useFilm,
  type BuildManifestContext,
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

const VerdictCard: React.FC<{
  title: string;
  years: string;
  x: number;
  y: number;
  width: number;
  height: number;
  highlight?: boolean;
  crossed?: boolean;
  tilt?: number;
  startFrame?: number;
  seed?: number;
}> = ({title, years, x, y, width, height, highlight = false, crossed = false, tilt = 0, startFrame, seed = 11}) => {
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
          ? `linear-gradient(148deg, ${colors.accent} 62%, ${colors.counter} 100%)`
          : `linear-gradient(155deg, ${colors.light} 70%, ${colors.counter} 135%)`,
        color: colors.ink,
        border: `8px solid ${colors.ink}`,
        boxShadow: `-13px 13px 0 ${highlight ? colors.counter : colors.ink}`,
        clipPath: 'polygon(3% 0, 100% 0, 97% 100%, 0 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Dynamic halftone corner band + comic diagonal border accent */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          color: colors.ink,
          opacity: highlight ? 0.18 : 0.24,
          backgroundImage: SCREENTONE,
          backgroundSize: '8px 8px',
          clipPath: 'polygon(0 60%, 100% 34%, 100% 100%, 0 100%)',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '100%',
          height: 18,
          background: highlight ? colors.ink : colors.field,
        }}
      />
      <div style={{fontFamily: FONT_SANS, fontSize: 44, fontWeight: 900, position: 'relative', marginTop: 8}}>{title}</div>
      <div
        style={{
          fontFamily: FONT_SANS,
          fontSize: 108,
          fontWeight: 900,
          lineHeight: 1.04,
          marginTop: 10,
          color: highlight ? colors.ink : colors.field,
          textShadow: `-4px 4px 0 ${highlight ? colors.light : colors.accent}`,
          position: 'relative',
        }}
      >
        {years}
      </div>
      {crossed && (
        <svg width={width} height={height} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <line x1={18} y1={18} x2={width - 18} y2={height - 18} stroke={colors.counter} strokeWidth={18} strokeLinecap="round" />
          <line x1={width - 18} y1={18} x2={18} y2={height - 18} stroke={colors.ink} strokeWidth={10} strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
};

const InterrogationChairGraphic: React.FC = () => {
  const colors = useMangaPalette();
  return (
    <svg width={360} height={540} viewBox="0 0 360 540" aria-hidden="true" style={{position: 'absolute', left: 780, top: 150}}>
      {/* Overhead interrogation cone light */}
      <polygon points="180,10 30,520 330,520" fill={colors.accent} fillOpacity={0.28} />
      <rect x={140} y={0} width={80} height={24} fill={colors.ink} />
      <polygon points="122,24 238,24 260,54 100,54" fill={colors.ink} stroke={colors.light} strokeWidth={4} />
      {/* Stark metal chair silhouette */}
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

const JojoStageContent: React.FC<{plan: ReturnType<typeof buildPlan>}> = ({plan}) => {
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

  return (
    <>
      {/* BEAT 01: Interrogation Clash & Separate Rooms */}
      {frame <= plan.b1.to && (
        <OnomatopoeiaSlam
          text="背叛?!"
          x={650}
          y={112}
          size={134}
          tilt={-9}
          startFrame={plan.mLonger - 4}
          toFrame={plan.b1.to}
        >
          <SpeedlineBurst x={960} y={425} strength={0.86} startFrame={1} toFrame={plan.b1.to} />
          <MenacingAura startFrame={10} toFrame={plan.b1.to} glyph="ゴ" />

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
                {/* Heavy diagonal black wall separating the two rooms */}
                <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', inset: 0}}>
                  <polygon points="920,0 1005,0 955,910 870,910" fill={colors.ink} />
                  <line x1={962} y1={0} x2={912} y2={910} stroke={colors.light} strokeWidth={6} strokeDasharray="24 18" />
                </svg>
                <VerdictCard title="判决书 A" years="?" x={240} y={240} width={500} height={410} tilt={-4} startFrame={plan.mSplit - 6} seed={1} />
                <VerdictCard title="判决书 B" years="?" x={1175} y={240} width={500} height={410} highlight tilt={4} startFrame={plan.mSplit - 2} seed={2} />
              </div>
            }
          />

          {frame >= plan.mSplit - 4 && (
            <MangaBanner text="隔离审问 · 仅此一次" x={555} y={745} width={810} size={50} accent startFrame={plan.mSplit - 4} />
          )}
        </OnomatopoeiaSlam>
      )}

      {/* BEAT 02: Case 1 — Partner Stays Silent (1yr -> 0yr vs 5yr) with Diagonal Wipe from B01 */}
      {frame >= plan.b2.from && frame <= plan.b2.to && (
        <OnomatopoeiaSlam
          text="0年释放!"
          x={965}
          y={104}
          size={122}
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
                <MenacingAura startFrame={plan.b2.from} toFrame={plan.mWalkFree} glyph="咚" />

                {/* Left panel: Cropped tight close-up of taped-silent partner */}
                <MangaAssetFrame x={65} y={120} width={720} height={600} facing="right"
                  zoom={1.36} panX={-34} panY={36} tiltDeg={-2.8} posePhase={0.9} />
                <svg width={720} height={600} aria-hidden="true" style={{position: 'absolute', left: 65, top: 120, pointerEvents: 'none'}}>
                  <path d="M405 265 L575 335 M575 265 L405 335" stroke={colors.accent} strokeWidth={24} strokeLinecap="square" />
                  <path d="M405 265 L575 335 M575 265 L405 335" stroke={colors.ink} strokeWidth={6} strokeLinecap="square" />
                </svg>
                <MangaBanner text="假设：对方闭嘴" x={110} y={748} width={630} size={48} startFrame={plan.b2.from + 4} />

                {/* Right panel tear: 1yr/1yr -> 0yr / 5yr */}
                <DiagonalPanelTear
                  x={820}
                  y={105}
                  width={1040}
                  height={635}
                  startFrame={plan.mWalkFree - 8}
                  endFrame={plan.mWalkFree + 14}
                  first={
                    <div style={{position: 'absolute', inset: 0}}>
                      <VerdictCard title="你闭嘴" years="1年" x={75} y={145} width={410} height={390} tilt={-3} startFrame={plan.b2.from + 8} seed={3} />
                      <VerdictCard title="他闭嘴" years="1年" x={545} y={145} width={410} height={390} tilt={3} startFrame={plan.b2.from + 12} seed={4} />
                    </div>
                  }
                  second={
                    <div style={{position: 'absolute', inset: 0}}>
                      <VerdictCard title="你开口" years="0年" x={75} y={155} width={425} height={405} highlight tilt={-4} startFrame={plan.mWalkFree - 6} seed={5} />
                      <VerdictCard title="他闭嘴" years="5年" x={555} y={155} width={410} height={405} crossed tilt={4} startFrame={plan.mWalkFree - 2} seed={6} />
                    </div>
                  }
                />

                {frame >= plan.mOneYr && (
                  <MangaBanner text="沉默 1年 → 开口 0年" x={910} y={748} width={860} size={50} accent startFrame={plan.mOneYr} />
                )}
              </div>
            }
          />
        </OnomatopoeiaSlam>
      )}

      {/* BEAT 03: Case 2 — Partner Betrays (5yr vs 3yr) & Mirrored Inverted Confrontation */}
      {frame >= plan.b3.from && frame <= plan.b3.to && (
        <OnomatopoeiaSlam
          text="3年胜5年!"
          x={820}
          y={102}
          size={118}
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
                <VerdictCard title="你开口" years="0年" x={895} y={245} width={425} height={405} highlight tilt={-4} seed={5} />
                <VerdictCard title="他闭嘴" years="5年" x={1375} y={245} width={410} height={405} crossed tilt={4} seed={6} />
              </div>
            }
            second={
              <div style={{position: 'absolute', inset: 0}}>
                {stageBgBackdrop('#8f163f', '#35ead1', colors.ink)}
                <SpeedlineBurst x={1150} y={445} strength={0.88} startFrame={plan.b3.from + 6} toFrame={plan.b3.to} />
                <MenacingAura startFrame={plan.b3.from + 8} toFrame={plan.b3.to} glyph="咚" />

                {/* Left mirrored & inverted close-up bust accusing across */}
                <MangaAssetFrame x={55} y={120} width={660} height={585} facing="left"
                  zoom={1.44} panX={38} panY={16} tiltDeg={2.6} invert posePhase={2.4} />
                <svg width={660} height={585} aria-hidden="true" style={{position: 'absolute', left: 55, top: 120, pointerEvents: 'none'}}>
                  <polygon points="30,65 205,120 115,175 265,245 70,225 140,150" fill={colors.accent} stroke={colors.ink} strokeWidth={7} />
                </svg>

                {/* Clash cards: 5yr vs 3yr */}
                <VerdictCard
                  title="你闭嘴"
                  years="5年"
                  x={785}
                  y={250}
                  width={435}
                  height={415}
                  crossed={frame >= plan.mThree - 4}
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
                  highlight={frame >= plan.mThree - 4}
                  tilt={3}
                  startFrame={plan.mThree - 6}
                  seed={8}
                />

                {/* Same-book mirror flash bar */}
                {frame >= plan.mSameBook - 24 && (
                  <MangaBanner text="隔壁也在算同一本账" x={990} y={745} width={810} size={48} startFrame={plan.mSameBook - 24} />
                )}
                {frame >= plan.mTalk && (
                  <MangaBanner text="对方开口：5年 → 3年" x={85} y={745} width={820} size={48} accent startFrame={plan.mTalk} />
                )}
              </div>
            }
          />
        </OnomatopoeiaSlam>
      )}

      {/* BEAT 04: 2x2 Payoff Matrix + ColorInvertFreeze + Nash Equilibrium (Seamless Diagonal Wipe from B03!) */}
      {frame >= plan.b4.from && frame <= plan.b4.to && (
        <OnomatopoeiaSlam
          text="纳什均衡!"
          x={570}
          y={50}
          size={128}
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
                <VerdictCard title="你闭嘴" years="5年" x={785} y={250} width={435} height={415} crossed tilt={-4} seed={7} />
                <VerdictCard title="你也开口" years="3年" x={1295} y={240} width={460} height={430} highlight tilt={3} seed={8} />
              </div>
            }
            second={
              <div style={{position: 'absolute', inset: 0}}>
                {stageBgBackdrop('#4c1d95', '#ec4899', colors.ink)}
                <SpeedlineBurst x={1255} y={585} strength={0.92} startFrame={plan.b4.from + 4} toFrame={plan.b4.to} />
                <MenacingAura startFrame={plan.b4.from} toFrame={plan.b4.to} glyph="ゴ" />

                {/* 2x2 Tilted Inked Manga Matrix (NO flat white PPT boxes!) */}
                <div style={{position: 'absolute', left: 260, top: 185, width: 1400, height: 570}}>
                  {/* Top-left: 1yr / 1yr */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      width: 675,
                      height: 268,
                      transform: `rotate(-1.2deg) scale(${springTo(frame, plan.b4.from + 4, 0.8, 1.0, SPRING.bouncy).toFixed(4)})`,
                      background: `linear-gradient(148deg, ${colors.light} 72%, ${colors.counter} 135%)`,
                      border: `9px solid ${colors.ink}`,
                      boxShadow: `-10px 10px 0 ${colors.ink}`,
                      clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: colors.ink,
                      fontFamily: FONT_SANS,
                      overflow: 'hidden',
                    }}
                  >
                    <div aria-hidden="true" style={{position: 'absolute', inset: 0, color: colors.ink, opacity: 0.16,
                      backgroundImage: SCREENTONE, backgroundSize: '8px 8px', clipPath: 'polygon(0 65%, 100% 42%, 100% 100%, 0 100%)'}} />
                    <div style={{fontSize: 44, fontWeight: 900, position: 'relative'}}>同沉默</div>
                    <div style={{fontSize: 72, fontWeight: 900, color: colors.field, position: 'relative'}}>1年 / 1年</div>
                  </div>

                  {/* Top-right: 0yr / 5yr */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 715,
                      top: 0,
                      width: 685,
                      height: 268,
                      transform: `rotate(1.2deg) scale(${springTo(frame, plan.b4.from + 8, 0.8, 1.0, SPRING.bouncy).toFixed(4)})`,
                      background: `linear-gradient(155deg, ${colors.light} 70%, ${colors.field} 150%)`,
                      border: `9px solid ${colors.ink}`,
                      boxShadow: `-10px 10px 0 ${colors.ink}`,
                      clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: colors.ink,
                      fontFamily: FONT_SANS,
                      overflow: 'hidden',
                    }}
                  >
                    <div aria-hidden="true" style={{position: 'absolute', inset: 0, color: colors.ink, opacity: 0.16,
                      backgroundImage: SCREENTONE, backgroundSize: '8px 8px', clipPath: 'polygon(0 65%, 100% 42%, 100% 100%, 0 100%)'}} />
                    <div style={{fontSize: 44, fontWeight: 900, position: 'relative'}}>单方开口</div>
                    <div style={{fontSize: 72, fontWeight: 900, position: 'relative'}}>0年 / 5年</div>
                  </div>

                  {/* Bottom-left: 5yr / 0yr (Target of deviation warning!) */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 298,
                      width: 675,
                      height: 272,
                      transform: `rotate(1.0deg) scale(${springTo(frame, plan.b4.from + 12, 0.8, 1.0, SPRING.bouncy).toFixed(4)})`,
                      background: frame >= plan.mThreeToFive - 6
                        ? `linear-gradient(150deg, ${colors.counter} 75%, ${colors.ink} 150%)`
                        : `linear-gradient(150deg, ${colors.light} 72%, ${colors.counter} 130%)`,
                      border: `9px solid ${colors.ink}`,
                      boxShadow: `-10px 10px 0 ${colors.ink}`,
                      clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: colors.ink,
                      fontFamily: FONT_SANS,
                      overflow: 'hidden',
                    }}
                  >
                    <div aria-hidden="true" style={{position: 'absolute', inset: 0, color: colors.ink, opacity: 0.2,
                      backgroundImage: SCREENTONE, backgroundSize: '8px 8px', clipPath: 'polygon(0 58%, 100% 34%, 100% 100%, 0 100%)'}} />
                    <div style={{fontSize: 44, fontWeight: 900, position: 'relative'}}>单独改口 → 吃亏</div>
                    <div style={{fontSize: 78, fontWeight: 900, position: 'relative'}}>5年 / 0年</div>
                  </div>

                  {/* Bottom-right: 3yr / 3yr NASH LOCK */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 715,
                      top: 298,
                      width: 685,
                      height: 272,
                      background: `linear-gradient(146deg, ${colors.accent} 65%, ${colors.counter} 120%)`,
                      border: `11px solid ${colors.ink}`,
                      boxShadow: `-13px 13px 0 ${colors.counter}`,
                      clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0 100%)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: colors.ink,
                      fontFamily: FONT_SANS,
                      transform: `rotate(-1.4deg) scale(${(breathe(41, frame, 0.03, 1.35) * springTo(frame, plan.b4.from + 14, 0.82, 1.0, SPRING.bouncy)).toFixed(4)})`,
                      overflow: 'hidden',
                    }}
                  >
                    <div aria-hidden="true" style={{position: 'absolute', inset: 0, color: colors.ink, opacity: 0.16,
                      backgroundImage: SCREENTONE, backgroundSize: '8px 8px', clipPath: 'polygon(0 58%, 100% 34%, 100% 100%, 0 100%)'}} />
                    <div style={{fontSize: 44, fontWeight: 900, position: 'relative'}}>双双开口 · 死锁</div>
                    <div style={{fontSize: 84, fontWeight: 900, position: 'relative'}}>3年 / 3年</div>
                  </div>

                  {/* Rejection deviation arrow from (3,3) -> (5,0) */}
                  {devP > 0 && (
                    <svg width={1400} height={570} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
                      <path
                        d={`M 755 435 H ${755 - 220 * devP}`}
                        stroke={colors.ink}
                        strokeWidth={22}
                        strokeLinecap="round"
                      />
                      <path
                        d={`M 755 435 H ${755 - 220 * devP}`}
                        stroke={colors.light}
                        strokeWidth={8}
                        strokeLinecap="round"
                      />
                      <polygon
                        points={`${755 - 220 * devP - 24},435 ${755 - 220 * devP + 18},406 ${755 - 220 * devP + 18},464`}
                        fill={colors.ink}
                      />
                    </svg>
                  )}
                </div>

                {frame >= plan.mBothTalk && (
                  <MangaBanner text="双双开口 3年 · 独改必变 5年" x={300} y={778} width={1320} size={48} accent startFrame={plan.mBothTalk} />
                )}
              </div>
            }
          />
        </OnomatopoeiaSlam>
      )}

      {/* BEAT 05: 1-Year Regret vs Open Door of Repeated Games */}
      {frame >= plan.b5.from && (
        <OnomatopoeiaSlam
          text="下一回!"
          x={685}
          y={76}
          size={132}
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
                <SpeedlineBurst x={960} y={445} strength={0.85} startFrame={plan.b5.from} toFrame={plan.b5.from + 16} />
                <VerdictCard title="双双开口 · 死锁" years="3年" x={420} y={205} width={500} height={445} highlight tilt={-3} seed={9} />
                <VerdictCard title="双双开口 · 死锁" years="3年" x={1000} y={205} width={500} height={445} highlight tilt={3} seed={10} />
              </div>
            }
            second={
              <div style={{position: 'absolute', inset: 0}}>
                {stageBgBackdrop(frame >= plan.mNextTime - 6 ? '#8f163f' : '#173d82', frame >= plan.mNextTime - 6 ? '#35ead1' : '#ec4899', colors.ink)}
                <SpeedlineBurst x={960} y={445} strength={0.9} startFrame={plan.b5.from + 8} toFrame={plan.b5.to} />
                <MenacingAura startFrame={plan.b5.from + 10} toFrame={plan.b5.to} glyph="ゴ" />

                {/* Left: Cooperative ideal (1yr / 1yr) */}
                <VerdictCard title="同时闭嘴" years="1年" x={120} y={205} width={455} height={445} highlight tilt={-3 + Math.sin((frame - plan.b5.from) * 0.14) * 1.4} startFrame={plan.b5.from + 10} seed={12} />

                {/* Right: One-shot deadlock vs repeating chain */}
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

                {/* Center heavy interrogation door swinging open onto future rounds */}
                <svg width={680} height={580} viewBox="0 0 680 580" aria-hidden="true" style={{position: 'absolute', left: 620, top: 155}}>
                  {/* Radiant golden opening behind door */}
                  <rect x={165} y={40} width={350} height={470} fill={colors.accent} stroke={colors.ink} strokeWidth={12} />
                  {/* Cascading future rounds visible inside doorway */}
                  {doorP > 0.15 && [0, 1, 2].map((idx) => {
                    const rawS = seg(frame, plan.mNextTime - 4 + idx * 9, plan.mNextTime + 16 + idx * 9);
                    const s = 0.72 * rawS + 0.28 * EASE.standard(rawS);
                    return (
                      <rect
                        key={idx}
                        x={210 + idx * 32}
                        y={110 + idx * 54}
                        width={220 * s}
                        height={110}
                        fill={idx % 2 === 0 ? colors.light : colors.counter}
                        stroke={colors.ink}
                        strokeWidth={7}
                        opacity={s}
                      />
                    );
                  })}
                  {/* Swinging steel door leaf (with pre-swing creak pulse) */}
                  {(() => {
                    const preCrack = doorP > 0 ? doorP : 0.08 * (0.5 + 0.5 * Math.sin((frame - plan.b5.from) * 0.18));
                    return (
                      <>
                        <polygon
                          points={`165,40 ${165 + 350 * (1 - 0.72 * preCrack)},${40 + 42 * preCrack} ${165 + 350 * (1 - 0.72 * preCrack)},${510 - 38 * preCrack} 165,510`}
                          fill={colors.field}
                          stroke={colors.ink}
                          strokeWidth={12}
                        />
                        <circle
                          cx={165 + 295 * (1 - 0.72 * preCrack)}
                          cy={285}
                          r={14}
                          fill={colors.light}
                          stroke={colors.ink}
                          strokeWidth={5}
                        />
                      </>
                    );
                  })()}
                </svg>

                {frame < plan.mNextTime - 12 ? (
                  <MangaBanner text="同沉默各1年 · 单局难守约" x={355} y={762} width={1210} size={50} startFrame={plan.b5.from + 12} />
                ) : (
                  <MangaBanner text="下回再见 · 合作重开" x={450} y={762} width={1020} size={52} accent startFrame={plan.mNextTime - 12} />
                )}
              </div>
            }
          />
        </OnomatopoeiaSlam>
      )}
    </>
  );
};

const JojoDemoScene: React.FC = () => {
  const {time} = useFilm();
  const plan = React.useMemo(() => buildPlan(time), [time]);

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
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <ColorInvertFreeze startFrame={plan.freezeStart} endFrame={plan.freezeEnd} zoom={1.14} focus={[0.66, 0.62]}>
        <MangaPageStage paletteCuts={paletteCuts}>
          <JojoStageContent plan={plan} />
        </MangaPageStage>
      </ColorInvertFreeze>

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

function buildManifest({time, manifest}: BuildManifestContext) {
  const plan = buildPlan(time);

  // Colossal OnomatopoeiaSlam texts (each emits manga_slam + verified reading window)
  emitJojoTextEvents(manifest, {
    id: 'b1-slam',
    text: '背叛?!',
    startFrame: plan.mLonger - 4,
    toFrame: plan.b1.to,
    fontSize: 134,
    box: [610, 82, 1180, 275],
  });
  emitJojoTextEvents(manifest, {
    id: 'b2-slam',
    text: '0年释放!',
    startFrame: plan.mWalkFree - 4,
    toFrame: plan.b2.to,
    fontSize: 122,
    box: [925, 76, 1620, 265],
    pan: 0.25,
  });
  emitJojoTextEvents(manifest, {
    id: 'b3-slam',
    text: '3年胜5年!',
    startFrame: plan.mThree - 6,
    toFrame: plan.b3.to,
    fontSize: 118,
    box: [790, 74, 1580, 260],
    pan: 0.2,
  });
  emitJojoTextEvents(manifest, {
    id: 'b4-slam',
    text: '纳什均衡!',
    startFrame: plan.mNoOne - 12,
    toFrame: plan.b4.to,
    fontSize: 128,
    box: [530, 32, 1340, 225],
  });
  emitJojoTextEvents(manifest, {
    id: 'b5-slam',
    text: '下一回!',
    startFrame: plan.mNextTime - 10,
    toFrame: plan.b5.to,
    fontSize: 132,
    box: [650, 56, 1290, 245],
  });

  // Crisp manga info banners (sound: 'none', fontSize >= 48, strictly inside [20, 20, 1900, 890])
  emitJojoTextEvents(manifest, {
    id: 'b1-banner',
    text: '隔离审问 · 仅此一次',
    startFrame: plan.mSplit - 4,
    toFrame: plan.b1.to,
    impactFrames: 4,
    fontSize: 50,
    box: [555, 745, 1365, 825],
    sound: 'none',
  });
  emitJojoTextEvents(manifest, {
    id: 'b2-left',
    text: '假设：对方闭嘴',
    startFrame: plan.b2.from + 4,
    toFrame: plan.b2.to,
    impactFrames: 4,
    fontSize: 48,
    box: [110, 748, 740, 826],
    sound: 'none',
  });
  emitJojoTextEvents(manifest, {
    id: 'b2-tally',
    text: '沉默 1年 → 开口 0年',
    startFrame: plan.mOneYr,
    toFrame: plan.b2.to,
    impactFrames: 4,
    fontSize: 50,
    box: [910, 748, 1770, 826],
    sound: 'none',
  });
  emitJojoTextEvents(manifest, {
    id: 'b3-tally',
    text: '对方开口：5年 → 3年',
    startFrame: plan.mTalk,
    toFrame: plan.b3.to,
    impactFrames: 4,
    fontSize: 48,
    box: [85, 745, 905, 825],
    sound: 'none',
  });
  emitJojoTextEvents(manifest, {
    id: 'b4-lock',
    text: '双双开口 3年 · 独改必变 5年',
    startFrame: plan.mBothTalk,
    toFrame: plan.b4.to,
    impactFrames: 4,
    fontSize: 48,
    box: [300, 778, 1620, 856],
    sound: 'none',
  });
  emitJojoTextEvents(manifest, {
    id: 'b5-regret',
    text: '同沉默各1年 · 单局难守约',
    startFrame: plan.b5.from + 12,
    toFrame: plan.mNextTime - 13,
    impactFrames: 4,
    fontSize: 50,
    box: [355, 762, 1565, 840],
    sound: 'none',
  });
  emitJojoTextEvents(manifest, {
    id: 'b5-open',
    text: '下回再见 · 合作重开',
    startFrame: plan.mNextTime - 12,
    toFrame: plan.b5.to,
    impactFrames: 4,
    fontSize: 52,
    box: [450, 762, 1470, 840],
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
