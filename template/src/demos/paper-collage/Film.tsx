import React from 'react';
import {
  FONT_SANS,
  cameraAt,
  defineFilm,
  hashSeed,
  seg,
  useFilm,
  withHandheld,
  type CameraKeyframe,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  BrassPaperPin,
  COLLAGE_COLORS,
  CutoutHeadline,
  HalftoneCollageBlock,
  LayeredCutoutShape,
  LayeredParallaxStage,
  MaskingTapeStrip,
  PaperCollageSubtitles,
  PaperFoldFlip,
  PaperGaugeDial,
  PaperThermometer,
  StitchedThreadPath,
  TornPaperCutout,
  emitCollageTextEvents,
  step12,
} from '../../styles/paper-collage';
import {actionAt} from '../../core/narrative/action';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: "冰箱是如何把热搬出屋外的",
  title: "冰箱是如何把热搬出屋外的",
  mood: "calm",
  sources: [],
  beats: [
    {
      id: "B01",
      intent: "用门内冒冷气与后背发烫的反差揭示冰箱是搬运工",
      sourceIds: [],
      visual: "桌面拍落普鲁士蓝冷气卡纸与陶土红发烫背板对比撕纸",
      narration: ["冰箱门一关，里面明明嗖嗖冒冷气，", "伸手摸一下冰箱后背或两侧，却烫得像暖气片。", "冰箱其实根本不产冷，它只是个搬热工。"],
    },
    {
      id: "B02",
      intent: "翻开冰箱内部折页说明低温低压制冷剂沸腾吸热",
      sourceIds: [],
      visual: "PaperFoldFlip 翻开冷藏室盖板露出一根沸腾汽化的蓝色铜管",
      narration: ["秘密全在密闭铜管里循环的液态制冷剂。", "它流进冷冻室后气压骤降、沸点降到零下二十度，", "一碰食物余温立刻疯狂吸热沸腾汽化成气体！"],
    },
    {
      id: "B03",
      intent: "胶带黏合压缩机说明为什么必须先升温到五六十度",
      sourceIds: [],
      visual: "美纹胶带斜粘活塞压缩纸片把低温蓝气挤成高温红块",
      narration: ["吸饱热量的低温气体如果直接排屋外，热量根本散不掉。", "于是压缩机把它死命挤压，温度瞬间飙升到五六十度。"],
    },
    {
      id: "B04",
      intent: "网点剪报呈现背后冷凝管顺温差把热排进房间空气",
      sourceIds: [],
      visual: "HalftoneCollageBlock 呈现热气顺坡排散并凝回液态",
      narration: ["滚烫高压气体流过背后冷凝管，比屋里暖空气更热，", "热量自然顺坡泻出散进厨房，气体重新冷却凝回液体。"],
    },
    {
      id: "B05",
      intent: "毛细管降压闭合循环收束全桌",
      sourceIds: [],
      visual: "微拉俯瞰红蓝四步闭环纸路贴上收尾和纸胶带",
      narration: ["再穿过毛细管减压回到冰箱里循环吸热，", "一升一降、一吸一放，搬热机器昼夜不停，", "厨房外头越来越暖，箱内自然越来越凉。"],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1389,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 93,
      text: "冰箱门一关，里面明明嗖嗖冒冷气，",
      subs: [
        {from: 27, to: 93, text: "冰箱门一关，里面明明嗖嗖冒冷气，", chars: [28, 32, 36, 39, 41, 41, 53, 58, 62, 66, 69, 74, 78, 82, 85, 85]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 99,
      to: 183,
      text: "伸手摸一下冰箱后背或两侧，却烫得像暖气片。",
      subs: [
        {from: 99, to: 183, text: "伸手摸一下冰箱后背或两侧，却烫得像暖气片。", chars: [99, 106, 109, 114, 116, 119, 124, 127, 131, 136, 139, 143, 143, 155, 159, 163, 165, 169, 173, 176, 176]},
      ],
    },
    {
      id: "S03",
      beatId: "B01",
      from: 192,
      to: 260,
      text: "冰箱其实根本不产冷，它只是个搬热工。",
      subs: [
        {from: 192, to: 260, text: "冰箱其实根本不产冷，它只是个搬热工。", chars: [192, 197, 201, 205, 208, 211, 215, 218, 222, 222, 232, 236, 239, 243, 245, 248, 254, 254]},
      ],
    },
    {
      id: "S04",
      beatId: "B02",
      from: 285,
      to: 359,
      text: "秘密全在密闭铜管里循环的液态制冷剂。",
      subs: [
        {from: 285, to: 359, text: "秘密全在密闭铜管里循环的液态制冷剂。", chars: [286, 291, 296, 302, 305, 310, 313, 316, 322, 326, 331, 335, 339, 342, 345, 349, 353, 353]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 368,
      to: 456,
      text: "它流进冷冻室后气压骤降、沸点降到零下二十度，",
      subs: [
        {from: 368, to: 456, text: "它流进冷冻室后气压骤降、沸点降到零下二十度，", chars: [368, 373, 377, 380, 384, 388, 392, 398, 403, 406, 410, 410, 418, 424, 429, 434, 438, 441, 445, 448, 451, 451]},
      ],
    },
    {
      id: "S06",
      beatId: "B02",
      from: 462,
      to: 558,
      text: "一碰食物余温立刻疯狂吸热沸腾汽化成气体！",
      subs: [
        {from: 462, to: 558, text: "一碰食物余温立刻疯狂吸热沸腾汽化成气体！", chars: [462, 467, 471, 475, 478, 481, 487, 497, 503, 507, 513, 517, 522, 531, 536, 541, 544, 548, 552, 552]},
      ],
    },
    {
      id: "S07",
      beatId: "B03",
      from: 583,
      to: 690,
      text: "吸饱热量的低温气体如果直接排屋外，热量根本散不掉。",
      subs: [
        {from: 583, to: 690, text: "吸饱热量的低温气体如果直接排屋外，热量根本散不掉。", chars: [584, 589, 593, 597, 600, 603, 607, 609, 613, 621, 628, 631, 635, 638, 642, 647, 647, 661, 666, 669, 673, 677, 681, 684, 684]},
      ],
    },
    {
      id: "S08",
      beatId: "B03",
      from: 699,
      to: 794,
      text: "于是压缩机把它死命挤压，温度瞬间飙升到五六十度。",
      subs: [
        {from: 699, to: 794, text: "于是压缩机把它死命挤压，温度瞬间飙升到五六十度。", chars: [699, 704, 707, 711, 715, 720, 724, 727, 730, 735, 739, 739, 750, 753, 757, 762, 766, 772, 775, 777, 781, 784, 789, 789]},
      ],
    },
    {
      id: "S09",
      beatId: "B04",
      from: 819,
      to: 913,
      text: "滚烫高压气体流过背后冷凝管，比屋里暖空气更热，",
      subs: [
        {from: 819, to: 913, text: "滚烫高压气体流过背后冷凝管，比屋里暖空气更热，", chars: [820, 825, 828, 832, 837, 841, 845, 848, 851, 855, 859, 862, 867, 867, 879, 884, 887, 890, 894, 899, 903, 907, 907]},
      ],
    },
    {
      id: "S10",
      beatId: "B04",
      from: 919,
      to: 1034,
      text: "热量自然顺坡泻出散进厨房，气体重新冷却凝回液体。",
      subs: [
        {from: 919, to: 1034, text: "热量自然顺坡泻出散进厨房，气体重新冷却凝回液体。", chars: [920, 925, 929, 932, 935, 940, 945, 949, 954, 967, 970, 975, 975, 985, 989, 993, 997, 1000, 1005, 1010, 1020, 1024, 1028, 1028]},
      ],
    },
    {
      id: "S11",
      beatId: "B05",
      from: 1059,
      to: 1146,
      text: "再穿过毛细管减压回到冰箱里循环吸热，",
      subs: [
        {from: 1059, to: 1146, text: "再穿过毛细管减压回到冰箱里循环吸热，", chars: [1060, 1065, 1068, 1071, 1076, 1078, 1081, 1087, 1093, 1106, 1108, 1111, 1117, 1122, 1131, 1134, 1139, 1139]},
      ],
    },
    {
      id: "S12",
      beatId: "B05",
      from: 1152,
      to: 1234,
      text: "一升一降、一吸一放，搬热机器昼夜不停，",
      subs: [
        {from: 1152, to: 1234, text: "一升一降、一吸一放，搬热机器昼夜不停，", chars: [1153, 1157, 1161, 1166, 1166, 1174, 1181, 1184, 1188, 1188, 1195, 1201, 1206, 1209, 1215, 1219, 1223, 1225, 1225]},
      ],
    },
    {
      id: "S13",
      beatId: "B05",
      from: 1240,
      to: 1335,
      text: "厨房外头越来越暖，箱内自然越来越凉。",
      subs: [
        {from: 1240, to: 1335, text: "厨房外头越来越暖，箱内自然越来越凉。", chars: [1241, 1246, 1248, 1254, 1260, 1272, 1274, 1277, 1277, 1288, 1293, 1300, 1313, 1317, 1321, 1323, 1327, 1327]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "用门内冒冷气与后背发烫的反差揭示冰箱是搬运工", from: 1, to: 272, sentenceStartIdx: 0, sentenceCount: 3},
    {id: "B02", intent: "翻开冰箱内部折页说明低温低压制冷剂沸腾吸热", from: 273, to: 570, sentenceStartIdx: 3, sentenceCount: 3},
    {id: "B03", intent: "胶带黏合压缩机说明为什么必须先升温到五六十度", from: 571, to: 806, sentenceStartIdx: 6, sentenceCount: 2},
    {id: "B04", intent: "网点剪报呈现背后冷凝管顺温差把热排进房间空气", from: 807, to: 1046, sentenceStartIdx: 8, sentenceCount: 2},
    {id: "B05", intent: "毛细管降压闭合循环收束全桌", from: 1047, to: 1389, sentenceStartIdx: 10, sentenceCount: 3},
  ],
};

const WORLD_WIDTH = 11600;
const WORLD_HEIGHT = 1400;

const EVAPORATOR_PATH = 'M 110 130 L 580 130 A 45 45 0 0 1 580 220 L 140 220 A 45 45 0 0 0 140 310 L 580 310 A 45 45 0 0 1 580 400 L 110 400';
const STATIONS = [
  {name: '毛细管', x: 220, y: 400, labelX: 282, baseline: 356, anchor: 'start', color: COLLAGE_COLORS.sage},
  {name: '蒸发器', x: 220, y: 160, labelX: 282, baseline: 224, anchor: 'start', color: COLLAGE_COLORS.prussian},
  {name: '压缩机', x: 1140, y: 160, labelX: 1078, baseline: 224, anchor: 'end', color: COLLAGE_COLORS.ochre},
  {name: '冷凝器', x: 1140, y: 400, labelX: 1078, baseline: 356, anchor: 'end', color: COLLAGE_COLORS.terracotta},
] as const;

const CAM_KEYS: CameraKeyframe[] = [
  // Station 1: Cold inside vs hot back
  {frame: 1, cx: 1000, cy: 490, zoom: 0.96},
  {frame: 262, cx: 1000, cy: 490, zoom: 1.02, ease: 'inOutCubic'},
  // Station 2: Fold-open evaporator coil
  {frame: 290, cx: 3400, cy: 490, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 560, cx: 3400, cy: 490, zoom: 1.04, ease: 'inOutCubic'},
  // Station 3: Compressor squeeze (centered promptly by poster frame 583)
  {frame: 582, cx: 5800, cy: 490, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 796, cx: 5800, cy: 490, zoom: 1.04, ease: 'inOutCubic'},
  // Station 4: Rear condenser heat dump
  {frame: 824, cx: 8200, cy: 490, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 1036, cx: 8200, cy: 490, zoom: 1.04, ease: 'inOutCubic'},
  // Station 5: Capillary return + loop overview pull-back
  {frame: 1064, cx: 10600, cy: 490, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 1389, cx: 10600, cy: 490, zoom: 0.93, ease: 'linear'},
];

function tornPoly(x: number, y: number, w: number, h: number, seed: number, tooth = 5): string {
  const cols = Math.max(5, Math.floor(w / 18));
  const rows = Math.max(4, Math.floor(h / 18));
  const dx = w / cols;
  const dy = h / rows;
  const pts: string[] = [];
  for (let i = 0; i <= cols; i++) {
    const j = i === 0 || i === cols ? 0 : ((hashSeed(seed, 't', i) % (tooth * 2)) - tooth);
    pts.push(`${(x + i * dx).toFixed(1)},${(y + j).toFixed(1)}`);
  }
  for (let i = 1; i <= rows; i++) {
    const j = i === rows ? 0 : ((hashSeed(seed, 'r', i) % (tooth * 2)) - tooth);
    pts.push(`${(x + w + j).toFixed(1)},${(y + i * dy).toFixed(1)}`);
  }
  for (let i = cols - 1; i >= 0; i--) {
    const j = i === 0 ? 0 : ((hashSeed(seed, 'b', i) % (tooth * 2)) - tooth);
    pts.push(`${(x + i * dx).toFixed(1)},${(y + h + j).toFixed(1)}`);
  }
  for (let i = rows - 1; i >= 1; i--) {
    const j = ((hashSeed(seed, 'l', i) % (tooth * 2)) - tooth);
    pts.push(`${(x + j).toFixed(1)},${(y + i * dy).toFixed(1)}`);
  }
  return pts.join(' ');
}

const PaperCollageDemoScene: React.FC = () => {
  const {frame, width, height, time} = useFilm();
  const cam = withHandheld(cameraAt(frame, CAM_KEYS), 'collage-cam', frame, {amp: 4.5, rotDeg: 0.16, freq: 0.44});
  const sf = step12(frame);

  // 12fps stepped piston squeeze + live thermal pressure vibration after peak in Station 3
  const pistonStart = time.beat('B03').from + 21;
  const pistonAnchor = time.mark('把它', {beatId: 'B03'});
  const basePiston = seg(sf, pistonStart, pistonAnchor);
  const pistonAction = actionAt(frame, pistonAnchor, 'machine', {
    drive: 6,
    prep: 18,
    settle: 22,
    anticipation: 0.05,
  });
  // Keep the handmade 12fps stepping while giving the final compression a
  // short mechanical push and a delayed paper/rod recoil at contact.
  const pistonP = Math.min(1, Math.max(0, 0.7 * basePiston + 0.3 * pistonAction.progress +
    (basePiston >= 0.92 ? 0.045 * Math.sin(sf * 0.45) : 0)));
  const pistonX = Math.round(145 + pistonP * 310 + pistonAction.recoil * 10);

  const loopU = ((Math.max(0, sf - 1075)) % 120) / 120;
  let beadX = 220;
  let beadY = 400;
  if (loopU < 0.18) {
    beadX = 220;
    beadY = 400 - (loopU / 0.18) * 240;
  } else if (loopU < 0.5) {
    beadX = 220 + ((loopU - 0.18) / 0.32) * 920;
    beadY = 160;
  } else if (loopU < 0.68) {
    beadX = 1140;
    beadY = 160 + ((loopU - 0.5) / 0.18) * 240;
  } else {
    beadX = 1140 - ((loopU - 0.68) / 0.32) * 920;
    beadY = 400;
  }
  const activeStationIdx = loopU < 0.18 ? 0 : loopU < 0.5 ? 1 : loopU < 0.68 ? 2 : 3;
  const refrigerantOffset = -((Math.floor(((frame - 276) * 12) / 30) * 6) % 250);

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
    <div style={{position: 'relative', width, height, overflow: 'hidden'}}>
      <LayeredParallaxStage cam={cam} worldWidth={WORLD_WIDTH} worldHeight={WORLD_HEIGHT} farLayer={farBackdrop}>
        {/* ================= STATION 1 (B01): COLD INSIDE vs HOT BACK ================= */}
        {frame <= 290 ? (
          <>
            <TornPaperCutout x={540} y={88} width={920} height={600} tiltDeg={0.6} paper="kraft" seed={8} startFrame={1} endFrame={12}>
              <svg width={920} height={600} style={{overflow: 'visible'}}>
                <defs>
                  <filter id="s1-sh" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation={5} />
                  </filter>
                </defs>
                <LayeredCutoutShape points={tornPoly(42, 44, 836, 512, 91, 5)} fill="newsprint" shadowBlurId="s1-sh" />
                <StitchedThreadPath d="M 160 280 C 340 210, 560 350, 740 280" color="terracotta" strokeWidth={5} />
                {[0, 1, 2, 3, 4].map((k) => {
                  const mx = 150 + ((Math.floor(sf / 2.5) * 26 + k * 135) % 620);
                  const my = 278 + Math.sin(mx * 0.025) * 48;
                  return (
                    <LayeredCutoutShape
                      key={k}
                      points={tornPoly(mx - 20, my - 20, 40, 40, 95 + k, 4)}
                      fill={mx > 450 ? 'terracotta' : 'prussian'}
                      dx={3}
                      dy={4}
                    />
                  );
                })}
                <BrassPaperPin cx={72} cy={72} r={10} />
                <BrassPaperPin cx={848} cy={72} r={10} />
                <BrassPaperPin cx={72} cy={528} r={10} />
                <BrassPaperPin cx={848} cy={528} r={10} />
              </svg>
            </TornPaperCutout>
            <TornPaperCutout x={210} y={135} width={670} height={420} tiltDeg={-1.8} paper="prussian" seed={11} startFrame={4} endFrame={20}>
              <div style={{padding: '44px 40px', color: COLLAGE_COLORS.cream}}>
                <div style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: 64}}>门内冷气</div>
                <div style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: 48, marginTop: 18, color: COLLAGE_COLORS.ochre}}>
                  4°C → -18°C
                </div>
                <svg width={560} height={140} style={{marginTop: 16, overflow: 'visible'}}>
                  <LayeredCutoutShape points={tornPoly(24, 38, 492, 54, 101, 4)} fill="iceBlue" dx={3} dy={4} />
                  {[0, 1, 2].map((idx) => {
                    const bx = 90 + ((Math.floor(sf / 2.5) * 18 + idx * 145) % 390);
                    return (
                      <LayeredCutoutShape
                        key={idx}
                        points={tornPoly(bx - 22, 42, 44, 44, 120 + idx, 4)}
                        fill={idx % 2 === 0 ? 'ochre' : 'cream'}
                        dx={3}
                        dy={5}
                      />
                    );
                  })}
                </svg>
              </div>
            </TornPaperCutout>
            <MaskingTapeStrip x={185} y={120} length={165} angleDeg={-26} startFrame={16} endFrame={26} />

            <TornPaperCutout x={1090} y={145} width={670} height={420} tiltDeg={1.6} paper="terracotta" seed={22} startFrame={72} endFrame={90}>
              <div style={{padding: '44px 40px', color: COLLAGE_COLORS.cream}}>
                <div style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: 64}}>后背发烫</div>
                <div style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: 48, marginTop: 18, color: COLLAGE_COLORS.cream}}>
                  散热片 55°C+
                </div>
                <svg width={560} height={140} style={{marginTop: 16, overflow: 'visible'}}>
                  {[0, 1].map((row) => {
                    const phase = Math.floor(sf / 2.5) * 16 + row * 40;
                    const dy = Math.sin(phase * 0.18) * 12;
                    const waveD = `M 40 ${52 + row * 42} Q 130 ${16 + row * 42 + dy} 220 ${52 + row * 42} T 380 ${52 + row * 42} T 520 ${52 + row * 42}`;
                    return (
                      <g key={row}>
                        <path d={waveD} fill="none" stroke={COLLAGE_COLORS.espresso} strokeWidth={11} strokeLinecap="round" opacity={0.18} transform="translate(3, 5)" />
                        <path d={waveD} fill="none" stroke={COLLAGE_COLORS.paperPulp} strokeWidth={12} strokeLinecap="round" />
                        <path d={waveD} fill="none" stroke={row === 0 ? COLLAGE_COLORS.ochre : COLLAGE_COLORS.cream} strokeWidth={7} strokeLinecap="round" />
                      </g>
                    );
                  })}
                </svg>
              </div>
            </TornPaperCutout>
            <MaskingTapeStrip x={1615} y={135} length={165} angleDeg={24} startFrame={84} endFrame={94} />

            <CutoutHeadline
              text="冰箱不产冷 · 只是搬热工"
              x={1000}
              y={625}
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
            <TornPaperCutout x={2600} y={88} width={1560} height={680} tiltDeg={0.5} paper="kraft" seed={24} startFrame={268} endFrame={286}>
              <svg width={1560} height={680}>
                <BrassPaperPin cx={36} cy={36} r={10} />
                <BrassPaperPin cx={1524} cy={36} r={10} />
                <BrassPaperPin cx={36} cy={644} r={10} />
                <BrassPaperPin cx={1524} cy={644} r={10} />
              </svg>
            </TornPaperCutout>
            <PaperFoldFlip x={2645} y={120} width={720} height={540} axis="Y" paper="cream" startFrame={276} endFrame={316}>
              <svg width={720} height={540} style={{overflow: 'visible'}}>
                <defs>
                  <filter id="s2-sh" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation={5} />
                  </filter>
                </defs>
                <LayeredCutoutShape points={tornPoly(34, 34, 652, 472, 209, 4)} fill="newsprint" shadowBlurId="s2-sh" dx={4} dy={5} />
                <g fill="none" strokeLinecap="round">
                  <path d={EVAPORATOR_PATH} stroke={COLLAGE_COLORS.espresso} strokeWidth={42} opacity={0.18} transform="translate(4, 6)" />
                  <path d={EVAPORATOR_PATH} stroke={COLLAGE_COLORS.paperPulp} strokeWidth={44} />
                  <path d={EVAPORATOR_PATH} stroke={COLLAGE_COLORS.prussian} strokeWidth={34} />
                  <path d={EVAPORATOR_PATH} stroke={COLLAGE_COLORS.cream} strokeWidth={22} />
                  <g strokeDasharray="0 250" strokeDashoffset={refrigerantOffset}>
                    <path d={EVAPORATOR_PATH} pathLength={1000} stroke={COLLAGE_COLORS.ochre} strokeWidth={18} />
                  </g>
                </g>
              </svg>
            </PaperFoldFlip>
            <MaskingTapeStrip x={2620} y={102} length={165} angleDeg={-25} startFrame={308} endFrame={320} />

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
              y={540}
              size={56}
              paper="ochre"
              tiltDeg={-1.0}
              startFrame={420}
              endFrame={446}
            />
            <TornPaperCutout x={3465} y={640} width={540} height={115} tiltDeg={1.4} paper="cream" seed={29} startFrame={350} endFrame={375}>
              <svg width={540} height={115}>
                {[0, 1, 2, 3, 4].map((b) => {
                  const rise = (Math.floor(sf / 2.5) * 9 + b * 24) % 68;
                  const bx = 68 + b * 102;
                  const by = 86 - rise;
                  return (
                    <LayeredCutoutShape
                      key={b}
                      points={tornPoly(bx - 18, by - 18, 36, 36, 200 + b, 4)}
                      fill={b % 2 === 0 ? 'prussian' : 'ochre'}
                      dx={3}
                      dy={4}
                    />
                  );
                })}
              </svg>
            </TornPaperCutout>
          </>
        ) : null}

        {/* ================= STATION 3 (B03, Poster f=583 & f=660): COMPRESSOR + THERMOMETER & GAUGE ================= */}
        {frame >= 560 && frame <= 820 ? (
          <>
            {/* Double-stacked kraft desk folder + torn newsprint workbench sheet */}
            <TornPaperCutout x={4970} y={84} width={1660} height={690} tiltDeg={0.8} paper="kraft" seed={31} startFrame={564} endFrame={576}>
              <svg width={1660} height={690}>
                <BrassPaperPin cx={38} cy={652} r={11} />
                <BrassPaperPin cx={1622} cy={652} r={11} />
              </svg>
            </TornPaperCutout>

            <TornPaperCutout x={5020} y={115} width={1560} height={625} tiltDeg={-0.9} paper="newsprint" seed={33} startFrame={566} endFrame={578}>
              <svg width={1560} height={625} style={{overflow: 'visible'}}>
                <defs>
                  <filter id="s3-sh" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation={6} />
                  </filter>
                </defs>
                {/* Cut-paper compressor housing cutaway (4-layer cardstock, zero cartoon black borders) */}
                <LayeredCutoutShape points={tornPoly(70, 128, 865, 310, 300, 5)} fill="sage" shadowBlurId="s3-sh" dx={7} dy={9} />
                <LayeredCutoutShape points={tornPoly(105, 165, 795, 236, 301, 5)} fill="cream" shadowBlurId="s3-sh" dx={5} dy={7} />

                {/* Gas chamber clamped cleanly inside x=900 inner cylinder wall (preserves 35px right wall) */}
                <LayeredCutoutShape
                  points={tornPoly(pistonX + 64, 184, Math.max(115, 816 - pistonX), 198, 302, 5)}
                  fill={pistonP > 0.5 ? 'terracotta' : 'prussian'}
                  shadowBlurId="s3-sh"
                  dx={4}
                  dy={5}
                />

                {/* Layered gas molecules inside squeezed chamber */}
                {[0, 1, 2, 3, 4].map((mIdx) => {
                  const spanX = Math.max(80, 780 - (pistonX + 80));
                  const mx = pistonX + 94 + ((mIdx * 79 + Math.floor(sf / 2.5) * 17) % spanX);
                  const my = 222 + ((mIdx * 53) % 124);
                  return (
                    <LayeredCutoutShape
                      key={mIdx}
                      points={tornPoly(mx - 14, my - 14, 28, 28, 350 + mIdx, 3)}
                      fill={pistonP > 0.5 ? 'ochre' : 'cream'}
                      dx={2}
                      dy={3}
                    />
                  );
                })}

                {/* Cut-paper ochre piston head + bevel strip + kraft drive rod */}
                <LayeredCutoutShape points={tornPoly(18, 266, Math.max(36, pistonX - 18), 32, 304, 3)} fill="kraftDeep" dx={3} dy={5} />
                <LayeredCutoutShape points={tornPoly(pistonX, 174, 62, 218, 303, 4)} fill="ochre" shadowBlurId="s3-sh" dx={5} dy={7} />
                <BrassPaperPin cx={pistonX + 31} cy={283} r={11} />

                {/* Cut-paper copper/cream conduit clearly joining compressor outlet into right instrument panel */}
                <path d="M 885 282 L 998 282" fill="none" stroke={COLLAGE_COLORS.espresso} strokeWidth={22} strokeLinecap="round" opacity={0.18} transform="translate(3, 5)" />
                <path d="M 885 282 L 998 282" fill="none" stroke={COLLAGE_COLORS.paperPulp} strokeWidth={24} strokeLinecap="round" />
                <path d="M 885 282 L 998 282" fill="none" stroke={COLLAGE_COLORS.copper} strokeWidth={15} strokeLinecap="round" />
                <path d="M 892 282 L 992 282" fill="none" stroke={COLLAGE_COLORS.cream} strokeWidth={3.5} strokeDasharray="10 8" strokeLinecap="round" />

                {/* Right-half layered cut-paper room/outdoor partition card + pressure gauge + thermometer */}
                <LayeredCutoutShape points={tornPoly(985, 68, 520, 495, 315, 5)} fill="cream" shadowBlurId="s3-sh" dx={7} dy={9} />
                {/* Top indoor vs outdoor thermal contrast header band */}
                <LayeredCutoutShape points={tornPoly(1015, 92, 225, 86, 316, 4)} fill="prussian" dx={3} dy={4} />
                <LayeredCutoutShape points={tornPoly(1255, 92, 225, 86, 317, 4)} fill="terracotta" dx={3} dy={4} />
                <foreignObject x={1015} y={92} width={225} height={86} overflow="visible">
                  <div style={{width: 225, height: 86, display: 'grid', placeItems: 'center', fontFamily: FONT_SANS, fontWeight: 800, fontSize: 30, color: COLLAGE_COLORS.cream}}>
                    室内 26°C
                  </div>
                </foreignObject>
                <foreignObject x={1255} y={92} width={225} height={86} overflow="visible">
                  <div style={{width: 225, height: 86, display: 'grid', placeItems: 'center', fontFamily: FONT_SANS, fontWeight: 800, fontSize: 30, color: COLLAGE_COLORS.cream}}>
                    屋外 35°C
                  </div>
                </foreignObject>

                {/* Layered cut-paper pressure/temperature dial & rising thermometer */}
                <PaperGaugeDial
                  cx={1170}
                  cy={365}
                  r={138}
                  value01={0.22 + pistonP * 0.72}
                  label={pistonP > 0.5 ? '58°C' : '20°C'}
                  subLabel={pistonP > 0.5 ? 'HIGH PRESSURE' : 'LOW TEMP GAS'}
                  tone={pistonP > 0.5 ? 'terracotta' : 'prussian'}
                  shadowBlurId="s3-sh"
                />
                <PaperThermometer
                  x={1360}
                  y={210}
                  width={92}
                  height={285}
                  level01={0.26 + pistonP * 0.68}
                  tempLabel={pistonP > 0.5 ? '升温!' : '先升压'}
                  shadowBlurId="s3-sh"
                />

                {/* Cut-paper caption badge pinned bottom-left inside mat (fades cleanly before CutoutHeadline at f=650) */}
                <g opacity={1 - seg(frame, 638, 650)}>
                  <LayeredCutoutShape points={tornPoly(70, 476, 865, 86, 318, 4)} fill="ochre" dx={4} dy={5} />
                  <BrassPaperPin cx={102} cy={519} r={9} />
                  <BrassPaperPin cx={902} cy={519} r={9} />
                  <foreignObject x={120} y={476} width={765} height={86} overflow="visible">
                    <div style={{width: 765, height: 86, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_SANS, fontWeight: 800, fontSize: 36, color: COLLAGE_COLORS.espresso}}>
                      制冷剂压到更高温，热量才会顺温差向外散
                    </div>
                  </foreignObject>
                </g>
              </svg>
            </TornPaperCutout>
            <MaskingTapeStrip x={4995} y={102} length={175} angleDeg={-24} startFrame={568} endFrame={578} />
            <MaskingTapeStrip x={6455} y={108} length={175} angleDeg={24} startFrame={586} endFrame={598} />

            <CutoutHeadline
              text="压缩机死命挤压升温"
              x={5100}
              y={140}
              size={54}
              paper="terracotta"
              tiltDeg={1.2}
              startFrame={615}
              endFrame={640}
            />
            <CutoutHeadline
              text="瞬间飙升到五六十度"
              x={5560}
              y={590}
              size={56}
              paper="ochre"
              align="center"
              tiltDeg={-0.8}
              startFrame={650}
              endFrame={676}
            />
          </>
        ) : null}

        {/* ================= STATION 4 (B04): CONDENSER HEAT DUMP ================= */}
        {frame >= 800 && frame <= 1060 ? (
          <>
            <TornPaperCutout x={7435} y={88} width={1540} height={660} tiltDeg={0.6} paper="kraft" seed={42} startFrame={804} endFrame={820}>
              <svg width={1540} height={660}>
                <BrassPaperPin cx={38} cy={38} r={10} />
                <BrassPaperPin cx={1502} cy={38} r={10} />
              </svg>
            </TornPaperCutout>
            <TornPaperCutout x={7480} y={115} width={1440} height={580} tiltDeg={1.1} paper="cream" seed={44} startFrame={810} endFrame={834}>
              <svg width={1440} height={580} style={{overflow: 'visible'}}>
                <defs>
                  <filter id="s4-sh" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation={5} />
                  </filter>
                </defs>
                <LayeredCutoutShape points={tornPoly(120, 210, 620, 275, 408, 5)} fill="newsprint" shadowBlurId="s4-sh" />
                <path
                  d="M 180 265 L 680 265 A 42 42 0 0 1 680 349 L 220 349 A 42 42 0 0 0 220 433 L 680 433"
                  fill="none"
                  stroke={COLLAGE_COLORS.espresso}
                  strokeWidth={26}
                  strokeLinecap="round"
                  opacity={0.18}
                  transform="translate(4, 6)"
                />
                <path
                  d="M 180 265 L 680 265 A 42 42 0 0 1 680 349 L 220 349 A 42 42 0 0 0 220 433 L 680 433"
                  fill="none"
                  stroke={COLLAGE_COLORS.paperPulp}
                  strokeWidth={28}
                  strokeLinecap="round"
                />
                <path
                  d="M 180 265 L 680 265 A 42 42 0 0 1 680 349 L 220 349 A 42 42 0 0 0 220 433 L 680 433"
                  fill="none"
                  stroke={COLLAGE_COLORS.terracotta}
                  strokeWidth={20}
                  strokeLinecap="round"
                />
                {[0, 1, 2].map((w) => {
                  const shift = (Math.floor((frame * 12) / 30) * 10 + w * 26) % 70;
                  const wd = `M ${810 + shift} 265 Q ${842 + shift} 330 ${810 + shift} 395`;
                  return (
                    <g key={w}>
                      <path d={wd} fill="none" stroke={COLLAGE_COLORS.paperPulp} strokeWidth={12} strokeLinecap="round" />
                      <path d={wd} fill="none" stroke={COLLAGE_COLORS.terracotta} strokeWidth={7} strokeLinecap="round" />
                    </g>
                  );
                })}
                <LayeredCutoutShape points={tornPoly(990, 395, 340, 120, 411, 5)} fill="newsprint" shadowBlurId="s4-sh" />
                <LayeredCutoutShape points={tornPoly(1030, 425, 260, 62, 412, 4)} fill="prussian" dx={3} dy={4} />
                {[0, 1, 2].map((d) => {
                  const dy = (Math.floor(sf / 2.5) * 8 + d * 24) % 58;
                  return (
                    <LayeredCutoutShape
                      key={d}
                      points={tornPoly(1060 + d * 88, 340 + dy, 30, 34, 420 + d, 4)}
                      fill="prussian"
                      dx={3}
                      dy={4}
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
            <MaskingTapeStrip x={7465} y={100} length={165} angleDeg={-25} startFrame={822} endFrame={834} />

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
            <TornPaperCutout x={9835} y={88} width={1530} height={660} tiltDeg={0.5} paper="kraft" seed={52} startFrame={1044} endFrame={1060}>
              <svg width={1530} height={660}>
                <BrassPaperPin cx={36} cy={624} r={10} />
                <BrassPaperPin cx={1494} cy={624} r={10} />
              </svg>
            </TornPaperCutout>
            <TornPaperCutout x={9880} y={115} width={1440} height={600} tiltDeg={-0.8} paper="cream" seed={55} startFrame={1050} endFrame={1074}>
              <svg width={1440} height={600} style={{overflow: 'visible'}}>
                <defs>
                  <filter id="s5-sh" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation={5} />
                  </filter>
                </defs>
                {/* Stitched twine loop connecting all 4 cut-paper stations */}
                <StitchedThreadPath d="M 220 400 L 220 160 L 1140 160" color="prussian" strokeWidth={7} dash="18 12" />
                <StitchedThreadPath d="M 1140 160 L 1140 400 L 220 400" color="terracotta" strokeWidth={7} dash="18 12" />
                <LayeredCutoutShape points={tornPoly(440, 215, 480, 126, 511, 5)} fill="newsprint" shadowBlurId="s5-sh" />
                {STATIONS.map(({name, x, y, labelX, baseline, anchor, color}, idx) => (
                  <g key={name}>
                    <LayeredCutoutShape points={tornPoly(x - 36, y - 36, 72, 72, 520 + idx, 5)} fill={color} shadowBlurId="s5-sh" />
                    <BrassPaperPin cx={x} cy={y} r={9} />
                    {frame >= 1075 && (
                      <foreignObject
                        x={anchor === 'start' ? labelX : labelX - 240}
                        y={baseline - 48}
                        width={240}
                        height={72}
                        overflow="visible"
                      >
                        <div
                          style={{
                            fontFamily: FONT_SANS,
                            fontWeight: 700,
                            fontSize: 48,
                            lineHeight: 1,
                            color: COLLAGE_COLORS.espresso,
                            textAlign: anchor === 'start' ? 'left' : 'right',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {name}
                        </div>
                      </foreignObject>
                    )}
                    {idx === activeStationIdx && (
                      <circle cx={x} cy={y} r={54} stroke={color} strokeWidth={5} fill="none" strokeDasharray="14 8" />
                    )}
                  </g>
                ))}
                {frame >= 1075 && (
                  <LayeredCutoutShape
                    points={tornPoly(beadX - 22, beadY - 22, 44, 44, 555, 4)}
                    fill="terracotta"
                    dx={4}
                    dy={5}
                  />
                )}
              </svg>
              <div
                style={{
                  position: 'absolute',
                  left: 440,
                  top: 215,
                  width: 480,
                  height: 126,
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: FONT_SANS,
                  fontWeight: 800,
                  fontSize: 42,
                  color: COLLAGE_COLORS.espresso,
                }}
              >
                吸热 ⇄ 放热闭环
              </div>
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
              startFrame={1240}
              endFrame={1265}
            />
          </>
        ) : null}
      </LayeredParallaxStage>

      <PaperCollageSubtitles
        highlights={[
          {text: '搬热工', role: 'A'},
          {text: '零下二十度', role: 'B'},
          {text: '低温气体', role: 'B'},
          {text: '散不掉', role: 'A'},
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
  defaultAudioSrc: 'demo-audio/paper-collage.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest: ({timeline, manifest, width, height}) => {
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
      screenWidth: width,
      screenHeight: height,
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
      screenWidth: width,
      screenHeight: height,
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
      screenWidth: width,
      screenHeight: height,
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
      screenWidth: width,
      screenHeight: height,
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
      screenWidth: width,
      screenHeight: height,
    });

    // Station 3
    manifest.event({frame: 574, type: 'paper_tear', gain: 0.72, pan: 0});
    manifest.event({frame: 586, type: 'tape_pull', gain: 0.55, pan: -0.3});
    emitCollageTextEvents(manifest, {
      id: 's3-comp',
      text: '压缩机死命挤压升温',
      x: 5100,
      y: 140,
      size: 54,
      startFrame: 615,
      endFrame: 640,
      toFrame: 804,
      pan: -0.2,
      sound: 'thud',
      cam: camAt(645),
      screenWidth: width,
      screenHeight: height,
    });
    emitCollageTextEvents(manifest, {
      id: 's3-temp',
      text: '瞬间飙升到五六十度',
      x: 5560,
      y: 590,
      size: 56,
      startFrame: 650,
      endFrame: 676,
      toFrame: 804,
      align: 'center',
      pan: 0.2,
      sound: 'paper_tear',
      cam: camAt(685),
      screenWidth: width,
      screenHeight: height,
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
      screenWidth: width,
      screenHeight: height,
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
      screenWidth: width,
      screenHeight: height,
    });

    // Station 5
    manifest.event({frame: 1050, type: 'paper_tear', gain: 0.72, pan: 0});
    manifest.event({frame: 1064, type: 'tape_pull', gain: 0.56, pan: -0.35});
    manifest.event({frame: 1068, type: 'tape_pull', gain: 0.56, pan: 0.35});
    for (const {name, labelX, baseline, anchor} of STATIONS) {
      emitCollageTextEvents(manifest, {
        id: `s5-${name}`, text: name,
        x: 9880 + labelX, y: 115 + baseline - 48, size: 48,
        startFrame: 1075, endFrame: 1075, toFrame: 1388,
        align: anchor === 'start' ? 'left' : 'right', sound: 'none', cam: camAt(1075),
        screenWidth: width, screenHeight: height,
      });
    }
    emitCollageTextEvents(manifest, {
      id: 's5-loop',
      text: '毛细管降压 · 外暖内凉',
      x: 10600,
      y: 565,
      size: 64,
      startFrame: 1240,
      endFrame: 1265,
      toFrame: timeline.totalFrames,
      align: 'center',
      sound: 'thud',
      cam: camAt(1270),
      screenWidth: width,
      screenHeight: height,
    });
  },
  Component: PaperCollageDemoScene,
});
