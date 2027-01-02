import React, {useMemo} from 'react';
import {Path, Shape, type Vector3Tuple} from 'three';
import {
  EASE,
  FONT_MONO,
  clamp01,
  defineFilm,
  fbm1,
  seg,
  SPRING,
  springTo,
  useFilm,
  type BuildManifestContext,
  type ScriptJson,
  type Timeline,
  type TimeHelper,
} from '../../core';
import {orbitPosition} from '../../core/three';
import {
  ANATOMY,
  AnatomyLeaderCallout,
  AnatomySubtitles,
  AnatomyThreeStage,
  BreguetHairspring,
  ContactAoDisc,
  CutawayHousing,
  ExplodedAssembly,
  HorologicalMainplate,
  MACHINED,
  MachinedGear,
  RubyJewelChaton,
  VernierCaliperBar,
  XrayHighlightPart,
  emitAnatomyTextEvents,
  emitAssemblyEvents,
  emitXrayEvents,
  evalEscapementContact,
  projectAnatomyPosePoint,
  type AnatomyCamera,
  type AnatomyCameraPose,
  type AssemblyTravel,
  type CaliperLabel,
  type LeaderLabel,
  type XrayTiming,
} from '../../styles/anatomy';
import {actionAt} from '../../core/narrative/action';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "机械手表的擒纵机构：每秒滴答八次如何锁住发条能量",
  "title": "擒纵轮如何锁住时间",
  "mood": "tech",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "从一声滴答切近锁止接触面",
      "sourceIds": [],
      "visual": "暗台上指针跳动，切入摆轮下的齿尖，红宝石锁面在滴答声后稳稳挡住擒纵轮。",
      "narration": [
        "机械表里有一只齿轮，一秒被拦八次。",
        "每回拦住它的，是指甲尖大小的叉瓦。",
        "但发条明明一直推着齿轮，",
        "这小小一挡，怎么能让手表走准？"
      ]
    },
    {
      "id": "B02",
      "intent": "沿发条盒和轮系追踪持续扭矩",
      "sourceIds": [],
      "visual": "拆开表背和桥板，依轴抬起发条盒与传动轮；柔和高光从发条盒移到细齿擒纵轮。",
      "narration": [
        "上紧的发条想松开，给轮系持续施力。",
        "如果让它自由转，很快就把力放完了。",
        "轮系尽头的擒纵轮，",
        "此刻被叉瓦的锁面挡住，齿尖动不了。"
      ]
    },
    {
      "id": "B03",
      "intent": "慢放解锁、冲量与再锁止",
      "sourceIds": [],
      "visual": "同轴镜头慢放两块叉瓦交替动作，只照亮当次接触的一侧；轨迹线落在实际接触点。",
      "narration": [
        "摆轮回摆时，带着擒纵叉偏转。",
        "这一偏，齿尖从第一块叉瓦脱开。",
        "发条趁这会儿推着轮齿，给摆轮补一点劲。",
        "紧接着，下一处接触又把轮子锁住。"
      ]
    },
    {
      "id": "B04",
      "intent": "用半摆和整摆解释一秒八次",
      "sourceIds": [],
      "visual": "恢复实时，游丝拉回摆轮；分屏刻度逐个标出八次半摆和四次完整往返。",
      "narration": [
        "游丝把摆轮拉回来，另一侧再做一遍。",
        "这只表的摆轮每秒往返四趟，",
        "去一次、回一次，各记一声。",
        "听上去是每秒八声，完整往返只有四次。"
      ]
    },
    {
      "id": "B05",
      "intent": "回到整表，归纳谁给能量谁定节奏",
      "sourceIds": [],
      "visual": "部件沿装配轴回位，指针继续走；最后只保留摆轮摆动和轻微锁止声。",
      "narration": [
        "发条一直在给劲，摆轮负责定节奏。",
        "擒纵机构把这两件事接了起来。",
        "该锁时锁住，该放时借出一小口力。",
        "你听到的滴答，就是能量松手又被接住。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1626,
  sentences: [
    {
      id: "S01", beatId: "B01", from: 27, to: 96, text: "机械表里有一只齿轮，一秒被拦八次。",
      subs: [
        {from: 27, to: 96, text: "机械表里有一只齿轮，一秒被拦八次。", chars: [29, 32, 36, 40, 43, 47, 49, 52, 57, 57, 70, 73, 78, 81, 85, 89, 89]},
      ],
    },
    {
      id: "S02", beatId: "B01", from: 105, to: 176, text: "每回拦住它的，是指甲尖大小的叉瓦。",
      subs: [
        {from: 105, to: 176, text: "每回拦住它的，是指甲尖大小的叉瓦。", chars: [106, 111, 115, 119, 122, 126, 126, 140, 144, 149, 152, 156, 160, 164, 167, 171, 171]},
      ],
    },
    {
      id: "S03", beatId: "B01", from: 185, to: 230, text: "但发条明明一直推着齿轮，",
      subs: [
        {from: 185, to: 230, text: "但发条明明一直推着齿轮，", chars: [186, 190, 194, 199, 202, 205, 207, 212, 215, 217, 222, 222]},
      ],
    },
    {
      id: "S04", beatId: "B01", from: 236, to: 297, text: "这小小一挡，怎么能让手表走准？",
      subs: [
        {from: 236, to: 297, text: "这小小一挡，怎么能让手表走准？", chars: [237, 240, 245, 248, 251, 251, 266, 269, 272, 275, 278, 283, 286, 290, 290]},
      ],
    },
    {
      id: "S05", beatId: "B02", from: 322, to: 392, text: "上紧的发条想松开，给轮系持续施力。",
      subs: [
        {from: 322, to: 392, text: "上紧的发条想松开，给轮系持续施力。", chars: [324, 330, 333, 335, 339, 343, 346, 352, 352, 358, 366, 369, 375, 379, 383, 387, 387]},
      ],
    },
    {
      id: "S06", beatId: "B02", from: 401, to: 462, text: "如果让它自由转，很快就把力放完了。",
      subs: [
        {from: 401, to: 462, text: "如果让它自由转，很快就把力放完了。", chars: [401, 406, 408, 411, 415, 418, 421, 421, 432, 436, 441, 443, 447, 450, 453, 458, 458]},
      ],
    },
    {
      id: "S07", beatId: "B02", from: 471, to: 508, text: "轮系尽头的擒纵轮，",
      subs: [
        {from: 471, to: 508, text: "轮系尽头的擒纵轮，", chars: [471, 477, 481, 486, 489, 491, 496, 500, 500]},
      ],
    },
    {
      id: "S08", beatId: "B02", from: 514, to: 585, text: "此刻被叉瓦的锁面挡住，齿尖动不了。",
      subs: [
        {from: 514, to: 585, text: "此刻被叉瓦的锁面挡住，齿尖动不了。", chars: [515, 520, 523, 526, 531, 534, 536, 540, 543, 549, 549, 564, 570, 573, 578, 580, 580]},
      ],
    },
    {
      id: "S09", beatId: "B03", from: 627, to: 695, text: "摆轮回摆时，带着擒纵叉偏转。",
      subs: [
        {from: 627, to: 695, text: "摆轮回摆时，带着擒纵叉偏转。", chars: [628, 633, 636, 642, 646, 646, 661, 665, 668, 673, 678, 683, 687, 687]},
      ],
    },
    {
      id: "S10", beatId: "B03", from: 704, to: 767, text: "这一偏，齿尖从第一块叉瓦脱开。",
      subs: [
        {from: 704, to: 767, text: "这一偏，齿尖从第一块叉瓦脱开。", chars: [705, 709, 711, 711, 723, 728, 733, 738, 742, 744, 748, 752, 755, 760, 760]},
      ],
    },
    {
      id: "S11", beatId: "B03", from: 776, to: 854, text: "发条趁这会儿推着轮齿，给摆轮补一点劲。",
      subs: [
        {from: 776, to: 854, text: "发条趁这会儿推着轮齿，给摆轮补一点劲。", chars: [776, 782, 787, 791, 796, 798, 801, 806, 809, 813, 813, 823, 828, 832, 836, 841, 843, 846, 846]},
      ],
    },
    {
      id: "S12", beatId: "B03", from: 863, to: 939, text: "紧接着，下一处接触又把轮子锁住。",
      subs: [
        {from: 863, to: 939, text: "紧接着，下一处接触又把轮子锁住。", chars: [863, 868, 874, 874, 883, 888, 891, 895, 900, 905, 917, 922, 925, 929, 934, 934]},
      ],
    },
    {
      id: "S13", beatId: "B04", from: 964, to: 1030, text: "游丝把摆轮拉回来，另一侧再做一遍。",
      subs: [
        {from: 964, to: 1030, text: "游丝把摆轮拉回来，另一侧再做一遍。", chars: [966, 971, 975, 978, 983, 986, 992, 995, 995, 1005, 1008, 1010, 1015, 1018, 1021, 1025, 1025]},
      ],
    },
    {
      id: "S14", beatId: "B04", from: 1039, to: 1093, text: "这只表的摆轮每秒往返四趟，",
      subs: [
        {from: 1039, to: 1093, text: "这只表的摆轮每秒往返四趟，", chars: [1039, 1044, 1048, 1052, 1054, 1059, 1062, 1067, 1072, 1076, 1080, 1087, 1087]},
      ],
    },
    {
      id: "S15", beatId: "B04", from: 1099, to: 1155, text: "去一次、回一次，各记一声。",
      subs: [
        {from: 1099, to: 1155, text: "去一次、回一次，各记一声。", chars: [1100, 1106, 1108, 1108, 1119, 1123, 1126, 1126, 1135, 1141, 1144, 1146, 1146]},
      ],
    },
    {
      id: "S16", beatId: "B04", from: 1164, to: 1247, text: "听上去是每秒八声，完整往返只有四次。",
      subs: [
        {from: 1164, to: 1247, text: "听上去是每秒八声，完整往返只有四次。", chars: [1165, 1169, 1173, 1176, 1180, 1183, 1187, 1192, 1192, 1199, 1207, 1212, 1216, 1223, 1234, 1236, 1240, 1240]},
      ],
    },
    {
      id: "S17", beatId: "B05", from: 1297, to: 1358, text: "发条一直在给劲，摆轮负责定节奏。",
      subs: [
        {from: 1297, to: 1358, text: "发条一直在给劲，摆轮负责定节奏。", chars: [1298, 1303, 1306, 1309, 1311, 1315, 1319, 1319, 1327, 1333, 1337, 1341, 1343, 1347, 1351, 1351]},
      ],
    },
    {
      id: "S18", beatId: "B05", from: 1367, to: 1417, text: "擒纵机构把这两件事接了起来。",
      subs: [
        {from: 1367, to: 1417, text: "擒纵机构把这两件事接了起来。", chars: [1369, 1372, 1377, 1380, 1384, 1388, 1391, 1394, 1399, 1402, 1407, 1409, 1412, 1412]},
      ],
    },
    {
      id: "S19", beatId: "B05", from: 1426, to: 1488, text: "该锁时锁住，该放时借出一小口力。",
      subs: [
        {from: 1426, to: 1488, text: "该锁时锁住，该放时借出一小口力。", chars: [1426, 1431, 1435, 1438, 1443, 1443, 1451, 1457, 1461, 1465, 1469, 1471, 1474, 1478, 1483, 1483]},
      ],
    },
    {
      id: "S20", beatId: "B05", from: 1497, to: 1572, text: "你听到的滴答，就是能量松手又被接住。",
      subs: [
        {from: 1497, to: 1572, text: "你听到的滴答，就是能量松手又被接住。", chars: [1497, 1501, 1505, 1507, 1511, 1514, 1514, 1530, 1533, 1535, 1539, 1542, 1546, 1551, 1560, 1563, 1566, 1566]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "从一声滴答切近锁止接触面", from: 1, to: 309, sentenceStartIdx: 0, sentenceCount: 4},
    {id: "B02", intent: "沿发条盒和轮系追踪持续扭矩", from: 310, to: 614, sentenceStartIdx: 4, sentenceCount: 4},
    {id: "B03", intent: "慢放解锁、冲量与再锁止", from: 615, to: 951, sentenceStartIdx: 8, sentenceCount: 4},
    {id: "B04", intent: "用半摆和整摆解释一秒八次", from: 952, to: 1284, sentenceStartIdx: 12, sentenceCount: 4},
    {id: "B05", intent: "回到整表，归纳谁给能量谁定节奏", from: 1285, to: 1626, sentenceStartIdx: 16, sentenceCount: 4},
  ],
  beatGrid: {
    track: "staring-at-the-night-sky-168.mp3",
    bpm: 117.45,
    reliable: true,
    beats_s: [0.1625, 0.6966, 1.2307, 1.7647, 2.2523, 2.7632, 3.274, 3.7849, 4.2725, 4.7833, 5.2941, 5.805, 6.339, 6.8499, 7.3375, 7.8483, 8.3592, 8.8468, 9.3576, 9.8917, 10.4258, 10.9366, 11.4474, 11.9583, 12.4923, 13.0264, 13.5372, 14.0481, 14.5589, 15.093, 15.6502, 16.1611, 16.6719, 17.1828, 17.7168, 18.2044, 18.6921, 19.2261, 19.737, 20.2478, 20.8051, 21.3391, 21.8268, 22.3608, 22.8484, 23.3825, 23.8701, 24.381, 24.8686, 25.4026, 25.9135, 26.4243, 26.9351, 27.4692, 27.98, 28.4677, 28.9785, 29.4893, 30.0234, 30.511, 31.0219, 31.5095, 32.0203, 32.5544, 33.0652, 33.5528, 34.0405, 34.5281, 35.0389, 35.5265, 36.0374, 36.525, 37.059, 37.5699, 38.0807, 38.5916, 39.1024, 39.59, 40.1009, 40.5885, 41.1225, 41.6334, 42.1442, 42.6783, 43.1659, 43.6535, 44.1411, 44.6288, 45.0932, 45.5343, 45.9987, 46.5096, 47.0436, 47.5545, 48.0653, 48.5761, 49.087, 49.5978, 50.0854, 50.5963, 51.0607, 51.5483, 52.0824, 52.6164, 53.1969, 53.7542, 54.2418, 54.7527, 55.2635, 55.7743, 56.2852, 56.7728, 57.2604, 57.748, 58.2356, 58.7233, 59.2341, 59.7682, 60.279, 60.7898, 61.3007, 61.7883, 62.2991, 62.7868, 63.2976, 63.8084, 64.3193, 64.8069, 65.3177, 65.8286, 66.3394, 66.7806, 67.2218, 67.6862, 68.197, 68.6846, 69.1722, 69.6599, 70.1939, 70.6815, 71.1692, 71.68, 72.2141, 72.7249, 73.2357, 73.7234, 74.211, 74.7218, 75.2559, 75.7667, 76.3008, 76.8116, 77.2992, 77.8101, 78.3441, 78.8317, 79.3426, 79.8534, 80.3875, 80.8983, 81.4324, 81.9432, 82.4541, 82.9649, 83.4757, 83.9634, 84.5206, 85.0315, 85.5423, 86.0764, 86.6104, 87.1445, 87.6321, 88.1429, 88.6306, 89.1414, 89.6522, 90.1631, 90.6507, 91.1848, 91.7188, 92.2297, 92.7405, 93.2281, 93.6925, 94.1801, 94.7142, 95.225, 95.7359, 96.2467, 96.7808, 97.2916, 97.7792, 98.2901, 98.7777, 99.2653, 99.7994, 100.2638, 100.7978, 101.3087, 101.8195, 102.3303, 102.8644, 103.3752, 103.8861, 104.4201, 104.9542, 105.4418, 105.9294, 106.4403, 106.9511, 107.462, 107.9496, 108.4604, 108.948, 109.4124, 109.8536, 110.318, 110.7824, 111.27, 111.7576, 112.2685, 112.7561, 113.2902, 113.801, 114.2886, 114.7995, 115.3103, 115.8211, 116.332, 116.8196, 117.3537, 117.9109, 118.4218, 118.8862, 119.3738, 119.8846, 120.4187, 120.976, 121.5332, 122.0441, 122.5549, 123.089, 123.5998, 124.1107, 124.6447, 125.0859, 125.5967, 126.1308, 126.6649, 127.2221, 127.7562, 128.2902, 128.8011, 129.3119, 129.8228, 130.3336, 130.8212, 131.3553, 131.8661, 132.377, 132.8878, 133.3986, 133.9095, 134.4203, 134.9312, 135.442, 135.9528, 136.4637, 136.9513, 137.4621, 137.973, 138.4838, 138.9946, 139.5055, 140.0163],
    downbeats_s: [0.1625, 2.2523, 4.2725, 6.339, 8.3592, 10.4258, 12.4923, 14.5589, 16.6719, 18.6921, 20.8051, 22.8484, 24.8686, 26.9351, 28.9785, 31.0219, 33.0652, 35.0389, 37.059, 39.1024, 41.1225, 43.1659, 45.0932, 47.0436, 49.087, 51.0607, 53.1969, 55.2635, 57.2604, 59.2341, 61.3007, 63.2976, 65.3177, 67.2218, 69.1722, 71.1692, 73.2357, 75.2559, 77.2992, 79.3426, 81.4324, 83.4757, 85.5423, 87.6321, 89.6522, 91.7188, 93.6925, 95.7359, 97.7792, 99.7994, 101.8195, 103.8861, 105.9294, 107.9496, 109.8536, 111.7576, 113.801, 115.8211, 117.9109, 119.8846, 122.0441, 124.1107, 126.1308, 128.2902, 130.3336, 132.377, 134.4203, 136.4637, 138.4838],
  },
};

function ClubToothEscapeWheel({
  angle,
  emissive = '#000000',
  emissiveIntensity = 0,
}: {
  angle: number;
  emissive?: string;
  emissiveIntensity?: number;
}) {
  const teeth = 15;
  const shape = useMemo(() => {
    const s = new Shape();
    const rInner = 0.5;
    const rOuter = 0.74;
    for (let i = 0; i < teeth; i++) {
      const a0 = (i * Math.PI * 2) / teeth;
      const a1 = a0 + 0.08;
      const a2 = a0 + 0.22;
      const a3 = a0 + 0.27;
      const a4 = a0 + 0.19;
      const pts: Array<[number, number]> = [
        [rInner * Math.cos(a0), rInner * Math.sin(a0)],
        [(rInner + 0.07) * Math.cos(a1), (rInner + 0.07) * Math.sin(a1)],
        [rOuter * Math.cos(a2), rOuter * Math.sin(a2)],
        [(rOuter - 0.03) * Math.cos(a3), (rOuter - 0.03) * Math.sin(a3)],
        [rInner * Math.cos(a4), rInner * Math.sin(a4)],
      ];
      pts.forEach(([x, y], j) => {
        if (i === 0 && j === 0) s.moveTo(x, y);
        else s.lineTo(x, y);
      });
    }
    s.closePath();
    for (let k = 0; k < 3; k++) {
      const start = (k * Math.PI * 2) / 3 + 0.22;
      const end = ((k + 1) * Math.PI * 2) / 3 - 0.22;
      const hole = new Path();
      hole.absarc(0, 0, 0.41, start, end, false);
      hole.absarc(0, 0, 0.17, end, start, true);
      hole.closePath();
      s.holes.push(hole);
    }
    return s;
  }, []);

  const extrudeOpts = useMemo(
    () => ({
      depth: 0.095,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 2,
      curveSegments: 24,
    }),
    [],
  );

  return (
    <group rotation={[0, angle, 0]}>
      <mesh position={[0, -0.048, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <extrudeGeometry args={[shape, extrudeOpts]} />
        <meshStandardMaterial {...MACHINED.brass} emissive={emissive} emissiveIntensity={emissiveIntensity} />
      </mesh>
      <mesh position={[0, 0.056, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.455, 0.012, 8, 48]} />
        <meshStandardMaterial {...MACHINED.goldChaton} />
      </mesh>
      <mesh position={[0, 0.055, 0]}>
        <cylinderGeometry args={[0.145, 0.155, 0.09, 24]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      <RubyJewelChaton radius={0.068} position={[0, 0.105, 0]} glow={0.2 + emissiveIntensity} />
    </group>
  );
}

function FacetedRubyPallet({
  position,
  rotation,
  glow,
}: {
  position: Vector3Tuple;
  rotation: Vector3Tuple;
  glow: number;
}) {
  const stoneShape = useMemo(() => {
    const s = new Shape();
    s.moveTo(-0.082, -0.032);
    s.lineTo(0.082, -0.032);
    s.lineTo(0.092, -0.014);
    s.lineTo(0.068, 0.032);
    s.lineTo(-0.082, 0.032);
    s.closePath();
    return s;
  }, []);
  const stoneOpts = useMemo(
    () => ({
      depth: 0.12,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.014,
      bevelSegments: 2,
    }),
    [],
  );

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0.02, 0.004, 0]}>
        <boxGeometry args={[0.175, 0.096, 0.108]} />
        <meshStandardMaterial {...MACHINED.goldChaton} />
      </mesh>
      <mesh position={[0, -0.056, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <extrudeGeometry args={[stoneShape, stoneOpts]} />
        <meshPhysicalMaterial
          {...MACHINED.ruby}
          emissive={glow > 0 ? ANATOMY.rubyGlow : '#941436'}
          emissiveIntensity={0.28 + glow * 0.38}
        />
      </mesh>
    </group>
  );
}

function PalletForkAssembly({
  rockAngle,
  entryGlow = 0,
  exitGlow = 0,
}: {
  rockAngle: number;
  entryGlow?: number;
  exitGlow?: number;
}) {
  return (
    <group rotation={[0, rockAngle, 0]}>
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.115, 0.125, 0.21, 24]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      <RubyJewelChaton radius={0.056} position={[0, 0.115, 0]} glow={0.2 + Math.max(entryGlow, exitGlow) * 0.25} />
      <mesh position={[-0.24, 0, -0.18]} rotation={[0, Math.atan2(0.36, -0.48), 0]}>
        <boxGeometry args={[0.62, 0.088, 0.092]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      <mesh position={[-0.24, 0, 0.18]} rotation={[0, Math.atan2(-0.36, -0.48), 0]}>
        <boxGeometry args={[0.62, 0.088, 0.092]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      <mesh position={[0.32, 0, -0.18]} rotation={[0, Math.atan2(0.36, 0.64), 0]}>
        <boxGeometry args={[0.74, 0.075, 0.088]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      <mesh position={[0.68, 0, -0.42]} rotation={[0, 0.92, 0]}>
        <boxGeometry args={[0.17, 0.088, 0.05]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      <mesh position={[0.62, 0, -0.28]} rotation={[0, 0.22, 0]}>
        <boxGeometry args={[0.17, 0.088, 0.05]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      <FacetedRubyPallet position={[-0.48, 0.01, -0.36]} rotation={[0, 0.32, 0]} glow={entryGlow} />
      <FacetedRubyPallet position={[-0.48, 0.01, 0.36]} rotation={[0, -0.32, 0]} glow={exitGlow} />
    </group>
  );
}

function BalanceWheelAssembly({
  angle,
  springScale,
  springGlow = 0,
}: {
  angle: number;
  springScale: number;
  springGlow?: number;
}) {
  return (
    <group>
      <group rotation={[0, angle, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.84, 0.068, 16, 64]} />
          <meshStandardMaterial {...MACHINED.brass} />
        </mesh>
        <mesh position={[0, 0.046, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.84, 0.02, 10, 64]} />
          <meshStandardMaterial {...MACHINED.goldChaton} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
            <boxGeometry args={[1.64, 0.046, 0.068]} />
            <meshStandardMaterial {...MACHINED.brass} />
          </mesh>
        ))}
        {Array.from({length: 12}, (_, i) => {
          const a = (i * Math.PI * 2) / 12;
          return (
            <mesh key={i} position={[0.925 * Math.cos(a), 0, 0.925 * Math.sin(a)]} rotation={[0, -a, Math.PI / 2]}>
              <cylinderGeometry args={[0.032, 0.032, 0.088, 12]} />
              <meshStandardMaterial {...MACHINED.goldChaton} />
            </mesh>
          );
        })}
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.06, 24]} />
          <meshStandardMaterial {...MACHINED.steel} />
        </mesh>
        <mesh position={[-0.18, -0.17, 0]}>
          <cylinderGeometry args={[0.042, 0.042, 0.09, 14]} />
          <meshPhysicalMaterial {...MACHINED.ruby} emissiveIntensity={0.22} />
        </mesh>
      </group>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.12, 0.125, 0.34, 24]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      <RubyJewelChaton radius={0.066} position={[0, 0.22, 0]} glow={0.25 + springGlow * 0.25} />
      <group scale={[springScale, 1, springScale]}>
        <BreguetHairspring innerRadius={0.15} outerRadius={0.58} turns={3.2} tubeRadius={0.0125} y={0.14} glow={springGlow} />
      </group>
    </group>
  );
}

// Mainspring barrel with visible blued-steel coiled spring inside
function MainspringBarrel({angle, glow = 0}: {angle: number; glow?: number}) {
  return (
    <group rotation={[0, angle, 0]}>
      <MachinedGear radius={0.95} bore={0.68} teeth={18} depth={0.22} material="brass" />
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[0.72, 0.72, 0.14, 36]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      {[0.24, 0.38, 0.52, 0.64].map((r, i) => (
        <mesh key={i} position={[0, 0.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.022, 10, 48]} />
          <meshStandardMaterial {...MACHINED.bluedSteel} emissiveIntensity={0.14 + glow * 0.55} />
        </mesh>
      ))}
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.24, 24]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      <RubyJewelChaton radius={0.072} position={[0, 0.205, 0]} glow={0.2 + glow * 0.25} />
    </group>
  );
}

function SkeletonDialRing({secondsAngle}: {secondsAngle: number}) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.56, 0.042, 14, 64]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.47, 0.022, 10, 64]} />
        <meshStandardMaterial {...MACHINED.goldChaton} />
      </mesh>
      {Array.from({length: 12}, (_, i) => {
        const a = (i * Math.PI * 2) / 12;
        return (
          <mesh key={i} position={[2.46 * Math.cos(a), 0.015, 2.46 * Math.sin(a)]} rotation={[0, -a, 0]}>
            <boxGeometry args={[0.22, 0.036, i % 3 === 0 ? 0.068 : 0.04]} />
            <meshStandardMaterial {...MACHINED.brass} />
          </mesh>
        );
      })}
      <group rotation={[0, -secondsAngle, 0]} position={[0, 0.06, 0]}>
        <mesh position={[0.68, 0, 0]}>
          <boxGeometry args={[1.76, 0.024, 0.042]} />
          <meshStandardMaterial {...MACHINED.bluedSteel} emissiveIntensity={0.38} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.095, 0.095, 0.07, 20]} />
          <meshStandardMaterial {...MACHINED.goldChaton} />
        </mesh>
        <mesh position={[0, -0.32, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.64, 16]} />
          <meshStandardMaterial {...MACHINED.steel} />
        </mesh>
      </group>
    </group>
  );
}

