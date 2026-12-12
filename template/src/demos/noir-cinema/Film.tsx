import React from 'react';
import {
  FONT_MONO,
  FONT_SERIF,
  defineFilm,
  easeInOutCubic,
  easeOutCubic,
  seg,
  springStep,
  SPRING,
  useFilm,
  type BuildManifestContext,
  type ScriptJson,
  type TimeHelper,
  type Timeline,
} from '../../core';
import {
  CinemaViewfinderMarks,
  LetterboxStage,
  MontageCutTransition,
  NOIR_COLORS as C,
  NoirSilhouette,
  NoirStillFrame,
  NoirSubtitles,
  OpticalLensScale,
  SilentIntertitleCard,
  VenetianBlindLight,
  VertigoLensRig,
  emitNoirMoveEvents,
  emitNoirTextEvents,
  noirAperture,
} from '../../styles/noir-cinema';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "希区柯克变焦的视觉诡计：镜头推近同时拉焦为何令人眩晕",
  "title": "镜头里的眩晕机关",
  "mood": "epic",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "用不动的人和后退的房间制造不可能的镜头",
      "visual": "从黑里切出一道人影，走廊尽头退远，人物轮廓贴住同一构图标线。",
      "sourceIds": [],
      "narration": [
        "盯住这个人的肩膀。人没变大，走廊却往后逃。",
        "你的眼睛说他没动，房间却像突然加深了一倍。",
        "这种冲突叫希区柯克变焦。两件事发生在同一镜头。"
      ]
    },
    {
      "id": "B02",
      "intent": "建立摄影机靠近会改变近远比例的直觉",
      "visual": "同一走廊先只移动摄影机，肩线与后门边缘的变化分开计量。",
      "sourceIds": [],
      "narration": [
        "先把焦距固定，只让摄影机沿轨道靠近人。",
        "人很快撑满画面，远处那扇门只放大一点。",
        "因为同样前进一米，对近处距离的改变比例更大。"
      ]
    },
    {
      "id": "B03",
      "intent": "让焦距与机位抵消人物大小的变化",
      "visual": "机位继续向前，同时把镜头变广，人物的近景轮廓与起始位置叠合。",
      "sourceIds": [],
      "narration": [
        "现在重来，向前推车的同时，让镜头焦距变短。",
        "焦距缩短会把整个画面里的物体一起缩小。",
        "两种变化调到刚好抵消，人的肩宽就一直不变。",
        "焦距管取景范围，对焦环管哪一层最清楚。"
      ]
    },
    {
      "id": "B04",
      "intent": "看背景的投影变化并反向演示",
      "visual": "百叶影扫过柱列，切到反向的机位运动，远门随镜头回撤而迫近。",
      "sourceIds": [],
      "narration": [
        "后门离摄影机远，推车带来的放大赶不上焦距缩短。",
        "于是肩膀钉在原处，后门反而越缩越小。",
        "倒过来做，摄影机后撤并拉长焦距，背景就挤过来。"
      ]
    },
    {
      "id": "B05",
      "intent": "用可观察的画面线索收束眩晕原理",
      "visual": "肩线停在原标记，远门跨越第二处标记。光圈收成黑场。",
      "sourceIds": [],
      "narration": [
        "平时你靠近一个人时，预期会看见他变大。",
        "这个镜头把人的大小钉住，却留下环境变化的线索。",
        "下次看到这样的眩晕，先找不动的主体，再看远处。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1742,
  "sentences": [
    {
      "id": "S01",
      "from": 27,
      "to": 110,
      "text": "盯住这个人的肩膀。人没变大，走廊却往后逃。",
      "subs": [
        {
          "from": 27,
          "to": 110,
          "text": "盯住这个人的肩膀。人没变大，走廊却往后逃。",
          "chars": [28, 33, 36, 40, 42, 44, 46, 51, 51, 61, 66, 69, 73, 73, 83, 87, 92, 95, 98, 102, 102]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 119,
      "to": 199,
      "text": "你的眼睛说他没动，房间却像突然加深了一倍。",
      "subs": [
        {
          "from": 119,
          "to": 199,
          "text": "你的眼睛说他没动，房间却像突然加深了一倍。",
          "chars": [119, 124, 127, 131, 135, 138, 141, 144, 144, 155, 161, 165, 171, 174, 177, 180, 185, 189, 191, 194, 194]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 208,
      "to": 314,
      "text": "这种冲突叫希区柯克变焦。两件事发生在同一镜头。",
      "subs": [
        {
          "from": 208,
          "to": 314,
          "text": "这种冲突叫希区柯克变焦。两件事发生在同一镜头。",
          "chars": [209, 213, 216, 221, 228, 240, 245, 250, 254, 258, 262, 262, 274, 278, 283, 287, 291, 295, 298, 301, 304, 307, 307]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S04",
      "from": 352,
      "to": 438,
      "text": "先把焦距固定，只让摄影机沿轨道靠近人。",
      "subs": [
        {
          "from": 352,
          "to": 438,
          "text": "先把焦距固定，只让摄影机沿轨道靠近人。",
          "chars": [354, 358, 362, 366, 370, 374, 374, 384, 390, 392, 395, 400, 405, 414, 420, 423, 428, 431, 431]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 447,
      "to": 530,
      "text": "人很快撑满画面，远处那扇门只放大一点。",
      "subs": [
        {
          "from": 447,
          "to": 530,
          "text": "人很快撑满画面，远处那扇门只放大一点。",
          "chars": [447, 454, 459, 465, 469, 472, 477, 477, 483, 491, 495, 498, 502, 507, 514, 517, 523, 525, 525]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S06",
      "from": 539,
      "to": 636,
      "text": "因为同样前进一米，对近处距离的改变比例更大。",
      "subs": [
        {
          "from": 539,
          "to": 636,
          "text": "因为同样前进一米，对近处距离的改变比例更大。",
          "chars": [539, 544, 546, 551, 555, 561, 565, 568, 568, 575, 582, 586, 592, 596, 599, 602, 606, 611, 622, 625, 630, 630]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S07",
      "from": 661,
      "to": 766,
      "text": "现在重来，向前推车的同时，让镜头焦距变短。",
      "subs": [
        {
          "from": 661,
          "to": 766,
          "text": "现在重来，向前推车的同时，让镜头焦距变短。",
          "chars": [663, 667, 674, 684, 684, 692, 700, 704, 709, 713, 716, 720, 720, 734, 738, 743, 748, 752, 756, 759, 759]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S08",
      "from": 775,
      "to": 856,
      "text": "焦距缩短会把整个画面里的物体一起缩小。",
      "subs": [
        {
          "from": 775,
          "to": 856,
          "text": "焦距缩短会把整个画面里的物体一起缩小。",
          "chars": [776, 780, 784, 788, 794, 803, 807, 810, 813, 817, 820, 823, 825, 828, 833, 842, 846, 849, 849]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S09",
      "from": 865,
      "to": 959,
      "text": "两种变化调到刚好抵消，人的肩宽就一直不变。",
      "subs": [
        {
          "from": 865,
          "to": 959,
          "text": "两种变化调到刚好抵消，人的肩宽就一直不变。",
          "chars": [865, 870, 875, 878, 885, 891, 894, 897, 900, 905, 905, 912, 919, 921, 925, 931, 942, 945, 950, 953, 953]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S10",
      "from": 968,
      "to": 1067,
      "text": "焦距管取景范围，对焦环管哪一层最清楚。",
      "subs": [
        {
          "from": 968,
          "to": 1067,
          "text": "焦距管取景范围，对焦环管哪一层最清楚。",
          "chars": [969, 974, 979, 983, 989, 993, 998, 998, 1012, 1017, 1022, 1027, 1033, 1046, 1049, 1052, 1057, 1060, 1060]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S11",
      "from": 1103,
      "to": 1193,
      "text": "后门离摄影机远，推车带来的放大赶不上焦距缩短。",
      "subs": [
        {
          "from": 1103,
          "to": 1193,
          "text": "后门离摄影机远，推车带来的放大赶不上焦距缩短。",
          "chars": [1104, 1109, 1112, 1117, 1120, 1122, 1127, 1127, 1141, 1146, 1149, 1152, 1156, 1158, 1161, 1165, 1169, 1171, 1175, 1180, 1184, 1187, 1187]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S12",
      "from": 1202,
      "to": 1272,
      "text": "于是肩膀钉在原处，后门反而越缩越小。",
      "subs": [
        {
          "from": 1202,
          "to": 1272,
          "text": "于是肩膀钉在原处，后门反而越缩越小。",
          "chars": [1203, 1206, 1210, 1214, 1217, 1222, 1225, 1229, 1229, 1236, 1243, 1247, 1252, 1254, 1258, 1261, 1265, 1265]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S13",
      "from": 1281,
      "to": 1378,
      "text": "倒过来做，摄影机后撤并拉长焦距，背景就挤过来。",
      "subs": [
        {
          "from": 1281,
          "to": 1378,
          "text": "倒过来做，摄影机后撤并拉长焦距，背景就挤过来。",
          "chars": [1281, 1285, 1289, 1292, 1292, 1305, 1310, 1312, 1317, 1321, 1327, 1330, 1334, 1339, 1343, 1343, 1353, 1358, 1362, 1365, 1369, 1372, 1372]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S14",
      "from": 1403,
      "to": 1485,
      "text": "平时你靠近一个人时，预期会看见他变大。",
      "subs": [
        {
          "from": 1403,
          "to": 1485,
          "text": "平时你靠近一个人时，预期会看见他变大。",
          "chars": [1403, 1409, 1412, 1416, 1420, 1423, 1427, 1429, 1432, 1432, 1449, 1455, 1460, 1463, 1468, 1471, 1475, 1478, 1478]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S15",
      "from": 1494,
      "to": 1584,
      "text": "这个镜头把人的大小钉住，却留下环境变化的线索。",
      "subs": [
        {
          "from": 1494,
          "to": 1584,
          "text": "这个镜头把人的大小钉住，却留下环境变化的线索。",
          "chars": [1494, 1499, 1501, 1505, 1510, 1513, 1517, 1520, 1524, 1529, 1532, 1532, 1541, 1546, 1551, 1554, 1558, 1563, 1567, 1571, 1573, 1577, 1577]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S16",
      "from": 1593,
      "to": 1688,
      "text": "下次看到这样的眩晕，先找不动的主体，再看远处。",
      "subs": [
        {
          "from": 1593,
          "to": 1688,
          "text": "下次看到这样的眩晕，先找不动的主体，再看远处。",
          "chars": [1594, 1600, 1602, 1605, 1608, 1612, 1613, 1615, 1620, 1620, 1636, 1641, 1645, 1649, 1652, 1654, 1659, 1659, 1669, 1673, 1676, 1681, 1681]
        }
      ],
      "beatId": "B05"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "用不动的人和后退的房间制造不可能的镜头",
      "from": 1,
      "to": 339,
      "sentenceStartIdx": 0,
      "sentenceCount": 3
    },
    {
      "id": "B02",
      "intent": "建立摄影机靠近会改变近远比例的直觉",
      "from": 340,
      "to": 648,
      "sentenceStartIdx": 3,
      "sentenceCount": 3
    },
    {
      "id": "B03",
      "intent": "让焦距与机位抵消人物大小的变化",
      "from": 649,
      "to": 1090,
      "sentenceStartIdx": 6,
      "sentenceCount": 4
    },
    {
      "id": "B04",
      "intent": "看背景的投影变化并反向演示",
      "from": 1091,
      "to": 1390,
      "sentenceStartIdx": 10,
      "sentenceCount": 3
    },
    {
      "id": "B05",
      "intent": "用可观察的画面线索收束眩晕原理",
      "from": 1391,
      "to": 1742,
      "sentenceStartIdx": 13,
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

interface NoirMarks {
  b1: ReturnType<TimeHelper['beat']>;
  b2: ReturnType<TimeHelper['beat']>;
  b3: ReturnType<TimeHelper['beat']>;
  b4: ReturnType<TimeHelper['beat']>;
  b5: ReturnType<TimeHelper['beat']>;
  mShoulders: number;
  mSameSize: number;
  mCorridorFlees: number;
  mDoubled: number;
  mHitchcock: number;
  mFixedFocal: number;
  mRailCloser: number;
  mFillFrame: number;
  mFarDoor: number;
  mOneMeter: number;
  mRatioBigger: number;
  mPushCart: number;
  mShorterFocal: number;
  mShrinkAll: number;
  mCancelOut: number;
  mShoulderConst: number;
  mFocalScope: number;
  mFocusRing: number;
  mDoorFar: number;
  mShoulderPinned: number;
  mDoorShrinks: number;
  mReverse: number;
  mPullBack: number;
  mBgCrowds: number;
  mWalkCloser: number;
  mExpectBigger: number;
  mPinPerson: number;
  mEnvCue: number;
  mFindStill: number;
  mLookFar: number;
}

function getMarks(time: TimeHelper): NoirMarks {
  return {
    b1: time.beat('B01'),
    b2: time.beat('B02'),
    b3: time.beat('B03'),
    b4: time.beat('B04'),
    b5: time.beat('B05'),
    mShoulders: time.mark('肩膀', {beatId: 'B01'}),
    mSameSize: time.mark('人没变大', {beatId: 'B01'}),
    mCorridorFlees: time.mark('走廊却往后逃', {beatId: 'B01'}),
    mDoubled: time.mark('加深了一倍', {beatId: 'B01'}),
    mHitchcock: time.mark('希区柯克变焦', {beatId: 'B01'}),
    mFixedFocal: time.mark('焦距固定', {beatId: 'B02'}),
    mRailCloser: time.mark('沿轨道靠近', {beatId: 'B02'}),
    mFillFrame: time.mark('撑满画面', {beatId: 'B02'}),
    mFarDoor: time.mark('远处那扇门', {beatId: 'B02'}),
    mOneMeter: time.mark('前进一米', {beatId: 'B02'}),
    mRatioBigger: time.mark('改变比例更大', {beatId: 'B02'}),
    mPushCart: time.mark('向前推车', {beatId: 'B03'}),
    mShorterFocal: time.mark('焦距变短', {beatId: 'B03'}),
    mShrinkAll: time.mark('一起缩小', {beatId: 'B03'}),
    mCancelOut: time.mark('刚好抵消', {beatId: 'B03'}),
    mShoulderConst: time.mark('肩宽就一直不变', {beatId: 'B03'}),
    mFocalScope: time.mark('焦距管取景范围', {beatId: 'B03'}),
    mFocusRing: time.mark('对焦环', {beatId: 'B03'}),
    mDoorFar: time.mark('后门离摄影机远', {beatId: 'B04'}),
    mShoulderPinned: time.mark('肩膀钉在原处', {beatId: 'B04'}),
    mDoorShrinks: time.mark('越缩越小', {beatId: 'B04'}),
    mReverse: time.mark('倒过来做', {beatId: 'B04'}),
    mPullBack: time.mark('摄影机后撤', {beatId: 'B04'}),
    mBgCrowds: time.mark('背景就挤过来', {beatId: 'B04'}),
    mWalkCloser: time.mark('靠近一个人', {beatId: 'B05'}),
    mExpectBigger: time.mark('看见他变大', {beatId: 'B05'}),
    mPinPerson: time.mark('把人的大小钉住', {beatId: 'B05'}),
    mEnvCue: time.mark('环境变化', {beatId: 'B05'}),
    mFindStill: time.mark('先找不动的主体', {beatId: 'B05'}),
    mLookFar: time.mark('再看远处', {beatId: 'B05'}),
  };
}

interface NoirTextSlot {
  readonly x: number;
  readonly relY: number;
  readonly size: number;
  readonly box: [number, number, number, number];
}

function getNoirTextLayouts(width: number, height: number) {
  const ap = noirAperture(width, height);
  const top = Math.round(ap.top);
  const portrait = height > width;
  if (!portrait) {
    return {
      b1Shoulder: {x: 82, relY: 40, size: 48, box: [82, top + 46, 360, top + 122]} as NoirTextSlot,
      b1Intertitle: {x: 390, relY: 140, size: 78, box: [390, top + 140, 1530, top + 660]} as NoirTextSlot,
      b2Fixed: {x: 60, relY: 34, size: 46, box: [60, top + 34, 540, top + 108]} as NoirTextSlot,
      b2Ratio: {x: 1270, relY: 662, size: 46, box: [1270, top + 662, 1840, top + 742]} as NoirTextSlot,
      b3Cancel: {x: 710, relY: 26, size: 46, box: [650, top + 34, 1270, top + 110]} as NoirTextSlot,
      b3Rings: {x: 610, relY: 34, size: 46, box: [610, top + 34, 1310, top + 112]} as NoirTextSlot,
      b4Shrink: {x: 64, relY: 32, size: 46, box: [64, top + 36, 560, top + 112]} as NoirTextSlot,
      b4Reverse: {x: 64, relY: 32, size: 46, box: [64, top + 36, 560, top + 112]} as NoirTextSlot,
      b5Compare: {x: 640, relY: 28, size: 46, box: [640, top + 32, 1280, top + 108]} as NoirTextSlot,
      b5Finale: {x: 380, relY: 126, size: 70, box: [380, top + 126, 1540, top + 676]} as NoirTextSlot,
    };
  }
  const apH = Math.round(ap.height);
  return {
    b1Shoulder: {x: 42, relY: 28, size: 42, box: [42, top + 28, 322, top + 102]} as NoirTextSlot,
    b1Intertitle: {x: 60, relY: 160, size: 68, box: [60, top + 160, width - 60, top + 700]} as NoirTextSlot,
    b2Fixed: {x: 34, relY: 26, size: 40, box: [34, top + 26, 480, top + 98]} as NoirTextSlot,
    b2Ratio: {x: 696, relY: apH - 102, size: 40, box: [696, top + apH - 102, width - 24, top + apH - 24]} as NoirTextSlot,
    b3Cancel: {x: 240, relY: 24, size: 42, box: [240, top + 24, 840, top + 98]} as NoirTextSlot,
    b3Rings: {x: 215, relY: 28, size: 40, box: [215, top + 28, 865, top + 102]} as NoirTextSlot,
    b4Shrink: {x: 42, relY: 26, size: 40, box: [42, top + 26, 510, top + 98]} as NoirTextSlot,
    b4Reverse: {x: 42, relY: 26, size: 40, box: [42, top + 26, 510, top + 98]} as NoirTextSlot,
    b5Compare: {x: 220, relY: 24, size: 40, box: [220, top + 24, 860, top + 96]} as NoirTextSlot,
    b5Finale: {x: 60, relY: 160, size: 58, box: [60, top + 160, width - 60, top + 700]} as NoirTextSlot,
  };
}

const CUTS = {intertitle: 228, lens: 965, reverse: 1276, finale: 1588};

function buildManifest({manifest, time, width, height}: BuildManifestContext) {
  manifest.shotStarts(...Object.values(CUTS));
  const m = getMarks(time);
  const lay = getNoirTextLayouts(width, height);

  emitNoirMoveEvents(manifest, [
    {frame: 2, type: 'rain_ambience', pan: 0},
    {frame: m.mShoulders, type: 'shutter_snap', pan: 0},
    {frame: CUTS.intertitle, type: 'noir_sting', pan: 0},
    {frame: m.b2.from, type: 'shutter_snap', pan: -0.15},
    {frame: m.mFillFrame, type: 'shutter_snap', pan: -0.2},
    {frame: m.mOneMeter, type: 'shutter_snap', pan: 0.25},
    {frame: m.b3.from, type: 'shutter_snap', pan: 0},
    {frame: m.mPushCart, type: 'rain_ambience', pan: 0},
    {frame: m.mCancelOut, type: 'noir_sting', pan: 0},
    {frame: CUTS.lens, type: 'shutter_snap', pan: 0.1},
    {frame: m.b4.from, type: 'noir_sting', pan: 0},
    {frame: m.b4.from + 6, type: 'rain_ambience', pan: 0},
    {frame: CUTS.reverse, type: 'shutter_snap', pan: 0},
    {frame: m.mBgCrowds, type: 'noir_sting', pan: 0},
    {frame: m.b5.from, type: 'shutter_snap', pan: 0},
    {frame: m.mPinPerson, type: 'shutter_snap', pan: 0.2},
    {frame: CUTS.finale, type: 'noir_sting', pan: 0},
  ]);

  emitNoirTextEvents(manifest, {
    id: 'b1-shoulder',
    text: '肩宽恒定',
    fontSize: lay.b1Shoulder.size,
    fromFrame: m.mShoulders,
    writeEndFrame: m.mShoulders + 12,
    toFrame: 224,
    box: lay.b1Shoulder.box,
    sound: 'none',
  });
  emitNoirTextEvents(manifest, {
    id: 'b1-intertitle',
    text: '希区柯克变焦',
    fontSize: lay.b1Intertitle.size,
    fromFrame: 228,
    writeEndFrame: 242,
    toFrame: m.b1.to,
    box: lay.b1Intertitle.box,
    sound: 'projector_reel',
  });

  emitNoirTextEvents(manifest, {
    id: 'b2-fixed',
    text: '焦距固定·推车靠近',
    fontSize: lay.b2Fixed.size,
    fromFrame: m.b2.from + 14,
    writeEndFrame: m.b2.from + 28,
    toFrame: m.b2.to - 4,
    box: lay.b2Fixed.box,
    sound: 'projector_reel',
    pan: -0.25,
  });
  emitNoirTextEvents(manifest, {
    id: 'b2-ratio',
    text: '近处放大更快',
    fontSize: lay.b2Ratio.size,
    fromFrame: m.mOneMeter - 10,
    writeEndFrame: m.mOneMeter + 4,
    toFrame: m.b2.to - 2,
    box: lay.b2Ratio.box,
    sound: 'none',
    pan: 0.3,
  });

  emitNoirTextEvents(manifest, {
    id: 'b3-cancel',
    text: '推车放大=广角缩小',
    fontSize: lay.b3Cancel.size,
    fromFrame: m.mPushCart - 12,
    writeEndFrame: m.mPushCart + 4,
    toFrame: 962,
    box: lay.b3Cancel.box,
    sound: 'projector_reel',
  });
  emitNoirTextEvents(manifest, {
    id: 'b3-rings',
    text: '焦距管范围·对焦管清晰',
    fontSize: lay.b3Rings.size,
    fromFrame: 968,
    writeEndFrame: 980,
    toFrame: m.b3.to - 2,
    box: lay.b3Rings.box,
    sound: 'projector_reel',
  });

  emitNoirTextEvents(manifest, {
    id: 'b4-shrink',
    text: '肩宽钉住·后门缩小',
    fontSize: lay.b4Shrink.size,
    fromFrame: m.mDoorFar,
    writeEndFrame: m.mDoorFar + 14,
    toFrame: 1274,
    box: lay.b4Shrink.box,
    sound: 'projector_reel',
    pan: -0.25,
  });
  emitNoirTextEvents(manifest, {
    id: 'b4-reverse',
    text: '后撤拉焦·背景挤近',
    fontSize: lay.b4Reverse.size,
    fromFrame: 1280,
    writeEndFrame: 1292,
    toFrame: m.b4.to - 2,
    box: lay.b4Reverse.box,
    sound: 'projector_reel',
    pan: -0.25,
  });

  emitNoirTextEvents(manifest, {
    id: 'b5-compare',
    text: '常态变大 vs 眩晕钉住',
    fontSize: lay.b5Compare.size,
    fromFrame: m.b5.from + 13,
    writeEndFrame: m.b5.from + 27,
    toFrame: 1586,
    box: lay.b5Compare.box,
    sound: 'none',
  });
  emitNoirTextEvents(manifest, {
    id: 'b5-finale',
    text: '先找不动的主体\n再看远处',
    fontSize: lay.b5Finale.size,
    fromFrame: 1590,
    writeEndFrame: 1606,
    toFrame: m.b5.to,
    box: lay.b5Finale.box,
    sound: 'projector_reel',
  });
}

const SilverChiaroscuroBackdrop: React.FC<{angle?: number; startFrame: number; endFrame: number}> = ({
  angle = -22,
  startFrame,
  endFrame,
}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      background: 'radial-gradient(ellipse at 50% 42%, #b5b2aa 0%, #64646b 38%, #25252b 76%, #141418 100%)',
    }}
  >
    <VenetianBlindLight startFrame={startFrame} endFrame={endFrame} angle={angle} strength={0.72} />
  </div>
);

const ViewfinderBadge: React.FC<{
  text: string;
  x: number;
  y: number;
  startFrame?: number;
  opacity: number;
  accent?: boolean;
  size?: number;
}> = ({text, x, y, startFrame, opacity, accent = false, size = 44}) => {
  const {frame} = useFilm();
  const sp = startFrame !== undefined ? springStep(Math.max(0, frame - startFrame) / 30, SPRING.snappy) : 1;
  const dy = (1 - sp) * 14;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        padding: size <= 40 ? '8px 18px' : '9px 24px',
        background: accent
          ? 'linear-gradient(180deg, rgba(244, 240, 231, 0.96) 0%, rgba(226, 221, 211, 0.94) 100%)'
          : 'linear-gradient(180deg, rgba(16, 16, 21, 0.84) 0%, rgba(8, 8, 11, 0.92) 100%)',
        color: accent ? C.black : C.ivory,
        borderTop: `2px solid ${accent ? C.black : C.ivory}`,
        borderBottom: `2px solid ${accent ? C.black : 'rgba(244, 240, 231, 0.45)'}`,
        borderLeft: `4px solid ${accent ? C.black : C.ivory}`,
        fontFamily: FONT_SERIF,
        fontSize: size,
        fontWeight: 700,
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
        opacity,
        transform: `translateY(${dy.toFixed(1)}px) scale(${(0.95 + 0.05 * sp).toFixed(4)})`,
        boxShadow: '0 8px 26px rgba(0, 0, 0, 0.62)',
      }}
    >
      {text}
    </div>
  );
};

const FixedFocalDollyScene: React.FC<{
  frame: number;
  width: number;
  height: number;
  portrait: boolean;
  lay: ReturnType<typeof getNoirTextLayouts>;
  m: NoirMarks;
}> = ({frame, width, height, portrait, lay, m}) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const lampId = `noir-fixed-lamp-${uid}`;
  const floorId = `noir-fixed-floor-${uid}`;
  const pushP = easeInOutCubic(seg(frame, m.mFixedFocal, m.mFarDoor + 48));
  const meterP = easeOutCubic(seg(frame, m.mOneMeter - 8, m.mRatioBigger + 26));
  const leftW = Math.round(width * 0.63);
  const rightW = width - leftW;

  const subjScale = 0.62 * (1 + pushP);
  const doorScale = 1.0 + 0.18 * pushP;
  const shoulderHalfPx = 148 * subjScale;
  const doorHalfPx = 68 * doorScale;

  return (
    <div style={{position: 'absolute', inset: 0, display: 'flex', background: '#111116'}}>
      <div style={{position: 'relative', width: leftW, height, overflow: 'hidden', borderRight: `2px solid ${C.warmMid}`}}>
        <svg aria-hidden="true" viewBox="0 0 1000 660" preserveAspectRatio="none" width="100%" height="100%">
          <defs>
            <radialGradient id={lampId} cx="50%" cy="38%" r="58%">
              <stop offset="0%" stopColor="#efeae0" stopOpacity="0.92" />
              <stop offset="42%" stopColor="#727177" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#0d0d12" />
            </radialGradient>
            <linearGradient id={floorId} x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#dcd8ce" stopOpacity="0.46" />
              <stop offset="50%" stopColor="#4c4c54" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#0b0b0f" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          <rect width={1000} height={660} fill={`url(#${lampId})`} />
          <polygon points="0,0 400,220 400,420 0,660" fill="#131318" opacity={0.86} />
          <polygon points="1000,0 600,220 600,420 1000,660" fill="#191920" opacity={0.82} />
          <polygon points="0,660 400,420 600,420 1000,660" fill="#121217" />
          <polygon points="432,420 568,420 790,660 210,660" fill={`url(#${floorId})`} />
          {[0.18, 0.38, 0.62, 0.82].map((t, idx) => {
            const xL = 400 * t;
            const xR = 1000 - 400 * t;
            const yT = 220 * t;
            const yB = 660 - 240 * t;
            return (
              <g key={idx} opacity={0.45 + idx * 0.1}>
                <line x1={xL} y1={yT} x2={xL} y2={yB} stroke="#cfccc4" strokeWidth={2} />
                <line x1={xR} y1={yT} x2={xR} y2={yB} stroke="#cfccc4" strokeWidth={2} />
                <line x1={xL} y1={yT} x2={xR} y2={yT} stroke="#8f8e94" strokeWidth={1.5} />
              </g>
            );
          })}
          <rect
            x={500 - doorHalfPx}
            y={316 - 94 * doorScale}
            width={doorHalfPx * 2}
            height={188 * doorScale}
            fill="#ebe6dc"
            stroke="#16161c"
            strokeWidth={4}
          />
          <line x1={500 - shoulderHalfPx} y1={130} x2={500 - shoulderHalfPx} y2={580} stroke={C.ivory} strokeWidth={2.6} strokeDasharray="10 8" opacity={0.85} />
          <line x1={500 + shoulderHalfPx} y1={130} x2={500 + shoulderHalfPx} y2={580} stroke={C.ivory} strokeWidth={2.6} strokeDasharray="10 8" opacity={0.85} />
        </svg>

        <VenetianBlindLight startFrame={m.b2.from} endFrame={m.b2.to} angle={-18} strength={0.38} />
        <CinemaViewfinderMarks label="50MM FIXED · DOLLY PUSH" />

        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: '-8%',
            width: `${(30 * subjScale).toFixed(1)}%`,
            height: `${(71 * subjScale).toFixed(1)}%`,
            transform: 'translateX(-50%)',
            filter: 'drop-shadow(-10px 8px 18px rgba(0,0,0,0.85))',
          }}
        >
          <NoirSilhouette tone="#060608" rim="#ece8df" />
        </div>
        <ViewfinderBadge
          text="焦距固定·推车靠近"
          x={lay.b2Fixed.x}
          y={lay.b2Fixed.relY}
          size={portrait ? lay.b2Fixed.size : 44}
          startFrame={m.b2.from + 14}
          opacity={easeOutCubic(seg(frame, m.b2.from + 14, m.b2.from + 28))}
        />
      </div>

      <div
        style={{
          position: 'relative',
          width: rightW,
          height,
          background: 'linear-gradient(180deg, #1b1b22 0%, #0d0d11 100%)',
          padding: portrait ? '26px 24px' : '34px 36px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
          color: C.ivory,
        }}
      >
        <div style={{fontFamily: FONT_MONO, fontSize: 25, color: C.warmMid, letterSpacing: '0.14em', borderBottom: '1px solid rgba(244,240,231,0.22)', paddingBottom: 10}}>
          OPTICAL RAIL LOG · 50MM LOCKED
        </div>

        <div style={{height: 230, border: `1px solid rgba(244,240,231,0.35)`, background: '#121217', position: 'relative'}}>
          <svg aria-hidden="true" viewBox="0 0 600 220" width="100%" height="100%">
            <line x1={40} y1={90} x2={340} y2={90} stroke="#8f9198" strokeWidth={4} />
            <line x1={40} y1={130} x2={340} y2={130} stroke="#8f9198" strokeWidth={4} />
            {[60, 105, 150, 195, 240, 285, 330].map((tx) => (
              <line key={tx} x1={tx} y1={84} x2={tx} y2={136} stroke="#5c5e66" strokeWidth={3} />
            ))}
            <g transform={`translate(${(72 + pushP * 165).toFixed(1)} 110)`}>
              <rect x={-26} y={-22} width={52} height={44} rx={4} fill={C.ivory} stroke={C.black} strokeWidth={3} />
              <polygon points="26,-12 46,-20 46,20 26,12" fill={C.warmMid} />
              <polygon points="46,-14 380,-96 380,96 46,14" fill={C.ivory} opacity={0.14} />
            </g>
            <circle cx={380} cy={110} r={18} fill={C.ivory} stroke={C.black} strokeWidth={3} />
            <rect x={546} y={56} width={16} height={108} fill="#d7d5ce" />
          </svg>
        </div>

        <div style={{display: 'flex', flexDirection: 'column', gap: 18, fontFamily: FONT_MONO, fontSize: 25}}>
          <div>
            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 8}}>
              <span>近处主体 (2m → 1m)</span>
              <span style={{color: C.ivory, fontWeight: 700}}>+{Math.round(100 * pushP)}%</span>
            </div>
            <div style={{height: 24, background: '#191920', border: `1px solid rgba(244,240,231,0.38)`}}>
              <div style={{height: '100%', width: `${(18 + 82 * pushP).toFixed(1)}%`, background: C.ivory}} />
            </div>
          </div>
          <div>
            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 8}}>
              <span>远处后门 (10m → 9m)</span>
              <span style={{color: C.warmMid, fontWeight: 700}}>+{Math.round(18 * pushP)}%</span>
            </div>
            <div style={{height: 24, background: '#191920', border: `1px solid rgba(244,240,231,0.24)`}}>
              <div style={{height: '100%', width: `${(18 + 20 * pushP).toFixed(1)}%`, background: C.warmMid}} />
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 'auto',
            padding: portrait ? '10px 14px' : '12px 20px',
            background: 'rgba(244, 240, 231, 0.94)',
            color: C.black,
            fontFamily: FONT_SERIF,
            fontSize: portrait ? lay.b2Ratio.size : 44,
            fontWeight: 700,
            textAlign: 'center',
            opacity: meterP,
          }}
        >
          近处放大更快
        </div>
      </div>
    </div>
  );
};

const LensRingsDiagramScene: React.FC<{
  frame: number;
  width: number;
  height: number;
  portrait: boolean;
  lay: ReturnType<typeof getNoirTextLayouts>;
  m: NoirMarks;
}> = ({
  frame,
  width,
  height,
  portrait,
  lay,
  m,
}) => {
  const fovP = 0.5 + 0.5 * Math.sin((frame - 965) * 0.11);
  const focusRaw = seg(frame, 965, m.b3.to - 8);
  const focusP = 0.35 * focusRaw + 0.65 * easeInOutCubic(focusRaw);
  const spread = 68 + fovP * 175;
  const sharpX = 960 + focusP * 640;
  const zoomShift = -26 + fovP * 54;
  const focusShift = -20 + focusP * 44;
  const zoomKnurl = ((fovP * 72) % 34);
  const focusKnurl = ((focusP * 84) % 34);

  return (
    <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 48%, #7a7a7f 0%, #3a3a41 56%, #17171c 100%)'}}>
      <VenetianBlindLight startFrame={965} endFrame={m.b3.to} angle={-16} strength={0.28} />
      <svg aria-hidden="true" viewBox={portrait ? '0 0 1920 803' : `0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" width="100%" height="100%" style={{position: 'relative'}}>
        {/* Cinema lens barrel cutaway on left */}
        <rect x={140} y={248} width={480} height={310} rx={18} fill="#18181e" stroke={C.silver} strokeWidth={4} />
        {/* Optical sensor & rear baffle */}
        <rect x={156} y={325} width={16} height={156} rx={3} fill={C.silver} />

        {/* Dynamic moving glass elements inside barrel */}
        <path
          d={`M${276 + zoomShift} 296 Q${254 + zoomShift} 403 ${276 + zoomShift} 510 L${298 + zoomShift} 510 Q${320 + zoomShift} 403 ${298 + zoomShift} 296 Z`}
          fill="rgba(241, 239, 233, 0.24)"
          stroke={C.silver}
          strokeWidth={2.6}
        />
        <path
          d={`M${462 + focusShift} 298 Q${486 + focusShift} 403 ${462 + focusShift} 508 L${482 + focusShift} 508 Q${506 + focusShift} 403 ${482 + focusShift} 298 Z`}
          fill="rgba(241, 239, 233, 0.28)"
          stroke={C.silver}
          strokeWidth={2.6}
        />

        {/* Ring 1: Focal Length (Zoom Ring) with animated rotating knurls */}
        <rect x={225} y={228} width={118} height={350} rx={10} fill="rgba(218, 216, 208, 0.88)" stroke={C.black} strokeWidth={4} />
        {[260, 294, 328, 362, 396, 430, 464, 498].map((ry) => (
          <line key={ry} x1={240} y1={ry + zoomKnurl * 0.45} x2={328} y2={ry + zoomKnurl * 0.45} stroke="#383840" strokeWidth={5} />
        ))}
        {/* Ring 2: Focus Ring with animated rotating knurls */}
        <rect x={410} y={228} width={118} height={350} rx={10} fill="rgba(156, 163, 175, 0.88)" stroke={C.black} strokeWidth={4} />
        {[260, 294, 328, 362, 396, 430, 464, 498].map((ry) => (
          <line key={ry} x1={425} y1={ry + focusKnurl * 0.45} x2={513} y2={ry + focusKnurl * 0.45} stroke="#232329" strokeWidth={5} />
        ))}

        {/* Dynamic FOV Cone emitted from front glass */}
        <polygon
          points={`620,336 1810,${(403 - spread).toFixed(1)} 1810,${(403 + spread).toFixed(1)} 620,470`}
          fill={C.silver}
          fillOpacity={0.2}
          stroke={C.silver}
          strokeWidth={3}
        />

        {/* Animated optical rays converging cleanly at dynamic sharpX focus plane */}
        {[-1, -0.5, 0, 0.5, 1].map((k) => {
          const sy = 403 + k * 56;
          const gy1 = 403 + k * 78;
          const gy2 = 403 + k * (72 + fovP * 24);
          const farY = 403 - k * (spread * 0.42);
          return (
            <polyline
              key={k}
              points={`172,${sy} ${(286 + zoomShift).toFixed(1)},${gy1} ${(472 + focusShift).toFixed(1)},${gy2.toFixed(1)} ${sharpX.toFixed(1)},403 1810,${farY.toFixed(1)}`}
              fill="none"
              stroke={k === 0 ? '#ffffff' : C.silver}
              strokeWidth={k === 0 ? 2.4 : 1.7}
              strokeOpacity={k === 0 ? 0.85 : 0.55}
              strokeDasharray={k === 0 ? undefined : '8 6'}
            />
          );
        })}

        {/* Sliding Sharp Focus Plane & Bokeh Ring */}
        <line x1={sharpX} y1={130} x2={sharpX} y2={695} stroke={C.silver} strokeWidth={6} />
        <rect x={sharpX - 42} y={320} width={84} height={166} fill="none" stroke={C.silver} strokeWidth={4} strokeDasharray="10 6" />
        <circle cx={sharpX} cy={403} r={22 + 5 * Math.sin(frame * 0.25)} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={0.65} />
        <circle cx={sharpX} cy={403} r={14} fill={C.silver} />
      </svg>

      {/* Two clean HTML role callouts (no SVG text!) */}
      <ViewfinderBadge
        text="焦距管范围·对焦管清晰"
        x={lay.b3Rings.x}
        y={lay.b3Rings.relY}
        size={portrait ? lay.b3Rings.size : 44}
        startFrame={968}
        opacity={easeOutCubic(seg(frame, 968, 980))}
        accent
      />
      <div
        style={{
          position: 'absolute',
          left: portrait ? 80 : 165,
          bottom: portrait ? 48 : 58,
          width: portrait ? 380 : 440,
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: FONT_MONO,
          fontSize: portrait ? 24 : 30,
          fontWeight: 700,
          color: C.silver,
        }}
      >
        <span style={{padding: '8px 14px', background: 'rgba(18,18,22,0.85)', border: `1.5px solid ${C.silver}`}}>ZOOM 焦距</span>
        <span style={{padding: '8px 14px', background: 'rgba(18,18,22,0.85)', border: `1.5px solid ${C.mid}`}}>FOCUS 对焦</span>
      </div>
    </div>
  );
};

const NoirCinemaFilm: React.FC = () => {
  const {frame, width, height, time} = useFilm();
  const m = getMarks(time);
  const ap = noirAperture(width, height);
  const lay = getNoirTextLayouts(width, height);
  const portrait = height > width;
  const stageW = portrait ? ap.width : 1920;
  const stageH = portrait ? ap.height : 1920 / 2.39;

  const b1Corridor = (
    <div style={{position: 'absolute', inset: 0}}>
      <VertigoLensRig x={0} y={0} width={stageW} height={stageH} startFrame={16} endFrame={210} direction="push" subjectX="50%" />
      <VenetianBlindLight startFrame={1} endFrame={224} angle={-22} strength={0.34} />
      <CinemaViewfinderMarks label="VERTIGO DOLLY-ZOOM · REEL 01" />
      <svg aria-hidden="true" viewBox="0 0 1920 803" preserveAspectRatio={portrait ? 'xMidYMid slice' : 'none'} width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <g stroke={C.ivory} strokeWidth={3} opacity={easeOutCubic(seg(frame, m.mShoulders - 6, m.mShoulders + 12))}>
          <path d="M685 385 H635 V560 H685" fill="none" />
          <path d="M1235 385 H1285 V560 H1235" fill="none" />
          <line x1={635} y1={472} x2={590} y2={472} />
          <line x1={1285} y1={472} x2={1330} y2={472} />
        </g>
      </svg>
      <ViewfinderBadge
        text="肩宽恒定"
        x={lay.b1Shoulder.x}
        y={lay.b1Shoulder.relY}
        size={portrait ? lay.b1Shoulder.size : 44}
        startFrame={m.mShoulders}
        opacity={easeOutCubic(seg(frame, m.mShoulders, m.mShoulders + 12))}
      />
    </div>
  );

  const b1Intertitle = (
    <div style={{position: 'absolute', inset: 0}}>
      <SilverChiaroscuroBackdrop startFrame={220} endFrame={m.b1.to} angle={-24} />
      <SilentIntertitleCard
        x={lay.b1Intertitle.x}
        y={lay.b1Intertitle.relY}
        width={lay.b1Intertitle.box[2] - lay.b1Intertitle.box[0]}
        height={lay.b1Intertitle.box[3] - lay.b1Intertitle.box[1]}
        size={lay.b1Intertitle.size}
        text="希区柯克变焦"
        startFrame={228}
        toFrame={m.b1.to}
      />
    </div>
  );

  const beat1Scene = (
    <MontageCutTransition mode="iris" startFrame={CUTS.intertitle} endFrame={242} outgoing={b1Corridor}>
      {b1Intertitle}
    </MontageCutTransition>
  );

  const beat2Scene = <FixedFocalDollyScene frame={frame} width={stageW} height={stageH} portrait={portrait} lay={lay} m={m} />;

  const b3DualP = easeInOutCubic(seg(frame, m.mPushCart, m.mShoulderConst + 20));
  const b3FocalMm = Math.round(85 - 57 * b3DualP);
  const b3DistM = (8.0 - 5.0 * b3DualP).toFixed(1);
  const b3DualRig = (
    <div style={{position: 'absolute', inset: 0}}>
      <VertigoLensRig
        x={0}
        y={0}
        width={stageW}
        height={stageH}
        startFrame={m.mPushCart - 6}
        endFrame={m.mShoulderConst + 24}
        direction="push"
        subjectX={portrait ? '42%' : '39%'}
      />
      <VenetianBlindLight startFrame={m.b3.from} endFrame={965} angle={-20} strength={0.28} />
      <CinemaViewfinderMarks label="SYNC DOLLY + WIDE ZOOM · 35MM" />
      <ViewfinderBadge
        text="推车放大 = 广角缩小"
        x={lay.b3Cancel.x}
        y={lay.b3Cancel.relY}
        size={portrait ? lay.b3Cancel.size : 44}
        opacity={easeOutCubic(seg(frame, m.mPushCart - 12, m.mPushCart + 4))}
        accent={frame >= m.mCancelOut}
      />
      {!portrait && (
        <>
          <OpticalLensScale
            side="left"
            title="DOLLY RAIL"
            valueText={`${b3DistM} m`}
            subText="推车靠近 · 放大 ↑"
            progress={b3DualP}
            ticks={['8m', '6m', '4m', '3m']}
          />
          <OpticalLensScale
            side="right"
            title="CINE FOCAL"
            valueText={`${b3FocalMm} mm`}
            subText="变广缩短 · 缩小 ↓"
            progress={1 - b3DualP}
            ticks={['28', '45', '65', '85']}
          />
        </>
      )}
    </div>
  );

  const beat3Scene = (
    <MontageCutTransition mode="shutter" startFrame={CUTS.lens} endFrame={977} outgoing={b3DualRig}>
      <LensRingsDiagramScene frame={frame} width={stageW} height={stageH} portrait={portrait} lay={lay} m={m} />
    </MontageCutTransition>
  );

  const b4PushP = easeInOutCubic(seg(frame, m.b4.from + 12, m.mDoorShrinks + 20));
  const b4PullP = easeInOutCubic(seg(frame, 1284, m.b4.to - 6));
  const b4PushScene = (
    <div style={{position: 'absolute', inset: 0}}>
      <VertigoLensRig x={0} y={0} width={stageW} height={stageH} startFrame={m.b4.from + 12} endFrame={m.mDoorShrinks + 20} direction="push" subjectX="34%" />
      <VenetianBlindLight startFrame={m.b4.from} endFrame={1276} angle={-24} strength={0.34} />
      <CinemaViewfinderMarks label="PUSH IN · BG RECEDING" />
      <ViewfinderBadge
        text="肩宽钉住·后门缩小"
        x={lay.b4Shrink.x}
        y={lay.b4Shrink.relY}
        size={portrait ? lay.b4Shrink.size : 44}
        opacity={easeOutCubic(seg(frame, m.mDoorFar, m.mDoorFar + 14))}
      />
      {!portrait && (
        <OpticalLensScale
          side="right"
          title="DOOR PROJECTION"
          valueText={`${Math.round(100 - 54 * b4PushP)}%`}
          subText="背景随广角收缩"
          progress={1 - b4PushP}
          ticks={['46%', '64%', '82%', '100%']}
          compact
        />
      )}
    </div>
  );

  const b4ReverseScene = (
    <div style={{position: 'absolute', inset: 0}}>
      <VertigoLensRig x={0} y={0} width={stageW} height={stageH} startFrame={1284} endFrame={m.b4.to - 6} direction="pull" subjectX="34%" />
      <VenetianBlindLight startFrame={1276} endFrame={m.b4.to} angle={18} strength={0.34} />
      <CinemaViewfinderMarks label="PULL BACK · TELE ZOOM" />
      <ViewfinderBadge
        text="后撤拉焦·背景挤近"
        x={lay.b4Reverse.x}
        y={lay.b4Reverse.relY}
        size={portrait ? lay.b4Reverse.size : 44}
        opacity={easeOutCubic(seg(frame, 1280, 1292))}
        accent
      />
      {!portrait && (
        <OpticalLensScale
          side="right"
          title="DOOR PROJECTION"
          valueText={`${Math.round(46 + 96 * b4PullP)}%`}
          subText="长焦挤压背景迫近"
          progress={b4PullP}
          ticks={['46%', '80%', '112%', '142%']}
          compact
        />
      )}
    </div>
  );

  const beat4Scene = (
    <MontageCutTransition mode="shutter" startFrame={CUTS.reverse} endFrame={1288} outgoing={b4PushScene}>
      {b4ReverseScene}
    </MontageCutTransition>
  );

  const b5WalkP = easeInOutCubic(seg(frame, m.mWalkCloser, m.mExpectBigger + 26));
  const b5CompareScene = (
    <div style={{position: 'absolute', inset: 0, display: 'flex', background: '#141419'}}>
      <div style={{position: 'relative', flex: 1, borderRight: `3px solid ${C.ivory}`, overflow: 'hidden'}}>
        <NoirStillFrame x={0} y={0} width={Math.round(stageW / 2)} height={stageH}>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'radial-gradient(ellipse at 50% 34%, #c6c2b8 0%, #64646c 44%, #18181e 90%)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: '50%',
                bottom: '-8%',
                width: `${(36 + 24 * b5WalkP).toFixed(1)}%`,
                height: `${(76 + 34 * b5WalkP).toFixed(1)}%`,
                transform: 'translateX(-50%)',
              }}
            >
              <NoirSilhouette tone="#070709" rim="#ece8df" />
            </div>
          </div>
        </NoirStillFrame>
        <div
          style={{
            position: 'absolute',
            left: 24,
            bottom: 34,
            padding: '10px 16px',
            background: 'rgba(12,12,16,0.88)',
            borderTop: `1.5px solid ${C.warmMid}`,
            borderBottom: `1.5px solid ${C.warmMid}`,
            fontFamily: FONT_MONO,
            fontSize: portrait ? 22 : 28,
            color: C.ivory,
          }}
        >
          NORMAL · 人变大
        </div>
      </div>

      <div style={{position: 'relative', flex: 1, overflow: 'hidden'}}>
        <VertigoLensRig
          x={0}
          y={0}
          width={Math.round(stageW / 2)}
          height={stageH}
          startFrame={m.b5.from + 20}
          endFrame={1582}
          direction="push"
          subjectX="42%"
        />
        <VenetianBlindLight startFrame={m.b5.from} endFrame={1586} angle={-20} strength={0.28} />
        <div
          style={{
            position: 'absolute',
            right: 24,
            bottom: 34,
            padding: '10px 16px',
            background: 'rgba(244,240,231,0.92)',
            borderTop: `1.5px solid ${C.black}`,
            borderBottom: `1.5px solid ${C.black}`,
            fontFamily: FONT_MONO,
            fontSize: portrait ? 22 : 28,
            fontWeight: 700,
            color: C.black,
          }}
        >
          DOLLY ZOOM · 钉住
        </div>
      </div>

      <ViewfinderBadge
        text="常态变大 vs 眩晕钉住"
        x={lay.b5Compare.x}
        y={lay.b5Compare.relY}
        size={portrait ? lay.b5Compare.size : 44}
        opacity={easeOutCubic(seg(frame, m.b5.from + 13, m.b5.from + 27))}
        accent
      />
    </div>
  );

  const finaleRingP = easeInOutCubic(seg(frame, m.b5.to - 42, m.b5.to));
  const b5FinaleScene = (
    <div style={{position: 'absolute', inset: 0}}>
      <VertigoLensRig x={0} y={0} width={stageW} height={stageH} startFrame={1588} endFrame={m.b5.to} direction="pull" />
      <VenetianBlindLight startFrame={1588} endFrame={m.b5.to} angle={-22} strength={0.52} />
      <SilentIntertitleCard
        x={lay.b5Finale.x}
        y={lay.b5Finale.relY}
        width={lay.b5Finale.box[2] - lay.b5Finale.box[0]}
        height={lay.b5Finale.box[3] - lay.b5Finale.box[1]}
        size={lay.b5Finale.size}
        text={'先找不动的主体\n再看远处'}
        startFrame={1590}
        toFrame={m.b5.to}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: `radial-gradient(ellipse at 50% 50%, transparent ${(68 - finaleRingP * 16).toFixed(1)}%, rgba(9,9,11,${(0.28 + finaleRingP * 0.42).toFixed(2)}) 100%)`,
        }}
      />
    </div>
  );

  const beat5Scene = (
    <MontageCutTransition mode="iris" startFrame={CUTS.finale} endFrame={1604} outgoing={b5CompareScene}>
      {b5FinaleScene}
    </MontageCutTransition>
  );

  let activeScene: React.ReactNode;
  if (frame < m.b2.from) {
    activeScene = beat1Scene;
  } else if (frame < m.b3.from) {
    activeScene = (
      <MontageCutTransition mode="shutter" startFrame={m.b2.from} endFrame={m.b2.from + 12} outgoing={b1Intertitle}>
        {beat2Scene}
      </MontageCutTransition>
    );
  } else if (frame < m.b4.from) {
    activeScene = (
      <MontageCutTransition mode="shutter" startFrame={m.b3.from} endFrame={m.b3.from + 12} outgoing={beat2Scene}>
        {beat3Scene}
      </MontageCutTransition>
    );
  } else if (frame < m.b5.from) {
    activeScene = (
      <MontageCutTransition mode="iris" startFrame={m.b4.from} endFrame={m.b4.from + 14} outgoing={beat3Scene}>
        {beat4Scene}
      </MontageCutTransition>
    );
  } else {
    activeScene = (
      <MontageCutTransition mode="shutter" startFrame={m.b5.from} endFrame={m.b5.from + 12} outgoing={b4ReverseScene}>
        {beat5Scene}
      </MontageCutTransition>
    );
  }

  return (
    <>
      <LetterboxStage tone={frame >= m.b4.from && frame < m.b5.from ? 'cobalt' : 'neutral'} grain={0.22} weave={1.1}>
        {activeScene}
      </LetterboxStage>

      {portrait && frame >= m.b3.from && frame < 965 && (
        <>
          <OpticalLensScale
            side="left"
            title="DOLLY RAIL"
            valueText={`${b3DistM} m`}
            subText="推车靠近 · 放大 ↑"
            progress={b3DualP}
            ticks={['8m', '6m', '4m', '3m']}
            dockedStyle={{left: 48, top: 1038, width: 468}}
          />
          <OpticalLensScale
            side="right"
            title="CINE FOCAL"
            valueText={`${b3FocalMm} mm`}
            subText="变广缩短 · 缩小 ↓"
            progress={1 - b3DualP}
            ticks={['28', '45', '65', '85']}
            dockedStyle={{right: 48, top: 1038, width: 468}}
          />
        </>
      )}

      <NoirSubtitles
        highlights={[
          {text: '希区柯克变焦', role: 'A'},
          {text: '焦距固定', role: 'B'},
          {text: '刚好抵消', role: 'A'},
          {text: '对焦环', role: 'B'},
          {text: '背景就挤过来', role: 'A'},
          {text: '不动的主体', role: 'A'},
        ]}
        emphasis={['肩膀', '加深了一倍', '改变比例更大', '越缩越小']}
      />
    </>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'noir-cinema',
  slug: 'demo-noir-cinema',
  defaultAudioSrc: 'demo-audio/noir-cinema.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: NoirCinemaFilm,
});
