import React from 'react';
import {
  FONT_MONO,
  clamp01,
  defineFilm,
  seg,
  stepFrame,
  useFilm,
  type BuildManifestContext,
  type ScriptJson,
  type Timeline,
  type TimeHelper,
} from '../../core';
import {
  HpStatBar,
  PIXEL,
  PixelInventoryCard,
  PixelSpriteActor,
  PixelSubtitles,
  PixelTileStage,
  RpgDialogueBox,
  TilePathfinderOverlay,
  emitHpStatEvents,
  emitPathfinderEvents,
  emitPixelTextEvents,
  emitPixelWalkEvents,
  snapPixel,
  tileOrigin,
  tileSize,
  type HpCue,
  type PathfinderCue,
  type PixelDialogue,
  type PixelInventory,
  type SpriteWaypoint,
  type TileCell,
  type TileGrid,
} from '../../styles/pixel-rpg';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "A星寻路算法：游戏里的NPC为什么总能绕开障碍走最短路",
  "title": "NPC的寻路外挂",
  "mood": "upbeat",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "用隔墙直冲的失败引出寻路",
      "sourceIds": [],
      "visual": "林间训练场里，角色几步冲到石墙前，血条掉一格；墙后宝箱亮起，镜头拉到完整格阵。",
      "narration": [
        "你隔着一道墙点了宝箱，",
        "NPC冲到墙前，却突然往反方向跑。",
        "它真能找到最短路，还是蒙对了？",
        "给它一张地图，看看这一格怎么选。"
      ]
    },
    {
      "id": "B02",
      "intent": "把地形限制翻成四向等代价的网格",
      "sourceIds": [],
      "visual": "墙角、浅水和草地定格；规则卡翻出四向移动，相邻可走格亮起，墙格保持暗色。",
      "narration": [
        "先把地图切成格子，每走一格算一步。",
        "石墙不能穿，斜角也不能抄近道。",
        "起点旁的两格都能走，",
        "往东离宝箱近，往北离宝箱远。"
      ]
    },
    {
      "id": "B03",
      "intent": "用已走代价与保守估计给候选排序",
      "sourceIds": [],
      "visual": "候选格亮青，规则卡逐项对照横竖距离；墙前折返的候选分数增长，北面空格得到优先框。",
      "narration": [
        "A星给候选格算两个数。",
        "一个是已经走了几步，",
        "一个是假装没有墙，还得横竖走几步。",
        "把两个数相加，先试总和最小的格。"
      ]
    },
    {
      "id": "B04",
      "intent": "展开、更新与回溯分别成为可见动作",
      "sourceIds": [],
      "visual": "待查格转为紫色，每格留下可替换的来路；抵达宝箱时沿箭头反查并铺出金色路线。",
      "narration": [
        "每查完一格，就算一遍它的邻居。",
        "找到更省步的走法，就把来路换掉。",
        "轮到宝箱被选中时，沿来路往回追，",
        "刚才试过的岔路，全都留在路线外。"
      ]
    },
    {
      "id": "B05",
      "intent": "让角色复走最短路，交代保证成立的条件",
      "sourceIds": [],
      "visual": "角色逐格踏过金路，地图保留一条更长绕行作对照；宝箱开盖时切回角色近景。",
      "narration": [
        "现在跟着金线走，刚好绕过墙角。",
        "刚才的估计只会少算，从来不会多算。",
        "所以不会把更短的路提前排除。",
        "那次看似走反了，原来是在少走弯路。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1518,
  sentences: [
    {
      id: "S01", beatId: "B01", from: 27, to: 64, text: "你隔着一道墙点了宝箱，",
      subs: [
        {from: 27, to: 64, text: "你隔着一道墙点了宝箱，", chars: [29, 32, 35, 38, 40, 43, 48, 51, 53, 57, 57]},
      ],
    },
    {
      id: "S02", beatId: "B01", from: 70, to: 141, text: "NPC冲到墙前，却突然往反方向跑。",
      subs: [
        {from: 70, to: 141, text: "NPC冲到墙前，却突然往反方向跑。", chars: [70, 75, 79, 82, 86, 89, 92, 92, 108, 112, 117, 120, 124, 128, 131, 135, 135]},
      ],
    },
    {
      id: "S03", beatId: "B01", from: 150, to: 204, text: "它真能找到最短路，还是蒙对了？",
      subs: [
        {from: 150, to: 204, text: "它真能找到最短路，还是蒙对了？", chars: [151, 154, 159, 162, 166, 169, 172, 176, 176, 188, 191, 193, 197, 201, 201]},
      ],
    },
    {
      id: "S04", beatId: "B01", from: 221, to: 279, text: "给它一张地图，看看这一格怎么选。",
      subs: [
        {from: 221, to: 279, text: "给它一张地图，看看这一格怎么选。", chars: [221, 225, 228, 229, 233, 236, 236, 252, 256, 259, 263, 265, 268, 272, 274, 274]},
      ],
    },
    {
      id: "S05", beatId: "B02", from: 317, to: 381, text: "先把地图切成格子，每走一格算一步。",
      subs: [
        {from: 317, to: 381, text: "先把地图切成格子，每走一格算一步。", chars: [319, 322, 325, 329, 333, 336, 340, 344, 344, 350, 358, 362, 365, 368, 373, 375, 375]},
      ],
    },
    {
      id: "S06", beatId: "B02", from: 390, to: 452, text: "石墙不能穿，斜角也不能抄近道。",
      subs: [
        {from: 390, to: 452, text: "石墙不能穿，斜角也不能抄近道。", chars: [391, 397, 401, 405, 408, 408, 417, 426, 430, 434, 436, 438, 442, 446, 446]},
      ],
    },
    {
      id: "S07", beatId: "B02", from: 461, to: 496, text: "起点旁的两格都能走，",
      subs: [
        {from: 461, to: 496, text: "起点旁的两格都能走，", chars: [462, 467, 470, 475, 477, 480, 483, 487, 490, 490]},
      ],
    },
    {
      id: "S08", beatId: "B02", from: 502, to: 564, text: "往东离宝箱近，往北离宝箱远。",
      subs: [
        {from: 502, to: 564, text: "往东离宝箱近，往北离宝箱远。", chars: [502, 507, 512, 517, 521, 525, 525, 533, 540, 545, 549, 553, 558, 558]},
      ],
    },
    {
      id: "S09", beatId: "B03", from: 589, to: 630, text: "A星给候选格算两个数。",
      subs: [
        {from: 589, to: 630, text: "A星给候选格算两个数。", chars: [590, 594, 599, 602, 607, 610, 614, 619, 622, 625, 625]},
      ],
    },
    {
      id: "S10", beatId: "B03", from: 639, to: 672, text: "一个是已经走了几步，",
      subs: [
        {from: 639, to: 672, text: "一个是已经走了几步，", chars: [639, 644, 646, 649, 653, 656, 659, 662, 666, 666]},
      ],
    },
    {
      id: "S11", beatId: "B03", from: 678, to: 743, text: "一个是假装没有墙，还得横竖走几步。",
      subs: [
        {from: 678, to: 743, text: "一个是假装没有墙，还得横竖走几步。", chars: [680, 682, 684, 688, 692, 695, 699, 701, 701, 712, 716, 719, 724, 728, 734, 737, 737]},
      ],
    },
    {
      id: "S12", beatId: "B03", from: 752, to: 823, text: "把两个数相加，先试总和最小的格。",
      subs: [
        {from: 752, to: 823, text: "把两个数相加，先试总和最小的格。", chars: [752, 757, 760, 762, 767, 770, 770, 787, 791, 798, 802, 807, 810, 815, 817, 817]},
      ],
    },
    {
      id: "S13", beatId: "B04", from: 862, to: 922, text: "每查完一格，就算一遍它的邻居。",
      subs: [
        {from: 862, to: 922, text: "每查完一格，就算一遍它的邻居。", chars: [864, 867, 871, 874, 878, 878, 891, 895, 899, 901, 905, 909, 912, 916, 916]},
      ],
    },
    {
      id: "S14", beatId: "B04", from: 931, to: 994, text: "找到更省步的走法，就把来路换掉。",
      subs: [
        {from: 931, to: 994, text: "找到更省步的走法，就把来路换掉。", chars: [931, 936, 938, 943, 947, 952, 955, 959, 959, 966, 973, 976, 980, 983, 988, 988]},
      ],
    },
    {
      id: "S15", beatId: "B04", from: 1003, to: 1072, text: "轮到宝箱被选中时，沿来路往回追，",
      subs: [
        {from: 1003, to: 1072, text: "轮到宝箱被选中时，沿来路往回追，", chars: [1003, 1008, 1011, 1016, 1019, 1024, 1028, 1033, 1033, 1040, 1048, 1053, 1056, 1061, 1065, 1065]},
      ],
    },
    {
      id: "S16", beatId: "B04", from: 1078, to: 1141, text: "刚才试过的岔路，全都留在路线外。",
      subs: [
        {from: 1078, to: 1141, text: "刚才试过的岔路，全都留在路线外。", chars: [1078, 1083, 1088, 1092, 1095, 1098, 1102, 1102, 1113, 1117, 1121, 1125, 1128, 1131, 1135, 1135]},
      ],
    },
    {
      id: "S17", beatId: "B05", from: 1166, to: 1232, text: "现在跟着金线走，刚好绕过墙角。",
      subs: [
        {from: 1166, to: 1232, text: "现在跟着金线走，刚好绕过墙角。", chars: [1167, 1171, 1176, 1179, 1181, 1186, 1190, 1190, 1205, 1208, 1214, 1218, 1220, 1225, 1225]},
      ],
    },
    {
      id: "S18", beatId: "B05", from: 1241, to: 1317, text: "刚才的估计只会少算，从来不会多算。",
      subs: [
        {from: 1241, to: 1317, text: "刚才的估计只会少算，从来不会多算。", chars: [1241, 1247, 1250, 1252, 1257, 1261, 1270, 1274, 1278, 1278, 1294, 1298, 1301, 1304, 1307, 1311, 1311]},
      ],
    },
    {
      id: "S19", beatId: "B05", from: 1326, to: 1385, text: "所以不会把更短的路提前排除。",
      subs: [
        {from: 1326, to: 1385, text: "所以不会把更短的路提前排除。", chars: [1328, 1332, 1334, 1338, 1341, 1345, 1351, 1355, 1358, 1362, 1371, 1374, 1379, 1379]},
      ],
    },
    {
      id: "S20", beatId: "B05", from: 1394, to: 1464, text: "那次看似走反了，原来是在少走弯路。",
      subs: [
        {from: 1394, to: 1464, text: "那次看似走反了，原来是在少走弯路。", chars: [1396, 1400, 1405, 1408, 1413, 1416, 1420, 1420, 1429, 1434, 1437, 1441, 1445, 1451, 1454, 1459, 1459]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "用隔墙直冲的失败引出寻路", from: 1, to: 304, sentenceStartIdx: 0, sentenceCount: 4},
    {id: "B02", intent: "把地形限制翻成四向等代价的网格", from: 305, to: 576, sentenceStartIdx: 4, sentenceCount: 4},
    {id: "B03", intent: "用已走代价与保守估计给候选排序", from: 577, to: 849, sentenceStartIdx: 8, sentenceCount: 4},
    {id: "B04", intent: "展开、更新与回溯分别成为可见动作", from: 850, to: 1153, sentenceStartIdx: 12, sentenceCount: 4},
    {id: "B05", intent: "让角色复走最短路，交代保证成立的条件", from: 1154, to: 1518, sentenceStartIdx: 16, sentenceCount: 4},
  ],
  beatGrid: {
    track: "tapis-615.mp3",
    bpm: 117.45,
    reliable: true,
    beats_s: [0.2322, 0.7663, 1.2771, 1.7647, 2.2523, 2.74, 3.2276, 3.7384, 4.2493, 4.7601, 5.2941, 5.805, 6.2926, 6.8034, 7.3375, 7.8483, 8.3592, 8.87, 9.4041, 9.9381, 10.4722, 10.983, 11.5171, 12.0279, 12.5156, 13.0264, 13.5372, 14.0481, 14.5589, 15.0698, 15.5574, 16.045, 16.5558, 17.0667, 17.5775, 18.0651, 18.5527, 19.0404, 19.528, 20.0156, 20.5264, 21.0141, 21.5017, 22.0125, 22.5466, 23.0806, 23.5915, 24.1023, 24.5899, 25.1008, 25.6116, 26.1224, 26.6333, 27.1441, 27.6782, 28.1658, 28.6534, 29.141, 29.6519, 30.1395, 30.6271, 31.1147, 31.6488, 32.1364, 32.6473, 33.1349, 33.6225, 34.1333, 34.6442, 35.1782, 35.6891, 36.2231, 36.734, 37.2448, 37.7556, 38.2433, 38.7309, 39.2417, 39.7526, 40.2634, 40.751, 41.2619, 41.7727, 42.2835, 42.7712, 43.282, 43.7696, 44.2805, 44.7449, 45.2325, 45.7433, 46.2774, 46.8114, 47.299, 47.8099, 48.3207, 48.8316, 49.296, 49.7836, 50.2944, 50.8053, 51.2929, 51.8037, 52.2913, 52.8022, 53.313, 53.8006, 54.3115, 54.8223, 55.3099, 55.7976, 56.3084, 56.8424, 57.3301, 57.8409, 58.3285, 58.8394, 59.3502, 59.861, 60.3487, 60.8363, 61.3471, 61.8347, 62.3224, 62.8332, 63.3208, 63.8084, 64.3193, 64.8069, 65.3177, 65.8286, 66.3626, 66.8735, 67.3843, 67.8719, 68.4292, 68.94, 69.4509, 69.9617, 70.4958, 71.0298, 71.5639, 72.0515, 72.5856, 73.0732, 73.6073, 74.1413, 74.6522, 75.1398, 75.6506, 76.1847, 76.7187, 77.2296, 77.7172, 78.2048, 78.7156, 79.2729, 79.7838, 80.2714, 80.8287, 81.3395, 81.8503, 82.4076, 82.9185, 83.3829, 83.9169, 84.4278, 84.9386, 85.4494, 85.9835, 86.4943, 87.0516, 87.5392, 88.0501, 88.5841, 89.1414, 89.629, 90.0702, 90.5346, 90.9526, 91.4634, 91.9975, 92.5083, 93.0191, 93.53, 94.064, 94.5749, 95.0857, 95.643, 96.1306, 96.6415, 97.1523, 97.6863, 98.1972, 98.708, 99.2189, 99.6368, 100.1244, 100.6353, 101.1229, 101.5873, 102.0749, 102.5625, 103.0502, 103.561, 104.0486, 104.5595, 105.0703, 105.5811, 106.092, 106.6028, 107.0672, 107.578, 108.0889, 108.5997, 109.1106, 109.5982, 110.0858, 110.5966, 111.1075, 111.5951, 112.0595, 112.5239, 113.0115, 113.5224, 114.0332, 114.5905, 115.1013, 115.6122, 116.123, 116.6338, 117.1215, 117.6323, 118.1431, 118.6307, 119.1416, 119.6524, 120.1633, 120.6741, 121.1617, 121.6493, 122.1602, 122.6942, 123.2051, 123.7159, 124.2268, 124.7376, 125.2717, 125.8057, 126.2933, 126.8042, 127.315, 127.7794, 128.267, 128.7546, 129.2423, 129.7531, 130.2407, 130.7283, 131.216, 131.7268, 132.2144, 132.702, 133.2129, 133.7005, 134.2113, 134.7222, 135.233, 135.7206, 136.2315, 136.7191, 137.2299, 137.7176, 138.2052, 138.6928, 139.2036, 139.7145, 140.2253, 140.7361, 141.247, 141.7578, 142.2454, 142.7563, 143.2671, 143.778, 144.2656, 144.7532, 145.264, 145.7517, 146.2625, 146.7733, 147.2842, 147.795, 148.3059, 148.8167, 149.3043, 149.8151, 150.326, 150.8368, 151.3477, 151.8585, 152.3693, 152.8802],
    downbeats_s: [0.2322, 2.2523, 4.2493, 6.2926, 8.3592, 10.4722, 12.5156, 14.5589, 16.5558, 18.5527, 20.5264, 22.5466, 24.5899, 26.6333, 28.6534, 30.6271, 32.6473, 34.6442, 36.734, 38.7309, 40.751, 42.7712, 44.7449, 46.8114, 48.8316, 50.8053, 52.8022, 54.8223, 56.8424, 58.8394, 60.8363, 62.8332, 64.8069, 66.8735, 68.94, 71.0298, 73.0732, 75.1398, 77.2296, 79.2729, 81.3395, 83.3829, 85.4494, 87.5392, 89.629, 91.4634, 93.53, 95.643, 97.6863, 99.6368, 101.5873, 103.561, 105.5811, 107.578, 109.5982, 111.5951, 113.5224, 115.6122, 117.6323, 119.6524, 121.6493, 123.7159, 125.8057, 127.7794, 129.7531, 131.7268, 133.7005, 135.7206, 137.7176, 139.7145, 141.7578, 143.778, 145.7517, 147.795, 149.8151, 151.8585],
  },
};

// 15x8 tactical dungeon-meadow grid; Start=[4,5], Chest=[11,5].
// Start has exactly 2 walkable neighbors: East [5,5] (closer, h=6) and North [4,4] (farther, h=8).
const FULL_MAP: readonly string[] = [
  'TT.=========..T',
  'T..=.#####.=..T',
  'T..=========..T',
  'T..=.#####T=..T',
  'T..#.#####T=*.T',
  'T..#====###==.T',
  'T..########~..T',
  'TT..*....~~~.TT',
];

const CROP_WEST_OFFSET: TileCell = [2, 1];
const CROP_EAST_OFFSET: TileCell = [4, 1];

function cropMap(map: readonly string[], [ox, oy]: TileCell, cols: number, rows: number): string[] {
  return map.slice(oy, oy + rows).map((row) => row.slice(ox, ox + cols));
}

function shiftCell([c, r]: TileCell, [ox, oy]: TileCell): TileCell {
  return [c - ox, r - oy];
}

const WEST_MAP = cropMap(FULL_MAP, CROP_WEST_OFFSET, 10, 7);
const EAST_MAP = cropMap(FULL_MAP, CROP_EAST_OFFSET, 10, 7);

const GRID_FULL: TileGrid = {x: 80, y: 120, pixel: 4};
const GRID_CLOSE: TileGrid = {x: 72, y: 72, pixel: 6};

const START_CELL: TileCell = [4, 5];
const CHEST_CELL: TileCell = [11, 5];

// Exact 13-step A* shortest path around the north wall corner
const OPTIMAL_PATH: readonly TileCell[] = [
  [4, 5], [4, 4], [4, 3], [4, 2], [5, 2], [6, 2], [7, 2],
  [8, 2], [9, 2], [10, 2], [11, 2], [11, 3], [11, 4], [11, 5],
];

// Longer 19-step upper detour across row 0 for B05 comparison
const DETOUR_PATH: readonly TileCell[] = [
  [3, 2], [3, 1], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0],
  [8, 0], [9, 0], [10, 0], [11, 0], [11, 1],
];

// Deterministic pixel art treasure chest (16x16 logical grid)
const CHEST_CLOSED = [
  '................',
  '................',
  '..oooooooooooo..',
  '.oGGGGGGGGGGGGoo',
  '.oGbbbbbbbbbbGo.',
  '.oGbbGGGGGGbbGo.',
  '.oGbbbbbbbbbbGo.',
  '.oooooooooooooo.',
  '.oGbbGGYYGGbbGo.',
  '.oGbbGGYYGGbbGo.',
  '.oGbbbbbbbbbbGo.',
  '.oGbbbbbbbbbbGo.',
  '.oGbbbbbbbbbbGo.',
  '..oooooooooooo..',
  '................',
  '................',
];

const CHEST_OPEN = [
  '..oooooooooooo..',
  '.oGbbbbbbbbbbGo.',
  '.oGGGGGGGGGGGGo.',
  '.oGYYYYYYYYYYGo.',
  '.oGYcYYYYYYcYGo.',
  '.oGYYYYYYYYYYGo.',
  '.oooooooooooooo.',
  '.oGbbGGYYGGbbGo.',
  '.oGbbbbbbbbbbGo.',
  '.oGbbbbbbbbbbGo.',
  '.oGbbbbbbbbbbGo.',
  '.oGbbbbbbbbbbGo.',
  '.oGbbbbbbbbbbGo.',
  '..oooooooooooo..',
  '................',
  '................',
];

const CHEST_INK: Record<string, string> = {
  o: PIXEL.shadow,
  G: PIXEL.gold,
  b: '#8c532c',
  Y: '#fff2a6',
  c: PIXEL.mana,
};

function PixelChest({grid, cell, open, highlight}: {grid: TileGrid; cell: TileCell; open: boolean; highlight?: boolean}) {
  const {frame} = useFilm();
  const [left, top] = tileOrigin(grid, cell);
  const size = tileSize(grid);
  const rows = open ? CHEST_OPEN : CHEST_CLOSED;
  const sparkle = Math.floor(stepFrame(frame - 1, 6) / 5) % 2 === 0;
  return (
    <svg
      aria-label="Treasure chest"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      style={{position: 'absolute', left, top, imageRendering: 'pixelated'}}
    >
      <rect x={2} y={13} width={12} height={2} fill={PIXEL.shadow} opacity={0.5} />
      {rows.flatMap((row, y) =>
        Array.from(row, (ch, x) =>
          CHEST_INK[ch] ? <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={CHEST_INK[ch]} /> : null
        )
      )}
      {(highlight || open) && sparkle && (
        <>
          <rect x={1} y={1} width={2} height={1} fill={PIXEL.gold} />
          <rect x={2} y={0} width={1} height={3} fill={PIXEL.parchment} />
          <rect x={13} y={2} width={2} height={1} fill={PIXEL.mana} />
          <rect x={14} y={1} width={1} height={3} fill={PIXEL.parchment} />
        </>
      )}
    </svg>
  );
}

// Crisp pixel arrow overlay for parent pointers or blocked markers (pure geometric SVG, no <text>)
function TileGlyph({
  grid,
  cell,
  kind,
  color,
  opacity = 1,
}: {
  grid: TileGrid;
  cell: TileCell;
  kind: 'up' | 'down' | 'left' | 'right' | 'cross' | 'ring';
  color: string;
  opacity?: number;
}) {
  const [left, top] = tileOrigin(grid, cell);
  const size = tileSize(grid);
  const paths: Record<typeof kind, string> = {
    right: 'M 4 8 h 8 M 9 5 l 3 3 l -3 3',
    left: 'M 12 8 h -8 M 7 5 l -3 3 l 3 3',
    up: 'M 8 12 v -8 M 5 7 l 3 -3 l 3 3',
    down: 'M 8 4 v 8 M 5 9 l 3 3 l 3 -3',
    cross: 'M 4 4 l 8 8 M 12 4 l -8 8',
    ring: 'M 2 2 h 12 v 12 h -12 z',
  };
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      style={{position: 'absolute', left, top, opacity, imageRendering: 'pixelated'}}
    >
      <path d={paths[kind]} stroke={color} strokeWidth={1.6} fill="none" />
    </svg>
  );
}

// Dashed Manhattan L-path line between two cells on the same pixel grid
function ManhattanLine({
  grid,
  from,
  to,
  color,
  progress,
}: {
  grid: TileGrid;
  from: TileCell;
  to: TileCell;
  color: string;
  progress: number;
}) {
  if (progress <= 0) return null;
  const size = tileSize(grid);
  const [x0, y0] = tileOrigin(grid, from);
  const [x1, y1] = tileOrigin(grid, to);
  const cx0 = x0 + size / 2;
  const cy0 = y0 + size / 2;
  const cx1 = x1 + size / 2;
  const cy1 = y1 + size / 2;
  const cornerX = cx1;
  const cornerY = cy0;
  const leg1 = Math.abs(cornerX - cx0);
  const leg2 = Math.abs(cy1 - cornerY);
  const total = Math.max(1, leg1 + leg2);
  const p = clamp01(progress);
  const drawn = total * p;
  const p1 = clamp01(drawn / Math.max(1, leg1));
  const p2 = leg2 > 0 ? clamp01((drawn - leg1) / leg2) : 0;
  const midX = cx0 + (cornerX - cx0) * p1;
  const endY = cornerY + (cy1 - cornerY) * p2;
  return (
    <svg
      aria-hidden
      width={1920}
      height={910}
      viewBox="0 0 1920 910"
      shapeRendering="crispEdges"
      style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}
    >
      <line x1={cx0} y1={cy0} x2={midX} y2={cornerY} stroke={color} strokeWidth={6} strokeDasharray="12 8" />
      {p2 > 0 && (
        <line x1={cornerX} y1={cornerY} x2={cx1} y2={endY} stroke={color} strokeWidth={6} strokeDasharray="12 8" />
      )}
      <rect x={cx0 - 6} y={cy0 - 6} width={12} height={12} fill={color} />
      {p >= 0.98 && <rect x={cx1 - 8} y={cy1 - 8} width={16} height={16} fill={color} />}
    </svg>
  );
}

