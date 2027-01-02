import React from 'react';
import {
  defineFilm,
  type BuildManifestContext,
  type ScriptJson,
  type Timeline,
  type TimeHelper,
  useFilm,
} from '../../core';
import {
  type CameraShakeSpec,
  type ClashReactionSpec,
  collectFootstepFrames,
  evalClashReaction,
  evalStrikeAction,
  evaluateShotTrack,
  evalWalkCycle,
  type StoryShot,
  type StrikeSpec,
  type WalkSpec,
} from '../../core/narrative';
import {
  emitPopUpBookEvents,
  emitPopUpBookTextEvents,
  evalPopUpWeaponWorld,
  PopUpAtmosphere,
  PopUpBookPlate,
  type PopUpBookPlateSpec,
  PopUpBookStage,
  PopUpBookSubtitles,
  PopUpFigure,
  PopUpFoldedPavilion,
  PopUpLanternPost,
  PopUpMountainRange,
  PopUpPineTree,
  PopUpSealChain,
  PopUpSwordSwarm,
  PopUpTotemPillar,
  PopUpTerrainSpread,
  PopUpWaveBank,
  POPUP_PALETTE,
} from '../../styles/popup-book';
import {actionAt} from '../../core/narrative/action';

const WORLD_UNIT = 0.0046;

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "纸影万剑台：手工立体书剧场",
  "title": "翻开这本手工立体书",
  "mood": "epic",
  "sources": [
    {
      "id": "src-pb",
      "title": "手工立体书分镜构想",
      "url": "inline://popup-book-storyboard"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "展开立体书页并立起远山、松林与海浪纸幕",
      "sourceIds": [
        "src-pb"
      ],
      "visual": "暖金斜阳下的羊皮纸书页展开，远山浮雕、十字插接松树与四层海浪沿折痕弹簧立起。",
      "narration": [
        "几张裁开的卡纸，怎么撑起一座凌空万剑的立体书剧场？",
        "先展开层叠的羊皮纸页，让十字松树与海浪沿折痕立起。",
        "微距镜头缓缓推进，整座纸艺天地立刻长出了真实景深。"
      ]
    },
    {
      "id": "B02",
      "intent": "折叠亭台与浮雕图腾沿折线展开并投出暖色柔影",
      "sourceIds": [
        "src-pb"
      ],
      "visual": "两侧折纸亭台先展山墙再合屋顶，四座多层浮雕图腾柱直立，在桌面投出暖琥珀阴影。",
      "narration": [
        "折纸亭台先展左右山墙，双坡瓦顶和图腾柱再沿折线弹直。",
        "斜阳掠过哑光纤维纸面，每道切口都投出柔和的暖褐长影。"
      ]
    },
    {
      "id": "B03",
      "intent": "分层纸偶踏步登场并斩断悬空封印纸链",
      "sourceIds": [
        "src-pb"
      ],
      "visual": "靛青剑士纸偶沿石径走上台阶，挥剑震退顿帧斩断横跨舞台的封印纸链。",
      "narration": [
        "剑士纸偶踩上石阶，每一步都在纸地上留下清晰落影。",
        "长剑斜斩落定的瞬间，横在场中的封印纸链应声崩断坠落。"
      ]
    },
    {
      "id": "B04",
      "intent": "双偶交锋与十柄金剑环绕升空收束全景",
      "sourceIds": [
        "src-pb"
      ],
      "visual": "朱砂劲敌迎锋格挡震退，十柄浮雕金剑在暖光里环绕盘旋，微距镜头拉远收幕。",
      "narration": [
        "红衣劲敌随即迎锋架住，十柄金剑在斜阳里齐齐浮空盘旋。",
        "镜头缓缓拉远收束，|整本立体书就像一座被翻活的手工戏台。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1488,
  "sentences": [
    {
      "id": "S01",
      "from": 27,
      "to": 150,
      "text": "几张裁开的卡纸，怎么撑起一座凌空万剑的立体书剧场？",
      "subs": [
        {
          "from": 27,
          "to": 150,
          "text": "几张裁开的卡纸，怎么撑起一座凌空万剑的立体书剧场？",
          "chars": [
            27,
            27,
            36,
            36,
            44,
            46,
            46,
            46,
            66,
            66,
            73,
            79,
            83,
            86,
            93,
            93,
            105,
            105,
            116,
            121,
            121,
            131,
            131,
            131,
            131
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 165,
      "to": 305,
      "text": "先展开层叠的羊皮纸页，让十字松树与海浪沿折痕立起。",
      "subs": [
        {
          "from": 165,
          "to": 305,
          "text": "先展开层叠的羊皮纸页，让十字松树与海浪沿折痕立起。",
          "chars": [
            165,
            170,
            170,
            180,
            180,
            189,
            194,
            194,
            194,
            207,
            207,
            218,
            228,
            228,
            238,
            238,
            252,
            256,
            256,
            271,
            279,
            279,
            289,
            289,
            289
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 314,
      "to": 457,
      "text": "微距镜头缓缓推进，整座纸艺天地立刻长出了真实景深。",
      "subs": [
        {
          "from": 314,
          "to": 457,
          "text": "微距镜头缓缓推进，整座纸艺天地立刻长出了真实景深。",
          "chars": [
            314,
            314,
            321,
            321,
            333,
            333,
            345,
            345,
            345,
            365,
            372,
            378,
            378,
            387,
            387,
            402,
            402,
            414,
            420,
            424,
            429,
            429,
            442,
            442,
            442
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S04",
      "from": 482,
      "to": 634,
      "text": "折纸亭台先展左右山墙，双坡瓦顶和图腾柱再沿折线弹直。",
      "subs": [
        {
          "from": 482,
          "to": 634,
          "text": "折纸亭台先展左右山墙，双坡瓦顶和图腾柱再沿折线弹直。",
          "chars": [
            482,
            482,
            482,
            493,
            500,
            500,
            514,
            514,
            522,
            522,
            522,
            546,
            553,
            557,
            557,
            569,
            574,
            574,
            574,
            592,
            600,
            606,
            606,
            617,
            617,
            617
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 643,
      "to": 784,
      "text": "斜阳掠过哑光纤维纸面，每道切口都投出柔和的暖褐长影。",
      "subs": [
        {
          "from": 643,
          "to": 784,
          "text": "斜阳掠过哑光纤维纸面，每道切口都投出柔和的暖褐长影。",
          "chars": [
            643,
            643,
            655,
            655,
            662,
            662,
            674,
            674,
            685,
            685,
            685,
            699,
            706,
            710,
            710,
            727,
            733,
            733,
            745,
            745,
            756,
            760,
            766,
            772,
            772,
            772
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S06",
      "from": 813,
      "to": 941,
      "text": "剑士纸偶踩上石阶，每一步都在纸地上留下清晰落影。",
      "subs": [
        {
          "from": 813,
          "to": 941,
          "text": "剑士纸偶踩上石阶，每一步都在纸地上留下清晰落影。",
          "chars": [
            813,
            813,
            813,
            827,
            832,
            832,
            841,
            841,
            841,
            858,
            866,
            869,
            877,
            881,
            886,
            891,
            891,
            907,
            907,
            919,
            919,
            930,
            930,
            930
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S07",
      "from": 950,
      "to": 1101,
      "text": "长剑斜斩落定的瞬间，横在场中的封印纸链应声崩断坠落。",
      "subs": [
        {
          "from": 950,
          "to": 1101,
          "text": "长剑斜斩落定的瞬间，横在场中的封印纸链应声崩断坠落。",
          "chars": [
            950,
            950,
            963,
            969,
            974,
            974,
            983,
            986,
            986,
            986,
            1005,
            1011,
            1017,
            1024,
            1029,
            1033,
            1033,
            1044,
            1044,
            1060,
            1060,
            1075,
            1075,
            1087,
            1087,
            1087
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S08",
      "from": 1126,
      "to": 1281,
      "text": "红衣劲敌随即迎锋架住，十柄金剑在斜阳里齐齐浮空盘旋。",
      "subs": [
        {
          "from": 1126,
          "to": 1281,
          "text": "红衣劲敌随即迎锋架住，十柄金剑在斜阳里齐齐浮空盘旋。",
          "chars": [
            1126,
            1126,
            1132,
            1132,
            1148,
            1148,
            1158,
            1158,
            1166,
            1166,
            1166,
            1187,
            1194,
            1199,
            1205,
            1213,
            1219,
            1219,
            1230,
            1239,
            1239,
            1254,
            1254,
            1266,
            1266,
            1266
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S09",
      "from": 1290,
      "to": 1434,
      "text": "镜头缓缓拉远收束，整本立体书就像一座被翻活的手工戏台。",
      "subs": [
        {
          "from": 1290,
          "to": 1338,
          "text": "镜头缓缓拉远收束，",
          "chars": [
            1290,
            1290,
            1303,
            1303,
            1314,
            1314,
            1322,
            1322,
            1322
          ]
        },
        {
          "from": 1339,
          "to": 1434,
          "text": "整本立体书就像一座被翻活的手工戏台。",
          "chars": [
            1339,
            1339,
            1351,
            1351,
            1351,
            1369,
            1374,
            1378,
            1381,
            1388,
            1393,
            1393,
            1404,
            1408,
            1408,
            1418,
            1418,
            1418
          ]
        }
      ],
      "beatId": "B04"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "展开立体书页并立起远山、松林与海浪纸幕",
      "from": 1,
      "to": 469,
      "sentenceStartIdx": 0,
      "sentenceCount": 3
    },
    {
      "id": "B02",
      "intent": "折叠亭台与浮雕图腾沿折线展开并投出暖色柔影",
      "from": 470,
      "to": 800,
      "sentenceStartIdx": 3,
      "sentenceCount": 2
    },
    {
      "id": "B03",
      "intent": "分层纸偶踏步登场并斩断悬空封印纸链",
      "from": 801,
      "to": 1113,
      "sentenceStartIdx": 5,
      "sentenceCount": 2
    },
    {
      "id": "B04",
      "intent": "双偶交锋与十柄金剑环绕升空收束全景",
      "from": 1114,
      "to": 1488,
      "sentenceStartIdx": 7,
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

interface PopUpPlan {
  readonly b2Start: number;
  readonly b3Start: number;
  readonly b4Start: number;
  readonly endFrame: number;
  readonly shots: StoryShot[];
  readonly shakes: CameraShakeSpec[];
  readonly heroWalk: WalkSpec;
  readonly chainStrike: StrikeSpec;
  readonly chainBounds: {ax: number; ay: number; bx: number; by: number; cutFrame: number};
  readonly duelStrike: StrikeSpec;
  readonly rivalWalk: WalkSpec;
  readonly rivalClashSpec: ClashReactionSpec;
  readonly rivalClashX: number;
  readonly duelTargetPos: readonly [number, number, number];
  readonly plates: ReadonlyArray<PopUpBookPlateSpec>;
}

function buildPlan(time: TimeHelper): PopUpPlan {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const endFrame = time.totalFrames;

  const b2Start = Math.max(b1.to + 4, b2.from - 12);
  const b3Start = Math.max(b2.to + 4, b3.from - 14);
  const b4Start = Math.max(b3.to + 4, b4.from - 14);

  const b1End = b2Start - 1;
  const b2End = b3Start - 1;
  const b3End = b4Start - 1;
  const b1Span = Math.max(20, b1End - 1);
  const b2Span = Math.max(20, b2End - b2Start + 1);
  const b3Span = Math.max(24, b3End - b3Start + 1);
  const b4Span = Math.max(24, endFrame - b4Start + 1);

  const s1End = Math.min(b1End - 10, Math.max(12, Math.round(b1Span * 0.48)));
  const s3End = Math.min(b2End - 10, b2Start + Math.max(12, Math.round(b2Span * 0.52)));

  const heroWalkEnd = Math.max(b3Start + 6, Math.min(b3End - 14, b3Start + Math.round(b3Span * 0.44)));
  const s5End = Math.min(b3End - 4, Math.max(heroWalkEnd + 2, b3Start + Math.round(b3Span * 0.54)));
  const chainApproach = Math.min(b3End - 12, Math.max(b3Start + 2, heroWalkEnd - 4));
  const chainWindup = Math.min(b3End - 9, Math.max(chainApproach + 2, chainApproach + Math.round((b3End - chainApproach) * 0.28)));
  const chainSlash = Math.min(b3End - 5, Math.max(chainWindup + 2, chainWindup + Math.round((b3End - chainWindup) * 0.36)));
  const chainCutFrame = Math.min(b3End - 2, Math.max(chainSlash + 2, chainSlash + Math.round((b3End - chainSlash) * 0.45)));
  const chainRecover = Math.max(chainCutFrame + 2, b3End);

  const duelApproach = b4Start + Math.max(4, Math.round(b4Span * 0.14));
  const duelWindup = Math.min(endFrame - 16, Math.max(duelApproach + 3, duelApproach + Math.round(b4Span * 0.14)));
  const duelSlash = Math.min(endFrame - 12, Math.max(duelWindup + 3, duelWindup + Math.round(b4Span * 0.14)));
  const duelImpactFrame = Math.min(endFrame - 7, Math.max(duelSlash + 3, duelSlash + 6));
  const duelRecover = Math.min(endFrame - 3, Math.max(duelImpactFrame + 3, duelImpactFrame + Math.round(b4Span * 0.18)));
  const s7End = Math.min(endFrame - 12, Math.max(b4Start + 6, duelImpactFrame - 4));
  const s8End = Math.min(endFrame - 5, Math.max(s7End + 4, duelRecover - 2));

  const shots: StoryShot[] = [
    {
      id: 'pb-s1-spread-open',
      fromFrame: 1,
      toFrame: s1End,
      scale: 'wide',
      cx: 660,
      cy: 510,
      zoom: 0.9,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.04, toCx: 920, toCy: 530},
    },
    {
      id: 'pb-s2-pine-waves',
      fromFrame: s1End + 1,
      toFrame: b1End,
      scale: 'medium',
      cx: 920,
      cy: 530,
      zoom: 1.04,
      cutMode: 'ease',
      transitionFrames: 16,
      motion: {kind: 'track', toCx: 1120, toCy: 515, toZoom: 1.12},
    },
    {
      id: 'pb-s3-pavilions-fold',
      fromFrame: b2Start,
      toFrame: s3End,
      scale: 'wide',
      cx: 1140,
      cy: 505,
      zoom: 0.98,
      cutMode: 'cut',
      motion: {kind: 'track', toCx: 960, toCy: 530, toZoom: 1.08},
    },
    {
      id: 'pb-s4-totem-shadows',
      fromFrame: s3End + 1,
      toFrame: b2End,
      scale: 'medium',
      cx: 960,
      cy: 530,
      zoom: 1.08,
      cutMode: 'ease',
      transitionFrames: 14,
      motion: {kind: 'push', toZoom: 1.22, toCx: 985, toCy: 550},
    },
    {
      id: 'pb-s5-hero-walk',
      fromFrame: b3Start,
      toFrame: s5End,
      scale: 'medium',
      cx: 760,
      cy: 545,
      zoom: 1.18,
      cutMode: 'cut',
      motion: {kind: 'track', toCx: 960, toCy: 540, toZoom: 1.26},
    },
    {
      id: 'pb-s6-cu-chain-cut',
      fromFrame: s5End + 1,
      toFrame: b3End,
      scale: 'close-up',
      cx: 990,
      cy: 545,
      zoom: 1.4,
      cutMode: 'cut',
      motion: {kind: 'pull', toZoom: 1.14, toCx: 960, toCy: 530},
    },
    {
      id: 'pb-s7-duel-approach',
      fromFrame: b4Start,
      toFrame: s7End,
      scale: 'medium',
      cx: 880,
      cy: 525,
      zoom: 1.12,
      cutMode: 'cut',
      motion: {kind: 'track', toCx: 1020, toCy: 520, toZoom: 1.3},
    },
    {
      id: 'pb-s8-cu-sword-clash',
      fromFrame: s7End + 1,
      toFrame: s8End,
      scale: 'close-up',
      cx: 1030,
      cy: 530,
      zoom: 1.44,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.52, toCx: 1060, toCy: 515},
    },
    {
      id: 'pb-s9-finale-crane',
      fromFrame: s8End + 1,
      toFrame: endFrame,
      scale: 'extreme-wide',
      cx: 1060,
      cy: 515,
      zoom: 1.24,
      cutMode: 'ease',
      transitionFrames: 18,
      motion: {kind: 'pull', toZoom: 0.92, toCx: 960, toCy: 495},
    },
  ];

  const shakes: CameraShakeSpec[] = [
    {impactFrame: chainCutFrame, durationFrames: 14, ampX: 20, ampY: 15, rotDeg: 1.4, seed: 'pb-chain-shake'},
    {impactFrame: duelImpactFrame, durationFrames: 18, ampX: 26, ampY: 17, rotDeg: 1.9, seed: 'pb-duel-shake'},
  ];

  const heroWalk: WalkSpec = {
    fromFrame: b3Start,
    toFrame: heroWalkEnd,
    fromX: -480,
    toX: -140,
    stepFrames: 16,
    strideAmp: 30,
    bounceAmp: 9,
    leanDeg: 8,
    facing: 1,
    footReachPx: 42,
    ease: 'easeInOut',
  };

  const chainStrike: StrikeSpec = {
    approachFromFrame: chainApproach,
    windupFrame: chainWindup,
    slashFrame: chainSlash,
    impactFrame: chainCutFrame,
    recoverEndFrame: chainRecover,
    hitStopFrames: 3,
    startX: -140,
    strikeX: -45,
    facing: 1,
    arcStartDeg: -145,
    arcEndDeg: -265,
    seed: 'pb-chain-cut',
  };

  const chainHitPose = evalStrikeAction(chainCutFrame, chainStrike);
  const heroChainBlade = evalPopUpWeaponWorld({
    x: chainHitPose.worldX * WORLD_UNIT,
    y: -1.32,
    z: 0.25,
    facing: 1,
    weapon: 'sword',
    strikePose: chainHitPose,
  });

  const chainBounds = {
    ax: Number((heroChainBlade.bladeMidPos[0] - 1.95).toFixed(3)),
    ay: Number((heroChainBlade.bladeMidPos[1] + 0.22).toFixed(3)),
    bx: Number((heroChainBlade.bladeMidPos[0] + 1.95).toFixed(3)),
    by: Number((heroChainBlade.bladeMidPos[1] + 0.22).toFixed(3)),
    cutFrame: chainCutFrame,
  };

  const duelStrike: StrikeSpec = {
    approachFromFrame: duelApproach,
    windupFrame: duelWindup,
    slashFrame: duelSlash,
    impactFrame: duelImpactFrame,
    recoverEndFrame: duelRecover,
    hitStopFrames: 3,
    startX: -45,
    strikeX: 45,
    facing: 1,
    arcStartDeg: -138,
    arcEndDeg: -252,
    seed: 'pb-duel-clash',
  };

  const rivalClashSpec: ClashReactionSpec = {
    impactFrame: duelImpactFrame,
    durationFrames: 34,
    knockbackPx: 195,
    pushDir: 1,
    guardArmDeg: 70,
    hitStopFrames: 3,
  };

  const duelHitPose = evalStrikeAction(duelImpactFrame, duelStrike);
  const heroDuelBlade = evalPopUpWeaponWorld({
    x: duelHitPose.worldX * WORLD_UNIT,
    y: -1.32,
    z: 0.25,
    facing: 1,
    weapon: 'sword',
    strikePose: duelHitPose,
  });
  const rivalOffset = evalPopUpWeaponWorld({
    x: 0,
    y: -1.32,
    z: 0.25,
    scale: 0.96,
    facing: -1,
    weapon: 'sword',
    clashPose: evalClashReaction(duelImpactFrame, rivalClashSpec),
  });
  const rivalClashX = Number((heroDuelBlade.bladeMidPos[0] - rivalOffset.bladeMidPos[0]).toFixed(3));

  const rivalWalk: WalkSpec = {
    fromFrame: b4Start,
    toFrame: Math.max(b4Start + 12, duelWindup),
    fromX: rivalClashX / WORLD_UNIT + 260,
    toX: rivalClashX / WORLD_UNIT,
    stepFrames: 15,
    strideAmp: 28,
    bounceAmp: 8,
    leanDeg: 8,
    facing: -1,
    footReachPx: 40,
    ease: 'decel',
  };

  const plates: PopUpBookPlateSpec[] = [
    {
      id: 'pb-plate-1',
      text: '第一折 · 展卷立浪',
      x: 56,
      y: 44,
      width: 470,
      size: 46,
      startFrame: 22,
      endFrame: b2Start - 10,
    },
    {
      id: 'pb-plate-2',
      text: '万剑台 · 手工立体书',
      x: 56,
      y: 44,
      width: 510,
      size: 46,
      startFrame: b2Start + 6,
      endFrame: endFrame - 12,
    },
  ];

  return {
    b2Start,
    b3Start,
    b4Start,
    endFrame,
    shots,
    shakes,
    heroWalk,
    chainStrike,
    chainBounds,
    duelStrike,
    rivalWalk,
    rivalClashSpec,
    rivalClashX,
    duelTargetPos: heroDuelBlade.bladeMidPos,
    plates,
  };
}

function buildManifest({manifest, time}: BuildManifestContext): void {
  const plan = buildPlan(time);
  manifest.shotStarts(...plan.shots.map((shot) => shot.fromFrame));
  for (const plate of plan.plates) {
    emitPopUpBookTextEvents(manifest, plate);
  }

  emitPopUpBookEvents(manifest, [
    {type: 'page_flip', frame: 10, gain: 0.65, pan: 0},
    {type: 'paper_pop', frame: 27, gain: 0.62, pan: -0.15},
    {type: 'paper_pop', frame: 152, gain: 0.58, pan: 0.2},
    {type: 'page_flip', frame: plan.b2Start, gain: 0.64, pan: -0.2},
    {type: 'paper_pop', frame: plan.b2Start + 28, gain: 0.64, pan: 0.15},
    ...collectFootstepFrames(plan.heroWalk).map((s) => ({
      type: 'footstep_gravel' as const,
      frame: s.frame,
      gain: 0.44,
      pan: -0.2,
    })),
    {type: 'sword_chime', frame: plan.chainStrike.windupFrame, gain: 0.68, pan: -0.1},
    {type: 'chain_snap', frame: plan.chainBounds.cutFrame, gain: 0.85, pan: 0},
    {type: 'paper_pop', frame: plan.b4Start, gain: 0.68, pan: 0.15},
    {type: 'sword_chime', frame: plan.duelStrike.windupFrame, gain: 0.72, pan: -0.15},
    {type: 'blade_clash', frame: plan.duelStrike.impactFrame, gain: 0.88, pan: 0.1},
    {type: 'camera_shutter', frame: plan.endFrame - 45, gain: 0.56, pan: 0},
  ]);
}

export const Scene: React.FC = () => {
  const {frame, width, height, time} = useFilm();
  const plan = React.useMemo(() => buildPlan(time), [time]);
  const evaluated = evaluateShotTrack(frame, plan.shots, plan.shakes);

  const heroWalkPose = evalWalkCycle(frame, plan.heroWalk);
  const chainBasePose = evalStrikeAction(frame, plan.chainStrike);
  const chainImpulse = actionAt(frame, plan.chainStrike.impactFrame, 'strike', {
    drive: 5,
    prep: 10,
    settle: 16,
    anticipation: 0.08,
  });
  const chainStrikePose = {
    ...chainBasePose,
    worldX: chainBasePose.worldX + chainImpulse.recoil * 8,
    crouchY: chainBasePose.crouchY + chainImpulse.recoil * 3,
    torsoLeanDeg: chainBasePose.torsoLeanDeg + chainImpulse.recoil * 1.2,
  };
  const duelBasePose = evalStrikeAction(frame, plan.duelStrike);
  const duelImpulse = actionAt(frame, plan.duelStrike.impactFrame, 'strike', {
    drive: 5,
    prep: 10,
    settle: 18,
    anticipation: 0.08,
  });
  const duelStrikePose = {
    ...duelBasePose,
    worldX: duelBasePose.worldX + duelImpulse.recoil * 8,
    crouchY: duelBasePose.crouchY + duelImpulse.recoil * 3,
    torsoLeanDeg: duelBasePose.torsoLeanDeg + duelImpulse.recoil * 1.2,
  };
  const rivalWalkPose = evalWalkCycle(frame, plan.rivalWalk);
  const rivalClashPose = evalClashReaction(frame, plan.rivalClashSpec);

  let heroX = -480 * WORLD_UNIT;
  let activeWalkPose = undefined;
  let activeStrikePose = undefined;
  if (frame >= plan.b4Start) {
    heroX = duelStrikePose.worldX * WORLD_UNIT;
    activeStrikePose = duelStrikePose;
  } else if (frame >= plan.chainStrike.approachFromFrame) {
    heroX = chainStrikePose.worldX * WORLD_UNIT;
    activeStrikePose = chainStrikePose;
  } else if (frame >= plan.b3Start) {
    heroX = heroWalkPose.worldX * WORLD_UNIT;
    activeWalkPose = heroWalkPose;
  }

  const rivalX = frame < plan.rivalClashSpec.impactFrame ? rivalWalkPose.worldX * WORLD_UNIT : plan.rivalClashX;

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden'}}>
      <PopUpBookStage camera={evaluated.camera} lightPreset="golden-hour">
        <PopUpTerrainSpread baseY={-1.35} lightPreset="golden-hour" />
        <PopUpMountainRange z={-4.6} enterFrame={10} lightPreset="golden-hour" />

        <PopUpWaveBank z={-3.1} y={-1.35} height={1.85} phase={0.2} baseHex="#263f63" enterFrame={18} />
        <PopUpWaveBank z={-2.0} y={-1.35} height={1.65} phase={1.4} baseHex="#31527d" enterFrame={34} />
        <PopUpWaveBank z={-0.65} y={-1.35} height={1.38} phase={2.5} baseHex="#3e6596" enterFrame={52} />
        <PopUpWaveBank z={2.45} y={-1.35} height={1.2} phase={3.6} baseHex="#4a74a6" enterFrame={72} />

        {/* Slotted-cross 3D pine trees & lantern posts framing the storybook courtyard */}
        <PopUpPineTree position={[-5.4, -1.35, -2.4]} scale={1.18} enterFrame={110} seed="pine-nw" />
        <PopUpPineTree position={[5.4, -1.35, -2.4]} scale={1.22} enterFrame={135} seed="pine-ne" />
        <PopUpPineTree position={[-5.9, -1.35, 1.25]} scale={1.08} enterFrame={165} seed="pine-sw" />
        <PopUpPineTree position={[5.9, -1.35, 1.25]} scale={1.12} enterFrame={190} seed="pine-se" />
        <PopUpLanternPost position={[-3.85, -1.35, 1.15]} scale={0.92} enterFrame={88} seed="lantern-w" />
        <PopUpLanternPost position={[3.85, -1.35, 1.15]} scale={0.92} enterFrame={106} seed="lantern-e" />

        {/* Folded 3D paper pavilions unfolding on hinges */}
        {frame >= plan.b2Start - 16 && (
          <>
            <PopUpFoldedPavilion
              position={[-4.55, -1.35, -1.55]}
              yaw={0.32}
              w={1.95}
              d={1.4}
              wallH={1.65}
              roofH={0.85}
              enterFrame={plan.b2Start}
              seed="pavilion-left"
            />
            <PopUpFoldedPavilion
              position={[4.55, -1.35, -1.55]}
              yaw={-0.32}
              w={1.95}
              d={1.4}
              wallH={1.65}
              roofH={0.85}
              enterFrame={plan.b2Start + 14}
              seed="pavilion-right"
            />
          </>
        )}

        {/* Multi-layer stepped relief totems */}
        {frame >= plan.b2Start && (
          <>
            <PopUpTotemPillar x={-2.85} z={-1.15} yaw={0.14} enterFrame={plan.b2Start + 12} seed="totem-1" />
            <PopUpTotemPillar x={2.85} z={-1.15} yaw={-0.14} enterFrame={plan.b2Start + 22} seed="totem-2" />
            <PopUpTotemPillar x={-5.35} z={0.35} yaw={0.22} enterFrame={plan.b2Start + 32} seed="totem-3" />
            <PopUpTotemPillar x={5.35} z={0.35} yaw={-0.22} enterFrame={plan.b2Start + 42} seed="totem-4" />
          </>
        )}

        {frame >= plan.b2Start + 54 && frame < plan.b4Start && (
          <PopUpSealChain
            ax={plan.chainBounds.ax}
            ay={plan.chainBounds.ay}
            bx={plan.chainBounds.bx}
            by={plan.chainBounds.by}
            z={0.41}
            links={13}
            sag={0.22}
            cutIndex={6}
            cutFrame={plan.chainBounds.cutFrame}
          />
        )}

        {frame >= plan.b3Start - 6 && (
          <PopUpFigure
            x={heroX}
            y={-1.32}
            z={0.25}
            facing={1}
            weapon="sword"
            bodyHex={POPUP_PALETTE.slateIndigo}
            accentHex={POPUP_PALETTE.antiqueGold}
            walkPose={activeWalkPose}
            strikePose={activeStrikePose}
            enterFrame={plan.b3Start}
          />
        )}

        {frame >= plan.b4Start && (
          <>
            <PopUpFigure
              x={rivalX}
              y={-1.32}
              z={0.25}
              scale={0.96}
              facing={-1}
              weapon="sword"
              bodyHex={POPUP_PALETTE.cinnabar}
              accentHex={POPUP_PALETTE.ochre}
              showHalo={false}
              walkPose={frame < plan.duelStrike.windupFrame ? rivalWalkPose : undefined}
              clashPose={frame >= plan.duelStrike.windupFrame ? rivalClashPose : undefined}
              enterFrame={plan.b4Start}
            />
            <PopUpSwordSwarm
              count={10}
              enterFrame={plan.b4Start + 10}
              strikePose={duelStrikePose}
              targetPos={plan.duelTargetPos}
            />
          </>
        )}

        <PopUpAtmosphere count={14} seed="golden-petals" />
      </PopUpBookStage>

      {plan.plates.map((plate) => (
        <PopUpBookPlate key={plate.id} {...plate} />
      ))}

      <PopUpBookSubtitles
        highlights={[
          {text: '立体书', role: 'A'},
          {text: '折纸亭台', role: 'B'},
          {text: '剑士纸偶', role: 'A'},
          {text: '十柄金剑', role: 'B'},
        ]}
      />
    </div>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'popup-book',
  slug: 'demo-popup-book',
  defaultAudioSrc: 'demo-audio/popup-book.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: Scene,
});
