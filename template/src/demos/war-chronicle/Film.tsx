import React, {useMemo} from 'react';
import {
  breathe, clamp01, defineFilm, EASE, easeOutCubic, seg, smooth, SPRING, springTo, useFilm,
  type BuildManifestContext, type ScriptJson, type TextBlock, type TimeHelper, type Timeline,
} from '../../core';
import {
  CHRONICLE_COLORS as C,
  ChronicleInsetCard, ChronicleLabel, ChronicleMapStage, ChronicleSubtitles, ChronicleTimelineBar,
  FrontlineSweep, TroopFlowRibbon, WargameCounter, chargeAt,
  chronicleViewAt, createChronicleProjection, emitChronicleMoveEvents, emitChronicleTextEvents,
  projectChroniclePoint,
  type ChronicleCameraKeyframe, type ChronicleCityMarker, type ChronicleMoveCue,
  type ChroniclePoint, type ChronicleTerrainPolygon, type GeoLonLat,
} from '../../styles/war-chronicle';
import {measureRoute, pathData, routeAt} from '../../styles/war-chronicle/paths';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "1812年拿破仑东征：四十二万大军如何沿一条线耗竭",
  "title": "四十二万大军如何沿一条线消失",
  "mood": "epic",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "以兵力宽度悬殊提出核心悬念并确立东欧地理坐标",
      "visual": "离线矢量东欧羊皮纸晕渲图展开，对数抛物线镜头落向涅曼河渡口，宽阔朱红兵力带与步兵兵棋渡河集结，顶栏年代尺停在1812年6月。",
      "sourceIds": [],
      "narration": [
        "四十二万大军跨过河时，谁能想到只剩一万人回来？",
        "一八一二年六月，拿破仑挥师强渡涅曼河。",
        "在这张兵推图上，军团的宽度就是真实兵力。"
      ]
    },
    {
      "id": "B02",
      "intent": "展示俄军纵深焦土撤退与补给线拉长导致的非战斗减员",
      "visual": "镜头抛物线拉高飞掠至斯摩棱斯克，靛青战线与受控域向东推移撤让，朱红兵力流带沿途明显收窄，骑兵与步兵筹片在河网与高地间行军。",
      "sourceIds": [],
      "narration": [
        "俄军没有正面迎战，而是焚毁粮仓一路东撤。",
        "大军追过斯摩棱斯克，补给线越拉越长。",
        "炎热、疫病与掉队，让决战前的队伍先瘦了一半。"
      ]
    },
    {
      "id": "B03",
      "intent": "呈现博罗季诺正面兵棋碰撞与莫斯科空城的战略困局",
      "visual": "镜头俯冲博罗季诺至莫斯科一线，红蓝兵棋迎头碰撞爆发冲击环，莫斯科城标亮起焦红火光，右侧档案插页显示兵力骤降至十万。",
      "sourceIds": [],
      "narration": [
        "九月博罗季诺，双方兵棋终于迎头撞在一起。",
        "一天血战消耗数万精锐，俄军仍完整撤出战场。",
        "拿破仑随后进入莫斯科，等来的却是大火与空城。",
        "主战带此时已缩到十万人，却仍等不到一纸和约。"
      ]
    },
    {
      "id": "B04",
      "intent": "刻画寒冬西撤的暴雪封锁与别列津纳河溃散",
      "visual": "镜头折返西飞至别列津纳河渡口，深墨蓝回撤细带逆向西行，南北俄军靛青兵棋夹击，法军兵棋触发溃散碎裂效果，年代尺走过11月。",
      "sourceIds": [],
      "narration": [
        "十月大军被迫掉头西撤，暴雪随即封锁归路。",
        "骑兵在泥雪里失去战马，补给车队相继遗弃。",
        "十一月底的别列津纳河，追兵夹击下阵型彻底溃散。"
      ]
    },
    {
      "id": "B05",
      "intent": "拉回东欧全景并置进军与回撤两条兵力带完成因果收束",
      "visual": "镜头拉高至东欧全览，宽阔朱红进军带与极细深墨回撤带并置在涅曼河到莫斯科之间，标注四十二万与一万的鲜明对比。",
      "sourceIds": [],
      "narration": [
        "十二月重回涅曼河畔，兵力带已细得像一根墨线。",
        "没有一场决定性的歼灭战，地图却已写完结局。",
        "真正击垮大军的，是被纵深与寒冬拉断的补给线。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1758,
  "sentences": [
    {
      "id": "S01",
      "from": 27,
      "to": 125,
      "text": "四十二万大军跨过河时，谁能想到只剩一万人回来？",
      "subs": [
        {
          "from": 27,
          "to": 125,
          "text": "四十二万大军跨过河时，谁能想到只剩一万人回来？",
          "chars": [
            28,
            35,
            38,
            41,
            44,
            48,
            52,
            57,
            61,
            66,
            66,
            82,
            86,
            90,
            94,
            97,
            102,
            105,
            110,
            113,
            116,
            120,
            120
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 146,
      "to": 218,
      "text": "一八一二年六月，拿破仑挥师强渡涅曼河。",
      "subs": [
        {
          "from": 146,
          "to": 218,
          "text": "一八一二年六月，拿破仑挥师强渡涅曼河。",
          "chars": [
            146,
            150,
            154,
            157,
            160,
            163,
            166,
            166,
            174,
            179,
            183,
            186,
            191,
            195,
            200,
            204,
            207,
            210,
            210
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 227,
      "to": 312,
      "text": "在这张兵推图上，军团的宽度就是真实兵力。",
      "subs": [
        {
          "from": 227,
          "to": 312,
          "text": "在这张兵推图上，军团的宽度就是真实兵力。",
          "chars": [
            229,
            232,
            236,
            239,
            244,
            247,
            251,
            251,
            261,
            266,
            269,
            272,
            277,
            281,
            291,
            295,
            299,
            302,
            307,
            307
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S04",
      "from": 352,
      "to": 436,
      "text": "俄军没有正面迎战，而是焚毁粮仓一路东撤。",
      "subs": [
        {
          "from": 352,
          "to": 436,
          "text": "俄军没有正面迎战，而是焚毁粮仓一路东撤。",
          "chars": [
            354,
            357,
            362,
            365,
            367,
            371,
            374,
            378,
            378,
            389,
            393,
            396,
            400,
            404,
            407,
            413,
            422,
            425,
            430,
            430
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 445,
      "to": 520,
      "text": "大军追过斯摩棱斯克，补给线越拉越长。",
      "subs": [
        {
          "from": 445,
          "to": 520,
          "text": "大军追过斯摩棱斯克，补给线越拉越长。",
          "chars": [
            445,
            451,
            454,
            459,
            462,
            467,
            469,
            472,
            476,
            476,
            491,
            494,
            499,
            502,
            507,
            510,
            513,
            513
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S06",
      "from": 529,
      "to": 643,
      "text": "炎热、疫病与掉队，让决战前的队伍先瘦了一半。",
      "subs": [
        {
          "from": 529,
          "to": 643,
          "text": "炎热、疫病与掉队，让决战前的队伍先瘦了一半。",
          "chars": [
            529,
            535,
            535,
            549,
            555,
            559,
            573,
            577,
            577,
            584,
            592,
            596,
            600,
            603,
            605,
            610,
            616,
            629,
            633,
            635,
            638,
            638
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S07",
      "from": 668,
      "to": 763,
      "text": "九月博罗季诺，双方兵棋终于迎头撞在一起。",
      "subs": [
        {
          "from": 668,
          "to": 763,
          "text": "九月博罗季诺，双方兵棋终于迎头撞在一起。",
          "chars": [
            670,
            676,
            679,
            683,
            687,
            691,
            691,
            708,
            713,
            719,
            723,
            729,
            732,
            737,
            741,
            746,
            750,
            755,
            757,
            757
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S08",
      "from": 772,
      "to": 861,
      "text": "一天血战消耗数万精锐，俄军仍完整撤出战场。",
      "subs": [
        {
          "from": 772,
          "to": 861,
          "text": "一天血战消耗数万精锐，俄军仍完整撤出战场。",
          "chars": [
            773,
            777,
            780,
            785,
            790,
            795,
            800,
            804,
            808,
            812,
            812,
            818,
            825,
            830,
            833,
            838,
            842,
            848,
            851,
            854,
            854
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S09",
      "from": 870,
      "to": 962,
      "text": "拿破仑随后进入莫斯科，等来的却是大火与空城。",
      "subs": [
        {
          "from": 870,
          "to": 962,
          "text": "拿破仑随后进入莫斯科，等来的却是大火与空城。",
          "chars": [
            871,
            876,
            879,
            882,
            887,
            891,
            895,
            898,
            901,
            905,
            905,
            918,
            921,
            926,
            928,
            932,
            936,
            941,
            946,
            949,
            955,
            955
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S10",
      "from": 971,
      "to": 1071,
      "text": "主战带此时已缩到十万人，却仍等不到一纸和约。",
      "subs": [
        {
          "from": 971,
          "to": 1071,
          "text": "主战带此时已缩到十万人，却仍等不到一纸和约。",
          "chars": [
            973,
            977,
            981,
            984,
            988,
            995,
            1006,
            1010,
            1014,
            1018,
            1022,
            1022,
            1030,
            1035,
            1041,
            1045,
            1048,
            1052,
            1055,
            1060,
            1064,
            1064
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S11",
      "from": 1103,
      "to": 1193,
      "text": "十月大军被迫掉头西撤，暴雪随即封锁归路。",
      "subs": [
        {
          "from": 1103,
          "to": 1193,
          "text": "十月大军被迫掉头西撤，暴雪随即封锁归路。",
          "chars": [
            1105,
            1110,
            1114,
            1118,
            1123,
            1130,
            1134,
            1138,
            1143,
            1146,
            1146,
            1154,
            1162,
            1167,
            1172,
            1175,
            1180,
            1183,
            1187,
            1187
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S12",
      "from": 1202,
      "to": 1286,
      "text": "骑兵在泥雪里失去战马，补给车队相继遗弃。",
      "subs": [
        {
          "from": 1202,
          "to": 1286,
          "text": "骑兵在泥雪里失去战马，补给车队相继遗弃。",
          "chars": [
            1202,
            1209,
            1213,
            1217,
            1222,
            1225,
            1230,
            1233,
            1236,
            1241,
            1241,
            1248,
            1255,
            1258,
            1263,
            1267,
            1271,
            1275,
            1279,
            1279
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S13",
      "from": 1295,
      "to": 1397,
      "text": "十一月底的别列津纳河，追兵夹击下阵型彻底溃散。",
      "subs": [
        {
          "from": 1295,
          "to": 1397,
          "text": "十一月底的别列津纳河，追兵夹击下阵型彻底溃散。",
          "chars": [
            1296,
            1301,
            1304,
            1307,
            1311,
            1314,
            1317,
            1321,
            1324,
            1327,
            1327,
            1340,
            1344,
            1348,
            1353,
            1356,
            1362,
            1373,
            1379,
            1384,
            1386,
            1391,
            1391
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S14",
      "from": 1422,
      "to": 1515,
      "text": "十二月重回涅曼河畔，兵力带已细得像一根墨线。",
      "subs": [
        {
          "from": 1422,
          "to": 1515,
          "text": "十二月重回涅曼河畔，兵力带已细得像一根墨线。",
          "chars": [
            1424,
            1429,
            1432,
            1437,
            1441,
            1444,
            1448,
            1451,
            1457,
            1457,
            1471,
            1477,
            1480,
            1483,
            1487,
            1491,
            1494,
            1498,
            1500,
            1503,
            1508,
            1508
          ]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S15",
      "from": 1524,
      "to": 1604,
      "text": "没有一场决定性的歼灭战，地图却已写完结局。",
      "subs": [
        {
          "from": 1524,
          "to": 1604,
          "text": "没有一场决定性的歼灭战，地图却已写完结局。",
          "chars": [
            1526,
            1529,
            1532,
            1534,
            1538,
            1543,
            1546,
            1550,
            1553,
            1556,
            1559,
            1559,
            1567,
            1574,
            1578,
            1582,
            1585,
            1588,
            1591,
            1596,
            1596
          ]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S16",
      "from": 1613,
      "to": 1705,
      "text": "真正击垮大军的，是被纵深与寒冬拉断的补给线。",
      "subs": [
        {
          "from": 1613,
          "to": 1705,
          "text": "真正击垮大军的，是被纵深与寒冬拉断的补给线。",
          "chars": [
            1615,
            1619,
            1624,
            1627,
            1632,
            1636,
            1640,
            1640,
            1647,
            1655,
            1658,
            1663,
            1667,
            1672,
            1676,
            1679,
            1684,
            1687,
            1690,
            1693,
            1697,
            1697
          ]
        }
      ],
      "beatId": "B05"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "以兵力宽度悬殊提出核心悬念并确立东欧地理坐标",
      "from": 1,
      "to": 339,
      "sentenceStartIdx": 0,
      "sentenceCount": 3
    },
    {
      "id": "B02",
      "intent": "展示俄军纵深焦土撤退与补给线拉长导致的非战斗减员",
      "from": 340,
      "to": 655,
      "sentenceStartIdx": 3,
      "sentenceCount": 3
    },
    {
      "id": "B03",
      "intent": "呈现博罗季诺正面兵棋碰撞与莫斯科空城的战略困局",
      "from": 656,
      "to": 1090,
      "sentenceStartIdx": 6,
      "sentenceCount": 4
    },
    {
      "id": "B04",
      "intent": "刻画寒冬西撤的暴雪封锁与别列津纳河溃散",
      "from": 1091,
      "to": 1409,
      "sentenceStartIdx": 10,
      "sentenceCount": 3
    },
    {
      "id": "B05",
      "intent": "拉回东欧全景并置进军与回撤两条兵力带完成因果收束",
      "from": 1410,
      "to": 1758,
      "sentenceStartIdx": 13,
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

const geography = createChronicleProjection({
  projection: 'conicConformal', center: [30.6, 55.0], parallels: [51, 59],
  scale: 2600, worldWidth: 1920, worldHeight: 910,
});
const geo = geography.geoToMap;
const line = (...points: GeoLonLat[]) => points.map(geo);
const kaunas = geo([23.9, 54.9]);
const vilnius = geo([25.3, 54.7]);
const berezina = geo([28.5, 54.3]);
const smolensk = geo([32.0, 54.8]);
const borodino = geo([35.8, 55.5]);
const moscow = geo([37.6, 55.75]);
const vitebsk = geo([30.20, 55.19]);
const cities: ChronicleCityMarker[] = [
  {...kaunas, kind: 'fort', radius: 3.6}, {...vilnius, radius: 3.4},
  {...berezina, radius: 2.8}, {...smolensk, kind: 'fort', radius: 3.8},
  {...borodino, radius: 3.2}, {...moscow, kind: 'fort', radius: 3.6},
  {...vitebsk, radius: 2.8}, {...geo([24.1, 56.95]), kind: 'port', radius: 3.6},
  {...geo([30.3, 59.93]), kind: 'port', radius: 3.6},
];

const terrain = (elevation: number, ...points: GeoLonLat[]): ChronicleTerrainPolygon =>
  ({elevation, points: line(...points)});

// Generalized relief bands. The elevations encode relative relief across this sheet.
const pripyat = terrain(0.025, [23.35, 52.22], [24.40, 52.26], [25.60, 52.70], [26.70, 52.67],
  [27.15, 52.43], [28.25, 52.43], [29.17, 52.20], [30.64, 51.87], [30.02, 51.42],
  [28.77, 51.37], [27.42, 51.57], [26.55, 51.62], [25.57, 51.49], [24.50, 51.68]);
const valdai = terrain(0.28, [29.9, 57.18], [30.44, 57.91], [31.25, 58.42], [32.45, 58.62],
  [33.61, 58.54], [34.67, 58.09], [35.34, 57.41], [34.83, 56.96], [33.86, 56.77],
  [33.05, 56.48], [31.90, 56.56], [30.90, 56.81]);
const upland = terrain(0.28, [33.32, 55.71], [34.58, 55.70], [35.75, 55.32], [36.86, 55.19],
  [37.98, 54.52], [38.55, 53.86], [39.20, 52.81], [39.81, 51.77], [38.93, 50.93],
  [37.76, 50.51], [36.08, 50.61], [35.07, 51.37], [34.66, 52.19], [34.98, 53.16],
  [34.16, 53.91], [33.53, 54.52]);
const terrainPolygons = [
  terrain(0.18, [21.20, 53.46], [21.85, 54.71], [22.73, 55.67], [24.5, 56.30], [26.12, 55.91],
    [27.51, 55.69], [29.16, 55.32], [30.79, 55.54], [32.28, 55.76], [33.55, 55.61],
    [33.15, 54.74], [32.57, 54.01], [31.16, 53.44], [29.67, 52.76], [28.74, 53.34],
    [27.57, 53.72], [25.73, 53.35], [24.64, 53.23], [23.51, 53.57], [22.38, 53.12]),
  terrain(0.28, [24.90, 54.05], [25.48, 54.38], [26.35, 54.61], [27.24, 54.49],
    [28.19, 54.69], [29.36, 55.11], [30.15, 55.01], [30.21, 54.61], [28.97, 54.43],
    [28.23, 53.91], [27.37, 53.68], [26.33, 53.77], [25.35, 53.64]),
  pripyat, valdai, upland,
  terrain(0.51, [30.99, 57.15], [31.61, 57.69], [32.75, 58.12], [33.71, 58.01],
    [34.45, 57.65], [34.24, 57.17], [33.24, 56.91], [32.35, 56.89], [31.81, 57.16]),
  terrain(0.46, [34.06, 54.53], [35.23, 54.87], [36.16, 54.76], [37.11, 54.09],
    [37.89, 53.28], [38.13, 52.47], [37.50, 51.64], [36.35, 51.57], [35.78, 52.23],
    [35.55, 53.03], [35.77, 53.51], [34.68, 54.02]),
];

const rivers = [
  // Niemen, including the Kaunas bend.
  {width: 2.0, points: line([21.25, 55.34], [21.62, 55.18], [22.10, 55.06], [22.67, 55.08],
    [23.04, 55.10], [23.32, 55.01], [23.61, 54.99], [23.78, 54.94], [23.9, 54.9],
    [24.06, 54.86], [24.13, 54.72], [24.00, 54.62], [24.10, 54.49], [24.01, 54.35],
    [23.77, 54.16], [23.88, 53.99], [23.83, 53.69], [24.18, 53.65], [24.48, 53.36],
    [24.97, 53.37], [25.35, 53.54], [25.89, 53.46], [26.30, 53.34], [26.62, 53.15])},
  {width: 1.3, points: line([23.9, 54.9], [24.23, 55.00], [24.52, 55.05], [24.73, 54.95],
    [24.86, 54.82], [25.11, 54.82], [25.3, 54.7], [25.50, 54.73], [25.82, 54.82], [26.21, 54.87], [26.76, 54.70])},
  // Berezina drains south into the Dnieper.
  {width: 1.8, points: line([27.76, 55.07], [28.05, 54.89], [28.26, 54.84], [28.27, 54.61],
    [28.38, 54.46], [28.38, 54.36], [28.5, 54.3], [28.50, 54.22], [28.71, 54.11],
    [28.87, 53.95], [28.99, 53.72], [28.90, 53.57], [29.06, 53.36], [29.23, 53.18],
    [29.31, 52.97], [29.53, 52.77], [29.64, 52.63], [29.81, 52.56], [30.17, 52.55])},
  {width: 2.2, points: line([33.70, 55.88], [33.52, 55.52], [33.24, 55.27], [32.74, 55.25],
    [32.42, 54.99], [32.0, 54.8], [31.63, 54.75], [31.17, 54.66], [30.77, 54.59],
    [30.43, 54.51], [30.37, 54.34], [30.34, 54.12], [30.25, 53.91], [30.37, 53.65],
    [30.63, 53.54], [30.45, 53.30], [30.04, 53.15], [30.13, 52.92], [30.17, 52.55],
    [30.34, 52.37], [30.28, 52.16], [30.54, 51.77], [30.49, 51.44], [30.65, 51.06], [30.50, 50.51])},
  {width: 1.25, points: line([35.45, 55.67], [36.02, 55.56], [36.44, 55.57], [36.52, 55.73],
    [36.94, 55.72], [37.28, 55.82], [37.42, 55.72], [37.6, 55.75], [37.82, 55.67],
    [37.93, 55.55], [38.22, 55.42], [38.47, 55.31], [38.66, 55.15], [38.85, 55.10])},
  {width: 1.35, points: line([24.06, 51.91], [24.71, 51.87], [25.44, 51.83], [26.09, 51.93],
    [26.55, 52.09], [27.19, 52.14], [27.69, 52.18], [28.17, 52.10], [28.68, 52.15],
    [29.15, 52.11], [29.56, 51.97], [30.02, 51.77], [30.49, 51.44])},
];

const mountainRidges = [
  {width: 7, points: line([31.06, 57.48], [31.94, 57.64], [32.53, 57.57], [33.27, 57.83], [34.12, 57.66])},
  {width: 4, points: line([31.64, 57.22], [32.61, 57.31], [33.25, 57.11], [33.95, 57.36])},
  {width: 6, points: line([34.16, 54.55], [35.13, 54.61], [35.64, 54.31], [36.32, 54.14],
    [36.80, 53.70], [37.14, 53.16], [37.49, 52.80], [37.80, 52.16])},
  {width: 3.4, points: line([26.14, 54.26], [26.67, 54.31], [27.15, 54.12], [27.87, 54.11], [28.37, 54.34])},
  {width: 4.5, points: line([24.17, 55.35], [24.81, 55.49], [25.44, 55.49], [26.19, 55.35], [26.59, 55.13])},
  {width: 5.4, points: line([25.0, 51.22], [25.74, 51.24], [26.77, 51.17], [27.72, 51.20], [28.6, 51.10])},
];

const lakes = [
  line([26.92, 58.86], [27.15, 59.01], [27.61, 58.99], [27.81, 58.83], [27.58, 58.64],
    [27.46, 58.49], [27.84, 58.18], [27.71, 57.93], [27.51, 58.01], [27.48, 58.20], [27.14, 58.51]),
  line([30.52, 60.23], [30.61, 60.66], [30.25, 60.99], [31.09, 61.51], [31.64, 61.59],
    [32.42, 61.26], [32.53, 60.89], [32.82, 60.52], [31.95, 60.27], [31.31, 59.97]),
  line([32.04, 57.28], [32.33, 57.25], [32.72, 57.03], [33.02, 57.07], [33.17, 57.20],
    [33.02, 57.33], [32.85, 57.23], [32.58, 57.32], [32.32, 57.35]),
].map((points) => pathData(points, true));

const landEngravings = [pripyat, valdai, upland].map(({points}) => pathData(points, true));

const outbound = [
  [...line([21.8, 54.34], [22.54, 54.49], [23.15, 54.56], [23.58, 54.76]), kaunas, vilnius],
  [vilnius, ...line([26.02, 54.93], [27.18, 55.13], [28.15, 55.24], [29.22, 55.28]), vitebsk,
    ...line([30.89, 54.97], [31.39, 54.88]), smolensk],
  [smolensk, ...line([32.89, 54.94], [33.76, 55.06], [34.34, 55.23], [35.03, 55.34]), borodino],
  [borodino, geo([36.64, 55.61]), moscow],
];
const retreat = [
  [moscow, ...line([37.28, 55.24], [36.52, 55.01], [35.81, 55.16], [34.95, 55.14], [34.17, 54.94],
    [33.38, 54.78], [32.51, 54.67], [31.77, 54.59], [30.65, 54.43], [29.62, 54.31]), berezina],
  [berezina, ...line([27.92, 54.27], [27.34, 54.31], [26.60, 54.39], [25.96, 54.43],
    [25.28, 54.48], [24.78, 54.57], [24.28, 54.66]), kaunas, geo([23.06, 54.39])],
];
const advanceStrengths = [42, 42, 18, 14, 10];
const retreatStrengths = [10, 4, 1];
const widthPerStrength = 0.94;

const westFront = line([27.76, 57.9], [27.32, 56.84], [28.18, 55.85], [28.72, 55.06],
  [29.03, 54.36], [28.56, 53.38], [28.76, 52.18]);
const eastFront = line([33.68, 58.99], [32.95, 57.72], [33.13, 56.72], [33.47, 55.91],
  [33.83, 55.16], [33.57, 54.04], [34.04, 52.66]);
const defensiveHinterland = line([43.8, 51.85], [44.78, 57.14], [39.86, 61.24], [34.45, 60.9]);
const defense = [...westFront, ...defensiveHinterland];
const displacedDefense = [...eastFront, ...defensiveHinterland];

const crossingInfantry = [...line([22.75, 54.57], [23.28, 54.73]), kaunas, geo([24.35, 55.07])];
const crossingCavalry = line([22.89, 54.21], [23.52, 54.45], [23.91, 54.71], [24.69, 54.60]);
const eastColumn = line([26.13, 55.40], [28.15, 55.63], [29.84, 55.62], [31.66, 55.24]);
const eastScouts = line([28.14, 54.78], [29.40, 54.79], [30.25, 54.57], [31.63, 54.44]);
const frenchAtBorodino = line([34.20, 55.14], [34.96, 55.31], [35.46, 55.44]);
const russiansAtBorodino = line([37.26, 56.04], [36.68, 55.78], [36.14, 55.56]);
const russianWithdrawal = line([36.00, 55.54], [36.35, 55.84], [37.50, 56.01], [38.77, 55.87]);
const retreatColumn = retreat[0].slice(2);
const northPincer = line([29.14, 55.65], [29.02, 55.27], [28.73, 54.87], [28.60, 54.45]);
const southPincer = line([27.17, 53.16], [27.61, 53.51], [27.87, 53.87], [28.30, 54.17]);

function campaignTiming(time: TimeHelper) {
  const [b1, b2, b3, b4, b5] = ['B01', 'B02', 'B03', 'B04', 'B05'].map((id) => time.beat(id));
  const cross = time.mark('强渡涅曼河', {beatId: b1.id});
  const scale = time.mark('宽度', {beatId: b1.id});
  const depots = time.mark('焚毁粮仓', {beatId: b2.id});
  const fallBack = time.mark('一路东撤', {beatId: b2.id});
  const smolenskWord = time.mark('斯摩棱斯克', {beatId: b2.id});
  const strain = time.mark('补给线越拉越长', {beatId: b2.id});
  const heat = time.mark('炎热', {beatId: b2.id});
  const stragglers = time.mark('掉队', {beatId: b2.id});
  const borodinoWord = time.mark('博罗季诺', {beatId: b3.id});
  const clash = time.mark('迎头撞', {beatId: b3.id});
  const losses = time.mark('血战', {beatId: b3.id});
  const withdraw = time.mark('完整撤出', {beatId: b3.id});
  const moscowWord = time.mark('莫斯科', {beatId: b3.id});
  const fire = time.mark('大火', {beatId: b3.id});
  const tenth = time.mark('十万人', {beatId: b3.id});
  const turn = time.mark('掉头西撤', {beatId: b4.id});
  const snow = time.mark('暴雪', {beatId: b4.id});
  const horses = time.mark('战马', {beatId: b4.id});
  const wagons = time.mark('遗弃', {beatId: b4.id});
  const river = time.mark('别列津纳河', {beatId: b4.id});
  const pincer = time.mark('追兵夹击', {beatId: b4.id});
  const rout = time.mark('溃散', {beatId: b4.id});
  const december = time.mark('十二月', {beatId: b5.id});
  const inkLine = time.mark('墨线', {beatId: b5.id});
  const verdict = time.mark('纵深与寒冬', {beatId: b5.id});
  return {
    b1, b2, b3, b4, b5, cross, scale, depots, fallBack, smolenskWord, strain, heat, stragglers, borodinoWord,
    clash, losses, withdraw, moscowWord, fire, tenth, turn, snow, horses, wagons, river, pincer, rout,
    december, inkLine, verdict,
  };
}

type CampaignTiming = ReturnType<typeof campaignTiming>;

function cameraKeys(t: CampaignTiming, width: number): ChronicleCameraKeyframe[] {
  const ratio = width / 1920;
  const key = (frame: number, center: ChroniclePoint, viewWidth: number, rot: number,
    rho: number, ease: ChronicleCameraKeyframe['ease'] = 'smooth'): ChronicleCameraKeyframe =>
    ({frame, cx: center.x, cy: center.y, viewWidth: viewWidth * ratio, rot, rho, ease});

  return [
    key(t.b1.from, geo([27.1, 55.75]), 760, -4.5, 1.55),
    key(t.cross - 27, {x: kaunas.x + 8, y: kaunas.y + 3}, corridorWidth(width, 310), 1.4, 1.65),
    key(t.b1.to, {x: kaunas.x + 29, y: kaunas.y - 5}, corridorWidth(width, 181), -1.8, 1.50, 'outCubic'),
    key(t.smolenskWord + 18, {x: smolensk.x - 22, y: smolensk.y - 12}, corridorWidth(width, 282), -3.2, 1.72),
    key(t.b2.to - 25, {x: smolensk.x + 9, y: smolensk.y - 8}, corridorWidth(width, 206), 1.0, 1.50, 'outCubic'),
    key(t.clash, {x: borodino.x + 6, y: borodino.y - 4}, corridorWidth(width, 147), -3.4, 1.68),
    key(t.withdraw + 7, {x: borodino.x + 16, y: borodino.y + 3}, corridorWidth(width, 184), 1.8, 1.48, 'outCubic'),
    key(t.fire, {x: moscow.x - 10, y: moscow.y - 4}, corridorWidth(width, 151), -2.6, 1.53),
    key(t.turn, {x: moscow.x - 39, y: moscow.y + 5}, corridorWidth(width, 266), 0.9, 1.48, 'outCubic'),
    key(t.river - 10, {x: berezina.x + 17, y: berezina.y + 3}, corridorWidth(width, 260), -2.2, 1.73),
    key(t.rout + 1, {x: berezina.x - 4, y: berezina.y - 3}, corridorWidth(width, 132), 2.4, 1.51, 'outCubic'),
    key(t.inkLine + 12, geo([28.3, 54.50]), corridorWidth(width, 608), -0.6, 1.62),
    key(t.verdict - 12, geo([28.7, 55.15]), corridorWidth(width, 672), -0.3, 1.46, 'linear'),
    key(t.b5.to, geo([28.9, 55.59]), corridorWidth(width, 720), 0, 1.56, 'outCubic'),
  ];
}

function corridorWidth(_width: number, landscapeWidth: number) {
  return landscapeWidth;
}

const redLabels = new Set(['title', 'crossing-force', 'smolensk-force', 'moscow-fire', 'review-out', 'verdict']);

function campaignLabels(t: CampaignTiming, width: number): TextBlock[] {
  const left = 81;
  const right = width - 438;
  const label = (id: string, text: string, x: number, y: number, fontSize: number,
    fromFrame: number, writeEndFrame: number, toFrame: number): TextBlock => {
    const ems = Array.from(text, (ch) => ch === ' ' ? 0.35 : /[0-9%]/.test(ch) ? 0.72 : 1);
    const labelWidth = Math.ceil(ems.reduce((a, b) => a + b, 0) * fontSize) + 57;
    return {id, text, fontSize, fromFrame, writeEndFrame, toFrame,
      box: [x, y, x + labelWidth, y + Math.ceil(fontSize * 1.17) + 19]};
  };
  return [
    label('title', '四十二万大军如何沿一条线消失', left, 137, 61,
      t.b1.from, t.b1.from + 15, t.cross - 34),
    label('niemen', '涅曼河渡口', left, 597, 50, t.cross - 35, t.cross - 23, t.b1.to),
    label('crossing-force', '渡河约42万', right, 765, 54, t.cross, t.cross + 15, t.b1.to),
    label('smolensk', '斯摩棱斯克', left, 598, 51, t.smolenskWord - 13, t.smolenskWord, t.b2.to),
    label('smolensk-force', '兵力约18万', right, 675, 54, t.heat + 13, t.heat + 24, t.b2.to),
    label('borodino', '博罗季诺', left, 605, 51, t.borodinoWord, t.borodinoWord + 14, t.withdraw + 13),
    label('moscow-fire', '莫斯科大火', right, 153, 50, t.moscowWord + 16, t.fire, t.b3.to),
    label('moscow-force', '约10万／42万', right, 765, 49, t.tenth - 18, t.tenth - 7, t.b3.to),
    label('retreat-force', '约10万西撤', right, 181, 51, t.turn, t.turn + 11, t.river - 24),
    label('berezina', '别列津纳河', left, 613, 51, t.river - 12, t.river, t.b4.to),
    label('berezina-force', '收缩至约4万', right, 690, 48, t.river - 5, t.river + 13, t.b4.to),
    label('review-out', '东进约42万', 252, 644, 52, t.december, t.december + 17, t.b5.to),
    label('review-back', '归来约1万', 252, 743, 52, t.inkLine - 65, t.inkLine - 51, t.b5.to),
    label('verdict', '纵深与寒冬拖垮补给', width - 662, 136, 59,
      t.verdict - 22, t.verdict - 7, t.b5.to),
  ];
}

function buildManifest({time, width, manifest}: BuildManifestContext) {
  const t = campaignTiming(time);
  manifest.action({id:'borodino', from:t.borodinoWord, contact:t.clash, to:t.clash+10, sound:'war_drum',
    sample:f => chargeAt(f,t.borodinoWord,t.clash)});
  const cue = (type: ChronicleMoveCue['type'], frame: number, gain: number, pan = 0): ChronicleMoveCue =>
    ({type, frame, gain, pan});
  emitChronicleMoveEvents(manifest, [
    cue('map_unroll', t.b1.from, 0.64, -0.19),
    cue('horn_call', time.mark('四十二万', {beatId: t.b1.id}), 0.43, -0.22),
    cue('map_unroll', t.cross - 95, 0.32, -0.13),
    cue('hoof_beats', t.cross - 44, 0.47, -0.52),
    cue('war_drum', t.cross, 0.55, -0.28),
    cue('hoof_beats', t.cross + 34, 0.33, 0.18),
    cue('map_unroll', t.scale, 0.38, 0.49),
    cue('map_unroll', t.b2.from, 0.44),
    cue('war_drum', t.depots, 0.34, -0.27),
    cue('horn_call', t.fallBack, 0.49, 0.52),
    cue('hoof_beats', t.smolenskWord, 0.36, -0.14),
    cue('map_unroll', t.strain, 0.31, 0.15),
    cue('war_drum', t.heat, 0.29, -0.22),
    cue('hoof_beats', t.stragglers, 0.30, -0.44),
    cue('map_unroll', t.b3.from, 0.42),
    cue('horn_call', t.borodinoWord, 0.49, -0.38),
    cue('war_drum', t.clash, 0.69),
    cue('war_drum', t.losses, 0.43, -0.11),
    cue('hoof_beats', t.withdraw, 0.40, 0.57),
    cue('war_drum', t.fire, 0.57, 0.26),
    cue('map_unroll', t.tenth, 0.40, 0.44),
    cue('map_unroll', t.b4.from, 0.49, 0.14),
    cue('horn_call', t.turn, 0.44, -0.15),
    cue('hoof_beats', t.horses, 0.36, -0.43),
    cue('war_drum', t.wagons, 0.40, -0.45),
    cue('horn_call', t.pincer, 0.52, 0.43),
    cue('war_drum', t.rout, 0.70),
    cue('map_unroll', t.b5.from, 0.55),
    cue('map_unroll', t.inkLine, 0.35, -0.34),
    cue('war_drum', t.verdict, 0.53),
  ].sort((a, b) => a.frame - b.frame));
  for (const label of campaignLabels(t, width)) emitChronicleTextEvents(manifest, label);
}

function ReliefEngraving() {
  const pattern = React.useId();
  const coast = React.useId();
  const soundings = React.useId();
  return <g aria-hidden="true">
    <defs>
      <pattern id={pattern} width="5.2" height="5.2" patternUnits="userSpaceOnUse" patternTransform="rotate(31)">
        <path d="M0 1h5.2M2 4h1" stroke={C.ridgeInk} strokeWidth=".42" opacity=".7" />
      </pattern>
      <clipPath id={coast}>
        <path clipRule="evenodd" d={`M415 95H1045V555H415Z ${geography.paths.landPath}`} />
      </clipPath>
      <pattern id={soundings} width="23" height="16" patternUnits="userSpaceOnUse">
        <path d="M2 4q3-1.4 6 0m6 6q3-1.4 6 0" fill="none" stroke="#607b7e" strokeWidth=".45" opacity=".43" />
      </pattern>
    </defs>
    <g clipPath={`url(#${coast})`}>
      <rect x="415" y="95" width="630" height="460" fill="#90a5a4" opacity=".46" />
      <rect x="415" y="95" width="630" height="460" fill={`url(#${soundings})`} />
    </g>
    {landEngravings.map((d) => <path key={d} d={d} fill={`url(#${pattern})`} opacity=".34" />)}
    {lakes.map((d) => <path key={d} d={d} fill="#afb7ad" stroke="#657877" strokeWidth=".67" />)}
  </g>;
}

function Bridge({point, frame, contact, color = C.crimson}: {
  point: ChroniclePoint; frame: number; contact: number; color?: string;
}) {
  const age = frame - contact;
  const alpha = easeOutCubic(seg(age, -46, -13)) * (1 - seg(age, 66, 133));
  if (alpha <= 0) return null;
  const ripple = seg(age, 0, 45);
  return <g aria-hidden="true" transform={`translate(${point.x} ${point.y})`}>
    <circle r="12" fill="none" stroke={C.paper} strokeWidth="1.3" strokeOpacity={alpha} />
    <circle r="9" fill="none" stroke={color} strokeWidth="1" strokeDasharray="2 2.5" strokeOpacity={alpha} />
    <g transform="rotate(21)">
      <path d="M-2.7-12V12M2.7-12V12M-4-8h8m-8 4h8m-8 4h8m-8 4h8m-8 4h8"
        fill="none" stroke={C.paper} strokeWidth="1.5" strokeOpacity={alpha} />
      <path d="M-2.7-12V12M2.7-12V12" fill="none" stroke={color} strokeWidth=".65" strokeOpacity={alpha} />
    </g>
    {age >= 0 && ripple < 1 && <circle r={12 + ripple * 35} fill="none" stroke={color}
      strokeWidth="1.15" strokeOpacity={alpha * (1 - ripple)} />}
  </g>;
}

const supplies = measureRoute(outbound[1]);
const supplyMarks = Array.from({length: 19}, (_, i) => {
  const {point, angle} = routeAt(supplies, supplies.length * (i + 1) / 20);
  return {x: point.x, y: point.y + 12 + (i % 3) * 4, angle};
});

function SupplyTrace({frame, t}: {frame: number; t: CampaignTiming}) {
  const raw = seg(frame, t.depots, t.stragglers + 38);
  const p = 0.7 * raw + 0.3 * EASE.standard(raw);
  return <g aria-hidden="true">
    <path d={pathData(outbound[1])} transform="translate(0 21)" fill="none" stroke="#725631"
      strokeWidth="1.15" strokeDasharray="2.5 3.9" strokeOpacity={seg(frame, t.strain - 28, t.strain)} />
    {supplyMarks.map(({x, y, angle}, i) => {
      const entrance = seg(p, i / 22, i / 22 + 0.14);
      const burnt = seg(frame, t.heat + i * 3, t.heat + i * 3 + 16);
      const ring = seg(frame, t.heat + i * 3, t.heat + i * 3 + 28);
      return <g key={i} transform={`translate(${x} ${y}) rotate(${angle})`} opacity={entrance}>
        <circle r={3.2 + ring * 8.6} fill="none" stroke={C.crimson} strokeWidth=".7"
          opacity={burnt * (1 - ring)} />
        <path d="M-2.8-2.8h5.6v5.6h-5.6Z" fill={C.paper} stroke={C.ridgeInk} strokeWidth=".7" />
        <path d="M-3.8-3.8l7.6 7.6m0-7.6-7.6 7.6" fill="none" stroke={C.crimson} strokeWidth="1"
          opacity={burnt} />
      </g>;
    })}
  </g>;
}

function MoscowFire({frame, ignition}: {frame: number; ignition: number}) {
  const glow = React.useId();
  if (frame < ignition) return null;
  const p = easeOutCubic(seg(frame, ignition, ignition + 39));
  const breath = breathe(23, frame - ignition, 0.11, 2.2);
  const flare = 0.88 + 0.12 * Math.sin((frame - ignition) * 0.21);
  return <g aria-hidden="true" transform={`translate(${moscow.x} ${moscow.y})`} opacity={p}>
    <defs>
      <radialGradient id={glow}>
        <stop stopColor="#fff0b2" stopOpacity=".97" />
        <stop offset=".17" stopColor="#f9b552" stopOpacity=".98" />
        <stop offset=".4" stopColor="#c74e26" stopOpacity=".88" />
        <stop offset=".66" stopColor="#8b2920" stopOpacity=".37" />
        <stop offset="1" stopColor="#672820" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle r={(18 + 27 * p) * breath * flare} fill={`url(#${glow})`} />
    <circle r={9 + p * 7} fill="none" stroke="#fee3a1" strokeWidth=".6" strokeDasharray="1.1 2.6" />
    {[-6, 0, 6].map((x, i) => {
      const height = (0.83 + 0.19 * Math.sin(frame * 0.27 + i * 2)) * (i === 1 ? 1.45 : 1);
      return <g key={x} transform={`translate(${x} ${i === 1 ? 0 : 3}) scale(.95 ${height})`}>
        <path d="M0 5C-5 4-5 0-3-3Q-2 0-1-3T1-10Q6-5 3-1Q5-1 5-3C7 1 4 6 0 5Z"
          fill={i === 1 ? '#ffdf88' : '#f09647'} stroke="#8b3026" strokeWidth=".7" />
        <path d="M0 3Q-2 1 1-3Q3 1 0 3Z" fill="#fff6ca" />
      </g>;
    })}
    {Array.from({length: 13}, (_, i) => {
      const rise = ((frame - ignition + 5 * i) % 42) / 42;
      return <path key={i} d="M0-1.5 1 0 0 1.5-1 0Z" fill={i % 3 ? '#ffda85' : C.crimson}
        transform={`translate(${(i - 6) * (1 + rise * 1.7)} ${-5 - rise * 30})`} opacity={(1 - rise) * .85} />;
    })}
  </g>;
}

function BattleImpact({frame, contact}: {frame: number; contact: number}) {
  if (frame < contact || frame >= contact + 27) return null;
  const p = easeOutCubic(seg(frame, contact, contact + 27));
  const age = frame-contact;
  return <g aria-hidden="true" transform={`translate(${borodino.x} ${borodino.y})`}>
    {[-1,1].map(side=><g key={side} transform={`scale(${side} 1) rotate(-19)`}>
      {Array.from({length:11},(_,i)=>{
        const u=seg(age,i%4,16+i%6);
        const dx=(8+i%4*4)*easeOutCubic(u);
        const dy=(i-5)*2.7*u+4*u*u;
        return <path key={i} transform={`translate(${dx} ${dy}) rotate(${i*31+u*140})`}
          d="M-1.2 0L1.8 -.45L.1 .7Z" fill={side>0?C.indigo:C.crimson}
          opacity={Math.sin(Math.PI*u)*.86}/>;
      })}
    </g>)}
    <circle r={5 + 22 * p} fill="none" stroke="#f7e5b3" strokeWidth=".85" opacity={1 - p} />
    <circle r={3 + 12 * p} fill="none" stroke="#a34f37" strokeWidth=".52" opacity={1 - p} />
    <path d="M0-8 1-2 7-3 3 1 7 5 1 3 0 8-2 3-7 5-3 0-7-3-1-2Z"
      fill="#fff2ca" stroke="#9f6030" strokeWidth=".45" opacity={(1 - p) ** 1.8} />
  </g>;
}

function engraveRibbon(sections: readonly ChroniclePoint[][], strengths: readonly number[]) {
  const route = measureRoute(sections.flat());
  const ends = sections.map((section) => measureRoute(section).length)
    .reduce<number[]>((knots, length) => [...knots, knots[knots.length - 1] + length], [0]);
  const widthAt = (distance: number) => {
    const i = ends.slice(1).findIndex((end) => distance <= end + 0.0001);
    const position = smooth(seg(distance, ends[i], ends[i + 1]));
    return widthPerStrength * (strengths[i] + (strengths[i + 1] - strengths[i]) * position);
  };
  const tip = Math.max(6, widthAt(route.length) * 1.15);
  const shaft = route.length - tip;
  const steps = Math.ceil(shaft / 2);
  const out = (distance: number, side: number, width: number) => {
    const {point} = routeAt(route, distance);
    const a = routeAt(route, distance - 8).point;
    const b = routeAt(route, distance + 8).point;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    return {x: point.x - (b.y - a.y) * side * width / length, y: point.y + (b.x - a.x) * side * width / length};
  };
  const edge = (side: number) => Array.from({length: steps + 1}, (_, i) => {
    const distance = shaft * i / steps;
    return out(distance, side, widthAt(distance) / 2);
  });
  const wing = Math.max(2.6, widthAt(shaft) * .83);
  const outline = pathData([
    ...edge(1), out(shaft, 1, wing), routeAt(route, route.length).point, out(shaft, -1, wing),
    ...edge(-1).reverse(),
  ], true);
  const arrows = Array.from({length: Math.floor(shaft / 29)}, (_, i) => {
    const distance = 13 + i * 29;
    return {...routeAt(route, distance), width: widthAt(distance)};
  });
  return {outline, arrows};
}

const finalAdvance = engraveRibbon(outbound.slice(1).map((section, i) => i === 0
  ? [kaunas, vilnius, ...section.slice(1)]
  : section), [42, 18, 14, 10]);
const finalRetreat = engraveRibbon(retreat, retreatStrengths);

function FinalRoutes({opacity}: {opacity: number}) {
  return <g aria-hidden="true" opacity={opacity}>
    {[finalAdvance, finalRetreat].map(({outline, arrows}, i) => <g key={i}>
      <path d={outline} fill={i === 0 ? C.crimson : '#38373a'} stroke={C.paper} strokeWidth={i === 0 ? 3.4 : 1.8}
        vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      {arrows.map(({point, angle, width}, j) => {
        const size = Math.min(5, width * .25);
        return size < 1.1 ? null : <path key={j} d={`M${-size} ${-size}L0 0L${-size} ${size}`}
          transform={`translate(${point.x} ${point.y}) rotate(${angle})`} stroke={C.paper}
          opacity=".79" strokeWidth={size * .25} fill="none" />;
      })}
    </g>)}
  </g>;
}

function CampaignMap({frame, t}: {frame: number; t: CampaignTiming}) {
  const marchSpans = [
    [t.cross - 102, t.b1.to - 42], [t.b2.from, t.b2.to - 9],
    [t.b3.from - 6, t.clash + 5], [t.withdraw - 10, t.moscowWord + 18],
  ];
  const retreatSpans = [[t.turn, t.river + 13], [t.rout - 13, t.inkLine]];
  const winter = seg(frame, t.snow, t.river - 35);
  const review = smooth(seg(frame, t.b5.from, t.inkLine));
  const engraving = smooth(seg(frame, t.inkLine - 9, t.inkLine + 27));
  const frontlineAlpha = seg(frame, t.b2.from, t.fallBack) * (1 - seg(frame, t.b3.from, t.clash + 16));

  return <>
    <ReliefEngraving />
    {review < 1 && <path d={pathData(outbound.flat())} fill="none" stroke="#725942"
      strokeWidth="1.15" strokeDasharray="2.2 4" strokeOpacity={1 - review} />}
    {frontlineAlpha > 0 && <g opacity={frontlineAlpha}>
      <FrontlineSweep path={westFront} targetPath={eastFront} region={defense} targetRegion={displacedDefense}
        barbSide="right" barbSpacing={11} startFrame={t.b2.from} endFrame={t.stragglers + 32} />
    </g>}
    <g opacity={(1 - engraving) * (1 - 0.46 * winter * (1 - review))}>
      {outbound.map((waypoints, i) => <TroopFlowRibbon key={i} waypoints={waypoints}
        startStrength={advanceStrengths[i]} endStrength={advanceStrengths[i + 1]}
        widthPerStrength={widthPerStrength} startFrame={marchSpans[i][0]} endFrame={marchSpans[i][1]} />)}
    </g>
    {frame >= t.turn && <g opacity={1 - engraving} style={{filter: 'grayscale(1) brightness(.79)'}}>
      {retreat.map((waypoints, i) => <TroopFlowRibbon key={i} waypoints={waypoints} faction="indigo"
        startStrength={retreatStrengths[i]} endStrength={retreatStrengths[i + 1]} widthPerStrength={widthPerStrength}
        startFrame={retreatSpans[i][0]} endFrame={retreatSpans[i][1]} />)}
    </g>}
    {engraving > 0 && <FinalRoutes opacity={engraving} />}
    <g fill={C.paper} stroke={C.borderInk} strokeWidth=".8">
      {[kaunas, vilnius, smolensk, borodino, moscow].map(({x, y}) => <g key={x} transform={`translate(${x} ${y})`}>
        <circle r="2.5" /><circle r=".95" fill={C.borderInk} stroke="none" />
      </g>)}
    </g>
    {frame <= t.b1.to && <>
      <Bridge point={kaunas} frame={frame} contact={t.cross} />
      <WargameCounter waypoints={crossingInfantry} unitType="infantry" strength={6} size={13.2}
        startFrame={t.cross - 44} endFrame={t.cross + 34} />
      <WargameCounter waypoints={crossingCavalry} unitType="cavalry" strength={5} size={11.6}
        startFrame={t.cross - 27} endFrame={t.scale + 24} />
    </>}
    {frame >= t.b2.from && frame <= t.b2.to && <>
      <SupplyTrace frame={frame} t={t} />
      <WargameCounter waypoints={eastColumn} unitType="infantry" strength={4} size={12.5}
        startFrame={t.fallBack - 14} endFrame={t.stragglers + 45} />
      <WargameCounter waypoints={eastScouts} unitType="cavalry" strength={3} size={10.5}
        startFrame={t.smolenskWord} endFrame={t.b2.to - 12} />
    </>}
    {frame >= t.b3.from && frame <= t.b3.to && <>
      <BattleImpact frame={frame} contact={t.clash} />
      <WargameCounter waypoints={frenchAtBorodino} unitType="infantry" strength={4} size={9.2}
        status="clash" startFrame={t.borodinoWord} endFrame={t.clash} actionFrame={t.clash} />
      {frame < t.withdraw
        ? <WargameCounter waypoints={russiansAtBorodino} unitType="infantry" faction="indigo" strength={5} size={9.2}
          status="clash" startFrame={t.borodinoWord} endFrame={t.clash} actionFrame={t.clash} />
        : <WargameCounter waypoints={russianWithdrawal} unitType="infantry" faction="indigo" strength={4} size={9.2}
          startFrame={t.withdraw} endFrame={t.fire + 15} />}
      <MoscowFire frame={frame} ignition={t.fire} />
    </>}
    {frame >= t.b4.from && frame < t.inkLine && <g opacity={1 - review}>
      <Bridge point={berezina} frame={frame} contact={t.river} color={C.indigo} />
      <WargameCounter waypoints={retreatColumn} unitType="infantry" size={9.5} strength={frame < t.wagons ? 3 : 2}
        status="rout" startFrame={t.turn} endFrame={t.rout} actionFrame={t.rout} />
      <WargameCounter waypoints={northPincer} unitType="cavalry" faction="indigo" size={9.8} strength={4}
        startFrame={t.horses} endFrame={t.rout + 3} />
      <WargameCounter waypoints={southPincer} unitType="infantry" faction="indigo" size={10} strength={4}
        startFrame={t.wagons - 21} endFrame={t.rout + 5} />
    </g>}
  </>;
}

function CampaignCalendar({frame, width, t}: {frame: number; width: number; t: CampaignTiming}) {
  const dates = [
    {month: 6, at: t.b1.from, label: '6月渡涅曼河'},
    {month: 8, at: t.smolenskWord, label: '8月斯摩棱斯克'},
    {month: 9, at: t.borodinoWord, label: '9月博罗季诺'},
    {month: 10, at: t.turn, label: '10月撤离莫斯科'},
    {month: 11, at: t.river, label: '11月别列津纳河'},
    {month: 12, at: t.december, label: '12月仅存万人'},
  ];
  const current = dates.filter(({at}) => frame >= at).length - 1;
  const active = dates[current];
  const next = dates[current + 1];
  const month = next ? active.month + (next.month - active.month) * seg(frame, active.at, next.at) : active.month;
  const margin = 52;
  const railLeft = 310;
  const railRight = 348;
  const railWidth = width - 2 * margin - railLeft - railRight;
  const progress = (month - 6) / 6;
  return <>
    <ChronicleTimelineBar startYear={1812} endYear={1812} startFrame={t.b1.from} endFrame={t.b5.to} y={21}
      milestones={[{year: 1812, label: active.label}]} />
    {/* Integrated month-scale overlay aligned directly over the timeline bar track. */}
    <svg aria-hidden="true" width={railWidth} height={36} viewBox="0 0 1000 36"
      preserveAspectRatio="none" style={{position: 'absolute', left: margin + railLeft, top: 34,
        background: C.bandBg, pointerEvents: 'none'}}>
      <path d="M12 19H988" stroke="#9c8c6f" strokeWidth="1.2" />
      <path d={`M12 19H${12 + 976 * progress}`} stroke="#dbac63" strokeWidth="2.6" />
      {Array.from({length: 31}, (_, i) => <path key={i} d={`M${12 + i * 976 / 30} 16v${i % 5 ? -4 : -8}`}
        stroke="#b9a581" strokeWidth="1.1" />)}
      {dates.map((date, i) => <rect key={date.month} x={8 + (date.month - 6) * 976 / 6} y={15}
        width="8" height="8" fill={i <= current ? '#dbac63' : C.bandBg} stroke="#dbac63"
        transform={`rotate(45 ${12 + (date.month - 6) * 976 / 6} 19)`} />)}
      <path d={`M${12 + 976 * progress - 6} 4h12l-6 10Z`} fill={C.paper} />
    </svg>
  </>;
}

const noteTargets: Partial<Record<string, ChroniclePoint>> = {
  niemen: kaunas, smolensk, borodino: {x: borodino.x - 10, y: borodino.y + 15}, 'moscow-fire': moscow, berezina,
};

function MapLeaders({texts, frame, keys, width, height, safeBottom}: {
  texts: TextBlock[]; frame: number; keys: ChronicleCameraKeyframe[]; width: number; height: number; safeBottom: number;
}) {
  const view = chronicleViewAt(frame, keys);
  return <svg width={width} height={safeBottom} aria-hidden="true"
    style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    {texts.map(({id, box, fromFrame, writeEndFrame, toFrame}) => {
      const target = noteTargets[id];
      if (!target || frame < fromFrame || frame > toFrame) return null;
      const {x, y} = projectChroniclePoint(target, view, width, height);
      if (x < 31 || x > width - 31 || y < 104 || y > safeBottom - 27) return null;
      const edge = id === 'moscow-fire' ? box[0] : box[2] - 12;
      const baseline = (box[1] + box[3]) / 2;
      const bend = edge + (x - edge) * 0.56;
      const d = `M${edge} ${baseline}H${bend}L${x} ${y}`;
      return <g key={id} opacity={easeOutCubic(seg(frame, fromFrame, writeEndFrame))}>
        <path d={d} fill="none" stroke={C.paper} strokeWidth="4" strokeOpacity=".85" />
        <path d={d} fill="none" stroke="#684b32" strokeWidth="1.4" />
        <circle cx={x} cy={y} r="12.5" fill="none" stroke={C.paper} strokeWidth="3.7" />
        <circle cx={x} cy={y} r="12.5" fill="none" stroke={C.ridgeInk} strokeWidth="1.2" strokeDasharray="3 2" />
      </g>;
    })}
  </svg>;
}

const snowParticles = Array.from({length: 94}, (_, i) => ({
  x: (i * 0.61803398875) % 1,
  y: (i * 0.41421356237) % 1,
  speed: 1.6 + (i % 8) * 0.41,
  size: 2.2 + (i % 4) * 1.35,
}));

function Weather({frame, width, safeBottom, t}: {frame: number; width: number; safeBottom: number; t: CampaignTiming}) {
  const cold = smooth(seg(frame, t.snow - 5, t.horses - 3)) * (1 - smooth(seg(frame, t.b5.from, t.inkLine + 7)));
  const heat = smooth(seg(frame, t.depots, t.heat + 23)) * (1 - smooth(seg(frame, t.b2.to - 7, t.clash)));
  const smoke = smooth(seg(frame, t.fire, t.fire + 50)) * (1 - smooth(seg(frame, t.b3.to, t.snow)));
  const intro = 1 - easeOutCubic(seg(frame, t.b1.from, t.cross - 47));
  return <>
    <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none',
      boxShadow: 'inset 0 0 210px 44px rgba(59, 40, 27, 0.46)'}} />
    {intro > 0 && <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none',
      opacity: intro, boxShadow: 'inset 0 0 360px 140px rgba(38, 27, 19, 0.85)'}} />}
    {heat > 0 && <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: heat,
      background: 'linear-gradient(12deg, #a6512897, #bc71383b 49%, transparent 76%)', mixBlendMode: 'multiply'}} />}
    {smoke > 0 && <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: smoke,
      background: 'linear-gradient(168deg, #2c2429a1 1%, #41252355 37%, transparent 79%)', mixBlendMode: 'multiply'}} />}
    {cold > 0 && <>
      <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: cold,
        background: 'linear-gradient(165deg, #355978af, #8db6c64b 55%, #234461b5)', mixBlendMode: 'multiply'}} />
      <svg aria-hidden="true" width={width} height={safeBottom}
        style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: cold * .75}}>
        {snowParticles.map(({x, y, speed, size}, i) => {
          const age = frame - t.snow + 6;
          const px = width + 40 - ((x * width + age * speed) % (width + 80));
          const py = 88 + ((y * (safeBottom - 88) + age * speed * .25) % (safeBottom - 88));
          return <g key={i} transform={`translate(${px} ${py})`} stroke="#fafdff"
            strokeWidth={i % 5 === 0 ? 1.35 : 1.65} opacity={.38 + (i % 7) * .088}>
            {i % 5 === 0
              ? <path d={`M${-size} 0H${size}M${-size / 2} ${-size * .86}l${size} ${size * 1.72}m${-size} 0l${size} ${-size * 1.72}`} />
              : <path d={`M${-size * 3.1} ${size * .77}l${size * 3.1} ${-size * .77}`} />}
          </g>;
        })}
      </svg>
    </>}
  </>;
}

const insetWidth = 422;

function StrengthRule({strength, progress, reverse = false}: {strength: number; progress: number; reverse?: boolean}) {
  const length = 260;
  const weight = Math.max(reverse ? 5.2 : 4, strength * 1.06);
  const extent = length * progress;
  const tip = Math.min(19, extent);
  return <svg aria-hidden="true" viewBox="0 0 260 56" width="100%" height="100%" preserveAspectRatio="none">
    <path d="M0 28H260" stroke="#ccba96" strokeWidth="1" strokeDasharray="1 5" opacity=".45" />
    {extent > 0 && <g transform={reverse ? 'translate(260 0) scale(-1 1)' : undefined}>
      <path d={`M0 ${28 - weight / 2}H${extent - tip}L${extent} 28L${extent - tip} ${28 + weight / 2}H0Z`}
        fill={reverse ? '#7395b2' : '#ad3d34'} stroke={C.paper} strokeWidth={reverse ? 1.8 : 1.05} />
    </g>}
  </svg>;
}

function Ledger({frame, width, t}: {frame: number; width: number; t: CampaignTiming}) {
  const crossing = frame >= t.cross - 14 && frame <= t.b1.to;
  const moscow = frame >= t.tenth - 30 && frame <= t.b3.to;
  const smolensk = frame >= t.heat && frame <= t.b2.to;
  const berezina = frame >= t.river - 11 && frame <= t.b4.to;
  const inset = crossing || moscow;
  if (!inset && !smolensk && !berezina) return null;
  const from = crossing ? t.cross - 14 : moscow ? t.tenth - 30 : smolensk ? t.heat : t.river - 11;
  const value = crossing ? 42 : moscow ? 10 : smolensk ? 18 : 4;
  const p = clamp01(seg(frame, from, from + 18) * 1.2);
  const pop = springTo(frame, from, 0, 1, SPRING.snappy);
  const measure = EASE.emphasizedDecel(seg(frame, from, from + 40));
  if (inset) return <div aria-hidden="true" style={{
    position: 'absolute', inset: 0, opacity: p, pointerEvents: 'none',
    transform: `translateY(${(1 - pop) * 12}px) scale(${0.96 + 0.04 * pop})`,
    transformOrigin: `${width - 260}px 740px`,
  }}>
    <ChronicleInsetCard width={insetWidth} height={245} margin={55} />
    <div style={{position: 'absolute', right: 67, top: 828, width: 397, height: 19, background: '#33251e',
      border: '1px solid #a47a46', boxSizing: 'border-box'}}>
      <div style={{height: '100%', width: `${value * measure / 42 * 100}%`, background: 'linear-gradient(90deg,#88302a,#d69b57)'}} />
      {[.25, .5, .75].map((mark) => <i key={mark} style={{position: 'absolute', top: 0, bottom: 0,
        width: 1, left: `${mark * 100}%`, background: '#f3e2bd76'}} />)}
    </div>
  </div>;
  const top = berezina ? 672 : 655;
  return <div aria-hidden="true" style={{position: 'absolute', right: 60, top,
    width: 410, height: 158, boxSizing: 'border-box', pointerEvents: 'none', opacity: p,
    transform: `translateY(${(1 - pop) * 12}px) scale(${0.96 + 0.04 * pop})`,
    border: '1px solid #c1a274', boxShadow: '0 6px 18px #1f191252',
    background: berezina ? 'linear-gradient(120deg,#282d36,#384454)' : 'linear-gradient(120deg,#38251d,#5a3b2c)'}}>
    <div style={{position: 'absolute', inset: '104px 23px 13px'}}>
      <StrengthRule strength={value} reverse={berezina} progress={measure} />
    </div>
  </div>;
}

function ReviewPlate({frame, width, t}: {frame: number; width: number; t: CampaignTiming}) {
  if (frame < t.b5.from) return null;
  const p = clamp01(seg(frame, t.b5.from, t.december + 12) * 1.25);
  const pop = springTo(frame, t.b5.from, 0, 1, SPRING.snappy);
  const out = EASE.emphasizedDecel(seg(frame, t.december, t.inkLine + 8));
  const back = EASE.emphasizedDecel(seg(frame, t.inkLine - 57, t.inkLine + 8));
  const stampP = clamp01(seg(frame, t.verdict - 31, t.verdict + 3) * 1.2);
  const stampPop = springTo(frame, t.verdict - 31, 0, 1, SPRING.snappy);
  return <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    <div style={{position: 'absolute', left: 217, right: 83, top: 619, height: 222,
      opacity: p, transform: `translateY(${(1 - pop) * 14}px) scale(${0.96 + 0.04 * pop})`,
      background: 'linear-gradient(120deg,#302420,#48352b 56%,#272521)',
      border: '1px solid #bc9864', boxShadow: '0 8px 22px #1a16115c'}}>
      <svg width="100%" height="100%" viewBox="0 0 1100 222" preserveAspectRatio="none" style={{position: 'absolute', inset: 0}}>
        <path d="M12 30V12h22m1032 0h22v18M12 192v18h22m1032 0h22v-18M19 109h1062"
          fill="none" stroke="#c5a476" strokeWidth="1.5" opacity=".8" />
        {Array.from({length: 11}, (_, i) => <path key={i} d={`M${410 + i * 63} 19v183`}
          stroke="#e9d8b9" opacity=".15" strokeDasharray="1 4" />)}
      </svg>
      <div style={{position: 'absolute', left: 402, right: 33, top: 25, height: 59}}>
        <StrengthRule strength={42} progress={out} />
      </div>
      <div style={{position: 'absolute', left: 402, right: 33, top: 122, height: 59}}>
        <StrengthRule strength={1} progress={back} reverse />
      </div>
    </div>
    <div style={{position: 'absolute', top: 121, right: 45, width: 637, height: 111, opacity: stampP,
      transform: `translateY(${(1 - stampPop) * 10}px) scale(${0.95 + 0.05 * stampPop})`,
      border: '1px solid #c7a870', background: 'linear-gradient(135deg,#422820,#32241d)',
      boxShadow: '0 6px 16px #2a1e1354'}} />
  </div>;
}

const WarChronicleFilm: React.FC = () => {
  const {frame, width, height, safeBottom, time, manifest} = useFilm();
  const t = useMemo(() => campaignTiming(time), [time]);
  const keys = useMemo(() => cameraKeys(t, width), [t, width]);
  return <>
    <ChronicleMapStage geography={geography} keyframes={keys} showCountryBorders={false}
      terrainPolygons={terrainPolygons} rivers={rivers} mountainRidges={mountainRidges} cityMarkers={cities}
      overlay={<>
        <Weather frame={frame} width={width} safeBottom={safeBottom} t={t} />
        <MapLeaders texts={manifest.texts} frame={frame} keys={keys} width={width} height={height} safeBottom={safeBottom} />
        <Ledger frame={frame} width={width} t={t} />
        <ReviewPlate frame={frame} width={width} t={t} />
        {manifest.texts.map(({id, text, box: [x, y], fontSize, fromFrame, writeEndFrame, toFrame}) =>
          <ChronicleLabel key={id} text={text} x={x} y={y} fontSize={fontSize} reveal="fade"
            variant={redLabels.has(id) ? 'lacquer' : 'parchment'}
            startFrame={fromFrame} endFrame={writeEndFrame} toFrame={toFrame} />)}
        <CampaignCalendar frame={frame} width={width} t={t} />
      </>}>
      <CampaignMap frame={frame} t={t} />
    </ChronicleMapStage>
    <ChronicleSubtitles highlights={[
      {text: '四十二万', role: 'A'}, {text: '一万人', role: 'B'}, {text: '涅曼河', role: 'B'},
      {text: '焚毁粮仓', role: 'A'}, {text: '补给线', role: 'B'}, {text: '博罗季诺', role: 'B'},
      {text: '大火', role: 'A'}, {text: '十万人', role: 'A'}, {text: '别列津纳河', role: 'B'},
    ]} emphasis={['掉头西撤', '只剩', '纵深与寒冬', '拉断']} />
  </>;
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'war-chronicle',
  slug: 'demo-war-chronicle',
  defaultAudioSrc: 'demo-audio/war-chronicle.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: WarChronicleFilm,
});
