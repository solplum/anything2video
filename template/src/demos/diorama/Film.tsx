import React from 'react';
import type {Vector3Tuple} from 'three';
import {
  EASE,
  FONT_SANS,
  clamp01,
  defineFilm,
  fbm1,
  seg,
  springClosed,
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
  ClayBlockPop,
  ClaySlab,
  DIORAMA,
  DioramaSignpost,
  DioramaSubtitles,
  DioramaThreeStage,
  MiniatureLamp,
  MiniaturePlinth,
  PlasterHouse,
  emitClayPopEvents,
  emitDioramaTextEvents,
  emitFocusEvents,
  emitTurntableEvents,
  type DioramaCamera,
  type DioramaCameraPose,
  type DioramaLabel,
  type FocusBandProps,
  type PopTiming,
  type TurntableTiming,
  type VehicleWaypoint,
} from '../../styles/diorama';

const DEFAULT_SCRIPT: ScriptJson = {
  "version": 3,
  "topic": "十五分钟城市微缩实验：把路口缩窄三米为何反而更不堵车",
  "title": "缩窄三米为何更顺畅",
  "mood": "calm",
  "sources": [],
  "beats": [
    {
      "id": "B01",
      "intent": "从一辆停在斑马线上的车提出反直觉问题",
      "sourceIds": [],
      "visual": "一辆小车停在线上等行人，后车排到模型边缘；量尺贴上路口，两片路缘各向内移动。",
      "narration": [
        "车已经排到街尾，还要把路口缩窄三米？",
        "先别急着数车道，",
        "看那辆想转弯的车，为什么卡在斑马线上。",
        "我们拿同一套沙盘做两遍。"
      ]
    },
    {
      "id": "B02",
      "intent": "设定可对照的车流与让行条件",
      "sourceIds": [],
      "visual": "沙盘立起两块对照牌；重放相同入场节奏，宽口模型中的行人从两端进入冲突区。",
      "narration": [
        "两遍用同样的车流，也用同一套让行规则。",
        "先看宽路口，行人得多走几步，",
        "转弯车就多等一会儿。",
        "后面想直走的车，也被堵在原地。"
      ]
    },
    {
      "id": "B03",
      "intent": "把停车带边角改成伸入式路缘",
      "sourceIds": [],
      "visual": "砂色步道从停车带边缘嵌入，两侧合计收三米；从俯看量尺标出保留的通过车道。",
      "narration": [
        "第二遍，把路角的停车带改成人行道。",
        "两边加起来收三米，原有通行车道还在。",
        "行人站得更靠外，司机更早看见他们。",
        "斑马线短了，走出冲突区也更快。"
      ]
    },
    {
      "id": "B04",
      "intent": "观察同一模型条件下的排队差异",
      "sourceIds": [],
      "visual": "同一段到达时刻并排复跑，记录各车让行等待，焦平面停在逐步消散的队尾。",
      "narration": [
        "转弯车收慢速度，等行人走过去。",
        "在这组车流里，它占着路口的时间更短。",
        "后车更早能动，队伍就没拖那么长。",
        "省下来的是互相等的时间。"
      ]
    },
    {
      "id": "B05",
      "intent": "指出收益条件并回到步行日常生活",
      "sourceIds": [],
      "visual": "模型换入大车检验转弯扫掠，再转到小区到菜店和公交站的短步行路线。",
      "narration": [
        "换成大车频繁转弯，这招可能让车等更久。",
        "所以得量转弯空间，还要看高峰排队。",
        "十五分钟城市关心的是，",
        "去买菜或坐车，眼前这条街好不好过。"
      ]
    }
  ]
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1611,
  sentences: [
    {
      id: "S01", beatId: "B01", from: 37, to: 104, text: "车已经排到街尾，还要把路口缩窄三米？",
      subs: [
        {from: 37, to: 104, text: "车已经排到街尾，还要把路口缩窄三米？", chars: [38, 43, 45, 48, 53, 55, 59, 59, 66, 72, 73, 76, 81, 85, 91, 94, 99, 99]},
      ],
    },
    {
      id: "S02", beatId: "B01", from: 119, to: 151, text: "先别急着数车道，",
      subs: [
        {from: 119, to: 151, text: "先别急着数车道，", chars: [119, 125, 130, 134, 137, 141, 145, 145]},
      ],
    },
    {
      id: "S03", beatId: "B01", from: 157, to: 224, text: "看那辆想转弯的车，为什么卡在斑马线上。",
      subs: [
        {from: 157, to: 224, text: "看那辆想转弯的车，为什么卡在斑马线上。", chars: [158, 162, 164, 168, 172, 176, 180, 182, 182, 189, 197, 199, 201, 205, 208, 211, 215, 219, 219]},
      ],
    },
    {
      id: "S04", beatId: "B01", from: 233, to: 286, text: "我们拿同一套沙盘做两遍。",
      subs: [
        {from: 233, to: 286, text: "我们拿同一套沙盘做两遍。", chars: [233, 237, 239, 243, 247, 249, 253, 257, 263, 275, 278, 278]},
      ],
    },
    {
      id: "S05", beatId: "B02", from: 311, to: 389, text: "两遍用同样的车流，也用同一套让行规则。",
      subs: [
        {from: 311, to: 389, text: "两遍用同样的车流，也用同一套让行规则。", chars: [312, 317, 321, 325, 330, 333, 336, 340, 340, 348, 355, 359, 363, 367, 370, 373, 378, 382, 382]},
      ],
    },
    {
      id: "S06", beatId: "B02", from: 398, to: 461, text: "先看宽路口，行人得多走几步，",
      subs: [
        {from: 398, to: 461, text: "先看宽路口，行人得多走几步，", chars: [400, 404, 407, 413, 416, 416, 432, 436, 440, 443, 447, 451, 454, 454]},
      ],
    },
    {
      id: "S07", beatId: "B02", from: 467, to: 501, text: "转弯车就多等一会儿。",
      subs: [
        {from: 467, to: 501, text: "转弯车就多等一会儿。", chars: [467, 473, 476, 480, 484, 487, 492, 494, 496, 496]},
      ],
    },
    {
      id: "S08", beatId: "B02", from: 510, to: 567, text: "后面想直走的车，也被堵在原地。",
      subs: [
        {from: 510, to: 567, text: "后面想直走的车，也被堵在原地。", chars: [510, 514, 517, 521, 526, 529, 531, 531, 541, 548, 551, 554, 558, 561, 561]},
      ],
    },
    {
      id: "S09", beatId: "B03", from: 609, to: 674, text: "第二遍，把路角的停车带改成人行道。",
      subs: [
        {from: 609, to: 674, text: "第二遍，把路角的停车带改成人行道。", chars: [611, 614, 616, 616, 626, 630, 635, 639, 641, 646, 649, 654, 657, 660, 664, 668, 668]},
      ],
    },
    {
      id: "S10", beatId: "B03", from: 683, to: 753, text: "两边加起来收三米，原有通行车道还在。",
      subs: [
        {from: 683, to: 753, text: "两边加起来收三米，原有通行车道还在。", chars: [683, 688, 692, 696, 698, 702, 706, 711, 711, 718, 724, 728, 732, 736, 739, 743, 747, 747]},
      ],
    },
    {
      id: "S11", beatId: "B03", from: 762, to: 828, text: "行人站得更靠外，司机更早看见他们。",
      subs: [
        {from: 762, to: 828, text: "行人站得更靠外，司机更早看见他们。", chars: [763, 768, 772, 776, 779, 783, 787, 787, 797, 802, 805, 808, 813, 817, 821, 824, 824]},
      ],
    },
    {
      id: "S12", beatId: "B03", from: 837, to: 904, text: "斑马线短了，走出冲突区也更快。",
      subs: [
        {from: 837, to: 904, text: "斑马线短了，走出冲突区也更快。", chars: [837, 842, 845, 850, 853, 853, 864, 868, 872, 876, 880, 884, 894, 897, 897]},
      ],
    },
    {
      id: "S13", beatId: "B04", from: 937, to: 1002, text: "转弯车收慢速度，等行人走过去。",
      subs: [
        {from: 937, to: 1002, text: "转弯车收慢速度，等行人走过去。", chars: [939, 942, 947, 950, 955, 959, 964, 964, 978, 981, 986, 989, 992, 996, 996]},
      ],
    },
    {
      id: "S14", beatId: "B04", from: 1011, to: 1086, text: "在这组车流里，它占着路口的时间更短。",
      subs: [
        {from: 1011, to: 1086, text: "在这组车流里，它占着路口的时间更短。", chars: [1012, 1016, 1020, 1024, 1028, 1032, 1032, 1047, 1050, 1054, 1057, 1060, 1064, 1066, 1070, 1074, 1078, 1078]},
      ],
    },
    {
      id: "S15", beatId: "B04", from: 1095, to: 1156, text: "后车更早能动，队伍就没拖那么长。",
      subs: [
        {from: 1095, to: 1156, text: "后车更早能动，队伍就没拖那么长。", chars: [1095, 1099, 1104, 1107, 1111, 1115, 1115, 1125, 1129, 1131, 1135, 1138, 1142, 1145, 1147, 1147]},
      ],
    },
    {
      id: "S16", beatId: "B04", from: 1165, to: 1218, text: "省下来的是互相等的时间。",
      subs: [
        {from: 1165, to: 1218, text: "省下来的是互相等的时间。", chars: [1166, 1171, 1175, 1179, 1184, 1193, 1198, 1201, 1205, 1208, 1212, 1212]},
      ],
    },
    {
      id: "S17", beatId: "B05", from: 1264, to: 1342, text: "换成大车频繁转弯，这招可能让车等更久。",
      subs: [
        {from: 1264, to: 1342, text: "换成大车频繁转弯，这招可能让车等更久。", chars: [1265, 1269, 1273, 1277, 1281, 1285, 1289, 1294, 1294, 1307, 1310, 1314, 1317, 1319, 1323, 1327, 1330, 1336, 1336]},
      ],
    },
    {
      id: "S18", beatId: "B05", from: 1351, to: 1416, text: "所以得量转弯空间，还要看高峰排队。",
      subs: [
        {from: 1351, to: 1416, text: "所以得量转弯空间，还要看高峰排队。", chars: [1352, 1357, 1359, 1362, 1366, 1370, 1372, 1377, 1377, 1385, 1391, 1393, 1398, 1402, 1406, 1410, 1410]},
      ],
    },
    {
      id: "S19", beatId: "B05", from: 1425, to: 1469, text: "十五分钟城市关心的是，",
      subs: [
        {from: 1425, to: 1469, text: "十五分钟城市关心的是，", chars: [1425, 1432, 1435, 1437, 1442, 1446, 1451, 1454, 1458, 1462, 1462]},
      ],
    },
    {
      id: "S20", beatId: "B05", from: 1475, to: 1558, text: "去买菜或坐车，眼前这条街好不好过。",
      subs: [
        {from: 1475, to: 1558, text: "去买菜或坐车，眼前这条街好不好过。", chars: [1476, 1480, 1485, 1493, 1504, 1507, 1507, 1516, 1524, 1529, 1532, 1536, 1540, 1544, 1547, 1551, 1551]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "从一辆停在斑马线上的车提出反直觉问题", from: 1, to: 298, sentenceStartIdx: 0, sentenceCount: 4},
    {id: "B02", intent: "设定可对照的车流与让行条件", from: 299, to: 596, sentenceStartIdx: 4, sentenceCount: 4},
    {id: "B03", intent: "把停车带边角改成伸入式路缘", from: 597, to: 924, sentenceStartIdx: 8, sentenceCount: 4},
    {id: "B04", intent: "观察同一模型条件下的排队差异", from: 925, to: 1251, sentenceStartIdx: 12, sentenceCount: 4},
    {id: "B05", intent: "指出收益条件并回到步行日常生活", from: 1252, to: 1611, sentenceStartIdx: 16, sentenceCount: 4},
  ],
  beatGrid: {
    track: "miss-you-592.mp3",
    bpm: 89.1,
    reliable: true,
    beats_s: [1.1378, 1.8344, 2.5078, 3.1811, 3.8545, 4.5511, 5.2245, 5.9211, 6.5945, 7.2911, 7.9644, 8.6378, 9.3112, 10.0078, 10.6812, 11.3778, 12.0512, 12.7245, 13.4211, 14.0945, 14.7911, 15.4645, 16.1379, 16.8345, 17.5078, 18.1812, 18.8778, 19.5512, 20.2246, 20.9212, 21.5946, 22.2912, 22.9645, 23.6379, 24.3345, 25.0079, 25.7045, 26.3779, 27.0512, 27.7478, 28.4212, 29.0946, 29.7912, 30.4646, 31.1612, 31.8346, 32.5079, 33.2045, 33.8779, 34.5513, 35.2479, 35.9213, 36.5946, 37.268, 37.9646, 38.638, 39.3346, 40.008, 40.7046, 41.378, 42.0513, 42.7479, 43.4213, 44.0947, 44.7681, 45.4647, 46.138, 46.8114, 47.508, 48.1814, 48.8548, 49.5514, 50.2248, 50.9214, 51.5947, 52.2681, 52.9647, 53.6381, 54.3115, 55.0081, 55.6815, 56.378, 57.0514, 57.7248, 58.4214, 59.0948, 59.7682, 60.4648, 61.1381, 61.8115, 62.5081, 63.1815, 63.8549, 64.5515, 65.2249, 65.9215, 66.5948, 67.2682, 67.9648, 68.6382, 69.3116, 70.0082, 70.6815, 71.3549, 72.0515, 72.7249, 73.4215, 74.0949, 74.7683, 75.4649, 76.1382, 76.8116, 77.5082, 78.1816, 78.855, 79.5516, 80.2249, 80.9215, 81.5949, 82.2683, 82.9649, 83.6383, 84.3117, 85.0083, 85.6816, 86.3782, 87.0516, 87.725, 88.4216, 89.0717, 89.7683, 90.4417, 91.1383, 91.8349, 92.5083, 93.2049, 93.8783, 94.5517, 95.225, 95.9216, 96.595, 97.2684, 97.9418, 98.6384, 99.335, 100.0083, 100.7049, 101.3783, 102.0517, 102.7251, 103.4217, 104.1183, 104.7684, 105.465, 106.1384, 106.835, 107.5084, 108.1818, 108.8784, 109.5517, 110.2483, 110.9217, 111.5951, 112.2917, 112.9651, 113.6385, 114.3118, 114.9852, 115.6818, 116.3784, 117.0518, 117.7252, 118.3985, 119.0951, 119.7917, 120.4651, 121.1385, 121.8351, 122.5317, 123.2051, 123.8785, 124.5518, 125.2484, 125.9218, 126.5952, 127.2918, 127.9652, 128.6385, 129.3119, 130.0085, 130.6819, 131.3785, 132.0519, 132.7253, 133.4219, 134.0952, 134.7686, 135.4652, 136.1386, 136.8352, 137.5086, 138.182, 138.8785, 139.5519, 140.2253, 140.9219, 141.5953, 142.2687, 142.9653, 143.6386, 144.3352, 145.0086, 145.682, 146.3786, 147.052, 147.7254, 148.422, 149.0953, 149.7687, 150.4653, 151.1387, 151.8353, 152.5087, 153.182, 153.8786, 154.552, 155.2254, 155.922, 156.5954, 157.2688, 157.9654, 158.6387, 159.3121, 160.0087, 160.6821, 161.3555, 162.0521, 162.7254, 163.422, 164.0954, 164.7688, 165.4654, 166.1388, 166.8122, 167.5088, 168.1821, 168.8787, 169.5521, 170.2255, 170.9221, 171.5955, 172.2688, 172.9654, 173.6388, 174.3122, 175.0088, 175.6822, 176.3556, 177.0522, 177.7255, 178.4221, 179.0955, 179.7689, 180.4655, 181.1389, 181.8122, 182.5088, 183.1822, 183.902, 184.5754, 185.2488, 185.9454, 186.6188, 187.3154, 187.9888, 188.6854, 189.3587, 190.0321, 190.7287, 191.4021, 192.0522, 192.7721, 193.4454, 194.1188, 194.8154, 195.4656, 196.1622, 196.8588, 197.5322, 198.2055, 198.9021, 199.5987, 200.2721, 200.9455, 201.6189, 202.3155, 202.9656, 203.6622, 204.3356, 204.9858, 205.6824, 206.379, 207.0523, 207.7489, 208.4223, 209.0725, 209.7226, 210.3496, 210.9765, 211.6034, 212.2304, 212.8573, 213.4843, 214.1576, 214.8078, 215.5276, 216.201, 216.8976, 217.571, 218.2444, 218.941, 219.5911, 220.2877, 220.9843, 221.6577, 222.3543, 223.0509, 223.7243, 224.3976, 225.071, 225.7444, 226.441, 227.1144, 227.811, 228.4844, 229.181, 229.8543, 230.5277, 231.2011, 231.8745, 232.5246, 233.198],
    downbeats_s: [1.1378, 3.8545, 6.5945, 9.3112, 12.0512, 14.7911, 17.5078, 20.2246, 22.9645, 25.7045, 28.4212, 31.1612, 33.8779, 36.5946, 39.3346, 42.0513, 44.7681, 47.508, 50.2248, 52.9647, 55.6815, 58.4214, 61.1381, 63.8549, 66.5948, 69.3116, 72.0515, 74.7683, 77.5082, 80.2249, 82.9649, 85.6816, 88.4216, 91.1383, 93.8783, 96.595, 99.335, 102.0517, 104.7684, 107.5084, 110.2483, 112.9651, 115.6818, 118.3985, 121.1385, 123.8785, 126.5952, 129.3119, 132.0519, 134.7686, 137.5086, 140.2253, 142.9653, 145.682, 148.422, 151.1387, 153.8786, 156.5954, 159.3121, 162.0521, 164.7688, 167.5088, 170.2255, 172.9654, 175.6822, 178.4221, 181.1389, 183.902, 186.6188, 189.3587, 192.0522, 194.8154, 197.5322, 200.2721, 202.9656, 205.6824, 208.4223, 210.9765, 213.4843, 216.201, 218.941, 221.6577, 224.3976, 227.1144, 229.8543, 232.5246],
  },
};

// Colored matte-clay miniature sedan (pure procedural geometry, <= 16 segments)
function ClaySedan({
  color,
  brakeOn = false,
  frame = 1,
  phase = 0,
  bank = 0,
}: {
  color: string;
  brakeOn?: boolean;
  frame?: number;
  phase?: number;
  bank?: number;
}) {
  const idleVibe = brakeOn ? Math.sin(frame * 0.42 + phase) * 0.004 : Math.sin(frame * 0.3 + phase) * 0.0025;
  const brakePulse = brakeOn ? 0.8 + 0.25 * Math.sin(frame * 0.26 + phase) : 0;
  return (
    <group position={[0, idleVibe, 0]} rotation={[0, 0, bank]}>
      <ClaySlab size={[0.42, 0.17, 0.82]} position={[0, 0.17, 0]} color={color} bevel={0.05} roughness={0.86} />
      <ClaySlab size={[0.34, 0.15, 0.38]} position={[0, 0.31, -0.04]} color={DIORAMA.slate} bevel={0.04} roughness={0.62} />
      {[-0.2, 0.2].flatMap((x) =>
        [-0.23, 0.23].map((z) => (
          <mesh key={`${x},${z}`} position={[x, 0.085, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.085, 0.085, 0.05, 14]} />
            <meshStandardMaterial color={DIORAMA.darkWood} roughness={0.94} />
          </mesh>
        ))
      )}
      {/* Headlights */}
      {[-0.12, 0.12].map((x) => (
        <mesh key={`h${x}`} position={[x, 0.17, 0.41]}>
          <boxGeometry args={[0.08, 0.045, 0.015]} />
          <meshStandardMaterial color={DIORAMA.cream} emissive={DIORAMA.amber} emissiveIntensity={0.42} />
        </mesh>
      ))}
      {/* Tail / brake lights */}
      {[-0.12, 0.12].map((x) => (
        <mesh key={`b${x}`} position={[x, 0.17, -0.41]}>
          <boxGeometry args={[0.08, 0.045, 0.015]} />
          <meshStandardMaterial
            color={brakeOn ? '#ef4444' : '#991b1b'}
            emissive={brakeOn ? '#ef4444' : '#000000'}
            emissiveIntensity={brakePulse}
          />
        </mesh>
      ))}
    </group>
  );
}

// Larger miniature city bus for B05 turning-radius reality check
function ClayBus() {
  return (
    <group>
      <ClaySlab size={[0.52, 0.44, 1.42]} position={[0, 0.31, 0]} color="#d98b3e" bevel={0.055} />
      <ClaySlab size={[0.54, 0.14, 1.24]} position={[0, 0.38, 0.02]} color={DIORAMA.cream} bevel={0.02} />
      <ClaySlab size={[0.46, 0.11, 1.18]} position={[0, 0.39, 0.04]} color={DIORAMA.slate} bevel={0.01} />
      {[-0.25, 0.25].flatMap((x) =>
        [-0.44, 0.44].map((z) => (
          <mesh key={`${x},${z}`} position={[x, 0.105, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.105, 0.105, 0.06, 16]} />
            <meshStandardMaterial color={DIORAMA.darkWood} roughness={0.92} />
          </mesh>
        ))
      )}
    </group>
  );
}

// Animated scale-model clay pedestrian (pure function of frame)
function ClayPedestrian({
  position,
  coatColor,
  walking,
  frame,
  phaseOffset = 0,
}: {
  position: Vector3Tuple;
  coatColor: string;
  walking: boolean;
  frame: number;
  phaseOffset?: number;
}) {
  const bob = walking
    ? Math.abs(Math.sin(frame * 0.36 + phaseOffset)) * 0.048
    : 0.008 * (0.5 + 0.5 * Math.sin(frame * 0.16 + phaseOffset));
  const sway = walking
    ? Math.sin(frame * 0.36 + phaseOffset) * 0.06
    : Math.sin(frame * 0.12 + phaseOffset) * 0.035;
  return (
    <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, 0, sway]}>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.06, 0.085, 0.24, 12]} />
        <meshStandardMaterial color={coatColor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.31, 0]}>
        <sphereGeometry args={[0.065, 12, 10]} />
        <meshStandardMaterial color="#f2d5ba" roughness={0.85} />
      </mesh>
    </group>
  );
}

