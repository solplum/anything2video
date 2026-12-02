import React from 'react';
import {
  FONT_MONO,
  FONT_NUM,
  FONT_SANS,
  cameraAt,
  defineFilm,
  easeOutCubic,
  easeOutExpo,
  seg,
  useFilm,
  type CameraKeyframe,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  BlurPushTransition,
  CalloutTag,
  DARK_TECH_COLORS,
  DarkTechStage,
  DarkTechSubtitles,
  FocusRack,
  GlowDataLine,
  LightSweepReveal,
  ParticleAssemble,
  TechHeadline,
  TelemetryCounter,
  WireframeToSolid,
  emitDarkTechTextEvents,
  ringTargets,
} from '../../styles/dark-tech';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: "GPS 定位为什么必须算上相对论",
  title: "GPS 定位为什么必须算上相对论",
  mood: "tech",
  sources: [],
  beats: [
    {
      id: "B01",
      intent: "以每天 38 微秒换算 11 公里偏差制造紧迫钩子",
      sourceIds: [],
      visual: "黑曜暗室光束扫亮 38 微秒与轨道卫星线框轮廓",
      narration: ["哪怕时钟每天只差一百万分之三十八秒，", "导航就把你扔进十多公里外的荒野。", "两万公里高空的卫星，时间每天都在偷跑。"],
    },
    {
      id: "B02",
      intent: "说明狭义相对论让高速绕地卫星时钟每天慢 7 微秒",
      sourceIds: [],
      visual: "卫星线框通电变实体，高速轨迹与 -7 微秒读数落定",
      narration: ["卫星以每秒近四公里的速度绕地飞驰，", "狭义相对论效应让它表盘每天慢了七微秒。", "跑得越快，时钟走得就越慢。"],
    },
    {
      id: "B03",
      intent: "焦平面切入高空弱引力场，说明广义相对论拨快 45 微秒",
      sourceIds: [],
      visual: "FocusRack 虚化切焦突出引力井高度差与 +45 微秒峰值",
      narration: ["但高空引力比地面弱了整整四倍，", "广义相对论反而把卫星钟拨快四十五微秒。", "引力更弱，时间流逝比地面更快。"],
    },
    {
      id: "B04",
      intent: "双曲线对冲算出净快 38 微秒与光速乘积 11 公里漂移",
      sourceIds: [],
      visual: "GlowDataLine 生长出净偏移曲线，11.4 公里误差随重音锁死",
      narration: ["一快一慢对冲后，每天依然净快三十八微秒。", "电波按光速飞奔，折算下来每天漂移十一公里！", "要是不校准，导航两天就会彻底失灵。"],
    },
    {
      id: "B05",
      intent: "揭晓地面预调晶体频率与星历纠偏，收束回人类精准导航",
      sourceIds: [],
      visual: "粒子凝聚锁定四星定位靶心并拉回全景暗台收束",
      narration: ["工程师发射前就把晶体振荡器频率刻意调慢，", "再配合轨道参数实时纠偏锁死时间基准。", "每一次精准转弯，背后都是相对论在算账。"],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1405,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 97,
      text: "哪怕时钟每天只差一百万分之三十八秒，",
      subs: [
        {from: 27, to: 97, text: "哪怕时钟每天只差一百万分之三十八秒，", chars: [28, 33, 36, 39, 44, 47, 51, 55, 59, 63, 67, 72, 75, 78, 82, 85, 89, 89]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 103,
      to: 166,
      text: "导航就把你扔进十多公里外的荒野。",
      subs: [
        {from: 103, to: 166, text: "导航就把你扔进十多公里外的荒野。", chars: [103, 109, 114, 117, 121, 124, 128, 133, 138, 142, 145, 148, 153, 155, 160, 160]},
      ],
    },
    {
      id: "S03",
      beatId: "B01",
      from: 175,
      to: 257,
      text: "两万公里高空的卫星，时间每天都在偷跑。",
      subs: [
        {from: 175, to: 257, text: "两万公里高空的卫星，时间每天都在偷跑。", chars: [176, 181, 186, 190, 193, 198, 202, 205, 208, 208, 216, 226, 229, 234, 238, 241, 245, 249, 249]},
      ],
    },
    {
      id: "S04",
      beatId: "B02",
      from: 282,
      to: 350,
      text: "卫星以每秒近四公里的速度绕地飞驰，",
      subs: [
        {from: 282, to: 350, text: "卫星以每秒近四公里的速度绕地飞驰，", chars: [284, 287, 292, 295, 299, 304, 309, 314, 317, 321, 323, 327, 331, 335, 339, 342, 342]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 356,
      to: 438,
      text: "狭义相对论效应让它表盘每天慢了七微秒。",
      subs: [
        {from: 356, to: 438, text: "狭义相对论效应让它表盘每天慢了七微秒。", chars: [356, 363, 366, 370, 373, 377, 382, 387, 397, 400, 404, 409, 413, 417, 421, 423, 428, 431, 431]},
      ],
    },
    {
      id: "S06",
      beatId: "B02",
      from: 447,
      to: 505,
      text: "跑得越快，时钟走得就越慢。",
      subs: [
        {from: 447, to: 505, text: "跑得越快，时钟走得就越慢。", chars: [447, 453, 456, 460, 460, 474, 480, 484, 489, 491, 494, 500, 500]},
      ],
    },
    {
      id: "S07",
      beatId: "B03",
      from: 530,
      to: 597,
      text: "但高空引力比地面弱了整整四倍，",
      subs: [
        {from: 530, to: 597, text: "但高空引力比地面弱了整整四倍，", chars: [532, 535, 539, 544, 548, 556, 565, 568, 573, 576, 578, 582, 586, 592, 592]},
      ],
    },
    {
      id: "S08",
      beatId: "B03",
      from: 603,
      to: 695,
      text: "广义相对论反而把卫星钟拨快四十五微秒。",
      subs: [
        {from: 603, to: 695, text: "广义相对论反而把卫星钟拨快四十五微秒。", chars: [603, 609, 611, 615, 618, 625, 636, 637, 641, 645, 648, 653, 668, 674, 678, 681, 685, 688, 688]},
      ],
    },
    {
      id: "S09",
      beatId: "B03",
      from: 704,
      to: 777,
      text: "引力更弱，时间流逝比地面更快。",
      subs: [
        {from: 704, to: 777, text: "引力更弱，时间流逝比地面更快。", chars: [704, 708, 712, 716, 716, 723, 732, 735, 740, 746, 759, 762, 765, 770, 770]},
      ],
    },
    {
      id: "S10",
      beatId: "B04",
      from: 802,
      to: 885,
      text: "一快一慢对冲后，每天依然净快三十八微秒。",
      subs: [
        {from: 802, to: 885, text: "一快一慢对冲后，每天依然净快三十八微秒。", chars: [804, 807, 811, 815, 818, 822, 826, 826, 839, 844, 847, 852, 855, 860, 865, 869, 872, 876, 879, 879]},
      ],
    },
    {
      id: "S11",
      beatId: "B04",
      from: 894,
      to: 976,
      text: "电波按光速飞奔，折算下来每天漂移十一公里！",
      subs: [
        {from: 894, to: 976, text: "电波按光速飞奔，折算下来每天漂移十一公里！", chars: [894, 900, 903, 907, 911, 916, 919, 919, 928, 934, 938, 942, 946, 949, 952, 958, 961, 965, 968, 971, 971]},
      ],
    },
    {
      id: "S12",
      beatId: "B04",
      from: 998,
      to: 1064,
      text: "要是不校准，导航两天就会彻底失灵。",
      subs: [
        {from: 998, to: 1064, text: "要是不校准，导航两天就会彻底失灵。", chars: [999, 1004, 1006, 1008, 1013, 1013, 1024, 1028, 1033, 1037, 1042, 1045, 1047, 1052, 1055, 1058, 1058]},
      ],
    },
    {
      id: "S13",
      beatId: "B05",
      from: 1089,
      to: 1170,
      text: "工程师发射前就把晶体振荡器频率刻意调慢，",
      subs: [
        {from: 1089, to: 1170, text: "工程师发射前就把晶体振荡器频率刻意调慢，", chars: [1090, 1095, 1098, 1102, 1106, 1109, 1115, 1124, 1127, 1130, 1134, 1137, 1140, 1144, 1148, 1151, 1156, 1159, 1164, 1164]},
      ],
    },
    {
      id: "S14",
      beatId: "B05",
      from: 1176,
      to: 1266,
      text: "再配合轨道参数实时纠偏锁死时间基准。",
      subs: [
        {from: 1176, to: 1266, text: "再配合轨道参数实时纠偏锁死时间基准。", chars: [1176, 1181, 1185, 1190, 1193, 1196, 1201, 1206, 1217, 1221, 1225, 1231, 1245, 1250, 1253, 1256, 1261, 1261]},
      ],
    },
    {
      id: "S15",
      beatId: "B05",
      from: 1275,
      to: 1352,
      text: "每一次精准转弯，背后都是相对论在算账。",
      subs: [
        {from: 1275, to: 1352, text: "每一次精准转弯，背后都是相对论在算账。", chars: [1275, 1281, 1284, 1287, 1290, 1295, 1299, 1299, 1313, 1317, 1320, 1324, 1327, 1331, 1335, 1338, 1342, 1346, 1346]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "以每天 38 微秒换算 11 公里偏差制造紧迫钩子", from: 1, to: 269, sentenceStartIdx: 0, sentenceCount: 3},
    {id: "B02", intent: "说明狭义相对论让高速绕地卫星时钟每天慢 7 微秒", from: 270, to: 517, sentenceStartIdx: 3, sentenceCount: 3},
    {id: "B03", intent: "焦平面切入高空弱引力场，说明广义相对论拨快 45 微秒", from: 518, to: 789, sentenceStartIdx: 6, sentenceCount: 3},
    {id: "B04", intent: "双曲线对冲算出净快 38 微秒与光速乘积 11 公里漂移", from: 790, to: 1076, sentenceStartIdx: 9, sentenceCount: 3},
    {id: "B05", intent: "揭晓地面预调晶体频率与星历纠偏，收束回人类精准导航", from: 1077, to: 1405, sentenceStartIdx: 12, sentenceCount: 3},
  ],
};

// Wide non-overlapping stage zones (>= 2600px horizontal, >= 1700px vertical separation)
const WORLD_WIDTH = 7200;
const WORLD_HEIGHT = 3200;

const CAM_KEYS: CameraKeyframe[] = [
  // Act 1 (Zone 1000, 500): Orbital ring + 38 us hook
  {frame: 1, cx: 1000, cy: 500, zoom: 0.96},
  {frame: 255, cx: 1000, cy: 500, zoom: 1.05, ease: 'inOutCubic'},
  // Act 2 (Zone 3600, 500): Blur push across to satellite wireframe -> solid (Special Relativity)
  {frame: 270, cx: 3600, cy: 500, zoom: 1.0, ease: 'cut'},
  {frame: 510, cx: 3600, cy: 500, zoom: 1.07, ease: 'inOutCubic'},
  // Act 3 (Zone 3600, 2200): Vertical optical drop into gravity well focus rack (General Relativity)
  {frame: 518, cx: 3600, cy: 2200, zoom: 1.02, ease: 'cut'},
  {frame: 780, cx: 3600, cy: 2200, zoom: 1.07, ease: 'inOutCubic'},
  // Act 4 (Zone 6200, 500): Cut to glowing net divergence curves & 11.4 km error
  {frame: 792, cx: 6200, cy: 500, zoom: 0.98, ease: 'cut'},
  {frame: 1068, cx: 6200, cy: 500, zoom: 1.03, ease: 'inOutCubic'},
  // Act 5 (Zone 6200, 2200): Vertical drop into 4-satellite convergence lock
  {frame: 1077, cx: 6200, cy: 2200, zoom: 1.0, ease: 'cut'},
  {frame: 1405, cx: 6200, cy: 2200, zoom: 0.94, ease: 'linear'},
];

// Precision satellite SVG path centered around (3600, 420)
const SAT_PATH =
  'M 3545 360 L 3655 360 L 3655 465 L 3545 465 Z ' +
  'M 3320 385 L 3535 385 L 3535 440 L 3320 440 Z ' +
  'M 3665 385 L 3880 385 L 3880 440 L 3665 440 Z ' +
  'M 3580 465 L 3620 465 L 3635 510 L 3565 510 Z';

// Convergence badge outline in Act 5 centered around (6200, 2210)
const LOCK_HEX_PATH =
  'M 6200 2060 L 6330 2135 L 6330 2285 L 6200 2360 L 6070 2285 L 6070 2135 Z';

const DarkTechDemoScene: React.FC = () => {
  const {frame, time} = useFilm();
  const cam = cameraAt(frame, CAM_KEYS);

  const f38 = time.mark('三十八');
  const f7us = time.mark('七微秒');
  const f45us = time.mark('四十五');
  const f11km = time.mark('十一公里');

  // Orbiting satellite beacon in Act 1
  const orbitAngle = -0.9 + (frame - 1) * 0.014;
  const satOrbX = 1000 + Math.cos(orbitAngle) * 305;
  const satOrbY = 355 + Math.sin(orbitAngle) * 305;

  const act1Targets = React.useMemo(() => ringTargets(1000, 355, 305, 28), []);
  const act5Targets = React.useMemo(() => ringTargets(6200, 2210, 225, 24), []);

  // Telemetry curves for Act 4 (x: 5620..6500, baseline y=500)
  const genRelCurve: Array<[number, number]> = [
    [5620, 480],
    [5800, 428],
    [5980, 365],
    [6160, 300],
    [6340, 248],
    [6490, 210],
  ];
  const specRelCurve: Array<[number, number]> = [
    [5620, 480],
    [5800, 495],
    [5980, 512],
    [6160, 528],
    [6340, 542],
    [6490, 555],
  ];
  const netCurve: Array<[number, number]> = [
    [5620, 480],
    [5800, 442],
    [5980, 396],
    [6160, 348],
    [6340, 306],
    [6490, 272],
  ];

  // Gravity gradient line in Act 3
  const gravPts: Array<[number, number]> = [
    [2920, 2460],
    [3022, 2350],
    [3124, 2248],
    [3230, 2160],
    [3335, 2100],
    [3440, 2055],
  ];

  const act2MotionOffset = (frame - 280) * 1.4;

  return (
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <DarkTechStage cam={cam} worldWidth={WORLD_WIDTH} worldHeight={WORLD_HEIGHT}>
        {/* ================= ACT 1 (B01): ORBITAL HOOK +38 us ================= */}
        <BlurPushTransition startFrame={258} endFrame={284} direction="out" originX={1000} originY={500}>
          <ParticleAssemble
            targets={act1Targets}
            startFrame={1}
            endFrame={68}
            spreadRadius={250}
            dotRadius={4.5}
            tone="cyan"
            seed={9101}
            connectClosed
            worldWidth={WORLD_WIDTH}
            worldHeight={WORLD_HEIGHT}
          />
          <svg
            width={WORLD_WIDTH}
            height={WORLD_HEIGHT}
            style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
          >
            <circle cx={1000} cy={355} r={305} fill="rgba(45, 226, 230, 0.08)" stroke={DARK_TECH_COLORS.cyan} strokeWidth={2.5} opacity={0.8} />
            <circle cx={1000} cy={355} r={190} fill="rgba(16, 27, 48, 0.65)" stroke={DARK_TECH_COLORS.hairline} strokeWidth={2.5} strokeDasharray="8 10" />
            <circle cx={satOrbX} cy={satOrbY} r={18} fill={DARK_TECH_COLORS.amber} opacity={0.35} />
            <circle cx={satOrbX} cy={satOrbY} r={7.5} fill="#ffffff" stroke={DARK_TECH_COLORS.amber} strokeWidth={3} />
          </svg>
          <TelemetryCounter
            from={0}
            to={38}
            prefix="+"
            suffix=" μs"
            caption="每日原子钟净误差"
            x={1000}
            y={225}
            size={122}
            startFrame={1}
            lockFrame={Math.max(40, f38)}
            align="center"
            tone="amber"
            width={620}
          />
          <LightSweepReveal x={470} y={695} width={1060} height={140} startFrame={42} endFrame={92} tone="cyan">
            <TechHeadline
              text="两万公里高空 · 导航偏出十余公里"
              subLabel="ALT 20,200 KM // RELATIVISTIC DRIFT"
              x={530}
              y={8}
              size={58}
              startFrame={42}
              endFrame={88}
              align="center"
              tone="silver"
              width={1040}
            />
          </LightSweepReveal>
        </BlurPushTransition>

        {/* ================= ACT 2 (B02): WIREFRAME -> SOLID -7 us ================= */}
        {frame >= 246 && frame <= 550 ? (
          <BlurPushTransition startFrame={246} endFrame={270} direction="in" originX={3600} originY={500}>
            <svg
              width={WORLD_WIDTH}
              height={WORLD_HEIGHT}
              style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
            >
              <path
                d="M 3100 412 L 4100 412"
                stroke={DARK_TECH_COLORS.hairline}
                strokeWidth={2}
                strokeDasharray="10 14"
              />
              {frame >= 290 ? (
                <circle
                  cx={3200 + (act2MotionOffset % 800)}
                  cy={320}
                  r={5}
                  fill={DARK_TECH_COLORS.cyan}
                  opacity={0.75}
                />
              ) : null}
            </svg>
            <WireframeToSolid
              d={SAT_PATH}
              length={2100}
              startFrame={250}
              wireEndFrame={318}
              solidStartFrame={352}
              solidEndFrame={394}
              tone="cyan"
              strokeWidth={2.8}
              worldWidth={WORLD_WIDTH}
              worldHeight={WORLD_HEIGHT}
            />
            <CalloutTag
              ax={3600}
              ay={360}
              ex={3690}
              ey={275}
              label="3.87 km/s 绕地飞驰"
              size={44}
              startFrame={315}
              endFrame={365}
              tone="cyan"
              worldWidth={WORLD_WIDTH}
              worldHeight={WORLD_HEIGHT}
            />
            <TelemetryCounter
              from={0}
              to={-7}
              suffix=" μs/天"
              caption="狭义相对论 · 速度钟慢效应"
              x={3600}
              y={555}
              size={112}
              startFrame={360}
              lockFrame={Math.max(395, f7us)}
              align="center"
              tone="cyan"
              width={780}
            />
          </BlurPushTransition>
        ) : null}

        {/* ================= ACT 3 (B03): FOCUS RACK +45 us ================= */}
        {frame >= 495 && frame <= 815 ? (
          <g>
            <FocusRack focusStart={495} focusEnd={532} mode="out" maxBlur={6} minOpacity={0.22}>
              <svg
                width={WORLD_WIDTH}
                height={WORLD_HEIGHT}
                style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
              >
                <circle cx={3260} cy={2490} r={220} fill="none" stroke={DARK_TECH_COLORS.cyan} strokeWidth={2} strokeDasharray="10 10" />
                <circle cx={3260} cy={2490} r={340} fill="none" stroke={DARK_TECH_COLORS.hairline} strokeWidth={1.5} />
                <circle cx={3260} cy={2490} r={460} fill="none" stroke={DARK_TECH_COLORS.hairline} strokeWidth={1.2} />
              </svg>
            </FocusRack>

            <FocusRack focusStart={495} focusEnd={532} mode="in" maxBlur={6} minOpacity={0.2}>
              <GlowDataLine
                points={gravPts}
                startFrame={496}
                endFrame={735}
                tone="amber"
                strokeWidth={5}
                areaBaselineY={2520}
                worldWidth={WORLD_WIDTH}
                worldHeight={WORLD_HEIGHT}
              />
              <TechHeadline
                text="高空弱引力 · 时间加速流逝"
                subLabel="GENERAL RELATIVITY // GRAVITY GRADIENT"
                x={3600}
                y={1865}
                size={62}
                startFrame={500}
                endFrame={550}
                align="center"
                tone="silver"
                width={1020}
              />
              <TelemetryCounter
                from={0}
                to={45}
                prefix="+"
                suffix=" μs/天"
                caption="广义相对论拨快时钟"
                x={3840}
                y={2145}
                size={114}
                startFrame={600}
                lockFrame={Math.max(630, f45us)}
                align="center"
                tone="amber"
                width={720}
              />
            </FocusRack>
          </g>
        ) : null}

        {/* ================= ACT 4 (B04): OPPOSING CURVES & +11.4 KM DRIFT ================= */}
        {frame >= 785 && frame <= 1110 ? (
          <g>
            <svg
              width={WORLD_WIDTH}
              height={WORLD_HEIGHT}
              style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
            >
              <line x1={5580} y1={480} x2={6540} y2={480} stroke={DARK_TECH_COLORS.hairline} strokeWidth={2.5} />
              <line x1={5620} y1={200} x2={5620} y2={590} stroke={DARK_TECH_COLORS.hairline} strokeWidth={2.5} />
            </svg>
            <GlowDataLine
              points={genRelCurve}
              startFrame={785}
              endFrame={868}
              tone="amber"
              strokeWidth={4}
              worldWidth={WORLD_WIDTH}
              worldHeight={WORLD_HEIGHT}
            />
            <GlowDataLine
              points={specRelCurve}
              startFrame={810}
              endFrame={868}
              tone="cyan"
              strokeWidth={4}
              worldWidth={WORLD_WIDTH}
              worldHeight={WORLD_HEIGHT}
            />
            <GlowDataLine
              points={netCurve}
              startFrame={850}
              endFrame={935}
              tone="amber"
              strokeWidth={6}
              areaBaselineY={480}
              worldWidth={WORLD_WIDTH}
              worldHeight={WORLD_HEIGHT}
            />
            <TechHeadline
              text="+45 − 7 = 净快 38 微秒"
              subLabel="NET RELATIVISTIC OFFSET"
              x={6200}
              y={105}
              size={62}
              startFrame={808}
              endFrame={855}
              align="center"
              tone="silver"
              width={920}
            />
            <TelemetryCounter
              from={0}
              to={11.4}
              decimals={1}
              suffix=" km/天"
              caption="按光速累计的定位每日飘移"
              x={6200}
              y={590}
              size={104}
              startFrame={888}
              lockFrame={Math.max(925, f11km)}
              align="center"
              tone="amber"
              width={780}
            />
            <CalloutTag
              ax={6490}
              ay={272}
              ex={6600}
              ey={395}
              label="两天彻底失灵"
              size={44}
              startFrame={940}
              endFrame={985}
              tone="amber"
              worldWidth={WORLD_WIDTH}
              worldHeight={WORLD_HEIGHT}
            />
          </g>
        ) : null}

        {/* ================= ACT 5 (B05): 4-SATELLITE LOCK & CRYSTAL OFFSET ================= */}
        {frame >= 1048 ? (
          <g>
            <ParticleAssemble
              targets={act5Targets}
              startFrame={1048}
              endFrame={1175}
              spreadRadius={280}
              dotRadius={4.5}
              tone="cyan"
              seed={5519}
              connectClosed
              worldWidth={WORLD_WIDTH}
              worldHeight={WORLD_HEIGHT}
            />
            <WireframeToSolid
              d={LOCK_HEX_PATH}
              length={960}
              startFrame={1052}
              wireEndFrame={1175}
              solidStartFrame={1212}
              solidEndFrame={1255}
              tone="cyan"
              strokeWidth={3}
              worldWidth={WORLD_WIDTH}
              worldHeight={WORLD_HEIGHT}
            />
            <div
              style={{
                position: 'absolute',
                left: 6460,
                top: 2165,
                width: 430,
                lineHeight: 1.05,
                whiteSpace: 'nowrap',
                textAlign: 'center',
                fontFamily: FONT_NUM,
                fontWeight: 700,
                fontSize: 44,
                color: DARK_TECH_COLORS.cyan,
                opacity: easeOutExpo(seg(frame, 1210, 1255)),
                pointerEvents: 'none',
              }}
            >
              10.229999995<br />MHz
            </div>
            <LightSweepReveal x={5640} y={1815} width={1120} height={130} startFrame={1098} endFrame={1152} tone="cyan">
              <TechHeadline
                text="出厂刻意调慢晶体振荡器频率"
                subLabel="FACTORY FREQUENCY OFFSET // LOCKED"
                x={560}
                y={8}
                size={60}
                startFrame={1098}
                endFrame={1148}
                align="center"
                tone="silver"
                width={1100}
              />
            </LightSweepReveal>
            <TechHeadline
              text="每次精准转弯 · 相对论在算账"
              x={6200}
              y={2480}
              size={64}
              startFrame={1210}
              endFrame={1265}
              align="center"
              tone="amber"
              width={1080}
            />
            <svg
              width={WORLD_WIDTH}
              height={WORLD_HEIGHT}
              style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
            >
              <circle
                cx={6200}
                cy={2210}
                r={(215 + 10 * easeOutCubic(seg(frame, 1260, 1380))).toFixed(1)}
                fill="none"
                stroke={DARK_TECH_COLORS.amber}
                strokeWidth={2}
                opacity={0.45 * easeOutCubic(seg(frame, 1210, 1260))}
              />
            </svg>
          </g>
        ) : null}
      </DarkTechStage>

      <DarkTechSubtitles
        highlights={[
          {text: '三十八秒', role: 'B'},
          {text: '七微秒', role: 'A'},
          {text: '四十五微秒', role: 'B'},
          {text: '三十八微秒', role: 'B'},
          {text: '十一公里', role: 'B'},
          {text: '晶体振荡器', role: 'A'},
        ]}
        emphasis={['狭义相对论', '广义相对论', '相对论']}
      />
    </div>
  );
};

void FONT_MONO;
void FONT_SANS;

export const {Root} = defineFilm({
  style: 'dark-tech',
  slug: 'demo-dark-tech',
  defaultAudioSrc: 'demo-audio/dark-tech.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest: ({timeline, time, manifest}) => {
    const camAt = (f: number) => cameraAt(f, CAM_KEYS);
    const f38 = time.mark('三十八');
    const f7us = time.mark('七微秒');
    const f45us = time.mark('四十五');
    const f11km = time.mark('十一公里');

    // Act 1
    manifest.event({frame: 6, type: 'data_pulse', gain: 0.72, pan: 0});
    emitDarkTechTextEvents(manifest, {
      id: 'b1-38us',
      text: '+38 μs',
      x: 1000,
      y: 225,
      size: 122,
      startFrame: 1,
      endFrame: Math.max(40, f38),
      toFrame: 258,
      align: 'center',
      sound: 'hit',
      cam: camAt(80),
    });
    emitDarkTechTextEvents(manifest, {
      id: 'b1-title',
      text: '两万公里高空 · 导航偏出十余公里',
      x: 1000,
      y: 703,
      size: 58,
      startFrame: 42,
      endFrame: 92,
      toFrame: 258,
      align: 'center',
      sound: 'data_pulse',
      cam: camAt(120),
    });

    // Act 2
    manifest.event({frame: 270, type: 'whoosh', gain: 0.78, duration: 0.4, pan: 0});
    emitDarkTechTextEvents(manifest, {
      id: 'b2-speed',
      text: '3.87 km/s 绕地飞驰',
      x: 3700,
      y: 220,
      size: 44,
      startFrame: 315,
      endFrame: 365,
      toFrame: 517,
      align: 'left',
      pan: 0.15,
      sound: 'click',
      cam: camAt(365),
    });
    emitDarkTechTextEvents(manifest, {
      id: 'b2-7us',
      text: '-7 μs/天',
      x: 3600,
      y: 555,
      size: 112,
      startFrame: 360,
      endFrame: Math.max(395, f7us),
      toFrame: 517,
      align: 'center',
      sound: 'hit',
      cam: camAt(435),
    });

    // Act 3
    manifest.event({frame: 518, type: 'whoosh', gain: 0.72, duration: 0.36, pan: 0});
    emitDarkTechTextEvents(manifest, {
      id: 'b3-grav-head',
      text: '高空弱引力 · 时间加速流逝',
      x: 3600,
      y: 1865,
      size: 62,
      startFrame: 518,
      endFrame: 550,
      toFrame: 790,
      align: 'center',
      sound: 'data_pulse',
      cam: camAt(550),
    });
    emitDarkTechTextEvents(manifest, {
      id: 'b3-45us',
      text: '+45 μs/天',
      x: 3840,
      y: 2145,
      size: 114,
      startFrame: 600,
      endFrame: Math.max(630, f45us),
      toFrame: 790,
      align: 'center',
      pan: 0.2,
      sound: 'hit',
      cam: camAt(695),
    });

    // Act 4
    manifest.event({frame: 798, type: 'whoosh', gain: 0.74, duration: 0.35, pan: 0.2});
    emitDarkTechTextEvents(manifest, {
      id: 'b4-net',
      text: '+45 − 7 = 净快 38 微秒',
      x: 6200,
      y: 105,
      size: 62,
      startFrame: 808,
      endFrame: 855,
      toFrame: 1076,
      align: 'center',
      sound: 'data_pulse',
      cam: camAt(860),
    });
    emitDarkTechTextEvents(manifest, {
      id: 'b4-11km',
      text: '11.4 km/天',
      x: 6200,
      y: 590,
      size: 104,
      startFrame: 888,
      endFrame: Math.max(925, f11km),
      toFrame: 1076,
      align: 'center',
      sound: 'hit',
      cam: camAt(970),
    });
    emitDarkTechTextEvents(manifest, {
      id: 'b4-fail',
      text: '两天彻底失灵',
      x: 6610,
      y: 340,
      size: 44,
      startFrame: 940,
      endFrame: 985,
      toFrame: 1076,
      align: 'left',
      pan: 0.25,
      sound: 'click',
      cam: camAt(985),
    });

    // Act 5
    manifest.event({frame: 1077, type: 'whoosh', gain: 0.75, duration: 0.35, pan: 0});
    emitDarkTechTextEvents(manifest, {
      id: 'b5-osc',
      text: '出厂刻意调慢晶体振荡器频率',
      x: 6200,
      y: 1823,
      size: 60,
      startFrame: 1098,
      endFrame: 1152,
      toFrame: timeline.totalFrames,
      align: 'center',
      sound: 'data_pulse',
      cam: camAt(1160),
    });
    manifest.text({
      id: 'b5-frequency',
      text: '10.229999995 MHz',
      fromFrame: 1210,
      writeEndFrame: 1255,
      toFrame: 1404,
      fontSize: 41,
      box: [1204, 505, 1636, 597],
    });
    manifest.event({frame: 1212, type: 'hit', gain: 0.85, pan: 0});
    emitDarkTechTextEvents(manifest, {
      id: 'b5-finale',
      text: '每次精准转弯 · 相对论在算账',
      x: 6200,
      y: 2480,
      size: 64,
      startFrame: 1210,
      endFrame: 1265,
      toFrame: timeline.totalFrames,
      align: 'center',
      sound: 'hit',
      cam: camAt(1270),
    });
  },
  Component: DarkTechDemoScene,
});
