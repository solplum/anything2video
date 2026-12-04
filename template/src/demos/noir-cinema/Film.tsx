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
  LetterboxStage,
  MontageCutTransition,
  NOIR_COLORS as C,
  NoirSilhouette,
  NoirStillFrame,
  NoirSubtitles,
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

function buildManifest({manifest, time, width, height}: BuildManifestContext) {
  const m = getMarks(time);
  const ap = noirAperture(width, height);
  const top = Math.round(ap.top);

  emitNoirMoveEvents(manifest, [
    {frame: 2, type: 'rain_ambience', pan: 0},
    {frame: m.mShoulders, type: 'shutter_snap', pan: 0},
    {frame: 228, type: 'noir_sting', pan: 0},
    {frame: m.b2.from, type: 'shutter_snap', pan: -0.15},
    {frame: m.mFillFrame, type: 'shutter_snap', pan: -0.2},
    {frame: m.mOneMeter, type: 'shutter_snap', pan: 0.25},
    {frame: m.b3.from, type: 'shutter_snap', pan: 0},
    {frame: m.mPushCart, type: 'rain_ambience', pan: 0},
    {frame: m.mCancelOut, type: 'noir_sting', pan: 0},
    {frame: 965, type: 'shutter_snap', pan: 0.1},
    {frame: m.b4.from, type: 'noir_sting', pan: 0},
    {frame: m.b4.from + 6, type: 'rain_ambience', pan: 0},
    {frame: 1276, type: 'shutter_snap', pan: 0},
    {frame: m.mBgCrowds, type: 'noir_sting', pan: 0},
    {frame: m.b5.from, type: 'shutter_snap', pan: 0},
    {frame: m.mPinPerson, type: 'shutter_snap', pan: 0.2},
    {frame: 1588, type: 'noir_sting', pan: 0},
  ]);

  // B01: Shoulder lock tag & Hitchcock intertitle
  emitNoirTextEvents(manifest, {
    id: 'b1-shoulder',
    text: '肩宽恒定',
    fontSize: 48,
    fromFrame: m.mShoulders,
    writeEndFrame: m.mShoulders + 12,
    toFrame: 224,
    box: [82, top + 46, 360, top + 122],
    sound: 'none',
  });
  emitNoirTextEvents(manifest, {
    id: 'b1-intertitle',
    text: '希区柯克变焦',
    fontSize: 78,
    fromFrame: 228,
    writeEndFrame: 242,
    toFrame: m.b1.to,
    box: [390, top + 140, 1530, top + 660],
    sound: 'projector_reel',
  });

  // B02: Fixed focal push-in & near-ratio callout
  emitNoirTextEvents(manifest, {
    id: 'b2-fixed',
    text: '焦距固定·推车靠近',
    fontSize: 46,
    fromFrame: m.b2.from + 14,
    writeEndFrame: m.b2.from + 28,
    toFrame: m.b2.to - 4,
    box: [60, top + 34, 540, top + 108],
    sound: 'projector_reel',
    pan: -0.25,
  });
  emitNoirTextEvents(manifest, {
    id: 'b2-ratio',
    text: '近处放大更快',
    fontSize: 46,
    fromFrame: m.mOneMeter - 10,
    writeEndFrame: m.mOneMeter + 4,
    toFrame: m.b2.to - 2,
    box: [1270, top + 662, 1840, top + 742],
    sound: 'none',
    pan: 0.3,
  });

  // B03: Dual cancel-out & Lens Rings distinction
  emitNoirTextEvents(manifest, {
    id: 'b3-cancel',
    text: '推车放大=广角缩小',
    fontSize: 46,
    fromFrame: m.mPushCart - 12,
    writeEndFrame: m.mPushCart + 4,
    toFrame: 962,
    box: [650, top + 34, 1270, top + 110],
    sound: 'projector_reel',
  });
  emitNoirTextEvents(manifest, {
    id: 'b3-rings',
    text: '焦距管范围·对焦管清晰',
    fontSize: 46,
    fromFrame: 968,
    writeEndFrame: 980,
    toFrame: m.b3.to - 2,
    box: [610, top + 34, 1310, top + 112],
    sound: 'projector_reel',
  });

  // B04: Background shrinks & Reverse dolly-zoom
  emitNoirTextEvents(manifest, {
    id: 'b4-shrink',
    text: '肩宽钉住·后门缩小',
    fontSize: 46,
    fromFrame: m.mDoorFar,
    writeEndFrame: m.mDoorFar + 14,
    toFrame: 1274,
    box: [64, top + 36, 560, top + 112],
    sound: 'projector_reel',
    pan: -0.25,
  });
  emitNoirTextEvents(manifest, {
    id: 'b4-reverse',
    text: '后撤拉焦·背景挤近',
    fontSize: 46,
    fromFrame: 1280,
    writeEndFrame: 1292,
    toFrame: m.b4.to - 2,
    box: [64, top + 36, 560, top + 112],
    sound: 'projector_reel',
    pan: -0.25,
  });

  // B05: Side-by-side contrast & Closing Intertitle
  emitNoirTextEvents(manifest, {
    id: 'b5-compare',
    text: '常态变大 vs 眩晕钉住',
    fontSize: 46,
    fromFrame: m.b5.from + 13,
    writeEndFrame: m.b5.from + 27,
    toFrame: 1586,
    box: [640, top + 32, 1280, top + 108],
    sound: 'none',
  });
  emitNoirTextEvents(manifest, {
    id: 'b5-finale',
    text: '先找不动的主体\n再看远处',
    fontSize: 70,
    fromFrame: 1590,
    writeEndFrame: 1606,
    toFrame: m.b5.to,
    box: [380, top + 126, 1540, top + 676],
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
}> = ({text, x, y, startFrame, opacity, accent = false}) => {
  const {frame} = useFilm();
  const sp = startFrame !== undefined ? springStep(Math.max(0, frame - startFrame) / 30, SPRING.snappy) : 1;
  const dy = (1 - sp) * 14;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        padding: '10px 22px',
        background: accent ? 'rgba(241, 239, 233, 0.94)' : 'rgba(18, 18, 22, 0.86)',
        color: accent ? C.black : C.silver,
        border: `2px solid ${C.silver}`,
        fontFamily: FONT_SERIF,
        fontSize: 46,
        fontWeight: 700,
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
        opacity,
        transform: `translateY(${dy.toFixed(1)}px) scale(${(0.95 + 0.05 * sp).toFixed(4)})`,
        boxShadow: '0 6px 22px rgba(0,0,0,0.45)',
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
  m: NoirMarks;
}> = ({frame, width, height, m}) => {
  const pushP = easeInOutCubic(seg(frame, m.mFixedFocal, m.mFarDoor + 48));
  const meterP = easeOutCubic(seg(frame, m.mOneMeter - 8, m.mRatioBigger + 26));
  const leftW = Math.round(width * 0.63);
  const rightW = width - leftW;

  // Fixed focal length: near subject scales 0.78 -> 1.56 (+100%), far doorway scales 1.00 -> 1.18 (+18%)
  const subjScale = 0.78 + 0.78 * pushP;
  const doorScale = 1.0 + 0.18 * pushP;
  const shoulderHalfPx = 152 * subjScale;
  const doorHalfPx = 68 * doorScale;

  return (
    <div style={{position: 'absolute', inset: 0, display: 'flex', background: '#1c1c21'}}>
      {/* Left 63%: Pure Dolly-In Corridor */}
      <div style={{position: 'relative', width: leftW, height, overflow: 'hidden', borderRight: `2px solid ${C.mid}`}}>
        <svg aria-hidden="true" viewBox="0 0 1000 660" preserveAspectRatio="none" width="100%" height="100%">
          <defs>
            <radialGradient id="fixedLamp" cx="50%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#d4d1c9" />
              <stop offset="52%" stopColor="#727278" />
              <stop offset="100%" stopColor="#222228" />
            </radialGradient>
          </defs>
          <rect width={1000} height={660} fill="url(#fixedLamp)" />
          {/* Corridor floor & ceiling vanishing lines */}
          <polygon points="0,660 390,410 610,410 1000,660" fill="#2c2c33" />
          <line x1={0} y1={0} x2={410} y2={230} stroke="#c8c6c0" strokeWidth={2.5} opacity={0.6} />
          <line x1={1000} y1={0} x2={590} y2={230} stroke="#c8c6c0" strokeWidth={2.5} opacity={0.6} />
          <line x1={0} y1={660} x2={410} y2={410} stroke="#c8c6c0" strokeWidth={2.5} opacity={0.6} />
          <line x1={1000} y1={660} x2={590} y2={410} stroke="#c8c6c0" strokeWidth={2.5} opacity={0.6} />
          {/* Rear doorway scaling slowly */}
          <rect
            x={500 - doorHalfPx}
            y={310 - 94 * doorScale}
            width={doorHalfPx * 2}
            height={188 * doorScale}
            fill="#dedcd5"
            stroke={C.silver}
            strokeWidth={4}
          />
          {/* Expanding shoulder caliper guide lines */}
          <line x1={500 - shoulderHalfPx} y1={130} x2={500 - shoulderHalfPx} y2={580} stroke={C.silver} strokeWidth={3} strokeDasharray="10 8" />
          <line x1={500 + shoulderHalfPx} y1={130} x2={500 + shoulderHalfPx} y2={580} stroke={C.silver} strokeWidth={3} strokeDasharray="10 8" />
        </svg>

        {/* Venetians confined purely to wall/corridor backdrop behind silhouette */}
        <VenetianBlindLight startFrame={m.b2.from} endFrame={m.b2.to} angle={-18} strength={0.3} />

        {/* Scaling silhouette */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: '-4%',
            width: `${(31 * subjScale).toFixed(1)}%`,
            height: `${(74 * subjScale).toFixed(1)}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <NoirSilhouette tone="#0e0e12" rim="#e6e4de" />
        </div>
        <ViewfinderBadge text="焦距固定·推车靠近" x={60} y={34} startFrame={m.b2.from + 14} opacity={easeOutCubic(seg(frame, m.b2.from + 14, m.b2.from + 28))} />
      </div>

      {/* Right 37%: Top-Down Track Schematic + Distance Ratio Bars */}
      <div
        style={{
          position: 'relative',
          width: rightW,
          height,
          background: 'linear-gradient(180deg, #2b2b32 0%, #19191e 100%)',
          padding: '34px 36px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
          color: C.silver,
        }}
      >
        <div style={{fontFamily: FONT_MONO, fontSize: 28, color: C.mid, letterSpacing: 2}}>
          TOP-DOWN DOLLY RAIL · 50MM LOCKED
        </div>

        {/* Top-down camera rolling along tracks */}
        <div style={{height: 230, border: `1.5px solid ${C.mid}`, background: '#232329', position: 'relative'}}>
          <svg aria-hidden="true" viewBox="0 0 600 220" width="100%" height="100%">
            {/* Track rails */}
            <line x1={40} y1={90} x2={340} y2={90} stroke="#8f9198" strokeWidth={4} />
            <line x1={40} y1={130} x2={340} y2={130} stroke="#8f9198" strokeWidth={4} />
            {[60, 105, 150, 195, 240, 285, 330].map((tx) => (
              <line key={tx} x1={tx} y1={84} x2={tx} y2={136} stroke="#63656c" strokeWidth={3} />
            ))}
            {/* Moving camera dolly */}
            <g transform={`translate(${(72 + pushP * 165).toFixed(1)} 110)`}>
              <rect x={-26} y={-22} width={52} height={44} rx={4} fill={C.silver} stroke={C.black} strokeWidth={3} />
              <polygon points="26,-12 46,-20 46,20 26,12" fill={C.mid} />
              {/* Fixed FOV cone */}
              <polygon points="46,-14 380,-96 380,96 46,14" fill={C.silver} opacity={0.14} />
            </g>
            {/* Near person dot (at x=380) and Far door bar (at x=552) */}
            <circle cx={380} cy={110} r={18} fill={C.silver} stroke={C.black} strokeWidth={3} />
            <rect x={546} y={56} width={16} height={108} fill="#d7d5ce" />
          </svg>
        </div>

        {/* Ratio comparison bars (+1m step) */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 18, fontFamily: FONT_MONO, fontSize: 26}}>
          <div>
            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 8}}>
              <span>近处主体 (2m → 1m)</span>
              <span style={{color: C.silver, fontWeight: 700}}>+{Math.round(100 * pushP)}%</span>
            </div>
            <div style={{height: 28, background: '#35353d', border: `1px solid ${C.mid}`}}>
              <div style={{height: '100%', width: `${(18 + 82 * pushP).toFixed(1)}%`, background: C.silver}} />
            </div>
          </div>
          <div>
            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 8}}>
              <span>远处后门 (10m → 9m)</span>
              <span style={{color: C.mid, fontWeight: 700}}>+{Math.round(18 * pushP)}%</span>
            </div>
            <div style={{height: 28, background: '#35353d', border: `1px solid ${C.mid}`}}>
              <div style={{height: '100%', width: `${(18 + 20 * pushP).toFixed(1)}%`, background: C.mid}} />
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 'auto',
            padding: '14px 20px',
            background: 'rgba(241,239,233,0.94)',
            color: C.black,
            fontFamily: FONT_SERIF,
            fontSize: 46,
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

const LensRingsDiagramScene: React.FC<{frame: number; width: number; height: number; m: NoirMarks}> = ({
  frame,
  width,
  height,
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
      {/* Venetian streaks confined strictly to backdrop layer behind optical schematic */}
      <VenetianBlindLight startFrame={965} endFrame={m.b3.to} angle={-16} strength={0.28} />
      <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style={{position: 'relative'}}>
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
      <ViewfinderBadge text="焦距管范围·对焦管清晰" x={610} y={34} startFrame={968} opacity={easeOutCubic(seg(frame, 968, 980))} accent />
      <div
        style={{
          position: 'absolute',
          left: 165,
          bottom: 58,
          width: 440,
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: FONT_MONO,
          fontSize: 30,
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

  // Beat 01: Live Dolly-Zoom -> Iris into Hitchcock Intertitle (blinds strictly behind HUD)
  const b1Corridor = (
    <div style={{position: 'absolute', inset: 0}}>
      <VenetianBlindLight startFrame={1} endFrame={224} angle={-22} strength={0.46} />
      <VertigoLensRig x={0} y={0} width={ap.width} height={ap.height} startFrame={16} endFrame={210} direction="push" />
      {/* Shoulder Lock Reticle Brackets */}
      <svg aria-hidden="true" viewBox={`0 0 ${ap.width} ${ap.height}`} width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <g stroke={C.silver} strokeWidth={3.5} opacity={easeOutCubic(seg(frame, m.mShoulders - 6, m.mShoulders + 12))}>
          <path d="M685 385 H635 V560 H685" fill="none" />
          <path d="M1235 385 H1285 V560 H1235" fill="none" />
          <line x1={635} y1={472} x2={590} y2={472} />
          <line x1={1285} y1={472} x2={1330} y2={472} />
        </g>
      </svg>
      <ViewfinderBadge text="肩宽恒定" x={82} y={46} startFrame={m.mShoulders} opacity={easeOutCubic(seg(frame, m.mShoulders, m.mShoulders + 12))} />
    </div>
  );

  const b1Intertitle = (
    <div style={{position: 'absolute', inset: 0}}>
      <SilverChiaroscuroBackdrop startFrame={220} endFrame={m.b1.to} angle={-24} />
      <SilentIntertitleCard
        x={390}
        y={140}
        width={1140}
        height={520}
        size={78}
        text="希区柯克变焦"
        startFrame={228}
        toFrame={m.b1.to}
      />
    </div>
  );

  const beat1Scene = (
    <MontageCutTransition mode="iris" startFrame={228} endFrame={242} outgoing={b1Corridor}>
      {b1Intertitle}
    </MontageCutTransition>
  );

  // Beat 02: Fixed Focal Push-In + Top-Down Track Schematic
  const beat2Scene = <FixedFocalDollyScene frame={frame} width={ap.width} height={ap.height} m={m} />;

  // Beat 03: Dual-Action Push + Zoom-Out Rig -> Shutter Cut to Lens Rings Diagram
  const b3DualP = easeInOutCubic(seg(frame, m.mPushCart, m.mShoulderConst + 20));
  const b3FocalMm = Math.round(85 - 57 * b3DualP);
  const b3DistM = (8.0 - 5.0 * b3DualP).toFixed(1);
  const b3DualRig = (
    <div style={{position: 'absolute', inset: 0}}>
      <VenetianBlindLight startFrame={m.b3.from} endFrame={965} angle={-20} strength={0.34} />
      <VertigoLensRig x={0} y={0} width={ap.width} height={ap.height} startFrame={m.mPushCart - 6} endFrame={m.mShoulderConst + 24} direction="push" />
      {/* Left Mechanical Dial: Dolly Distance */}
      <div
        style={{
          position: 'absolute',
          left: 56,
          top: 230,
          width: 310,
          padding: '22px 24px',
          background: 'rgba(18,18,24,0.86)',
          border: `2px solid ${C.silver}`,
          fontFamily: FONT_MONO,
          color: C.silver,
        }}
      >
        <div style={{fontSize: 22, color: C.mid}}>DOLLY TRACK</div>
        <div style={{fontSize: 54, fontWeight: 700, marginTop: 6}}>{b3DistM} m</div>
        <div style={{marginTop: 12, height: 14, background: '#373740'}}>
          <div style={{height: '100%', width: `${(100 - b3DualP * 68).toFixed(1)}%`, background: C.silver}} />
        </div>
        <div style={{fontSize: 24, marginTop: 10, color: C.silver}}>推车靠近 · 放大 ↑</div>
      </div>

      {/* Right Mechanical Dial: Focal Length Ring */}
      <div
        style={{
          position: 'absolute',
          right: 56,
          top: 230,
          width: 310,
          padding: '22px 24px',
          background: 'rgba(18,18,24,0.86)',
          border: `2px solid ${C.silver}`,
          fontFamily: FONT_MONO,
          color: C.silver,
        }}
      >
        <div style={{fontSize: 22, color: C.mid}}>FOCAL LENGTH</div>
        <div style={{fontSize: 54, fontWeight: 700, marginTop: 6}}>{b3FocalMm} mm</div>
        <div style={{marginTop: 12, height: 14, background: '#373740'}}>
          <div style={{height: '100%', width: `${(100 - b3DualP * 68).toFixed(1)}%`, background: C.mid}} />
        </div>
        <div style={{fontSize: 24, marginTop: 10, color: C.silver}}>变广缩短 · 缩小 ↓</div>
      </div>

      <ViewfinderBadge
        text="推车放大=广角缩小"
        x={650}
        y={34}
        opacity={easeOutCubic(seg(frame, m.mPushCart - 12, m.mPushCart + 4))}
        accent={frame >= m.mCancelOut}
      />
    </div>
  );

  const beat3Scene = (
    <MontageCutTransition mode="shutter" startFrame={965} endFrame={977} outgoing={b3DualRig}>
      <LensRingsDiagramScene frame={frame} width={ap.width} height={ap.height} m={m} />
    </MontageCutTransition>
  );

  // Beat 04: Push (Background Shrinks) -> Shutter Cut to Reverse Pull (Background Crowds In)
  const b4PushP = easeInOutCubic(seg(frame, m.b4.from + 12, m.mDoorShrinks + 20));
  const b4PullP = easeInOutCubic(seg(frame, 1284, m.b4.to - 6));
  const b4PushScene = (
    <div style={{position: 'absolute', inset: 0}}>
      <VenetianBlindLight startFrame={m.b4.from} endFrame={1276} angle={-24} strength={0.44} />
      <VertigoLensRig x={0} y={0} width={ap.width} height={ap.height} startFrame={m.b4.from + 12} endFrame={m.mDoorShrinks + 20} direction="push" />
      <ViewfinderBadge text="肩宽钉住·后门缩小" x={64} y={36} opacity={easeOutCubic(seg(frame, m.mDoorFar, m.mDoorFar + 14))} />
      <div
        style={{
          position: 'absolute',
          right: 64,
          top: 42,
          padding: '12px 24px',
          background: 'rgba(18,18,22,0.86)',
          border: `2px solid ${C.mid}`,
          fontFamily: FONT_MONO,
          fontSize: 32,
          color: C.silver,
        }}
      >
        DOOR SCALE: {Math.round(100 - 54 * b4PushP)}%
      </div>
    </div>
  );

  const b4ReverseScene = (
    <div style={{position: 'absolute', inset: 0}}>
      <VenetianBlindLight startFrame={1276} endFrame={m.b4.to} angle={18} strength={0.44} />
      <VertigoLensRig x={0} y={0} width={ap.width} height={ap.height} startFrame={1284} endFrame={m.b4.to - 6} direction="pull" />
      <ViewfinderBadge text="后撤拉焦·背景挤近" x={64} y={36} opacity={easeOutCubic(seg(frame, 1280, 1292))} accent />
      <div
        style={{
          position: 'absolute',
          right: 64,
          top: 42,
          padding: '12px 24px',
          background: 'rgba(241,239,233,0.94)',
          border: `2px solid ${C.silver}`,
          fontFamily: FONT_MONO,
          fontSize: 32,
          fontWeight: 700,
          color: C.black,
        }}
      >
        DOOR SCALE: {Math.round(46 + 96 * b4PullP)}%
      </div>
    </div>
  );

  const beat4Scene = (
    <MontageCutTransition mode="shutter" startFrame={1276} endFrame={1288} outgoing={b4PushScene}>
      {b4ReverseScene}
    </MontageCutTransition>
  );

  // Beat 05: Side-by-Side Perceptual Comparison -> Iris into Closing Intertitle Finale
  const b5WalkP = easeInOutCubic(seg(frame, m.mWalkCloser, m.mExpectBigger + 26));
  const b5CompareScene = (
    <div style={{position: 'absolute', inset: 0, display: 'flex', background: '#18181d'}}>
      {/* Left: Normal approach (silhouette scales up as expected) */}
      <div style={{position: 'relative', flex: 1, borderRight: `3px solid ${C.silver}`, overflow: 'hidden'}}>
        <NoirStillFrame x={0} y={0} width={Math.round(ap.width / 2)} height={ap.height}>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'radial-gradient(ellipse at 50% 34%, #c2bfb7 0%, #64646c 44%, #1e1e24 90%)',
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
              <NoirSilhouette tone="#0c0c10" rim="#eae8e2" />
            </div>
          </div>
        </NoirStillFrame>
        <div
          style={{
            position: 'absolute',
            left: 36,
            bottom: 34,
            padding: '10px 20px',
            background: 'rgba(18,18,22,0.86)',
            border: `1.5px solid ${C.mid}`,
            fontFamily: FONT_MONO,
            fontSize: 30,
            color: C.silver,
          }}
        >
          NORMAL APPROACH · 人变大
        </div>
      </div>

      {/* Right: Vertigo Dolly-Zoom (shoulders pinned, corridor warps) */}
      <div style={{position: 'relative', flex: 1, overflow: 'hidden'}}>
        <VenetianBlindLight startFrame={m.b5.from} endFrame={1586} angle={-20} strength={0.32} />
        <VertigoLensRig
          x={0}
          y={0}
          width={Math.round(ap.width / 2)}
          height={ap.height}
          startFrame={m.b5.from + 20}
          endFrame={1582}
          direction="push"
        />
        <div
          style={{
            position: 'absolute',
            right: 36,
            bottom: 34,
            padding: '10px 20px',
            background: 'rgba(241,239,233,0.92)',
            border: `1.5px solid ${C.silver}`,
            fontFamily: FONT_MONO,
            fontSize: 30,
            fontWeight: 700,
            color: C.black,
          }}
        >
          DOLLY ZOOM · 主体钉住
        </div>
      </div>

      <ViewfinderBadge
        text="常态变大 vs 眩晕钉住"
        x={640}
        y={32}
        opacity={easeOutCubic(seg(frame, m.b5.from + 13, m.b5.from + 27))}
        accent
      />
    </div>
  );

  const finaleRingP = easeInOutCubic(seg(frame, m.b5.to - 42, m.b5.to));
  const b5FinaleScene = (
    <div style={{position: 'absolute', inset: 0}}>
      <VertigoLensRig x={0} y={0} width={ap.width} height={ap.height} startFrame={1588} endFrame={m.b5.to} direction="pull" />
      <VenetianBlindLight startFrame={1588} endFrame={m.b5.to} angle={-22} strength={0.62} />
      <SilentIntertitleCard
        x={380}
        y={126}
        width={1160}
        height={550}
        size={70}
        text={'先找不动的主体\n再看远处'}
        startFrame={1590}
        toFrame={m.b5.to}
      />
      {/* Graceful silver-rimmed closing aperture iris that frames the card without blacking out */}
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
    <MontageCutTransition mode="iris" startFrame={1588} endFrame={1604} outgoing={b5CompareScene}>
      {b5FinaleScene}
    </MontageCutTransition>
  );

  // Chain the 5 beats with MontageCutTransitions so transitions stay crisp and luminous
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
      <LetterboxStage tone={frame >= m.b4.from && frame < m.b5.from ? 'cobalt' : 'neutral'} grain={0.18} weave={1.1}>
        {activeScene}
      </LetterboxStage>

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