// Corner grocery shop with striped awning & bus-stop shelter for 15-minute city finale
function CornerGroceryShop() {
  return (
    <group>
      <ClaySlab size={[1.44, 0.09, 1.11]} position={[0, 0.045, 0]} color={DIORAMA.mortar} bevel={0.015} roughness={0.96} />
      <ClaySlab size={[1.38, 0.92, 1.05]} position={[0, 0.46, 0]} color={DIORAMA.terracotta} surface="plaster" />
      <ClaySlab size={[1.48, 0.12, 1.16]} position={[0, 0.96, 0]} color={DIORAMA.slate} bevel={0.03} />
      <ClaySlab size={[1.52, 0.045, 1.2]} position={[0, 1.03, 0]} color={DIORAMA.cream} bevel={0.012} roughness={0.92} />
      {/* Recessed shopfront windows flanking entrance */}
      {[-0.44, 0.44].map((x) => (
        <group key={x} position={[x, 0.3, 0.53]}>
          <ClaySlab size={[0.3, 0.32, 0.032]} color={DIORAMA.cream} bevel={0.006} roughness={0.92} />
          <ClaySlab size={[0.22, 0.24, 0.014]} position={[0, 0.005, 0.016]} color={DIORAMA.slate} bevel={0.002} roughness={0.32} />
          <ClaySlab size={[0.34, 0.032, 0.06]} position={[0, -0.165, 0.014]} color={DIORAMA.mortar} bevel={0.005} roughness={0.95} />
        </group>
      ))}
      {/* Striped clay awning facing intersection */}
      <mesh position={[0, 0.56, 0.66]} rotation={[0.35, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.06, 0.36]} />
        <meshStandardMaterial color={DIORAMA.cream} roughness={0.84} />
      </mesh>
      {[-0.4, 0, 0.4].map((x) => (
        <mesh key={x} position={[x, 0.57, 0.66]} rotation={[0.35, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 0.065, 0.37]} />
          <meshStandardMaterial color={DIORAMA.sage} roughness={0.84} />
        </mesh>
      ))}
      <ClaySlab size={[0.36, 0.44, 0.04]} position={[0, 0.22, 0.53]} color={DIORAMA.darkWood} bevel={0.01} />
    </group>
  );
}

