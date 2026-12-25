import React from 'react';
import {
  collectFootstepFrames,
  defineFilm,
  evalDramaPose,
  evalPageFlip,
  evaluateShotTrack,
  evalWalkCycle,
  evalWritingMotion,
  fbm1,
  FONT_SERIF,
  FootstepGroundVfx,
  useFilm,
  type ActPaletteKey,
  type BuildManifestContext,
  type DramaKey,
  type PageFlipSpec,
  type ScriptJson,
  type StoryShot,
  type Timeline,
  type WalkSpec,
  type WritingSpec,
} from '../../core';
import {
  getNarrativeZones,
  MilestoneCard,
  registerBriefingText,
  registerMilestoneText,
  registerNarrativeText,
  registerStampText,
  StoryBriefingBar,
  type BriefingBarSpec,
  type ChronicleStampSpec,
  type MilestoneCardSpec,
} from '../../core/narrative';
import {
  ArtifactFanStack,
  emitStorybookEvents,
  FlipCalendarProp,
  PhoneChatProp,
  SpeechBubbleCrowd,
  STORYBOOK_COLORS,
  StorybookDateStamp,
  StorybookFigure,
  StorybookNotebookProp,
  StorybookStage,
  StorybookSubtitles,
  WarmLampCone,
  type StorybookSound,
} from '../../styles/storybook-life';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "凌晨一点的台灯：考研倒计时二十五天",
  "title": "最后一个离开自习室的人",
  "mood": "calm",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "冷夜图书馆暖灯池立人设",
      "sourceIds": [],
      "visual": "模糊冷蓝书架背景中亮起一盏暖黄台灯，学生伏案演算，台历停在 25 天。",
      "narration": [
        "距离考研还剩二十五天，整栋楼只亮着这一盏灯。",
        "所有人都以为，天分决定谁能走到最后。"
      ]
    },
    {
      "id": "B02",
      "intent": "倾斜证书与手机对话反衬孤独坚守",
      "sourceIds": [],
      "visual": "右侧依次弹落两张倾斜荣誉证书与亮着母亲关心短信的手机。",
      "narration": [
        "桌面边叠着去年的奖学金证书，手机屏幕却亮着妈妈的嘱咐。",
        "他把每一晚的疲惫，都折进算满草稿纸的公式里。"
      ]
    },
    {
      "id": "B03",
      "intent": "暴雨夜人群议论气泡制造低谷",
      "sourceIds": [],
      "visual": "切入暴雨夜街道场景，四周黑影弹出质疑气泡。",
      "narration": [
        "模拟考失利那天，街头和群聊里全是劝退的声音。",
        "雨点打在伞面上，比任何冷眼都更让人清醒。"
      ]
    },
    {
      "id": "B04",
      "intent": "安静房间整理错题重燃决心",
      "sourceIds": [],
      "visual": "切回暖橙回忆色调的安静桌面，台灯光束更稳，手机弹出鼓励回信。",
      "narration": [
        "擦干雨水重新翻开错题本，原来每一道坑都有解法。",
        "真正的对手从来不在考场隔壁，而在昨天的自己。"
      ]
    },
    {
      "id": "B05",
      "intent": "校园破晓同构图呼应",
      "sourceIds": [],
      "visual": "转入 campus-dawn 晨光，原桌面被金色朝阳点亮。",
      "narration": [
        "十二月的清晨终于到来，图书馆大门迎着日光推开。",
        "那盏凌晨一点的灯，照亮了最后一个离开的人。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  "fps": 30,
  "totalFrames": 1177,
  "sentences": [
    {
      "id": "S01",
      "from": 37,
      "to": 124,
      "text": "距离考研还剩二十五天，整栋楼只亮着这一盏灯。",
      "subs": [
        {
          "from": 37,
          "to": 124,
          "text": "距离考研还剩二十五天，整栋楼只亮着这一盏灯。",
          "chars": [
            38,
            42,
            44,
            49,
            53,
            58,
            61,
            65,
            67,
            71,
            71,
            79,
            87,
            91,
            97,
            101,
            105,
            108,
            111,
            114,
            117,
            117
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S02",
      "from": 133,
      "to": 208,
      "text": "所有人都以为，天分决定谁能走到最后。",
      "subs": [
        {
          "from": 133,
          "to": 208,
          "text": "所有人都以为，天分决定谁能走到最后。",
          "chars": [
            134,
            140,
            143,
            146,
            150,
            152,
            152,
            164,
            169,
            173,
            178,
            182,
            188,
            191,
            194,
            198,
            201,
            201
          ]
        }
      ],
      "beatId": "B01"
    },
    {
      "id": "S03",
      "from": 233,
      "to": 347,
      "text": "桌面边叠着去年的奖学金证书，手机屏幕却亮着妈妈的嘱咐。",
      "subs": [
        {
          "from": 233,
          "to": 347,
          "text": "桌面边叠着去年的奖学金证书，手机屏幕却亮着妈妈的嘱咐。",
          "chars": [
            234,
            240,
            244,
            249,
            254,
            259,
            264,
            267,
            271,
            275,
            280,
            283,
            288,
            288,
            296,
            305,
            308,
            312,
            316,
            319,
            324,
            327,
            331,
            334,
            336,
            341,
            341
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S04",
      "from": 356,
      "to": 443,
      "text": "他把每一晚的疲惫，都折进算满草稿纸的公式里。",
      "subs": [
        {
          "from": 356,
          "to": 443,
          "text": "他把每一晚的疲惫，都折进算满草稿纸的公式里。",
          "chars": [
            357,
            360,
            365,
            368,
            371,
            375,
            377,
            382,
            382,
            392,
            396,
            401,
            405,
            410,
            414,
            419,
            423,
            427,
            430,
            433,
            439,
            439
          ]
        }
      ],
      "beatId": "B02"
    },
    {
      "id": "S05",
      "from": 468,
      "to": 560,
      "text": "模拟考失利那天，街头和群聊里全是劝退的声音。",
      "subs": [
        {
          "from": 468,
          "to": 560,
          "text": "模拟考失利那天，街头和群聊里全是劝退的声音。",
          "chars": [
            470,
            473,
            476,
            480,
            485,
            488,
            491,
            491,
            503,
            508,
            513,
            515,
            520,
            524,
            529,
            537,
            541,
            545,
            550,
            552,
            556,
            556
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S06",
      "from": 569,
      "to": 649,
      "text": "雨点打在伞面上，比任何冷眼都更让人清醒。",
      "subs": [
        {
          "from": 569,
          "to": 649,
          "text": "雨点打在伞面上，比任何冷眼都更让人清醒。",
          "chars": [
            569,
            574,
            578,
            581,
            585,
            589,
            594,
            594,
            600,
            606,
            610,
            614,
            618,
            623,
            628,
            632,
            635,
            639,
            643,
            643
          ]
        }
      ],
      "beatId": "B03"
    },
    {
      "id": "S07",
      "from": 691,
      "to": 794,
      "text": "擦干雨水重新翻开错题本，原来每一道坑都有解法。",
      "subs": [
        {
          "from": 691,
          "to": 794,
          "text": "擦干雨水重新翻开错题本，原来每一道坑都有解法。",
          "chars": [
            693,
            697,
            702,
            706,
            713,
            725,
            731,
            734,
            738,
            742,
            746,
            746,
            750,
            757,
            761,
            764,
            767,
            771,
            776,
            780,
            783,
            789,
            789
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S08",
      "from": 803,
      "to": 897,
      "text": "真正的对手从来不在考场隔壁，而在昨天的自己。",
      "subs": [
        {
          "from": 803,
          "to": 897,
          "text": "真正的对手从来不在考场隔壁，而在昨天的自己。",
          "chars": [
            805,
            808,
            814,
            816,
            820,
            826,
            838,
            841,
            845,
            848,
            853,
            856,
            862,
            862,
            871,
            875,
            878,
            882,
            886,
            888,
            892,
            892
          ]
        }
      ],
      "beatId": "B04"
    },
    {
      "id": "S09",
      "from": 937,
      "to": 1030,
      "text": "十二月的清晨终于到来，图书馆大门迎着日光推开。",
      "subs": [
        {
          "from": 937,
          "to": 1030,
          "text": "十二月的清晨终于到来，图书馆大门迎着日光推开。",
          "chars": [
            940,
            943,
            947,
            951,
            953,
            957,
            962,
            966,
            971,
            974,
            974,
            982,
            987,
            991,
            994,
            1000,
            1003,
            1007,
            1011,
            1014,
            1018,
            1023,
            1023
          ]
        }
      ],
      "beatId": "B05"
    },
    {
      "id": "S10",
      "from": 1039,
      "to": 1123,
      "text": "那盏凌晨一点的灯，照亮了最后一个离开的人。",
      "subs": [
        {
          "from": 1039,
          "to": 1123,
          "text": "那盏凌晨一点的灯，照亮了最后一个离开的人。",
          "chars": [
            1039,
            1043,
            1048,
            1051,
            1057,
            1061,
            1065,
            1067,
            1067,
            1083,
            1088,
            1091,
            1095,
            1099,
            1102,
            1106,
            1108,
            1111,
            1116,
            1119,
            1119
          ]
        }
      ],
      "beatId": "B05"
    }
  ],
  "beats": [
    {
      "id": "B01",
      "intent": "冷夜图书馆暖灯池立人设",
      "from": 1,
      "to": 220,
      "sentenceStartIdx": 0,
      "sentenceCount": 2
    },
    {
      "id": "B02",
      "intent": "倾斜证书与手机对话反衬孤独坚守",
      "from": 221,
      "to": 455,
      "sentenceStartIdx": 2,
      "sentenceCount": 2
    },
    {
      "id": "B03",
      "intent": "暴雨夜人群议论气泡制造低谷",
      "from": 456,
      "to": 678,
      "sentenceStartIdx": 4,
      "sentenceCount": 2
    },
    {
      "id": "B04",
      "intent": "安静房间整理错题重燃决心",
      "from": 679,
      "to": 924,
      "sentenceStartIdx": 6,
      "sentenceCount": 2
    },
    {
      "id": "B05",
      "intent": "校园破晓同构图呼应",
      "from": 925,
      "to": 1177,
      "sentenceStartIdx": 8,
      "sentenceCount": 2
    }
  ],
  "beatGrid": {
    "track": "miss-you-592.mp3",
    "bpm": 89.1,
    "reliable": true,
    "beats_s": [
      1.1378,
      1.8344,
      2.5078,
      3.1811,
      3.8545,
      4.5511,
      5.2245,
      5.9211,
      6.5945,
      7.2911,
      7.9644,
      8.6378,
      9.3112,
      10.0078,
      10.6812,
      11.3778,
      12.0512,
      12.7245,
      13.4211,
      14.0945,
      14.7911,
      15.4645,
      16.1379,
      16.8345,
      17.5078,
      18.1812,
      18.8778,
      19.5512,
      20.2246,
      20.9212,
      21.5946,
      22.2912,
      22.9645,
      23.6379,
      24.3345,
      25.0079,
      25.7045,
      26.3779,
      27.0512,
      27.7478,
      28.4212,
      29.0946,
      29.7912,
      30.4646,
      31.1612,
      31.8346,
      32.5079,
      33.2045,
      33.8779,
      34.5513,
      35.2479,
      35.9213,
      36.5946,
      37.268,
      37.9646,
      38.638,
      39.3346,
      40.008,
      40.7046,
      41.378,
      42.0513,
      42.7479,
      43.4213,
      44.0947,
      44.7681,
      45.4647,
      46.138,
      46.8114,
      47.508,
      48.1814,
      48.8548,
      49.5514,
      50.2248,
      50.9214,
      51.5947,
      52.2681,
      52.9647,
      53.6381,
      54.3115,
      55.0081,
      55.6815,
      56.378,
      57.0514,
      57.7248,
      58.4214,
      59.0948,
      59.7682,
      60.4648,
      61.1381,
      61.8115,
      62.5081,
      63.1815,
      63.8549,
      64.5515,
      65.2249,
      65.9215,
      66.5948,
      67.2682,
      67.9648,
      68.6382,
      69.3116,
      70.0082,
      70.6815,
      71.3549,
      72.0515,
      72.7249,
      73.4215,
      74.0949,
      74.7683,
      75.4649,
      76.1382,
      76.8116,
      77.5082,
      78.1816,
      78.855,
      79.5516,
      80.2249,
      80.9215,
      81.5949,
      82.2683,
      82.9649,
      83.6383,
      84.3117,
      85.0083,
      85.6816,
      86.3782,
      87.0516,
      87.725,
      88.4216,
      89.0717,
      89.7683,
      90.4417,
      91.1383,
      91.8349,
      92.5083,
      93.2049,
      93.8783,
      94.5517,
      95.225,
      95.9216,
      96.595,
      97.2684,
      97.9418,
      98.6384,
      99.335,
      100.0083,
      100.7049,
      101.3783,
      102.0517,
      102.7251,
      103.4217,
      104.1183,
      104.7684,
      105.465,
      106.1384,
      106.835,
      107.5084,
      108.1818,
      108.8784,
      109.5517,
      110.2483,
      110.9217,
      111.5951,
      112.2917,
      112.9651,
      113.6385,
      114.3118,
      114.9852,
      115.6818,
      116.3784,
      117.0518,
      117.7252,
      118.3985,
      119.0951,
      119.7917,
      120.4651,
      121.1385,
      121.8351,
      122.5317,
      123.2051,
      123.8785,
      124.5518,
      125.2484,
      125.9218,
      126.5952,
      127.2918,
      127.9652,
      128.6385,
      129.3119,
      130.0085,
      130.6819,
      131.3785,
      132.0519,
      132.7253,
      133.4219,
      134.0952,
      134.7686,
      135.4652,
      136.1386,
      136.8352,
      137.5086,
      138.182,
      138.8785,
      139.5519,
      140.2253,
      140.9219,
      141.5953,
      142.2687,
      142.9653,
      143.6386,
      144.3352,
      145.0086,
      145.682,
      146.3786,
      147.052,
      147.7254,
      148.422,
      149.0953,
      149.7687,
      150.4653,
      151.1387,
      151.8353,
      152.5087,
      153.182,
      153.8786,
      154.552,
      155.2254,
      155.922,
      156.5954,
      157.2688,
      157.9654,
      158.6387,
      159.3121,
      160.0087,
      160.6821,
      161.3555,
      162.0521,
      162.7254,
      163.422,
      164.0954,
      164.7688,
      165.4654,
      166.1388,
      166.8122,
      167.5088,
      168.1821,
      168.8787,
      169.5521,
      170.2255,
      170.9221,
      171.5955,
      172.2688,
      172.9654,
      173.6388,
      174.3122,
      175.0088,
      175.6822,
      176.3556,
      177.0522,
      177.7255,
      178.4221,
      179.0955,
      179.7689,
      180.4655,
      181.1389,
      181.8122,
      182.5088,
      183.1822,
      183.902,
      184.5754,
      185.2488,
      185.9454,
      186.6188,
      187.3154,
      187.9888,
      188.6854,
      189.3587,
      190.0321,
      190.7287,
      191.4021,
      192.0522,
      192.7721,
      193.4454,
      194.1188,
      194.8154,
      195.4656,
      196.1622,
      196.8588,
      197.5322,
      198.2055,
      198.9021,
      199.5987,
      200.2721,
      200.9455,
      201.6189,
      202.3155,
      202.9656,
      203.6622,
      204.3356,
      204.9858,
      205.6824,
      206.379,
      207.0523,
      207.7489,
      208.4223,
      209.0725,
      209.7226,
      210.3496,
      210.9765,
      211.6034,
      212.2304,
      212.8573,
      213.4843,
      214.1576,
      214.8078,
      215.5276,
      216.201,
      216.8976,
      217.571,
      218.2444,
      218.941,
      219.5911,
      220.2877,
      220.9843,
      221.6577,
      222.3543,
      223.0509,
      223.7243,
      224.3976,
      225.071,
      225.7444,
      226.441,
      227.1144,
      227.811,
      228.4844,
      229.181,
      229.8543,
      230.5277,
      231.2011,
      231.8745,
      232.5246,
      233.198
    ],
    "downbeats_s": [
      1.1378,
      3.8545,
      6.5945,
      9.3112,
      12.0512,
      14.7911,
      17.5078,
      20.2246,
      22.9645,
      25.7045,
      28.4212,
      31.1612,
      33.8779,
      36.5946,
      39.3346,
      42.0513,
      44.7681,
      47.508,
      50.2248,
      52.9647,
      55.6815,
      58.4214,
      61.1381,
      63.8549,
      66.5948,
      69.3116,
      72.0515,
      74.7683,
      77.5082,
      80.2249,
      82.9649,
      85.6816,
      88.4216,
      91.1383,
      93.8783,
      96.595,
      99.335,
      102.0517,
      104.7684,
      107.5084,
      110.2483,
      112.9651,
      115.6818,
      118.3985,
      121.1385,
      123.8785,
      126.5952,
      129.3119,
      132.0519,
      134.7686,
      137.5086,
      140.2253,
      142.9653,
      145.682,
      148.422,
      151.1387,
      153.8786,
      156.5954,
      159.3121,
      162.0521,
      164.7688,
      167.5088,
      170.2255,
      172.9654,
      175.6822,
      178.4221,
      181.1389,
      183.902,
      186.6188,
      189.3587,
      192.0522,
      194.8154,
      197.5322,
      200.2721,
      202.9656,
      205.6824,
      208.4223,
      210.9765,
      213.4843,
      216.201,
      218.941,
      221.6577,
      224.3976,
      227.1144,
      229.8543,
      232.5246
    ]
  }
};

interface StorybookPlan {
  readonly acts: readonly ActPaletteKey[];
  readonly b2Start: number;
  readonly b3Start: number;
  readonly b4Start: number;
  readonly b5Start: number;
  readonly endFrame: number;
  readonly b2PhoneToFrame: number;
  readonly shots: readonly StoryShot[];
  readonly writingB1: WritingSpec;
  readonly pageFlipB1: PageFlipSpec;
  readonly writingB2: WritingSpec;
  readonly rainWalkB3: WalkSpec;
  readonly pageFlipB4: PageFlipSpec;
  readonly writingB4: WritingSpec;
  readonly dramaKeys: readonly DramaKey[];
  readonly stamps: readonly Extract<ChronicleStampSpec, {variant: 'date-countdown'}>[];
  readonly milestone: MilestoneCardSpec;
  readonly briefing: BriefingBarSpec;
}

function buildPlan(time: BuildManifestContext['time']): StorybookPlan {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');
  const endFrame = time.totalFrames;

  const b2Start = Math.max(b1.to + 8, b2.from - 14);
  const b3Start = Math.max(b2.to + 8, b3.from - 14);
  const b4Start = Math.max(b3.to + 8, b4.from - 16);
  const b5Start = Math.max(b4.to + 8, b5.from - 16);

  const b1End = b2Start - 1;
  const b2End = b3Start - 1;
  const b3End = b4Start - 1;
  const b4End = b5Start - 1;

  const b1Span = b1End;
  const b2Span = b2End - b2Start + 1;
  const b3Span = b3End - b3Start + 1;
  const b4Span = b4End - b4Start + 1;
  const b5Span = endFrame - b5Start + 1;

  const s1End = Math.min(b1End - 30, Math.max(24, Math.round(b1Span * 0.58)));
  const s2Start = s1End + 1;
  const pageFlipB1Start = Math.min(b1End - 28, Math.max(s2Start + 8, Math.round(b1Span * 0.67)));

  const s3End = Math.min(b2End - 30, b2Start + Math.max(100, Math.round(b2Span * 0.68)));
  const s4Start = s3End + 1;
  const b2PhoneToFrame = Math.min(b3Start - 8, s3End);

  const s5End = Math.min(b3End - 24, b3Start + Math.max(40, Math.round(b3Span * 0.6)));
  const s6Start = s5End + 1;

  const pageFlipB4Start = b4Start + 18;
  const s7End = Math.min(b4End - 30, b4Start + Math.max(46, Math.round(b4Span * 0.27)));
  const s8Start = s7End + 1;

  const s9End = Math.min(b5EndFallback(b5Start, endFrame), b5Start + Math.max(30, Math.round(b5Span * 0.45)));
  const s10Start = s9End + 1;

  function b5EndFallback(start: number, total: number): number {
    return Math.max(start + 12, total - 18);
  }

  const shots: StoryShot[] = [
    {
      id: 'sb-s1-library-wide',
      fromFrame: 1,
      toFrame: s1End,
      scale: 'wide',
      cx: 920,
      cy: 540,
      zoom: 1.0,
      motion: {kind: 'push', toZoom: 1.16, toCx: 740, toCy: 555},
    },
    {
      id: 'sb-s2-desk-flip-cu',
      fromFrame: s2Start,
      toFrame: b1End,
      scale: 'close-up',
      cx: 605,
      cy: 625,
      zoom: 1.56,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.68, toCx: 580, toCy: 615},
    },
    {
      id: 'sb-s3-med-certs-phone',
      fromFrame: b2Start,
      toFrame: s3End,
      scale: 'medium',
      cx: 960,
      cy: 545,
      zoom: 1.08,
      cutMode: 'cut',
      motion: {kind: 'track', toCx: 1120, toCy: 550, toZoom: 1.04},
    },
    {
      id: 'sb-s4-cu-focus-study',
      fromFrame: s4Start,
      toFrame: b2End,
      scale: 'close-up',
      cx: 740,
      cy: 575,
      zoom: 1.38,
      cutMode: 'cut',
      motion: {kind: 'pull', toZoom: 1.22, toCx: 960, toCy: 555},
    },
    {
      id: 'sb-s5-rain-walk-track',
      fromFrame: b3Start,
      toFrame: s5End,
      scale: 'wide',
      cx: 760,
      cy: 565,
      zoom: 1.12,
      cutMode: 'cut',
      motion: {kind: 'track', toCx: 1035, toCy: 575, toZoom: 1.2},
    },
    {
      id: 'sb-s6-rain-headlift-cu',
      fromFrame: s6Start,
      toFrame: b3End,
      scale: 'close-up',
      cx: 1015,
      cy: 525,
      zoom: 1.44,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.56, toCx: 1030, toCy: 505},
    },
    {
      id: 'sb-s7-quiet-flip-cu',
      fromFrame: b4Start,
      toFrame: s7End,
      scale: 'close-up',
      cx: 660,
      cy: 610,
      zoom: 1.48,
      cutMode: 'cut',
      motion: {kind: 'pull', toZoom: 1.24, toCx: 860, toCy: 580},
    },
    {
      id: 'sb-s8-med-resolve-phone',
      fromFrame: s8Start,
      toFrame: b4End,
      scale: 'medium',
      cx: 1020,
      cy: 555,
      zoom: 1.06,
      cutMode: 'ease',
      transitionFrames: Math.min(12, Math.max(1, b4End - s8Start)),
      motion: {kind: 'track', toCx: 1090, toCy: 545, toZoom: 1.04},
    },
    {
      id: 'sb-s9-dawn-smile-med',
      fromFrame: b5Start,
      toFrame: s9End,
      scale: 'medium',
      cx: 815,
      cy: 555,
      zoom: 1.32,
      cutMode: 'cut',
      motion: {kind: 'push', toZoom: 1.44, toCx: 790, toCy: 525},
    },
    {
      id: 'sb-s10-dawn-pull-wide',
      fromFrame: s10Start,
      toFrame: endFrame,
      scale: 'wide',
      cx: 840,
      cy: 540,
      zoom: 1.24,
      cutMode: 'ease',
      transitionFrames: Math.min(16, Math.max(1, endFrame - s10Start)),
      motion: {kind: 'pull', toZoom: 1.0, toCx: 960, toCy: 540},
    },
  ];

  const writingB1: WritingSpec = {
    fromFrame: 24,
    toFrame: pageFlipB1Start - 10,
    lines: 4,
    lineWidth: 78,
    lineHeight: 18,
    pauseFrames: 5,
  };

  const pageFlipB1: PageFlipSpec = {
    startFrame: pageFlipB1Start,
    durationFrames: 26,
    pageWidth: 112,
    pageHeight: 120,
  };

  const writingB2: WritingSpec = {
    fromFrame: b2Start + 74,
    toFrame: b3Start - 12,
    lines: 4,
    lineWidth: 78,
    lineHeight: 18,
    pauseFrames: 5,
  };

  const rainWalkB3: WalkSpec = {
    fromFrame: b3Start + 6,
    toFrame: Math.min(b3End - 12, b3Start + 150),
    fromX: 520,
    toX: 980,
    stepFrames: 18,
    strideAmp: 30,
    bounceAmp: 9,
    leanDeg: 6,
    facing: 1,
    footReachPx: 72,
    ease: 'decel',
  };

  const pageFlipB4: PageFlipSpec = {
    startFrame: pageFlipB4Start,
    durationFrames: 24,
    pageWidth: 112,
    pageHeight: 120,
  };

  const writingB4: WritingSpec = {
    fromFrame: pageFlipB4Start + 30,
    toFrame: b5Start - 16,
    lines: 4,
    lineWidth: 78,
    lineHeight: 18,
    pauseFrames: 4,
  };

  const dramaKeys: DramaKey[] = [
    {frame: 1, expression: 'focused', headPitchDeg: 10, headTurnDeg: 0, shoulderDrop: 1},
    {frame: pageFlipB1Start - 4, expression: 'focused', headPitchDeg: 4, headTurnDeg: -4, transitionFrames: 10},
    {frame: b2Start + 16, expression: 'weary', headPitchDeg: 6, headTurnDeg: 16, shoulderDrop: 4, transitionFrames: 16},
    {frame: b2Start + 108, expression: 'focused', headPitchDeg: 12, headTurnDeg: -2, shoulderDrop: 2, transitionFrames: 16},
    {frame: b3Start, expression: 'troubled', headPitchDeg: 16, headTurnDeg: 0, shoulderDrop: 5, transitionFrames: 12},
    {frame: Math.min(b3End - 8, b3Start + 152), expression: 'resolved', headPitchDeg: -6, headTurnDeg: 2, shoulderDrop: 0, transitionFrames: 18},
    {frame: b4Start, expression: 'resolved', headPitchDeg: 8, headTurnDeg: 0, shoulderDrop: 0, transitionFrames: 14},
    {frame: b4Start + 115, expression: 'resolved', headPitchDeg: -2, headTurnDeg: 14, shoulderDrop: 0, transitionFrames: 16},
    {frame: b5Start + 24, expression: 'warm', headPitchDeg: -5, headTurnDeg: 0, shoulderDrop: -1, transitionFrames: 20},
  ];

  const acts: ActPaletteKey[] = [
    {frame: 1, mood: 'midnight-slate'},
    {frame: b3Start, mood: 'crisis-crimson', transitionFrames: 20},
    {frame: b4Start, mood: 'memory-warm', transitionFrames: 24},
    {frame: b5Start, mood: 'dawn-gold', transitionFrames: 28},
  ];

  const stamps: Extract<ChronicleStampSpec, {variant: 'date-countdown'}>[] = [
    {
      variant: 'date-countdown',
      id: 'sb-date-b1',
      dateText: '11月29日 01:00',
      subText: '距考研 25 天',
      fromFrame: Math.max(24, b1.from),
      toFrame: b2Start - 10,
      accentColor: STORYBOOK_COLORS.lampGold,
    },
    {
      variant: 'date-countdown',
      id: 'sb-date-b3',
      dateText: '12月08日 雨夜',
      subText: '模考失利 · 长街',
      fromFrame: b3Start + 6,
      toFrame: b4Start - 10,
      accentColor: '#7FA9D6',
    },
    {
      variant: 'date-countdown',
      id: 'sb-date-b5',
      dateText: '12月24日 晨光',
      subText: '最后离开的人',
      fromFrame: b5Start + 6,
      toFrame: endFrame - 12,
      accentColor: '#F5C469',
    },
  ];

  const milestone: MilestoneCardSpec = {
    id: 'sb-mile-b2',
    fromFrame: b2Start + 6,
    toFrame: b3Start - 10,
    headline: '去年一等奖学金',
    badge: '旧日荣誉',
    subtitle: '桌面叠起纸页，屏幕亮着嘱咐',
    variant: 'artifact-banner',
    accentColor: STORYBOOK_COLORS.certRed,
  };

  const briefing: BriefingBarSpec = {
    id: 'sb-brief-b4',
    headline: '真正的对手不在考场隔壁',
    subline: '而在昨天的自己',
    fromFrame: b4Start + 8,
    toFrame: b5Start - 10,
    placement: 'mid-left',
    variant: 'poetic-serif',
    accentColor: '#F2BE5C',
  };

  return {
    acts,
    b2Start,
    b3Start,
    b4Start,
    b5Start,
    endFrame,
    b2PhoneToFrame,
    shots,
    writingB1,
    pageFlipB1,
    writingB2,
    rainWalkB3,
    pageFlipB4,
    writingB4,
    dramaKeys,
    stamps,
    milestone,
    briefing,
  };
}

function buildManifest({manifest, time, width, height}: BuildManifestContext): void {
  const plan = buildPlan(time);
  manifest.shotStarts(...plan.shots.map((shot) => shot.fromFrame));
  const zones = getNarrativeZones(width, height);

  for (const s of plan.stamps) registerStampText(manifest, s, zones);
  registerMilestoneText(manifest, plan.milestone, zones);
  registerBriefingText(manifest, plan.briefing, zones);

  const portrait = height > width;
  const fitScale = width / 1920;
  const mapBox = ([x0, y0, x1, y1]: [number, number, number, number]): [number, number, number, number] =>
    portrait
      ? [
          Math.max(16, Math.round(x0 * fitScale)),
          Math.max(16, Math.round(520 + y0 * fitScale)),
          Math.min(width - 16, Math.round(x1 * fitScale)),
          Math.min(zones.stage[3] - 16, Math.round(520 + y1 * fitScale)),
        ]
      : [x0, y0, x1, y1];

  registerNarrativeText(manifest, {
    id: 'sb-cal-early',
    text: '12月 25天',
    fromFrame: 1,
    writeEndFrame: 10,
    toFrame: plan.b3Start - 8,
    fontSize: 40,
    box: mapBox([740, 585, 920, 745]),
    width,
    safeBottom: zones.stage[3],
  });
  registerNarrativeText(manifest, {
    id: 'sb-cards-b2',
    text: '奖学金 绩效前列',
    fromFrame: plan.b2Start + 8,
    writeEndFrame: plan.b2Start + 18,
    toFrame: plan.b3Start - 8,
    fontSize: 40,
    box: mapBox([945, 405, 1410, 710]),
    width,
    safeBottom: zones.stage[3],
  });
  registerNarrativeText(manifest, {
    id: 'sb-phone-b2',
    text: '天冷加衣 放心吧妈',
    fromFrame: plan.b2Start + 18,
    writeEndFrame: plan.b2Start + 72,
    toFrame: plan.b2PhoneToFrame,
    fontSize: 40,
    box: mapBox([1460, 355, 1845, 780]),
    width,
    safeBottom: zones.stage[3],
  });
  registerNarrativeText(manifest, {
    id: 'sb-bubbles-b3',
    text: '才这点分 早找工作 太冒险了 能上岸吗',
    fromFrame: plan.b3Start + 6,
    writeEndFrame: plan.b3Start + 64,
    toFrame: plan.b4Start - 8,
    fontSize: 40,
    box: mapBox([210, 345, 1690, 625]),
    width,
    safeBottom: zones.stage[3],
  });
  registerNarrativeText(manifest, {
    id: 'sb-notebook-b4',
    text: '错题归档 逐题重算',
    fromFrame: plan.b4Start,
    writeEndFrame: plan.b4Start + 10,
    toFrame: plan.b5Start - 8,
    fontSize: 40,
    box: mapBox([1010, 585, 1340, 785]),
    width,
    safeBottom: zones.stage[3],
  });
  registerNarrativeText(manifest, {
    id: 'sb-phone-b4',
    text: '这题通了 啃完这章',
    fromFrame: plan.b4Start + 16,
    writeEndFrame: plan.b4Start + 72,
    toFrame: plan.b5Start - 8,
    fontSize: 40,
    box: mapBox([1445, 340, 1835, 765]),
    width,
    safeBottom: zones.stage[3],
  });
  registerNarrativeText(manifest, {
    id: 'sb-cal-b5',
    text: '12月 01天',
    fromFrame: plan.b5Start,
    writeEndFrame: plan.b5Start + 10,
    toFrame: plan.endFrame - 12,
    fontSize: 40,
    box: mapBox([995, 585, 1210, 745]),
    width,
    safeBottom: zones.stage[3],
  });

  const events: Array<{type: StorybookSound; frame: number; gain?: number; pan?: number}> = [
    {type: 'lamp_click', frame: 27, gain: 0.62, pan: -0.2},
    {type: 'pen_stroke', frame: 55, gain: 0.42, pan: -0.1},
    {type: 'page_flip', frame: plan.pageFlipB1.startFrame, gain: 0.68, pan: -0.05},
    {type: 'page_flip', frame: plan.b2Start + 8, gain: 0.62, pan: 0.15},
    {type: 'phone_chime', frame: plan.b2Start + 90, gain: 0.6, pan: 0.25},
    ...collectFootstepFrames(plan.rainWalkB3).map((s) => ({
      type: 'puddle_step' as const,
      frame: s.frame,
      gain: 0.54,
      pan: ((s.x - 960) / 960) * 0.4,
    })),
    {type: 'lamp_click', frame: plan.b4Start, gain: 0.58, pan: -0.15},
    {type: 'page_flip', frame: plan.pageFlipB4.startFrame, gain: 0.66, pan: -0.05},
    {type: 'pen_stroke', frame: plan.writingB4.fromFrame + 20, gain: 0.45, pan: -0.1},
    {type: 'phone_chime', frame: plan.b4Start + 50, gain: 0.62, pan: 0.2},
    {type: 'page_flip', frame: plan.b5Start, gain: 0.64, pan: 0},
  ];
  events.sort((a, b) => a.frame - b.frame);
  emitStorybookEvents(manifest, events);
}

const StorybookLifeScene: React.FC = () => {
  const {frame, width, height, time} = useFilm();
  const plan = React.useMemo(() => buildPlan(time), [time]);
  const shot = evaluateShotTrack(frame, plan.shots);
  const drama = evalDramaPose(frame, plan.dramaKeys, {seed: 'sb-student', blinkIntervalFrames: 96});

  const inB1 = frame < plan.b2Start;
  const inB2 = frame >= plan.b2Start && frame < plan.b3Start;
  const inB3 = frame >= plan.b3Start && frame < plan.b4Start;
  const inB4 = frame >= plan.b4Start && frame < plan.b5Start;
  const inB5 = frame >= plan.b5Start;

  const setting = inB3 ? 'rainy-street' : inB4 ? 'quiet-room' : inB5 ? 'campus-dawn' : 'library';
  const dawnSweep = fbm1('sb-dawn-sweep', frame / 28, 2) * 110;

  const writingB1 = evalWritingMotion(frame, plan.writingB1);
  const pageFlipB1 = evalPageFlip(frame, plan.pageFlipB1);
  const writingB2 = evalWritingMotion(frame, plan.writingB2);
  const rainWalk = evalWalkCycle(frame, plan.rainWalkB3);
  const pageFlipB4 = evalPageFlip(frame, plan.pageFlipB4);
  const writingB4 = evalWritingMotion(frame, plan.writingB4);

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden'}}>
      <StorybookStage acts={plan.acts} setting={setting} camera={shot.camera}>
        {(inB1 || inB2) && (
          <g>
            <WarmLampCone x={215} y={768} />
            <g transform="translate(80, 682)">
              <rect x={0} y={78} width={118} height={22} rx={3} fill="#3F5C7E" stroke="#1E1814" strokeWidth={2} />
              <rect x={8} y={56} width={104} height={22} rx={3} fill="#8F4339" stroke="#1E1814" strokeWidth={2} />
              <rect x={16} y={36} width={92} height={20} rx={3} fill="#4E6D5A" stroke="#1E1814" strokeWidth={2} />
            </g>
            <StorybookNotebookProp
              x={385}
              y={660}
              writingState={inB1 ? (pageFlipB1.phase === 'before' ? writingB1 : undefined) : writingB2}
              pageFlipState={inB1 ? pageFlipB1 : undefined}
            />
            <StorybookFigure
              x={595}
              y={415}
              pose="study"
              dramaPose={drama}
              writingState={inB1 ? (pageFlipB1.phase === 'before' ? writingB1 : undefined) : writingB2}
              pageFlipState={inB1 ? pageFlipB1 : undefined}
              notebookBounds={{x: 385, y: 660, width: 250, height: 132}}
            />
            <FlipCalendarProp x={745} y={590} tag="12月" value="25天" />
          </g>
        )}

        {inB2 && (
          <g>
            <ArtifactFanStack
              cards={[
                {title: '奖学金', subtitle: '绩效前列', x: 1125, y: 505, angle: -8, enterFrame: plan.b2Start + 8},
                {title: '励志荣誉', subtitle: '二〇二四', x: 1215, y: 565, angle: 5, enterFrame: plan.b2Start + 40},
              ]}
            />
            <PhoneChatProp
              x={1520}
              y={565}
              angle={5}
              enterFrame={plan.b2Start + 18}
              messages={[
                {text: '天冷加衣'},
                {text: '早点睡吧', atFrame: plan.b2Start + 44},
                {text: '放心吧妈', outgoing: true, atFrame: plan.b2Start + 70},
              ]}
            />
          </g>
        )}

        {inB3 && (
          <g>
            <defs>
              <radialGradient id="sb-rain-glow" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0%" stopColor="#93C5F2" stopOpacity="0.26" />
                <stop offset="55%" stopColor="#E6B26B" stopOpacity="0.10" />
                <stop offset="100%" stopColor="#142032" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse
              cx={rainWalk.worldX + 115}
              cy={535}
              rx={460}
              ry={260}
              fill="url(#sb-rain-glow)"
            />
            <StorybookFigure
              x={rainWalk.worldX}
              y={395}
              pose="walk"
              umbrella
              walkPose={rainWalk}
              dramaPose={drama}
            />
            <FootstepGroundVfx
              contacts={rainWalk.footContacts.map((c) => ({...c, contactX: c.contactX + 112}))}
              y={840}
              kind="splash"
              color="#9CD1FA"
            />
            <SpeechBubbleCrowd
              bubbles={[
                {text: '才这点分?', x: 355, y: 380, enterFrame: plan.b3Start + 6},
                {text: '早找工作', x: 1365, y: 380, enterFrame: plan.b3Start + 24},
                {text: '太冒险了', x: 430, y: 525, enterFrame: plan.b3Start + 42},
                {text: '能上岸吗', x: 1320, y: 525, enterFrame: plan.b3Start + 60},
              ]}
            />
          </g>
        )}

        {inB4 && (
          <g>
            <WarmLampCone x={260} y={760} />
            <g transform="translate(880, 712)">
              <rect x={0} y={14} width={44} height={46} rx={8} fill="#D8CEBA" stroke="#3D2C20" strokeWidth={2.5} />
              <path d="M 44 22 C 62 22, 62 48, 44 48" fill="none" stroke="#3D2C20" strokeWidth={4} />
              <ellipse cx={22} cy={14} rx={20} ry={6} fill="#6E4427" />
            </g>
            <StorybookNotebookProp
              x={415}
              y={665}
              writingState={writingB4}
              pageFlipState={pageFlipB4}
            />
            <StorybookFigure
              x={625}
              y={422}
              pose="resolve"
              dramaPose={drama}
              writingState={writingB4}
              pageFlipState={pageFlipB4}
              notebookBounds={{x: 415, y: 665, width: 250, height: 132}}
            />
            <g transform="translate(945, 600)">
              <rect x={0} y={0} width={340} height={170} rx={8} fill={STORYBOOK_COLORS.paperCream} stroke="#8B6E4E" strokeWidth={3} />
              <line x1={170} y1={6} x2={170} y2={164} stroke="#B89B78" strokeWidth={2} />
              <foreignObject x={0} y={0} width={170} height={170} overflow="visible">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100%',
                    height: '100%',
                    color: '#463529',
                    fontSize: 40,
                    fontWeight: 700,
                    fontFamily: FONT_SERIF,
                    lineHeight: 1,
                    whiteSpace: 'nowrap',
                  }}
                >
                  错题归档
                </div>
              </foreignObject>
              <foreignObject x={170} y={0} width={170} height={170} overflow="visible">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100%',
                    height: '100%',
                    color: '#B93B32',
                    fontSize: 40,
                    fontWeight: 800,
                    fontFamily: FONT_SERIF,
                    lineHeight: 1,
                    whiteSpace: 'nowrap',
                  }}
                >
                  逐题重算
                </div>
              </foreignObject>
            </g>
            <PhoneChatProp
              x={1500}
              y={555}
              angle={-4}
              enterFrame={plan.b4Start + 16}
              messages={[
                {text: '这题通了'},
                {text: '按表重算', outgoing: true, atFrame: plan.b4Start + 42},
                {text: '啃完这章', outgoing: true, atFrame: plan.b4Start + 68},
              ]}
            />
          </g>
        )}

        {inB5 && (
          <g>
            <defs>
              <radialGradient id="sb-dawn-orb" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0%" stopColor="#FFEFA8" stopOpacity="0.48" />
                <stop offset="60%" stopColor="#F2A84B" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#F2A84B" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle
              cx={1420 + dawnSweep * 0.35}
              cy={340}
              r={410}
              fill="url(#sb-dawn-orb)"
            />
            <polygon
              points={`1560,180 1920,140 ${940 + dawnSweep},880 ${360 + dawnSweep * 0.7},880`}
              fill="rgba(255, 224, 146, 0.34)"
            />
            <WarmLampCone x={215} y={768} />
            <g transform="translate(80, 682)">
              <rect x={0} y={78} width={118} height={22} rx={3} fill="#3F5C7E" stroke="#1E1814" strokeWidth={2} />
              <rect x={8} y={56} width={104} height={22} rx={3} fill="#8F4339" stroke="#1E1814" strokeWidth={2} />
              <rect x={16} y={36} width={92} height={20} rx={3} fill="#4E6D5A" stroke="#1E1814" strokeWidth={2} />
            </g>
            <StorybookNotebookProp x={490} y={665} />
            <StorybookFigure x={700} y={420} pose="resolve" dramaPose={drama} />
            <FlipCalendarProp x={1000} y={590} tag="12月" value="01天" />
          </g>
        )}
      </StorybookStage>

      {plan.stamps.map((s) => (
        <StorybookDateStamp
          key={s.id}
          id={s.id}
          dateText={s.dateText}
          subText={s.subText}
          fromFrame={s.fromFrame}
          toFrame={s.toFrame}
          accentColor={s.accentColor}
        />
      ))}

      <MilestoneCard spec={plan.milestone} />
      <StoryBriefingBar spec={plan.briefing} />

      <StorybookSubtitles highlights={['二十五天', '奖学金', '错题本', '微光']} />
    </div>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'storybook-life',
  slug: 'demo-storybook-life',
  defaultAudioSrc: 'demo-audio/storybook-life.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: StorybookLifeScene,
});