interface AnatomySchedule {
  b1: {from: number; to: number; eightMark: number; forkMark: number; springMark: number};
  b2: {from: number; to: number; barrelMark: number; freeSpinMark: number; escapeMark: number; lockMark: number};
  b3: {from: number; to: number; swingMark: number; tiltMark: number; unlockMark: number; impulseMark: number; relockMark: number};
  b4: {from: number; to: number; hairMark: number; otherSideMark: number; fourCycleMark: number; goMark: number; backMark: number; eightSoundMark: number};
  b5: {from: number; to: number; powerMark: number; rhythmMark: number; lockReleaseMark: number; tickMark: number};
  explodeB2: AssemblyTravel;
  reassembleB5: AssemblyTravel;
  xrays: {b1Lock: XrayTiming; b2Torque: XrayTiming; b3Impulse: XrayTiming; b4Spring: XrayTiming};
  labels: LeaderLabel[];
  calipers: CaliperLabel[];
  cameras: Record<'B01' | 'B02' | 'B03' | 'B04' | 'B05', AnatomyCamera>;
}

function buildSchedule(time: TimeHelper): AnatomySchedule {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');

  const eightMark = time.mark('一秒被拦八次', {beatId: 'B01'});
  const forkMark = time.mark('叉瓦', {beatId: 'B01'});
  const springMark = time.mark('发条', {beatId: 'B01'});

  const barrelMark = time.mark('发条想松开', {beatId: 'B02'});
  const freeSpinMark = time.mark('自由转', {beatId: 'B02'});
  const escapeMark = time.mark('擒纵轮', {beatId: 'B02'});
  const lockMark = time.mark('锁面挡住', {beatId: 'B02'});

  const swingMark = time.mark('摆轮回摆', {beatId: 'B03'});
  const tiltMark = time.mark('擒纵叉偏转', {beatId: 'B03'});
  const unlockMark = time.mark('第一块叉瓦脱开', {beatId: 'B03'});
  const impulseMark = time.mark('补一点劲', {beatId: 'B03'});
  const relockMark = time.mark('把轮子锁住', {beatId: 'B03'});

  const hairMark = time.mark('游丝', {beatId: 'B04'});
  const otherSideMark = time.mark('另一侧', {beatId: 'B04'});
  const fourCycleMark = time.mark('往返四趟', {beatId: 'B04'});
  const goMark = time.mark('去一次', {beatId: 'B04'});
  const backMark = time.mark('回一次', {beatId: 'B04'});
  const eightSoundMark = time.mark('每秒八声', {beatId: 'B04'});

  const powerMark = time.mark('给劲', {beatId: 'B05'});
  const rhythmMark = time.mark('定节奏', {beatId: 'B05'});
  const lockReleaseMark = time.mark('该锁时锁住', {beatId: 'B05'});
  const tickMark = time.mark('滴答', {beatId: 'B05'});

  const cameras: Record<'B01' | 'B02' | 'B03' | 'B04' | 'B05', AnatomyCamera> = {
    B01: {target: [0.82, 0.24, 0.28], radius: 7.5, azimuth: 0.44, elevation: 0.58, sweep: 0.42, push: 1.45, startFrame: b1.from, endFrame: b1.to},
    B02: {target: [0, 0.62, 0], radius: 10.2, azimuth: -0.38, elevation: 0.50, sweep: 0.68, push: 0.95, startFrame: b2.from, endFrame: b2.to},
    B03: {target: [1.02, 0.26, 0.34], radius: 5.1, azimuth: 0.14, elevation: 0.86, sweep: 0.44, push: 0.72, startFrame: b3.from, endFrame: b3.to},
    B04: {target: [1.35, 0.36, -0.05], radius: 6.4, azimuth: 0.90, elevation: 0.64, sweep: 0.56, push: 0.65, startFrame: b4.from, endFrame: b4.to},
    B05: {target: [0.05, 0.26, 0], radius: 6.8, azimuth: 0.84, elevation: 0.46, sweep: -0.62, push: -1.8, startFrame: b5.from, endFrame: b5.to},
  };

  const explodeB2: AssemblyTravel = {startFrame: b2.from + 12, endFrame: b2.from + 88};
  const reassembleB5: AssemblyTravel = {startFrame: b5.from + 16, endFrame: b5.from + 106};

  const xrays = {
    b1Lock: {startFrame: forkMark - 14, endFrame: b1.to - 8},
    b2Torque: {startFrame: escapeMark - 10, endFrame: b2.to - 8},
    b3Impulse: {startFrame: impulseMark - 24, endFrame: relockMark + 24},
    b4Spring: {startFrame: hairMark, endFrame: b4.to - 10},
  };

  // Every label/caliper has fontSize=44, box strictly inside [20, 20, 1900, 890], generous visibleSec
  const labels: LeaderLabel[] = [
    {
      id: 'b1-fork', text: '红宝石叉瓦', x: 1380, y: 112, width: 420, size: 44,
      worldAnchor: [0.82, 0.30, 0.20], camera: cameras.B01, tone: 'amber',
      startFrame: forkMark - 30, endFrame: b1.to - 4,
    },
    {
      id: 'b2-barrel', text: '发条盒持续施力', x: 64, y: 112, width: 460, size: 44,
      worldAnchor: [-1.55, 0.56, -0.45], camera: cameras.B02, tone: 'cyan',
      startFrame: barrelMark, endFrame: b2.to - 4,
    },
    {
      id: 'b2-lock', text: '锁面挡住齿尖', x: 1360, y: 696, width: 440, size: 44,
      worldAnchor: [0.82, 0.52, 0.38], camera: cameras.B02, tone: 'amber',
      startFrame: escapeMark, endFrame: b2.to - 4,
    },
    {
      id: 'b3-unlock', text: '叉瓦偏转脱开', x: 64, y: 112, width: 440, size: 44,
      worldAnchor: [1.14, 0.30, 0.48], camera: cameras.B03, tone: 'cyan',
      startFrame: tiltMark, endFrame: impulseMark - 12,
    },
    {
      id: 'b3-impulse', text: '冲量补劲再锁止', x: 1340, y: 112, width: 460, size: 44,
      worldAnchor: [0.76, 0.30, 0.32], camera: cameras.B03, tone: 'amber',
      startFrame: impulseMark - 6, endFrame: b3.to - 4,
    },
    {
      id: 'b4-spring', text: '游丝拉回摆轮', x: 1360, y: 112, width: 440, size: 44,
      worldAnchor: [2.08, 0.52, -0.14], camera: cameras.B04, tone: 'cyan',
      startFrame: hairMark, endFrame: b4.to - 4,
    },
    {
      id: 'b5-summary', text: '发条供能·摆轮定频', x: 1280, y: 112, width: 520, size: 44,
      worldAnchor: [0.62, 0.36, 0.24], camera: cameras.B05, tone: 'amber',
      startFrame: powerMark, endFrame: b5.to,
    },
  ];

  const calipers: CaliperLabel[] = [
    {id: 'b1-rate', x: 64, y: 690, width: 420, size: 44, min: 0, max: 12, value: 8.0, unit: '次/秒', startFrame: 40, lockFrame: eightMark, endFrame: b1.to - 4},
    {id: 'b4-freq', x: 64, y: 690, width: 420, size: 44, min: 0, max: 6, value: 4.0, unit: 'Hz', startFrame: fourCycleMark - 30, lockFrame: fourCycleMark, endFrame: b4.to - 4},
    {id: 'b5-ticks', x: 64, y: 690, width: 420, size: 44, min: 0, max: 10, value: 8.0, unit: '拍/秒', startFrame: lockReleaseMark, lockFrame: tickMark, endFrame: b5.to},
  ];

  return {
    b1: {from: b1.from, to: b1.to, eightMark, forkMark, springMark},
    b2: {from: b2.from, to: b2.to, barrelMark, freeSpinMark, escapeMark, lockMark},
    b3: {from: b3.from, to: b3.to, swingMark, tiltMark, unlockMark, impulseMark, relockMark},
    b4: {from: b4.from, to: b4.to, hairMark, otherSideMark, fourCycleMark, goMark, backMark, eightSoundMark},
    b5: {from: b5.from, to: b5.to, powerMark, rhythmMark, lockReleaseMark, tickMark},
    explodeB2,
    reassembleB5,
    xrays,
    labels,
    calipers,
    cameras,
  };
}

