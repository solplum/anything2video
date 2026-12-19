import React from 'react';
import {
  FONT_MONO,
  FONT_SANS,
  cameraAt,
  clamp01,
  defineFilm,
  easeInOutCubic,
  easeOutCubic,
  seg,
  useFilm,
  type BuildManifestContext,
  type CameraKeyframe,
  type ScriptJson,
  type TimeHelper,
  type Timeline,
} from '../../core';
import {
  CodeStreamWindow,
  CursorSpotlight,
  DataflowBeam,
  FloatingGlassWindow,
  GLASS_COLORS as C,
  GlassSpaceStage,
  GlassSubtitles,
  ProductMediaFrame,
  emitGlassMoveEvents,
  emitGlassTextEvents,
  type CodeStreamLine,
  type CursorTarget,
} from '../../styles/glass-product';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "浏览器输入网址后的100毫秒：从DNS到像素点亮的全链路",
  "title": "网址回车后的100毫秒",
  "mood": "tech",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "以首批像素和未完成页面形成悬念",
      "visual": "光标在地址栏落下，右窗口仍暗着，计时轨迹从输入端点亮。",
      "sourceIds": [],
      "narration": [
        "你敲下回车，网页还没到，浏览器已经在抢时间。",
        "把开头一百毫秒按慢放，那些像素究竟怎么来的？",
        "实际速度随网络和页面而变，先走一遍顺利的路线。"
      ]
    },
    {
      "id": "B02",
      "intent": "沿缓存与域名解析找到服务器地址",
      "visual": "地址栏下拉出代码窗口，解析结果点亮连线与地址节点。",
      "sourceIds": [],
      "narration": [
        "第一步是确认要访问谁，网址里的域名只是名字。",
        "浏览器先用还能用的缓存，找不到才查询域名解析。"
      ]
    },
    {
      "id": "B03",
      "intent": "区分已有连接与新连接后发送请求",
      "visual": "光标在两条分支间切换，双向光包走过握手节点，随后请求离开窗口。",
      "sourceIds": [],
      "narration": [
        "如果已有可用连接，请求就能直接走那条路。",
        "新建连接时，通信双方还要完成传输和加密握手。",
        "等安全连接就绪，浏览器发出请求，催来第一批字节。"
      ]
    },
    {
      "id": "B04",
      "intent": "用流式解析说明像素为何先于页面完整到达",
      "visual": "代码行逐条出现并发出光包，结构、样式和布局节点依次有反馈。",
      "sourceIds": [],
      "narration": [
        "第一段网页文本一到，浏览器就能开始拆出页面结构。",
        "样式陆续到齐后，它计算每块内容的位置和尺寸。",
        "绘制和合成把这些结果变成屏幕上的第一批像素。",
        "此时图片可能还在下载，稍后才会填进留出的空位。"
      ]
    },
    {
      "id": "B05",
      "intent": "用两次访问的对照收束速度问题",
      "visual": "两个同构窗口并排重放同一路径，让等待段的长度差异显形。",
      "sourceIds": [],
      "narration": [
        "同一个网址连着打开两次，走过的等待段可能不同。",
        "缓存省下问路，连接复用省下握手，页面仍要绘制。",
        "首屏所需的资源先到，画面就能先亮起来。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1620,
  "sentences": [
    {
      "id": "S01",
      "from": 27,
      "to": 116,
      "text": "你敲下回车，网页还没到，浏览器已经在抢时间。",
      "subs": [
        {
          "from": 27,
          "to": 116,
          "text": "你敲下回车，网页还没到，浏览器已经在抢时间。",
          "chars": [28, 33, 37, 40, 44, 44, 53, 58, 61, 63, 67, 67, 81, 84, 88, 93, 96, 100, 102, 107, 110, 110]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 125,
      "to": 205,
      "text": "把开头一百毫秒按慢放，那些像素究竟怎么来的？",
      "subs": [
        {
          "from": 125,
          "to": 205,
          "text": "把开头一百毫秒按慢放，那些像素究竟怎么来的？",
          "chars": [126, 130, 134, 138, 141, 144, 148, 152, 156, 160, 160, 167, 174, 177, 181, 184, 188, 192, 194, 196, 201, 201]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 221,
      "to": 306,
      "text": "实际速度随网络和页面而变，先走一遍顺利的路线。",
      "subs": [
        {
          "from": 221,
          "to": 306,
          "text": "实际速度随网络和页面而变，先走一遍顺利的路线。",
          "chars": [223, 228, 232, 236, 240, 244, 249, 251, 253, 256, 260, 263, 263, 273, 277, 282, 284, 287, 292, 294, 296, 300, 300]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S04",
      "from": 331,
      "to": 421,
      "text": "第一步是确认要访问谁，网址里的域名只是名字。",
      "subs": [
        {
          "from": 331,
          "to": 421,
          "text": "第一步是确认要访问谁，网址里的域名只是名字。",
          "chars": [333, 337, 339, 343, 346, 350, 353, 357, 360, 365, 365, 372, 381, 386, 389, 391, 396, 403, 407, 410, 415, 415]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 430,
      "to": 535,
      "text": "浏览器先用还能用的缓存，找不到才查询域名解析。",
      "subs": [
        {
          "from": 430,
          "to": 535,
          "text": "浏览器先用还能用的缓存，找不到才查询域名解析。",
          "chars": [430, 435, 440, 445, 450, 454, 458, 460, 464, 466, 471, 471, 482, 489, 491, 496, 506, 510, 515, 519, 523, 528, 528]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S06",
      "from": 563,
      "to": 647,
      "text": "如果已有可用连接，请求就能直接走那条路。",
      "subs": [
        {
          "from": 563,
          "to": 647,
          "text": "如果已有可用连接，请求就能直接走那条路。",
          "chars": [564, 568, 572, 576, 578, 583, 586, 589, 589, 606, 611, 616, 620, 623, 627, 632, 635, 637, 642, 642]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S07",
      "from": 656,
      "to": 747,
      "text": "新建连接时，通信双方还要完成传输和加密握手。",
      "subs": [
        {
          "from": 656,
          "to": 747,
          "text": "新建连接时，通信双方还要完成传输和加密握手。",
          "chars": [656, 662, 665, 668, 673, 673, 687, 692, 696, 700, 704, 707, 711, 714, 719, 723, 727, 731, 734, 737, 742, 742]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S08",
      "from": 756,
      "to": 851,
      "text": "等安全连接就绪，浏览器发出请求，催来第一批字节。",
      "subs": [
        {
          "from": 756,
          "to": 851,
          "text": "等安全连接就绪，浏览器发出请求，催来第一批字节。",
          "chars": [756, 762, 765, 769, 773, 777, 781, 781, 791, 794, 797, 802, 805, 809, 812, 812, 824, 828, 831, 835, 838, 841, 845, 845]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S09",
      "from": 876,
      "to": 970,
      "text": "第一段网页文本一到，浏览器就能开始拆出页面结构。",
      "subs": [
        {
          "from": 876,
          "to": 970,
          "text": "第一段网页文本一到，浏览器就能开始拆出页面结构。",
          "chars": [877, 880, 882, 886, 889, 892, 896, 900, 903, 903, 918, 921, 925, 930, 933, 936, 940, 944, 948, 952, 956, 959, 965, 965]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S10",
      "from": 979,
      "to": 1067,
      "text": "样式陆续到齐后，它计算每块内容的位置和尺寸。",
      "subs": [
        {
          "from": 979,
          "to": 1067,
          "text": "样式陆续到齐后，它计算每块内容的位置和尺寸。",
          "chars": [979, 985, 988, 992, 995, 998, 1003, 1003, 1017, 1021, 1025, 1029, 1033, 1036, 1041, 1043, 1046, 1050, 1053, 1056, 1061, 1061]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S11",
      "from": 1076,
      "to": 1171,
      "text": "绘制和合成把这些结果变成屏幕上的第一批像素。",
      "subs": [
        {
          "from": 1076,
          "to": 1171,
          "text": "绘制和合成把这些结果变成屏幕上的第一批像素。",
          "chars": [1076, 1082, 1086, 1089, 1093, 1099, 1109, 1112, 1115, 1119, 1125, 1133, 1136, 1141, 1144, 1147, 1151, 1154, 1156, 1159, 1164, 1164]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S12",
      "from": 1180,
      "to": 1272,
      "text": "此时图片可能还在下载，稍后才会填进留出的空位。",
      "subs": [
        {
          "from": 1180,
          "to": 1272,
          "text": "此时图片可能还在下载，稍后才会填进留出的空位。",
          "chars": [1181, 1185, 1189, 1193, 1197, 1202, 1205, 1209, 1212, 1216, 1216, 1226, 1233, 1237, 1242, 1244, 1248, 1253, 1256, 1261, 1263, 1266, 1266]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S13",
      "from": 1297,
      "to": 1383,
      "text": "同一个网址连着打开两次，走过的等待段可能不同。",
      "subs": [
        {
          "from": 1297,
          "to": 1383,
          "text": "同一个网址连着打开两次，走过的等待段可能不同。",
          "chars": [1298, 1303, 1305, 1308, 1312, 1316, 1319, 1323, 1326, 1329, 1334, 1334, 1341, 1350, 1352, 1355, 1359, 1362, 1367, 1370, 1373, 1375, 1375]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S14",
      "from": 1392,
      "to": 1485,
      "text": "缓存省下问路，连接复用省下握手，页面仍要绘制。",
      "subs": [
        {
          "from": 1392,
          "to": 1485,
          "text": "缓存省下问路，连接复用省下握手，页面仍要绘制。",
          "chars": [1392, 1396, 1402, 1406, 1410, 1413, 1413, 1419, 1427, 1431, 1436, 1440, 1445, 1447, 1451, 1451, 1456, 1465, 1469, 1473, 1475, 1479, 1479]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S15",
      "from": 1494,
      "to": 1567,
      "text": "首屏所需的资源先到，画面就能先亮起来。",
      "subs": [
        {
          "from": 1494,
          "to": 1567,
          "text": "首屏所需的资源先到，画面就能先亮起来。",
          "chars": [1495, 1501, 1506, 1510, 1514, 1516, 1520, 1522, 1527, 1527, 1534, 1542, 1545, 1550, 1552, 1555, 1560, 1563, 1563]
        }
      ],
      "beatId": "B05"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "以首批像素和未完成页面形成悬念",
      "from": 1,
      "to": 318,
      "sentenceStartIdx": 0,
      "sentenceCount": 3
    },
    {
      "id": "B02",
      "intent": "沿缓存与域名解析找到服务器地址",
      "from": 319,
      "to": 550,
      "sentenceStartIdx": 3,
      "sentenceCount": 2
    },
    {
      "id": "B03",
      "intent": "区分已有连接与新连接后发送请求",
      "from": 551,
      "to": 863,
      "sentenceStartIdx": 5,
      "sentenceCount": 3
    },
    {
      "id": "B04",
      "intent": "用流式解析说明像素为何先于页面完整到达",
      "from": 864,
      "to": 1284,
      "sentenceStartIdx": 8,
      "sentenceCount": 4
    },
    {
      "id": "B05",
      "intent": "用两次访问的对照收束速度问题",
      "from": 1285,
      "to": 1620,
      "sentenceStartIdx": 12,
      "sentenceCount": 3
    }
  ],
  "beatGrid": {
    "track": "staring-at-the-night-sky-168.mp3",
    "bpm": 117.45,
    "reliable": true,
    "beats_s": [0.1625, 0.6966, 1.2307, 1.7647, 2.2523, 2.7632, 3.274, 3.7849, 4.2725, 4.7833, 5.2941, 5.805, 6.339, 6.8499, 7.3375, 7.8483, 8.3592, 8.8468, 9.3576, 9.8917, 10.4258, 10.9366, 11.4474, 11.9583, 12.4923, 13.0264, 13.5372, 14.0481, 14.5589, 15.093, 15.6502, 16.1611, 16.6719, 17.1828, 17.7168, 18.2044, 18.6921, 19.2261, 19.737, 20.2478, 20.8051, 21.3391, 21.8268, 22.3608, 22.8484, 23.3825, 23.8701, 24.381, 24.8686, 25.4026, 25.9135, 26.4243, 26.9351, 27.4692, 27.98, 28.4677, 28.9785, 29.4893, 30.0234, 30.511, 31.0219, 31.5095, 32.0203, 32.5544, 33.0652, 33.5528, 34.0405, 34.5281, 35.0389, 35.5265, 36.0374, 36.525, 37.059, 37.5699, 38.0807, 38.5916, 39.1024, 39.59, 40.1009, 40.5885, 41.1225, 41.6334, 42.1442, 42.6783, 43.1659, 43.6535, 44.1411, 44.6288, 45.0932, 45.5343, 45.9987, 46.5096, 47.0436, 47.5545, 48.0653, 48.5761, 49.087, 49.5978, 50.0854, 50.5963, 51.0607, 51.5483, 52.0824, 52.6164, 53.1969, 53.7542, 54.2418, 54.7527, 55.2635, 55.7743, 56.2852, 56.7728, 57.2604, 57.748, 58.2356, 58.7233, 59.2341, 59.7682, 60.279, 60.7898, 61.3007, 61.7883, 62.2991, 62.7868, 63.2976, 63.8084, 64.3193, 64.8069, 65.3177, 65.8286, 66.3394, 66.7806, 67.2218, 67.6862, 68.197, 68.6846, 69.1722, 69.6599, 70.1939, 70.6815, 71.1692, 71.68, 72.2141, 72.7249, 73.2357, 73.7234, 74.211, 74.7218, 75.2559, 75.7667, 76.3008, 76.8116, 77.2992, 77.8101, 78.3441, 78.8317, 79.3426, 79.8534, 80.3875, 80.8983, 81.4324, 81.9432, 82.4541, 82.9649, 83.4757, 83.9634, 84.5206, 85.0315, 85.5423, 86.0764, 86.6104, 87.1445, 87.6321, 88.1429, 88.6306, 89.1414, 89.6522, 90.1631, 90.6507, 91.1848, 91.7188, 92.2297, 92.7405, 93.2281, 93.6925, 94.1801, 94.7142, 95.225, 95.7359, 96.2467, 96.7808, 97.2916, 97.7792, 98.2901, 98.7777, 99.2653, 99.7994, 100.2638, 100.7978, 101.3087, 101.8195, 102.3303, 102.8644, 103.3752, 103.8861, 104.4201, 104.9542, 105.4418, 105.9294, 106.4403, 106.9511, 107.462, 107.9496, 108.4604, 108.948, 109.4124, 109.8536, 110.318, 110.7824, 111.27, 111.7576, 112.2685, 112.7561, 113.2902, 113.801, 114.2886, 114.7995, 115.3103, 115.8211, 116.332, 116.8196, 117.3537, 117.9109, 118.4218, 118.8862, 119.3738, 119.8846, 120.4187, 120.976, 121.5332, 122.0441, 122.5549, 123.089, 123.5998, 124.1107, 124.6447, 125.0859, 125.5967, 126.1308, 126.6649, 127.2221, 127.7562, 128.2902, 128.8011, 129.3119, 129.8228, 130.3336, 130.8212, 131.3553, 131.8661, 132.377, 132.8878, 133.3986, 133.9095, 134.4203, 134.9312, 135.442, 135.9528, 136.4637, 136.9513, 137.4621, 137.973, 138.4838, 138.9946, 139.5055, 140.0163],
    "downbeats_s": [0.1625, 2.2523, 4.2725, 6.339, 8.3592, 10.4258, 12.4923, 14.5589, 16.6719, 18.6921, 20.8051, 22.8484, 24.8686, 26.9351, 28.9785, 31.0219, 33.0652, 35.0389, 37.059, 39.1024, 41.1225, 43.1659, 45.0932, 47.0436, 49.087, 51.0607, 53.1969, 55.2635, 57.2604, 59.2341, 61.3007, 63.2976, 65.3177, 67.2218, 69.1722, 71.1692, 73.2357, 75.2559, 77.2992, 79.3426, 81.4324, 83.4757, 85.5423, 87.6321, 89.6522, 91.7188, 93.6925, 95.7359, 97.7792, 99.7994, 101.8195, 103.8861, 105.9294, 107.9496, 109.8536, 111.7576, 113.801, 115.8211, 117.9109, 119.8846, 122.0441, 124.1107, 126.1308, 128.2902, 130.3336, 132.377, 134.4203, 136.4637, 138.4838]
  }
};

interface GlassMarks {
  b1: ReturnType<TimeHelper['beat']>;
  b2: ReturnType<TimeHelper['beat']>;
  b3: ReturnType<TimeHelper['beat']>;
  b4: ReturnType<TimeHelper['beat']>;
  b5: ReturnType<TimeHelper['beat']>;
  mEnter: number;
  m100ms: number;
  mPixels: number;
  mSmoothPath: number;
  mStep1: number;
  mDomainName: number;
  mCache: number;
  mDns: number;
  mReuseConn: number;
  mNewConn: number;
  mTlsHandshake: number;
  mSendReq: number;
  mFirstBytes: number;
  mHtmlText: number;
  mDomStruct: number;
  mStyles: number;
  mLayout: number;
  mPaint: number;
  mImgLoad: number;
  mReservedSlot: number;
  mTwice: number;
  mCacheSkip: number;
  mConnReuse: number;
  mStillPaint: number;
  mFirstScreen: number;
  mLitFirst: number;
}

function getMarks(time: TimeHelper): GlassMarks {
  return {
    b1: time.beat('B01'),
    b2: time.beat('B02'),
    b3: time.beat('B03'),
    b4: time.beat('B04'),
    b5: time.beat('B05'),
    mEnter: time.mark('敲下回车', {beatId: 'B01'}),
    m100ms: time.mark('一百毫秒', {beatId: 'B01'}),
    mPixels: time.mark('像素', {beatId: 'B01'}),
    mSmoothPath: time.mark('顺利的路线', {beatId: 'B01'}),
    mStep1: time.mark('第一步', {beatId: 'B02'}),
    mDomainName: time.mark('域名只是名字', {beatId: 'B02'}),
    mCache: time.mark('缓存', {beatId: 'B02'}),
    mDns: time.mark('域名解析', {beatId: 'B02'}),
    mReuseConn: time.mark('可用连接', {beatId: 'B03'}),
    mNewConn: time.mark('新建连接', {beatId: 'B03'}),
    mTlsHandshake: time.mark('加密握手', {beatId: 'B03'}),
    mSendReq: time.mark('发出请求', {beatId: 'B03'}),
    mFirstBytes: time.mark('第一批字节', {beatId: 'B03'}),
    mHtmlText: time.mark('网页文本', {beatId: 'B04'}),
    mDomStruct: time.mark('页面结构', {beatId: 'B04'}),
    mStyles: time.mark('样式', {beatId: 'B04'}),
    mLayout: time.mark('位置和尺寸', {beatId: 'B04'}),
    mPaint: time.mark('绘制和合成', {beatId: 'B04'}),
    mImgLoad: time.mark('图片可能还在下载', {beatId: 'B04'}),
    mReservedSlot: time.mark('留出的空位', {beatId: 'B04'}),
    mTwice: time.mark('打开两次', {beatId: 'B05'}),
    mCacheSkip: time.mark('缓存省下问路', {beatId: 'B05'}),
    mConnReuse: time.mark('连接复用', {beatId: 'B05'}),
    mStillPaint: time.mark('页面仍要绘制', {beatId: 'B05'}),
    mFirstScreen: time.mark('首屏', {beatId: 'B05'}),
    mLitFirst: time.mark('先亮起来', {beatId: 'B05'}),
  };
}

function buildCursorTrack(m: GlassMarks): CursorTarget[] {
  return [
    {frame: 12, x: 520, y: 196},
    {frame: m.mEnter, x: 960, y: 196, click: true},
    {frame: m.m100ms, x: 520, y: 342, click: true},
    {frame: m.mSmoothPath, x: 1450, y: 420},

    {frame: m.mStep1 + 10, x: 350, y: 240},
    {frame: m.mCache, x: 970, y: 260, click: true},
    {frame: m.mDns, x: 970, y: 635, click: true},
    {frame: m.b2.to - 12, x: 1560, y: 460},

    {frame: m.mReuseConn + 4, x: 980, y: 185, click: true},
    {frame: m.mNewConn + 6, x: 360, y: 485, click: true},
    {frame: m.mTlsHandshake, x: 1020, y: 635, click: true},
    {frame: m.mSendReq, x: 1570, y: 520, click: true},

    {frame: m.mDomStruct, x: 950, y: 250, click: true},
    {frame: m.mLayout, x: 950, y: 495, click: true},
    {frame: m.mPaint, x: 1560, y: 310},
    {frame: m.mReservedSlot, x: 1560, y: 590, click: true},

    {frame: m.mCacheSkip, x: 1410, y: 270, click: true},
    {frame: m.mConnReuse + 8, x: 1410, y: 410, click: true},
    {frame: m.mLitFirst, x: 1410, y: 660, click: true},
  ];
}

function buildCodeLines(m: GlassMarks) {
  const b1: CodeStreamLine[] = [
    {text: 'nav.go("demo.dev")', startFrame: m.mEnter + 3, endFrame: m.mEnter + 27},
    {text: 'trace.slowmo(100)', startFrame: m.m100ms + 1, endFrame: m.m100ms + 27},
  ];
  const b2: CodeStreamLine[] = [
    {text: 'host = "demo.dev"', startFrame: m.mStep1 + 3, endFrame: m.mStep1 + 27},
    {text: 'cache.get(host)', startFrame: m.mCache - 24, endFrame: m.mCache - 2},
  ];
  const b3: CodeStreamLine[] = [
    {text: 'tcp.connect(443)', startFrame: m.mNewConn + 2, endFrame: m.mNewConn + 26},
    {text: 'tls.handshake(1.3)', startFrame: m.mTlsHandshake - 11, endFrame: m.mTlsHandshake + 13},
    {text: 'http.get("/app")', startFrame: m.mSendReq - 36, endFrame: m.mSendReq - 14},
  ];
  const b4: CodeStreamLine[] = [
    {text: '<main class="hero">', startFrame: m.mHtmlText - 7, endFrame: m.mHtmlText + 17},
    {text: '.hero { grid: 1fr }', startFrame: m.mStyles + 1, endFrame: m.mStyles + 25},
    {text: 'gpu.composite()', startFrame: m.mPaint, endFrame: m.mPaint + 24},
  ];
  return {b1, b2, b3, b4};
}

function buildCameraKeys(m: GlassMarks): CameraKeyframe[] {
  return [
    {frame: m.b1.from, cx: 960, cy: 462, zoom: 0.96},
    {frame: Math.round((m.b1.from + m.b1.to) * 0.55), cx: 950, cy: 454, zoom: 1.01, ease: 'inOutCubic'},
    {frame: m.b1.to, cx: 966, cy: 460, zoom: 0.99, ease: 'inOutCubic'},

    {frame: m.b2.from + 1, cx: 960, cy: 460, zoom: 0.96, ease: 'cut'},
    {frame: m.b2.to, cx: 974, cy: 456, zoom: 1.01, ease: 'inOutCubic'},

    {frame: m.b3.from + 1, cx: 960, cy: 460, zoom: 0.96, ease: 'cut'},
    {frame: m.b3.to, cx: 960, cy: 454, zoom: 1.01, ease: 'inOutCubic'},

    {frame: m.b4.from + 1, cx: 952, cy: 460, zoom: 0.96, ease: 'cut'},
    {frame: Math.round((m.b4.from + m.b4.to) * 0.52), cx: 968, cy: 456, zoom: 1.0, ease: 'inOutCubic'},
    {frame: m.b4.to, cx: 960, cy: 460, zoom: 0.99, ease: 'inOutCubic'},

    {frame: m.b5.from + 1, cx: 960, cy: 462, zoom: 1.01, ease: 'cut'},
    {frame: m.b5.to, cx: 960, cy: 460, zoom: 0.97, ease: 'inOutCubic'},
  ];
}

function buildManifest({manifest, time}: BuildManifestContext) {
  const m = getMarks(time);
  const cursor = buildCursorTrack(m);
  const code = buildCodeLines(m);

  emitGlassMoveEvents(manifest, {
    cursor,
    windows: [
      {type: 'ui_whoosh', frame: 2, pan: -0.2},
      {type: 'glass_tap', frame: 18, pan: 0.25},
      {type: 'ui_whoosh', frame: m.b2.from + 2, pan: -0.3},
      {type: 'glass_tap', frame: m.b2.from + 22, pan: 0.3},
      {type: 'ui_whoosh', frame: m.b3.from + 2, pan: 0.0},
      {type: 'glass_tap', frame: m.mFirstBytes - 10, pan: 0.35},
      {type: 'ui_whoosh', frame: m.b4.from + 2, pan: -0.25},
      {type: 'glass_tap', frame: m.mPaint + 8, pan: 0.35},
      {type: 'ui_whoosh', frame: m.b5.from + 2, pan: 0.0},
      {type: 'glass_tap', frame: m.mLitFirst + 4, pan: 0.25},
    ],
  });

  // B01 CodeStreamWindow lines (window at x:76, y:438, w:1010, h:390)
  code.b1.forEach((line, i) => {
    const x = 160;
    const y = 524 + i * 62;
    emitGlassTextEvents(manifest, {
      id: `b1-code-${i}`,
      text: line.text,
      fontSize: 44,
      fromFrame: line.startFrame,
      writeEndFrame: line.endFrame,
      toFrame: m.b1.to - 4,
      box: [x, y, x + 640, y + 60],
      sound: 'code_type',
      pan: -0.22,
    });
  });

  // B02 CodeStreamWindow lines + Target IP readout
  code.b2.forEach((line, i) => {
    const x = 148;
    const y = 178 + i * 62;
    emitGlassTextEvents(manifest, {
      id: `b2-code-${i}`,
      text: line.text,
      fontSize: 44,
      fromFrame: line.startFrame,
      writeEndFrame: line.endFrame,
      toFrame: m.b2.to - 4,
      box: [x, y, x + 520, y + 60],
      sound: 'code_type',
      pan: -0.32,
    });
  });
  emitGlassTextEvents(manifest, {
    id: 'b2-ip',
    text: '93.184.216.34',
    fontSize: 46,
    fromFrame: m.mDns - 44,
    writeEndFrame: m.mDns - 32,
    toFrame: m.b2.to,
    box: [1340, 390, 1790, 456],
    sound: 'none',
    pan: 0.35,
  });

  // B03 CodeStreamWindow lines
  code.b3.forEach((line, i) => {
    const x = 148;
    const y = 424 + i * 62;
    emitGlassTextEvents(manifest, {
      id: `b3-code-${i}`,
      text: line.text,
      fontSize: 44,
      fromFrame: line.startFrame,
      writeEndFrame: line.endFrame,
      toFrame: m.b3.to - 4,
      box: [x, y, x + 540, y + 60],
      sound: 'code_type',
      pan: -0.3,
    });
  });

  // B04 CodeStreamWindow lines + Async Image Slot status
  code.b4.forEach((line, i) => {
    const x = 140;
    const y = 166 + i * 62;
    emitGlassTextEvents(manifest, {
      id: `b4-code-${i}`,
      text: line.text,
      fontSize: 44,
      fromFrame: line.startFrame,
      writeEndFrame: line.endFrame,
      toFrame: m.b4.to - 6,
      box: [x, y, x + 540, y + 60],
      sound: 'code_type',
      pan: -0.35,
    });
  });
  emitGlassTextEvents(manifest, {
    id: 'b4-img',
    text: '图片延迟回填',
    fontSize: 44,
    fromFrame: m.mImgLoad - 7,
    writeEndFrame: m.mImgLoad + 9,
    toFrame: m.b4.to - 4,
    box: [1345, 738, 1740, 804],
    sound: 'none',
    pan: 0.35,
  });

  // B05 Cold vs Warm Comparison badges
  emitGlassTextEvents(manifest, {
    id: 'b5-cold',
    text: '首次访问 100ms',
    fontSize: 46,
    fromFrame: m.b5.from + 26,
    writeEndFrame: m.b5.from + 40,
    toFrame: m.b5.to,
    box: [130, 174, 620, 240],
    sound: 'none',
    pan: -0.3,
  });
  emitGlassTextEvents(manifest, {
    id: 'b5-warm',
    text: '复用访问 38ms',
    fontSize: 46,
    fromFrame: m.mCacheSkip,
    writeEndFrame: m.mCacheSkip + 16,
    toFrame: m.b5.to,
    box: [1046, 174, 1540, 240],
    sound: 'none',
    pan: 0.3,
  });
  emitGlassTextEvents(manifest, {
    id: 'b5-first',
    text: '首屏先亮起',
    fontSize: 50,
    fromFrame: m.mFirstScreen + 14,
    writeEndFrame: m.mFirstScreen + 30,
    toFrame: m.b5.to,
    box: [1052, 726, 1520, 796],
    sound: 'none',
    pan: 0.25,
  });
}

const PipelineTopRail: React.FC<{activeStage: number; msValue: number; frame: number}> = ({activeStage, msValue, frame}) => {
  const stages = ['01 ENTER', '02 DNS', '03 TCP/TLS', '04 PARSE/PAINT', '05 COMPARE'];
  const pulse = 0.55 + 0.45 * Math.sin(frame * 0.18);
  return (
    <div
      style={{
        position: 'absolute',
        left: 72,
        right: 72,
        top: 14,
        height: 48,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 22px',
        borderRadius: 14,
        background: 'rgba(18, 32, 62, 0.72)',
        border: `1px solid ${C.specular}`,
        boxShadow: '0 8px 26px rgba(76, 228, 246, 0.16)',
        fontFamily: FONT_MONO,
        fontSize: 24,
        color: C.ink,
      }}
    >
      <div style={{display: 'flex', gap: 22, alignItems: 'center'}}>
        {stages.map((label, idx) => {
          const on = idx === activeStage;
          const past = idx < activeStage;
          return (
            <span
              key={label}
              style={{
                color: on ? C.cyan : past ? C.mint : C.muted,
                fontWeight: on ? 800 : 600,
                padding: '3px 12px',
                borderRadius: 8,
                background: on ? `rgba(76,228,246,${(0.14 + 0.08 * pulse).toFixed(2)})` : 'transparent',
                border: on ? `1.5px solid ${C.cyan}` : '1px solid transparent',
              }}
            >
              {label}
            </span>
          );
        })}
      </div>
      <div style={{display: 'flex', alignItems: 'center', gap: 10, color: C.cyan, fontWeight: 800, letterSpacing: 1}}>
        <span style={{
          width: 9, height: 9, borderRadius: '50%', background: C.mint,
          opacity: pulse, boxShadow: `0 0 10px ${C.mint}`,
        }} />
        <span>{msValue.toFixed(1)} ms</span>
      </div>
    </div>
  );
};

const GlassProductFilm: React.FC = () => {
  const {frame, time, width, height, safeBottom} = useFilm();
  const m = getMarks(time);
  const cursor = buildCursorTrack(m);
  const code = buildCodeLines(m);
  const camBase = cameraAt(frame, buildCameraKeys(m));
  const portrait = height > width;
  const stageScale = portrait ? width / 1920 : 1;
  const stageTop = portrait ? Math.round((safeBottom - 910 * stageScale) / 2) : 0;

  const stageIndex =
    frame <= m.b1.to ? 0 : frame <= m.b2.to ? 1 : frame <= m.b3.to ? 2 : frame <= m.b4.to ? 3 : 4;
  const pitch = Math.sin(frame * 0.035) * 2.2;
  const depth = Math.cos(frame * 0.028) * 18;
  const cam = {...camBase, pitch, depth};

  const globalMs =
    stageIndex === 0
      ? 100 * easeInOutCubic(seg(frame, m.mEnter, m.b1.to))
      : stageIndex === 1
        ? 24 * easeOutCubic(seg(frame, m.b2.from, m.b2.to - 10))
        : stageIndex === 2
          ? 24 + 38 * easeOutCubic(seg(frame, m.b3.from, m.b3.to - 10))
          : stageIndex === 3
            ? 62 + 38 * easeOutCubic(seg(frame, m.b4.from, m.b4.to - 10))
            : 100 * easeOutCubic(seg(frame, m.b5.from + 15, m.mLitFirst));

  const blendOut = (fromF: number, toF: number) => {
    const raw = seg(frame, fromF, toF);
    return 0.25 * raw + 0.75 * easeOutCubic(raw);
  };

  // B01 progress values
  const enterFlash = Math.max(0, 1 - Math.abs(frame - m.mEnter) / 14);
  const b1RaceP = easeInOutCubic(seg(frame, m.mEnter + 3, m.b1.to - 10));

  // B02 progress values
  const cacheScanP = easeInOutCubic(seg(frame, m.mStep1 + 18, m.mCache + 8));
  const dnsHopP = blendOut(m.mDns - 22, m.mDns + 18);
  const ipLockP = blendOut(m.mDns - 12, m.mDns + 16);

  // B03 progress values
  const fastPacketP = easeInOutCubic(seg(frame, m.mReuseConn, m.mReuseConn + 46));
  const synP = blendOut(m.mNewConn + 8, m.mNewConn + 30);
  const synAckP = blendOut(m.mNewConn + 24, m.mNewConn + 44);
  const tlsP = blendOut(m.mTlsHandshake - 10, m.mTlsHandshake + 20);
  const bytesP = blendOut(m.mSendReq, m.mFirstBytes + 20);

  // B04 progress values
  const domP = blendOut(m.mHtmlText - 4, m.mDomStruct + 12);
  const layoutP = blendOut(m.mStyles, m.mLayout + 16);
  const paintP = blendOut(m.mPaint, m.mPaint + 38);
  const imgDownloadP = easeInOutCubic(seg(frame, m.mImgLoad, m.mReservedSlot + 16));
  const imgRevealP = blendOut(m.mReservedSlot - 6, m.b4.to - 10);

  // B05 Cold vs Warm playhead
  const compareP = easeInOutCubic(seg(frame, m.b5.from + 18, m.mLitFirst + 22));
  const coldMs = compareP * 100;
  const warmMs = Math.min(38, compareP * 100);
  const warmLitP = blendOut(m.mStillPaint, m.mLitFirst + 10);
  const coldLitP = blendOut(m.mLitFirst + 8, m.b5.to - 18);

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', background: C.studio}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: stageTop,
          width: portrait ? 1920 : width,
          height: portrait ? 910 : height,
          transformOrigin: '0 0',
          transform: stageScale !== 1 ? `scale(${stageScale.toFixed(6)})` : undefined,
        }}
      >
      <GlassSpaceStage
        cam={cam}
        stageSize={portrait ? {width: 1920, height: 1080, safeBottom: 910} : undefined}
        overlay={
          <>
            <PipelineTopRail activeStage={stageIndex} msValue={globalMs} frame={frame} />
            <CursorSpotlight targets={cursor} radius={155} />
          </>
        }
      >
        {/* Ambient luminous studio backdrop accents sized generously so camera pan/zoom never clips edges */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '-20%',
            background:
              'radial-gradient(circle at 30% 36%, rgba(108,232,246,0.16), transparent 44%), radial-gradient(circle at 72% 60%, rgba(172,182,255,0.18), transparent 46%)',
            pointerEvents: 'none',
          }}
        />

        {/* ==================== BEAT 01: Omnibox Enter + 100ms Slow-Mo ==================== */}
        {stageIndex === 0 && (
          <>
            <FloatingGlassWindow
              x={76}
              y={78}
              width={1010}
              height={328}
              title="Omnibox"
              startFrame={1}
              endFrame={14}
              depth={12}
              impactFrames={[m.mEnter, m.m100ms]}
            >
              <div style={{position: 'absolute', inset: 0, padding: '24px 30px', display: 'flex', flexDirection: 'column', gap: 24}}>
                <div
                  style={{
                    height: 76,
                    borderRadius: 16,
                    background: 'rgba(18, 30, 56, 0.85)',
                    border: `2px solid ${enterFlash > 0.1 ? C.cyan : C.specular}`,
                    boxShadow: enterFlash > 0.1 ? `0 0 28px ${C.cyan}` : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0 24px',
                    fontFamily: FONT_MONO,
                    fontSize: 34,
                    color: C.ink,
                  }}
                >
                  <span>https://demo.dev/app</span>
                  <span
                    style={{
                      padding: '8px 20px',
                      borderRadius: 10,
                      background: enterFlash > 0.1 ? C.cyan : 'rgba(108,232,246,0.22)',
                      color: enterFlash > 0.1 ? C.studio : C.cyan,
                      fontWeight: 800,
                      fontSize: 26,
                    }}
                  >
                    ENTER ↵
                  </span>
                </div>

                {/* 0 - 100 ms slow-mo timeline bar */}
                <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: FONT_MONO, fontSize: 24, color: C.muted}}>
                    <span>START · 0 ms</span>
                    <span style={{color: C.cyan}}>{(b1RaceP * 100).toFixed(0)} ms / 100 ms</span>
                  </div>
                  <div style={{height: 44, borderRadius: 12, background: 'rgba(20, 32, 58, 0.86)', border: `1px solid ${C.edge}`, display: 'flex', overflow: 'hidden', padding: 4, gap: 6}}>
                    {[
                      {label: 'DNS', share: 0.24, color: C.cyan},
                      {label: 'TCP/TLS', share: 0.36, color: C.indigo},
                      {label: 'PARSE', share: 0.2, color: '#7dd3fc'},
                      {label: 'PAINT', share: 0.2, color: C.mint},
                    ].map((segItem, idx) => {
                      const prev = idx === 0 ? 0 : idx === 1 ? 0.24 : idx === 2 ? 0.6 : 0.8;
                      const fill = clamp01((b1RaceP - prev) / segItem.share);
                      return (
                        <div
                          key={segItem.label}
                          style={{
                            flex: segItem.share,
                            borderRadius: 8,
                            background: 'rgba(255,255,255,0.06)',
                            position: 'relative',
                            overflow: 'hidden',
                            display: 'grid',
                            placeItems: 'center',
                            fontFamily: FONT_MONO,
                            fontSize: 24,
                            fontWeight: 700,
                            color: C.ink,
                          }}
                        >
                          <div
                            style={{
                              position: 'absolute',
                              inset: 0,
                              width: `${(fill * 100).toFixed(1)}%`,
                              background: segItem.color,
                            }}
                          />
                          <span style={{position: 'relative', padding: '1px 10px', borderRadius: 6, background: '#111d36'}}>{segItem.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </FloatingGlassWindow>

            <CodeStreamWindow
              x={76}
              y={438}
              width={1010}
              height={390}
              title="Navigation Trace"
              size={44}
              startFrame={4}
              endFrame={20}
              lines={code.b1}
            />

            <ProductMediaFrame
              x={1156}
              y={78}
              width={692}
              height={750}
              title="First Paint"
              startFrame={6}
              endFrame={22}
              depth={20}
              packetArrivalFrames={[
                m.mEnter + 2 + 24,
                m.m100ms + 24,
                m.mPixels + 24,
                m.mSmoothPath + 24,
                ...code.b1.map((c) => c.endFrame + 26),
              ]}
            >
              <div style={{position: 'absolute', inset: 24, display: 'flex', flexDirection: 'column', gap: 22}}>
                {/* Shimmering skeleton transitioning toward first paint */}
                <div style={{height: 62, borderRadius: 14, background: `rgba(108,232,246,${(0.14 + 0.16 * b1RaceP).toFixed(2)})`, border: `1px solid ${C.cyan}`}} />
                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, flex: 1}}>
                  {[0, 1, 2, 3].map((k) => {
                    const pulse = 0.22 + 0.18 * Math.sin(frame * 0.14 + k * 1.4);
                    const lit = clamp01((b1RaceP - 0.35 - k * 0.12) * 3);
                    return (
                      <div
                        key={k}
                        style={{
                          borderRadius: 16,
                          border: `1px solid ${lit > 0.5 ? C.cyan : C.edge}`,
                          background: lit > 0.5 ? 'rgba(108,232,246,0.22)' : `rgba(172,182,255,${pulse.toFixed(2)})`,
                          padding: 20,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div style={{height: 16, width: '68%', borderRadius: 8, background: lit > 0.5 ? C.cyan : 'rgba(236,244,255,0.28)'}} />
                        <div style={{height: 12, width: '92%', borderRadius: 6, background: 'rgba(236,244,255,0.22)'}} />
                        <div style={{height: 12, width: '48%', borderRadius: 6, background: 'rgba(236,244,255,0.16)'}} />
                      </div>
                    );
                  })}
                </div>
                <div style={{height: 54, borderRadius: 12, background: 'rgba(24,38,68,0.86)', border: `1px solid ${C.specular}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 22px', fontFamily: FONT_MONO, fontSize: 24}}>
                  <span style={{color: C.muted}}>PIXELS READY</span>
                  <span style={{color: C.mint, fontWeight: 700}}>{Math.round(b1RaceP * 100)}%</span>
                </div>
              </div>
            </ProductMediaFrame>

            <DataflowBeam
              from={{x: 1086, y: 242}}
              to={{x: 1156, y: 242}}
              viaX={1121}
              packets={[m.mEnter + 2, m.m100ms, m.mPixels, m.mSmoothPath]}
              travelFrames={24}
            />
            <DataflowBeam
              from={{x: 1086, y: 612}}
              to={{x: 1156, y: 542}}
              viaX={1121}
              packets={code.b1}
              travelFrames={26}
            />
          </>
        )}

        {/* ==================== BEAT 02: Cache Lookup + DNS Resolution ==================== */}
        {stageIndex === 1 && (
          <>
            <CodeStreamWindow
              x={72}
              y={88}
              width={610}
              height={736}
              title="DNS Lookup"
              size={44}
              startFrame={m.b2.from}
              endFrame={m.b2.from + 16}
              lines={code.b2}
            />

            <FloatingGlassWindow
              x={740}
              y={88}
              width={480}
              height={338}
              title="Browser Cache"
              startFrame={m.b2.from + 4}
              endFrame={m.b2.from + 20}
              impactFrames={[m.mCache]}
              packetArrivalFrames={[m.mStep1 + 10 + 24, m.mCache - 20 + 24]}
            >
              <div style={{position: 'absolute', inset: 22, display: 'flex', flexDirection: 'column', gap: 14, fontFamily: FONT_MONO, fontSize: 32, color: '#dbe8f8'}}>
                {['assets.io', 'demo.dev'].map((entry, idx) => {
                  const isTarget = idx === 1;
                  const scanning = Math.floor(cacheScanP * 2) === idx;
                  const missed = isTarget && frame >= m.mCache + 10;
                  return (
                    <div
                      key={entry}
                      style={{
                        height: 82,
                        borderRadius: 10,
                        padding: '0 16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: missed ? 'rgba(246,195,142,0.22)' : scanning ? 'rgba(108,232,246,0.2)' : 'rgba(20,34,62,0.78)',
                        border: `1px solid ${missed ? '#f6c38e' : scanning ? C.cyan : C.edge}`,
                      }}
                    >
                      <span>{entry}</span>
                      <span style={{color: '#e8f1ff', fontWeight: 700}}>
                        {missed ? 'MISS' : scanning ? 'SCAN' : isTarget ? 'WAIT' : 'HIT'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </FloatingGlassWindow>

            <FloatingGlassWindow
              x={740}
              y={468}
              width={480}
              height={356}
              title="DNS Resolver"
              startFrame={m.b2.from + 8}
              endFrame={m.b2.from + 24}
              impactFrames={[m.mDns]}
              packetArrivalFrames={[m.mCache + 8 + 26, m.mDns - 10 + 26]}
            >
              <div style={{position: 'absolute', inset: 22, display: 'flex', flexDirection: 'column', gap: 18, fontFamily: FONT_MONO, fontSize: 32, color: '#dbe8f8'}}>
                {[
                  {name: 'Root', threshold: 0.15},
                  {name: '.dev TLD', threshold: 0.45},
                  {name: 'Authoritative', threshold: 0.78},
                ].map((hop) => {
                  const active = dnsHopP >= hop.threshold;
                  return (
                    <div
                      key={hop.name}
                      style={{
                        height: 58,
                        borderRadius: 12,
                        padding: '0 18px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: active ? 'rgba(108,232,246,0.22)' : 'rgba(20,34,62,0.72)',
                        border: `1px solid ${active ? C.cyan : C.edge}`,
                      }}
                    >
                      <span>{hop.name}</span>
                      <span style={{color: '#e8f1ff', fontWeight: 700}}>{active ? 'OK' : 'WAIT'}</span>
                    </div>
                  );
                })}
              </div>
            </FloatingGlassWindow>

            <FloatingGlassWindow
              x={1282}
              y={148}
              width={564}
              height={606}
              title="Resolved Address"
              startFrame={m.b2.from + 12}
              endFrame={m.b2.from + 28}
              depth={16}
              packetArrivalFrames={[m.mDns - 22 + 24, m.mDns + 4 + 24]}
            >
              <div style={{position: 'absolute', inset: 28, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center'}}>
                <svg aria-hidden="true" viewBox="0 0 360 190" width="100%" height={190}>
                  {[78, 56, 36].map((r, i) => (
                    <circle
                      key={r}
                      cx={180}
                      cy={95}
                      r={r + Math.sin(frame * 0.16 + i) * 5}
                      fill="none"
                      stroke={i === 2 ? C.cyan : C.indigo}
                      strokeWidth={i === 2 ? 3.5 : 2}
                      opacity={0.35 + 0.55 * ipLockP}
                    />
                  ))}
                  <circle cx={180} cy={95} r={16} fill={C.cyan} />
                </svg>

                <div
                  style={{
                    width: '100%',
                    padding: '18px 22px',
                    borderRadius: 16,
                    background: 'rgba(16, 30, 58, 0.9)',
                    border: `2px solid ${C.cyan}`,
                    textAlign: 'center',
                    fontFamily: FONT_MONO,
                    fontSize: 46,
                    fontWeight: 700,
                    color: C.cyan,
                    opacity: easeOutCubic(seg(frame, m.mDns - 44, m.mDns - 32)),
                  }}
                >
                  93.184.216.34
                </div>

                <div style={{width: '100%', display: 'flex', justifyContent: 'space-between', fontFamily: FONT_MONO, fontSize: 32, color: '#dbe8f8'}}>
                  <span>TTL 300 s</span>
                  <span>A RECORD</span>
                </div>
              </div>
            </FloatingGlassWindow>

            <DataflowBeam from={{x: 682, y: 260}} to={{x: 740, y: 260}} packets={[m.mStep1 + 10, m.mCache - 20]} travelFrames={24} />
            <DataflowBeam from={{x: 682, y: 580}} to={{x: 740, y: 630}} packets={[m.mCache + 8, m.mDns - 10]} travelFrames={26} />
            <DataflowBeam from={{x: 1220, y: 630}} to={{x: 1282, y: 450}} packets={[m.mDns - 22, m.mDns + 4]} travelFrames={24} />
          </>
        )}

        {/* ==================== BEAT 03: Reuse Fast Path vs TCP/TLS Handshake ==================== */}
        {stageIndex === 2 && (
          <>
            <FloatingGlassWindow
              x={74}
              y={76}
              width={1772}
              height={224}
              title="Connection Pool"
              startFrame={m.b3.from}
              endFrame={m.b3.from + 14}
              impactFrames={[m.mReuseConn + 4]}
            >
              <div style={{position: 'absolute', inset: '18px 28px', display: 'flex', alignItems: 'center', gap: 28, fontFamily: FONT_MONO, fontSize: 26}}>
                <div style={{padding: '14px 26px', borderRadius: 14, background: 'rgba(180,232,184,0.2)', border: `2px solid ${C.mint}`, color: C.mint, fontWeight: 700}}>
                  KEEP-ALIVE
                </div>
                <div style={{flex: 1, height: 14, borderRadius: 8, background: 'rgba(255,255,255,0.1)', position: 'relative', overflow: 'hidden'}}>
                  <div style={{position: 'absolute', left: `${(fastPacketP * 76).toFixed(1)}%`, width: '24%', top: 0, bottom: 0, borderRadius: 8, background: C.mint, boxShadow: `0 0 18px ${C.mint}`}} />
                  <div style={{position: 'absolute', left: `${(((frame * 3.8) % 116) - 16).toFixed(1)}%`, width: '16%', top: 2, bottom: 2, borderRadius: 6, background: `linear-gradient(90deg, transparent, ${C.cyan}, transparent)`, opacity: 0.72}} />
                </div>
                <div style={{padding: '14px 26px', borderRadius: 14, background: 'rgba(108,232,246,0.18)', border: `2px solid ${C.cyan}`, color: C.cyan, fontWeight: 700}}>
                  DIRECT SEND
                </div>
              </div>
            </FloatingGlassWindow>

            <CodeStreamWindow
              x={74}
              y={334}
              width={612}
              height={492}
              title="New Connection"
              size={44}
              startFrame={m.b3.from + 4}
              endFrame={m.b3.from + 20}
              impactFrames={[m.mNewConn + 6]}
              lines={code.b3}
            />

            <FloatingGlassWindow
              x={714}
              y={334}
              width={556}
              height={492}
              title="TCP + TLS 1.3"
              startFrame={m.b3.from + 8}
              endFrame={m.b3.from + 24}
              impactFrames={[m.mTlsHandshake]}
              packetArrivalFrames={code.b3.map((c) => c.endFrame + 22)}
            >
              <div style={{position: 'absolute', inset: 22, display: 'flex', flexDirection: 'column', gap: 18, fontFamily: FONT_MONO, fontSize: 28}}>
                {[
                  {label: 'SYN →', p: synP, color: C.cyan},
                  {label: '← SYN-ACK', p: synAckP, color: C.indigo},
                  {label: 'TLS KEY ↔', p: tlsP, color: C.mint},
                ].map((step) => (
                  <div key={step.label} style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', color: step.p > 0.1 ? step.color : C.muted, fontWeight: 700}}>
                      <span>{step.label}</span>
                      <span>{Math.round(step.p * 100)}%</span>
                    </div>
                    <div style={{height: 18, borderRadius: 9, background: 'rgba(20,34,62,0.82)', overflow: 'hidden'}}>
                      <div style={{height: '100%', width: `${(step.p * 100).toFixed(1)}%`, background: step.color}} />
                    </div>
                  </div>
                ))}

                {/* Glowing TLS Lock Badge */}
                <div
                  style={{
                    marginTop: 'auto',
                    padding: '16px 20px',
                    borderRadius: 14,
                    background: tlsP > 0.8 ? 'rgba(180,232,184,0.22)' : 'rgba(20,34,62,0.72)',
                    border: `2px solid ${tlsP > 0.8 ? C.mint : C.edge}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    color: tlsP > 0.8 ? C.mint : C.muted,
                    fontWeight: 700,
                  }}
                >
                  <span>ENCRYPTION</span>
                  <span>{tlsP > 0.8 ? 'SECURE' : 'NEGOTIATING'}</span>
                </div>
              </div>
            </FloatingGlassWindow>

            <FloatingGlassWindow
              x={1298}
              y={334}
              width={548}
              height={492}
              title="HTTP · First Bytes"
              startFrame={m.b3.from + 12}
              endFrame={m.b3.from + 28}
              impactFrames={[m.mSendReq]}
              packetArrivalFrames={[m.mTlsHandshake + 20 + 22, m.mSendReq + 22, m.mFirstBytes + 22]}
            >
              <div style={{position: 'absolute', inset: 22, display: 'flex', flexDirection: 'column', gap: 18, fontFamily: FONT_MONO, fontSize: 27}}>
                <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '14px 18px', borderRadius: 12, background: 'rgba(76,228,246,0.16)', border: `1px solid ${C.cyan}`, color: C.cyan, fontWeight: 700}}>
                  <span>HTTP/2 200 OK</span>
                  <span style={{color: C.ink, fontSize: 24, fontWeight: 600}}>text/html</span>
                </div>
                {/* 14 KB first chunk streaming meter */}
                <div style={{display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', color: C.ink}}>
                    <span>RECEIVED</span>
                    <span style={{color: C.mint, fontWeight: 700}}>{(bytesP * 14).toFixed(1)} KB</span>
                  </div>
                  <div style={{height: 28, borderRadius: 10, background: 'rgba(20,34,62,0.85)', overflow: 'hidden', border: `1px solid ${C.edge}`}}>
                    <div style={{height: '100%', width: `${(bytesP * 100).toFixed(1)}%`, background: `linear-gradient(90deg, ${C.cyan}, ${C.mint})`}} />
                  </div>
                </div>
                {/* Streamed HTML packet chunks — crisp 2x2 byte grid */}
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginTop: 'auto'}}>
                  {['3C 21 44 4F', '43 54 59 50', '45 20 68 74', '6D 6C 3E 0A'].map((hex, i) => {
                    const on = bytesP > i / 4;
                    const shimmer = on && Math.floor((frame * 0.2) % 4) === i;
                    return (
                      <div
                        key={hex}
                        style={{
                          padding: '12px 10px',
                          borderRadius: 10,
                          textAlign: 'center',
                          fontSize: 25,
                          fontWeight: shimmer ? 800 : 700,
                          background: shimmer ? 'rgba(76,228,246,0.34)' : on ? 'rgba(76,228,246,0.20)' : 'rgba(255,255,255,0.06)',
                          color: on ? C.cyan : C.ink,
                          opacity: on ? 1 : 0.55,
                          border: `1.5px solid ${on ? C.cyan : C.edge}`,
                          boxShadow: shimmer ? `0 0 12px rgba(76,228,246,0.35)` : 'none',
                        }}
                      >
                        {hex}
                      </div>
                    );
                  })}
                </div>
              </div>
            </FloatingGlassWindow>

            <DataflowBeam from={{x: 686, y: 540}} to={{x: 714, y: 540}} packets={code.b3} travelFrames={22} />
            <DataflowBeam from={{x: 1270, y: 580}} to={{x: 1298, y: 580}} packets={[m.mTlsHandshake + 20, m.mSendReq, m.mFirstBytes]} travelFrames={22} />
          </>
        )}

        {/* ==================== BEAT 04: Streaming Parse -> Layout -> Paint + Async Image ==================== */}
        {stageIndex === 3 && (
          <>
            <CodeStreamWindow
              x={68}
              y={78}
              width={642}
              height={750}
              title="Stream Parser"
              size={44}
              startFrame={m.b4.from}
              endFrame={m.b4.from + 14}
              lines={code.b4}
            />

            <FloatingGlassWindow
              x={742}
              y={78}
              width={510}
              height={750}
              title="Render Pipeline"
              startFrame={m.b4.from + 4}
              endFrame={m.b4.from + 18}
              impactFrames={[m.mDomStruct, m.mLayout]}
              packetArrivalFrames={code.b4.map((c) => c.endFrame + 20)}
            >
              <div style={{position: 'absolute', inset: 20, display: 'flex', flexDirection: 'column', gap: 18}}>
                {/* Stage 1: DOM Tree */}
                <div style={{flex: 1, borderRadius: 14, padding: 16, background: 'rgba(18,32,60,0.82)', border: `1px solid ${domP > 0.2 ? C.cyan : C.edge}`}}>
                  <div style={{fontFamily: FONT_MONO, fontSize: 30, color: C.cyan, fontWeight: 700, marginBottom: 10}}>DOM TREE</div>
                  <svg aria-hidden="true" viewBox="0 0 460 120" width="100%" height={116}>
                    <line x1={230} y1={22} x2={120} y2={84} stroke={C.cyan} strokeWidth={3} opacity={domP} />
                    <line x1={230} y1={22} x2={230} y2={84} stroke={C.cyan} strokeWidth={3} opacity={domP} />
                    <line x1={230} y1={22} x2={340} y2={84} stroke={C.cyan} strokeWidth={3} opacity={domP} />
                    <rect x={176} y={4} width={108} height={34} rx={8} fill="#1d3a63" stroke={C.cyan} strokeWidth={2} />
                    {[72, 182, 292].map((nx, i) => {
                      const np = clamp01(domP * 2.2 - i * 0.3);
                      return (
                        <rect
                          key={nx}
                          x={nx}
                          y={70}
                          width={96}
                          height={34}
                          rx={8}
                          fill="#1c355b"
                          stroke={i === 2 ? C.indigo : C.mint}
                          strokeWidth={2}
                          opacity={np}
                        />
                      );
                    })}
                  </svg>
                </div>

                {/* Stage 2: CSSOM + Layout Geometry */}
                <div style={{flex: 1, borderRadius: 14, padding: 16, background: 'rgba(18,32,60,0.82)', border: `1px solid ${layoutP > 0.2 ? C.indigo : C.edge}`}}>
                  <div style={{fontFamily: FONT_MONO, fontSize: 30, color: C.indigo, fontWeight: 700, marginBottom: 10}}>CSSOM + LAYOUT</div>
                  <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, height: 112, fontFamily: FONT_MONO, fontSize: 30, color: '#e8f1ff', opacity: layoutP}}>
                    <div style={{display: 'grid', placeItems: 'center', borderRadius: 10, border: `2px dashed ${C.indigo}`, background: 'rgba(172,182,255,0.14)'}}>
                      520 × 96
                    </div>
                    <div style={{display: 'grid', placeItems: 'center', borderRadius: 10, border: `2px dashed ${C.cyan}`, background: 'rgba(108,232,246,0.14)'}}>
                      IMAGE SLOT
                    </div>
                  </div>
                </div>

                {/* Stage 3: GPU Paint & Composite Layers */}
                <div style={{flex: 1, borderRadius: 14, padding: 16, background: 'rgba(18,32,60,0.82)', border: `1px solid ${paintP > 0.2 ? C.mint : C.edge}`}}>
                  <div style={{fontFamily: FONT_MONO, fontSize: 30, color: C.mint, fontWeight: 700, marginBottom: 10}}>PAINT & COMPOSITE</div>
                  <div style={{position: 'relative', height: 110}}>
                    {[0, 1, 2].map((layer) => {
                      const offset = (1 - paintP) * (layer * 24 - 24);
                      return (
                        <div
                          key={layer}
                          style={{
                            position: 'absolute',
                            left: 28 + layer * 22 + offset,
                            right: 28 + (2 - layer) * 22 - offset,
                            top: 12 + layer * 16,
                            height: 54,
                            borderRadius: 10,
                            background: layer === 2 ? 'rgba(180,232,184,0.34)' : layer === 1 ? 'rgba(108,232,246,0.26)' : 'rgba(172,182,255,0.24)',
                            border: `1.5px solid ${layer === 2 ? C.mint : C.cyan}`,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </FloatingGlassWindow>

            <ProductMediaFrame
              x={1284}
              y={78}
              width={566}
              height={750}
              title="Browser Paint"
              startFrame={m.b4.from + 8}
              endFrame={m.b4.from + 22}
              depth={18}
              impactFrames={[m.mReservedSlot]}
              packetArrivalFrames={[m.mDomStruct + 20, m.mLayout + 20, m.mPaint + 20, m.mReservedSlot + 20]}
            >
              <div style={{position: 'absolute', inset: 24, display: 'flex', flexDirection: 'column', gap: 18}}>
                {/* Painted Header & Title Pixels */}
                <div
                  style={{
                    height: 88,
                    borderRadius: 14,
                    padding: '16px 22px',
                    background: paintP > 0.2 ? 'linear-gradient(135deg, rgba(108,232,246,0.32), rgba(172,182,255,0.26))' : 'rgba(20,34,62,0.72)',
                    border: `2px solid ${paintP > 0.2 ? C.cyan : C.edge}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontFamily: FONT_SANS,
                    fontSize: 32,
                    fontWeight: 700,
                  }}
                >
                  <span style={{opacity: paintP}}>First Paint</span>
                  <span style={{fontFamily: FONT_MONO, fontSize: 22, color: C.mint}}>{paintP > 0.5 ? '100 ms' : 'LAYOUT'}</span>
                </div>

                {/* Metric cards painted first */}
                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, height: 112}}>
                  {['FCP 88ms', 'CLS 0.00'].map((tag, i) => (
                    <div
                      key={tag}
                      style={{
                        borderRadius: 14,
                        background: paintP > 0.35 ? 'rgba(32, 58, 98, 0.88)' : 'rgba(22, 38, 68, 0.84)',
                        border: `1.5px solid ${paintP > 0.35 ? C.mint : C.edge}`,
                        display: 'grid',
                        placeItems: 'center',
                        fontFamily: FONT_MONO,
                        fontSize: 30,
                        fontWeight: 700,
                        color: i === 0 ? C.cyan : C.mint,
                        opacity: 0.62 + 0.38 * paintP,
                      }}
                    >
                      {tag}
                    </div>
                  ))}
                </div>

                {/* Reserved hero image slot filling in AFTER first paint */}
                <div
                  style={{
                    flex: 1,
                    borderRadius: 16,
                    border: `2px dashed ${imgRevealP > 0.5 ? C.mint : '#f6c38e'}`,
                    background: 'rgba(16, 28, 52, 0.88)',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  {/* Downloading progress overlay */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 14,
                      fontFamily: FONT_MONO,
                      fontSize: 24,
                      color: '#f6c38e',
                    }}
                  >
                    <span>HERO.WEBP · {Math.round(imgDownloadP * 100)}%</span>
                    <div style={{width: '72%', height: 14, borderRadius: 8, background: 'rgba(255,255,255,0.12)', overflow: 'hidden'}}>
                      <div style={{height: '100%', width: `${(imgDownloadP * 100).toFixed(1)}%`, background: '#f6c38e'}} />
                    </div>
                  </div>
                  {/* Progressive image fill clipped from top to bottom */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 500 280"
                    preserveAspectRatio="none"
                    width="100%"
                    height="100%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      clipPath: `inset(0 0 ${((1 - imgRevealP) * 100).toFixed(1)}% 0)`,
                    }}
                  >
                    <defs>
                      <linearGradient id="glassHeroSky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1e3a6e" />
                        <stop offset="100%" stopColor="#5ecce6" />
                      </linearGradient>
                    </defs>
                    <rect width={500} height={280} fill="url(#glassHeroSky)" />
                    <circle cx={380} cy={82} r={42 + Math.sin(frame * 0.14) * 3} fill="#f8e3b0" />
                    <circle cx={380} cy={82} r={54 + Math.sin(frame * 0.14) * 5} fill="none" stroke="#f8e3b0" strokeWidth={2} opacity={0.35} />
                    <polygon points="0,280 140,115 290,280" fill="#183058" />
                    <polygon points="180,280 340,132 500,280" fill="#234878" />
                  </svg>
                </div>

                {/* Async image fill registered caption */}
                <div
                  style={{
                    height: 66,
                    borderRadius: 12,
                    background: 'rgba(20, 34, 62, 0.9)',
                    border: `1.5px solid ${C.cyan}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: FONT_SANS,
                    fontSize: 44,
                    fontWeight: 700,
                    color: C.ink,
                    opacity: easeOutCubic(seg(frame, m.mImgLoad - 7, m.mImgLoad + 9)),
                  }}
                >
                  图片延迟回填
                </div>
              </div>
            </ProductMediaFrame>

            <DataflowBeam from={{x: 710, y: 310}} to={{x: 742, y: 310}} packets={code.b4} travelFrames={20} />
            <DataflowBeam from={{x: 1252, y: 460}} to={{x: 1284, y: 460}} packets={[m.mDomStruct, m.mLayout, m.mPaint, m.mReservedSlot]} travelFrames={20} />
          </>
        )}

        {/* ==================== BEAT 05: Cold Visit vs Warm Visit Side-by-Side ==================== */}
        {stageIndex === 4 && (
          <>
            {/* Warm vs Cold status subtle live telemetry wave on B05 */}
            <FloatingGlassWindow x={74} y={78} width={858} height={748} title="Cold Start" startFrame={m.b5.from} endFrame={m.b5.from + 16}>
              <div style={{position: 'absolute', inset: 28, display: 'flex', flexDirection: 'column', gap: 22}}>
                <div style={{fontFamily: FONT_SANS, fontSize: 46, fontWeight: 700, color: C.ink}}>首次访问 100ms</div>
                {[
                  {label: 'DNS 查询', start: 0, dur: 24, color: C.cyan},
                  {label: 'TCP/TLS 握手', start: 24, dur: 38, color: C.indigo},
                  {label: 'HTML 解析', start: 62, dur: 16, color: '#7dd3fc'},
                  {label: '绘制合成', start: 78, dur: 22, color: C.mint},
                ].map((row) => {
                  const prog = clamp01((coldMs - row.start) / row.dur);
                  return (
                    <div key={row.label} style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                      <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: FONT_MONO, fontSize: 28, color: C.muted}}>
                        <span>{row.label}</span>
                        <span style={{color: row.color}}>{Math.round(prog * row.dur)} / {row.dur} ms</span>
                      </div>
                      <div style={{height: 28, borderRadius: 10, background: 'rgba(18,30,54,0.85)', position: 'relative', overflow: 'hidden', border: `1px solid ${C.edge}`}}>
                        <div
                          style={{
                            position: 'absolute',
                            left: `${row.start}%`,
                            width: `${(row.dur * prog).toFixed(1)}%`,
                            top: 0,
                            bottom: 0,
                            background: row.color,
                            borderRadius: 6,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
                <div
                  style={{
                    marginTop: 'auto',
                    height: 112,
                    borderRadius: 16,
                    border: `2px solid ${coldLitP > 0.5 ? C.cyan : C.edge}`,
                    background: coldLitP > 0.5 ? 'rgba(108,232,246,0.22)' : 'rgba(18,30,54,0.8)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0 26px',
                    fontFamily: FONT_MONO,
                    fontSize: 30,
                  }}
                >
                  <span>FIRST PAINT</span>
                  <span style={{color: coldLitP > 0.5 ? C.cyan : C.muted, fontWeight: 700}}>
                    {coldLitP > 0.5 ? '100 ms READY' : `${coldMs.toFixed(0)} ms WAIT`}
                  </span>
                </div>
              </div>
            </FloatingGlassWindow>

            {/* Right Window: 2nd Visit (Warm Cache + Connection Reuse) */}
            <FloatingGlassWindow
              x={988}
              y={78}
              width={858}
              height={748}
              title="Warm Cache"
              startFrame={m.b5.from + 4}
              endFrame={m.b5.from + 20}
              impactFrames={[m.mCacheSkip, m.mConnReuse + 8, m.mLitFirst]}
              packetArrivalFrames={[m.mTwice + 20, m.mCacheSkip + 20, m.mConnReuse + 20, m.mLitFirst + 20]}
            >
              <div style={{position: 'absolute', inset: 28, display: 'flex', flexDirection: 'column', gap: 22}}>
                <div style={{fontFamily: FONT_SANS, fontSize: 46, fontWeight: 700, color: C.mint}}>复用访问 38ms</div>
                {[
                  {label: 'DNS 缓存命中', skipped: true, color: C.mint},
                  {label: '连接池复用', skipped: true, color: C.mint},
                  {label: 'HTML 解析', skipped: false, start: 0, dur: 16, color: '#7dd3fc'},
                  {label: '绘制合成', skipped: false, start: 16, dur: 22, color: C.mint},
                ].map((row) => {
                  const prog = row.skipped ? 1 : clamp01((warmMs - (row.start ?? 0)) / (row.dur ?? 1));
                  return (
                    <div key={row.label} style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                      <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: FONT_MONO, fontSize: 28, color: C.muted}}>
                        <span>{row.label}</span>
                        <span style={{color: row.color, fontWeight: 700}}>
                          {row.skipped ? '0 ms' : `${Math.round(prog * (row.dur ?? 0))} / ${row.dur} ms`}
                        </span>
                      </div>
                      <div style={{height: 28, borderRadius: 10, background: 'rgba(18,30,54,0.85)', position: 'relative', overflow: 'hidden', border: `1px solid ${row.skipped ? C.mint : C.edge}`}}>
                        {row.skipped ? (
                          <div style={{position: 'absolute', inset: 0, background: 'rgba(180,232,184,0.22)'}} />
                        ) : (
                          <div
                            style={{
                              position: 'absolute',
                              left: `${row.start ?? 0}%`,
                              width: `${((row.dur ?? 0) * prog).toFixed(1)}%`,
                              top: 0,
                              bottom: 0,
                              background: row.color,
                              borderRadius: 6,
                            }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
                <div
                  style={{
                    marginTop: 'auto',
                    height: 112,
                    borderRadius: 16,
                    border: `2px solid ${C.mint}`,
                    background: `rgba(180,232,184,${(0.12 + 0.24 * warmLitP).toFixed(2)})`,
                    boxShadow: warmLitP > 0.3 ? `0 0 ${(26 + 8 * Math.sin(frame * 0.16)).toFixed(0)}px rgba(106,227,180,0.34)` : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0 26px',
                  }}
                >
                  <span style={{fontFamily: FONT_SANS, fontSize: 50, fontWeight: 800, color: C.ink, opacity: easeOutCubic(seg(frame, m.mFirstScreen + 14, m.mFirstScreen + 30))}}>
                    首屏先亮起
                  </span>
                  <span style={{fontFamily: FONT_MONO, fontSize: 30, color: C.mint, fontWeight: 700}}>38 ms</span>
                </div>
              </div>
            </FloatingGlassWindow>

            <DataflowBeam
              from={{x: 932, y: 452}}
              to={{x: 988, y: 452}}
              viaX={960}
              packets={[m.mTwice, m.mCacheSkip, m.mConnReuse, m.mLitFirst]}
              travelFrames={20}
            />
          </>
        )}
      </GlassSpaceStage>
      </div>

      <GlassSubtitles
        highlights={[
          {text: '一百毫秒', role: 'A'},
          {text: '域名解析', role: 'A'},
          {text: '加密握手', role: 'B'},
          {text: '第一批像素', role: 'A'},
          {text: '连接复用', role: 'B'},
          {text: '先亮起来', role: 'A'},
        ]}
        emphasis={['缓存', '安全连接', '绘制和合成', '首屏']}
      />
    </div>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'glass-product',
  slug: 'demo-glass-product',
  defaultAudioSrc: 'demo-audio/glass-product.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: GlassProductFilm,
});
