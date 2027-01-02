import React from 'react';
import {beamAt} from '../../styles/sci-fi-chronicle/moves';
import {
  defineFilm,
  FONT_MONO,
  FONT_SANS,
  seg,
  useFilm,
  type ActPaletteKey,
  type BuildManifestContext,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  type CameraShakeSpec,
  type ClashReactionSpec,
  evalClashReaction,
  evalStrikeAction,
  evaluateShotTrack,
  getNarrativeZones,
  MilestoneCard,
  registerBriefingText,
  registerMilestoneText,
  registerNarrativeText,
  registerStampText,
  registerStatHudText,
  type BriefingBarSpec,
  type ChronicleStampSpec,
  type LiveStatHudSpec,
  type MilestoneCardSpec,
  type StoryShot,
  type StrikeSpec,
} from '../../core/narrative';
import {
  CelestialOrb,
  CosmicStage,
  emitSciFiEvents,
  EngineeringBlueprint,
  FleetArcSwarm,
  OrbitalBeamStrike,
  PlanetaryShieldBreak,
  SCIFI_COLORS,
  SciFiBriefing,
  SciFiChapterHeader,
  SciFiSubtitles,
  SciFiVersusHUD,
  SeverableSiphonNetwork,
  TacticalShockMap,
  TargetingReticle,
} from '../../styles/sci-fi-chronicle';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "星海反击战：地球文明百年推演",
  "title": "这一箭人类等了五十五年",
  "mood": "tech",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "轨道遭遇与文明等级悬殊对比",
      "sourceIds": [],
      "visual": "深空双星对峙，地球青光边与吞食者岩浆裂纹，右上能量对比条显示 0.74 对 1.60。",
      "narration": [
        "当第一艘吞食者抵达近地轨道，地球只是一颗零点七四级文明。",
        "面对一点六零级的星际掠夺者，人类还有五十五年吗？"
      ]
    },
    {
      "id": "B02",
      "intent": "战术海岸图虹吸管攻防",
      "sourceIds": [],
      "visual": "切换暗色海岸战术图，脉冲虹吸红弧抽离海水，核爆同心冲击波切开吞噬管。",
      "narration": [
        "一百五十六根虹吸管刺入大洋，海水正在被抽向太空。",
        "近地舰队放弃正面硬拼，专打每根管道的海岸根部。"
      ]
    },
    {
      "id": "B03",
      "intent": "深蓝工程蓝图造出戴森镜阵",
      "sourceIds": [],
      "visual": "切入工程蓝图网格与扫描光束，天问级方舟与恒星反射镜框架展开。",
      "narration": [
        "仅靠核聚变战舰远远不够，三千艘对一百万艘必败无疑。",
        "于是工程师改写图纸，直接把整颗太阳变成武器能源。"
      ]
    },
    {
      "id": "B04",
      "intent": "金色舰队弧线突防反超能量级",
      "sourceIds": [],
      "visual": "戴森日光体点亮太阳，S 形金色三角舰队集结突击，能量条反超至 1.70。",
      "narration": [
        "两千零六十年，百万面反射镜聚焦出第一束恒星激光。",
        "能量等级跨过一点七零，终于反超吞食者的防线极限。"
      ]
    },
    {
      "id": "B05",
      "intent": "星球复绿回响开场",
      "sourceIds": [],
      "visual": "危机红环熄灭，视野拉回重归蔚蓝的地球与平和轨道。",
      "narration": [
        "当掠夺者的裂纹彻底熄灭，海洋重新漫回大陆架。",
        "这一箭，人类整整准备了五十五年。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1220,
  "sentences": [
    {
      "id": "S01",
      "from": 27,
      "to": 136,
      "text": "当第一艘吞食者抵达近地轨道，地球只是一颗零点七四级文明。",
      "subs": [
        {
          "from": 27,
          "to": 136,
          "text": "当第一艘吞食者抵达近地轨道，地球只是一颗零点七四级文明。",
          "chars": [
            29,
            32,
            36,
            39,
            43,
            48,
            51,
            54,
            59,
            62,
            65,
            69,
            73,
            73,
            82,
            88,
            92,
            97,
            99,
            103,
            106,
            109,
            114,
            119,
            124,
            126,
            129,
            129
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 145,
      "to": 234,
      "text": "面对一点六零级的星际掠夺者，人类还有五十五年吗？",
      "subs": [
        {
          "from": 145,
          "to": 234,
          "text": "面对一点六零级的星际掠夺者，人类还有五十五年吗？",
          "chars": [
            145,
            150,
            154,
            158,
            162,
            165,
            169,
            173,
            175,
            180,
            183,
            187,
            190,
            190,
            200,
            205,
            209,
            212,
            216,
            219,
            221,
            225,
            228,
            228
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 259,
      "to": 349,
      "text": "一百五十六根虹吸管刺入大洋，海水正在被抽向太空。",
      "subs": [
        {
          "from": 259,
          "to": 349,
          "text": "一百五十六根虹吸管刺入大洋，海水正在被抽向太空。",
          "chars": [
            260,
            264,
            267,
            270,
            273,
            276,
            279,
            285,
            288,
            292,
            297,
            299,
            304,
            304,
            311,
            318,
            322,
            326,
            329,
            331,
            336,
            339,
            342,
            342
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S04",
      "from": 358,
      "to": 457,
      "text": "近地舰队放弃正面硬拼，专打每根管道的海岸根部。",
      "subs": [
        {
          "from": 358,
          "to": 457,
          "text": "近地舰队放弃正面硬拼，专打每根管道的海岸根部。",
          "chars": [
            360,
            364,
            367,
            371,
            374,
            377,
            383,
            393,
            396,
            402,
            402,
            414,
            418,
            423,
            427,
            430,
            436,
            439,
            442,
            445,
            447,
            452,
            452
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 503,
      "to": 619,
      "text": "仅靠核聚变战舰远远不够，三千艘对一百万艘必败无疑。",
      "subs": [
        {
          "from": 503,
          "to": 619,
          "text": "仅靠核聚变战舰远远不够，三千艘对一百万艘必败无疑。",
          "chars": [
            504,
            510,
            514,
            518,
            523,
            526,
            531,
            535,
            538,
            543,
            545,
            545,
            554,
            560,
            566,
            571,
            574,
            577,
            582,
            586,
            592,
            604,
            609,
            613,
            613
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S06",
      "from": 628,
      "to": 732,
      "text": "于是工程师改写图纸，直接把整颗太阳变成武器能源。",
      "subs": [
        {
          "from": 628,
          "to": 732,
          "text": "于是工程师改写图纸，直接把整颗太阳变成武器能源。",
          "chars": [
            628,
            633,
            636,
            641,
            644,
            648,
            652,
            656,
            661,
            661,
            671,
            675,
            679,
            683,
            686,
            691,
            695,
            700,
            708,
            714,
            717,
            723,
            726,
            726
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S07",
      "from": 757,
      "to": 868,
      "text": "两千零六十年，百万面反射镜聚焦出第一束恒星激光。",
      "subs": [
        {
          "from": 757,
          "to": 868,
          "text": "两千零六十年，百万面反射镜聚焦出第一束恒星激光。",
          "chars": [
            759,
            764,
            768,
            771,
            776,
            779,
            779,
            786,
            794,
            798,
            803,
            807,
            810,
            815,
            829,
            834,
            838,
            843,
            845,
            849,
            854,
            858,
            862,
            862
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S08",
      "from": 877,
      "to": 975,
      "text": "能量等级跨过一点七零，终于反超吞食者的防线极限。",
      "subs": [
        {
          "from": 877,
          "to": 975,
          "text": "能量等级跨过一点七零，终于反超吞食者的防线极限。",
          "chars": [
            878,
            883,
            886,
            892,
            896,
            901,
            904,
            906,
            910,
            915,
            915,
            926,
            931,
            934,
            939,
            944,
            949,
            952,
            955,
            958,
            961,
            965,
            970,
            970
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S09",
      "from": 1000,
      "to": 1091,
      "text": "当掠夺者的裂纹彻底熄灭，海洋重新漫回大陆架。",
      "subs": [
        {
          "from": 1000,
          "to": 1091,
          "text": "当掠夺者的裂纹彻底熄灭，海洋重新漫回大陆架。",
          "chars": [
            1002,
            1006,
            1011,
            1014,
            1018,
            1020,
            1024,
            1028,
            1033,
            1036,
            1041,
            1041,
            1052,
            1056,
            1060,
            1066,
            1070,
            1075,
            1078,
            1082,
            1085,
            1085
          ]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S10",
      "from": 1100,
      "to": 1166,
      "text": "这一箭，人类整整准备了五十五年。",
      "subs": [
        {
          "from": 1100,
          "to": 1166,
          "text": "这一箭，人类整整准备了五十五年。",
          "chars": [
            1100,
            1106,
            1109,
            1109,
            1116,
            1124,
            1127,
            1131,
            1137,
            1141,
            1146,
            1149,
            1153,
            1156,
            1159,
            1159
          ]
        }
      ],
      "beatId": "B05"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "轨道遭遇与文明等级悬殊对比",
      "from": 1,
      "to": 246,
      "sentenceStartIdx": 0,
      "sentenceCount": 2
    },
    {
      "id": "B02",
      "intent": "战术海岸图虹吸管攻防",
      "from": 247,
      "to": 490,
      "sentenceStartIdx": 2,
      "sentenceCount": 2
    },
    {
      "id": "B03",
      "intent": "深蓝工程蓝图造出戴森镜阵",
      "from": 491,
      "to": 744,
      "sentenceStartIdx": 4,
      "sentenceCount": 2
    },
    {
      "id": "B04",
      "intent": "金色舰队弧线突防反超能量级",
      "from": 745,
      "to": 987,
      "sentenceStartIdx": 6,
      "sentenceCount": 2
    },
    {
      "id": "B05",
      "intent": "星球复绿回响开场",
      "from": 988,
      "to": 1220,
      "sentenceStartIdx": 8,
      "sentenceCount": 2
    }
  ],
  "beatGrid": {
    "track": "staring-at-the-night-sky-168.mp3",
    "bpm": 117.45,
    "reliable": true,
    "beats_s": [
      0.1625,
      0.6966,
      1.2307,
      1.7647,
      2.2523,
      2.7632,
      3.274,
      3.7849,
      4.2725,
      4.7833,
      5.2941,
      5.805,
      6.339,
      6.8499,
      7.3375,
      7.8483,
      8.3592,
      8.8468,
      9.3576,
      9.8917,
      10.4258,
      10.9366,
      11.4474,
      11.9583,
      12.4923,
      13.0264,
      13.5372,
      14.0481,
      14.5589,
      15.093,
      15.6502,
      16.1611,
      16.6719,
      17.1828,
      17.7168,
      18.2044,
      18.6921,
      19.2261,
      19.737,
      20.2478,
      20.8051,
      21.3391,
      21.8268,
      22.3608,
      22.8484,
      23.3825,
      23.8701,
      24.381,
      24.8686,
      25.4026,
      25.9135,
      26.4243,
      26.9351,
      27.4692,
      27.98,
      28.4677,
      28.9785,
      29.4893,
      30.0234,
      30.511,
      31.0219,
      31.5095,
      32.0203,
      32.5544,
      33.0652,
      33.5528,
      34.0405,
      34.5281,
      35.0389,
      35.5265,
      36.0374,
      36.525,
      37.059,
      37.5699,
      38.0807,
      38.5916,
      39.1024,
      39.59,
      40.1009,
      40.5885,
      41.1225,
      41.6334,
      42.1442,
      42.6783,
      43.1659,
      43.6535,
      44.1411,
      44.6288,
      45.0932,
      45.5343,
      45.9987,
      46.5096,
      47.0436,
      47.5545,
      48.0653,
      48.5761,
      49.087,
      49.5978,
      50.0854,
      50.5963,
      51.0607,
      51.5483,
      52.0824,
      52.6164,
      53.1969,
      53.7542,
      54.2418,
      54.7527,
      55.2635,
      55.7743,
      56.2852,
      56.7728,
      57.2604,
      57.748,
      58.2356,
      58.7233,
      59.2341,
      59.7682,
      60.279,
      60.7898,
      61.3007,
      61.7883,
      62.2991,
      62.7868,
      63.2976,
      63.8084,
      64.3193,
      64.8069,
      65.3177,
      65.8286,
      66.3394,
      66.7806,
      67.2218,
      67.6862,
      68.197,
      68.6846,
      69.1722,
      69.6599,
      70.1939,
      70.6815,
      71.1692,
      71.68,
      72.2141,
      72.7249,
      73.2357,
      73.7234,
      74.211,
      74.7218,
      75.2559,
      75.7667,
      76.3008,
      76.8116,
      77.2992,
      77.8101,
      78.3441,
      78.8317,
      79.3426,
      79.8534,
      80.3875,
      80.8983,
      81.4324,
      81.9432,
      82.4541,
      82.9649,
      83.4757,
      83.9634,
      84.5206,
      85.0315,
      85.5423,
      86.0764,
      86.6104,
      87.1445,
      87.6321,
      88.1429,
      88.6306,
      89.1414,
      89.6522,
      90.1631,
      90.6507,
      91.1848,
      91.7188,
      92.2297,
      92.7405,
      93.2281,
      93.6925,
      94.1801,
      94.7142,
      95.225,
      95.7359,
      96.2467,
      96.7808,
      97.2916,
      97.7792,
      98.2901,
      98.7777,
      99.2653,
      99.7994,
      100.2638,
      100.7978,
      101.3087,
      101.8195,
      102.3303,
      102.8644,
      103.3752,
      103.8861,
      104.4201,
      104.9542,
      105.4418,
      105.9294,
      106.4403,
      106.9511,
      107.462,
      107.9496,
      108.4604,
      108.948,
      109.4124,
      109.8536,
      110.318,
      110.7824,
      111.27,
      111.7576,
      112.2685,
      112.7561,
      113.2902,
      113.801,
      114.2886,
      114.7995,
      115.3103,
      115.8211,
      116.332,
      116.8196,
      117.3537,
      117.9109,
      118.4218,
      118.8862,
      119.3738,
      119.8846,
      120.4187,
      120.976,
      121.5332,
      122.0441,
      122.5549,
      123.089,
      123.5998,
      124.1107,
      124.6447,
      125.0859,
      125.5967,
      126.1308,
      126.6649,
      127.2221,
      127.7562,
      128.2902,
      128.8011,
      129.3119,
      129.8228,
      130.3336,
      130.8212,
      131.3553,
      131.8661,
      132.377,
      132.8878,
      133.3986,
      133.9095,
      134.4203,
      134.9312,
      135.442,
      135.9528,
      136.4637,
      136.9513,
      137.4621,
      137.973,
      138.4838,
      138.9946,
      139.5055,
      140.0163
    ],
    "downbeats_s": [
      0.1625,
      2.2523,
      4.2725,
      6.339,
      8.3592,
      10.4258,
      12.4923,
      14.5589,
      16.6719,
      18.6921,
      20.8051,
      22.8484,
      24.8686,
      26.9351,
      28.9785,
      31.0219,
      33.0652,
      35.0389,
      37.059,
      39.1024,
      41.1225,
      43.1659,
      45.0932,
      47.0436,
      49.087,
      51.0607,
      53.1969,
      55.2635,
      57.2604,
      59.2341,
      61.3007,
      63.2976,
      65.3177,
      67.2218,
      69.1722,
      71.1692,
      73.2357,
      75.2559,
      77.2992,
      79.3426,
      81.4324,
      83.4757,
      85.5423,
      87.6321,
      89.6522,
      91.7188,
      93.6925,
      95.7359,
      97.7792,
      99.7994,
      101.8195,
      103.8861,
      105.9294,
      107.9496,
      109.8536,
      111.7576,
      113.801,
      115.8211,
      117.9109,
      119.8846,
      122.0441,
      124.1107,
      126.1308,
      128.2902,
      130.3336,
      132.377,
      134.4203,
      136.4637,
      138.4838
    ]
  }
};

interface SciFiPlan {
  readonly acts: readonly ActPaletteKey[];
  readonly b2Start: number;
  readonly b3Start: number;
  readonly b4Start: number;
  readonly b5Start: number;
  readonly endFrame: number;
  readonly shots: readonly StoryShot[];
  readonly shakes: readonly CameraShakeSpec[];
  readonly siphonStrike: StrikeSpec;
  readonly siphonCutFrame: number;
  readonly beamStrike: StrikeSpec;
  readonly beamImpactFrame: number;
  readonly devourerClashSpec: ClashReactionSpec;
  readonly chapters: readonly Extract<ChronicleStampSpec, {variant: 'chapter-era'}>[];
  readonly briefings: readonly BriefingBarSpec[];
  readonly versusPhase1: Extract<LiveStatHudSpec, {variant: 'versus-bars'}>;
  readonly versusPhase2: Extract<LiveStatHudSpec, {variant: 'versus-bars'}>;
  readonly milestone: MilestoneCardSpec;
}

function buildPlan(time: BuildManifestContext['time']): SciFiPlan {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');
  const endFrame = time.totalFrames;

  const b2Start = Math.max(b1.to + 8, b2.from - 14);
  const b3Start = Math.max(b2.to + 8, b3.from - 16);
  const b4Start = Math.max(b3.to + 8, b4.from - 12);
  const b5Start = Math.max(b4.to + 8, b5.from - 14);

  const b1End = b2Start - 1;
  const b2End = b3Start - 1;
  const b3End = b4Start - 1;
  const b4End = b5Start - 1;
  const b1Span = Math.max(40, b1End - 1);
  const b2Span = Math.max(40, b2End - b2Start + 1);
  const b3Span = Math.max(40, b3End - b3Start + 1);
  const b4Span = Math.max(50, b4End - b4Start + 1);

  const s1End = Math.min(b1End - 24, Math.max(24, Math.round(b1Span * 0.56)));
  const s3End = Math.min(b2End - 28, b2Start + Math.max(24, Math.round(b2Span * 0.44)));
  const siphonApproach = Math.max(b2Start + 12, s3End - 12);
  const siphonWindup = Math.min(b2End - 20, siphonApproach + Math.max(8, Math.round(b2Span * 0.14)));
  const siphonSlash = Math.min(b2End - 12, siphonWindup + Math.max(6, Math.round(b2Span * 0.12)));
  const siphonCutFrame = Math.min(b2End - 6, siphonSlash + 6);
  const siphonRecover = Math.max(siphonCutFrame + 8, b2End);

  const s5End = Math.min(b3End - 22, b3Start + Math.max(24, Math.round(b3Span * 0.52)));

  const beamApproach = b4Start + Math.max(4, Math.round(b4Span * 0.06));
  const beamWindup = Math.min(b4End - 30, beamApproach + Math.max(8, Math.round(b4Span * 0.1)));
  const beamSlash = Math.min(b4End - 20, beamWindup + Math.max(6, Math.round(b4Span * 0.08)));
  const beamImpactFrame = Math.min(b4End - 12, beamSlash + 6);
  const beamRecover = Math.max(beamImpactFrame + 8, b4End);
  const s7End = Math.min(b4End - 22, Math.max(beamWindup + 2, beamImpactFrame - 8));
  const b5Span = Math.max(40, endFrame - b5Start + 1);
  const s9End = Math.min(endFrame - 20, b5Start + Math.max(20, Math.round(b5Span * 0.48)));

  const shots: StoryShot[] = [
    {
      id: 'sf-s1-wide-orbit',
      fromFrame: 1,
      toFrame: s1End,
      scale: 'wide',
      cx: 960,
      cy: 540,
      zoom: 0.96,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.06, toCx: 1020, toCy: 535},
    },
    {
      id: 'sf-s2-cu-reticle',
      fromFrame: s1End + 1,
      toFrame: b1End,
      scale: 'close-up',
      cx: 1290,
      cy: 525,
      zoom: 1.28,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.38, toCx: 1350, toCy: 515},
    },
    {
      id: 'sf-s3-shock-map',
      fromFrame: b2Start,
      toFrame: s3End,
      scale: 'wide',
      cx: 960,
      cy: 560,
      zoom: 1.02,
      cutMode: 'cut',
      motion: {kind: 'track', toCx: 1040, toCy: 550, toZoom: 1.12},
    },
    {
      id: 'sf-s4-siphon-slash',
      fromFrame: s3End + 1,
      toFrame: b2End,
      scale: 'medium',
      cx: 1040,
      cy: 550,
      zoom: 1.14,
      cutMode: 'ease',
      transitionFrames: 12,
      motion: {kind: 'push', toZoom: 1.28, toCx: 1120, toCy: 535},
    },
    {
      id: 'sf-s5-blueprint-overview',
      fromFrame: b3Start,
      toFrame: s5End,
      scale: 'wide',
      cx: 900,
      cy: 540,
      zoom: 1.0,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.08, toCx: 940, toCy: 540},
    },
    {
      id: 'sf-s6-blueprint-mirror',
      fromFrame: s5End + 1,
      toFrame: b3End,
      scale: 'medium',
      cx: 940,
      cy: 540,
      zoom: 1.08,
      cutMode: 'ease',
      transitionFrames: 14,
      motion: {kind: 'track', toCx: 960, toCy: 540, toZoom: 1.12},
    },
    {
      id: 'sf-s7-dyson-charge',
      fromFrame: b4Start,
      toFrame: s7End,
      scale: 'medium',
      cx: 760,
      cy: 530,
      zoom: 1.14,
      cutMode: 'cut',
      motion: {kind: 'track', toCx: 960, toCy: 525, toZoom: 1.04},
    },
    {
      id: 'sf-s8-cu-shield-shatter',
      fromFrame: s7End + 1,
      toFrame: b4End,
      scale: 'close-up',
      cx: 1180,
      cy: 530,
      zoom: 1.24,
      cutMode: 'cut',
      motion: {kind: 'pull', toZoom: 1.06, toCx: 1060, toCy: 530},
    },
    {
      id: 'sf-s9-med-dawn',
      fromFrame: b5Start,
      toFrame: s9End,
      scale: 'medium',
      cx: 960,
      cy: 535,
      zoom: 1.38,
      cutMode: 'cut',
      ease: 'linear',
      motion: {kind: 'pull', toZoom: 1.14, toCx: 960, toCy: 535},
    },
    {
      id: 'sf-s10-ewide-horizon',
      fromFrame: s9End + 1,
      toFrame: endFrame,
      scale: 'extreme-wide',
      cx: 960,
      cy: 535,
      zoom: 1.14,
      cutMode: 'ease',
      transitionFrames: 12,
      ease: 'linear',
      motion: {kind: 'pull', toZoom: 0.88, toCx: 960, toCy: 530},
    },
  ];

  const shakes: CameraShakeSpec[] = [
    {impactFrame: siphonCutFrame, durationFrames: 14, ampX: 20, ampY: 14, rotDeg: 0.9, seed: 'sf-siphon-cut'},
    {impactFrame: beamImpactFrame, durationFrames: 18, ampX: 28, ampY: 18, rotDeg: 1.5, seed: 'sf-shield-break'},
  ];

  const siphonStrike: StrikeSpec = {
    approachFromFrame: siphonApproach,
    windupFrame: siphonWindup,
    slashFrame: siphonSlash,
    impactFrame: siphonCutFrame,
    recoverEndFrame: siphonRecover,
    hitStopFrames: 3,
    startX: 480,
    strikeX: 1120,
    facing: 1,
    arcStartDeg: -145,
    arcEndDeg: -310,
    seed: 'sf-siphon-slash',
  };

  const beamStrike: StrikeSpec = {
    approachFromFrame: beamApproach,
    windupFrame: beamWindup,
    slashFrame: beamSlash,
    impactFrame: beamImpactFrame,
    recoverEndFrame: beamRecover,
    hitStopFrames: 3,
    startX: 620,
    strikeX: 1340,
    facing: 1,
    arcStartDeg: -138,
    arcEndDeg: -252,
    seed: 'sf-dyson-beam',
  };

  const devourerClashSpec: ClashReactionSpec = {
    impactFrame: beamImpactFrame,
    durationFrames: 38,
    knockbackPx: 145,
    pushDir: 1,
    guardArmDeg: 45,
    hitStopFrames: 3,
  };

  const acts: ActPaletteKey[] = [
    {frame: 1, mood: 'deep-space'},
    {frame: b2Start, mood: 'crisis-crimson', transitionFrames: 20},
    {frame: b3Start, mood: 'blueprint-navy', transitionFrames: 22},
    {frame: b4Start, mood: 'deep-space', transitionFrames: 24},
    {frame: b5Start, mood: 'dawn-gold', transitionFrames: 30},
  ];

  const chapters: Extract<ChronicleStampSpec, {variant: 'chapter-era'}>[] = [
    {
      variant: 'chapter-era',
      id: 'sf-chap-b1',
      chapterText: '第一章',
      eraText: '2005年 · 轨道遭遇',
      disclaimerTag: '卡尔达肖夫能量推演',
      fromFrame: Math.max(24, b1.from),
      toFrame: b2Start - 10,
      accentColor: SCIFI_COLORS.fresnelCyan,
    },
    {
      variant: 'chapter-era',
      id: 'sf-chap-b3',
      chapterText: '第二章',
      eraText: '2028年 · 戴森镜阵',
      disclaimerTag: '恒星能源工程蓝图',
      fromFrame: b3Start + 6,
      toFrame: b4Start - 10,
      accentColor: '#7EE6FF',
    },
    {
      variant: 'chapter-era',
      id: 'sf-chap-b5',
      chapterText: '终章',
      eraText: '2060年 · 重归蔚蓝',
      disclaimerTag: '百年文明尺度收束',
      fromFrame: b5Start + 6,
      toFrame: endFrame - 12,
      accentColor: SCIFI_COLORS.fleetGold,
    },
  ];

  const briefings: BriefingBarSpec[] = [
    {
      id: 'sf-brief-b2',
      headline: '一百五十六根虹吸管刺入大洋',
      subline: '专打海岸根部切断补给',
      fromFrame: b2Start + 6,
      toFrame: b3Start - 10,
      placement: 'upper-left',
      variant: 'tactical-stripe',
      accentColor: '#DF3838',
    },
  ];

  const versusPhase1: Extract<LiveStatHudSpec, {variant: 'versus-bars'}> = {
    variant: 'versus-bars',
    id: 'sf-hud-early',
    fromFrame: Math.max(24, b1.from),
    toFrame: b3Start - 10,
    title: '能量对比',
    maxScale: 2.0,
    yearKeys: [
      {frame: b1.from, value: 2005},
      {frame: b2Start, value: 2007},
    ],
    left: {
      label: '地球',
      keys: [
        {frame: b1.from, value: 0.74},
        {frame: b2Start + 120, value: 0.78},
      ],
      decimals: 2,
      colorFrom: '#2E7AC4',
      colorTo: '#6CE2FF',
    },
    right: {
      label: '吞食者',
      keys: [{frame: b1.from, value: 1.6}],
      decimals: 2,
      colorFrom: '#942820',
      colorTo: '#FF5E24',
    },
    subCounter: {
      label: '虹吸管',
      unit: '根',
      keys: [
        {frame: b1.from, value: 0},
        {frame: b2Start, value: 156},
        {frame: siphonCutFrame, value: 112},
      ],
      accentColor: '#FF6B4A',
    },
  };

  const versusPhase2: Extract<LiveStatHudSpec, {variant: 'versus-bars'}> = {
    variant: 'versus-bars',
    id: 'sf-hud-late',
    fromFrame: b4Start + 4,
    toFrame: endFrame - 12,
    title: '戴森输出',
    maxScale: 2.0,
    yearKeys: [
      {frame: b4Start, value: 2048},
      {frame: b4Start + 64, value: 2060},
    ],
    left: {
      label: '地球',
      keys: [
        {frame: b4Start, value: 0.92},
        {frame: beamImpactFrame, value: 1.72},
        {frame: b5Start, value: 1.74},
      ],
      decimals: 2,
      colorFrom: '#D69828',
      colorTo: '#FFE28A',
    },
    right: {
      label: '吞食者',
      keys: [
        {frame: b4Start, value: 1.6},
        {frame: beamImpactFrame + 16, value: 0.24},
      ],
      decimals: 2,
      colorFrom: '#942820',
      colorTo: '#FF5E24',
    },
  };

  const milestone: MilestoneCardSpec = {
    id: 'sf-mile-b4',
    fromFrame: Math.min(b5Start - 16, beamImpactFrame + 2),
    toFrame: b5Start - 8,
    headline: '能量反超',
    badge: '2060',
    rightValue: '1.72',
    rightLabel: '级',
    subtitle: '恒星激光破防',
    variant: 'versus-summary',
    accentColor: SCIFI_COLORS.fleetGold,
  };

  return {
    acts,
    b2Start,
    b3Start,
    b4Start,
    b5Start,
    endFrame,
    shots,
    shakes,
    siphonStrike,
    siphonCutFrame,
    beamStrike,
    beamImpactFrame,
    devourerClashSpec,
    chapters,
    briefings,
    versusPhase1,
    versusPhase2,
    milestone,
  };
}

function buildManifest({manifest, time, width, height}: BuildManifestContext): void {
  const plan = buildPlan(time);
  manifest.shotStarts(...plan.shots.map((shot) => shot.fromFrame));
  const hit = plan.beamImpactFrame;
  manifest.action({id:'shield', from:hit-19, contact:hit, to:hit+16, sound:'shield_impact',
    sample:f => beamAt(f,hit).progress});
  const zones = getNarrativeZones(width, height);

  for (const c of plan.chapters) registerStampText(manifest, c, zones);
  for (const b of plan.briefings) registerBriefingText(manifest, b, zones);
  registerStatHudText(manifest, plan.versusPhase1, zones);
  registerStatHudText(manifest, plan.versusPhase2, zones);
  registerMilestoneText(manifest, plan.milestone, zones);
  registerNarrativeText(manifest, {
    id: 'sf-blueprint-b3',
    text: '恒星级戴森反射镜矩阵',
    fromFrame: plan.b3Start,
    writeEndFrame: plan.b3Start + 10,
    toFrame: plan.b4Start - 8,
    fontSize: 40,
    box: [210, 355, 760, 425],
    width,
    safeBottom: zones.stage[3],
  });

  emitSciFiEvents(manifest, [
    {type: 'radar_ping', frame: 27, gain: 0.6, pan: -0.25},
    {type: 'radar_ping', frame: plan.b2Start + 8, gain: 0.65, pan: 0.2},
    {type: 'chain_snap', frame: plan.siphonCutFrame, gain: 0.8, pan: 0},
    {type: 'warp_hum', frame: plan.b3Start, gain: 0.62, pan: 0},
    {type: 'warp_hum', frame: plan.b4Start, gain: 0.68, pan: -0.15},
    {type: 'blade_clash', frame: plan.beamStrike.slashFrame, gain: 0.68, pan: -0.1},
    {type: 'shield_impact', frame: plan.beamImpactFrame, gain: 0.85, pan: 0.2},
    {type: 'radar_ping', frame: plan.b5Start, gain: 0.56, pan: 0},
  ]);
}

const SciFiChronicleScene: React.FC = () => {
  const {frame, width, height, time} = useFilm();
  const plan = React.useMemo(() => buildPlan(time), [time]);
  const evaluated = evaluateShotTrack(frame, plan.shots, plan.shakes);

  const inB1 = frame < plan.b2Start;
  const inB2 = frame >= plan.b2Start && frame < plan.b3Start;
  const inB3 = frame >= plan.b3Start && frame < plan.b4Start;
  const inB4 = frame >= plan.b4Start && frame < plan.b5Start;
  const inB5 = frame >= plan.b5Start;

  const siphonPose = evalStrikeAction(frame, plan.siphonStrike);
  const beamPose = evalStrikeAction(frame, plan.beamStrike);
  // Pan follows the emitter late, settles on the target, then releases before the cut.
  const shot = beamAt(frame, plan.beamImpactFrame);
  const track = 54 * (shot.windup - shot.camera * (1-seg(shot.dt,6,26)));
  const devourerClash = evalClashReaction(frame, plan.devourerClashSpec);

  const mapSweepX = 240 + (((frame - plan.b2Start) * 14) % 1440);
  const coronaR = 235 + seg(frame, plan.b4Start, plan.beamImpactFrame) * 65;
  const devX = 1435 + (devourerClash.active ? devourerClash.offsetX : 0);

  return (
    <div key={frame} style={{position: 'relative', width, height, overflow: 'hidden'}}>
      <CosmicStage acts={plan.acts} showViewfinder driftSpeed={inB5 ? 2.4 : inB4 ? 1.8 : 1.4} camera={evaluated.camera}>
        {inB1 && (
          <g>
            <CelestialOrb kind="earth" cx={470} cy={535} r={202} spinSpeed={0.65} />
            <TargetingReticle cx={1365} cy={510} r={345} />
            <CelestialOrb kind="devourer" cx={1365} cy={510} r={268} />
          </g>
        )}

        {inB2 && (
          <g>
            <TacticalShockMap startFrame={plan.b2Start} siphonCount={9} />
            <SeverableSiphonNetwork cutFrame={plan.siphonCutFrame} strikePose={siphonPose} />
            <defs>
              <linearGradient id="sf-tac-sweep" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FF4838" stopOpacity="0" />
                <stop offset="50%" stopColor="#FF5A42" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#FF4838" stopOpacity="0" />
              </linearGradient>
            </defs>
            <rect x={mapSweepX - 180} y={295} width={360} height={590} fill="url(#sf-tac-sweep)" />
          </g>
        )}

        {inB3 && (
          <g>
            <EngineeringBlueprint codeId="MODEL · TIANWEN-IV" label="" startFrame={plan.b3Start} />
            <g transform={`translate(1435, 596)`}>
              <circle cx={0} cy={0} r={54} fill="url(#sf-bp-solar-core)" />
              <circle cx={0} cy={0} r={22} fill="#FFF7D0" stroke={SCIFI_COLORS.fleetGold} strokeWidth={2.2} />
              {[0, 36, -36, 72].map((tilt, ringIdx) => {
                const spinDeg = frame * (1.1 + ringIdx * 0.35);
                const rx = 178 - ringIdx * 14;
                const ry = 56 + ringIdx * 10;
                return (
                  <g key={ringIdx} transform={`rotate(${tilt})`}>
                    <ellipse
                      cx={0}
                      cy={0}
                      rx={rx}
                      ry={ry}
                      fill="none"
                      stroke={ringIdx % 2 === 0 ? '#7EE6FF' : SCIFI_COLORS.fleetGold}
                      strokeWidth={2}
                      strokeDasharray={ringIdx === 3 ? '12 8' : undefined}
                      opacity={0.78}
                    />
                    {[0, 1, 2, 3].map((nodeIdx) => {
                      const ang = ((spinDeg + nodeIdx * 90) * Math.PI) / 180;
                      const nx = Math.cos(ang) * rx;
                      const ny = Math.sin(ang) * ry;
                      return (
                        <rect
                          key={nodeIdx}
                          x={nx - 5}
                          y={ny - 5}
                          width={10}
                          height={10}
                          rx={2}
                          fill={ringIdx % 2 === 0 ? '#B8F4FF' : '#FFE28A'}
                          stroke="#0A1B33"
                          strokeWidth={1.2}
                        />
                      );
                    })}
                  </g>
                );
              })}
            </g>
            <foreignObject x={1185} y={836} width={520} height={38}>
              <div style={{fontFamily: FONT_MONO, fontSize: 18, color: '#8EE8FF', textAlign: 'center', opacity: 0.92, userSelect: 'none'}}>
                MIRROR-ARRAY · 1,000,000 UNITS · DYSON ALPHA
              </div>
            </foreignObject>
          </g>
        )}

        {inB4 && (
          <g transform={`translate(${track} 0)`}>
            <defs>
              <radialGradient id="sf-dyson-halo" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0%" stopColor="#FFE998" stopOpacity="0.34" />
                <stop offset="65%" stopColor="#F47A1E" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#F47A1E" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx={440} cy={515} r={coronaR * 1.45} fill="url(#sf-dyson-halo)" />
            <CelestialOrb kind="dyson-sun" cx={440} cy={515} r={190} />
            <FleetArcSwarm
              p0={[460, 665]}
              p1={[780, 770]}
              p2={[1120, 340]}
              p3={[devX - 50, 520]}
              count={20}
              faction="human"
              startFrame={plan.b4Start}
              burnFrame={plan.beamImpactFrame-12}
              endFrame={plan.b5Start}
            />
            <TargetingReticle cx={devX} cy={530} r={305} color={SCIFI_COLORS.fleetGold} />
            <CelestialOrb kind="devourer" cx={devX} cy={530} r={235} />
            <PlanetaryShieldBreak cx={devX} cy={530} r={252} clashPose={devourerClash} contactFrame={plan.beamImpactFrame} />
            <OrbitalBeamStrike sourceX={630} sourceY={515} targetX={devX - 252} targetY={530} strikePose={beamPose} contactFrame={plan.beamImpactFrame} />
          </g>
        )}

        {inB5 && (
          <g>
            <g transform={`translate(960, 535) rotate(${(frame - plan.b5Start) * 0.9})`}>
              <circle
                cx={0}
                cy={0}
                r={320 + seg(frame, plan.b5Start, plan.endFrame) * 145}
                fill="none"
                stroke={SCIFI_COLORS.fresnelCyan}
                strokeWidth={3}
                strokeDasharray="24 14"
                opacity={0.55}
              />
              <ellipse
                cx={0}
                cy={0}
                rx={420 + seg(frame, plan.b5Start, plan.endFrame) * 90}
                ry={165 + seg(frame, plan.b5Start, plan.endFrame) * 35}
                fill="none"
                stroke={SCIFI_COLORS.fleetGold}
                strokeWidth={2.2}
                strokeDasharray="14 10"
                opacity={0.48}
              />
            </g>
            <CelestialOrb kind="earth" cx={960} cy={535} r={248} spinSpeed={1.25} />
            <FleetArcSwarm
              p0={[260, 720]}
              p1={[640, 290]}
              p2={[1240, 740]}
              p3={[1680, 340]}
              count={18}
              faction="human"
              startFrame={plan.b5Start}
              endFrame={plan.endFrame}
            />
          </g>
        )}
      </CosmicStage>

      {inB3 && (
        <div
          style={{
            position: 'absolute',
            left: 210,
            top: 355,
            width: 550,
            height: 70,
            display: 'flex',
            alignItems: 'center',
            padding: '0 16px',
            boxSizing: 'border-box',
            background: 'linear-gradient(90deg, rgba(10, 26, 52, 0.92) 0%, rgba(12, 34, 66, 0.72) 100%)',
            borderLeft: '4px solid #7EE6FF',
            borderTop: '1px solid rgba(126, 230, 255, 0.32)',
            borderBottom: '1px solid rgba(126, 230, 255, 0.32)',
            fontFamily: FONT_SANS,
            fontSize: 40,
            fontWeight: 800,
            color: '#FFFFFF',
            letterSpacing: '0.02em',
            pointerEvents: 'none',
          }}
        >
          恒星级戴森反射镜矩阵
        </div>
      )}

      {plan.chapters.map((c) => (
        <SciFiChapterHeader
          key={c.id}
          id={c.id}
          chapterText={c.chapterText}
          eraText={c.eraText}
          disclaimerTag={c.disclaimerTag}
          fromFrame={c.fromFrame}
          toFrame={c.toFrame}
        />
      ))}

      {plan.briefings.map((b) => (
        <SciFiBriefing
          key={b.id}
          id={b.id}
          headline={b.headline}
          subline={b.subline}
          fromFrame={b.fromFrame}
          toFrame={b.toFrame}
          placement={b.placement}
        />
      ))}

      <SciFiVersusHUD spec={plan.versusPhase1} />
      <SciFiVersusHUD spec={plan.versusPhase2} />
      <MilestoneCard spec={plan.milestone} />

      <SciFiSubtitles highlights={['零点七四级', '一百五十六', '戴森', '恒星能量', '破防', '五十五年']} />
    </div>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'sci-fi-chronicle',
  slug: 'demo-sci-fi-chronicle',
  defaultAudioSrc: 'demo-audio/sci-fi-chronicle.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: SciFiChronicleScene,
});