function buildManifest({time, manifest}: BuildManifestContext) {
  const s = buildSchedule(time);
  const {unlockMark, relockMark} = s.b3;
  manifest.action({id:'tooth', from:unlockMark, contact:relockMark, to:relockMark, sound:'metal_click',
    soundOffset:unlockMark-relockMark,
    sample:f => evalEscapementContact(f,s.b3.from,unlockMark,relockMark).releaseProgress});
  emitAssemblyEvents(manifest, s.explodeB2);
  emitAssemblyEvents(manifest, s.reassembleB5);
  emitXrayEvents(manifest, s.xrays.b1Lock);
  emitXrayEvents(manifest, s.xrays.b2Torque);
  emitXrayEvents(manifest, s.xrays.b3Impulse);
  emitXrayEvents(manifest, s.xrays.b4Spring);
  for (const label of s.labels) emitAnatomyTextEvents(manifest, label);
  for (const cal of s.calipers) emitAnatomyTextEvents(manifest, cal);

  // Rhythmic precision mechanical escapement ticks on key dramatic beats
  const tickFrames = [
    18, 44, 70, 96, // B01 opening 8Hz cadence feel
    s.b2.lockMark, // B02 hard mechanical lock
    s.b3.unlockMark, s.b3.impulseMark, s.b3.relockMark, // B03 slow-mo unlock -> impulse -> re-lock
    s.b4.goMark, s.b4.backMark, s.b4.eightSoundMark, // B04 half-swing clicks
    s.b5.tickMark, s.b5.tickMark + 32, // B05 final calm tick-tock
  ];
  for (const f of tickFrames) {
    manifest.event({type: 'metal_click', frame: f, gain: 0.36});
  }
}