const hudBoxStyle = {
  boxSizing: 'border-box',
  background: PIXEL.panel,
  border: `4px solid ${PIXEL.gold}`,
  boxShadow: `0 0 0 4px ${PIXEL.shadow}, inset 0 0 0 4px ${PIXEL.bevel}, 8px 8px 0 ${PIXEL.shadow}`,
  color: PIXEL.parchment,
  fontFamily: FONT_MONO,
  fontWeight: 700,
} as const;

interface DemoSchedule {
  b1: {from: number; to: number; cutFrame: number; chestMark: number; wallHit: number; reverseMark: number; mapMark: number};
  b2: {from: number; to: number; gridMark: number; wallMark: number; diagMark: number; startMark: number; eastMark: number; northMark: number};
  b3: {from: number; to: number; twoNumMark: number; gMark: number; hMark: number; sumMark: number; minMark: number};
  b4: {from: number; to: number; neighborMark: number; swapMark: number; traceMark: number; deadEndMark: number};
  b5: {from: number; to: number; goldMark: number; cornerMark: number; admissMark: number; excludeMark: number; victoryCut: number};
  dialogues: PixelDialogue[];
  items: PixelInventory[];
  b1WalkClose: SpriteWaypoint[];
  b1Hp: HpCue[];
  b2CuesClose: PathfinderCue[];
  b3CuesFull: PathfinderCue[];
  b4CuesFull: PathfinderCue[];
  b5WalkFull: SpriteWaypoint[];
  b5WalkClose: SpriteWaypoint[];
  b5Hp: HpCue[];
}