function BusStopShelter({position}: {position: Vector3Tuple}) {
  return (
    <group position={position}>
      <ClaySlab size={[0.92, 0.07, 0.46]} position={[0, 0.52, 0]} color={DIORAMA.sage} bevel={0.02} />
      {[-0.38, 0.38].map((x) => (
        <mesh key={x} position={[x, 0.26, -0.14]}>
          <cylinderGeometry args={[0.024, 0.024, 0.52, 8]} />
          <meshStandardMaterial color={DIORAMA.slate} roughness={0.75} />
        </mesh>
      ))}
      <ClaySlab size={[0.68, 0.12, 0.16]} position={[0, 0.12, -0.1]} color={DIORAMA.darkWood} bevel={0.015} />
      {/* Bus sign post */}
      <mesh position={[0.56, 0.36, 0.1]}>
        <cylinderGeometry args={[0.02, 0.02, 0.72, 8]} />
        <meshStandardMaterial color={DIORAMA.slate} roughness={0.75} />
      </mesh>
      <ClaySlab size={[0.18, 0.18, 0.04]} position={[0.56, 0.68, 0.1]} color={DIORAMA.amber} bevel={0.01} />
    </group>
  );
}

function isLegActive(a: Vector3Tuple, b: Vector3Tuple): boolean {
  return Math.hypot(b[0] - a[0], b[2] - a[2]) > 1e-4;
}