function continuousAnatomyPose(frame: number, s: AnatomySchedule): AnatomyCameraPose {
  const keys: Array<{frame: number; target: Vector3Tuple; radius: number; azimuth: number; elevation: number}> = [
    {frame: s.b1.from, target: [0.78, 0.24, 0.24], radius: 7.7, azimuth: 0.42, elevation: 0.58},
    {frame: s.b1.to - 12, target: [0.88, 0.26, 0.26], radius: 6.1, azimuth: 0.84, elevation: 0.54},
    {frame: s.b2.from + 14, target: [0.0, 0.58, 0.0], radius: 10.1, azimuth: -0.34, elevation: 0.52},
    {frame: s.b2.to - 12, target: [0.18, 0.56, 0.04], radius: 8.6, azimuth: 0.32, elevation: 0.58},
    {frame: s.b3.from + 14, target: [1.02, 0.28, 0.32], radius: 5.2, azimuth: 0.16, elevation: 0.84},
    {frame: s.b3.to - 12, target: [1.14, 0.30, 0.26], radius: 4.35, azimuth: 0.62, elevation: 0.72},
    {frame: s.b4.from + 14, target: [1.45, 0.38, -0.05], radius: 6.4, azimuth: 0.88, elevation: 0.64},
    {frame: s.b4.to - 12, target: [1.58, 0.40, -0.08], radius: 5.5, azimuth: 1.44, elevation: 0.56},
    {frame: s.b5.from + 14, target: [0.24, 0.30, 0.04], radius: 5.5, azimuth: 0.84, elevation: 0.46},
    {frame: s.b5.to, target: [0.05, 0.26, 0.0], radius: 7.4, azimuth: 0.24, elevation: 0.52},
  ];
  let idx = keys.length - 2;
  for (let i = 0; i < keys.length - 1; i++) {
    if (frame <= keys[i + 1].frame) { idx = i; break; }
  }
  const a = keys[idx];
  const b = keys[idx + 1];
  const raw = seg(frame, a.frame, b.frame);
  const crossBeat = idx % 2 === 1;
  const p = crossBeat ? EASE.standard(raw) : 0.78 * raw + 0.22 * EASE.standard(raw);
  const lerp = (u: number, v: number) => u + (v - u) * p;
  const target: Vector3Tuple = [lerp(a.target[0], b.target[0]), lerp(a.target[1], b.target[1]), lerp(a.target[2], b.target[2])];
  const azDrift = fbm1(23, frame * 0.026) * 0.016;
  const elDrift = fbm1(79, frame * 0.026) * 0.009;
  return {
    target,
    position: orbitPosition(lerp(a.radius, b.radius), lerp(a.azimuth, b.azimuth) + azDrift, lerp(a.elevation, b.elevation) + elDrift, target),
  };
}