function buildSchedule(time: TimeHelper): DemoSchedule {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');

  const chestMark = time.mark('宝箱', {beatId: 'B01'});
  const wallHit = time.mark('冲到墙前', {beatId: 'B01'});
  const reverseMark = time.mark('反方向跑', {beatId: 'B01'});
  const mapMark = time.mark('一张地图', {beatId: 'B01'});
  const cutFrame = 152;

  const gridMark = time.mark('切成格子', {beatId: 'B02'});
  const wallMark = time.mark('石墙', {beatId: 'B02'});
  const diagMark = time.mark('斜角', {beatId: 'B02'});
  const startMark = time.mark('起点旁', {beatId: 'B02'});
  const eastMark = time.mark('往东', {beatId: 'B02'});
  const northMark = time.mark('往北', {beatId: 'B02'});

  const twoNumMark = time.mark('两个数', {beatId: 'B03'});
  const gMark = time.mark('已经走了几步', {beatId: 'B03'});
  const hMark = time.mark('假装没有墙', {beatId: 'B03'});
  const sumMark = time.mark('两个数相加', {beatId: 'B03'});
  const minMark = time.mark('总和最小', {beatId: 'B03'});

  const neighborMark = time.mark('邻居', {beatId: 'B04'});
  const swapMark = time.mark('来路换掉', {beatId: 'B04'});
  const traceMark = time.mark('沿来路往回追', {beatId: 'B04'});
  const deadEndMark = time.mark('岔路', {beatId: 'B04'});

  const goldMark = time.mark('金线', {beatId: 'B05'});
  const cornerMark = time.mark('绕过墙角', {beatId: 'B05'});
  const admissMark = time.mark('只会少算', {beatId: 'B05'});
  const excludeMark = time.mark('提前排除', {beatId: 'B05'});
  const victoryCut = 1386;

  // B01 close-up walk (shifted by CROP_WEST_OFFSET=[2,1]): [2,4] -> [5,4] hit wall -> reverse to [2,3]
  const b1WalkClose: SpriteWaypoint[] = [
    {frame: 1, cell: shiftCell([4, 5], CROP_WEST_OFFSET)},
    {frame: 30, cell: shiftCell([5, 5], CROP_WEST_OFFSET)},
    {frame: 58, cell: shiftCell([6, 5], CROP_WEST_OFFSET)},
    {frame: wallHit, cell: shiftCell([7, 5], CROP_WEST_OFFSET)},
    {frame: reverseMark - 10, cell: shiftCell([7, 5], CROP_WEST_OFFSET)},
    {frame: reverseMark + 8, cell: shiftCell([5, 5], CROP_WEST_OFFSET)},
    {frame: reverseMark + 22, cell: shiftCell([4, 5], CROP_WEST_OFFSET)},
    {frame: cutFrame - 1, cell: shiftCell([4, 4], CROP_WEST_OFFSET)},
  ];

  const b1Hp: HpCue[] = [
    {frame: 1, value: 1},
    {frame: wallHit, value: 0.75, effect: 'damage'},
  ];

  // B02 close-up candidates around Start [4,5] -> East [5,5] & North [4,4]
  const b2CuesClose: PathfinderCue[] = [
    {frame: startMark, cell: shiftCell([5, 5], CROP_WEST_OFFSET), state: 'open'},
    {frame: startMark + 12, cell: shiftCell([4, 4], CROP_WEST_OFFSET), state: 'open'},
    {frame: eastMark, cell: shiftCell([5, 5], CROP_WEST_OFFSET), state: 'path'},
    {frame: northMark, cell: shiftCell([5, 5], CROP_WEST_OFFSET), state: 'open'},
    {frame: northMark, cell: shiftCell([4, 4], CROP_WEST_OFFSET), state: 'path'},
  ];

  // B03 full map: evaluate dead-end East branch vs North [4,4]
  const b3CuesFull: PathfinderCue[] = [
    {frame: b3.from + 10, cell: [4, 5], state: 'closed'},
    {frame: twoNumMark, cell: [5, 5], state: 'open'},
    {frame: twoNumMark + 8, cell: [4, 4], state: 'open'},
    {frame: gMark, cell: [5, 5], state: 'closed'},
    {frame: gMark + 10, cell: [6, 5], state: 'open'},
    {frame: gMark + 22, cell: [6, 5], state: 'closed'},
    {frame: hMark, cell: [7, 5], state: 'open'},
    {frame: sumMark, cell: [7, 5], state: 'closed'},
    {frame: minMark, cell: [4, 4], state: 'path'},
  ];

  // B04 full map: step-by-step A* expansion wave + backtrack to Start
  const expansionCells: readonly TileCell[] = [
    [4, 4], [4, 3], [3, 3], [4, 2], [3, 2], [5, 2], [3, 1],
    [6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [11, 2], [11, 1],
    [11, 3], [11, 4], [11, 5],
  ];
  const b4CuesFull: PathfinderCue[] = [
    {frame: b4.from, cell: [4, 5], state: 'closed'},
    {frame: b4.from, cell: [5, 5], state: 'closed'},
    {frame: b4.from, cell: [6, 5], state: 'closed'},
    {frame: b4.from, cell: [7, 5], state: 'closed'},
    {frame: b4.from + 6, cell: [4, 4], state: 'open'},
    ...expansionCells.flatMap((cell, idx): PathfinderCue[] => {
      const openF = b4.from + 14 + idx * 10;
      const closeF = openF + 14;
      const out: PathfinderCue[] = [{frame: openF, cell, state: 'open'}];
      if (closeF < traceMark) out.push({frame: closeF, cell, state: 'closed'});
      return out;
    }),
    // Backtrack golden path from Chest [11,5] back to Start [4,5]
    ...[...OPTIMAL_PATH].reverse().map(
      (cell, idx): PathfinderCue => ({frame: traceMark + idx * 4, cell, state: 'path'})
    ),
  ];

  // B05 walk along the 13-step golden path on full map (f1154..1385), then arrive at Chest in close-up (f1386..1518)
  const b5WalkFull: SpriteWaypoint[] = OPTIMAL_PATH.slice(0, -1).map((cell, idx) => ({
    frame: b5.from + 8 + idx * 17,
    cell,
  }));

  const b5WalkClose: SpriteWaypoint[] = [
    {frame: victoryCut, cell: shiftCell([11, 3], CROP_EAST_OFFSET)},
    {frame: victoryCut + 22, cell: shiftCell([11, 4], CROP_EAST_OFFSET)},
    {frame: victoryCut + 46, cell: shiftCell([11, 5], CROP_EAST_OFFSET)},
    {frame: b5.to, cell: shiftCell([11, 5], CROP_EAST_OFFSET)},
  ];

  const b5Hp: HpCue[] = [
    {frame: b5.from, value: 0.75},
    {frame: victoryCut + 46, value: 1, effect: 'levelup'},
  ];

  // Registered dialogue boxes & inventory cards (every box inside [20, 20, 1900, 890], fontSize=48)
  const dialogues: PixelDialogue[] = [
    {id: 'b1-dlg', text: '撞墙后为何反向跑', x: 80, y: 780, width: 580, size: 48, startFrame: 124, typeEndFrame: 130, endFrame: b1.to - 4},
    {id: 'b2-dlg', text: '东近6格 北远8格', x: 72, y: 780, width: 580, size: 48, startFrame: startMark, typeEndFrame: startMark + 6, endFrame: b2.to - 4},
    {id: 'b3-dlg', text: 'f=g+h 选最小格', x: 80, y: 780, width: 580, size: 48, startFrame: twoNumMark, typeEndFrame: twoNumMark + 6, endFrame: b3.to - 4},
    {id: 'b4-dlg', text: '回溯拼出13步金路', x: 80, y: 780, width: 580, size: 48, startFrame: traceMark - 24, typeEndFrame: traceMark - 18, endFrame: b4.to - 4},
    {id: 'b5-dlg', text: '13步最短路达成', x: 72, y: 780, width: 560, size: 48, startFrame: victoryCut, typeEndFrame: victoryCut + 6, endFrame: b5.to},
  ];

  const items: PixelInventory[] = [
    {id: 'b1-item', text: '训练场战术图', icon: 'compass', x: 1120, y: 780, width: 680, size: 48, startFrame: 164, endFrame: b1.to - 4},
    {id: 'b2-item', text: '四向等距步法', icon: 'key', x: 1120, y: 780, width: 680, size: 48, startFrame: gridMark, endFrame: b2.to - 4},
    {id: 'b3-item', text: '无墙曼哈顿估距', icon: 'compass', x: 1120, y: 780, width: 680, size: 48, startFrame: hMark, endFrame: b3.to - 4},
    {id: 'b4-item', text: '更省步就换来路', icon: 'potion', x: 1120, y: 780, width: 680, size: 48, startFrame: neighborMark, endFrame: b4.to - 4},
    {id: 'b5-item', text: '估距绝不多算', icon: 'key', x: 1120, y: 780, width: 680, size: 48, startFrame: admissMark, endFrame: b5.to},
  ];

  return {
    b1: {from: b1.from, to: b1.to, cutFrame, chestMark, wallHit, reverseMark, mapMark},
    b2: {from: b2.from, to: b2.to, gridMark, wallMark, diagMark, startMark, eastMark, northMark},
    b3: {from: b3.from, to: b3.to, twoNumMark, gMark, hMark, sumMark, minMark},
    b4: {from: b4.from, to: b4.to, neighborMark, swapMark, traceMark, deadEndMark},
    b5: {from: b5.from, to: b5.to, goldMark, cornerMark, admissMark, excludeMark, victoryCut},
    dialogues,
    items,
    b1WalkClose,
    b1Hp,
    b2CuesClose,
    b3CuesFull,
    b4CuesFull,
    b5WalkFull,
    b5WalkClose,
    b5Hp,
  };
}

function buildManifest({time, manifest}: BuildManifestContext) {
  const s = buildSchedule(time);
  manifest.shotStarts(s.b1.cutFrame, s.b5.victoryCut);
  for (const dlg of s.dialogues) emitPixelTextEvents(manifest, dlg);
  for (const item of s.items) emitPixelTextEvents(manifest, item);
  // Crisp key footstep accents for opening sprint, pivot, corner turn, and finale approach
  const walkStepFrames = [
    14, 48, // B01 sprint to wall
    s.b1.reverseMark + 8, // B01 reverse north
    s.b5.from + 14, s.b5.from + 76, s.b5.from + 146, // B05 golden march
  ];
  for (const f of walkStepFrames) manifest.event({type: 'chip_step', frame: f, gain: 0.28});
  emitPixelWalkEvents(manifest, s.b5WalkClose, s.b5.victoryCut + 46);
  emitHpStatEvents(manifest, s.b1Hp, s.b1.to);
  emitPathfinderEvents(manifest, s.b2CuesClose, s.b2.to);
  emitPathfinderEvents(manifest, s.b3CuesFull, s.b3.to);
  emitPathfinderEvents(manifest, s.b4CuesFull, s.b4.to);
  emitHpStatEvents(manifest, s.b5Hp, s.b5.to);

  // Additional intentional key action confirms (map reveal + parent swap)
  manifest.event({type: 'chip_confirm', frame: s.b1.cutFrame, gain: 0.42});
  manifest.event({type: 'chip_confirm', frame: s.b4.swapMark, gain: 0.44});
}

function HudBarRow({
  label,
  value,
  max,
  color,
  stepClock = 0,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  stepClock?: number;
}) {
  const pulseOn = stepClock % 2 === 0;
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 16, marginBottom: 18}}>
      <div style={{width: 176, fontSize: 32, color: PIXEL.parchment, fontWeight: 700}}>{label}</div>
      <div
        style={{
          flex: 1,
          height: 34,
          background: PIXEL.shadow,
          border: `3px solid ${PIXEL.stoneLight}`,
          padding: 4,
          display: 'flex',
          gap: 4,
          boxSizing: 'border-box',
        }}
      >
        {Array.from({length: max}, (_, i) => {
          const filled = i < value;
          const scan = filled && (i === value - 1 ? pulseOn : (i + stepClock) % 4 === 0);
          return (
            <div
              key={i}
              style={{
                flex: 1,
                background: scan ? PIXEL.parchment : filled ? color : PIXEL.stoneDark,
                borderTop: `3px solid ${filled ? 'rgba(255,255,255,0.34)' : PIXEL.panel}`,
              }}
            />
          );
        })}
      </div>
      <div style={{width: 72, textAlign: 'right', fontSize: 34, fontWeight: 700, color}}>{value}</div>
    </div>
  );
}

