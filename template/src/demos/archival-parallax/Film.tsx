import React, {memo, useId, useMemo} from 'react';
import {
  SPRING, aspectFromDimensions, defineFilm, easeInOutCubic, easeOutCubic, fbm1, hashSeed, seg, springStep, useFilm, withHandheld,
  type BuildManifestContext, type ScriptJson, type TimeHelper, type Timeline,
} from '../../core';
import {
  ArchivalDustCurtain, ArchivalFocusRing, ArchivalKenBurns, ArchivalPlaque,
  ArchivalQuoteStrip, ArchivalSubtitles, DepthPlane, MultiplaneStage, ParallaxCutout,
  emitArchivalMoveEvents, emitArchivalTextEvents, multiplanePathAt,
  type ArchivalBounds, type ArchivalMoveCue,
} from '../../styles/archival-parallax';
import {actionAt} from '../../core/narrative/action';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "清明上河图里的汴京虹桥：一幅长卷如何定格宋代险情",
  "title": "虹桥一瞬间：画卷里的汴京秘密",
  "mood": "epic",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "在深漆展柜与暖光尘幕中展开长卷全景并引出虹桥悬念",
      "visual": "三层2.5D视差舞台亮起暖黄钨丝展灯，远景烟柳古卷缓移，中景汴河虹桥精细刻版画慢推，前景朱印与长卷轴头错位掠过，题牌落印「汴京虹桥」。",
      "sourceIds": [],
      "narration": [
        "一幅九百年前的长卷里，竟藏着一场千钧一发的险情。",
        "展灯扫过泛黄绢面，视线沿着汴河一路向中心推进。",
        "画面最拥挤的焦点，是横跨河面的木构虹桥。"
      ]
    },
    {
      "id": "B02",
      "intent": "推镜聚焦桥下失控漕船放桅与撑篙险情",
      "visual": "中景Ken Burns缓推至虹桥拱洞，大漕船船首斜逼桥腹，朱砂笔墨焦圈先后圈出放倒的桅杆与高举的长篙，前景船工撑篙立绘剪影从右下侧切入。",
      "sourceIds": [],
      "narration": [
        "镜头压向桥洞，一艘大漕船正顺急流直冲桥拱。",
        "船夫拼命放倒高耸桅杆，生怕撞上无柱木桥底。",
        "前甲板有人高举长篙，用力顶向湍急水中的桥桁。"
      ]
    },
    {
      "id": "B03",
      "intent": "通过桥面围观人群与拉纤救援展现三层景深呼应",
      "visual": "多平面摄影机上摇并右移，桥顶栏杆处人群与抛下的缆绳在中景清晰显现，前景雕版人物立绘与救绳剪影产生强烈视差错位，琥珀尘幕穿插层间。",
      "sourceIds": [],
      "narration": [
        "再抬高视角看桥头，数十名路人全挤在木栏边呼喊。",
        "有人抛下救命缆绳，拉纤的船工在岸边弓背发力。",
        "远中近三层人物错位呼应，把静态古画推成现场。"
      ]
    },
    {
      "id": "B04",
      "intent": "用局部聚光红圈与前景结构构件解读无柱叠梁木拱智慧",
      "visual": "镜头切入虹桥纵横叠涩拱架特写，朱红焦圈锁住无桥墩的跨水拱肋，前景木构榫卯模型立绘从左侧缓升并标注「无柱叠梁木拱」。",
      "sourceIds": [],
      "narration": [
        "红圈落向桥身骨架，你会发现整座桥下没有桥墩。",
        "宋代工匠用短木纵横叠涩，把重量全卸向两岸。",
        "正是这种无柱拱跨，才给运粮大船留出通行水门。"
      ]
    },
    {
      "id": "B05",
      "intent": "拉回长卷市井全景完成情感与媒介价值升华",
      "visual": "多平面摄影机缓缓拉远，虹桥重回汴河两岸茶肆酒旗与烟树之间，远中近三层归位平衡，朱砂印章落定「画卷犹活」题签。",
      "sourceIds": [],
      "narration": [
        "镜头缓缓拉回全卷，茶肆酒旗与税亭仍在照常喧嚣。",
        "张择端把最紧张的一秒，藏进了繁华市井的呼吸里。",
        "读懂层次与细节，泛黄的旧画就会重新活过来。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1727,
  "sentences": [
    {
      "id": "S01",
      "from": 27,
      "to": 132,
      "text": "一幅九百年前的长卷里，竟藏着一场千钧一发的险情。",
      "subs": [
        {
          "from": 27,
          "to": 132,
          "text": "一幅九百年前的长卷里，竟藏着一场千钧一发的险情。",
          "chars": [
            28,
            32,
            35,
            41,
            44,
            48,
            53,
            55,
            60,
            65,
            65,
            79,
            83,
            87,
            91,
            94,
            99,
            104,
            107,
            112,
            116,
            119,
            123,
            123
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 141,
      "to": 255,
      "text": "展灯扫过泛黄绢面，视线沿着汴河一路向中心推进。",
      "subs": [
        {
          "from": 141,
          "to": 255,
          "text": "展灯扫过泛黄绢面，视线沿着汴河一路向中心推进。",
          "chars": [
            141,
            147,
            152,
            157,
            162,
            165,
            171,
            175,
            175,
            182,
            192,
            197,
            202,
            204,
            210,
            219,
            227,
            230,
            234,
            239,
            243,
            248,
            248
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 264,
      "to": 354,
      "text": "画面最拥挤的焦点，是横跨河面的木构虹桥。",
      "subs": [
        {
          "from": 264,
          "to": 354,
          "text": "画面最拥挤的焦点，是横跨河面的木构虹桥。",
          "chars": [
            264,
            270,
            273,
            277,
            282,
            286,
            288,
            293,
            293,
            306,
            311,
            315,
            322,
            326,
            330,
            332,
            336,
            340,
            345,
            345
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S04",
      "from": 379,
      "to": 468,
      "text": "镜头压向桥洞，一艘大漕船正顺急流直冲桥拱。",
      "subs": [
        {
          "from": 379,
          "to": 468,
          "text": "镜头压向桥洞，一艘大漕船正顺急流直冲桥拱。",
          "chars": [
            381,
            385,
            389,
            392,
            396,
            400,
            400,
            410,
            415,
            418,
            423,
            426,
            431,
            436,
            440,
            445,
            449,
            454,
            457,
            463,
            463
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 477,
      "to": 567,
      "text": "船夫拼命放倒高耸桅杆，生怕撞上无柱木桥底。",
      "subs": [
        {
          "from": 477,
          "to": 567,
          "text": "船夫拼命放倒高耸桅杆，生怕撞上无柱木桥底。",
          "chars": [
            478,
            483,
            487,
            491,
            496,
            500,
            503,
            508,
            512,
            516,
            516,
            527,
            533,
            537,
            541,
            545,
            550,
            553,
            556,
            561,
            561
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S06",
      "from": 576,
      "to": 672,
      "text": "前甲板有人高举长篙，用力顶向湍急水中的桥桁。",
      "subs": [
        {
          "from": 576,
          "to": 672,
          "text": "前甲板有人高举长篙，用力顶向湍急水中的桥桁。",
          "chars": [
            577,
            581,
            586,
            589,
            592,
            597,
            600,
            604,
            608,
            608,
            623,
            627,
            631,
            636,
            640,
            646,
            649,
            653,
            658,
            660,
            665,
            665
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S07",
      "from": 700,
      "to": 803,
      "text": "再抬高视角看桥头，数十名路人全挤在木栏边呼喊。",
      "subs": [
        {
          "from": 700,
          "to": 803,
          "text": "再抬高视角看桥头，数十名路人全挤在木栏边呼喊。",
          "chars": [
            702,
            707,
            713,
            717,
            722,
            725,
            728,
            734,
            734,
            747,
            752,
            757,
            760,
            763,
            768,
            773,
            778,
            781,
            784,
            788,
            792,
            797,
            797
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S08",
      "from": 812,
      "to": 904,
      "text": "有人抛下救命缆绳，拉纤的船工在岸边弓背发力。",
      "subs": [
        {
          "from": 812,
          "to": 904,
          "text": "有人抛下救命缆绳，拉纤的船工在岸边弓背发力。",
          "chars": [
            812,
            817,
            820,
            826,
            829,
            833,
            836,
            839,
            839,
            849,
            858,
            862,
            864,
            868,
            873,
            876,
            881,
            885,
            889,
            894,
            898,
            898
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S09",
      "from": 913,
      "to": 1009,
      "text": "远中近三层人物错位呼应，把静态古画推成现场。",
      "subs": [
        {
          "from": 913,
          "to": 1009,
          "text": "远中近三层人物错位呼应，把静态古画推成现场。",
          "chars": [
            914,
            918,
            924,
            928,
            934,
            938,
            942,
            945,
            949,
            953,
            957,
            957,
            962,
            970,
            974,
            980,
            984,
            989,
            993,
            998,
            1002,
            1002
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S10",
      "from": 1047,
      "to": 1135,
      "text": "红圈落向桥身骨架，你会发现整座桥下没有桥墩。",
      "subs": [
        {
          "from": 1047,
          "to": 1135,
          "text": "红圈落向桥身骨架，你会发现整座桥下没有桥墩。",
          "chars": [
            1048,
            1054,
            1058,
            1063,
            1066,
            1071,
            1075,
            1079,
            1079,
            1088,
            1092,
            1096,
            1100,
            1104,
            1108,
            1112,
            1116,
            1120,
            1122,
            1125,
            1129,
            1129
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S11",
      "from": 1144,
      "to": 1236,
      "text": "宋代工匠用短木纵横叠涩，把重量全卸向两岸。",
      "subs": [
        {
          "from": 1144,
          "to": 1236,
          "text": "宋代工匠用短木纵横叠涩，把重量全卸向两岸。",
          "chars": [
            1145,
            1151,
            1155,
            1160,
            1164,
            1167,
            1172,
            1176,
            1181,
            1185,
            1190,
            1190,
            1203,
            1207,
            1211,
            1214,
            1220,
            1223,
            1228,
            1231,
            1231
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S12",
      "from": 1245,
      "to": 1332,
      "text": "正是这种无柱拱跨，才给运粮大船留出通行水门。",
      "subs": [
        {
          "from": 1245,
          "to": 1332,
          "text": "正是这种无柱拱跨，才给运粮大船留出通行水门。",
          "chars": [
            1246,
            1250,
            1254,
            1257,
            1260,
            1264,
            1267,
            1273,
            1273,
            1286,
            1291,
            1294,
            1296,
            1299,
            1304,
            1307,
            1311,
            1314,
            1318,
            1322,
            1326,
            1326
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S13",
      "from": 1357,
      "to": 1465,
      "text": "镜头缓缓拉回全卷，茶肆酒旗与税亭仍在照常喧嚣。",
      "subs": [
        {
          "from": 1357,
          "to": 1465,
          "text": "镜头缓缓拉回全卷，茶肆酒旗与税亭仍在照常喧嚣。",
          "chars": [
            1359,
            1363,
            1367,
            1372,
            1376,
            1381,
            1384,
            1388,
            1388,
            1397,
            1406,
            1409,
            1414,
            1417,
            1420,
            1425,
            1430,
            1440,
            1444,
            1448,
            1453,
            1458,
            1458
          ]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S14",
      "from": 1474,
      "to": 1569,
      "text": "张择端把最紧张的一秒，藏进了繁华市井的呼吸里。",
      "subs": [
        {
          "from": 1474,
          "to": 1569,
          "text": "张择端把最紧张的一秒，藏进了繁华市井的呼吸里。",
          "chars": [
            1474,
            1479,
            1484,
            1487,
            1492,
            1496,
            1500,
            1504,
            1506,
            1509,
            1509,
            1524,
            1528,
            1533,
            1535,
            1539,
            1545,
            1549,
            1553,
            1555,
            1559,
            1564,
            1564
          ]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S15",
      "from": 1578,
      "to": 1673,
      "text": "读懂层次与细节，泛黄的旧画就会重新活过来。",
      "subs": [
        {
          "from": 1578,
          "to": 1673,
          "text": "读懂层次与细节，泛黄的旧画就会重新活过来。",
          "chars": [
            1578,
            1583,
            1588,
            1592,
            1596,
            1600,
            1604,
            1604,
            1613,
            1621,
            1625,
            1627,
            1632,
            1638,
            1648,
            1652,
            1656,
            1660,
            1665,
            1668,
            1668
          ]
        }
      ],
      "beatId": "B05"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "在深漆展柜与暖光尘幕中展开长卷全景并引出虹桥悬念",
      "from": 1,
      "to": 366,
      "sentenceStartIdx": 0,
      "sentenceCount": 3
    },
    {
      "id": "B02",
      "intent": "推镜聚焦桥下失控漕船放桅与撑篙险情",
      "from": 367,
      "to": 687,
      "sentenceStartIdx": 3,
      "sentenceCount": 3
    },
    {
      "id": "B03",
      "intent": "通过桥面围观人群与拉纤救援展现三层景深呼应",
      "from": 688,
      "to": 1034,
      "sentenceStartIdx": 6,
      "sentenceCount": 3
    },
    {
      "id": "B04",
      "intent": "用局部聚光红圈与前景结构构件解读无柱叠梁木拱智慧",
      "from": 1035,
      "to": 1344,
      "sentenceStartIdx": 9,
      "sentenceCount": 3
    },
    {
      "id": "B05",
      "intent": "拉回长卷市井全景完成情感与媒介价值升华",
      "from": 1345,
      "to": 1727,
      "sentenceStartIdx": 12,
      "sentenceCount": 3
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

const ink = '#3e3025';
const jade = '#536b61';
const red = '#9f3928';
const straw = '#d9bc84';
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const grain = (i: number, detail: string) => hashSeed('bianhe', i, detail) / 0x100000000;
const series = <T,>(count: number, draw: (i: number) => T) => Array.from({length: count}, (_, i) => draw(i));
type Point = readonly [number, number];
type WindowBox = readonly [left: number, top: number, width: number, height: number];
type Shot = 0 | 1 | 2 | 3 | 4;
const SHOTS = [0, 1, 2, 3, 4] as const;

function direction(time: TimeHelper) {
  const beats = SHOTS.map((shot) => time.beat(shot));
  const word = (shot: Shot, phrase: string) => time.mark(phrase, {beatId: beats[shot].id});
  return {
    beats,
    scroll: word(0, '长卷'), light: word(0, '展灯'),
    river: word(0, '汴河'), bridge: word(0, '木构虹桥'),
    arch: word(1, '桥洞'), mast: word(1, '放倒'), pole: word(1, '长篙'), girder: word(1, '桥桁'),
    lift: word(2, '抬高'), crowd: word(2, '木栏'), cast: word(2, '抛下'),
    haul: word(2, '拉纤'), layers: word(2, '错位'),
    circle: word(3, '红圈'), joints: word(3, '叠涩'),
    banks: word(3, '两岸'), passage: word(3, '通行水门'),
    pullback: word(4, '拉回'), market: word(4, '茶肆'), artist: word(4, '张择端'),
    seal: word(4, '泛黄'),
  };
}
type Direction = ReturnType<typeof direction>;

function lettering(d: Direction, width: number, safeBottom: number) {
  const plaque = (shot: Shot, text: string, startFrame: number, w: number, fontSize: number) => ({
    id: `title-${shot}`, kind: 'plaque' as const, text, startFrame, endFrame: startFrame + 15,
    toFrame: d.beats[shot].to, x: 69, y: 55, width: w, fontSize,
    boxHeight: Math.ceil(38 + 1.16 * fontSize + 4),
  });
  const strip = (shot: Shot, text: string, startFrame: number, w: number, right = false) => ({
    id: `note-${shot}`, kind: 'strip' as const, text, startFrame, endFrame: startFrame + 13,
    toFrame: d.beats[shot].to, x: right ? width - w - 76 : 78,
    y: safeBottom - 140, width: w, fontSize: 44, boxHeight: 81,
  });
  return [
    plaque(0, '汴京虹桥', d.scroll, 433, 72),
    strip(0, '长卷局部复原', d.light, 340),
    plaque(1, '漕船逼拱', d.arch, 388, 62),
    strip(1, '落桅撑篙', d.mast, 255),
    plaque(2, '桥上抛缆', d.lift, 388, 62),
    strip(2, '岸边拉纤', d.haul, 255, true),
    plaque(3, '无柱叠梁木拱', d.circle, 504, 60),
    strip(3, '载荷传向两岸', d.banks, 340, true),
    plaque(4, '画卷犹活', d.seal, 388, 60),
    strip(4, '张择端《清明上河图》', d.artist, 516),
  ];
}

function buildManifest({manifest, time, width, height}: BuildManifestContext) {
  const d = direction(time);
  const {safeBottom} = aspectFromDimensions(width, height);
  for (const block of lettering(d, width, safeBottom)) {
    const {id, text, fontSize, startFrame, endFrame, toFrame, x, y, width: w, boxHeight} = block;
    emitArchivalTextEvents(manifest, {
      id, text, fontSize, fromFrame: startFrame, writeEndFrame: endFrame, toFrame,
      box: [x, y, x + w, y + boxHeight],
    });
  }

  const turn = (shot: Shot, pan: number, gain = 0.42): ArchivalMoveCue =>
    ({type: 'parchment_turn', frame: d.beats[shot].from, pan, gain});
  const swell = (frame: number, pan = 0, gain = 0.25): ArchivalMoveCue =>
    ({type: 'archival_swell', frame, pan, gain});
  const focus = (frame: number, pan = 0, gain = 0.32): ArchivalMoveCue =>
    ({type: 'camera_focus', frame, pan, gain});
  const seal = (frame: number, pan: number): ArchivalMoveCue =>
    ({type: 'wax_seal', frame, pan, gain: 0.46});
  const cues = [
    turn(0, 0.57), seal(d.scroll + 15, -0.59), swell(d.light, -0.14), swell(d.river, 0.18, 0.19), focus(d.bridge),
    turn(1, -0.37), swell(d.arch, 0.13), focus(d.mast, 0.28), focus(d.pole, -0.14), swell(d.girder, -0.22, 0.19),
    turn(2, 0.42, 0.33), swell(d.lift), focus(d.crowd, 0.21, 0.19), focus(d.cast, 0.16),
    swell(d.haul, -0.47), swell(d.layers, 0.35, 0.18),
    turn(3, -0.3), focus(d.circle, 0.2), swell(d.joints, -0.42), focus(d.banks, 0.28, 0.22), swell(d.passage),
    turn(4, 0.31), swell(d.pullback), focus(d.market, 0.39, 0.21), swell(d.artist, -0.24, 0.18), seal(d.seal + 15, -0.56),
  ];
  emitArchivalMoveEvents(manifest, cues.sort((a, b) => a.frame - b.frame));
}

function ScrollMaterial({id, cool = false}: {id: string; cool?: boolean}) {
  return <defs>
    <linearGradient id={`${id}-silk`} x2="87%" y2="91%">
      <stop stopColor={cool ? '#dfd1ab' : '#f1dcb0'} />
      <stop offset=".46" stopColor={cool ? '#c6ba91' : '#dfc597'} />
      <stop offset="1" stopColor={cool ? '#9c9f83' : '#b89261'} />
    </linearGradient>
    <linearGradient id={`${id}-water`} x1="10%" y1="0%" x2="78%" y2="100%">
      <stop stopColor="#adac87" />
      <stop offset=".42" stopColor="#899a85" />
      <stop offset=".77" stopColor="#5d7c73" />
      <stop offset="1" stopColor="#425b55" />
    </linearGradient>
    <pattern id={`${id}-weave`} width="13" height="9" patternUnits="userSpaceOnUse">
      <path d="M0 .4h13m-13 4.7h13M1 0v9m4-9v9m6-9v9" fill="none" stroke="#6e4933" strokeWidth=".46" />
      <path d="M0 2.9h13m-13 4.3h13M3 0v9m5-9v9" fill="none" stroke="#fff0c8" strokeWidth=".64" />
    </pattern>
    <pattern id={`${id}-hatch`} width="7" height="8" patternUnits="userSpaceOnUse">
      <path d="M-1 7L5 1m0 8 4-4" stroke="#523c2b" strokeWidth=".8" />
    </pattern>
  </defs>;
}

const Fibers = memo(function Fibers({wide = 2000, high = 820}: {wide?: number; high?: number}) {
  return <g fill="none" strokeLinecap="round" pointerEvents="none">
    {series(205, (i) => <path key={i}
      d={`M${(wide * grain(i, 'fiber-x')).toFixed(1)} ${(high * grain(i, 'fiber-y')).toFixed(1)}l${3 + 23 * grain(i, 'fiber-w')} ${grain(i, 'fiber-dy') * 2 - 1}`}
      stroke={i % 4 === 0 ? '#ffebbd' : '#78583c'} opacity={.09 + .23 * grain(i, 'fiber-ink')}
      strokeWidth={i % 7 === 0 ? 1.7 : .78} />)}
  </g>;
});

function Roof({width: w, height: h, color = '#5d6755'}: {width: number; height: number; color?: string}) {
  return <g>
    <path d={`M${-w * .49} ${h * .78}Q${-w * .28} ${h * .86} ${-w * .20} 0Q0 ${-h * .13} ${w * .2} 0Q${w * .29} ${h * .76} ${w * .5} ${h * .57}L${w * .42} ${h}Q0 ${h * 1.13} ${-w * .42} ${h}Z`}
      fill={color} stroke={ink} strokeWidth="2.6" />
    {series(20, (i) => {
      const u = i / 19 - .5;
      return <path key={i} d={`M${u * w * .38} -1Q${u * w * .57} ${h * .68} ${u * w * .84} ${h * 1.035}`}
        fill="none" stroke={i % 3 ? '#332e24' : '#e1c38c'} strokeWidth={i % 3 ? 1.2 : 1} opacity=".66" />;
    })}
    <path d={`M${-w * .48} ${h * .8}Q0 ${h * .99} ${w * .49} ${h * .61}M${-w * .41} ${h + 2}Q0 ${h * 1.16} ${w * .42} ${h + 2}`}
      fill="none" stroke="#d5b687" strokeWidth="2.2" />
    <path d={`M${-w * .255} -3q10 1 13 2Q0 ${-h * .15} ${w * .2} 0l9 -5m-9 5 7 3`}
      fill="none" stroke={ink} strokeWidth="2.9" />
  </g>;
}

function House({x, y, scale: s, color, tall = false}: {
  x: number; y: number; scale: number; color: string; tall?: boolean;
}) {
  return <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinejoin="round">
    <path d="M-57 3l117 1 30 12-104 15-66-14Z" fill="#6b684c" opacity=".41" />
    <path d="M-62-7v-71l117 3 19 14V-7L51 8-52 5Z" fill={color} stroke={ink} strokeWidth="2.7" />
    <path d="M51 7v-68l23-5V-7ZM-62-23 51-20v27l-103-2Z" fill="#7c654b" opacity=".85" />
    <path d="M-52 4h105m-115-11 115 2m-109-68v67m35-68v66m37-65v66m36-65v70"
      fill="none" stroke="#6a4a33" strokeWidth="3" />
    {[-45, -9, 27].map((bay) => <g key={bay} transform={`translate(${bay} -57)`}>
      <path d="M0 0h22v27H0Z" fill="#4d4230" stroke="#8f6d4e" strokeWidth="2.7" />
      <path d="M5 1v25m6-25v25m6-25v25M1 8h20m-20 8h20" stroke="#c1a473" strokeWidth=".9" />
    </g>)}
    <g transform="translate(0 -119)"><Roof width={168} height={42} /></g>
    {tall && <>
      <path d="M-45-110v-49h91v50m-75 2v-42m28 40v-47m30 47v-39" fill={color} stroke="#664831" strokeWidth="4" />
      <path d="M-37-133h72m-70 10h71" stroke="#5e513c" strokeWidth="2" />
      <g transform="translate(0 -195)"><Roof width={130} height={37} color="#62604b" /></g>
    </>}
    <path d="M-69 11l131 4m-116 4 96 2m-89 5 68 1" stroke="#765943" strokeWidth="1.3" fill="none" />
  </g>;
}

function Willow({x, y, scale: s, seed, wind = 0}: {x: number; y: number; scale: number; seed: number; wind?: number}) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-15 3q17-57 10-93-4-21-28-56 35 23 41 42 14-17 54-28Q24-112 12-83 7-29 23 2 3-3-15 3Z"
      fill="#736c4c" stroke="#4d4935" strokeWidth="2.4" />
    <path d="M0-4q11-67 2-101m-12 85q6-26 7-47M9-3l-5-24" stroke="#c5a778" fill="none" strokeWidth="1.5" />
    {series(23, (i) => {
      const x1 = 5 * (i - 11);
      const y1 = -132 - 24 * grain(seed + i, 'twig');
      const drift = wind * (i % 6 + 2) * .72;
      const t = 24 + 48 * grain(i + seed, 'droop');
      return <g key={i} opacity={.59 + .35 * grain(i + seed, 'leaf')}>
        <path d={`M3 -93Q${x1 * .68} ${y1 - 27} ${x1} ${y1}q${x1 * .42 + drift} 26 ${x1 * .32 + drift} ${t}`}
          fill="none" stroke={i % 3 === 0 ? '#4c6657' : '#68734e'} strokeWidth="1.65" />
        {series(6, (j) => <path key={j}
          d={`M${x1 + (x1 * .33 + drift) * j / 6} ${y1 + j * t / 6}q-6 -2 -12 6m12-6q5 4 8 12`}
          fill="none" stroke={j % 3 ? '#606b47' : '#8c8e57'} strokeWidth="1.5" strokeLinecap="round" />)}
      </g>;
    })}
  </g>;
}

function MistCity({frame}: {frame: number}) {
  const id = useId();
  return <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 2000 920" preserveAspectRatio="none"
    style={{position: 'absolute', top: '-17%', left: '-16%', width: '132%', height: '137%'}}>
    <ScrollMaterial id={id} cool />
    <rect width="2000" height="920" fill={`url(#${id}-silk)`} />
    <path d="M0 389Q114 288 252 325t214 15q117-155 262-84 123-123 254-24 177 108 347 31 114-72 186 11 180-95 370 22l115 47v439H0Z" fill="#8d9580" opacity=".72" />
    <path d="M0 484Q200 424 384 449l193-87 163 43 122-35 197 84 204-64 323 29 165-50 249 51v411H0Z" fill="#647461" opacity=".71" />
    <g opacity=".7">
      {series(24, (i) => <House key={i} x={i * 89 - 32} y={410 + grain(i, 'city-y') * 82}
        scale={.39 + grain(i, 'city-house') * .61} color="#a09b76" tall={i % 5 === 1} />)}
      {[55, 342, 595, 1050, 1390, 1662, 1953].map((x, i) =>
        <Willow key={x} x={x} y={525 + i % 3 * 19} scale={.56 + .16 * (i % 4)} seed={i * 17} wind={Math.sin(frame / 82 + i)} />)}
    </g>
    <path d="M0 496q203-54 409-28t447 8 484 3 660-32v153Q1661 568 1371 614T684 603 0 669Z"
      fill="#ddd3ad" opacity=".58" />
    {series(9, (i) => <path key={i} transform={`translate(${Math.sin(frame / 120 + i * .55) * 46} ${Math.sin(frame / 92 + i) * 9})`}
      d={`M-140 ${147 + i * 72}q300 -70 692 -21t676 -14q292 -59 916 14v${24 + i % 3 * 7}q-641 -48 -910 7t-682 10q-324 -48 -692 26Z`}
      fill={i % 3 === 0 ? '#596a5a' : '#f4e4bc'} opacity={.085 + .027 * (i % 3)} />)}
    <rect width="2000" height="920" fill={`url(#${id}-weave)`} opacity=".08" />
    <Fibers high={920} />
  </svg>;
}

function Person({coat = '#85634b', pose = 'stand', phase = 0}: {
  coat?: string; pose?: 'stand' | 'lean' | 'point' | 'haul'; phase?: number;
}) {
  const lean = pose === 'haul' ? -10 : pose === 'stand' ? 0 : 8;
  const hand = pose === 'point' ? [29, -53] : pose === 'haul' ? [19, -40] : [17, -29];
  return <g stroke={ink} strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round">
    <path d={`M-8 -21 -12 -2l-6 2h13l5-16 4 13 12 2-2-5-5-19Z`} fill="#4b4435" />
    <g transform={`translate(${lean} ${phase})`}>
      <path d="M-6-47q-9 1-13 14l3 7 7-8-2 15q10 6 25 0L9-41 6-47Z" fill={coat} />
      <path d="M-6-46 2-38 7-45m-13 8-2 16m5-1 4-9m6-6 4 17" fill="none" stroke="#d3b688" strokeWidth="1" />
      <path d={`M6-43q9 5 ${hand[0] - 3} ${hand[1] + 2}l3 -3 4 2-4 5L11 -25 3 -34Z`}
        fill={coat} />
      <circle cx={hand[0] + 1} cy={hand[1]} r="2.4" fill="#d1a374" strokeWidth="1" />
      <path d="M-7-58q11-4 15 6l-3 8-7 1-5-6Z" fill="#d4aa76" />
      <path d="M-10-55q-3-12 6-12l9 3 5 8-8 2-3-3Z" fill="#4c4b3a" />
      <path d="M4-52h2m0 4 2-1" fill="none" strokeWidth=".8" />
    </g>
  </g>;
}

const coats = ['#985643', '#667461', '#ac9064', '#626b69', '#aa7a56', '#beab81'];
const deckY = (x: number) => 550 - 217 * Math.sin(Math.PI * (x - 522) / 1018) - .030 * (x - 1010);
const railLine = (x0: number, x1: number, lift: number, offset = 0) =>
  series(42, (i) => {
    const x = mix(x0, x1, i / 41);
    return `${i ? 'L' : 'M'}${(x + offset).toFixed(2)} ${(deckY(x) - lift).toFixed(2)}`;
  }).join(' ');

function Bridge({frame, cast}: {frame: number; cast: number}) {
  return <g>
    <path d="M454 559l71-31 41 19v49l-46 29-89-22Zm1020-3 68-26 50 12 36 52-75 23-77-8Z"
      fill="#91815e" stroke="#63523d" strokeWidth="3" />
    <path d="m440 580 79 17 44-25m-95-16 55 16 23-13m955 12 48 18 60-9m-100 13 38 13 48-8"
      fill="none" stroke="#d1ba89" strokeWidth="3" />
    <path d="M516 549Q690 343 939 337T1279 383q146 65 268 151l-18 43q-118-84-234-124-155-75-320-64Q720 384 537 592Z"
      fill="#654432" stroke="#372b22" strokeWidth="4" />
    <path d="M529 574q138-158 302-194 190-54 373 6 199 68 331 167"
      fill="none" stroke="#a56f47" strokeWidth="10" />
    {series(3, (row) => series(10, (i) => {
      const x = 543 + i * 96 + row * 19;
      const tip = Math.min(x + 103, 1540);
      const y = deckY(x) + 18 + row * 11;
      const tail = deckY(tip) + 18 + row * 11;
      return <g key={`${row}-${i}`}>
        <path d={`M${x} ${y}L${tip} ${tail}l-4 12L${x - 4} ${y + 12}Z`}
          fill={['#b17b4f', '#936342', '#775038'][row]} stroke="#483024" strokeWidth="1.8" />
        <path d={`M${x + 2} ${y + 4}L${tip - 6} ${tail + 4}`} stroke="#ddb380" strokeWidth="1" opacity=".7" />
        <circle cx={x + 6} cy={y + 7} r="2" fill="#493128" />
      </g>;
    }))}
    <path d={`${railLine(522, 1540, 0)} ${railLine(1540, 522, 39, 34).replace('M', 'L')}Z`}
      fill="#c29e6d" stroke={ink} strokeWidth="3" />
    {series(30, (i) => {
      const x = 544 + i * 33.7;
      const y = deckY(x);
      return <g key={i} fill="none" strokeLinecap="round">
        <path d={`M${x} ${y}l34-39m-30 39 31-36`} stroke="#8d6747" strokeWidth="1.4" />
        <path d={`M${x + 34} ${y - 38}v-42`} stroke="#61452e" strokeWidth="3.6" />
      </g>;
    })}
    <g transform="translate(34 0)" fill="none" stroke="#6d4934">
      <path d={railLine(522, 1540, 72)} strokeWidth="6" />
      <path d={railLine(522, 1540, 53)} strokeWidth="2.3" />
    </g>
    {series(37, (i) => {
      const x = 558 + i * 25.9 + grain(i, 'crowd-spacing') * 13;
      const s = .57 + .29 * grain(i, 'crowd-scale');
      const y = deckY(x) - 17 - (i % 4) * 6;
      return <g key={i} transform={`translate(${x} ${y}) scale(${s * (i % 5 === 1 ? -1 : 1)} ${s})`}>
        <Person coat={coats[i % coats.length]} pose={i % 7 === 1 ? 'point' : i % 3 === 0 ? 'lean' : 'stand'}
          phase={Math.sin(frame / 16 + i * 2) * 1.65} />
      </g>;
    })}
    <g transform={`translate(1154 ${deckY(1142) - 8}) scale(1.06)`}>
      <Person coat="#a05239" pose="point" phase={-7 * easeOutCubic(seg(frame, cast - 5, cast + 9))} />
    </g>
    <g fill="none" strokeLinecap="round">
      <path d={railLine(522, 1540, 29)} stroke="#483123" strokeWidth="8" />
      <path d={railLine(522, 1540, 30.8)} stroke="#c39763" strokeWidth="2.2" />
      <path d={railLine(522, 1540, 12)} stroke="#805737" strokeWidth="3.7" />
      {series(34, (i) => {
        const x = 529 + i * 30.35;
        const y = deckY(x);
        return <path key={i} d={`M${x} ${y - 35}v39l6 3m-9-40 7-3`} stroke="#6c472e" strokeWidth="3.1" />;
      })}
    </g>
  </g>;
}

const riverEdge = 'M1213 78C1090 136 1066 190 961 232S837 306 746 365 600 421 531 503 407 637 313 820H2000V680C1828 666 1740 597 1608 552S1509 426 1378 393 1228 306 1190 220 1162 131 1213 78Z';
const cities = [
  [22, 272, .70], [103, 269, .58], [211, 282, .77], [348, 275, .60], [469, 262, .64],
  [570, 243, .54], [682, 240, .43], [788, 221, .50], [912, 213, .36],
  [1235, 192, .44], [1360, 234, .43], [1479, 247, .69], [1604, 267, .68], [1746, 295, .63],
  [1894, 295, .65], [2020, 318, .68], [-40, 414, 1.19], [87, 420, .94], [177, 396, 1.12],
  [321, 396, .95], [418, 429, 1.13], [544, 389, .85], [661, 330, .58],
  [144, 535, 1.31], [-10, 568, 1.51], [265, 506, .75], [401, 496, .65],
  [1450, 335, .77], [1547, 389, .88], [1658, 402, 1.26], [1795, 431, 1.08],
  [1932, 439, 1.21], [1954, 572, 1.55], [1782, 535, .94], [1625, 484, .98],
] as const;

function Pennant({x, y, frame, seed}: {x: number; y: number; frame: number; seed: number}) {
  const swish = 4.5 * Math.sin(frame / 11 + seed) + 5.5 * fbm1(`pennant-${seed}`, frame / 12, 2);
  return <g transform={`translate(${x} ${y})`} strokeLinejoin="round">
    <path d="M-6 101 0-25m-7 16 51 6m-39-5-1 10m34-5v12" fill="none" stroke="#5b432e" strokeWidth="3.3" />
    <path d={`M4 2 38 7q-1 29 ${swish} 52l-17 13L6 63Q${10 + swish} 32 4 2Z`}
      fill={seed % 2 ? '#a1553d' : '#b08c59'} stroke="#684733" strokeWidth="1.5" />
    <path d={`M9 9l23 3-1 38-9 12-10-6M19 22h10m-7-4-2 24m-6-7 13-6`}
      fill="none" stroke="#edd2a4" strokeWidth="1.5" opacity=".86" />
    <path d={`M${13 + swish * .32} 65l-1 10m9-6 1 12m8-15 1 9`} stroke="#d6b881" strokeWidth="1.3" />
  </g>;
}

const Banks = memo(function Banks({hatch}: {hatch: string}) {
  return <g>
    <path d="M0 222Q111 155 247 184t221-24q117-135 235-47 98-105 275-20 86-55 199-13 87-35 219 22 148-59 323 24 143-39 281 9v192H0Z"
      fill="#a8aa85" opacity=".72" />
    <path d="M0 259q194-83 353-54t312-65q129 54 238 64 151-62 331-49 196-29 391 34 129-45 375 15v227H0Z"
      fill="#a0a078" opacity=".75" />
    <path d="M0 415Q242 348 452 384t366-139l141-22 259-13 133 90 193 29 456 79v412H0Z"
      fill="#b1a77c" />
    <path d="M0 509q238-19 429-8 63-27 125-70l94 22q-96 95-111 185L381 820H0Zm1534-54q106-25 235 26l231 34v305h-276l-55-178Z"
      fill="#c5a777" stroke="#a0865f" strokeWidth="2" />
    <path d="M0 385q174-42 388-5l62-24m-450 20 178-29 191 10m1089 13q190-26 370 39l172 16M0 619q200-53 450 17m1270-61 280 116M0 685q169-49 348 5"
      fill="none" stroke="#847855" strokeWidth="2.4" opacity=".72" />
    {series(103, (i) => {
      const x = grain(i, 'grass-x') * 2000;
      const y = 230 + grain(i, 'grass-y') * 588;
      return <path key={i} d={`M${x} ${y}l10 -2m-5 1-1-5m10 7 18-4m-7 1 3-7m16 12 8-3`}
        stroke={i % 3 ? '#746d4f' : '#dfc298'} strokeWidth="1.3" fill="none" opacity=".7" />;
    })}
    <path d={riverEdge} stroke="#675d46" strokeWidth="12" fill="none" />
    <path d={riverEdge} stroke="#cfb78e" strokeWidth="8" fill="none" />
    <path d="M0 599q180 14 340-18L219 820H0Zm1792-24 208 53v192h-89Z" fill={hatch} opacity=".39" />
  </g>;
});

const Buildings = memo(function Buildings() {
  return <g>
    {cities.map(([x, y, s], i) => <House key={i} x={x} y={y} scale={s}
      color={['#b09360', '#bd9d71', '#957059', '#a68e65', '#9d7759'][i % 5]} tall={i % 6 === 3 || i === 32} />)}
    <g transform="translate(1660 522) scale(1.15)">
      <path d="M-92 8 79 11l50 27-174 15L-114 34Z" fill="#6d644c" opacity=".52" />
      <path d="M-87 0l35 18 156-9-23-20Z" fill="#ad8d5f" stroke={ink} strokeWidth="2" />
      <path d="M-74-13v-65m34 83v-79M8-4v-74m39 76v-68m36 57v-59"
        stroke="#6c4934" strokeWidth="6" />
      <path d="M-54-19-2-22v13l-52 4Zm69-8 62-5v13l-62 6Z" fill="#a06d49" stroke={ink} strokeWidth="2" />
      <path d="M-23-2v-21m62 23v-27" fill="none" stroke="#554333" strokeWidth="3" />
      <g transform="translate(4 -127)"><Roof width={217} height={54} color="#585d4c" /></g>
      <g transform="translate(2 -159)"><Roof width={139} height={29} color="#777356" /></g>
      <path d="M-41-102h85v11H-41Zm7 4h64" stroke="#b88e5b" strokeWidth="2" fill="#4f4431" />
      {[[-55, -3], [6, -3], [63, -2]].map(([x, y], i) => <g key={x} transform={`translate(${x} ${y}) scale(.61)`}>
        <Person coat={coats[i]} pose="lean" />
      </g>)}
    </g>
    <path d="M1744 471h115l18 7v13l-128 1Zm-4 20v24m35-25v20m66-21v19m26-20v26"
      stroke="#694e34" strokeWidth="2.5" fill="#ae8254" />
    {series(33, (i) => {
      const right = i >= 15;
      const x = right ? 1565 + grain(i, 'market-x') * 456 : 35 + grain(i, 'market-x') * 483;
      const y = right ? 423 + grain(i, 'market-y') * 157 : 407 + grain(i, 'market-y') * 187;
      const s = .37 + grain(i, 'market-height') * .37;
      return <g key={i} transform={`translate(${x} ${y}) scale(${s * (i % 4 ? 1 : -1)} ${s})`}>
        <Person coat={coats[i % coats.length]} pose={i % 7 === 2 ? 'lean' : 'stand'} />
      </g>;
    })}
    <path d="M1827 570l71 10-4 7-70-10Zm16 4v26m43-20v27m-25-22q-9 14 11 17 15 0 12-15"
      fill="#896a48" stroke="#654933" strokeWidth="2" />
    <path d="M270 523l63-9 43 15-70 9Z" fill="#a08055" stroke="#69513a" strokeWidth="2.5" />
    <path d="M278 524q-12-26 5-26h21q18 1 8 24m13 5q-5-25 12-24l16 4q10 8 6 19"
      fill="#8c6d4d" stroke="#5e4a37" strokeWidth="2.2" />
  </g>;
});

function Rapids({frame, clip}: {frame: number; clip: string}) {
  return <g clipPath={clip} fill="none" strokeLinecap="round">
    {series(137, (i) => {
      const x = 250 + grain(i, 'flow-x') * 1740 + 15 * Math.sin(frame / 86 + i);
      const phase = (grain(i, 'flow-y') + frame * (.00055 + .00092 * grain(i, 'flow-speed'))) % 1;
      const y = 158 + phase * 720;
      const w = (16 + grain(i, 'flow-w') * 83) * (.45 + .9 * phase);
      const opacity = (.28 + grain(i, 'flow-ink') * .55) * Math.sin(Math.PI * phase);
      return <path key={i} d={`M${x - w} ${y + w * .13}q${w * .65} -${w * .24} ${w} -${w * .17}t${w * .56} -${w * .08}m-${w * .95} ${5 + phase * 7}q${w * .55} -${w * .15} ${w * .81} -${w * .12}`}
        stroke={i % 4 === 0 ? '#354d48' : '#f6ddab'} strokeWidth={.65 + 2.2 * grain(i, 'flow-stroke')}
        opacity={opacity} />;
    })}
    <path d="M659 490q63-81 228-113m-259 167q58-76 191-124m-280 220q53-93 139-143m791 2q79 31 146 107m-93-17q68 33 129 99"
      stroke="#e2c99b" strokeWidth="2.4" opacity=".64" />
  </g>;
}

function Sampan({x, y, rotate, scale: s, frame}: {x: number; y: number; rotate: number; scale: number; frame: number}) {
  return <g transform={`translate(${x} ${y + Math.sin(frame / 24 + x) * 2}) rotate(${rotate}) scale(${s})`}>
    <path d="M-110 18Q-42 51 140 26m-214 4q51 22 163 18m-94-6q-26 14-84 7" fill="none" stroke="#dac496" strokeWidth="2.9" opacity=".71" />
    <path d="M-112-16Q-16 5 114-24l-36 41-109 11q-49-3-60-21Z" fill="#824f3a" stroke={ink} strokeWidth="3" />
    <path d="M-101-11Q-30 4 96-17L62 2-48 10Z" fill="#b48d58" />
    <path d="M-43 3q-15-38 9-51l74-10q30 9 18 49Z" fill="#a07e53" stroke={ink} strokeWidth="3" />
    {series(13, (i) => <path key={i} d={`M${-35 + 6.1 * i} ${-46 - i * .86}q-16 15 -7 48`} stroke="#e0bb7d" strokeWidth="1" fill="none" />)}
    <g transform="translate(76 -13) scale(.78)"><Person coat="#687761" pose="lean" /></g>
    <path d="M78-39l68 64-6 9 13-2 9-13" fill="none" stroke="#554533" strokeWidth="3" />
  </g>;
}

function bargeAt(frame: number, d: Direction) {
  const approach = seg(frame, d.beats[0].from, d.beats[3].from);
  const lower = easeInOutCubic(seg(frame, d.mast, d.mast + 75));
  const brace = easeOutCubic(seg(frame, d.pole - 3, d.pole + 27));
  const mastAction = actionAt(frame, d.mast+11, 'inertia', {drive: 11, prep: 8, settle: 14});
  const poleAction = actionAt(frame, d.pole, 'gesture', {drive: 2, prep: 5, settle: 10});
  return {
    x: mix(1409, 1034, approach) + Math.sin(frame / 36) * 4,
    y: mix(665, 544, approach) + Math.sin(frame / 10) * 3,
    angle: -9 + Math.sin(frame / 21) * 1.6,
    mastAngle: 8 + 71 * (.72*lower+.28*mastAction.pose) + Math.sin(frame / 18) * 2,
    poleAngle: -5 - 46 * brace + Math.sin(frame / 12) * 4 + poleAction.recoil * 2,
  };
}
type BargePose = ReturnType<typeof bargeAt>;

function Barge({pose, frame}: {pose: BargePose; frame: number}) {
  return <g transform={`translate(${pose.x} ${pose.y}) rotate(${pose.angle})`} strokeLinejoin="round">
    <path d="M-202 14q12 46 161 47 96 2 259-34-92 47-229 52-148 5-192-41-15-21 1-24Z"
      fill="#e6d4a3" opacity=".53" />
    <g stroke="#e2cba0" fill="none" opacity=".79" strokeLinecap="round">
      {series(7, (i) => {
        const drift = (frame * 1.48 + i * 13) % 92;
        return <path key={i} d={`M${-175 + drift} ${31 + i * 8}q${36 + drift} 21 ${87 + 2 * drift} 5`} strokeWidth={2.5 - i * .22} />;
      })}
      <path d="M-193 17q-42 25-26 51m35-40q-31 25 3 45m320-38q44-6 110-20" strokeWidth="2.3" />
    </g>
    <path d="M-202-23q17 13 55 11l247-6q52-1 102-19l-8 35q-54 47-151 49l-127 1q-66-5-94-30Z"
      fill="#6f4a38" stroke="#3e3025" strokeWidth="5" />
    <path d="M-200-24q49 4 89-19l233-5 81 12q-27 28-122 40l-186 4q-67 0-84-15Z"
      fill="#ba965f" stroke={ink} strokeWidth="3.6" />
    <path d="M-189-7q39 32 133 30l143-5q57-1 109-34m-379 27q46 33 126 29l137-3q74-9 97-22m-350 5q38 23 112 27"
      stroke="#d6ac75" fill="none" strokeWidth="2" opacity=".8" />
    {series(21, (i) => <path key={i} d={`M${-130 + i * 13} ${-17 - i * .22}l18 19m-5 10 6 12m-1 6 2 7`}
      stroke="#5e4935" strokeWidth="1.1" opacity=".75" />)}
    {series(12, (i) => {
      const x = 44 + i % 4 * 26 + Math.floor(i / 4) * 5;
      const y = -34 - Math.floor(i / 4) * 14;
      return <g key={i} transform={`translate(${x} ${y}) rotate(${grain(i, 'sack') * 18 - 9})`}>
        <path d="M-16 7q-5-13 4-22l21-2q9 7 7 22-9 11-32 2Z" fill={i % 3 ? '#ad8d56' : '#c4a56c'} stroke="#604c37" strokeWidth="1.65" />
        <path d="M-10 5q5-8 17-10m-9-6 8-2" stroke="#e0bd82" strokeWidth="1.15" fill="none" />
      </g>;
    })}
    <path d="M77-39q6-57 61-55 35 9 39 47l-21 8Z" fill="#a68a5e" stroke={ink} strokeWidth="3" />
    {series(12, (i) => <path key={i} d={`M${84 + i * 7} ${-48 - (i < 6 ? i : 12 - i) * 6}q3 10 -2 18`} stroke="#e5c18b" fill="none" strokeWidth="1.2" />)}
    <g transform="translate(15 -26)">
      <path d="M-11 9v-32h22V8L1 18Z" fill="#654633" stroke={ink} strokeWidth="2" />
      <g transform={`rotate(${pose.mastAngle})`}>
        <path d="M-3 4-5-178 2-194 5-3Z" fill="#775332" stroke="#4d3829" strokeWidth="2" />
        <path d="M0-11-2-178" fill="none" stroke="#e5bb80" strokeWidth="1.5" />
        <path d="M1-166l55 7m-54-8 37 10 4 48-14 7-35-5Z" fill="#ab8a63" stroke="#573d2c" strokeWidth="2.2" />
        <path d="M6-160l3 49m12-47 3 47m9-46 1 43m-34-20 37 4m-42 18 43 6"
          fill="none" stroke="#edd09e" strokeWidth="1.3" />
        <path d="M-10-14h19m-18-4h16m-17-4h19" stroke="#ab895c" strokeWidth="1.8" />
      </g>
    </g>
    {[[-129, -21, 1.03], [-69, -24, .96], [-28, -29, .89], [157, -24, .92]].map(([x, y, s], i) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
      <g transform={`translate(26 -40) rotate(${pose.poleAngle + i * 17})`}>
        <path d={`M0 60v-${i ? 138 : 191}`} stroke="#554734" strokeWidth="3.5" />
        <path d="M1 58v-159" stroke="#d9be8a" strokeWidth="1" />
      </g>
      <Person coat={coats[1 + i]} pose={i ? 'lean' : 'point'} phase={Math.sin(frame / 14 + i) * 2.3} />
    </g>)}
    <path d="M-190-22q15-22 24-16 8 10-7 14m18-17 12 37m-6-32 19 29m279-34 40-47"
      fill="none" stroke="#674e35" strokeWidth="2.2" />
  </g>;
}

const ropeOrigin: Point = [1190, deckY(1142) - 64];
function ropeAt(frame: number, cast: number, pose: BargePose) {
  const p = easeOutCubic(seg(frame, cast, cast + 38));
  const [x, y] = ropeOrigin;
  const tip: Point = [mix(x, pose.x + 60, p), mix(y + 5, pose.y - 35, p)];
  const hang = 1 - easeInOutCubic(seg(frame, cast + 29, cast + 64));
  const bend = 80 * Math.sin(Math.PI * p) + 24 * hang + 9 * Math.sin(frame / 16);
  return {p, tip, bend};
}

function RescueRope({rope}: {rope: ReturnType<typeof ropeAt>}) {
  const [x, y] = ropeOrigin;
  const [tx, ty] = rope.tip;
  const path = `M${x} ${y}Q${x + rope.bend + 31} ${y - 30 * Math.sin(Math.PI * rope.p)} ${mix(x, tx, .75) + rope.bend} ${mix(y, ty, .5)}T${tx} ${ty}`;
  return <g opacity={rope.p * .98} fill="none" strokeLinecap="round">
    <path d={path} stroke="#483b28" strokeWidth="7" />
    <path d={path} stroke="#e1b974" strokeWidth="4.2" />
    <path d={path} stroke="#5f482e" strokeWidth="1.3" strokeDasharray="1.7 5" />
    <ellipse cx={tx} cy={ty + 4} rx={9} ry={4.5} transform={`rotate(-29 ${tx} ${ty})`} stroke="#584835" strokeWidth="3" />
  </g>;
}

function ScrollArt({view, frame, d, pose, rope, shot}: {
  view: WindowBox; frame: number; d: Direction; pose: BargePose; rope: ReturnType<typeof ropeAt>; shot: Shot;
}) {
  const id = useId();
  const waterClip = `url(#${id}-banks)`;
  return <svg aria-hidden="true" width="100%" height="100%" viewBox={view.join(' ')} preserveAspectRatio="none"
    style={{display: 'block'}}>
    <ScrollMaterial id={id} />
    <defs>
      <clipPath id={`${id}-banks`}><path d={riverEdge} /></clipPath>
      <linearGradient id={`${id}-shadow`} x1="17%" y1="0%" x2="70%" y2="100%">
        <stop stopColor="#242620" stopOpacity=".78" />
        <stop offset="1" stopColor="#242620" stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect width="2000" height="820" fill={`url(#${id}-silk)`} />
    <Banks hatch={`url(#${id}-hatch)`} />
    <path d={riverEdge} fill={`url(#${id}-water)`} />
    <Rapids frame={frame} clip={waterClip} />
    <g clipPath={waterClip}>
      <path d="M533 577Q706 376 932 365t414 80l201 108-96 115q-172-83-302-92-185-18-410 110Z"
        fill={`url(#${id}-shadow)`} opacity={shot === 1 ? .96 : .57} />
      <path d="M583 613q135-117 310-145m-252 173q127-102 198-116m496-18 134 86m-179-41q70 24 137 83"
        fill="none" stroke="#b6a987" strokeWidth="1.26" opacity=".67" />
    </g>
    <g opacity=".74"><Sampan x={1050} y={247} scale={.36} rotate={-15} frame={frame} /></g>
    <Sampan x={755 + 32 * Math.sin(frame / 260)} y={707} scale={.83} rotate={-19} frame={frame} />
    <Sampan x={1762 + 27 * Math.sin(frame / 179)} y={738} scale={.8} rotate={17} frame={frame} />
    <Buildings />
    {[[77, 471, .94], [351, 448, .7], [483, 506, 1.03], [1459, 356, .58], [1798, 543, .92], [1941, 644, 1.39]].map(([x, y, s], i) =>
      <Willow key={x} x={x} y={y} scale={s} seed={41 + i * 13} wind={Math.sin(frame / 23 + i)} />)}
    {[[180, 303], [404, 415], [1606, 426], [1770, 448], [1878, 506]].map(([x, y], i) =>
      <Pennant key={x} x={x} y={y} seed={i} frame={frame} />)}
    <Barge pose={pose} frame={frame} />
    <Bridge frame={frame} cast={d.cast} />
    {(shot === 2 || shot === 4) && <RescueRope rope={rope} />}
    <rect width="2000" height="820" fill={`url(#${id}-weave)`} opacity=".09" />
    <Fibers />
    <path d="M18 20Q984 8 1980 22l-6 777q-967 10-1958-1Zm11 12h1941v755H30Z"
      fill="none" stroke="#846047" opacity=".71" strokeWidth="1.55" />
    <path d="M1808 655l66-4 1 69-65-2Zm8 8 46-2 2 48-46 1Zm8 4v31h12v-26h9v28h9v-34m-30 16h29"
      fill="none" stroke={red} strokeWidth="3" opacity=".62" transform="rotate(4 1842 685)" />
  </svg>;
}

const structureY = (x: number) => 624 - 363 * Math.sin(Math.PI * (x - 331) / 1338);
const structureXs = [331, 452, 574, 697, 819, 941, 1063, 1185, 1307, 1429, 1551, 1669];

function Timber({a, b, width, fill, endGrain = true}: {
  a: Point; b: Point; width: number; fill: string; endGrain?: boolean;
}) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy);
  const cap = width * .5;
  return <g transform={`translate(${a[0]} ${a[1]}) rotate(${Math.atan2(dy, dx) * 180 / Math.PI})`}>
    <path d={`M-6 ${-cap}H${length}q8 ${cap} 0 ${width}L-6 ${cap}q7 -${cap} 0 -${width}Z`}
      fill={fill} stroke="#432e23" strokeWidth="3" />
    <path d={`M-3 ${-cap + 2}l11 -7H${length + 10}l-10 7Z`}
      fill="#dcba7e" stroke="#62412e" strokeWidth="1.55" />
    <path d={`M5 ${cap - 3}q${length * .31} 4 ${length * .53} -2t${length * .44} 1M10 -3q${length * .38} -3 ${length * .62} 1m-${length * .59} -2q15 5 28 2`}
      fill="none" stroke="#492f23" strokeWidth="1.15" opacity=".73" />
    {endGrain && <g transform={`translate(${length - 1} 0)`}>
      <path d={`M0 ${-cap}l10-7 5 3 0 ${width - 4}L1 ${cap}q5 -${cap} -1 -${width}Z`}
        fill="#795036" stroke="#4f3527" strokeWidth="1.6" />
      <path d={`M4 ${-cap + 2}q4 ${cap} 0 ${width - 5}m4-${width - 4}q4 ${cap} 0 ${width - 5}`}
        stroke="#d2a36a" fill="none" strokeWidth="1.1" />
    </g>}
    <circle cx="14" cy="-.5" r="2.8" fill="#3c2d23" />
    <circle cx={length - 16} cy="-.5" r="2.8" fill="#3c2d23" />
  </g>;
}

function Masonry({x, flip, hatch}: {x: number; flip: number; hatch: string}) {
  return <g transform={`translate(${x} 0) scale(${flip} 1)`}>
    <path d="M-362 490-38 505-23 525H24v126L-3 667h-340Z" fill="#80745a" stroke="#493b2e" strokeWidth="3" />
    <path d="M-355 492-36 502-25 528 24 525v22h-50l-24-18-305-11Z"
      fill="#cbb087" stroke="#5a4735" strokeWidth="3" />
    <path d="M-349 543h325l30 13m-362 12h380m-384 35h386m-386 35h383m-167-89v18m100-21v20m-20 3v33m-105-33v33m68 0v34m-128 0v-35"
      fill="none" stroke="#594637" strokeWidth="2" />
    <path d="M-350 550H22v101L-3 665h-347Z" fill={hatch} opacity=".43" />
  </g>;
}

function LoadTrace({frame, start, side}: {frame: number; start: number; side: number}) {
  const p = easeInOutCubic(seg(frame, start, start + 36));
  const a = `M1000 245Q${1000 + side * 318} 270 ${1000 + side * 566} 513l${side * 90} 100`;
  return <g fill="none">
    <path d={a} stroke="#70452b" strokeWidth="14" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
    <path d={a} stroke="#e0a761" strokeWidth="5" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
    {p >= 0.72 && (
      <path d={`M${1000 + side * 635} 604l${side * 30} 18-5-37`} fill="none"
        stroke="#b55137" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    )}
  </g>;
}

function StructureArt({view, frame, d}: {view: WindowBox; frame: number; d: Direction}) {
  const id = useId();
  const strutSpread = easeInOutCubic(seg(frame, d.joints - 9, d.joints + 25)) *
    (1 - easeInOutCubic(seg(frame, d.banks - 34, d.banks + 8)));
  const vessel = easeInOutCubic(seg(frame, d.passage - 15, d.passage + 82));
  return <svg aria-hidden="true" width="100%" height="100%" preserveAspectRatio="none"
    viewBox={view.join(' ')} style={{display: 'block'}}>
    <ScrollMaterial id={id} cool />
    <defs>
      <radialGradient id={`${id}-board`} cx="55%" cy="43%" r="75%">
        <stop stopColor="#ede0b9" />
        <stop offset=".67" stopColor="#c9bb93" />
        <stop offset="1" stopColor="#8b8a6d" />
      </radialGradient>
      <pattern id={`${id}-grid`} width="35" height="35" patternUnits="userSpaceOnUse">
        <path d="M0 35V0h35" fill="none" stroke="#7c836c" strokeWidth="1.1" opacity=".52" />
      </pattern>
    </defs>
    <rect width="2000" height="820" fill={`url(#${id}-board)`} />
    <rect x="42" y="43" width="1916" height="733" fill={`url(#${id}-grid)`} stroke="#79785c" strokeWidth="2.75" />
    <rect x="56" y="57" width="1888" height="705" fill="none" stroke="#aaa47e" strokeWidth="1.7" />
    <path d="M238 652h1498m-1445-12v63m1422-63v63m-1317 16h1220m-1230-10 10 10-10 10m1240-20-10 10 10 10m-625-563v552"
      stroke="#717e6c" strokeWidth="2.1" fill="none" strokeDasharray="9 7" />
    <path d="M117 655h1755v57H117Z" fill="#84978a" opacity=".39" />
    {series(31, (i) => {
      const x = ((i * 177 + frame * (i % 3 + 1)) % 1630) + 150;
      const y = 657 + i % 6 * 9;
      return <path key={i} d={`M${x} ${y}q23-5 48-3m-24 7 39-4`} stroke="#657e73" fill="none" strokeWidth="1.7" opacity=".65" />;
    })}
    <Masonry x={331} flip={1} hatch={`url(#${id}-hatch)`} />
    <Masonry x={1668} flip={-1} hatch={`url(#${id}-hatch)`} />
    <path d="M302 628Q424 323 745 253q256-125 512 0 320 70 446 375"
      stroke="#76614a" strokeWidth="3.8" strokeDasharray="8 5" fill="none" />
    {structureXs.slice(0, -1).map((x, i) => {
      const b = structureXs[i + 1];
      const offset = 41 + strutSpread * 89;
      return <Timber key={x} a={[x + 4, structureY(x) - offset]} b={[b + 25, structureY(b) - offset]}
        width={22} fill="#8e7051" />;
    })}
    {structureXs.slice(0, -1).map((x, i) => {
      const b = structureXs[i + 1];
      const underside = 24 + (i % 2) * 16;
      return <Timber key={x} a={[x - (i === 0 ? 0 : 28), structureY(x) + underside]}
        b={[b + (i === 10 ? 0 : 34), structureY(b) + underside]} width={33} fill={i % 2 ? '#ae774f' : '#94633f'} />;
    })}
    {structureXs.slice(1, -1).map((x, i) =>
      <Timber key={x} a={[x - 53, structureY(x) + 29]} b={[x + 34, structureY(x) - 21 - strutSpread * 61]}
        width={18} fill={i % 2 ? '#bb9261' : '#a67d55'} />)}
    {structureXs.slice(1, -1).map((x, i) => {
      const y = structureY(x) + 27;
      return <g key={x}>
        <path d={`M${x - 13} ${y + 9}l56-40 21 6-52 43Z`} fill="#bd9160" stroke="#573b2a" strokeWidth="2.2" />
        <path d={`M${x + 6} ${y + 5}l45-33m-34 39 36-28`} stroke="#e7c38d" strokeWidth="1.3" />
        <circle cx={x + 20} cy={y - 4} r={i % 2 === 0 ? 4 : 2.9} fill="#634532" />
      </g>;
    })}
    <LoadTrace frame={frame} start={d.banks} side={-1} />
    <LoadTrace frame={frame} start={d.banks + 3} side={1} />
    <g opacity={.72 * Math.min(1, seg(frame, d.passage - 22, d.passage + 2) * 3)}
      transform={`translate(${mix(1355, 766, vessel)} 627) scale(1.13)`}>
      <path d="M-118 4q86 19 244-9l-23 25q-126 26-203-3Zm95-1 6-32h38l21 28m-39-26 68-19"
        fill="#8b9a86" stroke="#445b51" strokeWidth="3" />
      <path d="M-170 22q60-3 110 14 104 11 196-6m-219 16q75 15 181 2" fill="none" stroke="#435c50" strokeWidth="2" />
    </g>
    <rect width="2000" height="820" fill={`url(#${id}-weave)`} opacity=".11" />
    <Fibers />
  </svg>;
}

function Finial({angle = 0}: {angle?: number}) {
  const id = useId();
  return <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 260 700"
    style={{display: 'block', overflow: 'visible'}}>
    <defs>
      {/* Flat painterly mineral-pigment Song/Ming woodblock tones (non-3D matte celadon & raw silk) */}
      <linearGradient id={`${id}-jade`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop stopColor="#2f493e" /><stop offset=".58" stopColor="#466858" /><stop offset="1" stopColor="#355245" />
      </linearGradient>
      <linearGradient id={`${id}-silk`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop stopColor="#756643" /><stop offset=".55" stopColor="#9c8959" /><stop offset="1" stopColor="#7f6e48" />
      </linearGradient>
      <pattern id={`${id}-braid`} width="16" height="18" patternUnits="userSpaceOnUse">
        <path d="M-2 9l10-8 10 8L8 17Zm7 0 3-3 3 3-3 3Z" fill="none" stroke="#dfc283" strokeWidth=".9" />
      </pattern>
    </defs>
    <g transform={`rotate(${angle} 130 347)`}>
      <path d="M74 137Q131 121 188 138L192 538q-58 23-117 7Z"
        fill={`url(#${id}-silk)`} stroke="#4e3624" strokeWidth="4" />
      <path d="M75 147q50-13 111 0l3 387q-59 21-113 6Z" fill={`url(#${id}-braid)`} opacity=".62" />
      <path d="M82 170q48-12 101 0m-99 5q39-10 95 1m-93 333q50 14 97-4m-98 9q47 17 97-2"
        stroke="#cda964" fill="none" strokeWidth="2.8" />
      <path d="M81 132q-14-18-11-43 1-29 31-36l10-30q17-19 42 0l10 28q33 6 32 35l-7 42q-44 17-107 4Zm-7 414q56 17 115-8l3 38q15 29-15 48l-16 5-6 31q-27 20-45 2l-9-29q-41-3-37-41Z"
        fill={`url(#${id}-jade)`} stroke="#243931" strokeWidth="4" />
      <path d="M76 110q51 15 115-1m-112 9q56 13 109-3m-116 458q56 16 119-3m-116 9q55 17 113-2"
        fill="none" stroke="#bfac72" strokeWidth="3.2" />
      <path d="M82 86q52-25 99-2-19 31-83 19 32-12 45-6m-58-2q10-12 22-19 20-14 42-6m-55 524q52 19 85-2-14 39-74 18 16-5 36 0"
        stroke="#c4c695" strokeWidth="2" fill="none" />
      <path d="M117 33q15-14 28-2m-43 27q33-9 57-4m-55 576q26 8 54 1m-36 22q10 7 20-1"
        stroke="#ded29f" strokeWidth="2" fill="none" opacity=".76" />
      <path d="M86 252q-43 23-33 113t57 104m-19-182q-22 44-2 93m8 62q10 15 21 20"
        stroke="#483829" strokeWidth="8.5" fill="none" />
      <path d="M86 252q-43 23-33 113t57 104m-19-182q-22 44-2 93m8 62q10 15 21 20"
        stroke="#d6b26d" strokeWidth="2.8" fill="none" strokeDasharray="3 4" />
    </g>
  </svg>;
}

function ImperialSeal() {
  const id = useId();
  return <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 280 300"
    style={{display: 'block', overflow: 'visible'}}>
    <defs>
      <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop stopColor="#cfa468" /><stop offset=".55" stopColor="#a35e3e" />
        <stop offset="1" stopColor="#6b3e30" />
      </linearGradient>
    </defs>
    <path d="M42 133l131-28 58 44 3 99-129 37-59-42Z" fill={`url(#${id})`} stroke="#4e2d24" strokeWidth="4.5" />
    <path d="M42 133l68 38 121-22-58-44Z" fill="#ba8553" stroke="#56372b" strokeWidth="3" />
    <path d="M111 170l121-22 2 100-129 37Z" fill="#853c2c" stroke="#593023" strokeWidth="3" />
    <path d="M120 177l105-20-2 82-109 32Z" fill="#aa4932" stroke="#e5a36c" strokeWidth="3.2" />
    <path d="M131 186l84-15-1 60-90 28Zm8 2-2 34 20-4 2-29m-20 48 25-7m-13-6-1 23m24-61-2 53m7-44 25-7m-25 16 23-7m-23 18 24-8m-11-18-2 32"
      fill="none" stroke="#e7ac76" strokeWidth="3" opacity=".93" />
    <path d="M69 142q9-36 26-56-21-23-5-51l35-20 28 18 7 20 47 19-16 36-15 31-55 23Z"
      fill={`url(#${id})`} stroke="#58352a" strokeWidth="3" />
    <path d="M81 135q40-4 42-43m-23-8q21 16 35 4l30 6 19-21m-85 1q-11-24 15-44l21 5m11 2-13 17 15 9m33 18-12 28-21 9-18 27m26-28q-29 13-34-8"
      fill="none" stroke="#ebba82" strokeWidth="3" />
    <path d="m108 53 11-8 9 6-10 8Zm82 27 9-12 12 6-9 10m-161 65 55 31 2 89"
      fill="#694435" stroke="#de9e64" strokeWidth="2.1" />
    <path d="M57 155l10 89m8-76 9 83m83-156-7 10m-61-24q-7-22 10-35m47 44 28 9"
      stroke="#714534" fill="none" strokeWidth="1.3" />
  </svg>;
}

function PoleStandees({frame, cue}: {frame: number; cue: number}) {
  const id = useId();
  const sweep = 7 * Math.sin(frame / 26) - 19 * easeInOutCubic(seg(frame, cue - 2, cue + 35));
  return <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 420 580"
    style={{display: 'block', overflow: 'visible'}}>
    <ScrollMaterial id={id} />
    <path d="M13 539q167 4 398-46l-41 38q-105 25-245 35l-71-5Z" fill="#654434" stroke="#b09259" strokeWidth="3" />
    <path d="M38 545q119 5 336-39m-304 45q135 1 280-27" fill="none" stroke="#ba945d" strokeWidth="2.5" />
    <g opacity=".68" transform="translate(315 514) scale(1.65)"><Person coat="#53685b" pose="lean" /></g>
    <path d="M142 379q-10 56-39 120l-31 16 8 12 61-5 49-91 20 4 9 74q24 9 61-5l5-11-26-5-11-108Z"
      fill="#424638" stroke="#292d24" strokeWidth="4.8" />
    <path d="M159 410q-21 53-49 91m130-83 3 67m-144 26q11-5 25-3m110-5 29-5"
      fill="none" stroke="#a38d64" strokeWidth="2.6" />
    <path d="M181 221q-41 36-42 75l-22 85q45 40 125 24l-7-91 31-45-43-23-14-24Z"
      fill="#576b5a" stroke="#322e24" strokeWidth="5" />
    <path d="M181 228 205 270l23-28m-77 58q31 23 80 9m-85 15q55 33 89 20m-74-28-13 66 37 18m11-69-13 64m29-64 6 64"
      fill="none" stroke="#acaa77" strokeWidth="3.3" />
    <path d="M132 350q49 23 103 9l2 16q-48 15-111-6Z" fill="#9d7954" stroke="#4c3e2d" strokeWidth="3" />
    <path d="M179 226q-16-14-14-39 4-24 22-31l34 14 8 39-12 26-24 6Z"
      fill="#d0a976" stroke="#4a3628" strokeWidth="4" />
    <path d="M159 181q-3-33 23-42 25-5 48 11l16 15-26 16-15-10-26 6-11 17Z" fill="#514e3b" stroke="#343025" strokeWidth="4" />
    <path d="M171 162q22-22 54-8m-16 33 8 3m-3 8 11 6-13 7m-10 7 13 2m-39-37 8 13"
      stroke="#a28256" fill="none" strokeWidth="2.65" strokeLinecap="round" />
    <g transform={`rotate(${sweep} 242 288)`}>
      <path d="M236 528 241 43 247 27l3 32-3 476Z" fill="#8e895b" stroke="#443b2b" strokeWidth="3" />
      <path d="M243 490 246 62m-9 68 12-3m-13 64 14-4m-15 71 15-3m-16 125 15-4m-15 65 14-3" fill="none" stroke="#dcc78a" strokeWidth="2" />
      <path d="M233 258q-3-8 6-12 13-6 19 3l-8 12-12 5Zm0 74q-4-11 9-13 11-1 14 9l-7 9-13 1Z"
        fill="#d4aa73" stroke="#5b432f" strokeWidth="2.5" />
    </g>
    <path d="M153 267q15-11 27 5l7 34 54 12-1 24-70 2-29-47Zm65-20q12 9 14 13l12-10 8 17-21 29-24-33Z"
      fill="#5a7161" stroke="#3c382a" strokeWidth="4" />
    <path d="M151 280l18 11 12 28 45 11m-73 19q44 24 67 16" fill="none" stroke="#b5ad79" strokeWidth="2.2" />
    <path d="M141 379l18-78q22 2 29 23l-6 81-30-11Z" fill={`url(#${id}-hatch)`} opacity=".48" />
    <path d="M170 163q22-9 58 3m-82 215q24 17 39 20m-36-101 17 14" fill="none" stroke="#e9c992" strokeWidth="1.6" />
  </svg>;
}

function Haulers({frame, start}: {frame: number; start: number}) {
  const strain = easeOutCubic(seg(frame, start, start + 26));
  const pulse = Math.sin(frame / 14) * 2.1;
  return <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 660 430"
    style={{display: 'block', overflow: 'visible'}}>
    <path d="M0 344 435 365l154-20 25 16-94 31-418-12-93-16Z" fill="#73684b" stroke="#a58b5d" strokeWidth="2.4" />
    <path d="M1 306l378 23 27 13-403-19Zm14 44v-65m72 70v-63m82 67v-64m123 72v-70"
      fill="#684a34" stroke="#b39162" strokeWidth="5" />
    {[94, 185, 276].map((x, i) =>
      <g key={x} transform={`translate(${x} ${294 + i * 6}) scale(${1.25 + i * .07})`}>
        <Person coat={coats[(i + 2) % coats.length]} pose={i === 1 ? 'point' : 'lean'} phase={pulse * (i - 1)} />
      </g>)}
    {[285, 420, 534].map((x, i) => (
      <g key={x} transform={`translate(${x - 17 * strain} ${367 - i * 5}) scale(${1.95 - i * .23}) rotate(${-13 - (i + 2) * strain})`}>
        <Person coat={coats[i + 1]} pose="haul" phase={pulse * (i - .7)} />
        <path d="M-10-37q8-1 17 5l-4 11-14-5Z" fill="#c2a173" opacity=".75" />
      </g>
    ))}
    <path d={`M${248 - strain * 14} 297Q415 ${294 + pulse} 577 247q40-10 83-15`}
      stroke="#543b29" strokeWidth="8.5" fill="none" />
    <path d={`M${248 - strain * 14} 297Q415 ${294 + pulse} 577 247q40-10 83-15`}
      stroke="#ddbd81" strokeWidth="3.5" strokeDasharray="6 2" fill="none" />
    <path d="M16 371q58 9 107 11m13 8 208 1m96 9 100-18" stroke="#c9a378" strokeWidth="3" fill="none" />
  </svg>;
}

function Bracket({frame, cue}: {frame: number; cue: number}) {
  const id = useId();
  const lift = 72 * easeInOutCubic(seg(frame, cue - 16, cue + 20)) *
    (1 - easeInOutCubic(seg(frame, cue + 41, cue + 109)));
  return <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 520 440"
    style={{display: 'block', overflow: 'visible'}}>
    <ScrollMaterial id={id} />
    <path d="M36 318l64-75 145 18 217 54-99 66-158 6-179-44Z"
      fill="#9b865f" stroke="#563b2d" strokeWidth="4" />
    <path d="M27 343l181 46 154-8 101-64v24l-94 71-159 10-181-55Z"
      fill="#6d5942" stroke="#5b3d30" strokeWidth="3" />
    <path d="M35 345l170 43 153-10 99-54m-412 40 83 20m36 10 41 12m32-8 121-8"
      fill="none" stroke="#d2b27b" strokeWidth="2.7" />
    <path d="M53 344l151 33 151-9 83-48-93-20-144-27Z" fill={`url(#${id}-hatch)`} opacity=".5" />
    {[
      [[65, 302], [375, 234]], [[116, 323], [426, 254]],
      [[112, 269], [239, 332]], [[177, 248], [329, 319]],
      [[125, 250], [270, 177]], [[189, 276], [356, 198]],
      [[207, 189], [391, 257]], [[161, 219], [341, 286]],
      [[225, 199], [320, 142]], [[298, 225], [407, 159]],
    ].map(([a, b], i) =>
      <Timber key={i} a={[a[0], a[1]]} b={[b[0], b[1]]} width={i < 4 ? 31 : 23}
        fill={i % 2 === 0 ? '#a06b44' : '#bc8f58'} />)}
    <g transform={`translate(0 ${-lift})`}>
      <Timber a={[237, 173]} b={[430, 194]} width={29} fill="#b28151" />
      <Timber a={[215, 192]} b={[357, 114]} width={26} fill="#c79861" />
      <path d="M279 155l19 2 5 11-20 11-17-7Z" fill="#886046" stroke="#523b2c" strokeWidth="2.2" />
      <path d="M281 160l11 2 4 6-11 6-11-4Z" fill="#3f3025" />
    </g>
    {lift > 0 && <path d={`M284 163v${-lift}m62 36v${-lift}m64-6v${-lift}`}
      stroke="#d9ac64" strokeWidth="2.6" strokeDasharray="4 6" opacity={lift / 72} />}
  </svg>;
}

type WindowKey = {frame: number; view: WindowBox};
function windowAt(frame: number, keys: readonly WindowKey[]): WindowBox {
  const next = keys.findIndex((key) => key.frame >= frame);
  if (next < 0) return keys[keys.length - 1].view;
  if (next === 0) return keys[0].view;
  const a = keys[next - 1];
  const b = keys[next];
  const p = seg(frame, a.frame, b.frame);
  const glide = .55 * p + .45 * easeInOutCubic(p);
  return [
    mix(a.view[0], b.view[0], glide), mix(a.view[1], b.view[1], glide),
    mix(a.view[2], b.view[2], glide), mix(a.view[3], b.view[3], glide),
  ];
}

function lensFor(shot: Shot, frame: number, d: Direction) {
  const {from, to} = d.beats[shot];
  const keys = (landmarks: readonly (readonly [number, number, number, number, number])[]) =>
    landmarks.map(([frame, cx, cy, zoom, tilt]) => ({frame, cx, cy, zoom, tilt, ease: 'smooth' as const}));
  const cameras = [
    keys([[from, 1040, 493, .93, 0], [d.light, 894, 518, 1.06, .4], [d.river, 1043, 551, 1.1, 0],
      [d.bridge, 1121, 521, 1.24, -.24], [to, 1175, 530, 1.32, 0]]),
    keys([[from, 914, 502, .98, 0], [d.arch + 65, 1033, 544, 1.1, -.37], [d.mast + 37, 967, 542, 1.18, 0],
      [d.pole + 18, 903, 589, 1.03, -.48], [to, 948, 543, 1.07, 0]]),
    keys([[from, 1000, 540, 1.02, -.2], [d.lift + 46, 878, 487, 1.16, 1.62], [d.cast + 20, 1110, 540, 1.16, .2],
      [d.haul + 49, 965, 564, 1.10, -.65], [to, 1037, 513, 1.03, .45]]),
    keys([[from, 1022, 515, .99, 0], [d.circle + 60, 996, 577, 1.1, -.32], [d.joints + 26, 926, 531, 1.12, .3],
      [d.banks + 11, 1091, 500, 1.18, 0], [to, 1038, 567, 1.05, -.3]]),
    keys([[from, 1090, 499, 1.25, 0], [d.market, 1154, 499, 1.16, 0], [d.artist, 987, 535, 1.06, .5],
      [d.seal, 932, 528, .95, 0], [to, 958, 539, .92, 0]]),
  ];
  const windows: readonly WindowKey[][] = [
    [{frame: from, view: [0, 0, 2000, 820]}, {frame: d.light, view: [77, 60, 1760, 689]},
      {frame: d.river, view: [156, 143, 1680, 610]}, {frame: to, view: [423, 164, 1460, 589]}],
    [{frame: from, view: [440, 204, 1440, 631]}, {frame: d.arch + 69, view: [650, 278, 1068, 514]},
      {frame: d.mast + 35, view: [804, 305, 845, 415]}, {frame: d.pole + 18, view: [782, 382, 764, 379]},
      {frame: to, view: [730, 381, 793, 405]}],
    [{frame: from, view: [643, 212, 1276, 516]}, {frame: d.lift + 40, view: [563, 134, 1087, 485]},
      {frame: d.cast + 22, view: [829, 173, 920, 435]}, {frame: d.haul + 50, view: [950, 229, 895, 440]},
      {frame: to, view: [703, 174, 1272, 547]}],
    [{frame: from, view: [0, 34, 2000, 760]}, {frame: d.circle + 57, view: [265, 182, 1482, 583]},
      {frame: d.joints + 24, view: [55, 86, 1584, 652]}, {frame: d.banks + 21, view: [299, 83, 1651, 674]},
      {frame: to, view: [0, 36, 2000, 770]}],
    [{frame: from, view: [756, 233, 1244, 570]}, {frame: d.market, view: [697, 182, 1303, 576]},
      {frame: d.artist, view: [160, 55, 1840, 730]}, {frame: d.seal, view: [0, 0, 2000, 820]},
      {frame: to, view: [0, 0, 2000, 820]}],
  ];
  return {
    state: multiplanePathAt(frame, cameras[shot]),
    view: windowAt(frame, windows[shot]),
  };
}

function bargePoint(pose: BargePose, x: number, y: number): Point {
  const angle = pose.angle * Math.PI / 180;
  return [
    pose.x + x * Math.cos(angle) - y * Math.sin(angle),
    pose.y + x * Math.sin(angle) + y * Math.cos(angle),
  ];
}

type Ring = ArchivalBounds & {startFrame: number; endFrame: number; toFrame: number};
function ringsFor(shot: Shot, d: Direction, pose: BargePose, rope: ReturnType<typeof ropeAt>): Ring[] {
  const ring = ([cx, cy]: Point, width: number, height: number, cue: number, toFrame: number) =>
    ({x: cx - width / 2, y: cy - height / 2, width, height, startFrame: cue, endFrame: cue + 15, toFrame});
  if (shot === 1) {
    const theta = pose.mastAngle * Math.PI / 180;
    const mast = bargePoint(pose, 15 + 99 * Math.sin(theta), -26 - 99 * Math.cos(theta));
    return [
      ring(mast, 116 + 112 * Math.sin(theta), 91 + 127 * Math.cos(theta), d.mast, d.pole - 1),
      ring(bargePoint(pose, -132, -31), 170, 171, d.pole, d.beats[1].to),
    ];
  }
  if (shot === 2) return [
    ring([mix(1190, rope.tip[0], .5) + 27, mix(ropeOrigin[1], rope.tip[1], .51)], 165, 160, d.cast + 5, d.layers + 19),
  ];
  if (shot === 3) return [ring([1057, 484], 509, 316, d.circle, d.joints - 1)];
  return [];
}

function PlateRings({rings, view, width, height}: {rings: Ring[]; view: WindowBox; width: number; height: number}) {
  const [x, y, w, h] = view;
  return rings.map((ring) => <ArchivalFocusRing key={ring.startFrame} {...ring}
    x={(ring.x - x) / w * width} y={(ring.y - y) / h * height}
    width={ring.width / w * width} height={ring.height / h * height} />);
}

function MuseumPlate({shot, frame, d, view}: {shot: Shot; frame: number; d: Direction; view: WindowBox}) {
  const {from, to} = d.beats[shot];
  const mount: ArchivalBounds[] = [
    {x: 128, y: 138, width: 1664, height: 644},
    {x: -75, y: -15, width: 2050, height: 938},
    {x: -38, y: -34, width: 1996, height: 914},
    {x: 176, y: 111, width: 1623, height: 704},
    {x: 118, y: 153, width: 1675, height: 637},
  ];
  const {width, height} = mount[shot];
  const rim = shot === 3 ? 14 : 10;
  const spanSec = Math.max(0.4, (d.light - 14 - from) / 30);
  const reveal = shot === 0
    ? .12 + .88 * Math.min(1, springStep(Math.max(0, (frame - from) / 30) * (1.85 / spanSec), SPRING.gentle))
    : 1;
  const pose = bargeAt(frame, d);
  const rope = ropeAt(frame, d.cast, pose);
  const enterY = shot > 0 ? 18 * (1 - springStep(Math.max(0, (frame - from) / 30) * 1.8, SPRING.gentle)) : 0;
  const exitY = shot === 1 ? 19 * easeInOutCubic(seg(frame, to - 12, to)) : 0;
  const rollerX = 1920 * .82 * (1 - Math.min(1, reveal)) - 4;
  const rollerOut = Math.max(0, seg(frame, d.light + 4, d.light + 22));
  return (
    <div style={{
      position: 'absolute', inset: 0,
      clipPath: shot === 0 ? `inset(0 0 0 ${(82 * (1 - Math.min(1, reveal))).toFixed(2)}%)` : undefined,
      transform: `translateY(${(enterY + exitY).toFixed(2)}px)`,
    }}>
      <ArchivalKenBurns {...mount[shot]} startFrame={from} endFrame={to}
        startScale={shot === 4 ? 1.1 : 1} endScale={shot === 4 ? 1 : 1.08}
        startFocus={[.48, .48]} endFocus={[.53, .55]} frameStyle={shot === 3 ? 'vellum' : 'brass'}>
        {shot === 3 ? <StructureArt view={view} frame={frame} d={d} />
          : <ScrollArt view={view} frame={frame} d={d} pose={pose} rope={rope} shot={shot} />}
        <PlateRings rings={ringsFor(shot, d, pose, rope)} view={view} width={width - 2 * rim} height={height - 2 * rim} />
      </ArchivalKenBurns>
      {/* Tactile wooden & celadon scroll-roller shaft unrolling smoothly onto left scroll edge */}
      {shot === 0 && rollerOut < 0.99 && <svg aria-hidden="true" width={54} height={684} viewBox="0 0 54 684" style={{
        position: 'absolute', top: 118, left: rollerX - rollerOut * 48, pointerEvents: 'none',
      }}>
        <rect x={10} y={2} width={22} height={680} rx={6} fill="#365245" stroke="#1e2a23" strokeWidth={2.5} />
        <rect x={14} y={32} width={14} height={620} rx={2} fill="#8a6c44" stroke="#4d3523" strokeWidth={2} />
        <rect x={8} y={8} width={26} height={26} rx={4} fill="#c99b49" stroke="#4a311e" strokeWidth={2} />
        <rect x={8} y={650} width={26} height={26} rx={4} fill="#c99b49" stroke="#4a311e" strokeWidth={2} />
        <line x1={34} y1={24} x2={34} y2={660} stroke="#231a13" strokeWidth={4} opacity={0.35} />
      </svg>}
    </div>
  );
}

function Foreground({shot, frame, d}: {shot: Shot; frame: number; d: Direction}) {
  const {from, to} = d.beats[shot];
  const rawTravel = seg(frame, from, to);
  const travel = 0.35 * rawTravel + 0.65 * easeInOutCubic(rawTravel);
  const land = (cue: number, span: number) =>
    springStep(Math.max(0, (frame - cue) / 30) * (1.0 / Math.max(0.35, span / 30)), SPRING.gentle);
  if (shot === 0) {
    const sweep = land(from, 101);
    return <>
      <ParallaxCutout x={1535 + 190 * (1 - sweep) - travel * 168} y={52 + 44 * travel}
        width={236} height={716} startFrame={from} endFrame={from + 18} rim="brass" float={5}>
        <Finial angle={13 - sweep * 7 + travel * 6} />
      </ParallaxCutout>
      <ParallaxCutout x={1632 + (1 - land(d.scroll, 88)) * 190 - travel * 108} y={546 + travel * 24}
        width={209} height={219} startFrame={d.scroll} endFrame={d.scroll + 21} rim="paper">
        <ImperialSeal />
      </ParallaxCutout>
    </>;
  }
  if (shot === 1) return (
    <ParallaxCutout x={1457 + 214 * (1 - land(d.arch, 47)) + 83 * travel} y={375 + 290 * (1 - land(d.arch, 80)) - 64 * travel}
      width={431} height={598} startFrame={d.arch} endFrame={d.arch + 30} rim="paper" float={8}>
      <PoleStandees frame={frame} cue={d.pole} />
    </ParallaxCutout>
  );
  if (shot === 2) return (
    <ParallaxCutout x={48 + 140 * land(d.lift, 110) - 82 * travel}
      y={378 + 58 * (1 - land(d.lift, 43)) + 12 * travel} width={590} height={395}
      startFrame={d.lift} endFrame={d.lift + 29} rim="paper" float={7}>
      <Haulers frame={frame} start={d.haul} />
    </ParallaxCutout>
  );
  if (shot === 3) return (
    <ParallaxCutout x={77 - 174 * (1 - land(d.circle + 20, 60)) + 80 * travel}
      y={432 + 193 * (1 - land(d.circle + 20, 59)) - 83 * travel} width={537} height={456}
      startFrame={d.circle + 20} endFrame={d.circle + 43} rim="brass" float={6}>
      <Bracket frame={frame} cue={d.joints} />
    </ParallaxCutout>
  );
  return <>
    <ParallaxCutout x={1692 + 270 * (1 - land(d.pullback, 134)) - travel * 59} y={102 + travel * 31}
      width={155} height={652} startFrame={d.pullback} endFrame={d.pullback + 31} rim="brass">
      <Finial angle={8 - 5 * travel} />
    </ParallaxCutout>
    <ParallaxCutout x={108 - 154 * (1 - land(d.market, 114)) + travel * 38} y={550 + 49 * travel}
      width={163} height={174} startFrame={d.market} endFrame={d.market + 35} rim="paper">
      <ImperialSeal />
    </ParallaxCutout>
  </>;
}

function ArchivalParallaxFilm() {
  const {frame, fps = 30, time, width, height, safeBottom} = useFilm();
  const d = useMemo(() => direction(time), [time]);
  const shot = SHOTS.find((i) => frame <= d.beats[i].to) ?? 4;
  const {state, view} = lensFor(shot, frame, d);
  const scale = Math.min(width / 1920, safeBottom / 910);
  const baseCam = {
    ...state, cx: width / 2 + (state.cx - 960) * scale,
    cy: height / 2 + (state.cy - 540) * scale, tilt: (state.tilt ?? 0) * 1080 * scale / height,
  };
  const camera = withHandheld(baseCam, 'archival-crane', frame, {amp: 3.2, rotDeg: 0.16, freq: 0.45, fps});
  const tall = safeBottom > width;
  const picture: React.CSSProperties = {
    position: 'absolute', left: (width - 1920 * scale) / 2, top: (safeBottom - 910 * scale) / 2,
    width: 1920, height: 910, transform: `scale(${scale})`, transformOrigin: 'top left',
  };
  const lamp = easeInOutCubic(seg(frame, d.light - 27, d.light + 46));
  return <>
    <MultiplaneStage cam={camera}>
      <DepthPlane depth={.48} warmth={.3} opacity={.44 + lamp * .09}>
        <MistCity frame={frame} />
      </DepthPlane>
      {tall && (
        <DepthPlane depth={0} opacity={0.92}>
          <div style={{
            position: 'absolute', left: 54, top: safeBottom * 0.64, right: 54, height: safeBottom * 0.24,
            border: '2px solid #c99b4977', padding: 22, boxSizing: 'border-box',
            background: 'linear-gradient(135deg, #251d16dd, #14110edd)',
          }}>
            <div style={{fontSize: 38, color: '#e0b978', fontWeight: 700, marginBottom: 10}}>馆藏长卷勘注 · 汴河虹桥段</div>
            <div style={{fontSize: 30, color: '#ece0c6', lineHeight: 1.45}}>
              拱券木梁 · 无柱叠涩 · 槽船落桅 · 桥头护栏抛缆
            </div>
          </div>
        </DepthPlane>
      )}
      <DepthPlane depth={1}>
        <div style={picture}><MuseumPlate shot={shot} frame={frame} d={d} view={view} /></div>
      </DepthPlane>
      <DepthPlane depth={1.16}>
        <ArchivalDustCurtain seed="bianhe-lantern" opacity={.48 + .17 * lamp} />
      </DepthPlane>
      <DepthPlane depth={1.32}>
        <div style={picture}><Foreground shot={shot} frame={frame} d={d} /></div>
      </DepthPlane>
      <DepthPlane depth={0}>
        {lettering(d, width, safeBottom).map(({kind, id, boxHeight, text, ...props}) => kind === 'plaque'
          ? <ArchivalPlaque key={id} title={text} {...props} seal="horizontal" />
          : <ArchivalQuoteStrip key={id} text={text} {...props} />)}
      </DepthPlane>
    </MultiplaneStage>
    <ArchivalSubtitles highlights={[
      {text: '木构虹桥', role: 'A'}, {text: '大漕船', role: 'A'},
      {text: '放倒', role: 'B'}, {text: '长篙', role: 'B'}, {text: '救命缆绳', role: 'B'},
      {text: '没有桥墩', role: 'A'}, {text: '纵横叠涩', role: 'A'}, {text: '两岸', role: 'A'},
      {text: '张择端', role: 'A'},
    ]} emphasis={['千钧一发', '桥洞', '弓背发力', '通行水门', '最紧张的一秒', '重新活过来']} />
  </>;
}

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'archival-parallax',
  slug: 'demo-archival-parallax',
  defaultAudioSrc: 'demo-audio/archival-parallax.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: ArchivalParallaxFilm,
});
