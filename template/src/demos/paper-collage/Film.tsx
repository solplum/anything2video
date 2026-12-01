import React from 'react';
import {
  FONT_SANS,
  cameraAt,
  defineFilm,
  seg,
  useFilm,
  type CameraKeyframe,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  COLLAGE_COLORS,
  CutoutHeadline,
  HalftoneCollageBlock,
  LayeredParallaxStage,
  MaskingTapeStrip,
  PaperCollageSubtitles,
  PaperFoldFlip,
  TornPaperCutout,
  emitCollageTextEvents,
  step12,
} from '../../styles/paper-collage';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: '冰箱是如何把热搬出屋外的',
  title: '冰箱是如何把热搬出屋外的',
  mood: 'calm',
  sources: [],
  beats: [
    {
      id: 'B01',
      intent: '点破冰箱是搬热工而非造冷',
      sourceIds: [],
      visual: '手撕冷蓝与热红卡纸并立对比',
      narration: ['冰箱门一关，里面明明嗖嗖冒冷气，'],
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
      text: '冰箱门一关，里面明明嗖嗖冒冷气，',
      subs: [{from: 10, to: 80, text: '冰箱门一关，里面明明嗖嗖冒冷气，', chars: [10]}],
    },
  ],
  beats: [{id: 'B01', intent: '开场', from: 1, to: 90, sentenceStartIdx: 0, sentenceCount: 1}],
};

// 5 well-separated craft desk stations (2400px apart) on 3-layer parallax stage
const WORLD_WIDTH = 11600;
const WORLD_HEIGHT = 1400;

const CAM_KEYS: CameraKeyframe[] = [
  // Station 1: Cold inside vs hot back
  {frame: 1, cx: 1000, cy: 490, zoom: 0.96},
  {frame: 262, cx: 1000, cy: 490, zoom: 1.02, ease: 'inOutCubic'},
  // Station 2: Fold-open evaporator coil
  {frame: 290, cx: 3400, cy: 490, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 560, cx: 3400, cy: 490, zoom: 1.04, ease: 'inOutCubic'},
  // Station 3: Compressor squeeze
  {frame: 588, cx: 5800, cy: 490, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 796, cx: 5800, cy: 490, zoom: 1.04, ease: 'inOutCubic'},
  // Station 4: Rear condenser heat dump
  {frame: 824, cx: 8200, cy: 490, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 1036, cx: 8200, cy: 490, zoom: 1.04, ease: 'inOutCubic'},
  // Station 5: Capillary return + loop overview pull-back
  {frame: 1064, cx: 10600, cy: 490, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 1389, cx: 10600, cy: 490, zoom: 0.93, ease: 'linear'},
];