const PixelRpgDemoScene: React.FC = () => {
  const {frame, time, width, height, safeBottom} = useFilm();
  const s = buildSchedule(time);
  const portrait = height > width;
  const stageScale = portrait ? width / 1920 : 1;
  const stageTop = portrait ? Math.round((safeBottom - 910 * stageScale) / 2) : 0;

  const inB1Close = frame >= s.b1.from && frame < s.b1.cutFrame;
  const inB1Wide = frame >= s.b1.cutFrame && frame <= s.b1.to;
  const inB2 = frame >= s.b2.from && frame <= s.b2.to;
  const inB3 = frame >= s.b3.from && frame <= s.b3.to;
  const inB4 = frame >= s.b4.from && frame <= s.b4.to;
  const inB5Full = frame >= s.b5.from && frame < s.b5.victoryCut;
  const inB5Close = frame >= s.b5.victoryCut && frame <= s.b5.to;

  const activeMap = inB1Close || inB2 ? WEST_MAP : inB5Close ? EAST_MAP : FULL_MAP;
  // Integer tile-snapped camera follow micro-offset during hero movement/overview
  const camFollowX = inB1Close || inB2
    ? snapPixel(Math.round(Math.sin(Math.floor(stepFrame(frame - 1, 6) / 10) * 0.6) * 6), 6)
    : inB5Close
      ? snapPixel(-Math.min(24, Math.floor((frame - s.b5.victoryCut) / 22) * 6), 6)
      : snapPixel(Math.round(Math.sin(Math.floor(stepFrame(frame - 1, 4) / 8) * 0.5) * 4), 4);
  const slamShakeActive = inB1Close && frame >= s.b1.wallHit && frame < s.b1.wallHit + 8;
  const slamShakeX = slamShakeActive ? snapPixel(((frame - s.b1.wallHit) % 2 === 0 ? 1 : -1) * 6 * Math.exp(-(frame - s.b1.wallHit) * 0.25), 6) : 0;
  const slamShakeY = slamShakeActive ? snapPixel(((frame - s.b1.wallHit) % 2 === 0 ? -1 : 1) * 6 * Math.exp(-(frame - s.b1.wallHit) * 0.35), 6) : 0;
  const baseGrid = inB1Close || inB2 || inB5Close ? GRID_CLOSE : GRID_FULL;
  const activeGrid: TileGrid = {...baseGrid, x: baseGrid.x + camFollowX + slamShakeX, y: baseGrid.y + slamShakeY};
  const activeOffset: TileCell = inB1Close || inB2 ? CROP_WEST_OFFSET : inB5Close ? CROP_EAST_OFFSET : [0, 0];
  const chestLocal = shiftCell(CHEST_CELL, activeOffset);

  const pulseStep = Math.floor(stepFrame(frame - 1, 6) / 5) % 2;
  const hudTick = Math.floor(stepFrame(frame - 1, 4) / 7.5);

  // B04 dynamic count of explored cells
  const b4Explored = s.b4CuesFull.filter((c) => c.frame <= frame && c.state === 'closed').length;
  const b4OpenCount = s.b4CuesFull.filter((c) => c.frame <= frame && c.state === 'open').length;

  // B05 hero progress index along optimal path
  const b5StepIdx = Math.min(
    OPTIMAL_PATH.length - 1,
    Math.max(0, Math.floor((frame - (s.b5.from + 8)) / 17))
  );

  const chestOpen = inB5Close && frame >= s.b5.victoryCut + 46;

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', background: PIXEL.dungeon}}>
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
      <PixelTileStage grid={activeGrid} map={activeMap}>
        {/* Subtle integer-aligned grid coordinate lines during B02 & B03 */}
        {(inB2 && frame >= s.b2.gridMark) && (
          <svg
            aria-hidden
            width={WEST_MAP[0].length * tileSize(GRID_CLOSE)}
            height={WEST_MAP.length * tileSize(GRID_CLOSE)}
            viewBox={`0 0 ${WEST_MAP[0].length * 16} ${WEST_MAP.length * 16}`}
            shapeRendering="crispEdges"
            style={{
              position: 'absolute',
              left: snapPixel(GRID_CLOSE.x, 6),
              top: snapPixel(GRID_CLOSE.y, 6),
              pointerEvents: 'none',
            }}
          >
            {Array.from({length: WEST_MAP[0].length + 1}, (_, c) => (
              <line key={`v${c}`} x1={c * 16} y1={0} x2={c * 16} y2={WEST_MAP.length * 16} stroke={PIXEL.mana} strokeWidth={0.4} opacity={0.45} />
            ))}
            {Array.from({length: WEST_MAP.length + 1}, (_, r) => (
              <line key={`h${r}`} x1={0} y1={r * 16} x2={WEST_MAP[0].length * 16} y2={r * 16} stroke={PIXEL.mana} strokeWidth={0.4} opacity={0.45} />
            ))}
          </svg>
        )}

        {/* Treasure Chest on map */}
        <PixelChest
          grid={activeGrid}
          cell={chestLocal}
          open={chestOpen}
          highlight={frame >= s.b1.chestMark && (inB1Close || inB1Wide || inB4 || inB5Full || inB5Close)}
        />

        {/* B01 close-up: Hero slams wall then pivots north */}
        {inB1Close && (
          <>
            <PixelSpriteActor grid={activeGrid} waypoints={s.b1WalkClose} endFrame={s.b1.cutFrame - 1} hitFrames={[s.b1.wallHit]} />
            {frame >= s.b1.wallHit && frame < s.b1.reverseMark && (
              <TileGlyph
                grid={activeGrid}
                cell={shiftCell([8, 5], CROP_WEST_OFFSET)}
                kind="cross"
                color={pulseStep === 0 ? PIXEL.hp : PIXEL.gold}
              />
            )}
            {frame >= s.b1.reverseMark && (
              <TileGlyph
                grid={activeGrid}
                cell={shiftCell([4, 4], CROP_WEST_OFFSET)}
                kind="up"
                color={PIXEL.mana}
              />
            )}
            <HpStatBar x={1120} y={108} width={680} segments={8} cues={s.b1Hp} endFrame={s.b1.cutFrame - 1} />
          </>
        )}

        {/* B01 wide overview: show full dungeon layout and pulsing candidate detour */}
        {inB1Wide && (
          <>
            <PixelSpriteActor
              grid={activeGrid}
              waypoints={[{frame: s.b1.cutFrame, cell: [4, 4]}, {frame: s.b1.to, cell: [4, 4]}]}
              endFrame={s.b1.to}
            />
            {OPTIMAL_PATH.slice(1, 1 + Math.floor(seg(frame, s.b1.cutFrame + 14, s.b1.to - 10) * (OPTIMAL_PATH.length - 1))).map(
              (cell, i) => (
                <TileGlyph
                  key={`b1p-${i}`}
                  grid={activeGrid}
                  cell={cell}
                  kind="ring"
                  color={i % 2 === pulseStep ? PIXEL.mana : PIXEL.gold}
                  opacity={0.75}
                />
              )
            )}
            <HpStatBar x={1120} y={108} width={680} segments={8} cues={s.b1Hp} endFrame={s.b1.to} />
          </>
        )}

        {/* B02 close-up: 4-way rules, blocked stone/diagonal, East vs North distance */}
        {inB2 && (
          <>
            <TilePathfinderOverlay grid={activeGrid} cues={s.b2CuesClose} endFrame={s.b2.to} />
            <PixelSpriteActor
              grid={activeGrid}
              waypoints={[{frame: s.b2.from, cell: shiftCell(START_CELL, CROP_WEST_OFFSET)}, {frame: s.b2.to, cell: shiftCell(START_CELL, CROP_WEST_OFFSET)}]}
              endFrame={s.b2.to}
            />
            {frame >= s.b2.wallMark && (
              <>
                <TileGlyph grid={activeGrid} cell={shiftCell([3, 5], CROP_WEST_OFFSET)} kind="cross" color={PIXEL.hp} />
                <TileGlyph grid={activeGrid} cell={shiftCell([4, 6], CROP_WEST_OFFSET)} kind="cross" color={PIXEL.hp} />
                <TileGlyph grid={activeGrid} cell={shiftCell([5, 4], CROP_WEST_OFFSET)} kind="cross" color={PIXEL.hp} />
              </>
            )}
            {frame >= s.b2.diagMark && (
              <TileGlyph
                grid={activeGrid}
                cell={shiftCell([3, 4], CROP_WEST_OFFSET)}
                kind="cross"
                color={pulseStep === 0 ? PIXEL.hp : PIXEL.parchment}
              />
            )}
            {frame >= s.b2.eastMark && (
              <ManhattanLine
                grid={activeGrid}
                from={shiftCell([5, 5], CROP_WEST_OFFSET)}
                to={chestLocal}
                color={PIXEL.gold}
                progress={seg(frame, s.b2.eastMark, s.b2.eastMark + 24)}
              />
            )}
            {frame >= s.b2.northMark && (
              <ManhattanLine
                grid={activeGrid}
                from={shiftCell([4, 4], CROP_WEST_OFFSET)}
                to={chestLocal}
                color={PIXEL.mana}
                progress={seg(frame, s.b2.northMark, s.b2.northMark + 24)}
              />
            )}
          </>
        )}

        {/* B03 full map: g-cost vs Manhattan h-cost through the wall */}
        {inB3 && (
          <>
            {/* 16-bit integer-aligned tactical radar sweep scanning columns */}
            {(() => {
              const col = Math.floor(stepFrame(frame - s.b3.from, 6) / 5) % FULL_MAP[0].length;
              const ts = tileSize(GRID_FULL);
              return (
                <div
                  aria-hidden
                  style={{
                    position: 'absolute',
                    left: snapPixel(GRID_FULL.x + col * ts, 4),
                    top: snapPixel(GRID_FULL.y, 4),
                    width: ts * 2,
                    height: FULL_MAP.length * ts,
                    background: 'rgba(56, 217, 245, 0.22)',
                    borderLeft: `4px solid ${PIXEL.mana}`,
                    pointerEvents: 'none',
                  }}
                />
              );
            })()}
            <TilePathfinderOverlay grid={activeGrid} cues={s.b3CuesFull} endFrame={s.b3.to} />
            <PixelSpriteActor
              grid={activeGrid}
              waypoints={[{frame: s.b3.from, cell: START_CELL}, {frame: s.b3.to, cell: START_CELL}]}
              endFrame={s.b3.to}
            />
            {frame >= s.b3.hMark && (
              <ManhattanLine
                grid={activeGrid}
                from={[4, 4]}
                to={CHEST_CELL}
                color={PIXEL.mana}
                progress={seg(frame, s.b3.hMark, s.b3.hMark + 26)}
              />
            )}
            {frame >= s.b3.minMark && (
              <TileGlyph
                grid={activeGrid}
                cell={[4, 4]}
                kind="ring"
                color={pulseStep === 0 ? PIXEL.gold : PIXEL.parchment}
              />
            )}
          </>
        )}

        {/* B04 full map: live A* wave expansion, parent replacement, and golden backtrack */}
        {inB4 && (
          <>
            {(() => {
              const col = Math.floor(stepFrame(frame - s.b4.from, 6) / 5) % FULL_MAP[0].length;
              const ts = tileSize(GRID_FULL);
              return (
                <div
                  aria-hidden
                  style={{
                    position: 'absolute',
                    left: snapPixel(GRID_FULL.x + col * ts, 4),
                    top: snapPixel(GRID_FULL.y, 4),
                    width: ts * 2,
                    height: FULL_MAP.length * ts,
                    background: frame >= s.b4.traceMark ? 'rgba(245, 196, 81, 0.24)' : 'rgba(56, 217, 245, 0.20)',
                    borderLeft: `4px solid ${frame >= s.b4.traceMark ? PIXEL.gold : PIXEL.mana}`,
                    pointerEvents: 'none',
                  }}
                />
              );
            })()}
            <TilePathfinderOverlay grid={activeGrid} cues={s.b4CuesFull} endFrame={s.b4.to} />
            <PixelSpriteActor
              grid={activeGrid}
              waypoints={[{frame: s.b4.from, cell: START_CELL}, {frame: s.b4.to, cell: START_CELL}]}
              endFrame={s.b4.to}
            />
            {frame >= s.b4.swapMark && frame < s.b4.traceMark && (
              <TileGlyph
                grid={activeGrid}
                cell={[5, 2]}
                kind="left"
                color={pulseStep === 0 ? PIXEL.gold : PIXEL.mana}
              />
            )}
            {frame >= s.b4.deadEndMark &&
              ([[5, 5], [6, 5], [7, 5], [3, 2], [3, 1]] as TileCell[]).map((cell, i) => (
                <TileGlyph key={`dead-${i}`} grid={activeGrid} cell={cell} kind="cross" color={PIXEL.hp} opacity={0.8} />
              ))}
          </>
        )}

        {/* B05 full map: Hero marches golden path while longer detour stays outlined */}
        {inB5Full && (
          <>
            <TilePathfinderOverlay
              grid={activeGrid}
              cues={OPTIMAL_PATH.map((cell) => ({frame: s.b5.from, cell, state: 'path'}))}
              endFrame={s.b5.victoryCut - 1}
            />
            {DETOUR_PATH.map((cell, i) => (
              <TileGlyph
                key={`det-${i}`}
                grid={activeGrid}
                cell={cell}
                kind="ring"
                color={PIXEL.hp}
                opacity={frame >= s.b5.admissMark ? 0.72 : 0.35}
              />
            ))}
            <PixelSpriteActor grid={activeGrid} waypoints={s.b5WalkFull} endFrame={s.b5.victoryCut - 1} />
            <HpStatBar x={1120} y={108} width={680} segments={8} cues={s.b5Hp} endFrame={s.b5.victoryCut - 1} />
          </>
        )}

        {/* B05 victory close-up: Hero arrives at Chest, lid opens, Level Up flash + rising pixel coins */}
        {inB5Close && (
          <>
            <TilePathfinderOverlay
              grid={activeGrid}
              cues={OPTIMAL_PATH.slice(8).map((cell) => ({
                frame: s.b5.victoryCut,
                cell: shiftCell(cell, CROP_EAST_OFFSET),
                state: 'path',
              }))}
              endFrame={s.b5.to}
            />
            <PixelSpriteActor grid={activeGrid} waypoints={s.b5WalkClose} endFrame={s.b5.to} />
            {chestOpen &&
              OPTIMAL_PATH.slice(8).map((cell, i) => (
                <TileGlyph
                  key={`vic-beacon-${i}`}
                  grid={activeGrid}
                  cell={shiftCell(cell, CROP_EAST_OFFSET)}
                  kind="ring"
                  color={(i + hudTick) % 2 === 0 ? PIXEL.parchment : PIXEL.gold}
                  opacity={(i + hudTick) % 3 === 0 ? 0.92 : 0.45}
                />
              ))}
            {chestOpen &&
              ([-3, -2, -1, 0, 1, 2, 3] as const).map((dx, i) => {
                const age = (Math.floor(stepFrame(frame - (s.b5.victoryCut + 46), 6) / 5) * 5 + i * 6) % 42;
                const [cx, cy] = tileOrigin(GRID_CLOSE, chestLocal);
                const px = snapPixel(cx + 36 + dx * 36, 6);
                const py = snapPixel(cy - 18 - age * 5, 6);
                return (
                  <div
                    key={i}
                    aria-hidden
                    style={{
                      position: 'absolute',
                      left: px,
                      top: py,
                      width: 24,
                      height: 24,
                      background: (i + hudTick) % 2 === 0 ? PIXEL.gold : PIXEL.mana,
                      border: `3px solid ${PIXEL.parchment}`,
                      boxShadow: `4px 4px 0 ${PIXEL.shadow}`,
                    }}
                  />
                );
              })}
            <HpStatBar x={1120} y={108} width={680} segments={8} cues={s.b5Hp} endFrame={s.b5.to} />
          </>
        )}

        {/* Right-hand Tactical RPG Inspector Panel (expands to fill lower-right composition & readable >=30px text) */}
        <div
          style={{
            ...hudBoxStyle,
            position: 'absolute',
            left: 1120,
            top: inB1Close || inB1Wide || inB5Full || inB5Close ? 176 : 96,
            width: 680,
            minHeight: inB1Close || inB1Wide || inB5Full || inB5Close ? 556 : 636,
            padding: '28px 30px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
          }}
        >
          {(inB1Close || inB1Wide) && (
            <>
              <div style={{fontSize: 36, color: PIXEL.gold, marginBottom: 18}}>
                {inB1Close ? '▸ STATUS // 撞墙警报' : '▸ MAP // 全局地形展开'}
              </div>
              <HudBarRow label="直冲距离" value={inB1Close ? Math.min(3, Math.floor(frame / 28) + 1) : 3} max={8} color={PIXEL.hp} stepClock={hudTick} />
              <HudBarRow label="绕行探索" value={inB1Wide ? Math.min(8, Math.floor((frame - s.b1.cutFrame) / 18) + 2) : 1} max={8} color={PIXEL.mana} stepClock={hudTick} />
              <div style={{marginTop: 18, paddingTop: 16, borderTop: `3px solid ${PIXEL.stone}`, fontSize: 32, color: PIXEL.parchment, lineHeight: 1.55}}>
                {inB1Close
                  ? '东侧石墙封死直路，NPC 主动调头向北'
                  : '15x8 迷宫格阵：起点 [4,5] → 宝箱 [11,5]'}
              </div>
            </>
          )}

          {inB2 && (
            <>
              <div style={{fontSize: 36, color: PIXEL.gold, marginBottom: 18}}>▸ RULE // 四向移动规则</div>
              <HudBarRow label="往东 [5,5]" value={frame >= s.b2.eastMark ? 6 : 0} max={10} color={PIXEL.gold} stepClock={hudTick} />
              <HudBarRow label="往北 [4,4]" value={frame >= s.b2.northMark ? 8 : 0} max={10} color={PIXEL.mana} stepClock={hudTick} />
              <div style={{display: 'flex', gap: 16, marginTop: 18}}>
                <div style={{flex: 1, background: PIXEL.shadow, border: `3px solid ${PIXEL.hp}`, padding: '14px 18px', fontSize: 30, color: PIXEL.hp}}>
                  石墙 # 禁行
                </div>
                <div style={{flex: 1, background: PIXEL.shadow, border: `3px solid ${PIXEL.hp}`, padding: '14px 18px', fontSize: 30, color: PIXEL.hp}}>
                  斜角 ✕ 禁抄
                </div>
              </div>
              <div style={{marginTop: 18, fontSize: 32, color: PIXEL.parchment}}>
                相邻候选：东近 6 格 · 北远 8 格
              </div>
            </>
          )}

          {inB3 && (
            <>
              <div style={{fontSize: 36, color: PIXEL.gold, marginBottom: 18}}>▸ SCORE // f(n) = g(n) + h(n)</div>
              <HudBarRow label="已走 g" value={frame >= s.b3.gMark ? 3 : 1} max={10} color={PIXEL.mana} stepClock={hudTick} />
              <HudBarRow label="估距 h" value={frame >= s.b3.hMark ? 8 : 6} max={10} color={PIXEL.gold} stepClock={hudTick} />
              <div style={{marginTop: 16, display: 'flex', gap: 16}}>
                <div
                  style={{
                    flex: 1,
                    background: PIXEL.shadow,
                    border: `3px solid ${frame >= s.b3.sumMark ? PIXEL.hp : PIXEL.stoneLight}`,
                    padding: '16px 18px',
                    fontSize: 30,
                  }}
                >
                  <div style={{color: PIXEL.hp}}>东路死胡同</div>
                  <div style={{marginTop: 8, color: PIXEL.parchment}}>g=3 h=4 墙堵</div>
                </div>
                <div
                  style={{
                    flex: 1,
                    background: PIXEL.shadow,
                    border: `3px solid ${frame >= s.b3.minMark ? PIXEL.gold : PIXEL.mana}`,
                    padding: '16px 18px',
                    fontSize: 30,
                  }}
                >
                  <div style={{color: PIXEL.gold}}>北路 [4,4] ★</div>
                  <div style={{marginTop: 8, color: PIXEL.parchment}}>1 + 8 = 9 优先</div>
                </div>
              </div>
            </>
          )}

          {inB4 && (
            <>
              <div style={{fontSize: 36, color: PIXEL.gold, marginBottom: 18}}>▸ SEARCH // 展开与回溯</div>
              <HudBarRow label="已查闭集" value={Math.min(12, Math.round(b4Explored * 0.7))} max={12} color="#9d8fca" stepClock={hudTick} />
              <HudBarRow label="待查开集" value={Math.min(12, Math.max(1, b4OpenCount - b4Explored + 3))} max={12} color={PIXEL.mana} stepClock={hudTick} />
              <div style={{marginTop: 16, display: 'flex', gap: 12}}>
                <div style={{flex: 1, background: PIXEL.shadow, border: `3px solid ${PIXEL.mana}`, padding: '12px 14px', fontSize: 30, color: PIXEL.mana}}>
                  青 待查
                </div>
                <div style={{flex: 1, background: PIXEL.shadow, border: '3px solid #9d8fca', padding: '12px 14px', fontSize: 30, color: '#c4b5fd'}}>
                  紫 已查
                </div>
                <div style={{flex: 1, background: PIXEL.shadow, border: `3px solid ${PIXEL.gold}`, padding: '12px 14px', fontSize: 30, color: PIXEL.gold}}>
                  金 最短
                </div>
              </div>
              <div style={{marginTop: 16, fontSize: 30, color: PIXEL.parchment}}>
                {frame >= s.b4.traceMark
                  ? '抵达宝箱：沿父指针反追 13 步'
                  : frame >= s.b4.swapMark
                    ? '发现更省步路：刷新 [5,2] 指针'
                    : '按最小 f 依次展开邻居节点'}
              </div>
            </>
          )}

          {(inB5Full || inB5Close) && (
            <>
              <div
                style={{
                  fontSize: 36,
                  color: chestOpen && pulseStep === 0 ? PIXEL.parchment : PIXEL.gold,
                  background: chestOpen && pulseStep === 1 ? 'rgba(245, 196, 81, 0.14)' : 'transparent',
                  padding: '6px 10px',
                  borderLeft: `6px solid ${chestOpen && pulseStep === 0 ? PIXEL.mana : PIXEL.gold}`,
                  marginBottom: 14,
                }}
              >
                {chestOpen ? '★ CLEAR // 最短路验证 ★' : '▸ PROOF // 可采纳启发'}
              </div>
              <HudBarRow label="金线最优" value={inB5Close ? 13 : Math.min(13, b5StepIdx + 1)} max={20} color={PIXEL.gold} stepClock={hudTick} />
              <HudBarRow label="北侧绕远" value={19} max={20} color={PIXEL.hp} stepClock={hudTick} />
              <div
                style={{
                  marginTop: 18,
                  padding: '14px 16px',
                  background: chestOpen ? (pulseStep === 0 ? 'rgba(56, 217, 245, 0.14)' : 'rgba(245, 196, 81, 0.14)') : 'transparent',
                  borderTop: `3px solid ${PIXEL.stone}`,
                  borderBottom: chestOpen ? `3px solid ${pulseStep === 0 ? PIXEL.mana : PIXEL.gold}` : 'none',
                  fontSize: 32,
                  color: PIXEL.parchment,
                  lineHeight: 1.55,
                }}
              >
                {chestOpen
                  ? 'h(n) ≤ 真实距离 → 永不误删最短路'
                  : '看似向北反跑，实为绕角最短 13 步'}
              </div>
            </>
          )}

          {/* Persistent tactical footer bar inside panel filling lower-right void cleanly */}
          <div style={{marginTop: 'auto', paddingTop: 14, borderTop: `3px dashed ${PIXEL.stoneLight}`, display: 'flex', justifyContent: 'space-between', fontSize: 30, color: PIXEL.mana}}>
            <span>{pulseStep === 0 ? '■ SCAN_ACTIVE' : '□ SCAN_ACTIVE'}</span>
            <span style={{color: PIXEL.gold}}>GOAL [11,5]</span>
          </div>
        </div>

        {/* Registered RPG Dialogue Boxes & Inventory Cards */}
        {s.dialogues.map((dlg) => (
          <RpgDialogueBox key={dlg.id} {...dlg} />
        ))}
        {s.items.map((item) => (
          <PixelInventoryCard key={item.id} {...item} />
        ))}
      </PixelTileStage>
      </div>
      <PixelSubtitles emphasis={['宝箱', 'A星', '总和最小', '金线', '少走弯路']} />
    </div>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'pixel-rpg',
  slug: 'demo-pixel-rpg',
  defaultAudioSrc: 'demo-audio/pixel-rpg.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: PixelRpgDemoScene,
});