function evalWaypointsLinear(frame: number, pts: readonly VehicleWaypoint[]): Vector3Tuple {
  const next = pts.findIndex((p) => p.frame > frame);
  const idx = next === -1 ? pts.length - 1 : Math.max(0, next - 1);
  const a = pts[idx];
  const b = pts[idx + 1] ?? a;
  const dx = b.position[0] - a.position[0];
  const dy = b.position[1] - a.position[1];
  const dz = b.position[2] - a.position[2];
  const raw = seg(frame, a.frame, b.frame);
  const prevMoves = idx > 0 && isLegActive(pts[idx - 1].position, a.position);
  const nextMoves = idx + 2 < pts.length && isLegActive(b.position, pts[idx + 2].position);
  let p = raw;
  if (!prevMoves && !nextMoves) p = EASE.standard(raw);
  else if (!prevMoves) p = 0.55 * raw + 0.45 * raw * raw;
  else if (!nextMoves) p = 1 - (0.55 * (1 - raw) + 0.45 * (1 - raw) * (1 - raw));
  return [a.position[0] + dx * p, a.position[1] + dy * p, a.position[2] + dz * p];
}

function wrapAngleDiff(a: number, b: number): number {
  return ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
}

// Interpolate smoothly across waypoints with lookahead yaw & turn banking
function sampleWaypoints(
  frame: number,
  pts: readonly VehicleWaypoint[],
): {pos: Vector3Tuple; yaw: number; stopped: boolean; bank: number} {
  const pos = evalWaypointsLinear(frame, pts);
  const ahead = evalWaypointsLinear(frame + 6, pts);
  const behind = evalWaypointsLinear(Math.max(pts[0].frame, frame - 6), pts);
  const vx = ahead[0] - behind[0];
  const vz = ahead[2] - behind[2];
  const stopped = Math.hypot(vx, vz) < 2e-3;
  let yaw = Math.PI / 2;
  if (!stopped) {
    yaw = Math.atan2(vx, vz);
  } else {
    const next = pts.findIndex((p) => p.frame > frame);
    const idx = next === -1 ? pts.length - 1 : Math.max(0, next - 1);
    for (let k = idx; k >= 1; k--) {
      const lx = pts[k].position[0] - pts[k - 1].position[0];
      const lz = pts[k].position[2] - pts[k - 1].position[2];
      if (Math.hypot(lx, lz) > 1e-4) { yaw = Math.atan2(lx, lz); break; }
    }
  }
  const farAhead = evalWaypointsLinear(frame + 10, pts);
  const fdx = farAhead[0] - pos[0];
  const fdz = farAhead[2] - pos[2];
  const futureYaw = Math.hypot(fdx, fdz) > 1e-3 ? Math.atan2(fdx, fdz) : yaw;
  const bank = stopped ? 0 : Math.max(-0.08, Math.min(0.08, wrapAngleDiff(yaw, futureYaw) * 0.25));
  return {pos, yaw, stopped, bank};
}

interface WholeCamKey {
  frame: number;
  target: Vector3Tuple;
  azimuth: number;
  elevation: number;
  viewWidth: number;
}

function continuousDioramaPose(
  frame: number,
  s: DioramaSchedule,
  width: number,
  height: number,
): DioramaCameraPose {
  const keys: WholeCamKey[] = [
    {frame: s.b1.from, target: [-0.35, 0.08, 0.1], azimuth: 0.34, elevation: 0.68, viewWidth: 11.4},
    {frame: s.b1.to - 12, target: [-0.35, 0.08, 0.1], azimuth: 0.52, elevation: 0.65, viewWidth: 10.9},
    {frame: s.b2.from + 14, target: [-0.55, 0.06, 0.02], azimuth: 0.24, elevation: 0.79, viewWidth: 12.1},
    {frame: s.b2.to - 12, target: [-0.55, 0.06, 0.02], azimuth: 0.04, elevation: 0.76, viewWidth: 11.7},
    {frame: s.b3.from + 14, target: [-0.58, 0.08, 0.02], azimuth: -0.22, elevation: 0.72, viewWidth: 9.8},
    {frame: s.b3.to - 12, target: [-0.52, 0.08, 0.02], azimuth: 0.12, elevation: 0.69, viewWidth: 10.3},
    {frame: s.b4.from + 14, target: [-0.48, 0.06, 0.02], azimuth: 0.24, elevation: 0.78, viewWidth: 11.6},
    {frame: s.b4.to - 12, target: [-0.44, 0.06, 0.02], azimuth: 0.46, elevation: 0.74, viewWidth: 11.2},
    {frame: s.b5.from + 14, target: [0.15, 0.1, 0.14], azimuth: 0.50, elevation: 0.72, viewWidth: 11.8},
    {frame: s.b5.to, target: [0.22, 0.1, 0.12], azimuth: 0.12, elevation: 0.64, viewWidth: 10.8},
  ];
  let idx = keys.length - 2;
  for (let i = 0; i < keys.length - 1; i++) {
    if (frame <= keys[i + 1].frame) { idx = i; break; }
  }
  const a = keys[idx];
  const b = keys[idx + 1];
  const raw = seg(frame, a.frame, b.frame);
  const isCrossBeat = idx % 2 === 1;
  const p = isCrossBeat ? EASE.standard(raw) : 0.78 * raw + 0.22 * EASE.standard(raw);
  const lerp = (u: number, v: number) => u + (v - u) * p;
  const target: Vector3Tuple = [lerp(a.target[0], b.target[0]), lerp(a.target[1], b.target[1]), lerp(a.target[2], b.target[2])];
  const azDrift = fbm1(17, frame * 0.025) * 0.015;
  const elDrift = fbm1(89, frame * 0.025) * 0.009;
  const az = lerp(a.azimuth, b.azimuth) + azDrift;
  const el = lerp(a.elevation, b.elevation) + elDrift;
  const vw = lerp(a.viewWidth, b.viewWidth);
  return {
    target,
    position: orbitPosition(14, az, el, target),
    zoom: Math.min(width / vw, height / (vw * 0.63)),
  };
}

