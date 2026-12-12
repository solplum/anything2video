import React from 'react';
import {
  defineFilm,
  FONT_MONO,
  FONT_SANS,
  seg,
  useFilm,
  type BuildManifestContext,
  type LiveStatHudSpec,
  type MilestoneCardSpec,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  type CameraShakeSpec,
  collectFootstepFrames,
  type DramaKey,
  evalDramaPose,
  evalPageFlip,
  evalStatSeries,
  evalStrikeAction,
  evaluateShotTrack,
  evalWalkCycle,
  evalWritingMotion,
  getNarrativeZones,
  type PageFlipSpec,
  registerBriefingText,
  registerMilestoneText,
  registerNarrativeText,
  registerStatHudText,
  StoryBriefingBar,
  type BriefingBarSpec,
  type StoryShot,
  type StrikeSpec,
  type WalkSpec,
  type WritingSpec,
} from '../../core/narrative';
import {
  emitLifeSimEvents,
  PixelLifeMontageStage,
  PixelNewspaperProp,
  PixelScoreboardProp,
  PixelSubtitles,
  SystemLifeHud,
  type LifeMontagePreset,
} from '../../styles/pixel-rpg';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "每天强万分之一：系统流复利人生",
  "title": "每天强万分之一的人生面板",
  "mood": "upbeat",
  "sources": [
    {"id": "src-px", "title": "复利成长推演公式", "url": "https://anything2video.example.org/sim/compound-power"}
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "系统面板觉醒但基数极微",
      "sourceIds": ["src-px"],
      "visual": "Bayer 抖动卧室灯影，左上 HUD 显示 18岁 力量 ×1.000。",
      "narration": [
        "如果每天只比昨天强万分之一，十年后能彻底改写命运吗？",
        "十八岁开启人生面板那天，所有人都在嘲笑这行微弱小数点。"
      ]
    },
    {
      "id": "B02",
      "intent": "城市夜跑积累至二十五岁突破",
      "sourceIds": ["src-px"],
      "visual": "切换到城市夜跑像素道路，倍率滚涨至 ×1.440，里程碑卡弹出。",
      "narration": [
        "第一年几乎看不出变化，直到第五年悄悄跨过一点四倍。",
        "复利曲线从来不在开头爆发，它只惩罚半途而废的人。"
      ]
    },
    {
      "id": "B03",
      "intent": "三十岁赛场举重破世界纪录",
      "sourceIds": ["src-px"],
      "visual": "切入赛场双灯柱与举重台，记分牌刷新 PWR ×2.989，体育日报号外弹入。",
      "narration": [
        "三十岁站在决赛双灯柱下，力量倍率定格在二点九八九。",
        "体育日报连夜加印号外，昔日普通人举起了全新世界纪录。"
      ]
    },
    {
      "id": "B04",
      "intent": "登顶巅峰日出完成人生跃迁",
      "sourceIds": ["src-px"],
      "visual": "切换巅峰日出像素山脊，倍率冲破 ×12.870。",
      "narration": [
        "当积累突破十倍门槛，眼前的群峰只剩下最后一步跨越。",
        "那些看似不起眼的万分之一，最终改写了整张人生面板。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1020,
  "sentences": [
    {
      "id": "S01",
      "from": 27,
      "to": 139,
      "text": "如果每天只比昨天强万分之一，十年后能彻底改写命运吗？",
      "subs": [
        {
          "from": 27,
          "to": 139,
          "text": "如果每天只比昨天强万分之一，十年后能彻底改写命运吗？",
          "chars": [
            29,
            32,
            36,
            39,
            42,
            47,
            51,
            55,
            58,
            63,
            67,
            71,
            76,
            76,
            86,
            90,
            95,
            100,
            112,
            117,
            120,
            124,
            127,
            130,
            135,
            135
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 160,
      "to": 266,
      "text": "十八岁开启人生面板那天，所有人都在嘲笑这行微弱小数点。",
      "subs": [
        {
          "from": 160,
          "to": 266,
          "text": "十八岁开启人生面板那天，所有人都在嘲笑这行微弱小数点。",
          "chars": [
            161,
            166,
            170,
            173,
            178,
            181,
            184,
            188,
            191,
            195,
            199,
            199,
            212,
            217,
            220,
            222,
            225,
            229,
            233,
            237,
            241,
            244,
            249,
            252,
            257,
            260,
            260
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 291,
      "to": 390,
      "text": "第一年几乎看不出变化，直到第五年悄悄跨过一点四倍。",
      "subs": [
        {
          "from": 291,
          "to": 390,
          "text": "第一年几乎看不出变化，直到第五年悄悄跨过一点四倍。",
          "chars": [
            293,
            296,
            297,
            301,
            305,
            308,
            313,
            315,
            317,
            321,
            321,
            328,
            335,
            338,
            341,
            344,
            349,
            362,
            367,
            371,
            375,
            377,
            381,
            385,
            385
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S04",
      "from": 399,
      "to": 493,
      "text": "复利曲线从来不在开头爆发，它只惩罚半途而废的人。",
      "subs": [
        {
          "from": 399,
          "to": 493,
          "text": "复利曲线从来不在开头爆发，它只惩罚半途而废的人。",
          "chars": [
            399,
            405,
            408,
            413,
            418,
            428,
            430,
            433,
            436,
            439,
            443,
            447,
            447,
            457,
            461,
            464,
            468,
            472,
            476,
            480,
            483,
            486,
            490,
            490
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 518,
      "to": 631,
      "text": "三十岁站在决赛双灯柱下，力量倍率定格在二点九八九。",
      "subs": [
        {
          "from": 518,
          "to": 631,
          "text": "三十岁站在决赛双灯柱下，力量倍率定格在二点九八九。",
          "chars": [
            520,
            525,
            528,
            532,
            546,
            549,
            553,
            557,
            561,
            565,
            569,
            569,
            584,
            588,
            591,
            595,
            598,
            602,
            606,
            609,
            612,
            616,
            619,
            624,
            624
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S06",
      "from": 640,
      "to": 737,
      "text": "体育日报连夜加印号外，昔日普通人举起了全新世界纪录。",
      "subs": [
        {
          "from": 640,
          "to": 737,
          "text": "体育日报连夜加印号外，昔日普通人举起了全新世界纪录。",
          "chars": [
            642,
            646,
            649,
            653,
            657,
            661,
            664,
            667,
            672,
            675,
            675,
            681,
            689,
            692,
            695,
            699,
            702,
            707,
            710,
            712,
            717,
            721,
            724,
            728,
            731,
            731
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S07",
      "from": 762,
      "to": 863,
      "text": "当积累突破十倍门槛，眼前的群峰只剩下最后一步跨越。",
      "subs": [
        {
          "from": 762,
          "to": 863,
          "text": "当积累突破十倍门槛，眼前的群峰只剩下最后一步跨越。",
          "chars": [
            763,
            767,
            772,
            774,
            778,
            783,
            787,
            791,
            794,
            794,
            809,
            813,
            817,
            820,
            824,
            829,
            832,
            836,
            840,
            844,
            846,
            850,
            852,
            857,
            857
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S08",
      "from": 872,
      "to": 967,
      "text": "那些看似不起眼的万分之一，最终改写了整张人生面板。",
      "subs": [
        {
          "from": 872,
          "to": 967,
          "text": "那些看似不起眼的万分之一，最终改写了整张人生面板。",
          "chars": [
            872,
            876,
            879,
            884,
            888,
            890,
            894,
            897,
            899,
            903,
            906,
            909,
            909,
            924,
            927,
            930,
            935,
            938,
            940,
            945,
            949,
            953,
            956,
            960,
            960
          ]
        }
      ],
      "beatId": "B04"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "系统面板觉醒但基数极微",
      "from": 1,
      "to": 278,
      "sentenceStartIdx": 0,
      "sentenceCount": 2
    },
    {
      "id": "B02",
      "intent": "城市夜跑积累至二十五岁突破",
      "from": 279,
      "to": 505,
      "sentenceStartIdx": 2,
      "sentenceCount": 2
    },
    {
      "id": "B03",
      "intent": "三十岁赛场举重破世界纪录",
      "from": 506,
      "to": 749,
      "sentenceStartIdx": 4,
      "sentenceCount": 2
    },
    {
      "id": "B04",
      "intent": "登顶巅峰日出完成人生跃迁",
      "from": 750,
      "to": 1020,
      "sentenceStartIdx": 6,
      "sentenceCount": 2
    }
  ],
  "beatGrid": {
    "track": "tapis-615.mp3",
    "bpm": 117.45,
    "reliable": true,
    "beats_s": [
      0.2322,
      0.7663,
      1.2771,
      1.7647,
      2.2523,
      2.74,
      3.2276,
      3.7384,
      4.2493,
      4.7601,
      5.2941,
      5.805,
      6.2926,
      6.8034,
      7.3375,
      7.8483,
      8.3592,
      8.87,
      9.4041,
      9.9381,
      10.4722,
      10.983,
      11.5171,
      12.0279,
      12.5156,
      13.0264,
      13.5372,
      14.0481,
      14.5589,
      15.0698,
      15.5574,
      16.045,
      16.5558,
      17.0667,
      17.5775,
      18.0651,
      18.5527,
      19.0404,
      19.528,
      20.0156,
      20.5264,
      21.0141,
      21.5017,
      22.0125,
      22.5466,
      23.0806,
      23.5915,
      24.1023,
      24.5899,
      25.1008,
      25.6116,
      26.1224,
      26.6333,
      27.1441,
      27.6782,
      28.1658,
      28.6534,
      29.141,
      29.6519,
      30.1395,
      30.6271,
      31.1147,
      31.6488,
      32.1364,
      32.6473,
      33.1349,
      33.6225,
      34.1333,
      34.6442,
      35.1782,
      35.6891,
      36.2231,
      36.734,
      37.2448,
      37.7556,
      38.2433,
      38.7309,
      39.2417,
      39.7526,
      40.2634,
      40.751,
      41.2619,
      41.7727,
      42.2835,
      42.7712,
      43.282,
      43.7696,
      44.2805,
      44.7449,
      45.2325,
      45.7433,
      46.2774,
      46.8114,
      47.299,
      47.8099,
      48.3207,
      48.8316,
      49.296,
      49.7836,
      50.2944,
      50.8053,
      51.2929,
      51.8037,
      52.2913,
      52.8022,
      53.313,
      53.8006,
      54.3115,
      54.8223,
      55.3099,
      55.7976,
      56.3084,
      56.8424,
      57.3301,
      57.8409,
      58.3285,
      58.8394,
      59.3502,
      59.861,
      60.3487,
      60.8363,
      61.3471,
      61.8347,
      62.3224,
      62.8332,
      63.3208,
      63.8084,
      64.3193,
      64.8069,
      65.3177,
      65.8286,
      66.3626,
      66.8735,
      67.3843,
      67.8719,
      68.4292,
      68.94,
      69.4509,
      69.9617,
      70.4958,
      71.0298,
      71.5639,
      72.0515,
      72.5856,
      73.0732,
      73.6073,
      74.1413,
      74.6522,
      75.1398,
      75.6506,
      76.1847,
      76.7187,
      77.2296,
      77.7172,
      78.2048,
      78.7156,
      79.2729,
      79.7838,
      80.2714,
      80.8287,
      81.3395,
      81.8503,
      82.4076,
      82.9185,
      83.3829,
      83.9169,
      84.4278,
      84.9386,
      85.4494,
      85.9835,
      86.4943,
      87.0516,
      87.5392,
      88.0501,
      88.5841,
      89.1414,
      89.629,
      90.0702,
      90.5346,
      90.9526,
      91.4634,
      91.9975,
      92.5083,
      93.0191,
      93.53,
      94.064,
      94.5749,
      95.0857,
      95.643,
      96.1306,
      96.6415,
      97.1523,
      97.6863,
      98.1972,
      98.708,
      99.2189,
      99.6368,
      100.1244,
      100.6353,
      101.1229,
      101.5873,
      102.0749,
      102.5625,
      103.0502,
      103.561,
      104.0486,
      104.5595,
      105.0703,
      105.5811,
      106.092,
      106.6028,
      107.0672,
      107.578,
      108.0889,
      108.5997,
      109.1106,
      109.5982,
      110.0858,
      110.5966,
      111.1075,
      111.5951,
      112.0595,
      112.5239,
      113.0115,
      113.5224,
      114.0332,
      114.5905,
      115.1013,
      115.6122,
      116.123,
      116.6338,
      117.1215,
      117.6323,
      118.1431,
      118.6307,
      119.1416,
      119.6524,
      120.1633,
      120.6741,
      121.1617,
      121.6493,
      122.1602,
      122.6942,
      123.2051,
      123.7159,
      124.2268,
      124.7376,
      125.2717,
      125.8057,
      126.2933,
      126.8042,
      127.315,
      127.7794,
      128.267,
      128.7546,
      129.2423,
      129.7531,
      130.2407,
      130.7283,
      131.216,
      131.7268,
      132.2144,
      132.702,
      133.2129,
      133.7005,
      134.2113,
      134.7222,
      135.233,
      135.7206,
      136.2315,
      136.7191,
      137.2299,
      137.7176,
      138.2052,
      138.6928,
      139.2036,
      139.7145,
      140.2253,
      140.7361,
      141.247,
      141.7578,
      142.2454,
      142.7563,
      143.2671,
      143.778,
      144.2656,
      144.7532,
      145.264,
      145.7517,
      146.2625,
      146.7733,
      147.2842,
      147.795,
      148.3059,
      148.8167,
      149.3043,
      149.8151,
      150.326,
      150.8368,
      151.3477,
      151.8585,
      152.3693,
      152.8802
    ],
    "downbeats_s": [
      0.2322,
      2.2523,
      4.2493,
      6.2926,
      8.3592,
      10.4722,
      12.5156,
      14.5589,
      16.5558,
      18.5527,
      20.5264,
      22.5466,
      24.5899,
      26.6333,
      28.6534,
      30.6271,
      32.6473,
      34.6442,
      36.734,
      38.7309,
      40.751,
      42.7712,
      44.7449,
      46.8114,
      48.8316,
      50.8053,
      52.8022,
      54.8223,
      56.8424,
      58.8394,
      60.8363,
      62.8332,
      64.8069,
      66.8735,
      68.94,
      71.0298,
      73.0732,
      75.1398,
      77.2296,
      79.2729,
      81.3395,
      83.3829,
      85.4494,
      87.5392,
      89.629,
      91.4634,
      93.53,
      95.643,
      97.6863,
      99.6368,
      101.5873,
      103.561,
      105.5811,
      107.578,
      109.5982,
      111.5951,
      113.5224,
      115.6122,
      117.6323,
      119.6524,
      121.6493,
      123.7159,
      125.8057,
      127.7794,
      129.7531,
      131.7268,
      133.7005,
      135.7206,
      137.7176,
      139.7145,
      141.7578,
      143.778,
      145.7517,
      147.795,
      149.8151,
      151.8585
    ]
  }
};

interface PixelPlan {
  readonly b2Start: number;
  readonly b3Start: number;
  readonly b4Start: number;
  readonly endFrame: number;
  readonly shots: readonly StoryShot[];
  readonly shakes: readonly CameraShakeSpec[];
  readonly writingB1: WritingSpec;
  readonly pageFlipB1: PageFlipSpec;
  readonly dramaKeys: readonly DramaKey[];
  readonly walkB2: WalkSpec;
  readonly walkB4: WalkSpec;
  readonly liftStrikeB3: StrikeSpec;
  readonly hudSpec: Extract<LiveStatHudSpec, {variant: 'single-ticker'}>;
  readonly milestoneB2: MilestoneCardSpec;
  readonly briefingB4: BriefingBarSpec;
}

function buildPlan(time: BuildManifestContext['time']): PixelPlan {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const endFrame = time.totalFrames;

  const b2Start = Math.max(b1.to + 8, b2.from - 14);
  const b3Start = Math.max(b2.to + 8, b3.from - 14);
  const b4Start = Math.max(b3.to + 8, b4.from - 14);

  const b1End = b2Start - 1;
  const b2End = b3Start - 1;
  const b3End = b4Start - 1;
  const b1Span = Math.max(40, b1End - 1);
  const b2Span = Math.max(40, b2End - b2Start + 1);
  const b3Span = Math.max(40, b3End - b3Start + 1);
  const b4Span = Math.max(40, endFrame - b4Start + 1);

  const pageFlipStart = Math.min(b1End - 30, Math.max(44, Math.round(b1Span * 0.62)));
  const s1End = Math.max(30, pageFlipStart - 16);
  const s3End = Math.min(b2End - 22, b2Start + Math.max(24, Math.round(b2Span * 0.54)));

  const liftApproach = b3Start;
  const liftWindup = Math.min(b3End - 28, liftApproach + Math.max(10, Math.round(b3Span * 0.16)));
  const liftDrive = Math.min(b3End - 18, liftWindup + Math.max(8, Math.round(b3Span * 0.14)));
  const liftImpact = Math.min(b3End - 10, liftDrive + 8);
  const liftRecover = Math.max(liftImpact + 8, b3End);
  const s5End = Math.min(b3End - 20, Math.max(liftDrive - 4, b3Start + Math.round(b3Span * 0.42)));

  const summitWalkEnd = Math.min(endFrame - 40, b4Start + Math.max(24, Math.round(b4Span * 0.48)));
  const s7End = Math.min(endFrame - 24, Math.max(b4Start + 20, summitWalkEnd));

  const shots: StoryShot[] = [
    {
      id: 'px-s1-bedroom-desk',
      fromFrame: 1,
      toFrame: s1End,
      scale: 'medium',
      cx: 860,
      cy: 620,
      zoom: 1.35,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.72, toCx: 940, toCy: 660},
    },
    {
      id: 'px-s2-cu-pageflip',
      fromFrame: s1End + 1,
      toFrame: b1End,
      scale: 'close-up',
      cx: 960,
      cy: 680,
      zoom: 1.85,
      cutMode: 'cut',
      motion: {kind: 'pull', toZoom: 1.25, toCx: 960, toCy: 560},
    },
    {
      id: 'px-s3-night-run',
      fromFrame: b2Start,
      toFrame: s3End,
      scale: 'wide',
      cx: 840,
      cy: 620,
      zoom: 1.25,
      cutMode: 'cut',
      motion: {kind: 'track', toCx: 1080, toCy: 620, toZoom: 1.35},
    },
    {
      id: 'px-s4-puddle-push',
      fromFrame: s3End + 1,
      toFrame: b2End,
      scale: 'medium',
      cx: 1080,
      cy: 640,
      zoom: 1.45,
      cutMode: 'ease',
      transitionFrames: 12,
      motion: {kind: 'track', toCx: 1200, toCy: 610, toZoom: 1.15},
    },
    {
      id: 'px-s5-stadium-prep',
      fromFrame: b3Start,
      toFrame: s5End,
      scale: 'medium',
      cx: 960,
      cy: 560,
      zoom: 1.18,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.36, toCx: 960, toCy: 515},
    },
    {
      id: 'px-s6-cu-lockout',
      fromFrame: s5End + 1,
      toFrame: b3End,
      scale: 'close-up',
      cx: 960,
      cy: 515,
      zoom: 1.36,
      cutMode: 'cut',
      motion: {kind: 'pull', toZoom: 1.05, toCx: 960, toCy: 530},
    },
    {
      id: 'px-s7-summit-climb',
      fromFrame: b4Start,
      toFrame: s7End,
      scale: 'medium',
      cx: 920,
      cy: 580,
      zoom: 1.38,
      cutMode: 'cut',
      motion: {kind: 'track', toCx: 1120, toCy: 500, toZoom: 1.24},
    },
    {
      id: 'px-s8-sunrise-reveal',
      fromFrame: s7End + 1,
      toFrame: endFrame,
      scale: 'extreme-wide',
      cx: 1120,
      cy: 500,
      zoom: 1.24,
      cutMode: 'ease',
      transitionFrames: 16,
      motion: {kind: 'pull', toZoom: 1.0, toCx: 960, toCy: 540},
    },
  ];

  const shakes: CameraShakeSpec[] = [
    {impactFrame: liftImpact, durationFrames: 12, ampX: 18, ampY: 16, rotDeg: 0, seed: 'px-lift-lockout'},
  ];

  const writingB1: WritingSpec = {
    fromFrame: 20,
    toFrame: pageFlipStart - 6,
    lines: 3,
    lineWidth: 80,
    lineHeight: 24,
    pauseFrames: 4,
  };

  const pageFlipB1: PageFlipSpec = {
    startFrame: pageFlipStart,
    durationFrames: 24,
    pageWidth: 96,
    pageHeight: 120,
  };

  const dramaKeys: DramaKey[] = [
    {frame: 1, expression: 'focused', headPitchDeg: 10},
    {frame: pageFlipStart + 12, expression: 'resolved', headPitchDeg: -4, transitionFrames: 14},
    {frame: b4Start, expression: 'weary', headPitchDeg: 6, transitionFrames: 12},
    {frame: summitWalkEnd, expression: 'warm', headPitchDeg: -12, transitionFrames: 18},
  ];

  const walkB2: WalkSpec = {
    fromFrame: b2Start,
    toFrame: b2End,
    fromX: 460,
    toX: 1520,
    stepFrames: 16,
    strideAmp: 28,
    bounceAmp: 8,
    leanDeg: 9,
    facing: 1,
    footReachPx: 26,
    ease: 'linear',
  };

  const liftStrikeB3: StrikeSpec = {
    approachFromFrame: liftApproach,
    windupFrame: liftWindup,
    slashFrame: liftDrive,
    impactFrame: liftImpact,
    recoverEndFrame: liftRecover,
    hitStopFrames: 3,
    startX: 960,
    strikeX: 960,
    facing: 1,
    arcStartDeg: -145,
    arcEndDeg: -285,
    seed: 'px-barbell-lift',
  };

  const walkB4: WalkSpec = {
    fromFrame: b4Start,
    toFrame: summitWalkEnd,
    fromX: 640,
    toX: 1184,
    stepFrames: 18,
    strideAmp: 22,
    bounceAmp: 7,
    leanDeg: 7,
    facing: 1,
    footReachPx: 20,
    ease: 'decel',
  };

  const hudSpec: Extract<LiveStatHudSpec, {variant: 'single-ticker'}> = {
    variant: 'single-ticker',
    id: 'px-lifesim-hud',
    fromFrame: 24,
    toFrame: endFrame - 12,
    stripeColor: '#E09838',
    entries: [
      {
        label: '年龄',
        suffix: '岁',
        decimals: 0,
        mode: 'step',
        keys: [
          {frame: 24, value: 18},
          {frame: b2Start, value: 25},
          {frame: b3Start, value: 30},
          {frame: b4Start, value: 38},
        ],
      },
      {
        label: '力量倍率',
        prefix: '×',
        decimals: 3,
        mode: 'exp',
        accent: true,
        keys: [
          {frame: 24, value: 1.0},
          {frame: b2Start, value: 1.44},
          {frame: b3Start, value: 2.35},
          {frame: liftImpact, value: 2.989},
          {frame: liftImpact + 6, value: 2.989},
          {frame: b4Start, value: 3.12},
          {frame: endFrame - 24, value: 12.87},
        ],
      },
    ],
  };

  const milestoneB2: MilestoneCardSpec = {
    id: 'px-mile-b2',
    fromFrame: b2Start + 2,
    toFrame: b3Start - 6,
    headline: '复利突破',
    badge: 'Y05',
    rightValue: '×1.440',
    subtitle: '越过复利拐点',
    variant: 'system-toast',
    accentColor: '#F5C469',
  };

  const briefingB4: BriefingBarSpec = {
    id: 'px-brief-b4',
    headline: '终局目标 ×12.870',
    subline: '改写全部人生面板',
    fromFrame: b4Start + 4,
    toFrame: endFrame - 10,
    placement: 'mid-left',
    variant: 'system-alert',
    accentColor: '#6BE4A8',
  };

  return {
    b2Start,
    b3Start,
    b4Start,
    endFrame,
    shots,
    shakes,
    writingB1,
    pageFlipB1,
    dramaKeys,
    walkB2,
    walkB4,
    liftStrikeB3,
    hudSpec,
    milestoneB2,
    briefingB4,
  };
}

function buildManifest({manifest, time, width, height}: BuildManifestContext): void {
  const plan = buildPlan(time);
  manifest.shotStarts(...plan.shots.map((shot) => shot.fromFrame));
  const zones = getNarrativeZones(width, height);

  registerStatHudText(manifest, plan.hudSpec, zones);
  registerMilestoneText(manifest, plan.milestoneB2, zones);
  registerBriefingText(manifest, plan.briefingB4, zones);
  registerNarrativeText(manifest, {
    id: 'px-news-b3',
    text: '世界体坛新星震撼举重台 PWR ×2.989',
    fromFrame: plan.b3Start + 10,
    writeEndFrame: plan.b3Start + 22,
    toFrame: plan.b4Start - 10,
    fontSize: 42,
    box: [1200, 300, 1850, 620],
    width,
    safeBottom: zones.stage[3],
  });

  emitLifeSimEvents(manifest, [
    {type: 'chip_confirm', frame: 27, gain: 0.6},
    {type: 'page_flip', frame: plan.pageFlipB1.startFrame, gain: 0.64, pan: 0},
    ...collectFootstepFrames(plan.walkB2).map((s) => ({
      type: 'puddle_step' as const,
      frame: s.frame,
      gain: 0.42,
      pan: Math.max(-0.55, Math.min(0.55, Number(((s.x - 960) / 960).toFixed(2)))),
    })),
    {type: 'stat_breakthrough', frame: plan.b2Start + 70, gain: 0.68},
    {type: 'blade_clash', frame: plan.liftStrikeB3.impactFrame, gain: 0.72, pan: 0},
    {type: 'chip_levelup', frame: plan.b3Start + 10, gain: 0.7},
    ...collectFootstepFrames(plan.walkB4).map((s) => ({
      type: 'footstep_gravel' as const,
      frame: s.frame,
      gain: 0.36,
      pan: 0,
    })),
    {type: 'stat_breakthrough', frame: plan.b4Start + 85, gain: 0.74},
  ]);
}

const PixelLifeSimVerifyScene: React.FC = () => {
  const {frame, width, height, time} = useFilm();
  const plan = React.useMemo(() => buildPlan(time), [time]);
  const evaluated = evaluateShotTrack(frame, plan.shots, plan.shakes);

  const inB1 = frame < plan.b2Start;
  const inB2 = frame >= plan.b2Start && frame < plan.b3Start;
  const inB3 = frame >= plan.b3Start && frame < plan.b4Start;
  const inB4 = frame >= plan.b4Start;

  const preset: LifeMontagePreset = inB1
    ? 'bedroom'
    : inB2
      ? 'city-night'
      : inB3
        ? 'stadium'
        : 'summit';

  const dramaPose = evalDramaPose(frame, plan.dramaKeys, {seed: 'px-hero'});
  const writingB1 = inB1 ? evalWritingMotion(frame, plan.writingB1) : undefined;
  const pageFlipB1 = inB1 ? evalPageFlip(frame, plan.pageFlipB1) : undefined;
  const walkPose = inB2
    ? evalWalkCycle(frame, plan.walkB2)
    : inB4
      ? evalWalkCycle(frame, plan.walkB4)
      : undefined;
  const footContacts = inB2 && walkPose
    ? walkPose.footContacts.map((c) => ({x: c.contactX, ageFrames: c.ageFrames}))
    : undefined;
  const strikePose = inB3 ? evalStrikeAction(frame, plan.liftStrikeB3) : undefined;

  const powerNow = evalStatSeries(frame, plan.hudSpec.entries[1].keys, 'exp').value;

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden'}}>
      <PixelLifeMontageStage
        preset={preset}
        stepFps={10}
        camera={evaluated.camera}
        dramaPose={dramaPose}
        writingState={writingB1}
        pageFlipState={pageFlipB1}
        walkPose={walkPose}
        footstepContacts={footContacts}
        strikePose={strikePose}
        hideBackdropScoreboard={inB3}
      >
        {inB3 && (
          <>
            <PixelScoreboardProp
              title="FINALS STADIUM"
              mainValue={`PWR ×${powerNow.toFixed(3)}`}
              subtext="WORLD RECORD CHALLENGE"
            />
            <PixelNewspaperProp
              masthead="体育日报"
              tag="号外 EXTRA"
              headline="刷新世界纪录"
              deck="三十岁业余举重手登顶巅峰"
              enterFrame={plan.b3Start + 10}
            />
          </>
        )}

        {inB4 && (
          <div
            style={{
              position: 'absolute',
              right: 84,
              top: 100,
              padding: '10px 20px',
              backgroundColor: 'rgba(18, 22, 36, 0.85)',
              border: '3px solid #FCE086',
              fontFamily: FONT_MONO,
              fontSize: 30,
              fontWeight: 800,
              color: '#FCE086',
            }}
          >
            {`MULT ×${powerNow.toFixed(3)}`}
          </div>
        )}

        {inB1 && (
          <div
            style={{
              position: 'absolute',
              right: 84,
              top: 100,
              padding: '12px 22px',
              backgroundColor: 'rgba(18, 22, 36, 0.85)',
              border: '3px solid #5FA4E8',
              fontFamily: FONT_SANS,
              fontSize: 28,
              fontWeight: 800,
              color: '#DDE8FA',
            }}
          >
            日增 +0.01% 系统激活
          </div>
        )}
      </PixelLifeMontageStage>

      <SystemLifeHud ticker={plan.hudSpec} milestone={plan.milestoneB2} />
      <StoryBriefingBar spec={plan.briefingB4} />
      <PixelSubtitles
        highlights={[
          {text: '万分之一', role: 'A'},
          {text: '复利', role: 'B'},
          {text: '二点九八九', role: 'A'},
          {text: '世界纪录', role: 'B'},
        ]}
      />
    </div>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'pixel-rpg',
  slug: 'verify-pixel-lifesim',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: PixelLifeSimVerifyScene,
});