const PaperCollageDemoScene: React.FC = () => {
  const {frame} = useFilm();
  const cam = cameraAt(frame, CAM_KEYS);
  const sf = step12(frame);

  // 12fps stepped piston squeeze progress in Station 3
  const pistonP = seg(sf, 600, 725);
  const pistonX = Math.round(140 + pistonP * 320);

  // 12fps stepped cycle dot in Station 5
  const loopPhase = ((Math.floor((frame * 12) / 30) % 24) / 24);
  const beadPos: [number, number] =
    loopPhase < 0.25
      ? [220 + (loopPhase / 0.25) * 920, 180]
      : loopPhase < 0.5
        ? [1140, 180 + ((loopPhase - 0.25) / 0.25) * 260]
        : loopPhase < 0.75
          ? [1140 - ((loopPhase - 0.5) / 0.25) * 920, 440]
          : [220, 440 - ((loopPhase - 0.75) / 0.25) * 260];

  const farBackdrop = (
    <svg width={WORLD_WIDTH} height={WORLD_HEIGHT} style={{overflow: 'visible'}}>
      <circle cx={680} cy={380} r={260} fill={COLLAGE_COLORS.newsprint} opacity={0.45} />
      <circle cx={3350} cy={430} r={300} fill={COLLAGE_COLORS.newsprint} opacity={0.45} />
      <circle cx={5800} cy={410} r={280} fill={COLLAGE_COLORS.newsprint} opacity={0.45} />
      <circle cx={8250} cy={410} r={290} fill={COLLAGE_COLORS.newsprint} opacity={0.45} />
      <circle cx={10600} cy={420} r={310} fill={COLLAGE_COLORS.newsprint} opacity={0.45} />
    </svg>
  );

  return (
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <LayeredParallaxStage cam={cam} worldWidth={WORLD_WIDTH} worldHeight={WORLD_HEIGHT} farLayer={farBackdrop}>
        {/* ================= STATION 1 (B01): COLD INSIDE vs HOT BACK ================= */}
        {frame <= 290 ? (
          <>
            <TornPaperCutout x={240} y={135} width={660} height={410} tiltDeg={-1.8} paper="prussian" seed={11} startFrame={4} endFrame={20}>
              <div style={{padding: '44px 40px', color: COLLAGE_COLORS.cream}}>
                <div style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: 64}}>门内冷气</div>
                <div style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: 48, marginTop: 22, color: COLLAGE_COLORS.ochre}}>
                  4°C → -18°C
                </div>
                <svg width={560} height={120} style={{marginTop: 24}}>
                  <path d="M 40 60 L 500 60" stroke={COLLAGE_COLORS.cream} strokeWidth={6} strokeDasharray="16 12" />
                  <circle cx={140} cy={60} r={22} fill={COLLAGE_COLORS.ochre} />
                  <circle cx={380} cy={60} r={22} fill={COLLAGE_COLORS.cream} />
                </svg>
              </div>
            </TornPaperCutout>
            <MaskingTapeStrip x={215} y={120} length={150} angleDeg={-26} startFrame={16} endFrame={26} />

            <TornPaperCutout x={1060} y={145} width={660} height={410} tiltDeg={1.6} paper="terracotta" seed={22} startFrame={72} endFrame={90}>
              <div style={{padding: '44px 40px', color: COLLAGE_COLORS.cream}}>
                <div style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: 64}}>后背发烫</div>
                <div style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: 48, marginTop: 22, color: COLLAGE_COLORS.cream}}>
                  散热片 55°C+
                </div>
                <svg width={560} height={120} style={{marginTop: 24}}>
                  <path d="M 40 80 Q 120 20 200 80 T 360 80 T 520 80" fill="none" stroke={COLLAGE_COLORS.ochre} strokeWidth={7} />
                </svg>
              </div>
            </TornPaperCutout>
            <MaskingTapeStrip x={1580} y={135} length={150} angleDeg={24} startFrame={84} endFrame={94} />

            <CutoutHeadline
              text="冰箱不产冷 · 只是搬热工"
              x={1000}
              y={615}
              size={62}
              paper="ochre"
              align="center"
              tiltDeg={-0.8}
              startFrame={140}
              endFrame={164}
            />
          </>
        ) : null}

        {/* ================= STATION 2 (B02): FOLD-OPEN EVAPORATOR ================= */}
        {frame >= 265 && frame <= 585 ? (
          <>
            <PaperFoldFlip x={2640} y={115} width={720} height={540} axis="Y" paper="cream" startFrame={276} endFrame={316}>
              <svg width={720} height={540}>
                <rect x={32} y={32} width={656} height={476} fill={COLLAGE_COLORS.prussian} opacity={0.14} rx={8} />
                <path
                  d="M 110 130 L 580 130 A 45 45 0 0 1 580 220 L 140 220 A 45 45 0 0 0 140 310 L 580 310 A 45 45 0 0 1 580 400 L 110 400"
                  fill="none"
                  stroke={COLLAGE_COLORS.prussian}
                  strokeWidth={18}
                  strokeLinecap="round"
                />
                {/* 12fps rising vapor bubbles */}
                {[0, 1, 2, 3].map((b) => {
                  const by = 380 - ((Math.floor((frame * 12) / 30) * 14 + b * 75) % 270);
                  return <circle key={b} cx={190 + b * 115} cy={by} r={16} fill={COLLAGE_COLORS.ochre} stroke={COLLAGE_COLORS.espresso} strokeWidth={3} />;
                })}
              </svg>
            </PaperFoldFlip>
            <MaskingTapeStrip x={2615} y={102} length={160} angleDeg={-25} startFrame={308} endFrame={320} />

            <CutoutHeadline
              text="沸点降到 -20°C"
              x={3440}
              y={145}
              size={58}
              paper="prussian"
              tiltDeg={1.2}
              startFrame={335}
              endFrame={360}
            />

            <HalftoneCollageBlock
              x={3455}
              y={265}
              width={560}
              height={235}
              cols={11}
              rows={5}
              dotTone="prussian"
              paper="newsprint"
              tiltDeg={-1.5}
              startFrame={375}
              endFrame={430}
            />

            <CutoutHeadline
              text="一碰食物吸热沸腾汽化"
              x={3440}
              y={555}
              size={56}
              paper="ochre"
              tiltDeg={-1.0}
              startFrame={420}
              endFrame={446}
            />
          </>
        ) : null}

        {/* ================= STATION 3 (B03): COMPRESSOR SQUEEZE ================= */}
        {frame >= 565 && frame <= 820 ? (
          <>
            <TornPaperCutout x={5060} y={120} width={1480} height={540} tiltDeg={-1.0} paper="newsprint" seed={33} startFrame={574} endFrame={596}>
              <svg width={1480} height={540}>
                {/* Cylinder */}
                <rect x={110} y={175} width={920} height={210} fill={COLLAGE_COLORS.cream} stroke={COLLAGE_COLORS.espresso} strokeWidth={5} />
                {/* Gas cloud getting compressed into hot terracotta block */}
                <rect
                  x={pistonX + 55}
                  y={192}
                  width={Math.max(120, 960 - pistonX)}
                  height={176}
                  fill={pistonP > 0.5 ? COLLAGE_COLORS.terracotta : COLLAGE_COLORS.prussian}
                  opacity={0.88}
                />
                {/* Sliding stepped-12fps piston */}
                <rect x={pistonX} y={185} width={54} height={190} fill={COLLAGE_COLORS.ochre} stroke={COLLAGE_COLORS.espresso} strokeWidth={4} />
                <line x1={50} y1={280} x2={pistonX} y2={280} stroke={COLLAGE_COLORS.espresso} strokeWidth={14} />
              </svg>
            </TornPaperCutout>
            <MaskingTapeStrip x={5040} y={108} length={165} angleDeg={-24} startFrame={586} endFrame={598} />
            <MaskingTapeStrip x={6390} y={115} length={165} angleDeg={24} startFrame={590} endFrame={602} />

            <CutoutHeadline
              text="压缩机死命挤压升温"
              x={5160}
              y={165}
              size={56}
              paper="terracotta"
              tiltDeg={1.2}
              startFrame={615}
              endFrame={640}
            />
            <CutoutHeadline
              text="瞬间飙升到五六十度"
              x={5740}
              y={540}
              size={58}
              paper="ochre"
              tiltDeg={-0.8}
              startFrame={650}
              endFrame={676}
            />
          </>
        ) : null}

        {/* ================= STATION 4 (B04): CONDENSER HEAT DUMP ================= */}
        {frame >= 800 && frame <= 1060 ? (
          <>
            <TornPaperCutout x={7480} y={115} width={1440} height={580} tiltDeg={1.1} paper="cream" seed={44} startFrame={810} endFrame={834}>
              <svg width={1440} height={580}>
                <path
                  d="M 180 265 L 680 265 A 42 42 0 0 1 680 349 L 220 349 A 42 42 0 0 0 220 433 L 680 433"
                  fill="none"
                  stroke={COLLAGE_COLORS.terracotta}
                  strokeWidth={20}
                  strokeLinecap="round"
                />
                {/* Heat waves radiating rightward into kitchen */}
                {[0, 1, 2].map((w) => {
                  const shift = (Math.floor((frame * 12) / 30) * 10 + w * 26) % 70;
                  return (
                    <path
                      key={w}
                      d={`M ${830 + shift} 265 Q ${860 + shift} 330 ${830 + shift} 395`}
                      fill="none"
                      stroke={COLLAGE_COLORS.terracotta}
                      strokeWidth={6}
                    />
                  );
                })}
              </svg>
            </TornPaperCutout>
            <HalftoneCollageBlock
              x={8260}
              y={145}
              width={560}
              height={220}
              cols={11}
              rows={5}
              dotTone="terracotta"
              paper="newsprint"
              tiltDeg={-1.8}
              startFrame={828}
              endFrame={885}
            />
            <MaskingTapeStrip x={7465} y={100} length={160} angleDeg={-25} startFrame={822} endFrame={834} />

            <CutoutHeadline
              text="顺温差排进房间空气"
              x={7560}
              y={135}
              size={58}
              paper="terracotta"
              tiltDeg={-1.0}
              startFrame={822}
              endFrame={848}
            />
            <CutoutHeadline
              text="重新冷却凝回液体"
              x={7560}
              y={605}
              size={56}
              paper="prussian"
              tiltDeg={1.2}
              startFrame={890}
              endFrame={916}
            />
          </>
        ) : null}

        {/* ================= STATION 5 (B05): CAPILLARY RETURN LOOP ================= */}
        {frame >= 1040 ? (
          <>
            <TornPaperCutout x={9880} y={115} width={1440} height={600} tiltDeg={-0.8} paper="cream" seed={55} startFrame={1050} endFrame={1074}>
              <svg width={1440} height={600}>
                <rect x={220} y={160} width={920} height={240} rx={24} fill="none" stroke={COLLAGE_COLORS.espresso} strokeWidth={6} strokeDasharray="18 12" />
                <circle cx={220} cy={160} r={34} fill={COLLAGE_COLORS.prussian} />
                <circle cx={1140} cy={160} r={34} fill={COLLAGE_COLORS.ochre} />
                <circle cx={1140} cy={400} r={34} fill={COLLAGE_COLORS.terracotta} />
                <circle cx={220} cy={400} r={34} fill={COLLAGE_COLORS.sage} />
                {/* 12fps traveling heat packet */}
                <circle cx={beadPos[0]} cy={beadPos[1] - 20} r={24} fill={COLLAGE_COLORS.terracotta} stroke={COLLAGE_COLORS.espresso} strokeWidth={4} />
              </svg>
            </TornPaperCutout>
            <MaskingTapeStrip x={9860} y={102} length={165} angleDeg={-26} startFrame={1064} endFrame={1076} />
            <MaskingTapeStrip x={11175} y={108} length={165} angleDeg={24} startFrame={1068} endFrame={1080} />

            <CutoutHeadline
              text="毛细管降压 · 外暖内凉"
              x={10600}
              y={565}
              size={64}
              paper="ochre"
              align="center"
              tiltDeg={-0.6}
              startFrame={1125}
              endFrame={1158}
            />
          </>
        ) : null}
      </LayeredParallaxStage>

      <PaperCollageSubtitles
        highlights={[
          {text: '搬热工', role: 'A'},
          {text: '零下二十度', role: 'B'},
          {text: '五六十度', role: 'A'},
          {text: '冷凝管', role: 'A'},
          {text: '毛细管', role: 'B'},
        ]}
        emphasis={['制冷剂', '压缩机', '搬热']}
      />
    </div>
  );
};