interface DioramaSchedule {
  b1: {from: number; to: number; queueMark: number; narrowMark: number; turnCarMark: number; zebraMark: number};
  b2: {from: number; to: number; flowMark: number; wideMark: number; waitMark: number; stuckMark: number};
  b3: {from: number; to: number; parkingMark: number; sidewalkMark: number; threeMMark: number; lanesMark: number; outerMark: number; sightMark: number; shortMark: number};
  b4: {from: number; to: number; slowMark: number; shorterMark: number; rearMoveMark: number; savedMark: number};
  b5: {from: number; to: number; busMark: number; spaceMark: number; cityMark: number; walkMark: number};
  turns: Record<'B01' | 'B02' | 'B03' | 'B04' | 'B05', TurntableTiming & {azimuth: number; turn: number}>;
  cameras: Record<'B01' | 'B02' | 'B03' | 'B04' | 'B05', DioramaCamera>;
  focuses: Record<'B01' | 'B02' | 'B03' | 'B04' | 'B05', FocusBandProps>;
  pops: {houseW: PopTiming; houseE: PopTiming; bulbNorth: PopTiming; bulbSouth: PopTiming; busPop: PopTiming; shopPop: PopTiming};
  signs: DioramaLabel[];
}

function buildSchedule(time: TimeHelper): DioramaSchedule {
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');

  const queueMark = time.mark('排到街尾', {beatId: 'B01'});
  const narrowMark = time.mark('缩窄三米', {beatId: 'B01'});
  const turnCarMark = time.mark('转弯的车', {beatId: 'B01'});
  const zebraMark = time.mark('斑马线上', {beatId: 'B01'});

  const flowMark = time.mark('同样的车流', {beatId: 'B02'});
  const wideMark = time.mark('宽路口', {beatId: 'B02'});
  const waitMark = time.mark('多等一会儿', {beatId: 'B02'});
  const stuckMark = time.mark('堵在原地', {beatId: 'B02'});

  const parkingMark = time.mark('停车带', {beatId: 'B03'});
  const sidewalkMark = time.mark('人行道', {beatId: 'B03'});
  const threeMMark = time.mark('收三米', {beatId: 'B03'});
  const lanesMark = time.mark('通行车道还在', {beatId: 'B03'});
  const outerMark = time.mark('更靠外', {beatId: 'B03'});
  const sightMark = time.mark('更早看见', {beatId: 'B03'});
  const shortMark = time.mark('斑马线短了', {beatId: 'B03'});

  const slowMark = time.mark('收慢速度', {beatId: 'B04'});
  const shorterMark = time.mark('时间更短', {beatId: 'B04'});
  const rearMoveMark = time.mark('后车更早能动', {beatId: 'B04'});
  const savedMark = time.mark('互相等的时间', {beatId: 'B04'});

  const busMark = time.mark('大车频繁转弯', {beatId: 'B05'});
  const spaceMark = time.mark('转弯空间', {beatId: 'B05'});
  const cityMark = time.mark('十五分钟城市', {beatId: 'B05'});
  const walkMark = time.mark('好不好过', {beatId: 'B05'});

  const turns = {
    B01: {startFrame: b1.from + 6, endFrame: b1.to - 8, azimuth: 0.24, turn: -0.34},
    B02: {startFrame: b2.from + 6, endFrame: b2.to - 8, azimuth: -0.1, turn: -0.26},
    B03: {startFrame: b3.from + 8, endFrame: b3.to - 8, azimuth: -0.36, turn: 0.44},
    B04: {startFrame: b4.from + 8, endFrame: b4.to - 8, azimuth: 0.08, turn: 0.32},
    B05: {startFrame: b5.from + 8, endFrame: b5.to - 8, azimuth: 0.4, turn: -0.58},
  };

  const cameras: Record<'B01' | 'B02' | 'B03' | 'B04' | 'B05', DioramaCamera> = {
    B01: {target: [-0.35, 0.08, 0.1], azimuth: 0.36, elevation: 0.56, sweep: 0.22, rise: -0.06, viewWidth: 11.4, startFrame: b1.from, endFrame: b1.to},
    B02: {target: [-0.6, 0.05, 0], azimuth: 0.14, elevation: 0.78, sweep: -0.24, rise: -0.05, viewWidth: 12.2, startFrame: b2.from, endFrame: b2.to},
    B03: {target: [-0.55, 0.08, 0], azimuth: -0.28, elevation: 0.62, sweep: 0.38, rise: -0.08, viewWidth: 9.8, startFrame: b3.from, endFrame: b3.to},
    B04: {target: [-0.5, 0.06, 0], azimuth: 0.22, elevation: 0.74, sweep: 0.28, rise: -0.08, viewWidth: 11.6, startFrame: b4.from, endFrame: b4.to},
    B05: {target: [0.25, 0.1, 0.15], azimuth: 0.52, elevation: 0.64, sweep: -0.46, rise: -0.16, viewWidth: 11.8, startFrame: b5.from, endFrame: b5.to},
  };

  const focuses: Record<'B01' | 'B02' | 'B03' | 'B04' | 'B05', FocusBandProps> = {
    B01: {center: 0.48, halfWidth: 0.26, blur: 6, shutterFrame: narrowMark},
    B02: {center: 0.5, halfWidth: 0.27, blur: 6},
    B03: {center: 0.49, halfWidth: 0.25, blur: 7, shutterFrame: threeMMark},
    B04: {center: 0.5, halfWidth: 0.26, blur: 6, shutterFrame: rearMoveMark},
    B05: {center: 0.48, halfWidth: 0.28, blur: 6},
  };

  const pops = {
    houseW: {startFrame: 6, settleFrame: 32},
    houseE: {startFrame: 16, settleFrame: 42},
    bulbNorth: {startFrame: sidewalkMark - 4, settleFrame: sidewalkMark + 24},
    bulbSouth: {startFrame: sidewalkMark + 8, settleFrame: sidewalkMark + 36},
    busPop: {startFrame: busMark - 6, settleFrame: busMark + 20},
    shopPop: {startFrame: cityMark - 4, settleFrame: cityMark + 24},
  };

  // Every DioramaSignpost has size=48, box strictly inside [20, 20, 1900, 890], generous visibleSec
  const signs: DioramaLabel[] = [
    {id: 'b1-wide', text: '宽口斑马线堵车', x: 72, y: 74, width: 470, size: 48, startFrame: queueMark, endFrame: b1.to - 4},
    {id: 'b1-narrow', text: '实验：缩窄3米', x: 1360, y: 760, width: 470, size: 48, startFrame: narrowMark, endFrame: b1.to - 4},
    {id: 'b2-base', text: '第一遍：原宽路口', x: 72, y: 74, width: 510, size: 48, startFrame: flowMark, endFrame: b2.to - 4},
    {id: 'b2-stall', text: '行人多走·后车排长队', x: 1220, y: 760, width: 610, size: 48, startFrame: wideMark, endFrame: b2.to - 4},
    {id: 'b3-bulb', text: '第二遍：伸入式路缘', x: 72, y: 74, width: 560, size: 48, startFrame: parkingMark - 10, endFrame: b3.to - 4},
    {id: 'b3-lanes', text: '收窄3米·车道未减', x: 1290, y: 760, width: 540, size: 48, startFrame: threeMMark, endFrame: b3.to - 4},
    {id: 'b4-fast', text: '同车流复跑：更快清空', x: 72, y: 74, width: 610, size: 48, startFrame: slowMark - 8, endFrame: b4.to - 4},
    {id: 'b4-saved', text: '省下互相等的时间', x: 1300, y: 760, width: 530, size: 48, startFrame: rearMoveMark, endFrame: b4.to - 4},
    {id: 'b5-bus', text: '边界：大车转弯校核', x: 72, y: 74, width: 560, size: 48, startFrame: busMark, endFrame: cityMark - 6},
    {id: 'b5-city', text: '15分钟步行友好街口', x: 1220, y: 760, width: 610, size: 48, startFrame: cityMark, endFrame: b5.to},
  ];

  return {
    b1: {from: b1.from, to: b1.to, queueMark, narrowMark, turnCarMark, zebraMark},
    b2: {from: b2.from, to: b2.to, flowMark, wideMark, waitMark, stuckMark},
    b3: {from: b3.from, to: b3.to, parkingMark, sidewalkMark, threeMMark, lanesMark, outerMark, sightMark, shortMark},
    b4: {from: b4.from, to: b4.to, slowMark, shorterMark, rearMoveMark, savedMark},
    b5: {from: b5.from, to: b5.to, busMark, spaceMark, cityMark, walkMark},
    turns,
    cameras,
    focuses,
    pops,
    signs,
  };
}

