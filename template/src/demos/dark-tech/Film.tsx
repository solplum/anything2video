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
  topic: 'GPS 定位为什么必须算上相对论',
  title: 'GPS 定位为什么必须算上相对论',
  mood: 'tech',
  sources: [],
  beats: [
    {
      id: 'B01',
      intent: '每日 38 微秒偏差制造钩子',
      sourceIds: [],
      visual: '光束扫亮 +38 微秒与轨道环粒子聚拢',
      narration: ['哪怕时钟每天只差一百万分之三十八秒，'],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 90,
  sentences: [
    {
      id: 'S01',
      beatId: 'B01',
      from: 10,
      to: 80,
      text: '哪怕时钟每天只差一百万分之三十八秒，',
      subs: [{from: 10, to: 80, text: '哪怕时钟每天只差一百万分之三十八秒，', chars: [10]}],
    },
  ],
  beats: [{id: 'B01', intent: '开场', from: 1, to: 90, sentenceStartIdx: 0, sentenceCount: 1}],
};

// Wide non-overlapping stage zones (>= 2600px horizontal, >= 1700px vertical separation)
const WORLD_WIDTH = 7200;
const WORLD_HEIGHT = 3200;

const CAM_KEYS: CameraKeyframe[] = [
  // Act 1 (Zone 1000, 500): Orbital ring + 38 us hook
  {frame: 1, cx: 1000, cy: 500, zoom: 0.96},
  {frame: 255, cx: 1000, cy: 500, zoom: 1.05, ease: 'inOutCubic'},
  // Act 2 (Zone 3600, 500): Blur push across to satellite wireframe -> solid (Special Relativity)
  {frame: 274, cx: 3600, cy: 500, zoom: 1.0, ease: 'outExpo'},
  {frame: 510, cx: 3600, cy: 500, zoom: 1.07, ease: 'inOutCubic'},
  // Act 3 (Zone 3600, 2200): Vertical optical drop into gravity well focus rack (General Relativity)
  {frame: 540, cx: 3600, cy: 2200, zoom: 1.02, ease: 'inOutCubic'},
  {frame: 780, cx: 3600, cy: 2200, zoom: 1.07, ease: 'inOutCubic'},
  // Act 4 (Zone 6200, 500): Pan to glowing net divergence curves & 11.4 km error
  {frame: 810, cx: 6200, cy: 500, zoom: 0.98, ease: 'inOutCubic'},
  {frame: 1068, cx: 6200, cy: 500, zoom: 1.03, ease: 'inOutCubic'},
  // Act 5 (Zone 6200, 2200): Vertical drop into 4-satellite convergence lock
  {frame: 1100, cx: 6200, cy: 2200, zoom: 1.0, ease: 'inOutCubic'},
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
  const satOrbY = 470 + Math.sin(orbitAngle) * 305;

  const act1Targets = React.useMemo(() => ringTargets(1000, 470, 305, 28), []);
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
    [3320, 2460],
    [3440, 2340],
    [3560, 2225],
    [3680, 2125],
    [3820, 2040],
    [3960, 1985],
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
            <circle cx={1000} cy={470} r={305} fill="rgba(45, 226, 230, 0.08)" stroke={DARK_TECH_COLORS.cyan} strokeWidth={2.5} opacity={0.8} />
            <circle cx={1000} cy={470} r={190} fill="rgba(16, 27, 48, 0.65)" stroke={DARK_TECH_COLORS.hairline} strokeWidth={2.5} strokeDasharray="8 10" />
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
            y={340}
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
        {frame >= 260 && frame <= 550 ? (
          <BlurPushTransition startFrame={262} endFrame={288} direction="in" originX={3600} originY={500}>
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
              startFrame={276}
              wireEndFrame={342}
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
        {frame >= 515 && frame <= 815 ? (
          <g>
            <FocusRack focusStart={535} focusEnd={575} mode="out" maxBlur={6} minOpacity={0.22}>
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

            <FocusRack focusStart={535} focusEnd={575} mode="in" maxBlur={6} minOpacity={0.2}>
              <GlowDataLine
                points={gravPts}
                startFrame={545}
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
                startFrame={545}
                endFrame={595}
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
              startFrame={805}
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
        {frame >= 1075 ? (
          <g>
            <ParticleAssemble
              targets={act5Targets}
              startFrame={1088}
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
              startFrame={1145}
              wireEndFrame={1205}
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
                left: 6000,
                top: 2165,
                width: 400,
                textAlign: 'center',
                fontFamily: FONT_NUM,
                fontWeight: 700,
                fontSize: 44,
                color: DARK_TECH_COLORS.cyan,
                opacity: easeOutExpo(seg(frame, 1210, 1255)),
                pointerEvents: 'none',
              }}
            >
              10.229999995 MHz
            </div>
            <LightSweepReveal x={5640} y={1900} width={1120} height={130} startFrame={1098} endFrame={1152} tone="cyan">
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
              y={2395}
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
      y: 340,
      size: 122,
      startFrame: 1,
      endFrame: Math.max(40, f38),
      toFrame: 268,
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
      toFrame: 268,
      align: 'center',
      sound: 'data_pulse',
      cam: camAt(120),
    });

    // Act 2
    manifest.event({frame: 262, type: 'whoosh', gain: 0.78, duration: 0.4, pan: 0});
    emitDarkTechTextEvents(manifest, {
      id: 'b2-speed',
      text: '3.87 km/s 绕地飞驰',
      x: 3700,
      y: 220,
      size: 44,
      startFrame: 315,
      endFrame: 365,
      toFrame: 525,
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
      toFrame: 525,
      align: 'center',
      sound: 'hit',
      cam: camAt(435),
    });

    // Act 3
    manifest.event({frame: 530, type: 'whoosh', gain: 0.72, duration: 0.36, pan: 0});
    emitDarkTechTextEvents(manifest, {
      id: 'b3-grav-head',
      text: '高空弱引力 · 时间加速流逝',
      x: 3600,
      y: 1865,
      size: 62,
      startFrame: 545,
      endFrame: 595,
      toFrame: 790,
      align: 'center',
      sound: 'data_pulse',
      cam: camAt(595),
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
      toFrame: 1082,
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
      toFrame: 1082,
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
      toFrame: 1082,
      align: 'left',
      pan: 0.25,
      sound: 'click',
      cam: camAt(985),
    });

    // Act 5
    manifest.event({frame: 1085, type: 'whoosh', gain: 0.75, duration: 0.35, pan: 0});
    emitDarkTechTextEvents(manifest, {
      id: 'b5-osc',
      text: '出厂刻意调慢晶体振荡器频率',
      x: 6200,
      y: 1908,
      size: 60,
      startFrame: 1098,
      endFrame: 1152,
      toFrame: timeline.totalFrames,
      align: 'center',
      sound: 'data_pulse',
      cam: camAt(1160),
    });
    manifest.event({frame: 1212, type: 'hit', gain: 0.85, pan: 0});
    emitDarkTechTextEvents(manifest, {
      id: 'b5-finale',
      text: '每次精准转弯 · 相对论在算账',
      x: 6200,
      y: 2395,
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