export const {Root} = defineFilm({
  style: 'paper-collage',
  slug: 'demo-paper-collage',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest: ({timeline, manifest}) => {
    const camAt = (f: number) => cameraAt(f, CAM_KEYS);

    // Station 1
    manifest.event({frame: 4, type: 'paper_tear', gain: 0.72, pan: -0.35});
    manifest.event({frame: 16, type: 'tape_pull', gain: 0.58, pan: -0.35});
    manifest.event({frame: 72, type: 'paper_tear', gain: 0.72, pan: 0.35});
    manifest.event({frame: 84, type: 'tape_pull', gain: 0.58, pan: 0.35});
    emitCollageTextEvents(manifest, {
      id: 's1-cold',
      text: '门内冷气',
      x: 280,
      y: 179,
      size: 64,
      startFrame: 4,
      endFrame: 20,
      toFrame: 270,
      pan: -0.35,
      sound: 'thud',
      cam: camAt(30),
    });
    emitCollageTextEvents(manifest, {
      id: 's1-hot',
      text: '后背发烫',
      x: 1100,
      y: 189,
      size: 64,
      startFrame: 72,
      endFrame: 90,
      toFrame: 270,
      pan: 0.35,
      sound: 'thud',
      cam: camAt(95),
    });
    emitCollageTextEvents(manifest, {
      id: 's1-mover',
      text: '冰箱不产冷 · 只是搬热工',
      x: 1000,
      y: 615,
      size: 62,
      startFrame: 140,
      endFrame: 164,
      toFrame: 270,
      align: 'center',
      sound: 'paper_tear',
      cam: camAt(175),
    });

    // Station 2
    manifest.event({frame: 276, type: 'paper_flip', gain: 0.78, pan: -0.25});
    manifest.event({frame: 308, type: 'tape_pull', gain: 0.56, pan: -0.3});
    emitCollageTextEvents(manifest, {
      id: 's2-boil',
      text: '沸点降到 -20°C',
      x: 3440,
      y: 145,
      size: 58,
      startFrame: 335,
      endFrame: 360,
      toFrame: 568,
      pan: 0.2,
      sound: 'paper_tear',
      cam: camAt(365),
    });
    emitCollageTextEvents(manifest, {
      id: 's2-evap',
      text: '一碰食物吸热沸腾汽化',
      x: 3440,
      y: 555,
      size: 56,
      startFrame: 420,
      endFrame: 446,
      toFrame: 568,
      pan: 0.2,
      sound: 'click',
      cam: camAt(455),
    });

    // Station 3
    manifest.event({frame: 574, type: 'paper_tear', gain: 0.72, pan: 0});
    manifest.event({frame: 586, type: 'tape_pull', gain: 0.55, pan: -0.3});
    emitCollageTextEvents(manifest, {
      id: 's3-comp',
      text: '压缩机死命挤压升温',
      x: 5160,
      y: 165,
      size: 56,
      startFrame: 615,
      endFrame: 640,
      toFrame: 804,
      pan: -0.2,
      sound: 'thud',
      cam: camAt(645),
    });
    emitCollageTextEvents(manifest, {
      id: 's3-temp',
      text: '瞬间飙升到五六十度',
      x: 5740,
      y: 540,
      size: 58,
      startFrame: 650,
      endFrame: 676,
      toFrame: 804,
      pan: 0.2,
      sound: 'paper_tear',
      cam: camAt(685),
    });

    // Station 4
    manifest.event({frame: 810, type: 'paper_tear', gain: 0.72, pan: 0});
    manifest.event({frame: 822, type: 'tape_pull', gain: 0.55, pan: -0.3});
    emitCollageTextEvents(manifest, {
      id: 's4-dump',
      text: '顺温差排进房间空气',
      x: 7560,
      y: 135,
      size: 58,
      startFrame: 822,
      endFrame: 848,
      toFrame: 1044,
      pan: -0.2,
      sound: 'paper_tear',
      cam: camAt(855),
    });
    emitCollageTextEvents(manifest, {
      id: 's4-cond',
      text: '重新冷却凝回液体',
      x: 7560,
      y: 605,
      size: 56,
      startFrame: 890,
      endFrame: 916,
      toFrame: 1044,
      pan: -0.2,
      sound: 'click',
      cam: camAt(925),
    });

    // Station 5
    manifest.event({frame: 1050, type: 'paper_tear', gain: 0.72, pan: 0});
    manifest.event({frame: 1064, type: 'tape_pull', gain: 0.56, pan: -0.35});
    manifest.event({frame: 1068, type: 'tape_pull', gain: 0.56, pan: 0.35});
    emitCollageTextEvents(manifest, {
      id: 's5-loop',
      text: '毛细管降压 · 外暖内凉',
      x: 10600,
      y: 565,
      size: 64,
      startFrame: 1125,
      endFrame: 1158,
      toFrame: timeline.totalFrames,
      align: 'center',
      sound: 'thud',
      cam: camAt(1165),
    });
  },
  Component: PaperCollageDemoScene,
});
