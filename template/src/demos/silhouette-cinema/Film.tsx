import React from 'react';
import {
  clamp01,
  collectFootstepFrames,
  defineFilm,
  evalClashReaction,
  evalDramaPose,
  evalSeverableChain,
  evalStrikeAction,
  evaluateShotTrack,
  evalWalkCycle,
  fbm1,
  FootstepGroundVfx,
  ImpactBurstVfx,
  seg,
  SeverableChainProp,
  SlashArcVfx,
  useFilm,
  type ActPaletteKey,
  type BuildManifestContext,
  type CameraShakeSpec,
  type ChainSpec,
  type ClashReactionSpec,
  type DramaKey,
  type ScriptJson,
  type StoryShot,
  type StrikeSpec,
  type Timeline,
  type WalkSpec,
} from '../../core';
import {
  getNarrativeZones,
  registerBriefingText,
  registerStampText,
  type BriefingBarSpec,
  type ChronicleStampSpec,
} from '../../core/narrative';
import {
  EmberField,
  emitSilhouetteEvents,
  evalSilhouetteWeaponWorld,
  MemoryGlowFigure,
  ShutterWindowLight,
  SILHOUETTE_COLORS,
  SilhouetteActor,
  SilhouetteQuote,
  SilhouetteStage,
  SilhouetteStamp,
  SilhouetteSubtitles,
  TatteredWarBanner,
} from '../../styles/silhouette-cinema';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "关山守望者：弯刀之役后的余烬",
  "title": "关山尽处的微光",
  "mood": "epic",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "建立战后孤关暮色剪影悬念",
      "sourceIds": [],
      "visual": "五层暮色山脊与城垛背光武士剪影，谷底远军渐退，火星缓缓升起。",
      "narration": [
        "弯刀之役熄灭后，今州关外只剩长风卷过石垛。",
        "为什么所有人撤退后，城头依然站着一道背影？"
      ]
    },
    {
      "id": "B02",
      "intent": "切入审讯窗束揭示坚守代价",
      "sourceIds": [],
      "visual": "切入圆窗冷蓝逆光审讯剪影，窗棂斜影横切地面。",
      "narration": [
        "十年前那道急令写着全营撤往后方防线。",
        "可他却亲手斩断渡口铁索，把退路留给了百姓。"
      ]
    },
    {
      "id": "B03",
      "intent": "绯红噩梦压境体现内心挣扎",
      "sourceIds": [],
      "visual": "分幕调色转入 crisis-crimson 绯红噩梦，双层余烬加速卷起。",
      "narration": [
        "夜里每次合眼，山谷火光都会再次烧穿黑夜。",
        "没能带回故乡的名字，比手中长戟更沉重。"
      ]
    },
    {
      "id": "B04",
      "intent": "暖金记忆人影完成精神交接",
      "sourceIds": [],
      "visual": "调色转为 memory-warm，战友发光记忆人影在光晕中浮现。",
      "narration": [
        "直到那盏残灯重新亮起，故人的身影在光中回望。",
        "为生者而战，也为逝者守住这片黎明前的微光。"
      ]
    },
    {
      "id": "B05",
      "intent": "破晓全景回响收束全片",
      "sourceIds": [],
      "visual": "调色转入 dawn-gold 破晓，镜头拉远揭示关山全貌与金边长影。",
      "narration": [
        "东方第一缕晨光越过山脊，照亮满甲寒霜与余烬。",
        "只要他还站在城头，关山外就永远有回家的路。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1136,
  "sentences": [
    {
      "id": "S01",
      "from": 27,
      "to": 111,
      "text": "弯刀之役熄灭后，今州关外只剩长风卷过石垛。",
      "subs": [
        {
          "from": 27,
          "to": 111,
          "text": "弯刀之役熄灭后，今州关外只剩长风卷过石垛。",
          "chars": [
            28,
            31,
            35,
            38,
            41,
            45,
            49,
            49,
            60,
            66,
            69,
            72,
            77,
            81,
            85,
            89,
            94,
            98,
            101,
            106,
            106
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 131,
      "to": 206,
      "text": "为什么所有人撤退后，城头依然站着一道背影？",
      "subs": [
        {
          "from": 131,
          "to": 206,
          "text": "为什么所有人撤退后，城头依然站着一道背影？",
          "chars": [
            131,
            136,
            138,
            140,
            143,
            147,
            150,
            153,
            158,
            158,
            170,
            175,
            179,
            182,
            186,
            190,
            193,
            195,
            198,
            202,
            202
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 234,
      "to": 322,
      "text": "十年前那道急令写着全营撤往后方防线。",
      "subs": [
        {
          "from": 234,
          "to": 322,
          "text": "十年前那道急令写着全营撤往后方防线。",
          "chars": [
            236,
            240,
            243,
            250,
            255,
            258,
            261,
            265,
            270,
            279,
            291,
            296,
            300,
            304,
            307,
            310,
            315,
            315
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S04",
      "from": 331,
      "to": 417,
      "text": "可他却亲手斩断渡口铁索，把退路留给了百姓。",
      "subs": [
        {
          "from": 331,
          "to": 417,
          "text": "可他却亲手斩断渡口铁索，把退路留给了百姓。",
          "chars": [
            331,
            335,
            338,
            342,
            347,
            352,
            356,
            360,
            365,
            368,
            374,
            374,
            381,
            388,
            394,
            397,
            401,
            405,
            407,
            410,
            410
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 466,
      "to": 551,
      "text": "夜里每次合眼，山谷火光都会再次烧穿黑夜。",
      "subs": [
        {
          "from": 466,
          "to": 551,
          "text": "夜里每次合眼，山谷火光都会再次烧穿黑夜。",
          "chars": [
            468,
            471,
            475,
            478,
            482,
            486,
            486,
            501,
            507,
            510,
            515,
            519,
            522,
            526,
            529,
            534,
            538,
            541,
            545,
            545
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S06",
      "from": 560,
      "to": 644,
      "text": "没能带回故乡的名字，比手中长戟更沉重。",
      "subs": [
        {
          "from": 560,
          "to": 644,
          "text": "没能带回故乡的名字，比手中长戟更沉重。",
          "chars": [
            560,
            565,
            568,
            573,
            576,
            581,
            584,
            586,
            591,
            591,
            604,
            608,
            613,
            617,
            623,
            628,
            633,
            637,
            637
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S07",
      "from": 669,
      "to": 764,
      "text": "直到那盏残灯重新亮起，故人的身影在光中回望。",
      "subs": [
        {
          "from": 669,
          "to": 764,
          "text": "直到那盏残灯重新亮起，故人的身影在光中回望。",
          "chars": [
            670,
            674,
            678,
            681,
            684,
            689,
            694,
            700,
            703,
            708,
            708,
            716,
            723,
            727,
            729,
            732,
            739,
            743,
            748,
            752,
            757,
            757
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S08",
      "from": 773,
      "to": 859,
      "text": "为生者而战，也为逝者守住这片黎明前的微光。",
      "subs": [
        {
          "from": 773,
          "to": 859,
          "text": "为生者而战，也为逝者守住这片黎明前的微光。",
          "chars": [
            773,
            778,
            783,
            787,
            791,
            791,
            798,
            806,
            809,
            813,
            818,
            823,
            827,
            830,
            833,
            838,
            841,
            846,
            848,
            851,
            851
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S09",
      "from": 884,
      "to": 983,
      "text": "东方第一缕晨光越过山脊，照亮满甲寒霜与余烬。",
      "subs": [
        {
          "from": 884,
          "to": 983,
          "text": "东方第一缕晨光越过山脊，照亮满甲寒霜与余烬。",
          "chars": [
            885,
            890,
            895,
            900,
            902,
            905,
            910,
            916,
            921,
            924,
            929,
            929,
            940,
            946,
            949,
            954,
            958,
            963,
            968,
            971,
            976,
            976
          ]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S10",
      "from": 992,
      "to": 1083,
      "text": "只要他还站在城头，关山外就永远有回家的路。",
      "subs": [
        {
          "from": 992,
          "to": 1083,
          "text": "只要他还站在城头，关山外就永远有回家的路。",
          "chars": [
            992,
            997,
            999,
            1003,
            1007,
            1010,
            1013,
            1018,
            1018,
            1029,
            1034,
            1038,
            1045,
            1056,
            1060,
            1064,
            1067,
            1070,
            1075,
            1078,
            1078
          ]
        }
      ],
      "beatId": "B05"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "建立战后孤关暮色剪影悬念",
      "from": 1,
      "to": 221,
      "sentenceStartIdx": 0,
      "sentenceCount": 2
    },
    {
      "id": "B02",
      "intent": "切入审讯窗束揭示坚守代价",
      "from": 222,
      "to": 453,
      "sentenceStartIdx": 2,
      "sentenceCount": 2
    },
    {
      "id": "B03",
      "intent": "绯红噩梦压境体现内心挣扎",
      "from": 454,
      "to": 656,
      "sentenceStartIdx": 4,
      "sentenceCount": 2
    },
    {
      "id": "B04",
      "intent": "暖金记忆人影完成精神交接",
      "from": 657,
      "to": 871,
      "sentenceStartIdx": 6,
      "sentenceCount": 2
    },
    {
      "id": "B05",
      "intent": "破晓全景回响收束全片",
      "from": 872,
      "to": 1136,
      "sentenceStartIdx": 8,
      "sentenceCount": 2
    }
  ],
  "beatGrid": {
    "track": "echoes-188.mp3",
    "bpm": 123.05,
    "reliable": true,
    "beats_s": [
      0.0929,
      0.5573,
      1.0217,
      1.5093,
      1.9737,
      2.4381,
      2.9257,
      3.3901,
      3.8545,
      4.3421,
      4.8298,
      5.3174,
      5.8282,
      6.3158,
      6.7802,
      7.2678,
      7.7322,
      8.2431,
      8.7539,
      9.2648,
      9.7524,
      10.2168,
      10.6812,
      11.1688,
      11.6564,
      12.144,
      12.6084,
      13.0728,
      13.5372,
      14.0481,
      14.5357,
      15.0001,
      15.4645,
      15.9289,
      16.4397,
      16.9506,
      17.4382,
      17.949,
      18.4831,
      19.0171,
      19.528,
      20.0388,
      20.5264,
      21.0141,
      21.5017,
      21.9196,
      22.3608,
      22.8252,
      23.2664,
      23.7772,
      24.2649,
      24.7293,
      25.1472,
      25.6348,
      26.0296,
      26.5636,
      27.028,
      27.5156,
      28.0265,
      28.5373,
      29.0249,
      29.5126,
      30.0002,
      30.5342,
      30.9986,
      31.4398,
      31.9042,
      32.3918,
      32.9027,
      33.3903,
      33.8779,
      34.3655,
      34.8299,
      35.2943,
      35.8284,
      36.2463,
      36.6875,
      37.1751,
      37.6628,
      38.1039,
      38.5916,
      39.1024,
      39.59,
      40.0776,
      40.542,
      41.0064,
      41.5173,
      41.9585,
      42.4229,
      42.864,
      43.3517,
      43.8393,
      44.3501,
      44.8145,
      45.2789,
      45.7665,
      46.2309,
      46.7418,
      47.2526,
      47.7867,
      48.2278,
      48.6922,
      49.1799,
      49.6907,
      50.1783,
      50.6892,
      51.2,
      51.6876,
      52.1288,
      52.57,
      53.0112,
      53.4523,
      53.9864,
      54.474,
      54.9384,
      55.3564,
      55.8208,
      56.2852,
      56.796,
      57.2836,
      57.748,
      58.1892,
      58.6304,
      59.0716,
      59.5127,
      59.9771,
      60.4183,
      60.8827,
      61.3471,
      61.7883,
      62.2527,
      62.7171,
      63.1815,
      63.6691,
      64.1335,
      64.5979,
      65.0855,
      65.5732,
      66.0608,
      66.5948,
      67.0592,
      67.5236,
      67.988,
      68.4524,
      68.94,
      69.3812,
      69.8456,
      70.2868,
      70.7744,
      71.262,
      71.7032,
      72.1676,
      72.632,
      73.1196,
      73.584,
      74.0484,
      74.4896,
      74.9772,
      75.4416,
      75.9293,
      76.4401,
      76.9045,
      77.3689,
      77.8565,
      78.3673,
      78.855,
      79.3194,
      79.807,
      80.3178,
      80.759,
      81.2234,
      81.6878,
      82.129,
      82.6166,
      83.1042,
      83.5918,
      84.0562,
      84.5206,
      85.0083,
      85.5191,
      86.0067,
      86.4943,
      86.9355,
      87.3999,
      87.8875,
      88.3519,
      88.7699,
      89.2111,
      89.6755,
      90.1399,
      90.6275,
      91.1151,
      91.6027,
      92.0903,
      92.578,
      93.0656,
      93.5532,
      94.0176,
      94.4588,
      94.9232,
      95.4108,
      95.8752,
      96.3628,
      96.8272,
      97.2916,
      97.7328,
      98.2204,
      98.6848,
      99.1492,
      99.6368,
      100.1244,
      100.6353,
      101.0997,
      101.6337,
      102.1446,
      102.6322,
      103.0734,
      103.5146,
      103.9557,
      104.4666,
      105.0006,
      105.5347,
      106.0688,
      106.5564,
      107.0208,
      107.578,
      108.0192,
      108.5301,
      108.9712,
      109.4821,
      109.9465,
      110.4341,
      110.9217,
      111.3629,
      111.8505,
      112.3614,
      112.8258,
      113.2902,
      113.7546,
      114.219,
      114.6601,
      115.1245,
      115.6122,
      116.0766,
      116.5642,
      117.0518,
      117.5626,
      118.0502,
      118.5146,
      118.979,
      119.4667,
      119.9543,
      120.4419,
      120.9063,
      121.3939,
      121.8815,
      122.3692,
      122.8336,
      123.298,
      123.7159,
      124.1803,
      124.6679,
      125.1556,
      125.6432,
      126.154,
      126.6416,
      127.1293,
      127.5937,
      128.058,
      128.5224,
      129.0101,
      129.5441,
      130.0782,
      130.5658,
      131.0534,
      131.5178,
      131.9822,
      132.4698,
      132.9807,
      133.4915,
      133.9791,
      134.4203,
      134.8615,
      135.3027,
      135.7439,
      136.2315,
      136.7191,
      137.2067,
      137.6247,
      138.0891,
      138.5535,
      139.0179,
      139.5055,
      139.9699,
      140.4343,
      140.9219,
      141.3631,
      141.8043,
      142.2687,
      142.7331,
      143.1975,
      143.6386,
      144.0798,
      144.5442,
      145.0086,
      145.473,
      145.9374,
      146.4018,
      146.8894,
      147.3771,
      147.9111,
      148.3987,
      148.8863,
      149.374,
      149.8151,
      150.2795,
      150.7439,
      151.2316,
      151.6727,
      152.0907,
      152.5783,
      153.0892,
      153.5536,
      154.0644,
      154.5288,
      154.9932,
      155.4808,
      155.9452,
      156.4328,
      156.9205,
      157.4081,
      157.8725,
      158.3137,
      158.8013,
      159.3353,
      159.7765,
      160.3802,
      160.9143,
      161.4019,
      161.8663,
      162.4468,
      162.888,
      163.3756,
      163.8632,
      164.3508,
      164.8385,
      165.3029,
      165.7673,
      166.2549,
      166.7657,
      167.2301,
      167.6945,
      168.2054,
      168.693,
      169.2038,
      169.6914,
      170.1558,
      170.597,
      171.0382,
      171.5026,
      171.9902,
      172.4314,
      172.919,
      173.4066,
      173.8942,
      174.3819,
      174.8695,
      175.3571,
      175.8215,
      176.3091,
      176.7503,
      177.2147,
      177.7023,
      178.1435,
      178.5847,
      179.0491,
      179.5135,
      180.0011,
      180.4423,
      180.9067,
      181.3943,
      181.8587,
      182.3695,
      182.8339,
      183.2983,
      183.7627,
      184.2039,
      184.6219,
      185.0863,
      185.5739,
      186.0383,
      186.5259,
      186.9903,
      187.4315,
      187.8959,
      188.3603,
      188.8479,
      189.3355,
      189.8231,
      190.3107,
      190.7984,
      191.286,
      191.7736,
      192.2612,
      192.7256,
      193.19,
      193.6776,
      194.142,
      194.6297,
      195.1173,
      195.5817,
      196.0461,
      196.5105,
      196.9749,
      197.4625,
      197.9733,
      198.461,
      198.9254,
      199.413,
      199.8541,
      200.3185,
      200.7829,
      201.2473,
      201.735,
      202.2458,
      202.7334,
      203.2443,
      203.7551,
      204.1731,
      204.6375,
      205.1251,
      205.6127,
      206.1003,
      206.5647,
      207.0059,
      207.4471,
      207.9347,
      208.3527,
      208.8403,
      209.3279,
      209.8155,
      210.3496,
      210.7907,
      211.1855,
      211.6499,
      212.0446,
      212.5787,
      213.0663,
      213.5771,
      214.1344,
      214.622,
      215.0864,
      215.5973,
      216.1081,
      216.5957,
      217.0601,
      217.5478,
      218.0354,
      218.523,
      219.0106,
      219.5215,
      220.0091,
      220.4967,
      220.9611,
      221.4255,
      221.9131,
      222.3775,
      222.8651,
      223.3527,
      223.8404,
      224.328,
      224.8156,
      225.3032,
      225.7908
    ],
    "downbeats_s": [
      0.0929,
      1.9737,
      3.8545,
      5.8282,
      7.7322,
      9.7524,
      11.6564,
      13.5372,
      15.4645,
      17.4382,
      19.528,
      21.5017,
      23.2664,
      25.1472,
      27.028,
      29.0249,
      30.9986,
      32.9027,
      34.8299,
      36.6875,
      38.5916,
      40.542,
      42.4229,
      44.3501,
      46.2309,
      48.2278,
      50.1783,
      52.1288,
      53.9864,
      55.8208,
      57.748,
      59.5127,
      61.3471,
      63.1815,
      65.0855,
      67.0592,
      68.94,
      70.7744,
      72.632,
      74.4896,
      76.4401,
      78.3673,
      80.3178,
      82.129,
      84.0562,
      86.0067,
      87.8875,
      89.6755,
      91.6027,
      93.5532,
      95.4108,
      97.2916,
      99.1492,
      101.0997,
      103.0734,
      105.0006,
      107.0208,
      108.9712,
      110.9217,
      112.8258,
      114.6601,
      116.5642,
      118.5146,
      120.4419,
      122.3692,
      124.1803,
      126.154,
      128.058,
      130.0782,
      131.9822,
      133.9791,
      135.7439,
      137.6247,
      139.5055,
      141.3631,
      143.1975,
      145.0086,
      146.8894,
      148.8863,
      150.7439,
      152.5783,
      154.5288,
      156.4328,
      158.3137,
      160.3802,
      162.4468,
      164.3508,
      166.2549,
      168.2054,
      170.1558,
      171.9902,
      173.8942,
      175.8215,
      177.7023,
      179.5135,
      181.3943,
      183.2983,
      185.0863,
      186.9903,
      188.8479,
      190.7984,
      192.7256,
      194.6297,
      196.5105,
      198.461,
      200.3185,
      202.2458,
      204.1731,
      206.1003,
      207.9347,
      209.8155,
      211.6499,
      213.5771,
      215.5973,
      217.5478,
      219.5215,
      221.4255,
      223.3527,
      225.3032
    ]
  }
};

interface SilhouetteBeatPlan {
  readonly acts: readonly ActPaletteKey[];
  readonly b2Start: number;
  readonly b2End: number;
  readonly b3Start: number;
  readonly b3End: number;
  readonly b4Start: number;
  readonly b4End: number;
  readonly b5Start: number;
  readonly endFrame: number;
  readonly shots: readonly StoryShot[];
  readonly shakes: readonly CameraShakeSpec[];
  readonly walkB1: WalkSpec;
  readonly walkB5: WalkSpec;
  readonly chainCutStrike: StrikeSpec;
  readonly chainSpec: ChainSpec;
  readonly duelStrike: StrikeSpec;
  readonly enemyWalk: WalkSpec;
  readonly enemyClashSpec: ClashReactionSpec;
  readonly duelImpactPoint: {readonly x: number; readonly y: number};
  readonly dramaKeys: readonly DramaKey[];
  readonly stamps: readonly ChronicleStampSpec[];
  readonly quotes: readonly BriefingBarSpec[];
}

function buildBeatPlan(time: BuildManifestContext['time']): SilhouetteBeatPlan {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');
  const endFrame = time.totalFrames;

  const b2Start = Math.max(b1.to + 10, b2.from - 14);
  const b3Start = Math.max(b2.to + 10, b3.from - 16);
  const b4Start = Math.max(b3.to + 10, b4.from - 12);
  const b5Start = Math.max(b4.to + 10, b5.from - 14);

  const b1End = b2Start - 1;
  const b2End = b3Start - 1;
  const b3End = b4Start - 1;
  const b4End = b5Start - 1;

  const b1Span = b1End;
  const b2Span = b2End - b2Start + 1;
  const b3Span = b3End - b3Start + 1;
  const b4Span = b4End - b4Start + 1;
  const b5Span = endFrame - b5Start + 1;

  const s1End = Math.min(b1End - 24, Math.max(24, Math.round(b1Span * 0.49)));
  const s2Start = s1End + 1;

  const s3End = Math.min(b2End - 36, b2Start + Math.max(16, Math.round(b2Span * 0.38)));
  const s4Start = s3End + 1;
  const s4End = Math.min(b2End - 12, s4Start + Math.max(26, Math.round(b2Span * 0.39)));
  const s5Start = s4End + 1;

  const s6End = Math.min(b3End - 36, b3Start + Math.max(18, Math.round(b3Span * 0.36)));
  const s7Start = s6End + 1;
  const s7End = Math.min(b3End - 10, s7Start + Math.max(24, Math.round(b3Span * 0.43)));
  const s8Start = s7End + 1;

  const s9End = Math.min(b4End - 14, b4Start + Math.max(18, Math.round(b4Span * 0.5)));
  const s10Start = s9End + 1;

  const s4Span = s4End - s4Start;
  const chainApproach = Math.max(b2Start, s4Start - Math.round(b2Span * 0.08));
  const chainWindup = Math.min(s4End - 14, Math.max(chainApproach + 4, s4Start + Math.round(s4Span * 0.13)));
  const chainSlash = Math.min(s4End - 9, Math.max(chainWindup + 4, s4Start + Math.round(s4Span * 0.35)));
  const chainCutImpact = Math.min(s4End - 5, Math.max(chainSlash + 4, s4Start + Math.round(s4Span * 0.49)));
  const chainRecover = Math.max(chainCutImpact + 6, s4End);

  const s7Span = s7End - s7Start;
  const duelApproach = Math.max(b3Start, s7Start - Math.round(b3Span * 0.06));
  const duelWindup = Math.min(s7End - 14, Math.max(duelApproach + 4, s7Start + Math.round(s7Span * 0.14)));
  const slashCue = Math.min(s7End - 9, Math.max(duelWindup + 4, s7Start + Math.round(s7Span * 0.35)));
  const duelImpact = Math.min(s7End - 5, Math.max(slashCue + 4, s7Start + Math.round(s7Span * 0.49)));
  // Keep the clang where it was. Spend the extra time loading the shoulder, not waving the blade.
  const duelSlash = Math.max(slashCue, duelImpact - 6);
  const duelRecover = Math.max(duelImpact + 6, s7End);

  const shots: StoryShot[] = [
    {
      id: 'sc-s1-wide-dusk',
      fromFrame: 1,
      toFrame: s1End,
      scale: 'wide',
      cx: 1080,
      cy: 560,
      zoom: 1.0,
      motion: {kind: 'push', toZoom: 1.14, toCx: 1240, toCy: 550},
    },
    {
      id: 'sc-s2-med-walk',
      fromFrame: s2Start,
      toFrame: b1End,
      scale: 'medium',
      cx: 1380,
      cy: 575,
      zoom: 1.24,
      cutMode: 'cut',
      motion: {kind: 'track', toCx: 1160, toCy: 565, toZoom: 1.32},
    },
    {
      id: 'sc-s3-med-chain',
      fromFrame: b2Start,
      toFrame: s3End,
      scale: 'medium',
      cx: 1030,
      cy: 575,
      zoom: 1.14,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.24, toCx: 990, toCy: 585},
    },
    {
      id: 'sc-s4-cu-chain-cut',
      fromFrame: s4Start,
      toFrame: s4End,
      scale: 'close-up',
      cx: 960,
      cy: 585,
      zoom: 1.28,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.42, toCx: 940, toCy: 600},
    },
    {
      id: 'sc-s5-wide-chain-fall',
      fromFrame: s5Start,
      toFrame: b2End,
      scale: 'wide',
      cx: 860,
      cy: 595,
      zoom: 1.12,
      cutMode: 'cut',
      motion: {kind: 'pull', toZoom: 1.0, toCx: 920, toCy: 570},
    },
    {
      id: 'sc-s6-wide-duel-approach',
      fromFrame: b3Start,
      toFrame: s6End,
      scale: 'wide',
      cx: 1080,
      cy: 575,
      zoom: 1.08,
      cutMode: 'cut',
      motion: {kind: 'track', toCx: 1120, toCy: 575, toZoom: 1.2},
    },
    {
      id: 'sc-s7-cu-duel-clash',
      fromFrame: s7Start,
      toFrame: s7End,
      scale: 'close-up',
      cx: 1120,
      cy: 540,
      zoom: 1.36,
      cutMode: 'cut',
      motion: {kind: 'pull', toZoom: 1.2, toCx: 1080, toCy: 550},
    },
    {
      id: 'sc-s8-med-crimson-breath',
      fromFrame: s8Start,
      toFrame: b3End,
      scale: 'medium',
      cx: 1220,
      cy: 565,
      zoom: 1.28,
      cutMode: 'ease',
      transitionFrames: Math.min(12, Math.max(1, b3End - s8Start)),
      motion: {kind: 'hold-drift', amp: 7, rotDeg: 0.25, seed: 'sc-s8'},
    },
    {
      id: 'sc-s9-med-memory',
      fromFrame: b4Start,
      toFrame: s9End,
      scale: 'medium',
      cx: 1180,
      cy: 570,
      zoom: 1.22,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.34, toCx: 1140, toCy: 550},
    },
    {
      id: 'sc-s10-cu-salute',
      fromFrame: s10Start,
      toFrame: b4End,
      scale: 'close-up',
      cx: 1255,
      cy: 475,
      zoom: 1.48,
      cutMode: 'cut',
      motion: {kind: 'pull', toZoom: 1.28, toCx: 1190, toCy: 515},
    },
    {
      id: 'sc-s11-ewide-dawn',
      fromFrame: b5Start,
      toFrame: endFrame,
      scale: 'extreme-wide',
      cx: 1240,
      cy: 560,
      zoom: 1.18,
      cutMode: 'cut',
      motion: {kind: 'pull', toZoom: 0.96, toCx: 1020, toCy: 530},
    },
  ];

  const shakes: CameraShakeSpec[] = [
    {impactFrame: chainCutImpact, durationFrames: 14, ampX: 18, ampY: 16, rotDeg: 1.1, seed: 'chain-cut-shake'},
    {impactFrame: duelImpact, durationFrames: 16, ampX: 24, ampY: 15, rotDeg: 1.4, seed: 'duel-clash-shake'},
  ];

  const walkB1: WalkSpec = {
    fromFrame: s2Start + 1,
    toFrame: Math.max(s2Start + 10, b1End - 15),
    fromX: 1480,
    toX: 1160,
    stepFrames: 18,
    strideAmp: 26,
    bounceAmp: 9,
    leanDeg: 6,
    facing: -1,
    footReachPx: 118,
    ease: 'easeInOut',
  };

  const chainCutStrike: StrikeSpec = {
    approachFromFrame: chainApproach,
    windupFrame: chainWindup,
    slashFrame: chainSlash,
    impactFrame: chainCutImpact,
    recoverEndFrame: chainRecover,
    hitStopFrames: 3,
    startX: 1165,
    strikeX: 1110,
    facing: -1,
    arcStartDeg: -145,
    arcEndDeg: -312,
    seed: 'sc-chain-cut',
  };

  const chainHitPose = evalStrikeAction(chainCutImpact, chainCutStrike);
  const heroChainBlade = evalSilhouetteWeaponWorld({
    x: chainHitPose.worldX,
    y: 848,
    scale: 1,
    facing: -1,
    weapon: 'halberd',
    strikePose: chainHitPose,
  });

  const chainSpec: ChainSpec = {
    ax: Math.round(heroChainBlade.bladeMidX - 230),
    ay: Math.round(heroChainBlade.bladeMidY - 34),
    bx: Math.round(heroChainBlade.bladeMidX + 230),
    by: Math.round(heroChainBlade.bladeMidY - 22),
    links: 15,
    sag: 28,
    cutIndex: 7,
    cutFrame: chainCutImpact,
    gravity: 1180,
  };

  const duelStrike: StrikeSpec = {
    approachFromFrame: duelApproach,
    windupFrame: duelWindup,
    slashFrame: duelSlash,
    impactFrame: duelImpact,
    recoverEndFrame: duelRecover,
    hitStopFrames: 3,
    startX: 1465,
    strikeX: 1410,
    facing: -1,
    arcStartDeg: -142,
    arcEndDeg: -268,
    seed: 'sc-duel-clash',
  };

  const enemyClashSpec: ClashReactionSpec = {
    impactFrame: duelImpact,
    durationFrames: 36,
    knockbackPx: 175,
    pushDir: -1,
    guardArmDeg: 54,
    hitStopFrames: 3,
  };

  const duelHitPose = evalStrikeAction(duelImpact, duelStrike);
  const heroDuelBlade = evalSilhouetteWeaponWorld({
    x: duelHitPose.worldX,
    y: 848,
    scale: 1,
    facing: -1,
    weapon: 'halberd',
    strikePose: duelHitPose,
  });
  const enemyGuardOffset = evalSilhouetteWeaponWorld({
    x: 0,
    y: 848,
    scale: 0.96,
    facing: 1,
    pose: 'stride',
    weapon: 'blade',
    clashPose: evalClashReaction(duelImpact, enemyClashSpec),
  });
  const enemyClashX = Math.round(heroDuelBlade.bladeMidX - enemyGuardOffset.bladeMidX);

  const enemyWalk: WalkSpec = {
    fromFrame: b3Start + 6,
    toFrame: Math.max(b3Start + 18, duelWindup),
    fromX: enemyClashX - 240,
    toX: enemyClashX,
    stepFrames: 15,
    strideAmp: 28,
    bounceAmp: 8,
    leanDeg: 9,
    facing: 1,
    footReachPx: 115,
    ease: 'decel',
  };

  const walkB5: WalkSpec = {
    fromFrame: b5Start + 14,
    toFrame: b5Start + Math.min(92, Math.max(24, Math.round(b5Span * 0.32))),
    fromX: 1340,
    toX: 1165,
    stepFrames: 20,
    strideAmp: 24,
    bounceAmp: 8,
    leanDeg: 5,
    facing: -1,
    footReachPx: 112,
    ease: 'easeInOut',
  };

  const dramaKeys: DramaKey[] = [
    {frame: 1, expression: 'focused', headPitchDeg: -2},
    {frame: b4Start, expression: 'weary', headPitchDeg: 15, transitionFrames: 16},
    {frame: Math.max(b4Start + 1, s10Start - 3), expression: 'resolved', headPitchDeg: -5, transitionFrames: 18},
    {frame: b5Start, expression: 'resolved', headPitchDeg: -3, transitionFrames: 14},
  ];

  const acts: ActPaletteKey[] = [
    {frame: 1, mood: 'dusk-amber'},
    {frame: b2Start, mood: 'midnight-slate', transitionFrames: 24},
    {frame: b3Start, mood: 'crisis-crimson', transitionFrames: 22},
    {frame: b4Start, mood: 'memory-warm', transitionFrames: 26},
    {frame: b5Start, mood: 'dawn-gold', transitionFrames: 30},
  ];

  const stamps: ChronicleStampSpec[] = [
    {
      variant: 'location-dash',
      id: 'sc-stamp-b1',
      text: '今州关 · 弯刀之役后',
      fromFrame: Math.max(24, b1.from),
      toFrame: b2Start - 10,
      color: SILHOUETTE_COLORS.rimGold,
    },
    {
      variant: 'location-dash',
      id: 'sc-stamp-b5',
      text: '破晓 · 归途犹在',
      fromFrame: b5Start + 10,
      toFrame: endFrame - 12,
      color: SILHOUETTE_COLORS.rimGold,
    },
  ];

  const quotes: BriefingBarSpec[] = [
    {
      id: 'sc-quote-b2',
      headline: '十年前那道急令',
      subline: '他把退路留给了百姓',
      fromFrame: b2Start + 8,
      toFrame: b3Start - 10,
      placement: 'mid-left',
      variant: 'poetic-serif',
      accentColor: '#7FA9D6',
    },
    {
      id: 'sc-quote-b3',
      headline: '长戟未曾离手',
      subline: '山谷火光再燃',
      fromFrame: b3Start + 8,
      toFrame: b4Start - 10,
      placement: 'upper-left',
      variant: 'poetic-serif',
      accentColor: '#EA5E44',
    },
    {
      id: 'sc-quote-b4',
      headline: '故人在光中回望',
      subline: '为生者亦为逝者',
      fromFrame: b4Start + 8,
      toFrame: b5Start - 10,
      placement: 'mid-left',
      variant: 'poetic-serif',
      accentColor: '#F5C469',
    },
    {
      id: 'sc-quote-b5',
      headline: '关山尽处的微光',
      fromFrame: Math.min(b5Start + 75, endFrame - 150),
      toFrame: endFrame - 14,
      placement: 'mid-left',
      variant: 'poetic-serif',
      accentColor: SILHOUETTE_COLORS.rimGold,
    },
  ];

  return {
    acts,
    b2Start,
    b2End,
    b3Start,
    b3End,
    b4Start,
    b4End,
    b5Start,
    endFrame,
    shots,
    shakes,
    walkB1,
    walkB5,
    chainCutStrike,
    chainSpec,
    duelStrike,
    enemyWalk,
    enemyClashSpec,
    duelImpactPoint: {x: heroDuelBlade.bladeMidX, y: heroDuelBlade.bladeMidY},
    dramaKeys,
    stamps,
    quotes,
  };
}

function buildManifest({manifest, time, width, height}: BuildManifestContext): void {
  const plan = buildBeatPlan(time);
  const duel = plan.duelStrike;
  manifest.action({id:'blade', from:duel.slashFrame, contact:duel.impactFrame,
    to:duel.impactFrame+3, sound:'blade_clash',
    sample:f => (evalStrikeAction(f,duel).weaponAngleDeg-duel.arcStartDeg!)/(duel.arcEndDeg!-duel.arcStartDeg!)});
  manifest.shotStarts(...plan.shots.map((shot) => shot.fromFrame));
  const zones = getNarrativeZones(width, height);

  for (const s of plan.stamps) registerStampText(manifest, s, zones);
  for (const q of plan.quotes) registerBriefingText(manifest, q, zones);

  const rawEvents: Array<{type: Parameters<typeof emitSilhouetteEvents>[1][number]['type']; frame: number; gain?: number; pan?: number}> = [
    {type: 'ember_whoosh', frame: 27, gain: 0.58, pan: 0.1},
    ...collectFootstepFrames(plan.walkB1).map((s) => ({type: 'footstep_gravel' as const, frame: s.frame, gain: 0.45, pan: 0.15})),
    {type: 'blade_unsheathe', frame: plan.chainCutStrike.windupFrame, gain: 0.68, pan: -0.15},
    {type: 'blade_ink_slash', frame: plan.chainCutStrike.slashFrame, gain: 0.72, pan: -0.1},
    {type: 'chain_snap', frame: plan.chainSpec.cutFrame, gain: 0.85, pan: -0.2},
    {type: 'ember_whoosh', frame: plan.b3Start, gain: 0.64, pan: 0},
    ...collectFootstepFrames(plan.enemyWalk).map((s) => ({type: 'footstep_gravel' as const, frame: s.frame, gain: 0.42, pan: -0.25})),
    {type: 'blade_unsheathe', frame: plan.duelStrike.windupFrame, gain: 0.66, pan: 0.15},
    {type: 'blade_clash', frame: plan.duelStrike.impactFrame, gain: 0.88, pan: 0},
    {type: 'heartbeat_pulse', frame: plan.b4Start, gain: 0.62, pan: 0},
    {type: 'ember_whoosh', frame: plan.b5Start, gain: 0.62, pan: 0.12},
    ...collectFootstepFrames(plan.walkB5).map((s) => ({type: 'footstep_gravel' as const, frame: s.frame, gain: 0.44, pan: 0.1})),
    {type: 'thud', frame: plan.walkB5.toFrame + 4, gain: 0.62, pan: 0.05},
  ];
  rawEvents.sort((a, b) => a.frame - b.frame);
  emitSilhouetteEvents(manifest, rawEvents);
}

const SilhouetteCinemaScene: React.FC = () => {
  const {frame, width, height, time} = useFilm();
  const plan = React.useMemo(() => buildBeatPlan(time), [time]);
  const shot = evaluateShotTrack(frame, plan.shots, plan.shakes);
  const drama = evalDramaPose(frame, plan.dramaKeys, {seed: 'sc-hero'});

  const inB1 = frame < plan.b2Start;
  const inB2 = frame >= plan.b2Start && frame < plan.b3Start;
  const inB3 = frame >= plan.b3Start && frame < plan.b4Start;
  const inB4 = frame >= plan.b4Start && frame < plan.b5Start;
  const inB5 = frame >= plan.b5Start;

  const horizonDrop = 0.68 - 0.04 * seg(frame, plan.b5Start, plan.endFrame);
  const act2Weight =
    frame >= plan.b2Start && frame <= plan.b2End
      ? clamp01(Math.min((frame - plan.b2Start) / 14, (plan.b2End - frame) / 14))
      : 0;
  const act3Weight =
    frame >= plan.b3Start && frame <= plan.b3End
      ? clamp01(Math.min((frame - plan.b3Start) / 14, (plan.b3End - frame) / 14))
      : 0;

  const beamSwing = fbm1('sc-beam', frame / 24, 2) * 7;

  const walkB1 = evalWalkCycle(frame, plan.walkB1);
  const walkB5 = evalWalkCycle(frame, plan.walkB5);
  const chainStrike = evalStrikeAction(frame, plan.chainCutStrike);
  const chainState = evalSeverableChain(frame, plan.chainSpec);

  const enemyWalk = evalWalkCycle(frame, plan.enemyWalk);
  const duelStrike = evalStrikeAction(frame, plan.duelStrike);
  const enemyClash = evalClashReaction(frame, plan.enemyClashSpec);

  let heroX = 1480;
  let heroPose: 'watcher' | 'stride' | 'salute' = 'watcher';
  let activeWalk: typeof walkB1 | undefined;
  let activeStrike: typeof chainStrike | undefined;
  let activeStrikeContact: number | undefined;

  if (inB1) {
    heroX = frame < plan.walkB1.fromFrame ? 1480 : walkB1.worldX;
    if (walkB1.active) {
      activeWalk = walkB1;
      heroPose = 'stride';
    }
  } else if (inB2) {
    activeStrike = chainStrike;
    activeStrikeContact = plan.chainCutStrike.impactFrame;
    heroX = chainStrike.worldX;
    heroPose = 'stride';
  } else if (inB3) {
    activeStrike = duelStrike;
    activeStrikeContact = plan.duelStrike.impactFrame;
    heroX = duelStrike.worldX;
    heroPose = 'stride';
  } else if (inB4) {
    heroX = 1320;
    heroPose = frame >= plan.b4Start + 106 ? 'salute' : 'watcher';
  } else {
    heroX = frame < plan.walkB5.fromFrame ? 1340 : walkB5.worldX;
    if (walkB5.active) {
      activeWalk = walkB5;
      heroPose = 'stride';
    }
  }

  const accentColor = inB3 ? '#D44834' : inB5 ? '#E8BA6B' : SILHOUETTE_COLORS.tealLining;

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden'}}>
      <SilhouetteStage
        acts={plan.acts}
        horizonY={horizonDrop}
        camera={shot.camera}
        showArmy={frame < plan.b2Start || frame >= plan.b5Start - 16}
      >
        {act2Weight > 0.01 && (
          <g opacity={act2Weight}>
            <ShutterWindowLight cx={1040} cy={315} radius={225} beamAngle={beamSwing} />
          </g>
        )}

        {act3Weight > 0.01 && (() => {
          const sway = fbm1('sc-fire-sway', frame / 10, 2) * 26;
          const lick = fbm1('sc-fire-lick', frame / 6.5, 2) * 18;
          const drift = fbm1('sc-fire-drift', frame / 15, 2) * 14;
          const glowPulse = 0.86 + fbm1('sc-fire-pulse', frame / 8, 2) * 0.14;
          return (
            <g opacity={act3Weight}>
              <defs>
                <radialGradient id="sc-campfire-ground" cx="0.5" cy="0.72" r="0.58">
                  <stop offset="0%" stopColor="#FF9638" stopOpacity="0.46" />
                  <stop offset="42%" stopColor="#C93A18" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#52100E" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="sc-campfire-core" cx="0.5" cy="0.78" r="0.55">
                  <stop offset="0%" stopColor="#FFE8A6" stopOpacity="0.92" />
                  <stop offset="48%" stopColor="#FF7A24" stopOpacity="0.58" />
                  <stop offset="100%" stopColor="#A61D12" stopOpacity="0" />
                </radialGradient>
              </defs>
              <ellipse cx={846 + sway * 0.2} cy={792} rx={210 * glowPulse} ry={138 * glowPulse} fill="url(#sc-campfire-ground)" />
              <ellipse cx={846} cy={832} rx={152 * glowPulse} ry={28} fill="#FF7B2B" opacity={0.22 * glowPulse} />
              <path
                d={`M 730 834 C 722 778 ${748 + sway * 0.4} 702 ${772 + sway * 0.8} 632 C 788 688 ${804 - lick * 0.3} 670 ${820 + drift * 0.5} 588 C 844 654 ${862 + sway * 0.6} 636 ${876 + lick * 0.9} 556 C 896 638 ${916 + drift * 0.4} 672 ${928 + sway * 0.5} 628 C 948 696 966 772 958 834 Z`}
                fill="#7D1812"
                opacity={0.58}
              />
              <path
                d={`M 748 834 C 742 786 ${766 + sway * 0.35} 724 ${790 + lick * 0.6} 668 C 804 714 ${822 - sway * 0.25} 692 ${838 + sway * 0.55} 618 C 856 676 ${876 + lick * 0.5} 658 ${890 + sway * 0.7} 604 C 908 668 ${926 - lick * 0.3} 706 ${936 + drift * 0.4} 678 C 948 730 952 788 944 834 Z`}
                fill="#D9481A"
                opacity={0.78}
              />
              <path
                d={`M 776 834 C 774 794 ${796 + lick * 0.45} 752 ${818 + sway * 0.4} 708 C 832 746 ${848 + sway * 0.3} 720 ${864 + lick * 0.5} 664 C 882 716 ${900 - sway * 0.2} 748 ${916 + drift * 0.35} 726 C 924 766 926 802 918 834 Z`}
                fill="url(#sc-campfire-core)"
              />
              {[0, 1, 2, 3, 4].map((i) => {
                const ph = (frame * 0.045 + i * 0.21) % 1;
                const sx = 795 + i * 24 + Math.sin(frame * 0.11 + i * 1.9) * 18 + sway * ph * 0.65;
                const sy = 760 - ph * 220;
                return (
                  <circle
                    key={i}
                    cx={sx.toFixed(1)}
                    cy={sy.toFixed(1)}
                    r={(3.6 * (1 - ph * 0.65)).toFixed(2)}
                    fill={i % 2 === 0 ? '#FFE299' : '#FF8F3D'}
                    opacity={(Math.sin(ph * Math.PI) * 0.85).toFixed(2)}
                  />
                );
              })}
            </g>
          );
        })()}

        {!inB2 && (
          <TatteredWarBanner
            x={inB5 || inB4 ? 975 : 1248}
            y={inB5 || inB4 ? 842 : 824}
            height={370}
            tiltDeg={6}
            bannerColor={inB3 ? '#1B0D14' : '#142630'}
            rimColor={inB3 ? '#FF824A' : SILHOUETTE_COLORS.rimGold}
          />
        )}

        {inB2 && (
          <>
            <line x1={plan.chainSpec.ax} y1={plan.chainSpec.ay - 18} x2={plan.chainSpec.ax} y2={848} stroke="#131B28" strokeWidth={18} />
            <line x1={plan.chainSpec.bx} y1={plan.chainSpec.by - 16} x2={plan.chainSpec.bx} y2={852} stroke="#131B28" strokeWidth={18} />
            <SeverableChainProp chain={chainState} strokeColor="#0C131D" rimColor="#8EB8E8" linkRadius={16} />
          </>
        )}

        <MemoryGlowFigure
          x={960}
          y={848}
          startFrame={plan.b4Start}
          endFrame={plan.b4End}
          glowColor="#FFCA6B"
        />

        {inB3 && (
          <SilhouetteActor
            idPrefix="sc-enemy"
            x={enemyWalk.worldX}
            y={848}
            scale={0.96}
            facing={1}
            pose="stride"
            weapon="blade"
            accentColor="#8C2318"
            rimColor="#F4946C"
            walkPose={enemyWalk.active ? enemyWalk : undefined}
            clashPose={enemyClash}
          />
        )}

        <SilhouetteActor
          idPrefix="sc-hero"
          x={heroX}
          y={848}
          scale={1.0}
          facing={-1}
          pose={heroPose}
          weapon="halberd"
          accentColor={accentColor}
          rimColor={SILHOUETTE_COLORS.rimGold}
          walkPose={activeWalk}
          strikePose={activeStrike}
          actionContactFrame={activeStrikeContact}
          dramaPose={drama}
        />

        {inB1 && <FootstepGroundVfx contacts={walkB1.footContacts} y={848} kind="dust" color="#D6A96E" />}
        {inB5 && <FootstepGroundVfx contacts={walkB5.footContacts} y={848} kind="dust" color="#F0CA7A" />}

        {inB2 && chainStrike.slashTrail.visible && (
          <SlashArcVfx
            cx={chainState.cutX + 160}
            cy={chainState.cutY - 145}
            radius={220}
            startDeg={90 + chainStrike.slashTrail.startDeg}
            endDeg={90 + chainStrike.slashTrail.endDeg}
            width={chainStrike.slashTrail.width}
            opacity={chainStrike.slashTrail.opacity}
            color="#88C8FF"
          />
        )}
        {inB2 && (
          <ImpactBurstVfx
            x={chainState.cutX}
            y={chainState.cutY}
            intensity={chainStrike.impactIntensity}
            sparks={chainStrike.sparks}
            shockwaveRadius={chainStrike.shockwaveRadius}
            shockwaveOpacity={chainStrike.shockwaveOpacity}
            color="#9FD8FF"
          />
        )}

        {inB3 && duelStrike.slashTrail.visible && (
          <SlashArcVfx
            cx={plan.duelImpactPoint.x + 170}
            cy={plan.duelImpactPoint.y - 30}
            radius={195}
            startDeg={90 + duelStrike.slashTrail.startDeg}
            endDeg={90 + duelStrike.slashTrail.endDeg}
            width={duelStrike.slashTrail.width}
            opacity={duelStrike.slashTrail.opacity}
            color="#FF8E4A"
          />
        )}
        {inB3 && (
          <ImpactBurstVfx
            x={plan.duelImpactPoint.x}
            y={plan.duelImpactPoint.y}
            intensity={duelStrike.impactIntensity}
            sparks={duelStrike.sparks}
            shockwaveRadius={duelStrike.shockwaveRadius}
            shockwaveOpacity={duelStrike.shockwaveOpacity}
            color="#FFCC66"
          />
        )}

        <EmberField
          count={inB3 ? 58 : 38}
          seed="sc-embers"
          color={inB2 ? '#7CB4EC' : SILHOUETTE_COLORS.horizonGlow}
        />
      </SilhouetteStage>

      {plan.stamps.map((s) =>
        s.variant === 'location-dash' ? (
          <SilhouetteStamp
            key={s.id}
            id={s.id}
            text={s.text}
            fromFrame={s.fromFrame}
            toFrame={s.toFrame}
            color={s.color}
          />
        ) : null
      )}

      {plan.quotes.map((q) => (
        <SilhouetteQuote
          key={q.id}
          id={q.id}
          headline={q.headline}
          subline={q.subline}
          fromFrame={q.fromFrame}
          toFrame={q.toFrame}
          placement={q.placement}
          accentColor={q.accentColor}
        />
      ))}

      <SilhouetteSubtitles highlights={['今州关', '长戟', '微光', '回家']} />
    </div>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'silhouette-cinema',
  slug: 'demo-silhouette-cinema',
  defaultAudioSrc: 'demo-audio/silhouette-cinema.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: SilhouetteCinemaScene,
});
