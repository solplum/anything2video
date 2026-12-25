import React from 'react';
import {
  SPRING,
  clamp01,
  defineFilm,
  easeInOutCubic,
  easeOutCubic,
  fbm1,
  seg,
  smooth,
  springStep,
  useFilm,
  type BuildManifestContext,
  type ScriptJson,
  type TimeHelper,
  type Timeline,
} from '../../core';
import {
  ArticulatedPuppet,
  LampShiftTransition,
  OperaBannerPlaque,
  PercussionPulseRing,
  PuppetScreenStage,
  SHADOW_COLORS,
  ShadowSubtitles,
  emitShadowMoveEvent,
  emitShadowTextEvents,
  type PuppetLamp,
} from '../../styles/shadow-puppet';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "一盏油灯与三根竹签：皮影戏如何靠杠杆演活千军万马",
  "title": "幕布背后的杠杆魔法",
  "mood": "epic",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "先让观众看到军阵，再揭开手里的三根签",
      "visual": "铜色幕面先被一片人马剪影吞没，锣声骤停，特写切到一只手和三根竹签的轮廓。",
      "sourceIds": [],
      "narration": ["幕上杀来一队人马，幕后的手却只握着三根竹签。", "它们怎么做到让人抬手、转身，还能追着锣鼓跑？", "先请那位领头的将军，停在灯下给我们看看。"]
    },
    {
      "id": "B02",
      "intent": "分清托身与牵手的三处支点",
      "visual": "皮偶停在暖光中，主签与肩肘腕的销钉依次亮起，两根副签分别带动手腕。",
      "sourceIds": [],
      "narration": ["中间一根签托住身子，另外两根各牵着一只手。", "肩、肘和腕用销钉接在一起，能各自转动。", "先托稳躯干，再推右签，手腕往上走，肘就跟着弯。"]
    },
    {
      "id": "B03",
      "intent": "用一小段手势讲清枢轴与杆件如何传力",
      "visual": "锁住肩部销钉，截看竹签推动手臂的弧线；双签先交错再反向拉开，袖影作揖。",
      "sourceIds": [],
      "narration": ["销钉就像一个小支点，皮做的臂顺着它转过一段弧。", "双手的签一收一送，袖子便能合拢，也能猛地分开。", "靠一推一拉，同一个皮偶就有了两种脾气。"]
    },
    {
      "id": "B04",
      "intent": "用同一只影偶演示灯距造成的变化",
      "visual": "灯影掠过纸纤维，持偶贴纸时镂空花纹锐利，后撤向灯时幕影拉长，轮廓变软。",
      "sourceIds": [],
      "narration": ["把皮偶贴近幕布，脸上的小孔都看得清。", "再往灯边挪，投到布上的影子就放大，边缘也变软。", "同一个将军忽然占了半面幕，像一步跨到了阵前。"]
    },
    {
      "id": "B05",
      "intent": "用声光和少量影偶重新拼出开场的军阵",
      "visual": "同一组皮偶从幕边分批错位入画，鼓点催出连串步伐，结尾只留一盏灯与收回的竹签。",
      "sourceIds": [],
      "narration": ["鼓点一快，几个影偶轮番从幕边闯进来。", "近的掠过眼前，远的排成一线，阵势就多出几层。", "锣声收住，三根竹签落下，千军万马也跟着退场。"]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1674,
  "sentences": [
    {
      "id": "S01",
      "from": 27,
      "to": 115,
      "text": "幕上杀来一队人马，幕后的手却只握着三根竹签。",
      "subs": [
        {
          "from": 27,
          "to": 115,
          "text": "幕上杀来一队人马，幕后的手却只握着三根竹签。",
          "chars": [28, 33, 36, 41, 43, 45, 48, 52, 52, 59, 65, 69, 71, 78, 87, 91, 94, 97, 101, 104, 109, 109]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 124,
      "to": 222,
      "text": "它们怎么做到让人抬手、转身，还能追着锣鼓跑？",
      "subs": [
        {
          "from": 124,
          "to": 222,
          "text": "它们怎么做到让人抬手、转身，还能追着锣鼓跑？",
          "chars": [124, 128, 130, 134, 136, 140, 145, 155, 158, 164, 164, 176, 180, 180, 195, 198, 202, 206, 208, 212, 215, 215]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 237,
      "to": 319,
      "text": "先请那位领头的将军，停在灯下给我们看看。",
      "subs": [
        {
          "from": 237,
          "to": 319,
          "text": "先请那位领头的将军，停在灯下给我们看看。",
          "chars": [239, 242, 247, 249, 252, 255, 259, 262, 266, 266, 278, 282, 286, 289, 293, 306, 308, 310, 313, 313]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S04",
      "from": 352,
      "to": 432,
      "text": "中间一根签托住身子，另外两根各牵着一只手。",
      "subs": [
        {
          "from": 352,
          "to": 432,
          "text": "中间一根签托住身子，另外两根各牵着一只手。",
          "chars": [354, 358, 363, 365, 368, 373, 377, 381, 384, 384, 393, 399, 402, 405, 409, 413, 416, 420, 421, 424, 424]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 441,
      "to": 541,
      "text": "肩、肘和腕用销钉接在一起，能各自转动。",
      "subs": [
        {
          "from": 441,
          "to": 541,
          "text": "肩、肘和腕用销钉接在一起，能各自转动。",
          "chars": [441, 441, 458, 464, 476, 480, 490, 496, 500, 504, 507, 509, 509, 520, 525, 528, 530, 535, 535]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S06",
      "from": 550,
      "to": 657,
      "text": "先托稳躯干，再推右签，手腕往上走，肘就跟着弯。",
      "subs": [
        {
          "from": 550,
          "to": 657,
          "text": "先托稳躯干，再推右签，手腕往上走，肘就跟着弯。",
          "chars": [550, 556, 562, 565, 571, 571, 585, 589, 593, 597, 597, 605, 613, 618, 621, 625, 625, 637, 641, 644, 648, 650, 650]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S07",
      "from": 700,
      "to": 806,
      "text": "销钉就像一个小支点，皮做的臂顺着它转过一段弧。",
      "subs": [
        {
          "from": 700,
          "to": 806,
          "text": "销钉就像一个小支点，皮做的臂顺着它转过一段弧。",
          "chars": [702, 708, 711, 717, 720, 722, 724, 729, 732, 732, 749, 753, 757, 760, 766, 777, 780, 783, 788, 790, 792, 797, 797]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S08",
      "from": 815,
      "to": 911,
      "text": "双手的签一收一送，袖子便能合拢，也能猛地分开。",
      "subs": [
        {
          "from": 815,
          "to": 911,
          "text": "双手的签一收一送，袖子便能合拢，也能猛地分开。",
          "chars": [816, 821, 827, 829, 834, 837, 843, 846, 846, 857, 863, 865, 868, 872, 877, 877, 886, 890, 894, 898, 900, 905, 905]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S09",
      "from": 920,
      "to": 1009,
      "text": "靠一推一拉，同一个皮偶就有了两种脾气。",
      "subs": [
        {
          "from": 920,
          "to": 1009,
          "text": "靠一推一拉，同一个皮偶就有了两种脾气。",
          "chars": [921, 926, 930, 934, 939, 939, 952, 956, 959, 962, 966, 973, 984, 988, 991, 994, 999, 1003, 1003]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S10",
      "from": 1047,
      "to": 1122,
      "text": "把皮偶贴近幕布，脸上的小孔都看得清。",
      "subs": [
        {
          "from": 1047,
          "to": 1122,
          "text": "把皮偶贴近幕布，脸上的小孔都看得清。",
          "chars": [1049, 1053, 1059, 1062, 1065, 1069, 1073, 1073, 1087, 1091, 1094, 1098, 1101, 1106, 1108, 1112, 1114, 1114]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S11",
      "from": 1131,
      "to": 1229,
      "text": "再往灯边挪，投到布上的影子就放大，边缘也变软。",
      "subs": [
        {
          "from": 1131,
          "to": 1229,
          "text": "再往灯边挪，投到布上的影子就放大，边缘也变软。",
          "chars": [1131, 1136, 1140, 1144, 1148, 1148, 1163, 1166, 1169, 1173, 1176, 1178, 1183, 1185, 1188, 1193, 1193, 1200, 1207, 1212, 1215, 1220, 1220]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S12",
      "from": 1238,
      "to": 1329,
      "text": "同一个将军忽然占了半面幕，像一步跨到了阵前。",
      "subs": [
        {
          "from": 1238,
          "to": 1329,
          "text": "同一个将军忽然占了半面幕，像一步跨到了阵前。",
          "chars": [1238, 1243, 1246, 1248, 1253, 1259, 1263, 1266, 1271, 1273, 1276, 1281, 1281, 1294, 1300, 1303, 1307, 1312, 1314, 1316, 1321, 1321]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S13",
      "from": 1354,
      "to": 1427,
      "text": "鼓点一快，几个影偶轮番从幕边闯进来。",
      "subs": [
        {
          "from": 1354,
          "to": 1427,
          "text": "鼓点一快，几个影偶轮番从幕边闯进来。",
          "chars": [1356, 1359, 1363, 1366, 1366, 1381, 1384, 1386, 1391, 1395, 1398, 1403, 1406, 1410, 1413, 1418, 1422, 1422]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S14",
      "from": 1436,
      "to": 1524,
      "text": "近的掠过眼前，远的排成一线，阵势就多出几层。",
      "subs": [
        {
          "from": 1436,
          "to": 1524,
          "text": "近的掠过眼前，远的排成一线，阵势就多出几层。",
          "chars": [1437, 1441, 1444, 1447, 1450, 1454, 1454, 1469, 1473, 1475, 1479, 1483, 1486, 1486, 1495, 1500, 1503, 1507, 1511, 1514, 1518, 1518]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S15",
      "from": 1533,
      "to": 1620,
      "text": "锣声收住，三根竹签落下，千军万马也跟着退场。",
      "subs": [
        {
          "from": 1533,
          "to": 1620,
          "text": "锣声收住，三根竹签落下，千军万马也跟着退场。",
          "chars": [1535, 1538, 1543, 1547, 1547, 1556, 1561, 1564, 1569, 1573, 1577, 1577, 1586, 1590, 1595, 1598, 1601, 1605, 1608, 1610, 1615, 1615]
        }
      ],
      "beatId": "B05"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "先让观众看到军阵，再揭开手里的三根签",
      "from": 1,
      "to": 339,
      "sentenceStartIdx": 0,
      "sentenceCount": 3
    },
    {
      "id": "B02",
      "intent": "分清托身与牵手的三处支点",
      "from": 340,
      "to": 687,
      "sentenceStartIdx": 3,
      "sentenceCount": 3
    },
    {
      "id": "B03",
      "intent": "用一小段手势讲清枢轴与杆件如何传力",
      "from": 688,
      "to": 1034,
      "sentenceStartIdx": 6,
      "sentenceCount": 3
    },
    {
      "id": "B04",
      "intent": "用同一只影偶演示灯距造成的变化",
      "from": 1035,
      "to": 1341,
      "sentenceStartIdx": 9,
      "sentenceCount": 3
    },
    {
      "id": "B05",
      "intent": "用声光和少量影偶重新拼出开场的军阵",
      "from": 1342,
      "to": 1674,
      "sentenceStartIdx": 12,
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

function computeCues(time: TimeHelper) {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');
  const gongStop = time.mark('锣声收住', {beatId: 'B05'});
  return {
    b1,
    b2,
    b3,
    b4,
    b5,
    vanguardSweepEnd: gongStop + 14,
    m: {
      army: time.mark('一队人马', {beatId: 'B01'}),
      threeRods: time.mark('三根竹签', {beatId: 'B01'}),
      liftHand: time.mark('抬手', {beatId: 'B01'}),
      turnBody: time.mark('转身', {beatId: 'B01'}),
      drumsGongs: time.mark('锣鼓', {beatId: 'B01'}),
      general: time.mark('领头的将军', {beatId: 'B01'}),
      underLamp: time.mark('停在灯下', {beatId: 'B01'}),
      holdTorso: time.mark('托住身子', {beatId: 'B02'}),
      twoHands: time.mark('各牵着一只手', {beatId: 'B02'}),
      pins: time.mark('销钉', {beatId: 'B02'}),
      steadyTorso: time.mark('先托稳躯干', {beatId: 'B02'}),
      pushRightRod: time.mark('推右签', {beatId: 'B02'}),
      wristUp: time.mark('手腕往上走', {beatId: 'B02'}),
      elbowBend: time.mark('肘就跟着弯', {beatId: 'B02'}),
      fulcrum: time.mark('一个小支点', {beatId: 'B03'}),
      sweepArc: time.mark('转过一段弧', {beatId: 'B03'}),
      inOut: time.mark('一收一送', {beatId: 'B03'}),
      closeSleeves: time.mark('合拢', {beatId: 'B03'}),
      splitWide: time.mark('猛地分开', {beatId: 'B03'}),
      twoMoods: time.mark('两种脾气', {beatId: 'B03'}),
      nearScreen: time.mark('贴近幕布', {beatId: 'B04'}),
      moveToLamp: time.mark('往灯边挪', {beatId: 'B04'}),
      shadowGrow: time.mark('影子就放大', {beatId: 'B04'}),
      halfScreen: time.mark('半面幕', {beatId: 'B04'}),
      vanguard: time.mark('阵前', {beatId: 'B04'}),
      fastDrums: time.mark('鼓点一快', {beatId: 'B05'}),
      chargeIn: time.mark('闯进来', {beatId: 'B05'}),
      nearSweep: time.mark('近的掠过眼前', {beatId: 'B05'}),
      farLine: time.mark('远的排成一线', {beatId: 'B05'}),
      gongStop,
      rodsDrop: time.mark('三根竹签落下', {beatId: 'B05'}),
      retreat: time.mark('退场', {beatId: 'B05'}),
    },
  };
}

function lerpLamp(a: PuppetLamp, b: PuppetLamp, p: number): PuppetLamp {
  const t = smooth(clamp01(p));
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    intensity: (a.intensity ?? 1) * (1 - t) + (b.intensity ?? 1) * t,
  };
}

function lampForFrame(frame: number, cues: ReturnType<typeof computeCues>): PuppetLamp {
  const {b1, b2, b3, b4, b5, m} = cues;
  if (frame <= b1.to) {
    if (frame < m.threeRods) {
      return lerpLamp({x: 0.74, y: 0.36, intensity: 0.96}, {x: 0.44, y: 0.44, intensity: 1.02}, seg(frame, b1.from, m.threeRods));
    }
    if (frame < m.general) {
      return lerpLamp({x: 0.44, y: 0.44, intensity: 1.02}, {x: 0.56, y: 0.40, intensity: 0.98}, seg(frame, m.threeRods, m.general));
    }
    return lerpLamp({x: 0.56, y: 0.40, intensity: 0.98}, {x: 0.50, y: 0.42, intensity: 1.04}, seg(frame, m.general, b1.to));
  }
  if (frame <= b2.to) {
    if (frame < m.pins) {
      return lerpLamp({x: 0.34, y: 0.38, intensity: 1.04}, {x: 0.48, y: 0.36, intensity: 1.05}, seg(frame, b2.from, m.pins));
    }
    return lerpLamp({x: 0.48, y: 0.36, intensity: 1.05}, {x: 0.42, y: 0.42, intensity: 1.02}, seg(frame, m.pins, b2.to));
  }
  if (frame <= b3.to) {
    if (frame < m.closeSleeves) {
      return lerpLamp({x: 0.40, y: 0.40, intensity: 1.02}, {x: 0.60, y: 0.38, intensity: 1.04}, seg(frame, b3.from, m.closeSleeves));
    }
    return lerpLamp({x: 0.60, y: 0.38, intensity: 1.04}, {x: 0.46, y: 0.40, intensity: 1.05}, seg(frame, m.closeSleeves, b3.to));
  }
  if (frame <= b4.to) {
    return lerpLamp({x: 0.34, y: 0.44, intensity: 1.04}, {x: 0.72, y: 0.36, intensity: 0.96}, seg(frame, b4.from, b4.to));
  }
  if (frame < m.gongStop) {
    return lerpLamp({x: 0.62, y: 0.38, intensity: 1.00}, {x: 0.44, y: 0.40, intensity: 1.04}, seg(frame, b5.from, m.gongStop));
  }
  return lerpLamp({x: 0.44, y: 0.40, intensity: 1.04}, {x: 0.50, y: 0.46, intensity: 0.84}, seg(frame, m.gongStop, b5.to));
}

const OpenworkMountainRidge: React.FC<{shiftX: number; opacity?: number}> = ({shiftX, opacity = 0.34}) => (
  <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    {/* Distant layered karst-style ink mountain silhouette */}
    <g transform={`translate(${(shiftX * 0.45).toFixed(1)} 0)`} opacity={opacity * 0.65}>
      <path
        d="M-240 870 Q-80 650 80 620 Q230 590 360 690 Q520 500 690 540 Q840 570 980 675 Q1160 470 1330 520 Q1520 575 1680 650 Q1860 515 2160 660 V870 Z"
        fill="#663714"
      />
    </g>

    {/* Midground carved shadow-puppet mountain ridge with cliff pine & ancient pass watchtower ("关楼") */}
    <g transform={`translate(${shiftX.toFixed(1)} 0)`} opacity={opacity}>
      <path
        d="M-240 875 L-40 705 L140 740 L330 595 L480 670 L660 548 L860 695 L1080 565 L1270 675 L1510 535 L1760 660 L2160 875 Z
           M320 645 L332 622 L344 645 L332 664 Z
           M646 602 L660 574 L676 602 L660 622 Z
           M1066 620 L1080 594 L1094 620 L1080 638 Z"
        fill={SHADOW_COLORS.wood}
        fillRule="evenodd"
      />
      {/* Carved cliff pine silhouettes */}
      {[
        {px: 380, py: 618, s: 1},
        {px: 1125, py: 580, s: 0.92},
      ].map((p, idx) => (
        <g key={idx} transform={`translate(${p.px} ${p.py}) scale(${p.s})`}>
          <path d="M0 40 Q-6 18 4 -12 Q10 -28 24 -34" fill="none" stroke={SHADOW_COLORS.wood} strokeWidth={5} strokeLinecap="round" />
          <ellipse cx={26} cy={-36} rx={30} ry={11} fill={SHADOW_COLORS.wood} />
          <ellipse cx={-6} cy={-16} rx={22} ry={9} fill={SHADOW_COLORS.wood} />
        </g>
      ))}
      {/* Ancient silhouetted pass watchtower ("关楼") on right peak with warm amber window cutouts */}
      <g transform="translate(1510 535)">
        <path
          d="M-54 12 H54 L46 -26 H-46 Z M-66 -26 L0 -56 L66 -26 L50 -20 H-50 Z M-46 -46 L0 -76 L46 -46 Z"
          fill={SHADOW_COLORS.wood}
        />
        <rect x={-18} y={-16} width={10} height={14} rx={2} fill={SHADOW_COLORS.lampCore} opacity={0.85} />
        <rect x={8} y={-16} width={10} height={14} rx={2} fill={SHADOW_COLORS.lampCore} opacity={0.85} />
      </g>
      {/* Carved auspicious cloud scroll line */}
      <path
        d="M120 795 Q360 725 620 775 T1180 765 T1780 790"
        fill="none"
        stroke={SHADOW_COLORS.brass}
        strokeWidth={2.4}
        strokeDasharray="16 12"
        opacity={0.55}
      />
    </g>
  </svg>
);

const subscribeNoop = () => () => {};

type WarBannerFlag = {
  x: number;
  y: number;
  h: number;
  color: string;
  phase: number;
};

function drawWarBanners(
  ctx: CanvasRenderingContext2D,
  flags: WarBannerFlag[],
  frame: number,
  shiftX: number,
  opacity: number,
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 1920, 910);
  ctx.save();
  ctx.translate(Number(shiftX.toFixed(1)), 0);
  for (let idx = 0; idx < flags.length; idx++) {
    const f = flags[idx];
    const gust = fbm1(`banner-${idx}`, frame / 11, 3);
    const flutter = Math.sin(frame * 0.22 + f.phase) * 14 + gust * 14;
    const sway = Number((fbm1(`flag-sway-${idx}`, frame / 20, 2) * 7).toFixed(2));
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.translate(0, f.h);
    ctx.rotate((sway * Math.PI) / 180);
    ctx.translate(0, -f.h);

    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = SHADOW_COLORS.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.lineTo(0, f.h);
    ctx.stroke();

    // Spearhead finial & filled crimson horsehair tassel ("红缨")
    ctx.fillStyle = SHADOW_COLORS.ink;
    ctx.fill(new Path2D('M-7 -34 L0 -74 L7 -34 L0 -18 Z'));

    ctx.save();
    ctx.globalAlpha = opacity * 0.92;
    ctx.fillStyle = SHADOW_COLORS.crimson;
    ctx.fill(new Path2D('M-4 -22 L-13 6 L-6 12 L0 -6 L6 12 L13 6 L4 -22 Z'));
    ctx.restore();

    ctx.fillStyle = SHADOW_COLORS.brass;
    ctx.beginPath();
    ctx.arc(0, -21, 4, 0, Math.PI * 2);
    ctx.fill();

    // Serrated swallowtail opera pennant ("牙旗") with carved openwork medallion
    const pennant = new Path2D(
      `M3 6 Q${72} ${-10 + flutter * 0.5} ${148} ${10 + flutter}
       L${116} ${44 + flutter * 0.65} L${146} ${76 + flutter * 0.85}
       L${114} ${104 + flutter * 0.6} L${140} ${132 + flutter}
       Q${72} ${142 + flutter * 0.4} 3 122 Z
       M38 42 L62 30 L88 56 L62 84 Z`,
    );
    ctx.save();
    ctx.globalAlpha = opacity * 0.82;
    ctx.fillStyle = f.color;
    ctx.fill(pennant, 'evenodd');
    ctx.restore();

    ctx.strokeStyle = SHADOW_COLORS.ink;
    ctx.lineWidth = 2.4;
    ctx.stroke(pennant);

    ctx.save();
    ctx.globalAlpha = opacity * 0.75;
    ctx.strokeStyle = SHADOW_COLORS.brassHighlight;
    ctx.lineWidth = 2;
    ctx.stroke(new Path2D(`M12 18 Q${66} ${6 + flutter * 0.45} ${118} ${20 + flutter * 0.8}`));
    ctx.restore();

    ctx.restore();
  }
  ctx.restore();
}

const WarBannersCanvas: React.FC<{
  flags: WarBannerFlag[];
  frame: number;
  shiftX: number;
  opacity: number;
}> = ({flags, frame, shiftX, opacity}) => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = el.getContext('2d', {willReadFrequently: true});
    if (ctx) drawWarBanners(ctx, flags, frame, shiftX, opacity);
  });
  return (
    <canvas
      ref={ref}
      width={1920}
      height={910}
      aria-hidden="true"
      style={{position: 'absolute', inset: 0, width: 1920, height: 910, pointerEvents: 'none'}}
    />
  );
};

const WarBannersLayer: React.FC<{
  frame: number; shiftX: number; opacity: number; goldFlagDrop?: number;
}> = ({frame, shiftX, opacity, goldFlagDrop = 0}) => {
  const server = React.useSyncExternalStore(subscribeNoop, () => false, () => true);
  if (opacity <= 0.01) return null;
  const flags: WarBannerFlag[] = [
    {x: 340, y: 165, h: 465, color: SHADOW_COLORS.crimson, phase: 0},
    {x: 780, y: 138, h: 492, color: SHADOW_COLORS.turquoise, phase: 1.4},
    {x: 1240, y: 162, h: 472, color: SHADOW_COLORS.crimson, phase: 2.8},
    {x: 1580, y: 152 + goldFlagDrop, h: 462 - goldFlagDrop, color: SHADOW_COLORS.gold, phase: 4.1},
  ];
  if (!server) {
    return <WarBannersCanvas flags={flags} frame={frame} shiftX={shiftX} opacity={opacity} />;
  }
  return (
    <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <g transform={`translate(${shiftX.toFixed(1)} 0)`}>
        {flags.map((f, idx) => {
          const gust = fbm1(`banner-${idx}`, frame / 11, 3);
          const flutter = Math.sin(frame * 0.22 + f.phase) * 14 + gust * 14;
          const sway = fbm1(`flag-sway-${idx}`, frame / 20, 2) * 7;
          return (
            <g key={idx} transform={`translate(${f.x} ${f.y}) rotate(${sway.toFixed(2)} 0 ${f.h})`}>
              <line x1={0} y1={-38} x2={0} y2={f.h} stroke={SHADOW_COLORS.ink} strokeWidth={5.5} strokeOpacity={opacity} />
              {/* Spearhead finial & filled crimson horsehair tassel ("红缨") */}
              <path d="M-7 -34 L0 -74 L7 -34 L0 -18 Z" fill={SHADOW_COLORS.ink} fillOpacity={opacity} />
              <path d="M-4 -22 L-13 6 L-6 12 L0 -6 L6 12 L13 6 L4 -22 Z" fill={SHADOW_COLORS.crimson} fillOpacity={opacity * 0.92} />
              <circle cx={0} cy={-21} r={4} fill={SHADOW_COLORS.brass} fillOpacity={opacity} />
              {/* Serrated swallowtail opera pennant ("牙旗") with carved openwork medallion */}
              <path
                d={`M3 6 Q${72} ${-10 + flutter * 0.5} ${148} ${10 + flutter}
                    L${116} ${44 + flutter * 0.65} L${146} ${76 + flutter * 0.85}
                    L${114} ${104 + flutter * 0.6} L${140} ${132 + flutter}
                    Q${72} ${142 + flutter * 0.4} 3 122 Z
                    M38 42 L62 30 L88 56 L62 84 Z`}
                fill={f.color}
                fillOpacity={opacity * 0.82}
                fillRule="evenodd"
                stroke={SHADOW_COLORS.ink}
                strokeWidth={2.4}
                strokeOpacity={opacity}
              />
              <path
                d={`M12 18 Q${66} ${6 + flutter * 0.45} ${118} ${20 + flutter * 0.8}`}
                fill="none"
                stroke={SHADOW_COLORS.brassHighlight}
                strokeWidth={2}
                strokeOpacity={opacity * 0.75}
              />
            </g>
          );
        })}
      </g>
    </svg>
  );
};

const ThreeRodsHandOverlay: React.FC<{
  rise: number;
  rockDeg: number;
  rodLift: number;
  cx: number;
}> = ({rise, rockDeg, rodLift, cx}) => {
  if (rise <= 0.01) return null;
  const baseY = 890 - rise * 310;
  return (
    <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <g transform={`translate(${cx} ${baseY.toFixed(1)}) rotate(${rockDeg.toFixed(2)} 0 180)`}>
        {/* Three fanned knotted bamboo rods with brass eyelets */}
        {[-1, 0, 1].map((slot) => {
          const angle = slot * 22;
          const lift = slot === 1 ? -rodLift : slot === -1 ? rodLift * 0.6 : 0;
          return (
            <g key={slot} transform={`translate(${slot * 26} ${lift.toFixed(1)}) rotate(${angle} 0 130)`}>
              <rect x={-5.5} y={-244} width={11} height={415} rx={4} fill={SHADOW_COLORS.bamboo} stroke={SHADOW_COLORS.ink} strokeWidth={2.4} />
              {[-165, -70, 25, 120].map((ny) => (
                <path key={ny} d={`M-7.5 ${ny} H7.5`} stroke={SHADOW_COLORS.brassHighlight} strokeWidth={3} />
              ))}
              <circle cx={0} cy={-248} r={11} fill={SHADOW_COLORS.brass} stroke={SHADOW_COLORS.ink} strokeWidth={2.4} />
              <circle cx={0} cy={-248} r={4} fill={SHADOW_COLORS.lampCore} />
            </g>
          );
        })}
        {/* Sculpted puppeteer hand silhouette with articulated fingers gripping the 3 rods */}
        <path
          d="M-66 154 Q-88 102 -64 68 Q-46 50 -28 66 L-18 46 Q-2 36 10 54 L22 44 Q44 42 54 64 L66 60 Q86 72 74 146 L58 265 H-50 Z
             M-26 98 L0 84 L26 100 L0 126 Z"
          fill={SHADOW_COLORS.ink}
          fillOpacity={0.94}
          fillRule="evenodd"
          stroke={SHADOW_COLORS.brass}
          strokeWidth={2.6}
        />
        <path
          d="M-36 122 Q0 108 38 122"
          fill="none"
          stroke={SHADOW_COLORS.brassHighlight}
          strokeWidth={2}
          opacity={0.65}
        />
      </g>
    </svg>
  );
};

const JointCalloutOverlay: React.FC<{
  cx: number;
  cy: number;
  scale: number;
  rightArm: number;
  rightElbow: number;
  torsoGlow: number;
  handsGlow: number;
  pinsGlow: number;
  pushGlow: number;
  frame: number;
}> = ({cx, cy, scale, rightArm, rightElbow, torsoGlow, handsGlow, pinsGlow, pushGlow, frame}) => {
  const downFrom = (x: number, y: number, len: number, deg: number): [number, number] => {
    const r = (deg * Math.PI) / 180;
    return [x - len * Math.sin(r), y + len * Math.cos(r)];
  };
  const shoulder: [number, number] = [cx + 34 * scale, cy + 8 * scale];
  const elbow = downFrom(shoulder[0], shoulder[1], 55 * scale, rightArm);
  const wrist = downFrom(elbow[0], elbow[1], 59 * scale, rightArm + rightElbow);
  const torsoPin: [number, number] = [cx, cy + 6 * scale];
  const rodBaseY = cy + 440 * scale;
  const pulse = 1 + 0.12 * Math.sin(frame * 0.25);

  return (
    <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {/* Main torso rod highlight */}
      {torsoGlow > 0.01 && (
        <g opacity={torsoGlow}>
          <line x1={torsoPin[0]} y1={torsoPin[1]} x2={torsoPin[0] - 27 * scale} y2={rodBaseY}
            stroke={SHADOW_COLORS.brassHighlight} strokeWidth={9} strokeLinecap="round" opacity={0.58} />
          <line x1={torsoPin[0]} y1={torsoPin[1]} x2={torsoPin[0] - 27 * scale} y2={rodBaseY}
            stroke={SHADOW_COLORS.crimson} strokeWidth={3} strokeDasharray="12 8" />
          <circle cx={torsoPin[0]} cy={torsoPin[1]} r={25 * pulse} fill="none" stroke={SHADOW_COLORS.brassHighlight} strokeWidth={4} />
        </g>
      )}
      {/* Twin hand rods highlight */}
      {handsGlow > 0.01 && (
        <g opacity={handsGlow}>
          <line x1={wrist[0]} y1={wrist[1]} x2={cx + 146 * scale} y2={rodBaseY}
            stroke="#5eead4" strokeWidth={7} strokeLinecap="round" opacity={0.55} />
          <circle cx={wrist[0]} cy={wrist[1]} r={20 * pulse} fill="none" stroke="#5eead4" strokeWidth={3.5} />
        </g>
      )}
      {/* Three brass joint rings: shoulder, elbow, wrist */}
      {pinsGlow > 0.01 && (
        <g opacity={pinsGlow}>
          {[shoulder, elbow, wrist].map(([px, py], i) => {
            const ringR = (22 + i * 3) * (1 + 0.1 * Math.sin(frame * 0.28 + i * 1.3));
            return (
              <g key={i}>
                <circle cx={px} cy={py} r={ringR} fill="none" stroke={SHADOW_COLORS.lampCore} strokeWidth={3.5} strokeDasharray="8 6" />
                <circle cx={px} cy={py} r={10} fill={SHADOW_COLORS.brass} stroke={SHADOW_COLORS.ink} strokeWidth={2.5} />
              </g>
            );
          })}
          <path d={`M${shoulder[0]} ${shoulder[1]} L${elbow[0]} ${elbow[1]} L${wrist[0]} ${wrist[1]}`}
            fill="none" stroke={SHADOW_COLORS.lampCore} strokeWidth={3} strokeDasharray="10 8" opacity={0.85} />
        </g>
      )}
      {/* Push-up force chevron along right rod */}
      {pushGlow > 0.01 && (
        <g opacity={pushGlow}>
          {[0, 1, 2].map((k) => {
            const shift = ((frame * 3 + k * 42) % 126);
            const ay = wrist[1] + 155 - shift;
            const ax = wrist[0] + 45;
            return (
              <path key={k} d={`M${ax - 16} ${ay + 14} L${ax} ${ay - 4} L${ax + 16} ${ay + 14}`}
                fill="none" stroke={SHADOW_COLORS.brassHighlight} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
            );
          })}
        </g>
      )}
    </svg>
  );
};

const LeverArcDiagram: React.FC<{
  armAngle: number;
  spreadMode: number;
  reveal: number;
}> = ({armAngle, spreadMode, reveal}) => {
  if (reveal <= 0.01) return null;
  const ox = 1410;
  const oy = 385;
  const r = 175;
  const rad = ((armAngle + 90) * Math.PI) / 180;
  const tx = ox + r * Math.cos(rad);
  const ty = oy + r * Math.sin(rad);
  return (
    <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <g opacity={reveal}>
        {/* Openwork bronze theatrical protractor */}
      <circle cx={ox} cy={oy} r={r + 24} fill="none" stroke={SHADOW_COLORS.wood} strokeWidth={3} strokeDasharray="12 10" opacity={0.55} />
      <circle cx={ox} cy={oy} r={r - 22} fill="none" stroke={SHADOW_COLORS.brass} strokeWidth={1.6} opacity={0.45} />
      <path
        d={`M${ox - r} ${oy} A${r} ${r} 0 1 1 ${ox + r} ${oy}`}
        fill="none"
        stroke={SHADOW_COLORS.crimson}
        strokeWidth={12}
        strokeLinecap="round"
        opacity={0.82}
      />
      {[-150, -120, -90, -60, -30, 0].map((deg) => {
        const a = (deg * Math.PI) / 180;
        return (
          <line
            key={deg}
            x1={ox + (r - 18) * Math.cos(a)}
            y1={oy + (r - 18) * Math.sin(a)}
            x2={ox + (r + 12) * Math.cos(a)}
            y2={oy + (r + 12) * Math.sin(a)}
            stroke={SHADOW_COLORS.ink}
            strokeWidth={3}
          />
        );
      })}
      {/* Sweeping leather arm bar & bamboo driver */}
      <line x1={ox} y1={oy} x2={tx} y2={ty} stroke={SHADOW_COLORS.ink} strokeWidth={14} strokeLinecap="round" />
      <line x1={ox} y1={oy} x2={tx} y2={ty} stroke={SHADOW_COLORS.brassHighlight} strokeWidth={6} strokeLinecap="round" />
      <line x1={tx} y1={ty} x2={tx + 46} y2={oy + 225} stroke={SHADOW_COLORS.bamboo} strokeWidth={5} />
      {/* Center fulcrum pin */}
      <circle cx={ox} cy={oy} r={19} fill={SHADOW_COLORS.brass} stroke={SHADOW_COLORS.ink} strokeWidth={4} />
      <circle cx={ox} cy={oy} r={6} fill={SHADOW_COLORS.ink} />
      {/* Endpoint driver ring */}
      <circle cx={tx} cy={ty} r={12} fill={spreadMode > 0.5 ? SHADOW_COLORS.crimson : SHADOW_COLORS.turquoise} stroke={SHADOW_COLORS.ink} strokeWidth={3} />
      </g>
    </svg>
  );
};

const OpticalBenchDiagram: React.FC<{
  distanceNorm: number;
  frame: number;
}> = ({distanceNorm, frame}) => {
  // Side-view optical projection diagram inside left half of screen (x=215..750, y=260..635)
  const lampX = 270;
  const lampY = 445;
  const screenX = 710;
  const puppetX = screenX - 45 - distanceNorm * 275; // near screen -> near lamp
  const puppetHalfH = 56;
  const ratio = (screenX - lampX) / Math.max(40, puppetX - lampX);
  const shadowHalfH = Math.min(185, puppetHalfH * ratio);
  const flameH = 26 + fbm1('bench-flame', frame / 8, 3) * 6;

  return (
    <svg width={1920} height={910} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {/* Backlit parchment theatrical diagram frame */}
      <rect x={210} y={248} width={540} height={396} rx={6} fill="#fae2a8c8" stroke={SHADOW_COLORS.wood} strokeWidth={3.5} />
      <rect x={218} y={256} width={524} height={380} rx={3} fill="none" stroke={SHADOW_COLORS.crimson} strokeWidth={1.4} opacity={0.6} />
      <line x1={245} y1={608} x2={725} y2={608} stroke={SHADOW_COLORS.wood} strokeWidth={3} strokeDasharray="10 8" opacity={0.6} />

      {/* Diverging light cone from lamp through puppet to screen */}
      <polygon
        points={`${lampX},${lampY} ${screenX},${lampY - shadowHalfH} ${screenX},${lampY + shadowHalfH}`}
        fill="#ffdc7a"
        opacity={0.4}
      />
      <line x1={lampX} y1={lampY} x2={screenX} y2={lampY - shadowHalfH} stroke={SHADOW_COLORS.crimson} strokeWidth={2.5} strokeDasharray="9 7" />
      <line x1={lampX} y1={lampY} x2={screenX} y2={lampY + shadowHalfH} stroke={SHADOW_COLORS.crimson} strokeWidth={2.5} strokeDasharray="9 7" />

      {/* Bronze oil lamp icon */}
      <ellipse cx={lampX} cy={lampY + 38} rx={28} ry={10} fill={SHADOW_COLORS.ink} />
      <path d={`M${lampX - 18} ${lampY + 36} Q${lampX} ${lampY + 12} ${lampX + 18} ${lampY + 36} Z`} fill={SHADOW_COLORS.amber} stroke={SHADOW_COLORS.ink} strokeWidth={2} />
      <path d={`M${lampX} ${lampY + 14} Q${lampX - 14} ${lampY - flameH * 0.4} ${lampX} ${lampY - flameH} Q${lampX + 14} ${lampY - flameH * 0.4} ${lampX} ${lampY + 14} Z`}
        fill="#ff9f1c" stroke={SHADOW_COLORS.crimson} strokeWidth={2} />
      <circle cx={lampX} cy={lampY - 2} r={22} fill={SHADOW_COLORS.lampCore} opacity={0.42} />

      {/* Puppet slice sliding on rail */}
      <rect x={puppetX - 7} y={lampY - puppetHalfH} width={14} height={puppetHalfH * 2} rx={5}
        fill={SHADOW_COLORS.crimson} stroke={SHADOW_COLORS.ink} strokeWidth={2.5} />
      <line x1={puppetX} y1={lampY + puppetHalfH} x2={puppetX} y2={608} stroke={SHADOW_COLORS.bamboo} strokeWidth={4} />
      <circle cx={puppetX} cy={608} r={7} fill={SHADOW_COLORS.brass} stroke={SHADOW_COLORS.ink} strokeWidth={2} />

      {/* Oiled screen wall & magnified shadow bar */}
      <rect x={screenX} y={262} width={12} height={352} fill={SHADOW_COLORS.wood} />
      <rect x={screenX - 10} y={lampY - shadowHalfH} width={10} height={shadowHalfH * 2} rx={3}
        fill={SHADOW_COLORS.ink} opacity={0.86} />
    </svg>
  );
};

const B2_GENERAL = {x: 820, y: 350, scale: 1.75};

const ShadowPuppetDemoScene: React.FC = () => {
  const {frame, fps = 30, time, width, height, safeBottom} = useFilm();
  const portrait = height > width;
  const stageScale = portrait ? width / 1920 : 1;
  const stageTop = portrait ? Math.round((safeBottom - 910 * stageScale) / 2) : 0;
  const cues = React.useMemo(() => computeCues(time), [time]);
  const {b1, b2, b3, b4, b5, m, vanguardSweepEnd} = cues;
  const lamp = lampForFrame(frame, cues);

  // Beat 1 state: surging army -> 3 bamboo rods -> lead general halts & turns cleanly
  const b1Active = frame >= b1.from && frame <= b1.to;
  const armyPart = frame >= m.threeRods - 6 ? springStep((frame - (m.threeRods - 6)) / fps, SPRING.gentle) : 0;
  const handRise = (frame >= m.threeRods - 4 ? springStep((frame - (m.threeRods - 4)) / fps, SPRING.snappy) : 0)
    * (1 - easeInOutCubic(seg(frame, m.general - 14, m.general + 12)));
  const rodRock = (fbm1('rod-rock', frame / 14, 2) * 10 + Math.sin((frame - m.threeRods) * 0.14) * 5)
    * (1 - seg(frame, m.general - 10, m.general + 10));
  const rodLift = (frame >= m.liftHand - 4 ? springStep((frame - (m.liftHand - 4)) / fps, SPRING.bouncy) : 0) * 34;
  const leadEnter = frame >= m.general - 18 ? springStep((frame - (m.general - 18)) / fps * 0.9, SPRING.gentle) : 0;
  const turnWave = seg(frame, m.turnBody, m.turnBody + 28);
  const b1Facing: 'left' | 'right' = turnWave > 0.35 && turnWave < 0.8 ? 'left' : 'right';

  // Beat 2 state: push right rod -> lagged wrist/elbow follow-through -> gentle settling breath
  const b2Active = frame >= b2.from && frame <= b2.to;
  const pushP = frame >= m.pushRightRod - 6 ? springStep((frame - (m.pushRightRod - 6)) / fps * 0.72, SPRING.gentle) : 0;
  const pushLag = frame >= m.pushRightRod - 2 ? springStep((frame - (m.pushRightRod - 2)) / fps * 0.72, SPRING.gentle) : 0;
  const b2Breath = fbm1('b2-breath', frame / 20, 2);
  const b2RightArm = -24 - 82 * pushP + 7 * Math.sin(frame * 0.12) + 4 * b2Breath;
  const b2RightElbow = -18 - 72 * pushLag + 6 * Math.cos(frame * 0.15 - 0.5) + 4 * b2Breath;
  const b2LeftArm = 18 + 12 * Math.sin(frame * 0.1) + 5 * b2Breath;
  const b2LeftElbow = 20 + 10 * Math.sin(frame * 0.1 - 0.6) + 5 * b2Breath;

  // Beat 3 state: fulcrum arc -> bow close sleeves -> heroic snap wide open with lagged elbow follow-through
  const b3Active = frame >= b3.from && frame <= b3.to;
  const arcDemo = seg(frame, m.sweepArc - 8, m.inOut - 6);
  const closeP = frame >= m.closeSleeves - 12 ? springStep((frame - (m.closeSleeves - 12)) / fps, SPRING.gentle) : 0;
  const splitP = frame >= m.splitWide - 4 ? springStep((frame - (m.splitWide - 4)) / fps * 1.15, SPRING.bouncy) : 0;
  const splitLag = frame >= m.splitWide ? springStep((frame - m.splitWide) / fps * 1.1, SPRING.bouncy) : 0;
  const b3Idle = fbm1('b3-hero-idle', frame / 22, 2);
  const b3RightArm =
    -42 - 54 * Math.sin(arcDemo * Math.PI) * (1 - closeP)
    + closeP * (1 - splitP) * 92
    + splitP * -66 + 4 * b3Idle;
  const b3RightElbow =
    -26 - 40 * Math.sin(arcDemo * Math.PI) * (1 - closeP)
    + closeP * (1 - splitLag) * 86
    + splitLag * 14 + 5 * b3Idle;
  const b3LeftArm =
    26 * (1 - closeP)
    + closeP * (1 - splitP) * -46
    + splitP * 92 - 4 * b3Idle;
  const b3LeftElbow =
    18 * (1 - closeP)
    + closeP * (1 - splitLag) * -56
    + splitLag * -16 - 5 * b3Idle;
  const b3Head = closeP * (1 - splitP) * 14 - splitP * 6 + 3 * b3Idle;

  // Beat 4 state: near screen (crisp) -> gentle spring slide toward lamp (warm projection halo)
  const b4Active = frame >= b4.from && frame <= b4.to;
  const distNorm = frame >= m.moveToLamp - 6
    ? springStep((frame - (m.moveToLamp - 6)) / fps * 0.45, SPRING.gentle)
    : 0;
  const b4Distance = 6 + distNorm * 298; // well below light.depth (~691)
  const b4PuppetX = 1230 - distNorm * 110;
  const b4Scale = 1.45 - distNorm * 0.45;

  // Beat 5 state: multi-depth army charge -> gong stop -> retreat & calm backlit lowering rods
  const b5Active = frame >= b5.from && frame <= b5.to;
  const retreatP = frame >= m.gongStop + 6
    ? springStep((frame - (m.gongStop + 6)) / fps * 0.52, SPRING.gentle)
    : 0;
  const b5ChargeT = (frame - b5.from) / 30;
  const closingRodsRise = easeOutCubic(seg(frame, m.gongStop - 6, m.rodsDrop + 12))
    * (1 - 0.55 * easeInOutCubic(seg(frame, m.rodsDrop + 6, b5.to)));

  const content = (
    <>
      {/* Continuous layered background ridge */}
      <OpenworkMountainRidge shiftX={-frame * 0.25} opacity={b4Active ? 0.16 : 0.28} />

      {/* ================= B01: ARMY SURGE -> 3 BAMBOO RODS -> LEAD GENERAL ================= */}
      {b1Active && (
        <>
          <WarBannersLayer frame={frame} shiftX={-armyPart * 460 - (frame - b1.from) * 1.4} opacity={1 - armyPart * 0.85} />
          {/* Marching silhouettes sweeping across the oiled screen */}
          {[
            {baseX: 1620, speed: 6.2, y: 400, scale: 1.35, dist: 110, tone: 'turquoise' as const, ph: 0},
            {baseX: 1320, speed: 5.1, y: 380, scale: 1.52, dist: 65, tone: 'crimson' as const, ph: 1.5},
            {baseX: 1020, speed: 4.5, y: 455, scale: 1.22, dist: 28, tone: 'gold' as const, ph: 3.1},
            {baseX: 700, speed: 4.0, y: 395, scale: 1.42, dist: 85, tone: 'ink' as const, ph: 4.4},
          ].map((w, idx) => {
            const marchX = w.baseX - (frame - b1.from) * w.speed - armyPart * (idx % 2 === 0 ? -740 : 740);
            if (marchX < -180 || marchX > 2100) return null;
            const stride = Math.sin(frame * 0.34 + w.ph);
            return (
              <ArticulatedPuppet
                key={`b1-m-${idx}`}
                x={marchX}
                y={w.y}
                scale={w.scale}
                facing="left"
                distance={w.dist}
                lacquer={w.tone}
                pose={{
                  leftArm: -40 + stride * 34,
                  leftElbow: -35 + stride * 20,
                  rightArm: 30 - stride * 34,
                  rightElbow: -28 - stride * 18,
                  leftLeg: stride * 28,
                  leftKnee: -18 - Math.abs(stride) * 18,
                  rightLeg: -stride * 28,
                  rightKnee: 16 + Math.abs(stride) * 18,
                }}
              />
            );
          })}

          <ThreeRodsHandOverlay rise={handRise} rockDeg={rodRock} rodLift={rodLift} cx={960} />

          {/* Lead general stepping under the lamp */}
          {leadEnter > 0.01 && (
            <ArticulatedPuppet
              key="b1-lead"
              x={380 + leadEnter * 760}
              y={350}
              scale={1.73}
              facing={b1Facing}
              distance={26}
              lacquer="crimson"
              pose={{
                head: 4 * Math.sin(frame * 0.14),
                rightArm: -56 - 24 * easeInOutCubic(seg(frame, m.liftHand, m.liftHand + 25)) + 10 * Math.sin(frame * 0.18),
                rightElbow: -42 + 12 * Math.sin(frame * 0.2),
                leftArm: 22 + 10 * Math.sin(frame * 0.16),
                leftLeg: (1 - leadEnter) * 26 * Math.sin(frame * 0.35),
                rightLeg: -(1 - leadEnter) * 26 * Math.sin(frame * 0.35),
              }}
            />
          )}

          <PercussionPulseRing startFrame={m.army} sound="drum_roll" x={1180} y={420} />
          <PercussionPulseRing startFrame={m.threeRods} sound="gong_hit" x={960} y={460} />
          <PercussionPulseRing startFrame={m.drumsGongs} sound="drum_roll" x={960} y={430} />
          <PercussionPulseRing startFrame={m.underLamp} sound="gong_hit" x={1140} y={370} />

          <OperaBannerPlaque
            text="三根竹签"
            direction="vertical"
            x={205}
            y={135}
            size={56}
            startFrame={m.threeRods - 4}
            toFrame={b1.to - 4}
          />
        </>
      )}

      {/* ================= B02: ANATOMY — 3 RODS & SHOULDER/ELBOW/WRIST PINS ================= */}
      {b2Active && (
        <>
          <ArticulatedPuppet
            key="b2-gen"
            {...B2_GENERAL}
            facing="right"
            distance={18}
            lacquer="crimson"
            flags
            pose={{
              head: -4 * pushP + 3 * Math.sin(frame * 0.1),
              leftArm: b2LeftArm,
              leftElbow: b2LeftElbow,
              rightArm: b2RightArm,
              rightElbow: b2RightElbow,
              rightWrist: -12 * pushP,
              leftLeg: 8,
              leftKnee: -10,
              rightLeg: -10,
              rightKnee: 12,
            }}
          />
          <JointCalloutOverlay
            cx={B2_GENERAL.x}
            cy={B2_GENERAL.y}
            scale={B2_GENERAL.scale}
            rightArm={b2RightArm}
            rightElbow={b2RightElbow}
            torsoGlow={easeOutCubic(seg(frame, m.holdTorso - 6, m.holdTorso + 18))}
            handsGlow={easeOutCubic(seg(frame, m.twoHands - 6, m.twoHands + 18))}
            pinsGlow={easeOutCubic(seg(frame, m.pins - 6, m.pins + 18))}
            pushGlow={easeOutCubic(seg(frame, m.pushRightRod - 6, m.pushRightRod + 16))}
            frame={frame}
          />
          <PercussionPulseRing startFrame={m.pins} sound="gong_hit" x={895} y={330} />
          <PercussionPulseRing startFrame={m.elbowBend} sound="drum_roll" x={960} y={420} />

          <OperaBannerPlaque
            text="三签三轴"
            x={1360}
            y={110}
            size={58}
            startFrame={b2.from + 12}
            toFrame={b2.to - 4}
          />
          <OperaBannerPlaque
            text="推签弯肘"
            x={1375}
            y={675}
            size={54}
            startFrame={m.pushRightRod - 10}
            toFrame={b2.to - 4}
          />
        </>
      )}

      {/* ================= B03: FULCRUM ARC & TWO TEMPERAMENTS ================= */}
      {b3Active && (
        <>
          <ArticulatedPuppet
            key="b3-gen"
            x={735}
            y={350}
            scale={1.66}
            facing="right"
            distance={24 + splitP * 38}
            lacquer="crimson"
            flags
            pose={{
              head: b3Head,
              leftArm: b3LeftArm,
              leftElbow: b3LeftElbow,
              rightArm: b3RightArm,
              rightElbow: b3RightElbow,
              leftLeg: 8 + splitP * 14,
              leftKnee: -10 - splitP * 10,
              rightLeg: -10 - splitP * 14,
              rightKnee: 12 + splitP * 10,
            }}
          />
          <LeverArcDiagram
            armAngle={b3RightArm}
            spreadMode={splitP}
            reveal={easeOutCubic(seg(frame, m.fulcrum - 8, m.fulcrum + 18))}
          />
          <PercussionPulseRing startFrame={m.closeSleeves} sound="drum_roll" x={735} y={350} />
          <PercussionPulseRing startFrame={m.splitWide} sound="gong_hit" x={735} y={350} />

          <OperaBannerPlaque
            text="销钉为轴"
            x={205}
            y={105}
            size={56}
            startFrame={b3.from + 12}
            toFrame={b3.to - 4}
          />
          <OperaBannerPlaque
            text="一收一送"
            x={1380}
            y={695}
            size={56}
            startFrame={m.inOut - 4}
            toFrame={b3.to - 4}
          />
        </>
      )}

      {/* ================= B04: OIL-LAMP DISTANCE MAGNIFICATION ================= */}
      {b4Active && (
        <>
          <OpticalBenchDiagram distanceNorm={distNorm} frame={frame} />
          <ArticulatedPuppet
            key="b4-gen"
            x={b4PuppetX}
            y={350}
            scale={b4Scale}
            facing="left"
            distance={b4Distance}
            lacquer="crimson"
            flags
            pose={{
              head: -6 * distNorm + 3 * Math.sin(frame * 0.14),
              leftArm: 28 + distNorm * 44,
              leftElbow: 18 - distNorm * 28,
              rightArm: -48 - distNorm * 58,
              rightElbow: -32 + distNorm * 14,
              leftLeg: 10 + distNorm * 14,
              rightLeg: -12 - distNorm * 14,
            }}
          />
          <PercussionPulseRing startFrame={m.halfScreen} sound="gong_hit" x={1150} y={410} />

          <OperaBannerPlaque
            text="贴幕锐利"
            x={205}
            y={105}
            size={54}
            startFrame={b4.from + 12}
            toFrame={m.moveToLamp + 55}
          />
          <OperaBannerPlaque
            text="近灯倍影"
            x={205}
            y={690}
            size={56}
            startFrame={m.moveToLamp}
            toFrame={b4.to - 4}
          />
        </>
      )}

      {/* ================= B05: MULTI-DEPTH ARMY REPRISE -> GONG STOP & RETREAT ================= */}
      {b5Active && (
        <>
          <WarBannersLayer
            frame={frame}
            shiftX={-b5ChargeT * 95 - retreatP * 540}
            opacity={1 - retreatP * 0.92}
            goldFlagDrop={140}
          />
          {/* Far horizon rank (small, crisp, lined up) */}
          {[0, 1, 2, 3].map((idx) => {
            const farEnter = easeOutCubic(seg(frame, m.farLine - 24 + idx * 10, m.farLine + 14 + idx * 10));
            const fx = 360 + idx * 290 - b5ChargeT * 28 - retreatP * 920;
            if (farEnter <= 0.01 || fx < -160) return null;
            const st = Math.sin(frame * 0.36 + idx * 1.4);
            return (
              <ArticulatedPuppet
                key={`far-${idx}`}
                x={fx}
                y={305 + (idx % 2) * 18}
                scale={1.08 * farEnter}
                facing="right"
                distance={14}
                lacquer={idx % 2 === 0 ? 'turquoise' : 'gold'}
                pose={{
                  leftArm: -28 + st * 26,
                  rightArm: -52 - st * 26,
                  leftLeg: st * 22,
                  rightLeg: -st * 22,
                }}
              />
            );
          })}

          {/* Mid-rank generals charging from left curtain */}
          {[0, 1].map((idx) => {
            const enter = easeOutCubic(seg(frame, b5.from + 12 + idx * 24, b5.from + 58 + idx * 24));
            const mx = 130 + enter * (470 + idx * 470) + Math.sin(b5ChargeT * 2.1 + idx) * 28 - retreatP * 1400;
            if (mx < -260) return null;
            const st = Math.sin(frame * 0.4 + idx * 2.1);
            return (
              <ArticulatedPuppet
                key={`mid-${idx}`}
                x={mx}
                y={365 + idx * 14}
                scale={1.54}
                facing="right"
                distance={64}
                lacquer="crimson"
                pose={{
                  leftArm: 24 + st * 36,
                  rightArm: -68 - st * 34,
                  rightElbow: -36 + st * 18,
                  leftLeg: st * 28,
                  rightLeg: -st * 28,
                }}
              />
            );
          })}

          {/* Foreground vanguard shadow sweeping close to the lamp */}
          {(() => {
            const sweepP = seg(frame, m.nearSweep - 16, vanguardSweepEnd);
            const vx = 2040 - sweepP * 2260;
            if (sweepP <= 0.01 || sweepP >= 0.99) return null;
            const st = Math.sin(frame * 0.42);
            return (
              <ArticulatedPuppet
                key="vanguard"
                x={vx}
                y={348}
                scale={1.27}
                facing="left"
                distance={215}
                lacquer="ink"
                pose={{
                  leftArm: -48 + st * 38,
                  rightArm: 36 - st * 38,
                  leftLeg: st * 32,
                  rightLeg: -st * 32,
                }}
              />
            );
          })()}

          {/* Closing 3 bamboo rods descending calmly under the glowing oil lamp */}
          <ThreeRodsHandOverlay
            rise={closingRodsRise}
            rockDeg={Math.sin(frame * 0.08) * 3}
            rodLift={0}
            cx={960}
          />

          <PercussionPulseRing startFrame={m.fastDrums} sound="drum_roll" x={960} y={440} />
          <PercussionPulseRing startFrame={m.nearSweep} sound="drum_roll" x={1220} y={440} />
          <PercussionPulseRing startFrame={m.gongStop} sound="gong_hit" x={960} y={420} />

          <OperaBannerPlaque
            text="多层军阵"
            x={1300}
            y={84}
            size={56}
            startFrame={m.fastDrums}
            toFrame={m.nearSweep + 4}
          />
          <OperaBannerPlaque
            text="千军万马由此生"
            x={1260}
            y={84}
            size={56}
            startFrame={m.rodsDrop - 12}
            toFrame={b5.to}
          />
          <OperaBannerPlaque
            text="幕后三签"
            direction="vertical"
            x={1565}
            y={224}
            size={58}
            startFrame={vanguardSweepEnd}
            toFrame={b5.to}
          />
        </>
      )}
    </>
  );

  const stageContent = portrait ? (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: stageTop,
        width: 1920,
        height: 910,
        transformOrigin: '0 0',
        transform: `scale(${stageScale})`,
      }}
    >
      {content}
    </div>
  ) : (
    content
  );

  // Use LampShiftTransition natively during Beat 4's optical lamp sweep, PuppetScreenStage elsewhere
  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden'}}>
      {b4Active ? (
        <LampShiftTransition
          startFrame={m.moveToLamp - 6}
          endFrame={m.vanguard + 10}
          from={{x: 0.34, y: 0.44, intensity: 1.04}}
          to={{x: 0.72, y: 0.36, intensity: 0.96}}
        >
          {stageContent}
        </LampShiftTransition>
      ) : (
        <PuppetScreenStage lamp={lamp}>{stageContent}</PuppetScreenStage>
      )}

      <ShadowSubtitles
        highlights={[
          {text: '三根竹签', role: 'A'},
          {text: '销钉', role: 'B'},
          {text: '支点', role: 'B'},
          {text: '贴近幕布', role: 'A'},
          {text: '往灯边挪', role: 'B'},
          {text: '千军万马', role: 'A'},
        ]}
        emphasis={['将军', '手腕', '影子', '锣声']}
      />
    </div>
  );
};

function buildManifest({time, timeline, manifest, width, height, safeBottom}: BuildManifestContext) {
  const {b1, b2, b3, b4, b5, m, vanguardSweepEnd} = computeCues(time);
  const portrait = height > width;
  const stageScale = portrait ? width / 1920 : 1;
  const stageTop = portrait ? Math.round((safeBottom - 910 * stageScale) / 2) : 0;

  // B01 foley & plaque
  emitShadowMoveEvent(manifest, 'drum_roll', m.army, 0.25);
  emitShadowMoveEvent(manifest, 'gong_hit', m.threeRods, 0);
  emitShadowMoveEvent(manifest, 'wood_clack', m.liftHand, -0.2);
  emitShadowMoveEvent(manifest, 'drum_roll', m.drumsGongs, 0.15);
  emitShadowMoveEvent(manifest, 'screen_rustle', m.general - 12, -0.3);
  emitShadowMoveEvent(manifest, 'gong_hit', m.underLamp, 0.2);
  emitShadowTextEvents(manifest, {
    id: 'sp-b1-rods',
    text: '三根竹签',
    direction: 'vertical',
    x: 205,
    y: 135,
    size: 56,
    startFrame: m.threeRods - 4,
    toFrame: b1.to - 4,
    sound: 'wood_clack',
    pan: -0.4,
    stageScale,
    stageTop,
  });

  // B02 foley & plaques
  emitShadowMoveEvent(manifest, 'screen_rustle', b2.from + 2, 0);
  emitShadowMoveEvent(manifest, 'wood_clack', m.holdTorso, -0.15);
  emitShadowMoveEvent(manifest, 'wood_clack', m.twoHands, 0.25);
  emitShadowMoveEvent(manifest, 'gong_hit', m.pins, 0);
  emitShadowMoveEvent(manifest, 'drum_roll', m.elbowBend, 0.2);
  emitShadowTextEvents(manifest, {
    id: 'sp-b2-anatomy',
    text: '三签三轴',
    x: 1360,
    y: 110,
    size: 58,
    startFrame: b2.from + 12,
    toFrame: b2.to - 4,
    sound: 'wood_clack',
    pan: 0.35,
    stageScale,
    stageTop,
  });
  emitShadowTextEvents(manifest, {
    id: 'sp-b2-push',
    text: '推签弯肘',
    x: 1375,
    y: 675,
    size: 54,
    startFrame: m.pushRightRod - 10,
    toFrame: b2.to - 4,
    sound: 'wood_clack',
    pan: 0.35,
    stageScale,
    stageTop,
  });

  // B03 foley & plaques
  emitShadowMoveEvent(manifest, 'screen_rustle', b3.from + 2, -0.2);
  emitShadowMoveEvent(manifest, 'drum_roll', m.closeSleeves, -0.15);
  emitShadowMoveEvent(manifest, 'gong_hit', m.splitWide, 0.15);
  emitShadowTextEvents(manifest, {
    id: 'sp-b3-fulcrum',
    text: '销钉为轴',
    x: 205,
    y: 105,
    size: 56,
    startFrame: b3.from + 12,
    toFrame: b3.to - 4,
    sound: 'wood_clack',
    pan: -0.35,
    stageScale,
    stageTop,
  });
  emitShadowTextEvents(manifest, {
    id: 'sp-b3-pushpull',
    text: '一收一送',
    x: 1380,
    y: 695,
    size: 56,
    startFrame: m.inOut - 4,
    toFrame: b3.to - 4,
    sound: 'wood_clack',
    pan: 0.35,
    stageScale,
    stageTop,
  });

  // B04 foley & plaques
  emitShadowMoveEvent(manifest, 'screen_rustle', m.moveToLamp - 6, 0.1);
  emitShadowMoveEvent(manifest, 'gong_hit', m.halfScreen, 0.2);
  emitShadowTextEvents(manifest, {
    id: 'sp-b4-crisp',
    text: '贴幕锐利',
    x: 205,
    y: 105,
    size: 54,
    startFrame: b4.from + 12,
    toFrame: m.moveToLamp + 55,
    sound: 'wood_clack',
    pan: -0.35,
    stageScale,
    stageTop,
  });
  emitShadowTextEvents(manifest, {
    id: 'sp-b4-magnify',
    text: '近灯倍影',
    x: 205,
    y: 690,
    size: 56,
    startFrame: m.moveToLamp,
    toFrame: b4.to - 4,
    sound: 'wood_clack',
    pan: -0.35,
    stageScale,
    stageTop,
  });

  // B05 foley & plaques
  emitShadowMoveEvent(manifest, 'drum_roll', m.fastDrums, -0.2);
  emitShadowMoveEvent(manifest, 'drum_roll', m.nearSweep, 0.3);
  emitShadowMoveEvent(manifest, 'screen_rustle', m.farLine, -0.25);
  emitShadowMoveEvent(manifest, 'gong_hit', m.gongStop, 0);
  emitShadowMoveEvent(manifest, 'screen_rustle', m.retreat, 0);
  emitShadowTextEvents(manifest, {
    id: 'sp-b5-layers',
    text: '多层军阵',
    x: 1300,
    y: 84,
    size: 56,
    startFrame: m.fastDrums,
    toFrame: m.nearSweep + 4,
    sound: 'wood_clack',
    pan: -0.35,
    stageScale,
    stageTop,
  });
  emitShadowTextEvents(manifest, {
    id: 'sp-b5-finale',
    text: '千军万马由此生',
    x: 1260,
    y: 84,
    size: 56,
    startFrame: m.rodsDrop - 12,
    toFrame: timeline.totalFrames,
    sound: 'wood_clack',
    pan: 0,
    stageScale,
    stageTop,
  });
  emitShadowTextEvents(manifest, {
    id: 'sp-b5-seal',
    text: '幕后三签',
    direction: 'vertical',
    x: 1565,
    y: 224,
    size: 58,
    startFrame: vanguardSweepEnd,
    toFrame: timeline.totalFrames,
    sound: 'none',
    pan: 0.4,
    stageScale,
    stageTop,
  });
}

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'shadow-puppet',
  slug: 'demo-shadow-puppet',
  defaultAudioSrc: 'demo-audio/shadow-puppet.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: ShadowPuppetDemoScene,
});