// Pure deterministic kinematics of the Swiss lever escapement
function computeKinematics(frame: number, s: AnatomySchedule) {
  const beatStep = (Math.PI * 2) / 30; // 12 deg per half-beat (15 teeth)
  const halfBeatFrames = 3.75; // 8 beats/sec at 30fps

  if (frame <= s.b1.to) {
    const cycles = frame / (halfBeatFrames * 2);
    const halfIdx = Math.floor(frame / halfBeatFrames);
    const frac = (frame % halfBeatFrames) / halfBeatFrames;
    const rawStep = seg(frac, 0.12, 0.58);
    const stepFrac = 0.72 * rawStep + 0.28 * EASE.snap(rawStep);
    const escapeAngle = (halfIdx + stepFrac) * beatStep;
    const snapIn = springTo(frac, 0.14, -1, 1, SPRING.snappy);
    const palletAngle = (halfIdx % 2 === 0 ? -1 : 1) * 0.2 * (0.85 + 0.15 * snapIn);
    const balanceAngle = Math.sin(cycles * Math.PI * 2) * 1.38;
    return {
      escapeAngle,
      palletAngle,
      balanceAngle,
      springScale: 1 + 0.09 * Math.sin(cycles * Math.PI * 2),
      barrelAngle: escapeAngle * 0.14,
      thirdAngle: -escapeAngle * 0.42,
      secondsAngle: (halfIdx + stepFrac) * ((Math.PI * 2) / 120),
      entryGlow: halfIdx % 2 === 0 ? 1 : 0,
      exitGlow: halfIdx % 2 === 1 ? 1 : 0,
      barrelGlow: seg(frame, s.b1.springMark, s.b1.to),
      springGlow: 0,
    };
  }

  if (frame <= s.b2.to) {
    // Free-spin demo surge during B02, then snapped hard-lock with spring jitter & taut hairspring
    const freeRun = seg(frame, s.b2.freeSpinMark, s.b2.escapeMark);
    const locked = frame >= s.b2.lockMark;
    const spinBase = (0.7 * freeRun + 0.3 * EASE.standard(freeRun)) * 6.4;
    const preSpin = seg(frame, s.b2.from, s.b2.freeSpinMark) * 0.65;
    const lockAction = evalEscapementContact(frame, s.b2.lockMark);
    const lockClock = actionAt(frame, s.b2.lockMark, 'machine', {
      drive: 5,
      prep: 4,
      settle: 10,
      lag: 2,
      anticipation: 0.05,
    });
    const lockBounce = locked
      ? springTo(frame, s.b2.lockMark, 0.25, 0, SPRING.bouncy) * 0.08
        + lockAction.lockRecoil * 0.035
        + lockClock.recoil * 0.03
      : lockAction.windup * 0.012 + lockClock.windup * 0.018;
    // Torque is released at the lock contact. The fork and balance wheel follow
    // a few frames later so the mechanism reads as a physical event.
    const escapeAngle = locked
      ? 7.0
      : preSpin + spinBase + lockAction.windup * 0.025 + lockClock.pose * 0.012;
    const palletAngle = locked
      ? -0.2 + lockBounce + lockClock.recoil * 0.022
      : 0.24 * Math.sin(frame * 0.28) + lockAction.unlockFollow * 0.018 + lockClock.windup * 0.014;
    const balanceAngle = locked
      ? 0.22 * Math.sin(frame * 0.24) + lockAction.unlockFollow * 0.05
      : Math.sin(frame * 0.44) * 1.28;
    return {
      escapeAngle,
      palletAngle,
      balanceAngle,
      springScale: 1 + 0.06 * Math.sin(frame * 0.26),
      barrelAngle: escapeAngle * 0.24,
      thirdAngle: -escapeAngle * 0.55,
      secondsAngle: escapeAngle * 0.18,
      entryGlow: locked ? 1 : 0,
      exitGlow: 0,
      barrelGlow: seg(frame, s.b2.barrelMark, s.b2.escapeMark),
      springGlow: 0,
    };
  }

  if (frame <= s.b3.to) {
    // Live slow-motion macro cycle (0.55): visible balance return swing + double tooth escapement + gear creep
    const pSwing = 0.72 * seg(frame, s.b3.from, s.b3.unlockMark) + 0.28 * EASE.standard(seg(frame, s.b3.from, s.b3.unlockMark));
    const unlockAction = evalEscapementContact(frame, s.b3.from, s.b3.unlockMark, s.b3.relockMark);
    const unlockClock = actionAt(frame, s.b3.unlockMark, 'machine', {
      drive: 5,
      prep: 6,
      settle: 12,
      lag: 2,
      anticipation: 0.1,
    });
    // The wheel remains locked before the release mark. Its teeth travel only
    // through the authored unlock-to-relock interval.
    const pImpulse = unlockAction.releaseProgress;
    const pLock = 0.72 * seg(frame, s.b3.relockMark, s.b3.to) + 0.28 * EASE.standard(seg(frame, s.b3.relockMark, s.b3.to));
    const continuousCreep = seg(frame, s.b3.from, s.b3.to) * 0.45;
    // After re-lock the escapement wheel holds its released tooth. `pLock` is
    // intentionally not part of this angle: adding it would make a locked
    // wheel keep creeping through the remainder of the beat.
    // Start the fork spring from the actual approach pose. The previous code
    // reset to -0.22 at the unlock frame, producing a visible -0.10 -> -0.22
    // discontinuity on the contact frame.
    const priorUnlockSwing = 0.72 * seg(s.b3.unlockMark - 1, s.b3.from, s.b3.unlockMark)
      + 0.28 * EASE.standard(seg(s.b3.unlockMark - 1, s.b3.from, s.b3.unlockMark));
    const forkStartAngle = -0.22 + priorUnlockSwing * 0.12;
    const forkBounce = springTo(frame, s.b3.unlockMark, forkStartAngle, 0.22, SPRING.bouncy)
      + unlockAction.unlockRecoil * 0.055
      + unlockClock.recoil * 0.07;
    const escapeAngle = 7.0 + pImpulse * beatStep * 2.1;
    const palletAngle = frame < s.b3.unlockMark ? -0.22 + pSwing * 0.12 : forkBounce;
    const balanceAngle = -1.35 + pSwing * 1.25 + pImpulse * 1.48 - pLock * 1.15
      + unlockAction.unlockFollow * 0.12 + unlockClock.recoil * 0.12;
    return {
      escapeAngle,
      palletAngle,
      balanceAngle,
      springScale: 1 + 0.11 * Math.sin(balanceAngle + continuousCreep),
      barrelAngle: escapeAngle * 0.24 + continuousCreep * 0.4,
      thirdAngle: -escapeAngle * 0.55 - continuousCreep * 0.9,
      secondsAngle: 1.26 + pImpulse * 0.14 + pLock * 0.06,
      entryGlow: 1 - seg(frame, s.b3.unlockMark, s.b3.impulseMark),
      exitGlow: seg(frame, s.b3.impulseMark, s.b3.relockMark + 18),
      barrelGlow: seg(frame, s.b3.impulseMark - 10, s.b3.relockMark),
      springGlow: 0.3 + 0.25 * Math.sin((frame - s.b3.from) * 0.18),
    };
  }

  if (frame <= s.b4.to) {
    // Real-time 4 Hz balance oscillation = 8 half-beats/sec
    const local = frame - s.b4.from;
    const cycles = local / (halfBeatFrames * 2);
    const halfIdx = Math.floor(local / halfBeatFrames);
    const frac = (local % halfBeatFrames) / halfBeatFrames;
    const rawStep = seg(frac, 0.1, 0.58);
    const stepFrac = 0.72 * rawStep + 0.28 * EASE.snap(rawStep);
    const escapeAngle = 7.5 + (halfIdx + stepFrac) * beatStep;
    const palletAngle = (halfIdx % 2 === 0 ? -1 : 1) * 0.21;
    const balanceAngle = Math.sin(cycles * Math.PI * 2) * 1.42;
    return {
      escapeAngle,
      palletAngle,
      balanceAngle,
      springScale: 1 + 0.1 * Math.sin(cycles * Math.PI * 2),
      barrelAngle: escapeAngle * 0.14,
      thirdAngle: -escapeAngle * 0.42,
      secondsAngle: 1.45 + (halfIdx + stepFrac) * ((Math.PI * 2) / 120),
      entryGlow: halfIdx % 2 === 0 ? 0.9 : 0,
      exitGlow: halfIdx % 2 === 1 ? 0.9 : 0,
      barrelGlow: 0.25,
      springGlow: seg(frame, s.b4.hairMark, s.b4.to),
    };
  }

  // B05: Smooth reassembly & calm 8-beat ticking calibre
  const local = frame - s.b5.from;
  const cycles = local / (halfBeatFrames * 2);
  const halfIdx = Math.floor(local / halfBeatFrames);
  const frac = (local % halfBeatFrames) / halfBeatFrames;
  const rawStep = seg(frac, 0.12, 0.58);
  const stepFrac = 0.72 * rawStep + 0.28 * EASE.snap(rawStep);
  const escapeAngle = 25.0 + (halfIdx + stepFrac) * beatStep;
  return {
    escapeAngle,
    palletAngle: (halfIdx % 2 === 0 ? -1 : 1) * 0.19,
    balanceAngle: Math.sin(cycles * Math.PI * 2) * 1.36,
    springScale: 1 + 0.08 * Math.sin(cycles * Math.PI * 2),
    barrelAngle: escapeAngle * 0.14,
    thirdAngle: -escapeAngle * 0.42,
    secondsAngle: 2.4 + (halfIdx + stepFrac) * ((Math.PI * 2) / 120),
    entryGlow: halfIdx % 2 === 0 ? 0.7 : 0,
    exitGlow: halfIdx % 2 === 1 ? 0.7 : 0,
    barrelGlow: seg(frame, s.b5.powerMark, s.b5.lockReleaseMark) * 0.65,
    springGlow: seg(frame, s.b5.rhythmMark, s.b5.to) * 0.55,
  };
}