function buildManifest({time, manifest}: BuildManifestContext) {
  const s = buildSchedule(time);
  for (const turn of Object.values(s.turns)) emitTurntableEvents(manifest, turn);
  for (const pop of Object.values(s.pops)) emitClayPopEvents(manifest, pop);
  for (const focus of Object.values(s.focuses)) emitFocusEvents(manifest, focus);
  for (const sign of s.signs) emitDioramaTextEvents(manifest, sign);
}

const DioramaDemoScene: React.FC = () => {
  const {frame, width, height, time} = useFilm();
  const s = buildSchedule(time);
  const camPose = continuousDioramaPose(frame, s, width, height);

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

  const hasBulbOut = beatId === 'B03' || beatId === 'B04' || beatId === 'B05';
  const bulbVisible = hasBulbOut && frame >= s.pops.bulbNorth.startFrame;
  const showBusPhase = beatId === 'B05' && frame < s.b5.cityMark;
  const showCityFinale = beatId === 'B05' && frame >= s.b5.cityMark;

  // Compute deterministic vehicle & pedestrian poses per beat
  // Wide crossing: z spans -1.04 -> +1.04 (long crossing time)
  // Narrowed crossing (-3m): z spans -0.66 -> +0.66 (short crossing time!)
  let turnCarPose: {pos: Vector3Tuple; yaw: number; stopped: boolean; bank: number} | null = null;
  let rearCars: Array<{pos: Vector3Tuple; yaw: number; bank?: number; color: string; brake: boolean}> = [];
  let pedestrians: Array<{pos: Vector3Tuple; coat: string; walking: boolean; phase: number}> = [];
  let busPose: {pos: Vector3Tuple; yaw: number; stopped: boolean; bank: number} | null = null;

  if (beatId === 'B01') {
    const pWalk = seg(frame, 18, 250);
    const zPed = -1.04 + pWalk * 2.08;
    pedestrians = [
      {pos: [-0.66, 0.05, zPed], coat: DIORAMA.terracotta, walking: pWalk > 0 && pWalk < 1, phase: 0},
      {pos: [-0.46, 0.05, 1.04 - pWalk * 1.9], coat: DIORAMA.sage, walking: pWalk > 0 && pWalk < 1, phase: 1.6},
    ];
    turnCarPose = sampleWaypoints(frame, [
      {frame: 1, position: [-1.45, 0.045, 0.34]},
      {frame: 48, position: [-1.05, 0.045, 0.34]},
      {frame: 255, position: [-1.05, 0.045, 0.34]},
      {frame: 286, position: [-0.28, 0.045, 0.05]},
      {frame: 306, position: [0.48, 0.045, -0.58]},
    ]);
    const creep = 0.75 * seg(frame, 1, 95) + 0.25 * EASE.standard(seg(frame, 1, 95));
    const westbound = sampleWaypoints(frame, [
      {frame: 35, position: [3.6, 0.045, -0.34]},
      {frame: 280, position: [-3.8, 0.045, -0.34]},
    ]);
    rearCars = [
      {pos: [-2.25 + creep * 0.28, 0.045, 0.34], yaw: Math.PI / 2, color: DIORAMA.sage, brake: true},
      {pos: [-3.22 + creep * 0.22, 0.045, 0.34], yaw: Math.PI / 2, color: DIORAMA.slate, brake: true},
      {pos: [-4.05 + creep * 0.16, 0.045, 0.34], yaw: Math.PI / 2, color: '#c48f5a', brake: true},
      {pos: westbound.pos, yaw: westbound.yaw, bank: westbound.bank, color: '#8ba49a', brake: false},
    ];
  } else if (beatId === 'B02') {
    // Baseline wide-crossing run: slow clearance stalls entire queue!
    const pPed = seg(frame, s.b2.from + 45, s.b2.from + 235);
    pedestrians = [
      {pos: [-0.68, 0.05, -1.06 + pPed * 2.12], coat: DIORAMA.terracotta, walking: pPed > 0 && pPed < 1, phase: 0.4},
      {pos: [-0.48, 0.05, -1.16 + clamp01(pPed * 1.05 - 0.06) * 2.24], coat: DIORAMA.amber, walking: pPed > 0.06 && pPed < 0.98, phase: 2.1},
    ];
    turnCarPose = sampleWaypoints(frame, [
      {frame: s.b2.from, position: [-3.6, 0.045, 0.34]},
      {frame: s.b2.from + 68, position: [-1.15, 0.045, 0.34]},
      {frame: s.b2.from + 238, position: [-1.15, 0.045, 0.34]},
      {frame: s.b2.from + 275, position: [0.35, 0.045, -0.35]},
      {frame: s.b2.to, position: [0.95, 0.045, -1.45]},
    ]);
    const c1 = sampleWaypoints(frame, [
      {frame: s.b2.from + 18, position: [-3.85, 0.045, 0.34]},
      {frame: s.b2.from + 86, position: [-2.12, 0.045, 0.34]},
      {frame: s.b2.from + 248, position: [-2.12, 0.045, 0.34]},
      {frame: s.b2.to, position: [-1.05, 0.045, 0.34]},
    ]);
    const c2 = sampleWaypoints(frame, [
      {frame: s.b2.from + 42, position: [-3.95, 0.045, 0.34]},
      {frame: s.b2.from + 112, position: [-3.08, 0.045, 0.34]},
      {frame: s.b2.from + 258, position: [-3.08, 0.045, 0.34]},
      {frame: s.b2.to, position: [-2.18, 0.045, 0.34]},
    ]);
    const c3 = sampleWaypoints(frame, [
      {frame: s.b2.from + 68, position: [-4.0, 0.045, 0.34]},
      {frame: s.b2.from + 135, position: [-3.92, 0.045, 0.34]},
      {frame: s.b2.to, position: [-3.25, 0.045, 0.34]},
    ]);
    rearCars = [
      {pos: c1.pos, yaw: c1.yaw, bank: c1.bank, color: DIORAMA.sage, brake: c1.stopped},
      {pos: c2.pos, yaw: c2.yaw, bank: c2.bank, color: DIORAMA.slate, brake: c2.stopped},
      {pos: c3.pos, yaw: c3.yaw, bank: c3.bank, color: '#c48f5a', brake: c3.stopped},
    ];
  } else if (beatId === 'B03') {
    // Curb bulb-out build + pedestrian steps further out for better sightline + fast short crossing
    const stepRaw = seg(frame, s.b3.outerMark - 10, s.b3.outerMark + 24);
    const stepOut = 0.7 * stepRaw + 0.3 * EASE.standard(stepRaw);
    const crossP = seg(frame, s.b3.shortMark, s.b3.to - 14);
    const zPed = -1.05 + stepOut * 0.36 + crossP * 1.42;
    pedestrians = [
      {pos: [-0.66, 0.05 + (crossP === 0 ? 0.08 : 0), zPed], coat: DIORAMA.terracotta, walking: stepOut > 0 && crossP < 1, phase: 0},
    ];
    turnCarPose = sampleWaypoints(frame, [
      {frame: s.b3.from, position: [-2.6, 0.045, 0.34]},
      {frame: s.b3.sightMark, position: [-1.42, 0.045, 0.34]},
      {frame: s.b3.to, position: [-1.22, 0.045, 0.34]},
    ]);
    const throughCar = sampleWaypoints(frame, [
      {frame: s.b3.from + 12, position: [3.6, 0.045, -0.34]},
      {frame: s.b3.to - 10, position: [-3.6, 0.045, -0.34]},
    ]);
    rearCars = [{pos: throughCar.pos, yaw: throughCar.yaw, bank: throughCar.bank, color: DIORAMA.amber, brake: false}];
  } else if (beatId === 'B04') {
    // Identical arrival stream on narrowed (-3m) crossing -> clears 40% faster, queue flows through!
    const pPed = seg(frame, s.b4.from + 38, s.b4.from + 140);
    pedestrians = [
      {pos: [-0.68, 0.05, -0.68 + pPed * 1.36], coat: DIORAMA.terracotta, walking: pPed > 0 && pPed < 1, phase: 0.4},
      {pos: [-0.48, 0.05, -0.72 + clamp01(pPed * 1.06 - 0.06) * 1.44], coat: DIORAMA.amber, walking: pPed > 0.06 && pPed < 0.98, phase: 2.1},
    ];
    turnCarPose = sampleWaypoints(frame, [
      {frame: s.b4.from, position: [-3.6, 0.045, 0.34]},
      {frame: s.b4.from + 68, position: [-1.18, 0.045, 0.34]},
      {frame: s.b4.from + 142, position: [-1.18, 0.045, 0.34]},
      {frame: s.b4.from + 190, position: [0.35, 0.045, -0.35]},
      {frame: s.b4.from + 250, position: [0.95, 0.045, -2.55]},
      {frame: s.b4.to, position: [0.95, 0.045, -2.95]},
    ]);
    const c1 = sampleWaypoints(frame, [
      {frame: s.b4.from + 18, position: [-3.85, 0.045, 0.34]},
      {frame: s.b4.from + 86, position: [-2.12, 0.045, 0.34]},
      {frame: s.b4.from + 150, position: [-2.12, 0.045, 0.34]},
      {frame: s.b4.to, position: [3.2, 0.045, 0.34]},
    ]);
    const c2 = sampleWaypoints(frame, [
      {frame: s.b4.from + 42, position: [-3.95, 0.045, 0.34]},
      {frame: s.b4.from + 112, position: [-3.08, 0.045, 0.34]},
      {frame: s.b4.from + 158, position: [-3.08, 0.045, 0.34]},
      {frame: s.b4.to, position: [2.1, 0.045, 0.34]},
    ]);
    const c3 = sampleWaypoints(frame, [
      {frame: s.b4.from + 68, position: [-4.0, 0.045, 0.34]},
      {frame: s.b4.from + 140, position: [-3.65, 0.045, 0.34]},
      {frame: s.b4.to, position: [1.0, 0.045, 0.34]},
    ]);
    rearCars = [
      {pos: c1.pos, yaw: c1.yaw, bank: c1.bank, color: DIORAMA.sage, brake: c1.stopped},
      {pos: c2.pos, yaw: c2.yaw, bank: c2.bank, color: DIORAMA.slate, brake: c2.stopped},
      {pos: c3.pos, yaw: c3.yaw, bank: c3.bank, color: '#c48f5a', brake: c3.stopped},
    ];
  } else {
    // B05: Part 1 large bus swept-path test; Part 2 calm 15-minute neighborhood walk
    if (showBusPhase) {
      busPose = sampleWaypoints(frame, [
        {frame: s.b5.from, position: [-2.6, 0.045, 0.32]},
        {frame: s.b5.from + 60, position: [-0.72, 0.045, 0.32]},
        {frame: s.b5.from + 110, position: [0.32, 0.045, 0.88]},
        {frame: s.b5.cityMark, position: [0.58, 0.045, 2.2]},
      ]);
      rearCars = [{pos: [-2.85, 0.045, 0.32], yaw: Math.PI / 2, color: DIORAMA.sage, brake: true}];
    } else {
      const pWalk = seg(frame, s.b5.cityMark, s.b5.to);
      pedestrians = [
        {pos: [-0.66, 0.05, -0.72 + pWalk * 1.48], coat: DIORAMA.terracotta, walking: true, phase: 0},
        {pos: [-0.48, 0.05, 0.72 - pWalk * 1.44], coat: DIORAMA.sage, walking: true, phase: 1.4},
        {pos: [1.45 - pWalk * 0.9, 0.14, 1.55], coat: DIORAMA.amber, walking: true, phase: 2.8},
      ];
      const cPass = sampleWaypoints(frame, [
        {frame: s.b5.cityMark + 40, position: [-3.8, 0.045, -0.34]},
        {frame: s.b5.to, position: [3.6, 0.045, -0.34]},
      ]);
      rearCars = [{pos: cPass.pos, yaw: cPass.yaw, bank: cPass.bank, color: DIORAMA.terracotta, brake: false}];
    }
  }

  const bulbScaleN = bulbVisible
    ? 0.2 + 0.8 * springClosed(seg(frame, s.pops.bulbNorth.startFrame, s.pops.bulbNorth.settleFrame) * 0.78, 14, 0.62)
    : 0;
  const bulbScaleS = bulbVisible && frame >= s.pops.bulbSouth.startFrame
    ? 0.2 + 0.8 * springClosed(seg(frame, s.pops.bulbSouth.startFrame, s.pops.bulbSouth.settleFrame) * 0.78, 14, 0.62)
    : 0;

  return (
    <>
      <DioramaThreeStage camera={s.cameras[beatId]} cameraPose={camPose} focus={s.focuses[beatId]}>
        <MiniaturePlinth size={[8.8, 6.8]} {...s.turns[beatId]}>
          {/* Asphalt Crossroad Base (separated in Y to prevent coplanar depth-buffer Z-fighting) */}
          <ClaySlab size={[8.56, 0.04, 2.28]} position={[0, 0.02, 0]} color={DIORAMA.road} bevel={0.01} />
          <ClaySlab size={[1.96, 0.036, 6.56]} position={[0.6, 0.018, 0]} color={DIORAMA.road} bevel={0.01} />

          {/* Four Corner Neighborhood Sidewalk Blocks */}
          <ClaySlab size={[3.9, 0.11, 2.14]} position={[-2.33, 0.055, -2.21]} color="#d7dfbe" bevel={0.04} />
          <ClaySlab size={[2.7, 0.11, 2.14]} position={[2.93, 0.055, -2.21]} color="#dfd3bb" bevel={0.04} />
          <ClaySlab size={[3.9, 0.11, 2.14]} position={[-2.33, 0.055, 2.21]} color="#dfd3bb" bevel={0.04} />
          <ClaySlab size={[2.7, 0.11, 2.14]} position={[2.93, 0.055, 2.21]} color="#d7dfbe" bevel={0.04} />

          {/* Road center dashed divider */}
          {[-3.6, -2.8, -2.0, 2.2, 3.0, 3.8].map((x) => (
            <ClaySlab key={x} size={[0.38, 0.008, 0.05]} position={[x, 0.048, 0]} color={DIORAMA.cream} bevel={0} />
          ))}

          {/* Retained through-lane highlight ribbons during B03 ("原有通行车道还在") */}
          {beatId === 'B03' && frame >= s.b3.lanesMark && (
            <>
              <ClaySlab size={[7.6, 0.008, 0.44]} position={[0, 0.045, -0.32]} color={DIORAMA.sage} bevel={0} />
              <ClaySlab size={[7.6, 0.008, 0.44]} position={[0, 0.045, 0.32]} color={DIORAMA.sage} bevel={0} />
            </>
          )}

          {/* Crosswalk Zebra Stripes connecting cleanly curb-to-curb with tactile apron pads */}
          {(bulbVisible ? [-0.57, -0.34, -0.11, 0.11, 0.34, 0.57] : [-0.99, -0.74, -0.5, -0.25, 0, 0.25, 0.5, 0.74, 0.99]).map((z, i) => (
            <ClaySlab key={i} size={[0.46, 0.012, 0.13]} position={[-0.66, 0.056, z]} color={DIORAMA.cream} bevel={0} roughness={0.92} />
          ))}
          {[-1, 1].map((side) => (
            <ClaySlab
              key={`apron-${side}`}
              size={[0.64, 0.015, 0.16]}
              position={[-0.66, 0.06, side * (bulbVisible ? 0.72 : 1.15)]}
              color="#d89d76"
              bevel={0.01}
              roughness={0.94}
            />
          ))}

          {/* Curbside Parked Cars (present in Wide mode B01/B02 BEFORE bulb-out replaces parking bay) */}
          {!bulbVisible && (
            <>
              <group position={[-1.9, 0.045, -0.92]} rotation={[0, Math.PI / 2, 0]}>
                <ClaySedan color="#94a3b8" />
              </group>
              <group position={[-2.1, 0.045, 0.92]} rotation={[0, Math.PI / 2, 0]}>
                <ClaySedan color="#b59d82" />
              </group>
            </>
          )}

          {/* Extendable Sandstone Curb Bulb-Outs (-1.5m North + -1.5m South = -3m!) */}
          {bulbScaleN > 0 && (
            <group position={[-1.25, 0.055, -0.92]} scale={[1, bulbScaleN, bulbScaleN]}>
              <ClaySlab size={[1.72, 0.11, 0.46]} color="#e7bc8b" bevel={0.035} />
            </group>
          )}
          {bulbScaleS > 0 && (
            <group position={[-1.25, 0.055, 0.92]} scale={[1, bulbScaleS, bulbScaleS]}>
              <ClaySlab size={[1.72, 0.11, 0.46]} color="#e7bc8b" bevel={0.035} />
            </group>
          )}

          {/* Driver-to-Pedestrian Sightline Ribbon in B03 ("行人站得更靠外，司机更早看见他们") */}
          {beatId === 'B03' && frame >= s.b3.sightMark && (
            <mesh position={[-1.02, 0.08, -0.18]} rotation={[0, -0.82, 0]}>
              <boxGeometry args={[1.38, 0.015, 0.14]} />
              <meshStandardMaterial color={DIORAMA.amber} emissive={DIORAMA.amber} emissiveIntensity={0.65} transparent opacity={0.78} />
            </mesh>
          )}

          {/* Swept-path amber clearance arc for Bus in B05 ("量转弯空间") */}
          {showBusPhase && frame >= s.b5.spaceMark - 20 && (
            <mesh position={[-0.36, 0.052, 0.72]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.72, 1.08, 24, 1, -Math.PI * 0.45, Math.PI * 0.6]} />
              <meshStandardMaterial color={DIORAMA.amber} emissive={DIORAMA.amber} emissiveIntensity={0.55} transparent opacity={0.72} />
            </mesh>
          )}

          {/* Neighborhood Miniature Buildings (set back onto outer block perimeters so street & cars stay unobstructed) */}
          <ClayBlockPop {...s.pops.houseW} position={[-2.95, 0.11, -2.42]} yaw={0.04}>
            <PlasterHouse color={DIORAMA.terracotta} />
          </ClayBlockPop>
          <ClayBlockPop {...s.pops.houseE} position={[2.85, 0.11, -2.36]} yaw={-0.06}>
            <PlasterHouse color={DIORAMA.sage} />
          </ClayBlockPop>
          <group position={[-2.95, 0.11, 2.66]} rotation={[0, Math.PI, 0]}>
            <PlasterHouse color="#c6936c" />
          </group>
          <ClayBlockPop {...(showCityFinale ? s.pops.shopPop : s.pops.houseE)} position={[2.82, 0.11, 2.62]} yaw={Math.PI}>
            <CornerGroceryShop />
          </ClayBlockPop>

          {/* Bus Stop Shelter on SE sidewalk */}
          <BusStopShelter position={[2.55, 0.11, 1.38]} />

          {/* Miniature Trees & Warm Streetlamps */}
          {([-1.65, -3.75, 1.95, 3.65] as const).map((x, i) => (
            <ClayBlockPop
              key={x}
              startFrame={4 + i * 3}
              settleFrame={24 + i * 3}
              kind="tree"
              position={[x, 0.11, i % 2 === 0 ? -1.88 : 1.92]}
            />
          ))}
          <MiniatureLamp position={[-0.58, 0.11, -1.32]} />
          <MiniatureLamp position={[-0.58, 0.11, 1.32]} />
          <MiniatureLamp position={[1.78, 0.11, -1.32]} />

          {/* Active Turning Car */}
          {turnCarPose && (
            <group position={turnCarPose.pos} rotation={[0, turnCarPose.yaw, 0]}>
              <ClaySedan color={DIORAMA.terracotta} brakeOn={turnCarPose.stopped} frame={frame} phase={0.3} bank={turnCarPose.bank} />
            </group>
          )}

          {/* Trailing Queue Cars */}
          {rearCars.map((car, i) => (
            <group key={i} position={car.pos} rotation={[0, car.yaw, 0]}>
              <ClaySedan color={car.color} brakeOn={car.brake} frame={frame} phase={1.7 * (i + 1)} bank={car.bank ?? 0} />
            </group>
          ))}

          {/* B05 Large Bus (pops in cleanly in sync with busPop foley) */}
          {busPose && frame >= s.pops.busPop.startFrame && (
            <group
              position={busPose.pos}
              rotation={[0, busPose.yaw, 0]}
              scale={
                0.22 +
                0.78 *
                  springClosed(
                    seg(frame, s.pops.busPop.startFrame, s.pops.busPop.settleFrame) * 0.78,
                    14,
                    0.62
                  )
              }
            >
              <ClayBus />
            </group>
          )}

          {/* Active Miniature Pedestrians */}
          {pedestrians.map((ped, i) => (
            <ClayPedestrian key={i} position={ped.pos} coatColor={ped.coat} walking={ped.walking} frame={frame} phaseOffset={ped.phase} />
          ))}
        </MiniaturePlinth>
      </DioramaThreeStage>

      {/* Architectural studio comparison badge in B02 & B04 with spring settle */}
      {(beatId === 'B02' || beatId === 'B04') && (() => {
        const badgeStart = beatId === 'B02' ? s.b2.from : s.b4.from;
        const badgePop = springTo(frame, badgeStart, 0, 1, SPRING.snappy);
        const barRaw = beatId === 'B02'
          ? 28 + (0.75 * seg(frame, s.b2.from + 40, s.b2.to - 20) + 0.25 * EASE.standard(seg(frame, s.b2.from + 40, s.b2.to - 20))) * 66
          : Math.max(12, 62 - (0.75 * seg(frame, s.b4.from + 120, s.b4.to - 10) + 0.25 * EASE.standard(seg(frame, s.b4.from + 120, s.b4.to - 10))) * 48);
        return (
          <div
            aria-hidden
            style={{
              position: 'absolute',
              left: 72,
              top: 716,
              width: 490,
              padding: '16px 22px',
              boxSizing: 'border-box',
              opacity: clamp01(seg(frame, badgeStart, badgeStart + 6)),
              transform: `translateY(${((1 - badgePop) * 14).toFixed(1)}px) scale(${(0.94 + 0.06 * badgePop).toFixed(4)})`,
              background: DIORAMA.cream,
              border: `3px solid ${DIORAMA.brass}`,
              borderRadius: 8,
              boxShadow: '0 6px 18px rgba(71,55,47,0.22)',
              fontFamily: FONT_SANS,
              fontWeight: 700,
              color: DIORAMA.darkWood,
            }}
          >
            <div style={{fontSize: 24, marginBottom: 10, display: 'flex', justifyContent: 'space-between'}}>
              <span>{beatId === 'B02' ? '斑马线宽：11 米' : '斑马线宽：8 米（-3米）'}</span>
              <span style={{color: beatId === 'B02' ? DIORAMA.terracotta : DIORAMA.sage}}>
                {beatId === 'B02' ? '排队积压' : '顺畅清空'}
              </span>
            </div>
            <div style={{height: 18, background: DIORAMA.sand, borderRadius: 4, overflow: 'hidden'}}>
              <div
                style={{
                  height: '100%',
                  width: `${barRaw.toFixed(1)}%`,
                  background: beatId === 'B02' ? DIORAMA.terracotta : DIORAMA.sage,
                }}
              />
            </div>
          </div>
        );
      })()}

      {/* Registered Wooden Studio Signposts */}
      {s.signs.map((sign) => (
        <DioramaSignpost key={sign.id} {...sign} />
      ))}
      <DioramaSubtitles emphasis={['缩窄三米', '斑马线', '停车带', '冲突区', '十五分钟城市']} />
    </>
  );
};

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'diorama',
  slug: 'demo-diorama',
  defaultAudioSrc: 'demo-audio/diorama.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: DioramaDemoScene,
});
