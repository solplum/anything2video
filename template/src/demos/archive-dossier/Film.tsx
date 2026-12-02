import React from 'react';
import {
  FONT_MONO,
  FONT_SERIF,
  cameraAt,
  clamp01,
  defineFilm,
  easeInOutCubic,
  easeOutCubic,
  projectRectToScreen,
  seg,
  useFilm,
  type BuildManifestContext,
  type CameraKeyframe,
  type ScriptJson,
  type TimeHelper,
  type Timeline,
} from '../../core';
import {
  DOSSIER_COLORS as C,
  DossierCorkStage,
  DossierSubtitles,
  EvidenceMap,
  EvidencePlate,
  ManilaFolderOpen,
  QuoteHighlighter,
  RedYarnPinboard,
  TypewriterCaption,
  emitDossierMoveEvents,
  emitDossierTextEvents,
  type DossierLink,
} from '../../styles/archive-dossier';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "1854年伦敦霍乱地图：约翰斯诺如何用红点破获水源谜案",
  "title": "宽街水泵的红点密码",
  "mood": "epic",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "用一块异常的空白引出水源谜案",
      "visual": "展开夹着街区地图的卷宗。红点在小巷汇聚，镜头压向中间空白的厂房。",
      "sourceIds": [],
      "narration": [
        "满街都有人倒下，酒厂里却几乎没人染病。",
        "他们呼吸同一条街的空气，为什么躲过了霍乱？",
        "一八五四年，约翰斯诺在伦敦追查一场暴发。"
      ]
    },
    {
      "id": "B02",
      "intent": "说明原图图例并引出宽街水泵",
      "visual": "平码黑短线与红点图例，平移到宽街路口，黄笔划出死亡标记。",
      "sourceIds": [],
      "narration": [
        "斯诺把死亡个案标到对应的门牌附近。",
        "原图画的是黑短线，画面用红点帮你追踪。",
        "数着标记走，最密的是宽街。",
        "那里有一座公用水泵，附近居民常去打水。"
      ]
    },
    {
      "id": "B03",
      "intent": "用近处例外检验地图上的聚集",
      "visual": "红线从水泵拉到酒厂，夹页露出自有井与酒桶的示意图。",
      "sourceIds": [],
      "narration": [
        "可是住得近，并不等于喝了同一口井的水。",
        "酒厂工人可以喝淡啤酒，厂里还有自己的井。",
        "再看邻近的济贫院，院里也有自己的水井。",
        "这些空白把问题从住在哪里改成喝过什么。"
      ]
    },
    {
      "id": "B04",
      "intent": "用远处的个案和时间检验推断",
      "visual": "拉远地图，给远处的住址打钉，再连回宽街。页角记录拆下泵柄的时间。",
      "sourceIds": [],
      "narration": [
        "有位女士住得很远，却爱喝宽街的井水。",
        "家人提到，有人特地把那里的水送给她。",
        "地方当局随后拆下泵柄，停止了取水。",
        "当时病例已经回落，不能全归功于拆泵。"
      ]
    },
    {
      "id": "B05",
      "intent": "回到图上归纳可检验的因果线索",
      "visual": "将红线依次收拢至井口，保留厂房空白与远处住址，黄笔扫过证词中的取水习惯。",
      "sourceIds": [],
      "narration": [
        "地图指出聚集在哪儿，访问找出人喝过哪儿的水。",
        "近处和远处的个案，都要按取水习惯重看。",
        "这些线索都指向同一个答案：被污染的井水。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1648,
  "sentences": [
    {
      "id": "S01",
      "from": 27,
      "to": 101,
      "text": "满街都有人倒下，酒厂里却几乎没人染病。",
      "subs": [
        {
          "from": 27,
          "to": 101,
          "text": "满街都有人倒下，酒厂里却几乎没人染病。",
          "chars": [28, 32, 36, 39, 42, 46, 50, 50, 62, 66, 71, 74, 77, 81, 84, 87, 91, 95, 95]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 110,
      "to": 182,
      "text": "他们呼吸同一条街的空气，为什么躲过了霍乱？",
      "subs": [
        {
          "from": 110,
          "to": 182,
          "text": "他们呼吸同一条街的空气，为什么躲过了霍乱？",
          "chars": [111, 114, 116, 120, 124, 128, 130, 135, 138, 140, 145, 145, 151, 158, 160, 163, 167, 169, 171, 175, 175]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 204,
      "to": 296,
      "text": "一八五四年，约翰斯诺在伦敦追查一场暴发。",
      "subs": [
        {
          "from": 204,
          "to": 296,
          "text": "一八五四年，约翰斯诺在伦敦追查一场暴发。",
          "chars": [204, 209, 212, 215, 220, 220, 231, 235, 238, 243, 246, 249, 253, 257, 273, 277, 281, 285, 288, 288]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S04",
      "from": 321,
      "to": 383,
      "text": "斯诺把死亡个案标到对应的门牌附近。",
      "subs": [
        {
          "from": 321,
          "to": 383,
          "text": "斯诺把死亡个案标到对应的门牌附近。",
          "chars": [323, 327, 330, 334, 338, 341, 347, 351, 355, 358, 361, 363, 366, 369, 373, 377, 377]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 392,
      "to": 468,
      "text": "原图画的是黑短线，画面用红点帮你追踪。",
      "subs": [
        {
          "from": 392,
          "to": 468,
          "text": "原图画的是黑短线，画面用红点帮你追踪。",
          "chars": [393, 398, 401, 407, 409, 412, 415, 419, 419, 427, 435, 438, 441, 446, 450, 455, 458, 461, 461]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S06",
      "from": 477,
      "to": 532,
      "text": "数着标记走，最密的是宽街。",
      "subs": [
        {
          "from": 477,
          "to": 532,
          "text": "数着标记走，最密的是宽街。",
          "chars": [478, 484, 486, 490, 495, 495, 504, 509, 513, 516, 519, 523, 523]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S07",
      "from": 541,
      "to": 613,
      "text": "那里有一座公用水泵，附近居民常去打水。",
      "subs": [
        {
          "from": 541,
          "to": 613,
          "text": "那里有一座公用水泵，附近居民常去打水。",
          "chars": [542, 545, 547, 550, 553, 559, 562, 565, 570, 570, 578, 584, 587, 591, 595, 598, 602, 606, 606]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S08",
      "from": 648,
      "to": 723,
      "text": "可是住得近，并不等于喝了同一口井的水。",
      "subs": [
        {
          "from": 648,
          "to": 723,
          "text": "可是住得近，并不等于喝了同一口井的水。",
          "chars": [649, 652, 659, 663, 667, 667, 680, 685, 687, 690, 694, 698, 700, 704, 707, 710, 714, 716, 716]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S09",
      "from": 732,
      "to": 807,
      "text": "酒厂工人可以喝淡啤酒，厂里还有自己的井。",
      "subs": [
        {
          "from": 732,
          "to": 807,
          "text": "酒厂工人可以喝淡啤酒，厂里还有自己的井。",
          "chars": [732, 738, 742, 746, 750, 754, 756, 760, 763, 768, 768, 778, 783, 787, 790, 792, 796, 799, 801, 801]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S10",
      "from": 816,
      "to": 887,
      "text": "再看邻近的济贫院，院里也有自己的水井。",
      "subs": [
        {
          "from": 816,
          "to": 887,
          "text": "再看邻近的济贫院，院里也有自己的水井。",
          "chars": [816, 822, 825, 829, 833, 835, 839, 842, 842, 855, 860, 863, 865, 869, 872, 874, 876, 881, 881]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S11",
      "from": 896,
      "to": 982,
      "text": "这些空白把问题从住在哪里改成喝过什么。",
      "subs": [
        {
          "from": 896,
          "to": 982,
          "text": "这些空白把问题从住在哪里改成喝过什么。",
          "chars": [897, 900, 904, 908, 913, 916, 919, 925, 929, 934, 937, 943, 947, 960, 965, 970, 974, 977, 977]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S12",
      "from": 1007,
      "to": 1077,
      "text": "有位女士住得很远，却爱喝宽街的井水。",
      "subs": [
        {
          "from": 1007,
          "to": 1077,
          "text": "有位女士住得很远，却爱喝宽街的井水。",
          "chars": [1008, 1012, 1015, 1018, 1025, 1030, 1032, 1035, 1035, 1046, 1049, 1054, 1057, 1061, 1065, 1067, 1071, 1071]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S13",
      "from": 1086,
      "to": 1159,
      "text": "家人提到，有人特地把那里的水送给她。",
      "subs": [
        {
          "from": 1086,
          "to": 1159,
          "text": "家人提到，有人特地把那里的水送给她。",
          "chars": [1086, 1092, 1095, 1100, 1100, 1115, 1120, 1123, 1127, 1131, 1134, 1137, 1141, 1143, 1146, 1151, 1154, 1154]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S14",
      "from": 1168,
      "to": 1233,
      "text": "地方当局随后拆下泵柄，停止了取水。",
      "subs": [
        {
          "from": 1168,
          "to": 1233,
          "text": "地方当局随后拆下泵柄，停止了取水。",
          "chars": [1168, 1173, 1177, 1181, 1184, 1189, 1192, 1197, 1200, 1203, 1203, 1212, 1218, 1221, 1223, 1228, 1228]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S15",
      "from": 1242,
      "to": 1314,
      "text": "当时病例已经回落，不能全归功于拆泵。",
      "subs": [
        {
          "from": 1242,
          "to": 1314,
          "text": "当时病例已经回落，不能全归功于拆泵。",
          "chars": [1243, 1247, 1250, 1254, 1258, 1259, 1263, 1267, 1267, 1282, 1285, 1288, 1293, 1297, 1300, 1304, 1309, 1309]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S16",
      "from": 1339,
      "to": 1421,
      "text": "地图指出聚集在哪儿，访问找出人喝过哪儿的水。",
      "subs": [
        {
          "from": 1339,
          "to": 1421,
          "text": "地图指出聚集在哪儿，访问找出人喝过哪儿的水。",
          "chars": [1341, 1344, 1349, 1353, 1356, 1362, 1365, 1369, 1371, 1371, 1379, 1385, 1388, 1391, 1396, 1399, 1402, 1406, 1409, 1410, 1412, 1412]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S17",
      "from": 1430,
      "to": 1509,
      "text": "近处和远处的个案，都要按取水习惯重看。",
      "subs": [
        {
          "from": 1430,
          "to": 1509,
          "text": "近处和远处的个案，都要按取水习惯重看。",
          "chars": [1430, 1435, 1439, 1443, 1447, 1450, 1454, 1457, 1457, 1470, 1474, 1477, 1480, 1487, 1490, 1495, 1498, 1503, 1503]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S18",
      "from": 1518,
      "to": 1595,
      "text": "这些线索都指向同一个答案：被污染的井水。",
      "subs": [
        {
          "from": 1518,
          "to": 1595,
          "text": "这些线索都指向同一个答案：被污染的井水。",
          "chars": [1518, 1523, 1527, 1531, 1536, 1539, 1542, 1546, 1550, 1552, 1555, 1558, 1558, 1568, 1573, 1577, 1579, 1583, 1587, 1587]
        }
      ],
      "beatId": "B05"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "用一块异常的空白引出水源谜案",
      "from": 1,
      "to": 308,
      "sentenceStartIdx": 0,
      "sentenceCount": 3
    },
    {
      "id": "B02",
      "intent": "说明原图图例并引出宽街水泵",
      "from": 309,
      "to": 635,
      "sentenceStartIdx": 3,
      "sentenceCount": 4
    },
    {
      "id": "B03",
      "intent": "用近处例外检验地图上的聚集",
      "from": 636,
      "to": 994,
      "sentenceStartIdx": 7,
      "sentenceCount": 4
    },
    {
      "id": "B04",
      "intent": "用远处的个案和时间检验推断",
      "from": 995,
      "to": 1326,
      "sentenceStartIdx": 11,
      "sentenceCount": 4
    },
    {
      "id": "B05",
      "intent": "回到图上归纳可检验的因果线索",
      "from": 1327,
      "to": 1648,
      "sentenceStartIdx": 15,
      "sentenceCount": 3
    }
  ],
  "beatGrid": {
    "track": "echoes-188.mp3",
    "bpm": 123.05,
    "reliable": true,
    "beats_s": [0.0929, 0.5573, 1.0217, 1.5093, 1.9737, 2.4381, 2.9257, 3.3901, 3.8545, 4.3421, 4.8298, 5.3174, 5.8282, 6.3158, 6.7802, 7.2678, 7.7322, 8.2431, 8.7539, 9.2648, 9.7524, 10.2168, 10.6812, 11.1688, 11.6564, 12.144, 12.6084, 13.0728, 13.5372, 14.0481, 14.5357, 15.0001, 15.4645, 15.9289, 16.4397, 16.9506, 17.4382, 17.949, 18.4831, 19.0171, 19.528, 20.0388, 20.5264, 21.0141, 21.5017, 21.9196, 22.3608, 22.8252, 23.2664, 23.7772, 24.2649, 24.7293, 25.1472, 25.6348, 26.0296, 26.5636, 27.028, 27.5156, 28.0265, 28.5373, 29.0249, 29.5126, 30.0002, 30.5342, 30.9986, 31.4398, 31.9042, 32.3918, 32.9027, 33.3903, 33.8779, 34.3655, 34.8299, 35.2943, 35.8284, 36.2463, 36.6875, 37.1751, 37.6628, 38.1039, 38.5916, 39.1024, 39.59, 40.0776, 40.542, 41.0064, 41.5173, 41.9585, 42.4229, 42.864, 43.3517, 43.8393, 44.3501, 44.8145, 45.2789, 45.7665, 46.2309, 46.7418, 47.2526, 47.7867, 48.2278, 48.6922, 49.1799, 49.6907, 50.1783, 50.6892, 51.2, 51.6876, 52.1288, 52.57, 53.0112, 53.4523, 53.9864, 54.474, 54.9384, 55.3564, 55.8208, 56.2852, 56.796, 57.2836, 57.748, 58.1892, 58.6304, 59.0716, 59.5127, 59.9771, 60.4183, 60.8827, 61.3471, 61.7883, 62.2527, 62.7171, 63.1815, 63.6691, 64.1335, 64.5979, 65.0855, 65.5732, 66.0608, 66.5948, 67.0592, 67.5236, 67.988, 68.4524, 68.94, 69.3812, 69.8456, 70.2868, 70.7744, 71.262, 71.7032, 72.1676, 72.632, 73.1196, 73.584, 74.0484, 74.4896, 74.9772, 75.4416, 75.9293, 76.4401, 76.9045, 77.3689, 77.8565, 78.3673, 78.855, 79.3194, 79.807, 80.3178, 80.759, 81.2234, 81.6878, 82.129, 82.6166, 83.1042, 83.5918, 84.0562, 84.5206, 85.0083, 85.5191, 86.0067, 86.4943, 86.9355, 87.3999, 87.8875, 88.3519, 88.7699, 89.2111, 89.6755, 90.1399, 90.6275, 91.1151, 91.6027, 92.0903, 92.578, 93.0656, 93.5532, 94.0176, 94.4588, 94.9232, 95.4108, 95.8752, 96.3628, 96.8272, 97.2916, 97.7328, 98.2204, 98.6848, 99.1492, 99.6368, 100.1244, 100.6353, 101.0997, 101.6337, 102.1446, 102.6322, 103.0734, 103.5146, 103.9557, 104.4666, 105.0006, 105.5347, 106.0688, 106.5564, 107.0208, 107.578, 108.0192, 108.5301, 108.9712, 109.4821, 109.9465, 110.4341, 110.9217, 111.3629, 111.8505, 112.3614, 112.8258, 113.2902, 113.7546, 114.219, 114.6601, 115.1245, 115.6122, 116.0766, 116.5642, 117.0518, 117.5626, 118.0502, 118.5146, 118.979, 119.4667, 119.9543, 120.4419, 120.9063, 121.3939, 121.8815, 122.3692, 122.8336, 123.298, 123.7159, 124.1803, 124.6679, 125.1556, 125.6432, 126.154, 126.6416, 127.1293, 127.5937, 128.058, 128.5224, 129.0101, 129.5441, 130.0782, 130.5658, 131.0534, 131.5178, 131.9822, 132.4698, 132.9807, 133.4915, 133.9791, 134.4203, 134.8615, 135.3027, 135.7439, 136.2315, 136.7191, 137.2067, 137.6247, 138.0891, 138.5535, 139.0179, 139.5055, 139.9699, 140.4343, 140.9219, 141.3631, 141.8043, 142.2687, 142.7331, 143.1975, 143.6386, 144.0798, 144.5442, 145.0086, 145.473, 145.9374, 146.4018, 146.8894, 147.3771, 147.9111, 148.3987, 148.8863, 149.374, 149.8151, 150.2795, 150.7439, 151.2316, 151.6727, 152.0907, 152.5783, 153.0892, 153.5536, 154.0644, 154.5288, 154.9932, 155.4808, 155.9452, 156.4328, 156.9205, 157.4081, 157.8725, 158.3137, 158.8013, 159.3353, 159.7765, 160.3802, 160.9143, 161.4019, 161.8663, 162.4468, 162.888, 163.3756, 163.8632, 164.3508, 164.8385, 165.3029, 165.7673, 166.2549, 166.7657, 167.2301, 167.6945, 168.2054, 168.693, 169.2038, 169.6914, 170.1558, 170.597, 171.0382, 171.5026, 171.9902, 172.4314, 172.919, 173.4066, 173.8942, 174.3819, 174.8695, 175.3571, 175.8215, 176.3091, 176.7503, 177.2147, 177.7023, 178.1435, 178.5847, 179.0491, 179.5135, 180.0011, 180.4423, 180.9067, 181.3943, 181.8587, 182.3695, 182.8339, 183.2983, 183.7627, 184.2039, 184.6219, 185.0863, 185.5739, 186.0383, 186.5259, 186.9903, 187.4315, 187.8959, 188.3603, 188.8479, 189.3355, 189.8231, 190.3107, 190.7984, 191.286, 191.7736, 192.2612, 192.7256, 193.19, 193.6776, 194.142, 194.6297, 195.1173, 195.5817, 196.0461, 196.5105, 196.9749, 197.4625, 197.9733, 198.461, 198.9254, 199.413, 199.8541, 200.3185, 200.7829, 201.2473, 201.735, 202.2458, 202.7334, 203.2443, 203.7551, 204.1731, 204.6375, 205.1251, 205.6127, 206.1003, 206.5647, 207.0059, 207.4471, 207.9347, 208.3527, 208.8403, 209.3279, 209.8155, 210.3496, 210.7907, 211.1855, 211.6499, 212.0446, 212.5787, 213.0663, 213.5771, 214.1344, 214.622, 215.0864, 215.5973, 216.1081, 216.5957, 217.0601, 217.5478, 218.0354, 218.523, 219.0106, 219.5215, 220.0091, 220.4967, 220.9611, 221.4255, 221.9131, 222.3775, 222.8651, 223.3527, 223.8404, 224.328, 224.8156, 225.3032, 225.7908],
    "downbeats_s": [0.0929, 1.9737, 3.8545, 5.8282, 7.7322, 9.7524, 11.6564, 13.5372, 15.4645, 17.4382, 19.528, 21.5017, 23.2664, 25.1472, 27.028, 29.0249, 30.9986, 32.9027, 34.8299, 36.6875, 38.5916, 40.542, 42.4229, 44.3501, 46.2309, 48.2278, 50.1783, 52.1288, 53.9864, 55.8208, 57.748, 59.5127, 61.3471, 63.1815, 65.0855, 67.0592, 68.94, 70.7744, 72.632, 74.4896, 76.4401, 78.3673, 80.3178, 82.129, 84.0562, 86.0067, 87.8875, 89.6755, 91.6027, 93.5532, 95.4108, 97.2916, 99.1492, 101.0997, 103.0734, 105.0006, 107.0208, 108.9712, 110.9217, 112.8258, 114.6601, 116.5642, 118.5146, 120.4419, 122.3692, 124.1803, 126.154, 128.058, 130.0782, 131.9822, 133.9791, 135.7439, 137.6247, 139.5055, 141.3631, 143.1975, 145.0086, 146.8894, 148.8863, 150.7439, 152.5783, 154.5288, 156.4328, 158.3137, 160.3802, 162.4468, 164.3508, 166.2549, 168.2054, 170.1558, 171.9902, 173.8942, 175.8215, 177.7023, 179.5135, 181.3943, 183.2983, 185.0863, 186.9903, 188.8479, 190.7984, 192.7256, 194.6297, 196.5105, 198.461, 200.3185, 202.2458, 204.1731, 206.1003, 207.9347, 209.8155, 211.6499, 213.5771, 215.5973, 217.5478, 219.5215, 221.4255, 223.3527, 225.3032]
  }
};

// Five spatially distinct desk stations on a continuous 5800 x 2160 cork evidence table
const S1 = {
  map: {x: 78, y: 84, width: 850, height: 730},
  folder: {x: 992, y: 78, width: 830, height: 742},
};
const S2 = {
  map: {x: 2020, y: 76, width: 970, height: 745},
  legend: {x: 3045, y: 82, width: 765, height: 278},
  folder: {x: 3045, y: 392, width: 765, height: 428},
};
const S3 = {
  brewery: {x: 2015, y: 1178, width: 640, height: 365},
  workhouse: {x: 2015, y: 1578, width: 640, height: 345},
  folder: {x: 2715, y: 1178, width: 1095, height: 748},
};
const S4 = {
  route: {x: 82, y: 1176, width: 1080, height: 378},
  curve: {x: 82, y: 1584, width: 1080, height: 342},
  folder: {x: 1214, y: 1176, width: 618, height: 752},
};
const S5 = {
  leftTop: {x: 3985, y: 635, width: 455, height: 295},
  leftBot: {x: 3985, y: 970, width: 455, height: 305},
  well: {x: 4495, y: 635, width: 690, height: 405},
  rightTop: {x: 5240, y: 635, width: 455, height: 295},
  verdict: {x: 4495, y: 1076, width: 1200, height: 292},
};

function buildCameraKeys(time: TimeHelper): CameraKeyframe[] {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');
  return [
    {frame: b1.from, cx: 960, cy: 468, zoom: 0.96},
    {frame: Math.round((b1.from + b1.to) * 0.52), cx: 938, cy: 462, zoom: 1.01, ease: 'inOutCubic'},
    {frame: b1.to - 4, cx: 978, cy: 466, zoom: 0.99, ease: 'inOutCubic'},

    {frame: b2.from + 20, cx: 2910, cy: 464, zoom: 0.98, ease: 'inOutCubic'},
    {frame: Math.round((b2.from + b2.to) * 0.55), cx: 2890, cy: 458, zoom: 1.01, ease: 'inOutCubic'},
    {frame: b2.to - 4, cx: 2924, cy: 466, zoom: 0.99, ease: 'inOutCubic'},

    {frame: b3.from + 20, cx: 2910, cy: 1558, zoom: 0.98, ease: 'inOutCubic'},
    {frame: Math.round((b3.from + b3.to) * 0.54), cx: 2885, cy: 1568, zoom: 1.01, ease: 'inOutCubic'},
    {frame: b3.to - 4, cx: 2935, cy: 1554, zoom: 0.99, ease: 'inOutCubic'},

    {frame: b4.from + 20, cx: 960, cy: 1556, zoom: 0.98, ease: 'inOutCubic'},
    {frame: Math.round((b4.from + b4.to) * 0.56), cx: 942, cy: 1564, zoom: 1.01, ease: 'inOutCubic'},
    {frame: b4.to - 4, cx: 976, cy: 1556, zoom: 0.99, ease: 'inOutCubic'},

    {frame: b5.from + 22, cx: 4845, cy: 1018, zoom: 0.98, ease: 'inOutCubic'},
    {frame: Math.round((b5.from + b5.to) * 0.55), cx: 4845, cy: 1006, zoom: 1.01, ease: 'inOutCubic'},
    {frame: b5.to, cx: 4845, cy: 1016, zoom: 0.99, ease: 'inOutCubic'},
  ];
}

function projectSpanBox(
  worldBox: [number, number, number, number],
  camKeys: readonly CameraKeyframe[],
  fromFrame: number,
  toFrame: number,
  width: number,
  height: number,
): [number, number, number, number] {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const f = Math.round(fromFrame + ((toFrame - fromFrame) * i) / steps);
    const [sx0, sy0, sx1, sy1] = projectRectToScreen(worldBox, cameraAt(f, camKeys), width, height);
    x0 = Math.min(x0, sx0);
    y0 = Math.min(y0, sy0);
    x1 = Math.max(x1, sx1);
    y1 = Math.max(y1, sy1);
  }
  return [x0, y0, x1, y1];
}

function folderInnerOrigin(folder: {x: number; y: number; width: number; height: number}) {
  return {x: folder.x + folder.width * 0.04, y: folder.y + folder.height * 0.12};
}

function textWidthEstimate(text: string, size: number): number {
  let w = 0;
  for (const ch of Array.from(text)) {
    if (/\s/.test(ch)) w += size * 0.35;
    else if (/[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/u.test(ch)) w += size * 1.02;
    else w += size * 0.62;
  }
  return Math.ceil(w + 16);
}

interface DossierMarks {
  b1: ReturnType<TimeHelper['beat']>;
  b2: ReturnType<TimeHelper['beat']>;
  b3: ReturnType<TimeHelper['beat']>;
  b4: ReturnType<TimeHelper['beat']>;
  b5: ReturnType<TimeHelper['beat']>;
  mBreweryBlank: number;
  mAir: number;
  mYear1854: number;
  mSnow: number;
  mDeaths: number;
  mBlackBars: number;
  mRedDots: number;
  mBroadSt: number;
  mPublicPump: number;
  mLiveNear: number;
  mBreweryWorkers: number;
  mSmallBeer: number;
  mWorkhouse: number;
  mBlanksFlip: number;
  mDrankWhat: number;
  mFarLady: number;
  mDelivered: number;
  mHandleRemoved: number;
  mAlreadyFalling: number;
  mMapPoints: number;
  mInterviews: number;
  mNearAndFar: number;
  mWaterHabit: number;
  mPollutedWell: number;
}

function getMarks(time: TimeHelper): DossierMarks {
  return {
    b1: time.beat('B01'),
    b2: time.beat('B02'),
    b3: time.beat('B03'),
    b4: time.beat('B04'),
    b5: time.beat('B05'),
    mBreweryBlank: time.mark('酒厂', {beatId: 'B01'}),
    mAir: time.mark('空气', {beatId: 'B01'}),
    mYear1854: time.mark('一八五四年', {beatId: 'B01'}),
    mSnow: time.mark('约翰斯诺', {beatId: 'B01'}),
    mDeaths: time.mark('死亡个案', {beatId: 'B02'}),
    mBlackBars: time.mark('黑短线', {beatId: 'B02'}),
    mRedDots: time.mark('红点', {beatId: 'B02'}),
    mBroadSt: time.mark('宽街', {beatId: 'B02'}),
    mPublicPump: time.mark('公用水泵', {beatId: 'B02'}),
    mLiveNear: time.mark('住得近', {beatId: 'B03'}),
    mBreweryWorkers: time.mark('酒厂工人', {beatId: 'B03'}),
    mSmallBeer: time.mark('淡啤酒', {beatId: 'B03'}),
    mWorkhouse: time.mark('济贫院', {beatId: 'B03'}),
    mBlanksFlip: time.mark('这些空白', {beatId: 'B03'}),
    mDrankWhat: time.mark('喝过什么', {beatId: 'B03'}),
    mFarLady: time.mark('住得很远', {beatId: 'B04'}),
    mDelivered: time.mark('送给她', {beatId: 'B04'}),
    mHandleRemoved: time.mark('拆下泵柄', {beatId: 'B04'}),
    mAlreadyFalling: time.mark('已经回落', {beatId: 'B04'}),
    mMapPoints: time.mark('地图指出', {beatId: 'B05'}),
    mInterviews: time.mark('访问找出', {beatId: 'B05'}),
    mNearAndFar: time.mark('近处和远处', {beatId: 'B05'}),
    mWaterHabit: time.mark('取水习惯', {beatId: 'B05'}),
    mPollutedWell: time.mark('被污染的井水', {beatId: 'B05'}),
  };
}

interface AuthoredTextSpec {
  id: string;
  kind: 'quote' | 'typewriter';
  sound: 'marker_sweep' | 'typewriter_clack';
  text: string;
  worldX: number;
  worldY: number;
  localX: number;
  localY: number;
  size: number;
  startFrame: number;
  endFrame: number;
  toFrame: number;
  pan: number;
}

function buildTextSpecs(m: DossierMarks): AuthoredTextSpec[] {
  const f1 = folderInnerOrigin(S1.folder);
  const f2 = folderInnerOrigin(S2.folder);
  const f3 = folderInnerOrigin(S3.folder);
  const f4 = folderInnerOrigin(S4.folder);

  return [
    {
      id: 'b1-blank',
      kind: 'quote',
      sound: 'marker_sweep',
      text: '酒厂零死亡空白',
      worldX: f1.x + 48,
      worldY: f1.y + 84,
      localX: 48,
      localY: 84,
      size: 56,
      startFrame: m.mBreweryBlank,
      endFrame: m.mBreweryBlank + 22,
      toFrame: m.b1.to - 4,
      pan: 0.28,
    },
    {
      id: 'b1-year',
      kind: 'typewriter',
      sound: 'typewriter_clack',
      text: '1854 伦敦苏豪',
      worldX: f1.x + 48,
      worldY: f1.y + 194,
      localX: 48,
      localY: 194,
      size: 48,
      startFrame: m.mYear1854 - 4,
      endFrame: m.mYear1854 + 18,
      toFrame: m.b1.to - 4,
      pan: 0.25,
    },
    {
      id: 'b2-legend',
      kind: 'typewriter',
      sound: 'typewriter_clack',
      text: '原图黑短线',
      worldX: S2.legend.x + 46,
      worldY: S2.legend.y + 42,
      localX: 46,
      localY: 42,
      size: 48,
      startFrame: m.mBlackBars - 6,
      endFrame: m.mBlackBars + 14,
      toFrame: m.b2.to - 5,
      pan: 0.35,
    },
    {
      id: 'b2-pump',
      kind: 'quote',
      sound: 'marker_sweep',
      text: '宽街公用水泵',
      worldX: f2.x + 44,
      worldY: f2.y + 58,
      localX: 44,
      localY: 58,
      size: 54,
      startFrame: m.mBroadSt + 8,
      endFrame: m.mBroadSt + 28,
      toFrame: m.b2.to - 5,
      pan: 0.35,
    },
    {
      id: 'b3-brewery',
      kind: 'typewriter',
      sound: 'typewriter_clack',
      text: '酒厂自有水井',
      worldX: f3.x + 56,
      worldY: f3.y + 74,
      localX: 56,
      localY: 74,
      size: 50,
      startFrame: m.mBreweryWorkers,
      endFrame: m.mBreweryWorkers + 22,
      toFrame: m.b3.to - 5,
      pan: 0.25,
    },
    {
      id: 'b3-workhouse',
      kind: 'typewriter',
      sound: 'typewriter_clack',
      text: '济贫院自备井',
      worldX: f3.x + 56,
      worldY: f3.y + 184,
      localX: 56,
      localY: 184,
      size: 50,
      startFrame: m.mWorkhouse - 4,
      endFrame: m.mWorkhouse + 18,
      toFrame: m.b3.to - 5,
      pan: 0.25,
    },
    {
      id: 'b3-flip',
      kind: 'quote',
      sound: 'marker_sweep',
      text: '改问喝过什么',
      worldX: f3.x + 56,
      worldY: f3.y + 306,
      localX: 56,
      localY: 306,
      size: 58,
      startFrame: m.mBlanksFlip - 4,
      endFrame: m.mBlanksFlip + 16,
      toFrame: m.b3.to - 4,
      pan: 0.22,
    },
    {
      id: 'b4-delivery',
      kind: 'typewriter',
      sound: 'typewriter_clack',
      text: '远距专车送水',
      worldX: f4.x + 36,
      worldY: f4.y + 72,
      localX: 36,
      localY: 72,
      size: 46,
      startFrame: m.mFarLady + 50,
      endFrame: m.mFarLady + 74,
      toFrame: m.b4.to - 5,
      pan: 0.32,
    },
    {
      id: 'b4-handle',
      kind: 'typewriter',
      sound: 'typewriter_clack',
      text: '拆下宽街泵柄',
      worldX: f4.x + 36,
      worldY: f4.y + 186,
      localX: 36,
      localY: 186,
      size: 46,
      startFrame: m.mHandleRemoved - 6,
      endFrame: m.mHandleRemoved + 16,
      toFrame: m.b4.to - 5,
      pan: 0.32,
    },
    {
      id: 'b4-decline',
      kind: 'quote',
      sound: 'marker_sweep',
      text: '病例已先回落',
      worldX: f4.x + 36,
      worldY: f4.y + 308,
      localX: 36,
      localY: 308,
      size: 52,
      startFrame: m.mAlreadyFalling - 28,
      endFrame: m.mAlreadyFalling - 10,
      toFrame: m.b4.to - 4,
      pan: 0.32,
    },
    {
      id: 'b5-method',
      kind: 'typewriter',
      sound: 'typewriter_clack',
      text: '地图定位·访问查源',
      worldX: S5.verdict.x + 48,
      worldY: S5.verdict.y + 42,
      localX: 48,
      localY: 42,
      size: 46,
      startFrame: m.mMapPoints + 16,
      endFrame: m.mMapPoints + 40,
      toFrame: m.b5.to,
      pan: 0.0,
    },
    {
      id: 'b5-verdict',
      kind: 'quote',
      sound: 'marker_sweep',
      text: '被污染的井水',
      worldX: S5.verdict.x + 48,
      worldY: S5.verdict.y + 132,
      localX: 48,
      localY: 132,
      size: 62,
      startFrame: m.mPollutedWell - 28,
      endFrame: m.mPollutedWell - 8,
      toFrame: m.b5.to,
      pan: 0.0,
    },
  ];
}

function buildManifest({manifest, time, width, height}: BuildManifestContext) {
  const m = getMarks(time);
  const camKeys = buildCameraKeys(time);
  const specs = buildTextSpecs(m);

  emitDossierMoveEvents(manifest, [
    {type: 'folder_open', frame: 10, pan: 0.2},
    {type: 'pin_tack', frame: m.mBreweryBlank - 2, pan: -0.3},
    {type: 'yarn_pull', frame: m.mAir - 10, pan: 0.0},
    {type: 'pin_tack', frame: m.mAir + 18, pan: 0.25},
    {type: 'pin_tack', frame: m.mRedDots, pan: -0.2},
    {type: 'folder_open', frame: m.mBroadSt - 10, pan: 0.35},
    {type: 'yarn_pull', frame: m.mPublicPump, pan: 0.1},
    {type: 'folder_open', frame: m.b3.from + 14, pan: 0.22},
    {type: 'pin_tack', frame: m.mBreweryWorkers + 4, pan: -0.35},
    {type: 'yarn_pull', frame: m.mSmallBeer + 4, pan: -0.05},
    {type: 'pin_tack', frame: m.mWorkhouse, pan: -0.35},
    {type: 'yarn_pull', frame: m.mWorkhouse + 12, pan: -0.05},
    {type: 'folder_open', frame: m.b4.from + 12, pan: 0.32},
    {type: 'pin_tack', frame: m.mFarLady, pan: -0.25},
    {type: 'yarn_pull', frame: m.mDelivered - 34, pan: 0.0},
    {type: 'pin_tack', frame: m.mHandleRemoved + 2, pan: -0.15},
    {type: 'pin_tack', frame: m.mMapPoints + 8, pan: -0.35},
    {type: 'yarn_pull', frame: m.mInterviews + 6, pan: -0.15},
    {type: 'yarn_pull', frame: m.mNearAndFar + 6, pan: 0.15},
    {type: 'pin_tack', frame: m.mPollutedWell, pan: 0.0},
  ]);

  for (const s of specs) {
    const estW = textWidthEstimate(s.text, s.size);
    const estH = Math.ceil(s.size * 1.32);
    const box = projectSpanBox(
      [s.worldX, s.worldY, s.worldX + estW, s.worldY + estH],
      camKeys,
      s.endFrame,
      s.toFrame,
      width,
      height,
    );
    emitDossierTextEvents(manifest, {
      id: s.id,
      text: s.text,
      fontSize: s.size,
      fromFrame: s.startFrame,
      writeEndFrame: s.endFrame,
      toFrame: s.toFrame,
      box,
      sound: s.sound,
      pan: s.pan,
    });
  }
}

const DEATH_CLUSTERS = [
  {x: 315, y: 270, count: 6, delay: 0},
  {x: 375, y: 252, count: 9, delay: 4},
  {x: 425, y: 295, count: 12, delay: 8},
  {x: 485, y: 268, count: 14, delay: 12},
  {x: 530, y: 310, count: 11, delay: 15},
  {x: 458, y: 342, count: 10, delay: 19},
  {x: 360, y: 356, count: 7, delay: 22},
  {x: 275, y: 340, count: 5, delay: 25},
  {x: 580, y: 238, count: 6, delay: 28},
  {x: 510, y: 196, count: 7, delay: 31},
  {x: 412, y: 195, count: 6, delay: 34},
  {x: 326, y: 196, count: 4, delay: 37},
  {x: 562, y: 392, count: 5, delay: 40},
  {x: 448, y: 424, count: 6, delay: 43},
  {x: 346, y: 435, count: 4, delay: 46},
];

const SohoDeathMapOverlay: React.FC<{
  frame: number;
  startFrame: number;
  highlightBreweryFrame: number;
  redModeFrame: number;
  pumpRevealFrame: number;
}> = ({frame, startFrame, highlightBreweryFrame, redModeFrame, pumpRevealFrame}) => {
  const redMix = easeInOutCubic(seg(frame, redModeFrame, redModeFrame + 24));
  const breweryP = easeOutCubic(seg(frame, highlightBreweryFrame, highlightBreweryFrame + 24));
  const pumpP = easeOutCubic(seg(frame, pumpRevealFrame, pumpRevealFrame + 26));
  const pulse = 1 + 0.12 * Math.sin(frame * 0.24);

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1000 600"
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
      style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
    >
      {/* Lion Brewery empty void block */}
      <g opacity={0.35 + 0.65 * breweryP}>
        <rect
          x={608}
          y={284}
          width={148}
          height={104}
          rx={4}
          fill="#f6efdd"
          fillOpacity={0.92}
          stroke={breweryP > 0.05 ? C.thread : '#74634c'}
          strokeWidth={4 + 3 * breweryP}
          strokeDasharray={breweryP > 0.5 ? '14 8' : 'none'}
        />
        <rect x={626} y={302} width={112} height={68} fill="none" stroke="#a69478" strokeWidth={2} />
        <circle cx={682} cy={336} r={16} fill="none" stroke="#2c6f8a" strokeWidth={3.5} />
        <circle cx={682} cy={336} r={5} fill="#2c6f8a" />
      </g>

      {/* Stacked death bars / crimson tracking dots along Soho streets */}
      {DEATH_CLUSTERS.map((c, idx) => {
        const p = easeOutCubic(seg(frame, startFrame + c.delay, startFrame + c.delay + 18));
        if (p <= 0) return null;
        return (
          <g key={idx}>
            {Array.from({length: c.count}, (_, k) => {
              const barP = clamp01(p * c.count - k);
              if (barP <= 0) return null;
              const angle = (idx % 2 === 0 ? -1 : 1) * 0.14;
              const bx = c.x + Math.cos(angle) * (k * 9);
              const by = c.y - k * 8.5;
              return (
                <g key={k} opacity={barP}>
                  <rect
                    x={bx - 7}
                    y={by - 3}
                    width={14}
                    height={5}
                    fill={C.ink}
                    opacity={1 - redMix * 0.65}
                  />
                  {redMix > 0.02 && (
                    <circle
                      cx={bx}
                      cy={by}
                      r={4.2 + redMix * 2.2}
                      fill={C.thread}
                      opacity={redMix * 0.92}
                    />
                  )}
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Concentric distance rings around Broad Street Pump */}
      {pumpP > 0.01 && (
        <g opacity={pumpP}>
          {[68, 128, 192].map((r, i) => (
            <circle
              key={r}
              cx={468}
              cy={296}
              r={r * pumpP}
              fill="none"
              stroke={C.thread}
              strokeWidth={i === 0 ? 3.5 : 2}
              strokeDasharray={i === 0 ? 'none' : '10 8'}
              opacity={0.78 - i * 0.2}
            />
          ))}
          <circle
            cx={468}
            cy={296}
            r={18 * pulse}
            fill={C.thread}
            stroke={C.sheet}
            strokeWidth={4}
          />
          <circle cx={468} cy={296} r={6} fill={C.sheet} />
        </g>
      )}
    </svg>
  );
};

const MiasmaVsWellDiagram: React.FC<{frame: number; airFrame: number; snowFrame: number}> = ({
  frame,
  airFrame,
  snowFrame,
}) => {
  const drift = Math.sin(frame * 0.09) * 14;
  const questionP = easeOutCubic(seg(frame, airFrame, airFrame + 22));
  const stampP = easeOutCubic(seg(frame, snowFrame, snowFrame + 20));
  return (
    <div
      style={{
        position: 'absolute',
        left: 44,
        right: 44,
        bottom: 38,
        height: 280,
        border: '2px solid #b8a586',
        background: '#efe5ce',
        padding: 16,
        boxSizing: 'border-box',
      }}
    >
      <svg aria-hidden="true" viewBox="0 0 680 240" width="100%" height="100%">
        {/* Street block vs Brewery block */}
        <rect x={28} y={132} width={220} height={82} fill="#d7c5a3" stroke={C.ink} strokeWidth={2.5} />
        <rect x={410} y={132} width={220} height={82} fill="#f7f1e3" stroke={C.thread} strokeWidth={3} strokeDasharray="8 6" />
        {/* Red dots on street side */}
        {[58, 92, 124, 158, 192, 218].map((cx, i) => (
          <circle key={cx} cx={cx} cy={173 + (i % 2) * 14 - 7} r={8} fill={C.thread} />
        ))}
        {/* Drifting miasma cloud crossing both */}
        <g transform={`translate(${drift.toFixed(1)} 0)`} opacity={0.78}>
          <path
            d="M40 72 Q150 28 280 68 T540 58 T645 78"
            fill="none"
            stroke="#6d7c59"
            strokeWidth={18}
            strokeLinecap="round"
            opacity={0.42}
          />
          <path
            d="M55 96 Q190 66 340 94 T625 90"
            fill="none"
            stroke="#6d7c59"
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray="16 12"
            opacity={0.62}
          />
        </g>
        {/* Question mark strike on miasma */}
        {questionP > 0.01 && (
          <g transform={`translate(330 74) scale(${(0.7 + 0.3 * questionP).toFixed(3)})`} opacity={questionP}>
            <circle r={34} fill={C.sheet} stroke={C.thread} strokeWidth={5} />
            <path d="M-12 -10 C-12 -22 12 -22 12 -8 C12 2 0 4 0 12" fill="none" stroke={C.thread} strokeWidth={5.5} strokeLinecap="round" />
            <circle cx={0} cy={22} r={3.5} fill={C.thread} />
          </g>
        )}
        {/* Brass magnifier reticle on brewery side */}
        {stampP > 0.01 && (
          <g transform={`translate(520 172) scale(${stampP.toFixed(3)})`} opacity={stampP}>
            <circle r={32} fill="none" stroke={C.brass} strokeWidth={6} />
            <circle r={24} fill="none" stroke="#2c6f8a" strokeWidth={2.5} />
            <line x1={23} y1={23} x2={44} y2={44} stroke={C.brass} strokeWidth={7} strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
};

const PumpSchematicCard: React.FC<{frame: number; startFrame: number}> = ({frame, startFrame}) => {
  const p = easeOutCubic(seg(frame, startFrame, startFrame + 28));
  const leverAngle = -14 + Math.sin(frame * 0.16) * 16 * p;
  return (
    <div style={{position: 'absolute', left: 38, right: 38, bottom: 26, height: 186}}>
      <svg aria-hidden="true" viewBox="0 0 640 180" width="100%" height="100%">
        <rect x={8} y={8} width={624} height={164} fill="#efe4cc" stroke="#9e8767" strokeWidth={2} />
        {/* Cast-iron pump column */}
        <rect x={120} y={32} width={38} height={116} rx={6} fill={C.ink} />
        <rect x={106} y={138} width={66} height={18} fill="#4c3e32" />
        <path d="M158 66 L206 76 L200 94 L158 84 Z" fill="#4c3e32" />
        {/* Animated water stream */}
        {p > 0.2 && (
          <path
            d={`M204 92 Q212 ${118 + Math.sin(frame * 0.4) * 6} 206 150`}
            fill="none"
            stroke="#2a7b9b"
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray="10 6"
            strokeDashoffset={-frame * 2.5}
          />
        )}
        {/* Animated handle */}
        <g transform={`translate(120 62) rotate(${leverAngle.toFixed(1)})`}>
          <path d="M0 0 L-76 -18 L-84 -6 L0 12 Z" fill={C.thread} stroke={C.ink} strokeWidth={2} />
          <circle cx={-80} cy={-12} r={8} fill={C.brass} />
        </g>
        {/* Neighboring trip arrows converging on pump */}
        {[0, 1, 2, 3].map((i) => {
          const y = 36 + i * 34;
          const x = 300 + i * 24;
          const dash = -frame * 1.8 - i * 18;
          return (
            <g key={i} opacity={p}>
              <line x1={590} y1={y} x2={252} y2={88} stroke={C.thread} strokeWidth={3} strokeDasharray="12 8" strokeDashoffset={dash} />
              <circle cx={x + 190} cy={y + (88 - y) * 0.35} r={7} fill={C.thread} />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const WellExceptionPlate: React.FC<{
  frame: number;
  revealFrame: number;
  kind: 'brewery' | 'workhouse';
}> = ({frame, revealFrame, kind}) => {
  const p = easeOutCubic(seg(frame, revealFrame, revealFrame + 26));
  const waterRipple = Math.sin(frame * 0.2) * 4;
  return (
    <div style={{position: 'absolute', inset: 0, background: '#f3ebd7', padding: 20, boxSizing: 'border-box'}}>
      <svg aria-hidden="true" viewBox="0 0 580 300" width="100%" height="100%">
        {/* Building cutaway */}
        <rect x={24} y={32} width={250} height={154} fill="#dfd0b2" stroke={C.ink} strokeWidth={3} />
        <polygon points="14,34 149,-2 284,34" fill="#8b6b4c" stroke={C.ink} strokeWidth={2.5} />
        {kind === 'brewery' ? (
          <g>
            {/* Wooden ale barrels */}
            {[72, 134, 196].map((bx, i) => (
              <g key={bx} opacity={clamp01(p * 2 - i * 0.25)}>
                <ellipse cx={bx} cy={132} rx={22} ry={34} fill="#b87b3b" stroke={C.ink} strokeWidth={2.5} />
                <line x1={bx - 21} y1={120} x2={bx + 21} y2={120} stroke={C.ink} strokeWidth={3} />
                <line x1={bx - 21} y1={144} x2={bx + 21} y2={144} stroke={C.ink} strokeWidth={3} />
              </g>
            ))}
          </g>
        ) : (
          <g>
            {/* Courtyard arches */}
            {[56, 122, 188].map((wx, i) => (
              <rect
                key={wx}
                x={wx}
                y={74}
                width={42}
                height={78}
                rx={21}
                fill="#b8a68a"
                stroke={C.ink}
                strokeWidth={2.5}
                opacity={clamp01(p * 2 - i * 0.2)}
              />
            ))}
          </g>
        )}

        {/* Private deep clean well shaft */}
        <g transform="translate(335 28)">
          <rect x={44} y={24} width={74} height={216} fill="#6b5c4c" stroke={C.ink} strokeWidth={3} />
          <rect
            x={52}
            y={144 - p * 38}
            width={58}
            height={90 + p * 38}
            fill="#2d86a8"
            opacity={0.86}
          />
          <path
            d={`M52 ${144 - p * 38} Q81 ${136 - p * 38 + waterRipple} 110 ${144 - p * 38}`}
            fill="none"
            stroke="#c5f0ff"
            strokeWidth={4}
          />
          {/* Clean checkmark seal */}
          <g transform={`translate(166 126) scale(${(0.6 + 0.4 * p).toFixed(3)})`} opacity={p}>
            <circle r={42} fill="#e6f2ec" stroke="#237a57" strokeWidth={5} />
            <path d="M-18 2 L-5 16 L20 -14" fill="none" stroke="#237a57" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>

        {/* Zero/near-zero case bar */}
        <rect x={24} y={216} width={250} height={38} fill="#e6d9be" stroke="#9b886c" strokeWidth={2} />
        <rect
          x={28}
          y={220}
          width={Math.max(8, (kind === 'brewery' ? 14 : 36) * p)}
          height={30}
          fill="#237a57"
        />
      </svg>
    </div>
  );
};

const GreaterLondonRoutePlate: React.FC<{frame: number; startFrame: number; deliverFrame: number}> = ({
  frame,
  startFrame,
  deliverFrame,
}) => {
  const routeP = easeInOutCubic(seg(frame, startFrame, deliverFrame));
  const cartX = 168 + (852 - 168) * routeP;
  const cartY = 236 + (96 - 236) * routeP - Math.sin(routeP * Math.PI) * 58;
  return (
    <div style={{position: 'absolute', inset: 0, background: '#dfd1b6'}}>
      <svg aria-hidden="true" viewBox="0 0 1040 340" width="100%" height="100%">
        {/* Contour & Thames river curve */}
        <path d="M-20 290 Q240 245 480 286 T1060 260" fill="none" stroke="#7d98a1" strokeWidth={24} opacity={0.55} />
        {[40, 100, 160, 220].map((y) => (
          <path key={y} d={`M0 ${y} Q320 ${y - 22} 660 ${y + 18} T1040 ${y - 10}`} fill="none" stroke="#998b6d" strokeWidth={1.6} opacity={0.4} />
        ))}
        {/* Soho dense red cluster on left */}
        <circle cx={168} cy={236} r={52} fill={C.thread} fillOpacity={0.14} stroke={C.thread} strokeWidth={2.5} strokeDasharray="8 6" />
        {[[-18, -12], [14, -18], [-12, 16], [18, 12], [0, -24], [-24, 2]].map(([dx, dy], i) => (
          <circle key={i} cx={168 + dx} cy={236 + dy} r={5.5} fill={C.thread} />
        ))}
        <circle cx={168} cy={236} r={11} fill={C.thread} stroke={C.sheet} strokeWidth={3} />

        {/* 5 km distance dashed arc to Hampstead */}
        <path
          d="M168 236 Q510 50 852 96"
          fill="none"
          stroke={C.ink}
          strokeWidth={3}
          strokeDasharray="10 8"
          opacity={0.45}
        />
        <path
          d="M168 236 Q510 50 852 96"
          fill="none"
          stroke={C.thread}
          strokeWidth={6}
          pathLength={1}
          strokeDasharray={`${routeP} 2`}
        />

        {/* Animated water cart / bottle icon traveling along arc */}
        {routeP > 0.02 && (
          <g transform={`translate(${cartX.toFixed(1)} ${cartY.toFixed(1)})`}>
            <circle r={20} fill={C.sheet} stroke={C.thread} strokeWidth={3.5} />
            <rect x={-7} y={-9} width={14} height={18} rx={3} fill="#2d86a8" />
            <rect x={-4} y={-13} width={8} height={5} fill={C.ink} />
          </g>
        )}

        {/* Hampstead remote residence pin */}
        <g transform="translate(852 96)">
          <circle r={22} fill="none" stroke={C.thread} strokeWidth={3} opacity={0.75} />
          <circle r={11} fill={C.thread} stroke={C.sheet} strokeWidth={3} />
          <rect x={-44} y={24} width={88} height={28} rx={4} fill={C.sheet} stroke={C.ink} strokeWidth={2} />
          <line x1={-28} y1={38} x2={28} y2={38} stroke={C.thread} strokeWidth={4} />
        </g>
      </svg>
    </div>
  );
};

const EPIDEMIC_BARS = [4, 14, 56, 143, 128, 86, 62, 48, 34, 24, 19, 14, 11, 8, 6];

const EpidemicCurvePlate: React.FC<{frame: number; startFrame: number; handleFrame: number; declineFrame: number}> = ({
  frame,
  startFrame,
  handleFrame,
  declineFrame,
}) => {
  const barsP = easeOutCubic(seg(frame, startFrame, startFrame + 48));
  const cutP = easeOutCubic(seg(frame, handleFrame, handleFrame + 22));
  const trendP = easeOutCubic(seg(frame, declineFrame, declineFrame + 24));
  const handleX = 82 + 9 * 60;
  return (
    <div style={{position: 'absolute', inset: 0, background: '#f4ecd8', padding: 14, boxSizing: 'border-box'}}>
      <svg aria-hidden="true" viewBox="0 0 1020 290" width="100%" height="100%">
        {/* Grid lines */}
        {[50, 110, 170, 230].map((y) => (
          <line key={y} x1={48} y1={y} x2={980} y2={y} stroke="#c8b89b" strokeWidth={1.5} />
        ))}
        <line x1={48} y1={250} x2={980} y2={250} stroke={C.ink} strokeWidth={3} />
        {/* Daily bars */}
        {EPIDEMIC_BARS.map((val, i) => {
          const localP = clamp01(barsP * 2.2 - i * 0.08);
          const h = (val / 150) * 192 * localP;
          const x = 64 + i * 60;
          const afterHandle = i >= 9;
          return (
            <rect
              key={i}
              x={x}
              y={250 - h}
              width={40}
              height={h}
              fill={afterHandle ? '#8e7d69' : i === 3 ? C.thread : '#b6433c'}
              stroke={C.ink}
              strokeWidth={1.5}
            />
          );
        })}

        {/* Descending slope highlight BEFORE Sep 8 */}
        {trendP > 0.01 && (
          <g opacity={trendP}>
            <path
              d="M264 56 L588 212"
              fill="none"
              stroke="#d97706"
              strokeWidth={8}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${trendP} 2`}
            />
            <polygon points="596,216 566,218 578,194" fill="#d97706" />
          </g>
        )}

        {/* Sep 8 Pump handle removal vertical line */}
        {cutP > 0.01 && (
          <g opacity={cutP}>
            <line
              x1={handleX}
              y1={20}
              x2={handleX}
              y2={20 + 232 * cutP}
              stroke={C.thread}
              strokeWidth={5}
              strokeDasharray="10 6"
            />
            <circle cx={handleX} cy={36} r={16} fill={C.thread} stroke={C.sheet} strokeWidth={3} />
            <line x1={handleX - 7} y1={29} x2={handleX + 7} y2={43} stroke={C.sheet} strokeWidth={3.5} />
            <line x1={handleX + 7} y1={29} x2={handleX - 7} y2={43} stroke={C.sheet} strokeWidth={3.5} />
          </g>
        )}
      </svg>
    </div>
  );
};

const ContaminatedWellPlate: React.FC<{frame: number; startFrame: number; revealFrame: number}> = ({
  frame,
  startFrame,
  revealFrame,
}) => {
  const p = easeOutCubic(seg(frame, startFrame, startFrame + 32));
  const seepP = easeInOutCubic(seg(frame, revealFrame - 30, revealFrame + 16));
  const wave = Math.sin(frame * 0.22) * 5;
  return (
    <div style={{position: 'absolute', inset: 0, background: '#ebe0c8'}}>
      <svg aria-hidden="true" viewBox="0 0 650 370" width="100%" height="100%">
        {/* Ground strata */}
        <rect x={0} y={108} width={650} height={262} fill="#876d50" />
        <rect x={0} y={108} width={650} height={26} fill="#67553f" />
        <rect x={0} y={0} width={650} height={108} fill="#dfd2b4" />

        {/* Pump head above ground */}
        <rect x={302} y={24} width={44} height={84} rx={6} fill={C.ink} />
        <path d="M346 48 L394 58 L388 74 L346 66 Z" fill="#4c3e32" />
        <path d="M302 44 L236 28 L230 42 L302 58 Z" fill={C.thread} />

        {/* Brick well shaft */}
        <rect x={282} y={108} width={84} height={240} fill="#4b3f35" stroke={C.ink} strokeWidth={4} />
        <rect x={294} y={196} width={60} height={148} fill={seepP > 0.3 ? '#8c3b36' : '#2d86a8'} />
        <path
          d={`M294 196 Q324 ${188 + wave} 354 196`}
          fill="none"
          stroke={seepP > 0.3 ? '#f3b2a9' : '#bceeff'}
          strokeWidth={4}
        />

        {/* Adjacent leaking cesspool on left */}
        <rect x={68} y={142} width={132} height={116} rx={8} fill="#4f3729" stroke={C.ink} strokeWidth={4} />
        <rect x={78} y={182} width={112} height={68} fill="#7d2e28" opacity={0.85} />

        {/* Seepage arrows penetrating masonry into the well */}
        {seepP > 0.02 && (
          <g opacity={seepP}>
            {[196, 220, 244].map((y, i) => (
              <path
                key={y}
                d={`M196 ${y} Q242 ${y + 8 + i * 3} 292 ${y + 18}`}
                fill="none"
                stroke={C.thread}
                strokeWidth={7}
                strokeDasharray="12 8"
                strokeDashoffset={-frame * 2.2 - i * 14}
              />
            ))}
          </g>
        )}

        {/* Expanding target pulse on well */}
        <circle
          cx={324}
          cy={248}
          r={48 + 18 * p + Math.sin(frame * 0.2) * 6}
          fill="none"
          stroke={C.thread}
          strokeWidth={4}
          opacity={0.75 * seepP}
        />
      </svg>
    </div>
  );
};

const ArchiveDossierFilm: React.FC = () => {
  const {frame, time} = useFilm();
  const m = getMarks(time);
  const camKeys = buildCameraKeys(time);
  const cam = cameraAt(frame, camKeys);
  const specs = buildTextSpecs(m);

  const s1MapCam = cameraAt(frame, [
    {frame: m.b1.from, cx: 500, cy: 300, zoom: 1.0},
    {frame: m.mBreweryBlank, cx: 530, cy: 305, zoom: 1.12, ease: 'inOutCubic'},
    {frame: m.b1.to, cx: 560, cy: 318, zoom: 1.18, ease: 'inOutCubic'},
  ]);

  const s2MapCam = cameraAt(frame, [
    {frame: m.b2.from, cx: 470, cy: 295, zoom: 1.04},
    {frame: m.mBlackBars, cx: 468, cy: 296, zoom: 1.24, ease: 'inOutCubic'},
    {frame: m.mBroadSt, cx: 468, cy: 296, zoom: 1.42, ease: 'inOutCubic'},
    {frame: m.b2.to, cx: 468, cy: 296, zoom: 1.36, ease: 'inOutCubic'},
  ]);

  const links: DossierLink[] = [
    // B01: Map brewery void -> Folder finding
    {
      startFrame: m.mAir - 10,
      endFrame: m.mAir + 18,
      from: {x: S1.map.x + S1.map.width * 0.72, y: S1.map.y + S1.map.height * 0.56},
      to: {x: S1.folder.x + S1.folder.width * 0.08, y: S1.folder.y + S1.folder.height * 0.22},
      slack: 58,
    },
    // B02: Broad St pump -> Folder pump card
    {
      startFrame: m.mPublicPump,
      endFrame: m.mPublicPump + 26,
      from: {x: S2.map.x + S2.map.width * 0.52, y: S2.map.y + S2.map.height * 0.52},
      to: {x: S2.folder.x + S2.folder.width * 0.08, y: S2.folder.y + S2.folder.height * 0.25},
      slack: 50,
    },
    // B03: Brewery & Workhouse exceptions -> Hypothesis flip folder
    {
      startFrame: m.mSmallBeer + 4,
      endFrame: m.mSmallBeer + 28,
      from: {x: S3.brewery.x + S3.brewery.width * 0.92, y: S3.brewery.y + S3.brewery.height * 0.45},
      to: {x: S3.folder.x + S3.folder.width * 0.07, y: S3.folder.y + S3.folder.height * 0.24},
      slack: 46,
    },
    {
      startFrame: m.mWorkhouse + 12,
      endFrame: m.mWorkhouse + 36,
      from: {x: S3.workhouse.x + S3.workhouse.width * 0.92, y: S3.workhouse.y + S3.workhouse.height * 0.5},
      to: {x: S3.folder.x + S3.folder.width * 0.07, y: S3.folder.y + S3.folder.height * 0.42},
      slack: 46,
    },
    // B04: Greater London remote pin -> Witness log folder
    {
      startFrame: m.mDelivered - 34,
      endFrame: m.mDelivered - 4,
      from: {x: S4.route.x + S4.route.width * 0.82, y: S4.route.y + S4.route.height * 0.34},
      to: {x: S4.folder.x + S4.folder.width * 0.08, y: S4.folder.y + S4.folder.height * 0.24},
      slack: 44,
    },
    // B05: Three converging synthesis threads -> Central contaminated well
    {
      startFrame: m.mMapPoints + 8,
      endFrame: m.mMapPoints + 34,
      from: {x: S5.leftTop.x + S5.leftTop.width * 0.94, y: S5.leftTop.y + S5.leftTop.height * 0.54},
      to: {x: S5.well.x + S5.well.width * 0.22, y: S5.well.y + S5.well.height * 0.56},
      slack: 42,
    },
    {
      startFrame: m.mInterviews + 6,
      endFrame: m.mInterviews + 34,
      from: {x: S5.leftBot.x + S5.leftBot.width * 0.94, y: S5.leftBot.y + S5.leftBot.height * 0.38},
      to: {x: S5.well.x + S5.well.width * 0.38, y: S5.well.y + S5.well.height * 0.68},
      slack: 42,
    },
    {
      startFrame: m.mNearAndFar + 6,
      endFrame: m.mNearAndFar + 34,
      from: {x: S5.rightTop.x + S5.rightTop.width * 0.06, y: S5.rightTop.y + S5.rightTop.height * 0.54},
      to: {x: S5.well.x + S5.well.width * 0.78, y: S5.well.y + S5.well.height * 0.56},
      slack: 42,
    },
  ];

  const byId = (id: string) => specs.find((s) => s.id === id)!;
  const b1Blank = byId('b1-blank');
  const b1Year = byId('b1-year');
  const b2Legend = byId('b2-legend');
  const b2Pump = byId('b2-pump');
  const b3Brewery = byId('b3-brewery');
  const b3Workhouse = byId('b3-workhouse');
  const b3Flip = byId('b3-flip');
  const b4Delivery = byId('b4-delivery');
  const b4Handle = byId('b4-handle');
  const b4Decline = byId('b4-decline');
  const b5Method = byId('b5-method');
  const b5Verdict = byId('b5-verdict');

  const strikeP = easeInOutCubic(seg(frame, m.mBlanksFlip - 10, m.mBlanksFlip + 12));

  return (
    <>
      <DossierCorkStage cam={cam} timecodeOffsetFrames={1854 * 30}>
        {/* STATION 1 (B01): Soho Map + Case File 1854 */}
        <EvidencePlate {...S1.map} tilt={-1.1} attachment="clip">
          <EvidenceMap camera={s1MapCam} marks={[{x: 468, y: 296}]} />
          <SohoDeathMapOverlay
            frame={frame}
            startFrame={20}
            highlightBreweryFrame={m.mBreweryBlank}
            redModeFrame={24}
            pumpRevealFrame={m.mYear1854}
          />
        </EvidencePlate>

        <ManilaFolderOpen
          {...S1.folder}
          startFrame={10}
          endFrame={42}
          cover={
            <div style={{position: 'absolute', inset: '22% 10%', color: C.ink, fontFamily: FONT_SERIF}}>
              <div style={{fontSize: 44, fontWeight: 700, letterSpacing: 2}}>SOHO · 1854</div>
              <div style={{marginTop: 18, height: 3, width: '65%', background: C.thread}} />
              <div style={{marginTop: 22, fontSize: 32, fontFamily: FONT_MONO, color: C.muted}}>
                CASE FILE NO. 0831
              </div>
            </div>
          }
        >
          <QuoteHighlighter
            text={b1Blank.text}
            x={b1Blank.localX}
            y={b1Blank.localY}
            size={b1Blank.size}
            startFrame={b1Blank.startFrame}
            endFrame={b1Blank.endFrame}
            toFrame={b1Blank.toFrame}
          />
          <TypewriterCaption
            text={b1Year.text}
            x={b1Year.localX}
            y={b1Year.localY}
            size={b1Year.size}
            startFrame={b1Year.startFrame}
            endFrame={b1Year.endFrame}
            toFrame={b1Year.toFrame}
          />
          <MiasmaVsWellDiagram frame={frame} airFrame={m.mAir} snowFrame={m.mSnow} />
        </ManilaFolderOpen>

        {/* STATION 2 (B02): Broad Street Close-Up & Black-Bar to Red-Dot Legend */}
        <EvidencePlate {...S2.map} tilt={0.8} attachment="tape">
          <EvidenceMap camera={s2MapCam} marks={[{x: 468, y: 296}, {x: 425, y: 295}, {x: 530, y: 310}]} />
          <SohoDeathMapOverlay
            frame={frame}
            startFrame={m.mDeaths - 8}
            highlightBreweryFrame={m.b2.to + 100}
            redModeFrame={m.mRedDots}
            pumpRevealFrame={m.mBroadSt}
          />
        </EvidencePlate>

        <EvidencePlate {...S2.legend} tilt={-0.9} attachment="clip">
          <div style={{position: 'absolute', inset: 0, background: C.sheet}}>
            <TypewriterCaption
              text={b2Legend.text}
              x={32}
              y={28}
              size={b2Legend.size}
              startFrame={b2Legend.startFrame}
              endFrame={b2Legend.endFrame}
              toFrame={b2Legend.toFrame}
            />
            {/* Black hash stack -> crimson dot conversion swatch */}
            <svg
              aria-hidden="true"
              viewBox="0 0 680 128"
              style={{position: 'absolute', left: 32, right: 32, bottom: 22, height: 120, width: 'calc(100% - 64px)'}}
            >
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <rect key={k} x={24} y={96 - k * 14} width={44} height={9} fill={C.ink} />
              ))}
              <path d="M128 60 H268" stroke={C.brass} strokeWidth={5} strokeDasharray="10 6" />
              <polygon points="282,60 258,48 258,72" fill={C.brass} />
              {[0, 1, 2, 3, 4, 5].map((k) => {
                const dotP = easeOutCubic(seg(frame, m.mRedDots + k * 3, m.mRedDots + k * 3 + 12));
                return (
                  <circle
                    key={k}
                    cx={336 + k * 46}
                    cy={60}
                    r={14 * dotP}
                    fill={C.thread}
                    stroke={C.sheet}
                    strokeWidth={3}
                  />
                );
              })}
            </svg>
          </div>
        </EvidencePlate>

        <ManilaFolderOpen {...S2.folder} startFrame={m.mBroadSt - 10} endFrame={m.mBroadSt + 18}>
          <QuoteHighlighter
            text={b2Pump.text}
            x={b2Pump.localX}
            y={b2Pump.localY}
            size={b2Pump.size}
            startFrame={b2Pump.startFrame}
            endFrame={b2Pump.endFrame}
            toFrame={b2Pump.toFrame}
          />
          <PumpSchematicCard frame={frame} startFrame={m.mPublicPump} />
        </ManilaFolderOpen>

        {/* STATION 3 (B03): Brewery & Workhouse Exceptions + Hypothesis Flip */}
        <EvidencePlate {...S3.brewery} tilt={-1.2} attachment="clip">
          <WellExceptionPlate frame={frame} revealFrame={m.mBreweryWorkers} kind="brewery" />
        </EvidencePlate>

        <EvidencePlate {...S3.workhouse} tilt={1.1} attachment="tape">
          <WellExceptionPlate frame={frame} revealFrame={m.mWorkhouse} kind="workhouse" />
        </EvidencePlate>

        <ManilaFolderOpen {...S3.folder} startFrame={m.b3.from + 14} endFrame={m.b3.from + 44}>
          <TypewriterCaption
            text={b3Brewery.text}
            x={b3Brewery.localX}
            y={b3Brewery.localY}
            size={b3Brewery.size}
            startFrame={b3Brewery.startFrame}
            endFrame={b3Brewery.endFrame}
            toFrame={b3Brewery.toFrame}
          />
          <TypewriterCaption
            text={b3Workhouse.text}
            x={b3Workhouse.localX}
            y={b3Workhouse.localY}
            size={b3Workhouse.size}
            startFrame={b3Workhouse.startFrame}
            endFrame={b3Workhouse.endFrame}
            toFrame={b3Workhouse.toFrame}
          />
          {/* Crossed-out old hypothesis bar -> Highlighted new hypothesis */}
          <div
            style={{
              position: 'absolute',
              left: 56,
              top: 432,
              right: 56,
              height: 152,
              borderTop: '2px dashed #9d8b70',
              paddingTop: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{position: 'relative', fontSize: 44, fontFamily: FONT_SERIF, color: C.muted, fontWeight: 700}}>
              旧假设：住在哪里
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: -6,
                  top: '48%',
                  height: 6,
                  width: `${Math.round(strikeP * 106)}%`,
                  background: C.thread,
                  transform: 'rotate(-2deg)',
                }}
              />
            </div>
            <div
              style={{
                padding: '10px 24px',
                border: `3px solid ${C.thread}`,
                color: C.thread,
                fontFamily: FONT_MONO,
                fontSize: 40,
                fontWeight: 700,
                opacity: easeOutCubic(seg(frame, m.mDrankWhat - 8, m.mDrankWhat + 12)),
              }}
            >
              WATER SOURCE
            </div>
          </div>
          <QuoteHighlighter
            text={b3Flip.text}
            x={b3Flip.localX}
            y={b3Flip.localY}
            size={b3Flip.size}
            startFrame={b3Flip.startFrame}
            endFrame={b3Flip.endFrame}
            toFrame={b3Flip.toFrame}
          />
        </ManilaFolderOpen>

        {/* STATION 4 (B04): Greater London Outlier & Epidemic Decline Curve */}
        <EvidencePlate {...S4.route} tilt={-0.7} attachment="clip">
          <GreaterLondonRoutePlate frame={frame} startFrame={m.mFarLady} deliverFrame={m.mDelivered} />
        </EvidencePlate>

        <EvidencePlate {...S4.curve} tilt={0.8} attachment="tape">
          <EpidemicCurvePlate
            frame={frame}
            startFrame={m.b4.from + 40}
            handleFrame={m.mHandleRemoved}
            declineFrame={m.mAlreadyFalling}
          />
        </EvidencePlate>

        <ManilaFolderOpen {...S4.folder} startFrame={m.b4.from + 12} endFrame={m.b4.from + 40}>
          <TypewriterCaption
            text={b4Delivery.text}
            x={b4Delivery.localX}
            y={b4Delivery.localY}
            size={b4Delivery.size}
            startFrame={b4Delivery.startFrame}
            endFrame={b4Delivery.endFrame}
            toFrame={b4Delivery.toFrame}
          />
          <TypewriterCaption
            text={b4Handle.text}
            x={b4Handle.localX}
            y={b4Handle.localY}
            size={b4Handle.size}
            startFrame={b4Handle.startFrame}
            endFrame={b4Handle.endFrame}
            toFrame={b4Handle.toFrame}
          />
          <QuoteHighlighter
            text={b4Decline.text}
            x={b4Decline.localX}
            y={b4Decline.localY}
            size={b4Decline.size}
            startFrame={b4Decline.startFrame}
            endFrame={b4Decline.endFrame}
            toFrame={b4Decline.toFrame}
          />
          {/* Date stamp strip */}
          <div
            style={{
              position: 'absolute',
              left: 36,
              right: 36,
              bottom: 42,
              padding: '16px 20px',
              background: '#ebe0c6',
              border: `2px solid ${C.brass}`,
              fontFamily: FONT_MONO,
              fontSize: 34,
              color: C.ink,
              fontWeight: 700,
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span>SEP 08, 1854</span>
            <span style={{color: C.thread}}>HANDLE OFF</span>
          </div>
        </ManilaFolderOpen>

        {/* STATION 5 (B05): Master Convergence Board -> Contaminated Well */}
        <EvidencePlate {...S5.leftTop} tilt={-1.4} attachment="clip">
          <EvidenceMap camera={{cx: 468, cy: 296, zoom: 1.5}} marks={[{x: 468, y: 296}, {x: 420, y: 270}, {x: 515, y: 318}]} />
        </EvidencePlate>

        <EvidencePlate {...S5.leftBot} tilt={1.1} attachment="tape">
          <WellExceptionPlate frame={frame} revealFrame={m.b5.from + 20} kind="brewery" />
        </EvidencePlate>

        <EvidencePlate {...S5.rightTop} tilt={1.4} attachment="clip">
          <GreaterLondonRoutePlate frame={frame} startFrame={m.b5.from + 12} deliverFrame={m.mNearAndFar + 30} />
        </EvidencePlate>

        <EvidencePlate {...S5.well} tilt={-0.4} attachment="tape">
          <ContaminatedWellPlate frame={frame} startFrame={m.b5.from + 16} revealFrame={m.mPollutedWell} />
        </EvidencePlate>

        <EvidencePlate {...S5.verdict} tilt={0.3} attachment="clip">
          <div style={{position: 'absolute', inset: 0, background: C.sheet}}>
            <TypewriterCaption
              text={b5Method.text}
              x={34}
              y={28}
              size={b5Method.size}
              startFrame={b5Method.startFrame}
              endFrame={b5Method.endFrame}
              toFrame={b5Method.toFrame}
            />
            <QuoteHighlighter
              text={b5Verdict.text}
              x={34}
              y={118}
              size={b5Verdict.size}
              startFrame={b5Verdict.startFrame}
              endFrame={b5Verdict.endFrame}
              toFrame={b5Verdict.toFrame}
            />
            {/* Case closed crimson seal */}
            <div
              style={{
                position: 'absolute',
                right: 48,
                top: 46,
                padding: '16px 28px',
                border: `5px solid ${C.thread}`,
                color: C.thread,
                fontFamily: FONT_SERIF,
                fontSize: 44,
                fontWeight: 900,
                transform: `rotate(-7deg) scale(${(0.75 + 0.25 * easeOutCubic(seg(frame, m.mPollutedWell - 4, m.mPollutedWell + 12))).toFixed(3)})`,
                opacity: easeOutCubic(seg(frame, m.mPollutedWell - 4, m.mPollutedWell + 12)),
              }}
            >
              水源定案
            </div>
          </div>
        </EvidencePlate>

        {/* Continuous Red Yarn Pinboard spanning all 5 stations */}
        <RedYarnPinboard links={links} />
      </DossierCorkStage>

      <DossierSubtitles
        highlights={[
          {text: '宽街', role: 'B'},
          {text: '公用水泵', role: 'B'},
          {text: '红点', role: 'B'},
          {text: '酒厂', role: 'A'},
          {text: '济贫院', role: 'A'},
          {text: '被污染的井水', role: 'B'},
        ]}
        emphasis={['空白', '喝过什么', '拆下泵柄', '取水习惯']}
      />
    </>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'archive-dossier',
  slug: 'demo-archive-dossier',
  defaultAudioSrc: 'demo-audio/archive-dossier.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: ArchiveDossierFilm,
});