const AnatomyDemoScene: React.FC = () => {
  const {frame, width, height, time} = useFilm();
  const s = buildSchedule(time);

  const beatId: 'B01' | 'B02' | 'B03' | 'B04' | 'B05' =
    frame <= s.b1.to
      ? 'B01'
      : frame <= s.b2.to
        ? 'B02'
        : frame <= s.b3.to
          ? 'B03'
          : frame <= s.b4.to
            ? 'B04'
            : 'B05';

  const activeCamera = s.cameras[beatId];
  const camPose = continuousAnatomyPose(frame, s);
  const kin = computeKinematics(frame, s);

  const inExplode = beatId === 'B02';
  const inReassemble = beatId === 'B05';
  const explodedOpen = beatId === 'B03' || beatId === 'B04';

  const explodeStart = inExplode ? s.explodeB2.startFrame : inReassemble ? s.reassembleB5.startFrame : 1;
  const explodeEnd = inExplode ? s.explodeB2.endFrame : inReassemble ? s.reassembleB5.endFrame : 1;
  const explodeReverse = inReassemble;

  const b4HalfTick = Math.floor(((frame - s.b4.from) % 30) / 3.75);

  const dialRetracted = explodedOpen || (inExplode && frame > s.explodeB2.startFrame + 36);
  const assemblyParts = [
    {
      id: 'mainspring-barrel',
      base: [-1.52, 0.08, -0.44] as Vector3Tuple,
      axis: [0, 1, 0] as Vector3Tuple,
      travel: inExplode || inReassemble ? 0.55 : 0,
      children: <MainspringBarrel angle={kin.barrelAngle} glow={kin.barrelGlow} />,
    },
    {
      id: 'center-wheel',
      base: [-0.36, 0.16, -0.6] as Vector3Tuple,
      axis: [0, 1, 0] as Vector3Tuple,
      travel: inExplode || inReassemble ? 0.88 : 0,
      children: <MachinedGear radius={0.72} bore={0.22} teeth={16} depth={0.12} material="brass" angle={kin.thirdAngle * 0.6} />,
    },
    {
      id: 'third-wheel',
      base: [0.34, 0.2, -0.88] as Vector3Tuple,
      axis: [0, 1, 0] as Vector3Tuple,
      travel: inExplode || inReassemble ? 1.05 : 0,
      children: <MachinedGear radius={0.56} bore={0.18} teeth={12} depth={0.11} material="steel" angle={kin.thirdAngle} />,
    },
    {
      id: 'escape-wheel',
      base: [0.46, 0.22, 0.26] as Vector3Tuple,
      axis: [0, 1, 0] as Vector3Tuple,
      travel: inExplode || inReassemble ? 0.46 : 0,
      children: (
        <ClubToothEscapeWheel
          angle={kin.escapeAngle}
          emissive={beatId === 'B03' ? ANATOMY.amber : '#000000'}
          emissiveIntensity={beatId === 'B03' ? seg(frame, s.b3.impulseMark - 10, s.b3.relockMark) * 0.45 : 0}
        />
      ),
    },
    {
      id: 'pallet-fork',
      base: [1.3, 0.24, 0.56] as Vector3Tuple,
      axis: [0, 1, 0] as Vector3Tuple,
      travel: inExplode || inReassemble ? 0.52 : 0,
      children: <PalletForkAssembly rockAngle={kin.palletAngle} entryGlow={kin.entryGlow} exitGlow={kin.exitGlow} />,
    },
    {
      id: 'balance-wheel',
      base: [2.1, 0.44, -0.14] as Vector3Tuple,
      axis: [0, 1, 0] as Vector3Tuple,
      travel: inExplode || inReassemble ? 0.92 : 0,
      children: <BalanceWheelAssembly angle={kin.balanceAngle} springScale={kin.springScale} springGlow={kin.springGlow} />,
    },
    ...(!dialRetracted
      ? [
          {
            id: 'dial-ring',
            base: [0, 0.88, 0] as Vector3Tuple,
            axis: [0, 1, 0] as Vector3Tuple,
            travel: inExplode || inReassemble ? 1.65 : 0,
            children: <SkeletonDialRing secondsAngle={kin.secondsAngle} />,
          },
        ]
      : []),
  ];

  const fitBox = (label: LeaderLabel): LeaderLabel => {
    const baseAnchor: Vector3Tuple =
      label.id === 'b3-unlock'
        ? [1.3, 0.28, 0.56]
        : label.id === 'b5-summary'
          ? [2.1, 0.48, -0.14]
          : 'worldAnchor' in label
            ? label.worldAnchor
            : [0, 0, 0];
    const anchor = projectAnatomyPosePoint(baseAnchor, camPose, width, height);
    return {...label, anchor};
  };

  const fitCaliper = (cal: CaliperLabel): CaliperLabel => cal;

  return (
    <>
      <AnatomyThreeStage camera={activeCamera} cameraPose={camPose} hudSpec="CAL. 28800 VPH · 4 HZ · SWISS LEVER">
        <mesh position={[0, -0.56, 0]}>
          <cylinderGeometry args={[5.4, 5.6, 0.14, 48]} />
          <meshStandardMaterial color="#1d2c3d" metalness={0.42} roughness={0.48} />
        </mesh>
        <mesh position={[0, -0.48, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.45, 0.02, 10, 64]} />
          <meshStandardMaterial color={ANATOMY.cyan} emissive={ANATOMY.cyan} emissiveIntensity={0.35} />
        </mesh>

        <HorologicalMainplate radius={2.74} height={0.24} />

        <CutawayHousing position={[0, 0.08, 0]} radius={2.66} height={0.62} wall={0.18} startAngle={0.95} sweep={4.35} material="aluminum" />

        {Array.from({length: 8}, (_, i) => {
          const a = (i * Math.PI * 2) / 8 + 0.2;
          return (
            <group key={i} position={[2.38 * Math.cos(a), -0.18, 2.38 * Math.sin(a)]}>
              <mesh>
                <cylinderGeometry args={[0.088, 0.088, 0.09, 12]} />
                <meshStandardMaterial {...MACHINED.steel} />
              </mesh>
              <mesh position={[0, 0.048, 0]} rotation={[0, a, 0]}>
                <boxGeometry args={[0.13, 0.012, 0.022]} />
                <meshStandardMaterial {...MACHINED.bluedSteel} />
              </mesh>
            </group>
          );
        })}
        {[
          [-1.52, -0.44, 0.14, 0.78],
          [-0.36, -0.6, 0.09, 1.15],
          [0.34, -0.88, 0.08, 1.32],
          [0.46, 0.26, 0.075, 0.76],
          [1.3, 0.56, 0.065, 0.84],
          [2.1, -0.14, 0.08, 1.36],
        ].map(([ax, az, ar, expH], idx) => {
          const arborH = inExplode || explodedOpen || inReassemble ? expH : 0.28;
          return (
            <group key={`arbor-${idx}`} position={[ax, -0.22, az]}>
              <ContactAoDisc radius={ar * 4.5} y={0.005} />
              <mesh position={[0, arborH / 2, 0]}>
                <cylinderGeometry args={[ar * 0.62, ar * 0.68, arborH, 16]} />
                <meshStandardMaterial {...MACHINED.steel} />
              </mesh>
            </group>
          );
        })}
        {[
          [0.98, 0.86],
          [0.98, 0.22],
        ].map(([bx, bz], idx) => (
          <group key={idx} position={[bx, -0.22, bz]}>
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[0.064, 0.07, 0.04, 16]} />
              <meshStandardMaterial {...MACHINED.goldChaton} />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <cylinderGeometry args={[0.036, 0.036, 0.24, 14]} />
              <meshStandardMaterial {...MACHINED.bluedSteel} />
            </mesh>
          </group>
        ))}

        {/* Diagnostic X-ray rings locked to active mechanical contact zones */}
        {beatId === 'B01' && <XrayHighlightPart {...s.xrays.b1Lock} position={[1.12, 0.32, 0.48]} radius={0.66} tone="amber" />}
        {beatId === 'B02' && <XrayHighlightPart {...s.xrays.b2Torque} position={[0.68, 0.62, 0.34]} radius={0.82} tone="cyan" />}
        {beatId === 'B03' && <XrayHighlightPart {...s.xrays.b3Impulse} position={[0.9, 0.32, 0.42]} radius={0.74} tone="amber" />}
        {beatId === 'B04' && <XrayHighlightPart {...s.xrays.b4Spring} position={[2.08, 0.52, -0.14]} radius={0.94} tone="cyan" />}

        <ExplodedAssembly
          startFrame={explodedOpen ? 1 : explodeStart}
          endFrame={explodedOpen ? 2 : explodeEnd}
          reverse={explodedOpen ? false : explodeReverse}
          parts={assemblyParts}
        />
      </AnatomyThreeStage>

      {beatId === 'B03' && (() => {
        const pop = springTo(frame, s.b3.from, 0, 1, SPRING.snappy);
        return (
          <div
            aria-hidden
            style={{
              position: 'absolute',
              left: 590,
              top: 34,
              width: 740,
              padding: '12px 22px',
              boxSizing: 'border-box',
              opacity: clamp01(seg(frame, s.b3.from, s.b3.from + 5)),
              transform: `translateY(${((1 - pop) * 10).toFixed(1)}px) scale(${(0.95 + 0.05 * pop).toFixed(4)})`,
              background: ANATOMY.label,
              border: `1px solid ${ANATOMY.gridAxis}`,
              borderTop: `3px solid ${ANATOMY.amber}`,
              boxShadow: '0 10px 28px rgba(4, 8, 16, 0.55)',
              display: 'flex',
              justifyContent: 'space-between',
              fontFamily: FONT_MONO,
              fontWeight: 700,
              fontSize: 26,
              color: ANATOMY.ink,
            }}
          >
            <span style={{color: frame < s.b3.impulseMark ? ANATOMY.cyan : ANATOMY.edge}}>01 解锁</span>
            <span style={{color: frame >= s.b3.impulseMark && frame < s.b3.relockMark ? ANATOMY.amber : ANATOMY.edge}}>
              02 冲量补劲
            </span>
            <span style={{color: frame >= s.b3.relockMark ? ANATOMY.amber : ANATOMY.edge}}>03 再次锁止</span>
          </div>
        );
      })()}

      {beatId === 'B04' && (() => {
        const pop = springTo(frame, s.b4.from, 0, 1, SPRING.snappy);
        return (
          <div
            aria-hidden
            style={{
              position: 'absolute',
              left: 64,
              top: 112,
              width: 480,
              padding: '18px 22px',
              boxSizing: 'border-box',
              opacity: clamp01(seg(frame, s.b4.from, s.b4.from + 5)),
              transform: `translateY(${((1 - pop) * 10).toFixed(1)}px) scale(${(0.95 + 0.05 * pop).toFixed(4)})`,
              background: ANATOMY.label,
              border: `1px solid ${ANATOMY.gridAxis}`,
              borderLeft: `3px solid ${ANATOMY.cyan}`,
              boxShadow: '0 10px 28px rgba(4, 8, 16, 0.55)',
              fontFamily: FONT_MONO,
              fontWeight: 700,
              color: ANATOMY.ink,
            }}
          >
            <div style={{fontSize: 26, color: ANATOMY.cyan, marginBottom: 14}}>1 秒节拍分解 · 8 声 = 4 趟往返</div>
            <div style={{display: 'flex', gap: 8, marginBottom: 12}}>
              {Array.from({length: 8}, (_, i) => {
                const active = i <= b4HalfTick;
                const isGo = i % 2 === 0;
                return (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      height: 46,
                      background: active ? (isGo ? ANATOMY.cyan : ANATOMY.amber) : ANATOMY.bench,
                      border: `1px solid ${ANATOMY.gridAxis}`,
                      color: active ? ANATOMY.night : ANATOMY.edge,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 24,
                    }}
                  >
                    {isGo ? '去' : '回'}
                  </div>
                );
              })}
            </div>
            <div style={{display: 'flex', gap: 8}}>
              {[1, 2, 3, 4].map((cycle) => (
                <div
                  key={cycle}
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    borderTop: `2px solid ${b4HalfTick >= cycle * 2 - 1 ? ANATOMY.ink : ANATOMY.grid}`,
                    paddingTop: 6,
                    fontSize: 22,
                    color: b4HalfTick >= cycle * 2 - 1 ? ANATOMY.ink : ANATOMY.edge,
                  }}
                >
                  往返 {cycle}
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Registered HTML Leader Callouts locked directly onto continuous 3D camera pose */}
      {s.labels.map((label) => (
        <AnatomyLeaderCallout key={label.id} {...fitBox(label)} />
      ))}
      {s.calipers.map((cal) => (
        <VernierCaliperBar key={cal.id} {...fitCaliper(cal)} />
      ))}
      <AnatomySubtitles emphasis={['一秒被拦八次', '叉瓦', '锁面', '补一点劲', '每秒八声', '滴答']} />
    </>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'anatomy',
  slug: 'demo-anatomy',
  defaultAudioSrc: 'demo-audio/anatomy.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: AnatomyDemoScene,
});
