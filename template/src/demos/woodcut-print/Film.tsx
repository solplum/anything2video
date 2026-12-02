import React from 'react';
import {
  FONT_SERIF,
  cameraAt,
  defineFilm,
  easeInOutCubic,
  easeOutCubic,
  hashSeed,
  jitter,
  seg,
  useFilm,
  type BuildManifestContext,
  type CameraKeyframe,
  type ScriptJson,
  type TimeHelper,
  type Timeline,
} from '../../core';
import {
  CarvedBlockReveal,
  HalftonePlate,
  InkBrayerWipe,
  LetterpressSlug,
  RisoMisregisterPlate,
  WOODCUT_COLORS as ink,
  WoodcutStage,
  WoodcutSubtitles,
  emitWoodcutMove,
  emitWoodcutTextEvents,
} from '../../styles/woodcut-print';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "木刻版画与活字套印：错位半毫米为何反而更醒目",
  "title": "错位半毫米的印刷魔法",
  "mood": "knowledge",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "用两张只差半毫米的印样制造悬念",
      "visual": "滚筒掠过左右两张同形鱼印样，镜头贴近右张鱼背露出的朱红窄边。",
      "sourceIds": [],
      "narration": ["这条鱼只错了半毫米，却先跳进你眼里。", "左边的鱼套得严丝合缝，右边却漏出一道红边。"]
    },
    {
      "id": "B02",
      "intent": "揭开木版凸面着墨与阴刻留白的关系",
      "visual": "翻到木版，刀锋沿鱼背推进，从斜入的尖口剔出一条条鱼鳞，揭纸后刀痕露出纸色。",
      "sourceIds": [],
      "narration": ["先看木版，图案是从一块平木板上刻出来的。", "刀刃挑走细木屑，那些凹槽接不到滚筒的墨。", "留下的凸面压到纸上，就成了鱼的深色轮廓。", "鱼鳞间露白的地方，正是刀尖经过的地方。"]
    },
    {
      "id": "B03",
      "intent": "跟随两版纸样对位，观察间距和叠色",
      "visual": "朱红网点与蓝版分别落纸，三枚定位靶显露偏移，镜头推近重叠区和窄条边缘。",
      "sourceIds": [],
      "narration": ["朱红和蓝色分开印，纸要靠定位线回到原位。", "把第二版往右挪半毫米，重叠处仍然发暗。", "紧挨着深色轮廓，却留下一道明亮的朱红。", "多出来的颜色分界，让鱼背从纸上凸显。"]
    },
    {
      "id": "B04",
      "intent": "用铅字反例说明偏移有适用条件",
      "visual": "铅字块垂直压纸定住，把铅字的装饰红版拖开到堵住笔画的程度，再将它套准。",
      "sourceIds": [],
      "narration": ["换成小铅字，同样的偏移就可能挡住笔画。", "把红边再放宽一点，你会看到字缝挤成一团。", "鱼背可以借这道边提亮，细字得把缝留开。", "所以印刷师会先看线有多细，再决定偏多少。"]
    },
    {
      "id": "B05",
      "intent": "回到同一组印样，让观众指出有用的错位",
      "visual": "拉回桌面并排看两张鱼印样，指针从压实的黑色轮廓移到那一线朱红，铅字印保持清晰。",
      "sourceIds": [],
      "narration": ["现在再看那条鱼，刀痕交代了鳞片和方向。", "那半毫米把眼睛引到鱼背，再顺着背滑到尾巴。", "下一次看到套色重影，看看它是在指路，还是挡路。"]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1697,
  "sentences": [
    {
      "id": "S01",
      "from": 27,
      "to": 101,
      "text": "这条鱼只错了半毫米，却先跳进你眼里。",
      "subs": [
        {
          "from": 27,
          "to": 101,
          "text": "这条鱼只错了半毫米，却先跳进你眼里。",
          "chars": [28, 32, 36, 39, 43, 47, 49, 53, 58, 58, 72, 76, 82, 86, 89, 93, 96, 96]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 110,
      "to": 194,
      "text": "左边的鱼套得严丝合缝，右边却漏出一道红边。",
      "subs": [
        {
          "from": 110,
          "to": 194,
          "text": "左边的鱼套得严丝合缝，右边却漏出一道红边。",
          "chars": [110, 116, 120, 122, 126, 131, 133, 137, 141, 145, 145, 160, 163, 168, 171, 174, 178, 180, 183, 188, 188]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 219,
      "to": 296,
      "text": "先看木版，图案是从一块平木板上刻出来的。",
      "subs": [
        {
          "from": 219,
          "to": 296,
          "text": "先看木版，图案是从一块平木板上刻出来的。",
          "chars": [221, 225, 230, 233, 233, 242, 245, 248, 252, 255, 258, 264, 270, 273, 276, 281, 286, 290, 293, 293]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S04",
      "from": 305,
      "to": 387,
      "text": "刀刃挑走细木屑，那些凹槽接不到滚筒的墨。",
      "subs": [
        {
          "from": 305,
          "to": 387,
          "text": "刀刃挑走细木屑，那些凹槽接不到滚筒的墨。",
          "chars": [305, 310, 314, 320, 326, 330, 333, 333, 344, 349, 352, 355, 360, 364, 366, 370, 374, 379, 382, 382]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 396,
      "to": 482,
      "text": "留下的凸面压到纸上，就成了鱼的深色轮廓。",
      "subs": [
        {
          "from": 396,
          "to": 482,
          "text": "留下的凸面压到纸上，就成了鱼的深色轮廓。",
          "chars": [397, 403, 407, 410, 415, 420, 423, 426, 432, 432, 445, 450, 453, 455, 460, 462, 466, 471, 474, 474]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S06",
      "from": 491,
      "to": 558,
      "text": "鱼鳞间露白的地方，正是刀尖经过的地方。",
      "subs": [
        {
          "from": 491,
          "to": 558,
          "text": "鱼鳞间露白的地方，正是刀尖经过的地方。",
          "chars": [492, 495, 498, 502, 505, 508, 512, 515, 515, 523, 529, 532, 535, 539, 543, 547, 549, 553, 553]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S07",
      "from": 583,
      "to": 667,
      "text": "朱红和蓝色分开印，纸要靠定位线回到原位。",
      "subs": [
        {
          "from": 583,
          "to": 667,
          "text": "朱红和蓝色分开印，纸要靠定位线回到原位。",
          "chars": [585, 589, 594, 597, 600, 607, 611, 615, 615, 628, 633, 635, 638, 642, 645, 649, 654, 657, 662, 662]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S08",
      "from": 676,
      "to": 748,
      "text": "把第二版往右挪半毫米，重叠处仍然发暗。",
      "subs": [
        {
          "from": 676,
          "to": 748,
          "text": "把第二版往右挪半毫米，重叠处仍然发暗。",
          "chars": [677, 681, 684, 688, 691, 695, 700, 703, 708, 712, 712, 718, 725, 728, 732, 736, 739, 743, 743]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S09",
      "from": 757,
      "to": 828,
      "text": "紧挨着深色轮廓，却留下一道明亮的朱红。",
      "subs": [
        {
          "from": 757,
          "to": 828,
          "text": "紧挨着深色轮廓，却留下一道明亮的朱红。",
          "chars": [759, 762, 767, 769, 773, 777, 780, 780, 791, 794, 797, 801, 803, 806, 811, 814, 816, 821, 821]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S10",
      "from": 837,
      "to": 906,
      "text": "多出来的颜色分界，让鱼背从纸上凸显。",
      "subs": [
        {
          "from": 837,
          "to": 906,
          "text": "多出来的颜色分界，让鱼背从纸上凸显。",
          "chars": [838, 841, 846, 848, 850, 855, 858, 861, 861, 873, 877, 881, 884, 888, 892, 895, 899, 899]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S11",
      "from": 931,
      "to": 1011,
      "text": "换成小铅字，同样的偏移就可能挡住笔画。",
      "subs": [
        {
          "from": 931,
          "to": 1011,
          "text": "换成小铅字，同样的偏移就可能挡住笔画。",
          "chars": [931, 937, 940, 945, 951, 951, 965, 970, 972, 974, 979, 982, 986, 989, 992, 997, 1000, 1004, 1004]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S12",
      "from": 1020,
      "to": 1098,
      "text": "把红边再放宽一点，你会看到字缝挤成一团。",
      "subs": [
        {
          "from": 1020,
          "to": 1098,
          "text": "把红边再放宽一点，你会看到字缝挤成一团。",
          "chars": [1020, 1025, 1029, 1034, 1038, 1043, 1047, 1049, 1049, 1057, 1062, 1065, 1068, 1071, 1076, 1079, 1084, 1087, 1090, 1090]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S13",
      "from": 1107,
      "to": 1197,
      "text": "鱼背可以借这道边提亮，细字得把缝留开。",
      "subs": [
        {
          "from": 1107,
          "to": 1197,
          "text": "鱼背可以借这道边提亮，细字得把缝留开。",
          "chars": [1107, 1112, 1117, 1120, 1122, 1127, 1130, 1133, 1137, 1142, 1142, 1152, 1159, 1165, 1177, 1181, 1184, 1190, 1190]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S14",
      "from": 1206,
      "to": 1293,
      "text": "所以印刷师会先看线有多细，再决定偏多少。",
      "subs": [
        {
          "from": 1206,
          "to": 1293,
          "text": "所以印刷师会先看线有多细，再决定偏多少。",
          "chars": [1208, 1212, 1214, 1218, 1222, 1226, 1230, 1234, 1239, 1243, 1248, 1251, 1251, 1268, 1271, 1275, 1279, 1283, 1288, 1288]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S15",
      "from": 1341,
      "to": 1426,
      "text": "现在再看那条鱼，刀痕交代了鳞片和方向。",
      "subs": [
        {
          "from": 1341,
          "to": 1426,
          "text": "现在再看那条鱼，刀痕交代了鳞片和方向。",
          "chars": [1343, 1348, 1352, 1356, 1360, 1362, 1366, 1366, 1383, 1389, 1392, 1398, 1401, 1404, 1408, 1412, 1417, 1420, 1420]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S16",
      "from": 1435,
      "to": 1533,
      "text": "那半毫米把眼睛引到鱼背，再顺着背滑到尾巴。",
      "subs": [
        {
          "from": 1435,
          "to": 1533,
          "text": "那半毫米把眼睛引到鱼背，再顺着背滑到尾巴。",
          "chars": [1435, 1440, 1444, 1449, 1454, 1464, 1469, 1472, 1476, 1480, 1484, 1484, 1491, 1498, 1501, 1505, 1510, 1521, 1524, 1528, 1528]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S17",
      "from": 1542,
      "to": 1644,
      "text": "下一次看到套色重影，看看它是在指路，还是挡路。",
      "subs": [
        {
          "from": 1542,
          "to": 1644,
          "text": "下一次看到套色重影，看看它是在指路，还是挡路。",
          "chars": [1544, 1548, 1551, 1555, 1558, 1562, 1566, 1569, 1574, 1574, 1581, 1586, 1590, 1597, 1609, 1612, 1616, 1616, 1624, 1631, 1634, 1638, 1638]
        }
      ],
      "beatId": "B05"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "用两张只差半毫米的印样制造悬念",
      "from": 1,
      "to": 206,
      "sentenceStartIdx": 0,
      "sentenceCount": 2
    },
    {
      "id": "B02",
      "intent": "揭开木版凸面着墨与阴刻留白的关系",
      "from": 207,
      "to": 570,
      "sentenceStartIdx": 2,
      "sentenceCount": 4
    },
    {
      "id": "B03",
      "intent": "跟随两版纸样对位，观察间距和叠色",
      "from": 571,
      "to": 918,
      "sentenceStartIdx": 6,
      "sentenceCount": 4
    },
    {
      "id": "B04",
      "intent": "用铅字反例说明偏移有适用条件",
      "from": 919,
      "to": 1328,
      "sentenceStartIdx": 10,
      "sentenceCount": 4
    },
    {
      "id": "B05",
      "intent": "回到同一组印样，让观众指出有用的错位",
      "from": 1329,
      "to": 1697,
      "sentenceStartIdx": 14,
      "sentenceCount": 3
    }
  ],
  "beatGrid": {
    "track": "classical-vibes-2-684.mp3",
    "bpm": 136,
    "reliable": true,
    "beats_s": [0.0697, 0.4644, 0.9056, 1.3235, 1.7647, 2.1827, 2.6239, 3.0418, 3.483, 3.901, 4.3421, 4.7601, 5.178, 5.6192, 6.0372, 6.4784, 6.9195, 7.3375, 7.7555, 8.1966, 8.6146, 9.0558, 9.4737, 9.9149, 10.3329, 10.7741, 11.192, 11.61, 12.0512, 12.4691, 12.9103, 13.3283, 13.7694, 14.1874, 14.6054, 15.0465, 15.4645, 15.9057, 16.3236, 16.7648, 17.1828, 17.6239, 18.0419, 18.4831, 18.901, 19.319, 19.7602, 20.1781, 20.6193, 21.0373, 21.4785, 21.8964, 22.3376, 22.7556, 23.1967, 23.6147, 24.0559, 24.4738, 24.915, 25.333, 25.7509, 26.1921, 26.6101, 27.0512, 27.4692, 27.9104, 28.3283, 28.7695, 29.1875, 29.6287, 30.0466, 30.4878, 30.9058, 31.3237, 31.7649, 32.1829, 32.624, 33.042, 33.4832, 33.9011, 34.3423, 34.7603, 35.1782, 35.6194, 36.0374, 36.4785, 36.8965, 37.3377, 37.7556, 38.1968, 38.6148, 39.056, 39.4739, 39.9151, 40.3331, 40.751, 41.1922, 41.6102, 42.0513, 42.4693, 42.9105, 43.3284, 43.7696, 44.1876, 44.6288, 45.0467, 45.4647, 45.9059, 46.3238, 46.765, 47.1829, 47.6241, 48.0421, 48.4833, 48.9012, 49.3424, 49.7604, 50.2015, 50.6195, 51.0375, 51.4786, 51.8966, 52.3378, 52.779, 53.1969, 53.6381, 54.0561, 54.474, 54.9152, 55.3332, 55.7743, 56.1923, 56.6335, 57.0514, 57.4926, 57.9106, 58.3517, 58.7697, 59.1877, 59.6288, 60.0468, 60.488, 60.9059, 61.3239, 61.7651, 62.183, 62.6242, 63.0422, 63.4834, 63.9013, 64.3425, 64.7605, 65.2016, 65.6196, 66.0376, 66.4787, 66.8967, 67.3379, 67.7558, 68.197, 68.6382, 69.0561, 69.4741, 69.9153, 70.3332, 70.7744, 71.1924, 71.6336, 72.0515, 72.4695, 72.9107, 73.3286, 73.7698, 74.1878, 74.6289, 75.0469, 75.4881, 75.906, 76.324, 76.7652, 77.1831, 77.6243, 78.0423, 78.4834, 78.9246, 79.3426, 79.7605, 80.2017, 80.6197, 81.0609, 81.4788, 81.8968, 82.338, 82.7559, 83.1739, 83.6151, 84.033, 84.4742, 84.8922, 85.3333, 85.7745, 86.1925, 86.6104, 87.0516, 87.4696, 87.9107, 88.3287, 88.7467, 89.1878, 89.6058, 90.047, 90.4649, 90.9061, 91.3241, 91.7653, 92.2064, 92.6244, 93.0424, 93.4835, 93.9015, 94.3427, 94.7606, 95.1786, 95.6198, 96.0377, 96.4789, 96.8969, 97.338, 97.756, 98.1972, 98.6151, 99.0563, 99.4743, 99.8922, 100.3334, 100.7514, 101.1926, 101.6105, 102.0517, 102.4697, 102.9108, 103.3288, 103.77, 104.1879, 104.6291, 105.0471, 105.4883, 105.9062, 106.3242, 106.7654, 107.1833, 107.6245, 108.0424, 108.4836, 108.9016, 109.3428, 109.7607, 110.2019, 110.6199, 111.0378, 111.479, 111.897, 112.3381, 112.7561, 113.1973, 113.6152, 114.0564, 114.4744, 114.8923, 115.3335, 115.7515, 116.1927, 116.6338, 117.0518, 117.4698, 117.9109, 118.3289, 118.7701, 119.188, 119.6292, 120.0472, 120.4651, 120.9063, 121.3475, 121.7654, 122.2298, 122.6942, 123.1586, 123.623, 124.1107, 124.5518, 124.993, 125.4574, 125.8986, 126.363, 126.8042, 127.2454, 127.7098, 128.1741, 128.6385, 129.0797, 129.5209, 129.9621, 130.4033, 130.8444, 131.2856, 131.7268, 132.168, 132.6092, 133.0503, 133.4915, 133.9327, 134.3739, 134.8151, 135.2562, 135.6974, 136.1386, 136.5798, 137.021],
    "downbeats_s": [0.0697, 1.7647, 3.483, 5.178, 6.9195, 8.6146, 10.3329, 12.0512, 13.7694, 15.4645, 17.1828, 18.901, 20.6193, 22.3376, 24.0559, 25.7509, 27.4692, 29.1875, 30.9058, 32.624, 34.3423, 36.0374, 37.7556, 39.4739, 41.1922, 42.9105, 44.6288, 46.3238, 48.0421, 49.7604, 51.4786, 53.1969, 54.9152, 56.6335, 58.3517, 60.0468, 61.7651, 63.4834, 65.2016, 66.8967, 68.6382, 70.3332, 72.0515, 73.7698, 75.4881, 77.1831, 78.9246, 80.6197, 82.338, 84.033, 85.7745, 87.4696, 89.1878, 90.9061, 92.6244, 94.3427, 96.0377, 97.756, 99.4743, 101.1926, 102.9108, 104.6291, 106.3242, 108.0424, 109.7607, 111.479, 113.1973, 114.8923, 116.6338, 118.3289, 120.0472, 121.7654, 123.623, 125.4574, 127.2454, 129.0797, 130.8444, 132.6092, 134.3739, 136.1386]
  }
};

const WORLD_WIDTH = 10800;
const WORLD_HEIGHT = 1200;

const Z1 = 960;
const Z2 = 3060;
const Z3 = 5160;
const Z4 = 7260;
const Z5 = 9360;

// Expressive woodcut carp silhouette (box 0..560 x 0..310)
const FISH_BODY_PATH =
  'M24 168 Q95 72 246 60 Q368 54 448 122 L536 56 L504 156 L544 252 L446 196 Q362 254 236 248 Q108 242 24 168 Z';
const FISH_DORSAL_FIN =
  'M178 68 Q242 12 332 22 Q370 46 392 84 Q304 60 178 68 Z';
const FISH_BELLY_FIN =
  'M210 246 Q256 296 318 286 Q304 256 286 246 Z';
const FISH_FULL_PATH = `${FISH_BODY_PATH} ${FISH_DORSAL_FIN} ${FISH_BELLY_FIN}`;

const FISH_SCALE_CUTS = [
  'M154 114 Q176 142 154 172',
  'M184 98 Q210 134 184 176',
  'M216 90 Q246 134 216 184',
  'M250 88 Q280 136 250 188',
  'M286 92 Q316 138 286 190',
  'M322 100 Q350 142 322 188',
  'M358 110 Q382 146 358 184',
  'M392 122 Q412 150 392 178',
  'M118 118 Q132 162 114 202',
  'M464 134 L518 86',
  'M468 158 L524 154',
  'M464 180 L520 226',
];

function computeCues(time: TimeHelper) {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');
  return {
    b1,
    b2,
    b3,
    b4,
    b5,
    m: {
      halfMm: time.mark('半毫米', {beatId: 'B01'}),
      tightAlign: time.mark('严丝合缝', {beatId: 'B01'}),
      redEdge: time.mark('漏出一道红边', {beatId: 'B01'}),
      woodblock: time.mark('先看木版', {beatId: 'B02'}),
      woodChips: time.mark('挑走细木屑', {beatId: 'B02'}),
      brayerInk: time.mark('滚筒的墨', {beatId: 'B02'}),
      pressPaper: time.mark('压到纸上', {beatId: 'B02'}),
      darkOutline: time.mark('深色轮廓', {beatId: 'B02'}),
      scaleWhite: time.mark('鱼鳞间露白', {beatId: 'B02'}),
      twoColors: time.mark('朱红和蓝色', {beatId: 'B03'}),
      regMarks: time.mark('定位线', {beatId: 'B03'}),
      shiftHalfMm: time.mark('往右挪半毫米', {beatId: 'B03'}),
      overlapDark: time.mark('重叠处仍然发暗', {beatId: 'B03'}),
      brightRed: time.mark('明亮的朱红', {beatId: 'B03'}),
      popOut: time.mark('凸显', {beatId: 'B03'}),
      smallType: time.mark('换成小铅字', {beatId: 'B04'}),
      blockStroke: time.mark('挡住笔画', {beatId: 'B04'}),
      widenMore: time.mark('再放宽一点', {beatId: 'B04'}),
      clogged: time.mark('挤成一团', {beatId: 'B04'}),
      brighten: time.mark('提亮', {beatId: 'B04'}),
      keepGap: time.mark('把缝留开', {beatId: 'B04'}),
      lineThin: time.mark('线有多细', {beatId: 'B04'}),
      gougeMarks: time.mark('刀痕', {beatId: 'B05'}),
      thatHalfMm: time.mark('那半毫米', {beatId: 'B05'}),
      guideBack: time.mark('引到鱼背', {beatId: 'B05'}),
      glideTail: time.mark('滑到尾巴', {beatId: 'B05'}),
      guideRoad: time.mark('指路', {beatId: 'B05'}),
      blockRoad: time.mark('挡路', {beatId: 'B05'}),
    },
  };
}

function buildCamKeys(cues: ReturnType<typeof computeCues>): CameraKeyframe[] {
  const {b1, b2, b3, b4, b5, m} = cues;
  return [
    // Zone 1: Side-by-side fish proofs, glide right toward vermilion rim
    {frame: b1.from, cx: Z1, cy: 525, zoom: 0.96},
    {frame: m.tightAlign, cx: Z1 - 35, cy: 520, zoom: 1.00, ease: 'inOutCubic'},
    {frame: b1.to, cx: Z1 + 55, cy: 510, zoom: 1.06, ease: 'inOutCubic'},
    // Zone 2: Woodblock carving & relief press cutaway
    {frame: b2.from, cx: Z2, cy: 525, zoom: 0.97, ease: 'cut'},
    {frame: m.brayerInk, cx: Z2 - 30, cy: 510, zoom: 1.05, ease: 'inOutCubic'},
    {frame: b2.to, cx: Z2 + 25, cy: 525, zoom: 0.98, ease: 'inOutCubic'},
    // Zone 3: Riso 2-color registration & loupe inspection
    {frame: b3.from, cx: Z3, cy: 525, zoom: 0.97, ease: 'cut'},
    {frame: m.brightRed, cx: Z3 + 20, cy: 505, zoom: 1.07, ease: 'inOutCubic'},
    {frame: b3.to, cx: Z3, cy: 525, zoom: 0.98, ease: 'inOutCubic'},
    // Zone 4: Lead letterpress counterexample
    {frame: b4.from, cx: Z4, cy: 525, zoom: 0.97, ease: 'cut'},
    {frame: m.clogged, cx: Z4 - 20, cy: 505, zoom: 1.06, ease: 'inOutCubic'},
    {frame: b4.to, cx: Z4, cy: 525, zoom: 0.98, ease: 'inOutCubic'},
    // Zone 5: Return to dual proof sheet & pull back to master press colophon
    {frame: b5.from, cx: Z5, cy: 520, zoom: 1.04, ease: 'cut'},
    {frame: m.glideTail, cx: Z5 + 35, cy: 515, zoom: 1.02, ease: 'inOutCubic'},
    {frame: b5.to, cx: Z5, cy: 525, zoom: 0.96, ease: 'inOutCubic'},
  ];
}

const RegistrationTarget: React.FC<{cx: number; cy: number; r?: number; color?: string; opacity?: number}> = ({
  cx,
  cy,
  r = 16,
  color = ink.ink,
  opacity = 0.85,
}) => (
  <g opacity={opacity} stroke={color} strokeWidth={2.2} fill="none">
    <circle cx={cx} cy={cy} r={r} />
    <circle cx={cx} cy={cy} r={r * 0.42} />
    <line x1={cx - r * 1.45} y1={cy} x2={cx + r * 1.45} y2={cy} />
    <line x1={cx} y1={cy - r * 1.45} x2={cx} y2={cy + r * 1.45} />
  </g>
);

const WoodcutFishArtwork: React.FC<{
  fill: string;
  gougeColor?: string;
  opacity?: number;
  withEye?: boolean;
}> = ({fill, gougeColor = ink.paper, opacity = 1, withEye = true}) => (
  <g opacity={opacity}>
    <path d={FISH_FULL_PATH} fill={fill} />
    {FISH_SCALE_CUTS.map((d, idx) => (
      <path key={idx} d={d} fill="none" stroke={gougeColor} strokeWidth={5.5} strokeLinecap="round" />
    ))}
    {withEye && (
      <>
        <circle cx={96} cy={148} r={13} fill={gougeColor} />
        <circle cx={94} cy={148} r={6} fill={fill} />
      </>
    )}
  </g>
);

const ProofFrame: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  highlightColor?: string;
}> = ({x, y, w, h, highlightColor}) => (
  <g>
    <rect x={x + 6} y={y + 6} width={w} height={h} fill={ink.ink} opacity={0.12} />
    <rect x={x} y={y} width={w} height={h} fill="#faf3e6" stroke={highlightColor ?? ink.ink} strokeWidth={3.5} />
    <rect x={x + 12} y={y + 12} width={w - 24} height={h - 24} fill="none" stroke={ink.ink} strokeWidth={1.5} strokeDasharray="8 6" opacity={0.45} />
    <RegistrationTarget cx={x + 28} cy={y + 28} r={10} />
    <RegistrationTarget cx={x + w - 28} cy={y + 28} r={10} />
    <RegistrationTarget cx={x + 28} cy={y + h - 28} r={10} />
    <RegistrationTarget cx={x + w - 28} cy={y + h - 28} r={10} />
  </g>
);

const WoodcutPrintDemoScene: React.FC = () => {
  const {frame, time} = useFilm();
  const cues = React.useMemo(() => computeCues(time), [time]);
  const camKeys = React.useMemo(() => buildCamKeys(cues), [cues]);
  const {b1, b2, b3, b4, b5, m} = cues;
  const cam = cameraAt(frame, camKeys);

  // Zone 1 animations
  const z1Caliper = easeOutCubic(seg(frame, m.halfMm - 4, m.halfMm + 22));
  const z1RedPulse = 0.72 + 0.28 * Math.sin(frame * 0.22);

  // Zone 2 animations: chisel carving + relief press diagram
  const carveP = seg(frame, m.woodblock + 2, m.brayerInk - 10);
  const brayerPassP = easeInOutCubic(seg(frame, m.brayerInk - 8, m.pressPaper - 8));
  const pressDownP = easeInOutCubic(seg(frame, m.pressPaper - 6, m.pressPaper + 16));
  const liftUpP = easeOutCubic(seg(frame, m.darkOutline - 4, m.scaleWhite + 16));

  // Zone 3 animations: deliberate +0.5mm misregistration demo & loupe glide
  const z3ShiftP = easeInOutCubic(seg(frame, m.shiftHalfMm - 4, m.overlapDark + 12));
  const z3ShiftX = z3ShiftP * 22;
  const z3ShiftY = -z3ShiftP * 12;
  const loupeReveal = easeOutCubic(seg(frame, m.brightRed - 6, m.brightRed + 18));
  const loupeSlide = easeInOutCubic(seg(frame, m.brightRed, b3.to - 10));

  // Zone 4 animations: letterpress red plate shifting too far -> clogging -> snapping to 0
  const clog1 = easeInOutCubic(seg(frame, m.blockStroke - 6, m.widenMore - 4));
  const clog2 = easeInOutCubic(seg(frame, m.widenMore - 4, m.clogged + 14));
  const snapBack = easeOutCubic(seg(frame, m.keepGap - 6, m.keepGap + 14));
  const typeOffsetX = (clog1 * 8 + clog2 * 18) * (1 - snapBack);
  const typeOffsetY = (clog1 * 3 + clog2 * 9) * (1 - snapBack);
  const gaugePos = easeInOutCubic(seg(frame, m.lineThin - 10, b4.to - 18));

  // Zone 5 animations: pointer tracing dorsal vermilion edge
  const pointerP = easeInOutCubic(seg(frame, m.guideBack - 6, m.glideTail + 28));
  const pointerT = pointerP;
  const ptrX = (Z5 + 150) + pointerT * 435;
  const ptrY = 398 - Math.sin(pointerT * Math.PI) * 86 + pointerT * 24;

  return (
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <WoodcutStage cam={cam} worldWidth={WORLD_WIDTH} worldHeight={WORLD_HEIGHT}>
        {/* ================= ZONE 1 (B01): TWO FISH PROOFS — PERFECT vs 0.5MM OFFSET ================= */}
        {frame <= b1.to + 8 && (
          <g>
            {/* Subtle proof table guides visible from frame 1 while brayer rolls down */}
            <ProofFrame x={Z1 - 790} y={175} w={720} h={450} />
            <ProofFrame x={Z1 + 70} y={175} w={720} h={450} highlightColor={ink.vermilion} />
            <InkBrayerWipe x={Z1 - 830} y={130} width={1660} height={540} startFrame={1} endFrame={44} ink={ink.ink}>
              {/* Left proof: tight alignment */}
              <g transform={`translate(${Z1 - 710} 245)`}>
                <WoodcutFishArtwork fill={ink.prussian} opacity={0.92} />
                <g style={{mixBlendMode: 'multiply'}}>
                  <WoodcutFishArtwork fill={ink.ink} opacity={0.86} />
                </g>
              </g>

              {/* Right proof: +0.5mm vermilion misregistration catching the eye */}
              <g transform={`translate(${Z1 + 150} 245)`}>
                <g transform="translate(14 -9)">
                  <WoodcutFishArtwork fill={ink.vermilion} opacity={0.94} />
                </g>
                <g style={{mixBlendMode: 'multiply'}}>
                  <WoodcutFishArtwork fill={ink.ink} opacity={0.94} />
                </g>
              </g>
            </InkBrayerWipe>

            {/* Caliper bracket spotlighting the 0.5mm vermilion rim */}
            {z1Caliper > 0.01 && (
              <g opacity={z1Caliper}>
                <circle
                  cx={Z1 + 435}
                  cy={306}
                  r={72 + 5 * z1RedPulse}
                  fill="none"
                  stroke={ink.vermilion}
                  strokeWidth={4.5}
                  strokeDasharray="14 8"
                />
                <path
                  d={`M${Z1 + 435} 230 L${Z1 + 435} 145 L${Z1 + 565} 145`}
                  fill="none"
                  stroke={ink.vermilion}
                  strokeWidth={4}
                />
                <circle cx={Z1 + 435} cy={306} r={7} fill={ink.vermilion} />
              </g>
            )}

            <LetterpressSlug
              text="严丝合缝"
              x={Z1 - 630}
              y={665}
              width={400}
              size={58}
              rotation={-1.2}
              startFrame={m.tightAlign - 16}
              endFrame={m.tightAlign - 2}
              ink={ink.prussian}
            />
            <LetterpressSlug
              text="错位半毫米"
              x={Z1 + 185}
              y={665}
              width={480}
              size={58}
              rotation={1.2}
              startFrame={m.halfMm - 18}
              endFrame={m.halfMm - 4}
              ink={ink.vermilion}
            />
          </g>
        )}

        {/* ================= ZONE 2 (B02): CARVED WOODBLOCK & RELIEF PRESS CUTAWAY ================= */}
        {frame >= b2.from - 6 && frame <= b2.to + 8 && (
          <g>
            {/* Left/Center pearwood block surface */}
            <rect x={Z2 - 790} y={245} width={920} height={470} rx={6} fill="#caa274" stroke={ink.ink} strokeWidth={4} />
            <rect x={Z2 - 774} y={261} width={888} height={438} fill="#dfb888" stroke="#855a30" strokeWidth={2} />
            {/* Woodgrain lines */}
            {[295, 345, 398, 455, 512, 568, 625, 672].map((gy, idx) => (
              <path
                key={idx}
                d={`M${Z2 - 770} ${gy} Q${Z2 - 330} ${gy + (idx % 2 === 0 ? 10 : -10)} ${Z2 + 110} ${gy}`}
                fill="none"
                stroke="#9a6b3d"
                strokeWidth={1.6}
                opacity={0.35}
              />
            ))}

            {/* Native CarvedBlockReveal chiseling out the fish silhouette */}
            <CarvedBlockReveal
              x={Z2 - 660}
              y={325}
              width={560}
              height={310}
              startFrame={m.woodblock}
              endFrame={m.brayerInk - 8}
              d={FISH_FULL_PATH}
              ink={ink.ink}
              cuts={34}
              seed={7}
            />

            {/* Animated gouge chisel & deterministic flying wood shavings */}
            {carveP > 0.02 && carveP < 0.98 && (
              <g>
                <g transform={`translate(${Z2 - 650 + carveP * 540} ${470 + Math.sin(carveP * 20) * 65}) rotate(-28)`}>
                  <rect x={0} y={-8} width={115} height={16} rx={4} fill={ink.lead} stroke={ink.ink} strokeWidth={2.5} />
                  <polygon points="0,-8 -34,0 0,8" fill="#d9d2c5" stroke={ink.ink} strokeWidth={2.2} />
                  <rect x={112} y={-14} width={96} height={28} rx={9} fill="#7d4a26" stroke={ink.ink} strokeWidth={2.5} />
                </g>
                {[0, 1, 2, 3, 4].map((chip) => {
                  const cx = Z2 - 645 + carveP * 540 + jitter(hashSeed(frame, chip, 'cx'), 42);
                  const cy = 445 + jitter(hashSeed(frame, chip, 'cy'), 55) - 24;
                  const rot = jitter(hashSeed(frame, chip, 'r'), 160);
                  return (
                    <path
                      key={chip}
                      d="M-12 0 Q0 -9 12 2 Q4 8 -12 0 Z"
                      transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${rot.toFixed(1)})`}
                      fill="#f0d2a2"
                      stroke="#7d4a26"
                      strokeWidth={1.5}
                    />
                  );
                })}
              </g>
            )}

            {/* Right panel: Relief cross-section mechanics (ridges catch ink, grooves stay white) */}
            <g transform={`translate(${Z2 + 195} 245)`}>
              <rect x={0} y={0} width={595} height={470} fill="#faf3e6" stroke={ink.ink} strokeWidth={3.5} />
              {/* Carved block profile with raised ridges and recessed valleys */}
              <path
                d="M45 395 V300 H130 V348 H205 V300 H305 V348 H385 V300 H470 V348 H550 V395 Z"
                fill="#c29561"
                stroke={ink.ink}
                strokeWidth={3.5}
                strokeLinejoin="round"
              />
              {/* Inked black caps on raised ridges once brayer passes */}
              {[
                {rx: 45, rw: 85},
                {rx: 205, rw: 100},
                {rx: 385, rw: 85},
              ].map((ridge, i) => {
                const inked = brayerPassP * 510 + 40 >= ridge.rx;
                return inked ? (
                  <rect key={i} x={ridge.rx} y={291} width={ridge.rw} height={13} fill={ink.ink} />
                ) : null;
              })}
              {/* Moving cross-section brayer roller */}
              {brayerPassP > 0.01 && brayerPassP < 0.99 && (
                <g transform={`translate(${45 + brayerPassP * 490} 264)`}>
                  <circle cx={0} cy={0} r={26} fill={ink.ink} stroke={ink.lead} strokeWidth={4} />
                  <circle cx={0} cy={0} r={9} fill={ink.paper} />
                  <line x1={0} y1={-26} x2={0} y2={-78} stroke="#754628" strokeWidth={12} strokeLinecap="round" />
                </g>
              )}
              {/* Rag paper pressing onto inked ridges then lifting up to reveal negative white grooves */}
              <g transform={`translate(0 ${(pressDownP * 145 - liftUpP * 135).toFixed(1)})`}>
                <rect x={35} y={132} width={525} height={24} fill={ink.paper} stroke={ink.ink} strokeWidth={3} />
                {(pressDownP > 0.85 || liftUpP > 0.01) && (
                  <>
                    <rect x={45} y={150} width={85} height={8} fill={ink.ink} />
                    <rect x={205} y={150} width={100} height={8} fill={ink.ink} />
                    <rect x={385} y={150} width={85} height={8} fill={ink.ink} />
                    {/* Highlight arrows pointing to clean white carved gaps */}
                    <circle cx={167} cy={144} r={14} fill="none" stroke={ink.vermilion} strokeWidth={3} />
                    <circle cx={345} cy={144} r={14} fill="none" stroke={ink.vermilion} strokeWidth={3} />
                  </>
                )}
              </g>
            </g>

            <LetterpressSlug
              text="阴刻留白"
              x={Z2 - 785}
              y={105}
              width={420}
              size={60}
              rotation={-1.5}
              startFrame={b2.from + 12}
              endFrame={b2.from + 28}
            />
            <LetterpressSlug
              text="凸面受墨"
              x={Z2 + 275}
              y={105}
              width={420}
              size={60}
              rotation={1.5}
              startFrame={m.pressPaper - 18}
              endFrame={m.pressPaper - 2}
              ink={ink.vermilion}
            />
          </g>
        )}

        {/* ================= ZONE 3 (B03): 2-COLOR RISO REGISTRATION & HALFTONE ================= */}
        {frame >= b3.from - 6 && frame <= b3.to + 8 && (
          <g>
            <ProofFrame x={Z3 - 780} y={205} w={1560} h={495} />

            {/* Coarse Risograph halftone water field under InkBrayerWipe */}
            <InkBrayerWipe x={Z3 - 740} y={225} width={1480} height={455} startFrame={b3.from + 10} endFrame={m.regMarks - 8} ink={ink.prussian}>
              <HalftonePlate
                x={Z3 - 720}
                y={245}
                width={1440}
                height={415}
                startFrame={b3.from + 12}
                endFrame={m.regMarks + 10}
                ink={ink.ochre}
                cols={28}
                rows={10}
                density={(u, v) => 0.14 + 0.52 * Math.max(0, 1 - Math.abs(v - 0.55) * 1.9) * (0.4 + 0.6 * Math.sin(u * Math.PI))}
              />
            </InkBrayerWipe>

            {/* Registration crosshairs locking into position */}
            {frame >= m.regMarks - 10 && (
              <g>
                <RegistrationTarget cx={Z3 - 640} cy={452} r={22} color={ink.vermilion} />
                <RegistrationTarget cx={Z3 + 640} cy={452} r={22} color={ink.prussian} />
                <RegistrationTarget cx={Z3} cy={258} r={20} color={ink.ink} />
              </g>
            )}

            {/* Centerpiece RisoMisregisterPlate snapping first, then deliberately shifting +0.5mm to pop the dorsal rim */}
            <g transform={`translate(${Z3 - 370} 290) scale(1.32)`}>
              <RisoMisregisterPlate
                startFrame={b3.from + 22}
                snapStart={m.regMarks - 6}
                endFrame={m.regMarks + 20}
                dx={28}
                dy={-16}
                renderPlate={(tone) => (
                  <g transform={tone === 'vermilion' ? `translate(${z3ShiftX.toFixed(2)} ${z3ShiftY.toFixed(2)})` : undefined}>
                    <WoodcutFishArtwork
                      fill={tone === 'vermilion' ? ink.vermilion : ink.prussian}
                      opacity={0.86}
                    />
                  </g>
                )}
              />
              {/* Black keyline plate anchored firmly */}
              <g style={{mixBlendMode: 'multiply'}}>
                <WoodcutFishArtwork fill={ink.ink} opacity={0.42} />
              </g>
            </g>

            {/* Sliding brass printmaker's loupe magnifying the dark multiply overlap & bright red rim */}
            {loupeReveal > 0.01 && (
              <g opacity={loupeReveal} transform={`translate(${Z3 - 135 + loupeSlide * 290} ${342 + Math.sin(loupeSlide * Math.PI) * -28})`}>
                <circle cx={0} cy={0} r={96} fill="#fff9ee" stroke={ink.ink} strokeWidth={8} />
                <circle cx={0} cy={0} r={88} fill="none" stroke={ink.vermilion} strokeWidth={3} />
                {/* Magnified layered ink boundary inside loupe */}
                <path d="M-76 28 Q0 -26 76 14 L76 42 Q0 2 -76 54 Z" fill={ink.vermilion} />
                <path d="M-76 44 Q0 -10 76 30 L76 74 Q0 62 -76 74 Z" fill={ink.prussian} style={{mixBlendMode: 'multiply'}} />
                <line x1={68} y1={68} x2={132} y2={132} stroke="#5d381e" strokeWidth={18} strokeLinecap="round" />
              </g>
            )}

            <LetterpressSlug
              text="分色对位"
              x={Z3 - 780}
              y={95}
              width={410}
              size={60}
              rotation={-1.4}
              startFrame={b3.from + 12}
              endFrame={b3.from + 28}
            />
            <LetterpressSlug
              text="错半毫米提亮"
              x={Z3 + 170}
              y={732}
              width={580}
              size={58}
              rotation={1.2}
              startFrame={m.brightRed - 10}
              endFrame={m.brightRed + 6}
              ink={ink.vermilion}
            />
          </g>
        )}

        {/* ================= ZONE 4 (B04): LEAD LETTERPRESS COUNTEREXAMPLE ================= */}
        {frame >= b4.from - 6 && frame <= b4.to + 8 && (
          <g>
            {/* Large metal type galley tray */}
            <rect x={Z4 - 790} y={145} width={1580} height={330} fill="#e8dcc6" stroke={ink.ink} strokeWidth={4} />
            <rect x={Z4 - 774} y={161} width={1548} height={298} fill="#f7efe0" stroke={ink.lead} strokeWidth={2} />

            {/* Misregistered vermilion ghost behind the lead letterpress specimen */}
            {frame >= m.blockStroke - 10 && typeOffsetX > 0.4 && (
              <g transform={`translate(${typeOffsetX.toFixed(2)} ${typeOffsetY.toFixed(2)})`} opacity={0.78}>
                <foreignObject x={Z4 - 740} y={205} width={740} height={150}>
                  <div style={{
                    height: '100%',
                    display: 'grid',
                    placeItems: 'center',
                    fontFamily: FONT_SERIF,
                    fontSize: 88,
                    fontWeight: 900,
                    color: ink.vermilion,
                    letterSpacing: '0.06em',
                  }}>
                    版画活字
                  </div>
                </foreignObject>
              </g>
            )}

            {/* Heavy lead LetterpressSlug slamming down */}
            <LetterpressSlug
              text="版画活字"
              x={Z4 - 740}
              y={215}
              width={740}
              size={84}
              startFrame={b4.from + 12}
              endFrame={b4.from + 28}
              ink={ink.ink}
            />

            {/* Clogging alert markers when red ghost jams stroke counters */}
            {clog2 > 0.35 && snapBack < 0.7 && (
              <g opacity={(clog2 - 0.35) * (1 - snapBack) * 1.4} stroke={ink.vermilion} strokeWidth={5}>
                {[Z4 - 610, Z4 - 430, Z4 - 245, Z4 - 115].map((mx, idx) => (
                  <g key={idx} transform={`translate(${mx} 285)`}>
                    <circle cx={0} cy={0} r={34} fill="none" strokeDasharray="8 6" />
                    <line x1={-16} y1={-16} x2={16} y2={16} />
                    <line x1={16} y1={-16} x2={-16} y2={16} />
                  </g>
                ))}
              </g>
            )}

            {/* Right diagnostic slug */}
            <LetterpressSlug
              text="细字怕堵笔"
              x={Z4 + 100}
              y={230}
              width={560}
              size={58}
              rotation={1.6}
              startFrame={m.widenMore - 14}
              endFrame={m.widenMore + 2}
              ink={ink.vermilion}
            />

            {/* Bottom comparison cards: Bold Fish Contour vs Fine Letter Strokes + Micrometer */}
            <g transform={`translate(${Z4 - 760} 510)`}>
              {/* Left card: thick contour handles 0.5mm */}
              <rect x={0} y={0} width={710} height={195} fill="#faf3e6" stroke={ink.vermilion} strokeWidth={3.5} />
              <g transform="translate(36 22) scale(0.48)">
                <g transform="translate(18 -10)">
                  <WoodcutFishArtwork fill={ink.vermilion} opacity={0.92} />
                </g>
                <g style={{mixBlendMode: 'multiply'}}>
                  <WoodcutFishArtwork fill={ink.ink} opacity={0.92} />
                </g>
              </g>
              <path d="M350 98 H640" stroke={ink.ink} strokeWidth={24} strokeLinecap="round" />
              <path d="M350 86 H640" stroke={ink.vermilion} strokeWidth={8} strokeLinecap="round" />
              <circle cx={652} cy={98} r={22} fill={ink.prussian} />
              <path d="M642 98 L650 106 L664 90" fill="none" stroke={ink.paper} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />

              {/* Right card: thin hairlines require exact 0mm registration */}
              <rect x={810} y={0} width={710} height={195} fill="#faf3e6" stroke={ink.prussian} strokeWidth={3.5} />
              <RisoMisregisterPlate
                startFrame={m.brighten - 10}
                snapStart={m.keepGap - 10}
                endFrame={m.keepGap + 12}
                dx={18}
                dy={6}
                renderPlate={(tone) => (
                  <g transform="translate(860 52)">
                    {[0, 26, 52, 78, 104].map((ly) => (
                      <line key={ly} x1={0} y1={ly} x2={520} y2={ly} stroke={ink[tone]} strokeWidth={4.5} />
                    ))}
                  </g>
                )}
              />
              <circle cx={1460} cy={98} r={22} fill={ink.prussian} />
              <path d="M1450 98 L1458 106 L1472 90" fill="none" stroke={ink.paper} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />

              {/* Animated micrometer gauge bar sliding beneath */}
              <line x1={180} y1={222} x2={1340} y2={222} stroke={ink.lead} strokeWidth={5} strokeLinecap="round" />
              <circle cx={180 + gaugePos * 1160} cy={222} r={14} fill={ink.vermilion} stroke={ink.ink} strokeWidth={3} />
            </g>

            <LetterpressSlug
              text="先看线粗细"
              x={Z4 - 280}
              y={742}
              width={560}
              size={58}
              startFrame={m.lineThin - 14}
              endFrame={m.lineThin + 2}
              ink={ink.prussian}
            />
          </g>
        )}

        {/* ================= ZONE 5 (B05): MASTER PROOF REPRISE — GUIDE OR BLOCK? ================= */}
        {frame >= b5.from - 6 && (
          <g>
            <InkBrayerWipe x={Z5 - 830} y={205} width={1660} height={470} startFrame={b5.from + 4} endFrame={b5.from + 46} ink={ink.ink}>
              <ProofFrame x={Z5 - 790} y={220} w={720} h={435} />
              <g transform={`translate(${Z5 - 710} 282)`}>
                <WoodcutFishArtwork fill={ink.prussian} opacity={0.92} />
                <g style={{mixBlendMode: 'multiply'}}>
                  <WoodcutFishArtwork fill={ink.ink} opacity={0.85} />
                </g>
              </g>

              <ProofFrame x={Z5 + 70} y={220} w={720} h={435} highlightColor={ink.vermilion} />
              <g transform={`translate(${Z5 + 150} 282)`}>
                <g transform="translate(14 -9)">
                  <WoodcutFishArtwork fill={ink.vermilion} opacity={0.95} />
                </g>
                <g style={{mixBlendMode: 'multiply'}}>
                  <WoodcutFishArtwork fill={ink.ink} opacity={0.94} />
                </g>
                {/* Scale flow highlights on mark('刀痕') */}
                {frame >= m.gougeMarks - 4 && (
                  <g opacity={easeOutCubic(seg(frame, m.gougeMarks - 4, m.gougeMarks + 24))}>
                    {FISH_SCALE_CUTS.slice(0, 8).map((d, idx) => (
                      <path key={idx} d={d} fill="none" stroke={ink.ochre} strokeWidth={4} strokeLinecap="round" />
                    ))}
                  </g>
                )}
              </g>
            </InkBrayerWipe>

            {/* Brass printmaker pointer tracing along the vermilion dorsal edge from head to tail */}
            {frame >= m.thatHalfMm - 6 && (
              <g>
                <path
                  d={`M${Z5 + 190} 418 Q${Z5 + 370} 312 ${Z5 + 625} 375`}
                  fill="none"
                  stroke={ink.vermilion}
                  strokeWidth={5}
                  strokeDasharray="12 10"
                  opacity={0.85}
                />
                <g transform={`translate(${ptrX.toFixed(1)} ${ptrY.toFixed(1)})`}>
                  <circle cx={0} cy={0} r={16} fill="none" stroke={ink.vermilion} strokeWidth={4} />
                  <circle cx={0} cy={0} r={6} fill={ink.ochre} stroke={ink.ink} strokeWidth={2} />
                </g>
              </g>
            )}

            <LetterpressSlug
              text="半毫米的印刷魔法"
              x={Z5 - 410}
              y={96}
              width={820}
              size={66}
              startFrame={b5.from + 14}
              endFrame={b5.from + 30}
              ink={ink.ink}
            />
            <LetterpressSlug
              text="指路"
              x={Z5 - 590}
              y={695}
              width={320}
              size={64}
              rotation={-2}
              startFrame={m.guideRoad - 34}
              endFrame={m.guideRoad - 20}
              ink={ink.vermilion}
            />
            <LetterpressSlug
              text="挡路"
              x={Z5 + 270}
              y={695}
              width={320}
              size={64}
              rotation={2}
              startFrame={m.blockRoad - 34}
              endFrame={m.blockRoad - 20}
              ink={ink.prussian}
            />
          </g>
        )}
      </WoodcutStage>

      <WoodcutSubtitles
        highlights={[
          {text: '半毫米', role: 'A'},
          {text: '朱红', role: 'A'},
          {text: '木版', role: 'B'},
          {text: '定位线', role: 'B'},
          {text: '小铅字', role: 'B'},
          {text: '指路', role: 'A'},
          {text: '挡路', role: 'B'},
        ]}
        emphasis={['红边', '凹槽', '凸面', '重影']}
      />
    </div>
  );
};

function buildManifest({time, timeline, manifest}: BuildManifestContext) {
  const cues = computeCues(time);
  const camKeys = buildCamKeys(cues);
  const {b1, b2, b3, b4, b5, m} = cues;
  const camAt = (f: number) => cameraAt(f, camKeys);

  // Zone 1
  emitWoodcutMove(manifest, {type: 'ink_roll', startFrame: 1, endFrame: 44, pan: 0});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: m.halfMm - 18, endFrame: m.halfMm - 4, pan: 0.3});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: m.tightAlign - 16, endFrame: m.tightAlign - 2, pan: -0.3});
  emitWoodcutTextEvents(manifest, {
    id: 'wc-b1-halfmm',
    text: '错位半毫米',
    x: Z1 + 185,
    y: 665,
    width: 480,
    size: 58,
    rotation: 1.2,
    startFrame: m.halfMm - 18,
    endFrame: m.halfMm - 4,
    toFrame: b1.to - 4,
    cam: camAt(m.halfMm),
  });
  emitWoodcutTextEvents(manifest, {
    id: 'wc-b1-tight',
    text: '严丝合缝',
    x: Z1 - 630,
    y: 665,
    width: 400,
    size: 58,
    rotation: -1.2,
    startFrame: m.tightAlign - 16,
    endFrame: m.tightAlign - 2,
    toFrame: b1.to - 4,
    cam: camAt(m.tightAlign),
  });

  // Zone 2
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: b2.from + 12, endFrame: b2.from + 28, pan: -0.35});
  emitWoodcutMove(manifest, {type: 'wood_carve', startFrame: m.woodblock, endFrame: m.woodChips + 18, pan: -0.2});
  emitWoodcutMove(manifest, {type: 'wood_carve', startFrame: m.woodChips + 20, endFrame: m.brayerInk - 10, pan: -0.1});
  emitWoodcutMove(manifest, {type: 'ink_roll', startFrame: m.brayerInk - 8, endFrame: m.pressPaper - 8, pan: 0.25});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: m.pressPaper - 18, endFrame: m.pressPaper - 2, pan: 0.3});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: m.pressPaper, endFrame: m.pressPaper + 14, pan: 0.25});
  emitWoodcutTextEvents(manifest, {
    id: 'wc-b2-carve',
    text: '阴刻留白',
    x: Z2 - 785,
    y: 105,
    width: 420,
    size: 60,
    rotation: -1.5,
    startFrame: b2.from + 12,
    endFrame: b2.from + 28,
    toFrame: b2.to - 4,
    cam: camAt(b2.from + 30),
  });
  emitWoodcutTextEvents(manifest, {
    id: 'wc-b2-relief',
    text: '凸面受墨',
    x: Z2 + 275,
    y: 105,
    width: 420,
    size: 60,
    rotation: 1.5,
    startFrame: m.pressPaper - 18,
    endFrame: m.pressPaper - 2,
    toFrame: b2.to - 4,
    cam: camAt(m.pressPaper),
  });

  // Zone 3
  emitWoodcutMove(manifest, {type: 'ink_roll', startFrame: b3.from + 10, endFrame: m.regMarks - 8, pan: 0});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: b3.from + 12, endFrame: b3.from + 28, pan: -0.35});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: m.regMarks - 6, endFrame: m.regMarks + 20, pan: 0});
  emitWoodcutMove(manifest, {type: 'ink_roll', startFrame: m.shiftHalfMm - 4, endFrame: m.overlapDark + 12, pan: 0.15});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: m.brightRed - 10, endFrame: m.brightRed + 6, pan: 0.3});
  emitWoodcutTextEvents(manifest, {
    id: 'wc-b3-reg',
    text: '分色对位',
    x: Z3 - 780,
    y: 95,
    width: 410,
    size: 60,
    rotation: -1.4,
    startFrame: b3.from + 12,
    endFrame: b3.from + 28,
    toFrame: b3.to - 4,
    cam: camAt(b3.from + 30),
  });
  emitWoodcutTextEvents(manifest, {
    id: 'wc-b3-pop',
    text: '错半毫米提亮',
    x: Z3 + 170,
    y: 732,
    width: 580,
    size: 58,
    rotation: 1.2,
    startFrame: m.brightRed - 10,
    endFrame: m.brightRed + 6,
    toFrame: b3.to - 4,
    cam: camAt(m.brightRed + 10),
  });

  // Zone 4
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: b4.from + 12, endFrame: b4.from + 28, pan: -0.25});
  emitWoodcutMove(manifest, {type: 'ink_roll', startFrame: m.blockStroke - 6, endFrame: m.clogged + 10, pan: -0.15});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: m.widenMore - 14, endFrame: m.widenMore + 2, pan: 0.35});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: m.keepGap - 10, endFrame: m.keepGap + 12, pan: 0.2});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: m.lineThin - 14, endFrame: m.lineThin + 2, pan: 0});
  emitWoodcutTextEvents(manifest, {
    id: 'wc-b4-specimen',
    text: '版画活字',
    x: Z4 - 740,
    y: 215,
    width: 740,
    size: 84,
    startFrame: b4.from + 12,
    endFrame: b4.from + 28,
    toFrame: b4.to - 4,
    cam: camAt(b4.from + 30),
  });
  emitWoodcutTextEvents(manifest, {
    id: 'wc-b4-clog',
    text: '细字怕堵笔',
    x: Z4 + 100,
    y: 230,
    width: 560,
    size: 58,
    rotation: 1.6,
    startFrame: m.widenMore - 14,
    endFrame: m.widenMore + 2,
    toFrame: b4.to - 4,
    cam: camAt(m.widenMore + 8),
  });
  emitWoodcutTextEvents(manifest, {
    id: 'wc-b4-rule',
    text: '先看线粗细',
    x: Z4 - 280,
    y: 742,
    width: 560,
    size: 58,
    startFrame: m.lineThin - 14,
    endFrame: m.lineThin + 2,
    toFrame: b4.to - 4,
    cam: camAt(m.lineThin + 8),
  });

  // Zone 5
  emitWoodcutMove(manifest, {type: 'ink_roll', startFrame: b5.from + 4, endFrame: b5.from + 46, pan: 0});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: b5.from + 14, endFrame: b5.from + 30, pan: 0});
  emitWoodcutMove(manifest, {type: 'wood_carve', startFrame: m.gougeMarks - 4, endFrame: m.gougeMarks + 24, pan: 0.25});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: m.guideRoad - 34, endFrame: m.guideRoad - 20, pan: -0.35});
  emitWoodcutMove(manifest, {type: 'press_stamp', startFrame: m.blockRoad - 34, endFrame: m.blockRoad - 20, pan: 0.35});
  emitWoodcutTextEvents(manifest, {
    id: 'wc-b5-title',
    text: '半毫米的印刷魔法',
    x: Z5 - 410,
    y: 96,
    width: 820,
    size: 66,
    startFrame: b5.from + 14,
    endFrame: b5.from + 30,
    toFrame: timeline.totalFrames,
    cam: camAt(b5.from + 35),
  });
  emitWoodcutTextEvents(manifest, {
    id: 'wc-b5-guide',
    text: '指路',
    x: Z5 - 590,
    y: 695,
    width: 320,
    size: 64,
    rotation: -2,
    startFrame: m.guideRoad - 34,
    endFrame: m.guideRoad - 20,
    toFrame: timeline.totalFrames,
    cam: camAt(m.guideRoad),
  });
  emitWoodcutTextEvents(manifest, {
    id: 'wc-b5-block',
    text: '挡路',
    x: Z5 + 270,
    y: 695,
    width: 320,
    size: 64,
    rotation: 2,
    startFrame: m.blockRoad - 34,
    endFrame: m.blockRoad - 20,
    toFrame: timeline.totalFrames,
    cam: camAt(m.blockRoad),
  });
}

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'woodcut-print',
  slug: 'demo-woodcut-print',
  defaultAudioSrc: 'demo-audio/woodcut-print.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: WoodcutPrintDemoScene,
});
