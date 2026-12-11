import React from 'react';
import {
  EASE,
  FONT_SANS,
  breathe,
  cameraPath,
  defineFilm,
  drift,
  seg,
  useFilm,
  withHandheld,
  type CameraPathKey,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  BandWipe,
  BeatCounter,
  CounterAperture,
  KINETIC_COLORS,
  KineticScene,
  KineticSubtitles,
  ScaleLadder,
  SwissBackdropGlyph,
  SwissGeometricAnchor,
  SyllableSlam,
  WordSplitStack,
  getScreenPolarity,
  registerKineticBlock,
  type KineticIndexMeta,
} from '../../styles/kinetic-type';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: "一秒钟有多长",
  title: "一秒钟有多长",
  mood: "upbeat",
  sources: [{"id": "S2", "title": "秒", "url": "https://zh.wikipedia.org/wiki/%E7%A7%92"}, {"id": "S3", "title": "格林尼治標準時間", "url": "https://zh.wikipedia.org/wiki/%E6%A0%BC%E6%9E%97%E5%B0%BC%E6%B2%BB%E6%A8%99%E6%BA%96%E6%99%82%E9%96%93"}],
  beats: [
    {
      id: "B01",
      intent: "打破一秒钟只是表针一格的直觉",
      sourceIds: ["S2"],
      visual: "米白底墨黑巨字按重音砸入：一秒 vs 400 年",
      narration: ["你以为的一秒，只是秒针轻跳一小格。", "可人类为了锁死这一秒，花了整整四百年。"],
    },
    {
      id: "B02",
      intent: "早期太阳日 1/86400 定义与地球自转误差",
      sourceIds: ["S2", "S3"],
      visual: "墨黑底尺度阶梯与 86,400 数字计数器在词尾定格",
      narration: ["早年人们把一个平均太阳日拆成八万六千四百份。", "每一份叫作一秒，全靠地球自转来报时。", "可地球其实在悄悄减速，每天都会有偏差。"],
    },
    {
      id: "B03",
      intent: "1967 年改写定义，穿进原子尺度",
      sourceIds: ["S2"],
      visual: "朱红大色带横扫推屏，随后穿过巨型 0 的内孔进入原子层",
      narration: ["地球既然靠不住，科学家干脆钻进原子内部。", "一九六七年，秒的基准彻底改写。"],
    },
    {
      id: "B04",
      intent: "铯-133 原子 9,192,631,770 次跃迁周期",
      sourceIds: ["S2"],
      visual: "米白舞台巨大等宽数字快速滚动并精确停在 9,192,631,770",
      narration: ["在铯 133 原子里，电子跃迁发出极其稳定的波。", "它连续振动九十一亿九千二百多万次，", "精确到九一九二六三一七七零周，才算一秒。"],
    },
    {
      id: "B05",
      intent: "十进制拆分成毫秒微秒纳秒，支撑现代导航",
      sourceIds: ["S2"],
      visual: "字块从中间拆开并垂直堆叠 ms、µs、ns 尺度阶梯",
      narration: ["有了稳定节拍，秒被拆成毫秒、微秒甚至纳秒。", "你手机里的卫星定位，每毫秒都在校准它。"],
    },
    {
      id: "B06",
      intent: "回到极简 1s 收尾呼应开场",
      sourceIds: ["S2"],
      visual: "朱红色带翻回米白底，巨幅 1s 搭配朱红底线定格收束",
      narration: ["一秒钟从此不再仰望太阳。", "它藏在原子的心跳里，分毫不差。"],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1371,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 98,
      text: "你以为的一秒，只是秒针轻跳一小格。",
      subs: [
        {from: 27, to: 98, text: "你以为的一秒，只是秒针轻跳一小格。", chars: [28, 32, 34, 37, 40, 43, 43, 58, 62, 64, 70, 73, 80, 83, 85, 90, 90]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 107,
      to: 178,
      text: "可人类为了锁死这一秒，花了整整四百年。",
      subs: [
        {from: 107, to: 178, text: "可人类为了锁死这一秒，花了整整四百年。", chars: [107, 111, 116, 118, 121, 123, 129, 132, 136, 138, 138, 147, 152, 154, 158, 164, 170, 173, 173]},
      ],
    },
    {
      id: "S03",
      beatId: "B02",
      from: 203,
      to: 297,
      text: "早年人们把一个平均太阳日拆成八万六千四百份。",
      subs: [
        {from: 203, to: 297, text: "早年人们把一个平均太阳日拆成八万六千四百份。", chars: [204, 209, 213, 217, 220, 223, 226, 228, 232, 237, 241, 246, 251, 263, 267, 272, 276, 279, 283, 288, 291, 291]},
      ],
    },
    {
      id: "S04",
      beatId: "B02",
      from: 306,
      to: 386,
      text: "每一份叫作一秒，全靠地球自转来报时。",
      subs: [
        {from: 306, to: 386, text: "每一份叫作一秒，全靠地球自转来报时。", chars: [306, 312, 314, 319, 330, 333, 336, 336, 345, 351, 356, 359, 363, 367, 370, 374, 378, 378]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 395,
      to: 473,
      text: "可地球其实在悄悄减速，每天都会有偏差。",
      subs: [
        {from: 395, to: 473, text: "可地球其实在悄悄减速，每天都会有偏差。", chars: [395, 400, 403, 409, 414, 418, 421, 425, 430, 434, 434, 445, 448, 453, 456, 460, 462, 466, 466]},
      ],
    },
    {
      id: "S06",
      beatId: "B03",
      from: 498,
      to: 585,
      text: "地球既然靠不住，科学家干脆钻进原子内部。",
      subs: [
        {from: 498, to: 585, text: "地球既然靠不住，科学家干脆钻进原子内部。", chars: [500, 504, 509, 512, 516, 520, 522, 522, 538, 541, 544, 549, 553, 559, 562, 568, 571, 576, 579, 579]},
      ],
    },
    {
      id: "S07",
      beatId: "B03",
      from: 594,
      to: 661,
      text: "一九六七年，秒的基准彻底改写。",
      subs: [
        {from: 594, to: 661, text: "一九六七年，秒的基准彻底改写。", chars: [594, 598, 602, 606, 611, 611, 624, 631, 633, 636, 641, 646, 649, 653, 653]},
      ],
    },
    {
      id: "S08",
      beatId: "B04",
      from: 686,
      to: 777,
      text: "在铯 133 原子里，电子跃迁发出极其稳定的波。",
      subs: [
        {from: 686, to: 777, text: "在铯 133 原子里，电子跃迁发出极其稳定的波。", chars: [687, 692, 692, 709, 709, 709, 709, 713, 716, 721, 721, 728, 734, 737, 740, 746, 749, 753, 757, 760, 764, 767, 769, 769]},
      ],
    },
    {
      id: "S09",
      beatId: "B04",
      from: 786,
      to: 849,
      text: "它连续振动九十一亿九千二百多万次，",
      subs: [
        {from: 786, to: 849, text: "它连续振动九十一亿九千二百多万次，", chars: [786, 790, 795, 798, 801, 806, 810, 813, 816, 820, 825, 829, 832, 836, 838, 841, 841]},
      ],
    },
    {
      id: "S10",
      beatId: "B04",
      from: 855,
      to: 946,
      text: "精确到九一九二六三一七七零周，才算一秒。",
      subs: [
        {from: 855, to: 946, text: "精确到九一九二六三一七七零周，才算一秒。", chars: [857, 862, 865, 869, 874, 877, 882, 887, 892, 896, 901, 905, 909, 913, 913, 929, 933, 936, 940, 940]},
      ],
    },
    {
      id: "S11",
      beatId: "B05",
      from: 971,
      to: 1076,
      text: "有了稳定节拍，秒被拆成毫秒、微秒甚至纳秒。",
      subs: [
        {from: 971, to: 1076, text: "有了稳定节拍，秒被拆成毫秒、微秒甚至纳秒。", chars: [972, 976, 978, 982, 986, 991, 991, 1006, 1010, 1013, 1018, 1022, 1028, 1028, 1040, 1046, 1051, 1061, 1066, 1069, 1069]},
      ],
    },
    {
      id: "S12",
      beatId: "B05",
      from: 1085,
      to: 1170,
      text: "你手机里的卫星定位，每毫秒都在校准它。",
      subs: [
        {from: 1085, to: 1170, text: "你手机里的卫星定位，每毫秒都在校准它。", chars: [1085, 1090, 1094, 1098, 1101, 1103, 1107, 1110, 1114, 1114, 1127, 1131, 1136, 1141, 1153, 1157, 1161, 1164, 1164]},
      ],
    },
    {
      id: "S13",
      beatId: "B06",
      from: 1195,
      to: 1252,
      text: "一秒钟从此不再仰望太阳。",
      subs: [
        {from: 1195, to: 1252, text: "一秒钟从此不再仰望太阳。", chars: [1196, 1200, 1205, 1210, 1224, 1229, 1232, 1235, 1239, 1242, 1246, 1246]},
      ],
    },
    {
      id: "S14",
      beatId: "B06",
      from: 1261,
      to: 1318,
      text: "它藏在原子的心跳里，分毫不差。",
      subs: [
        {from: 1261, to: 1318, text: "它藏在原子的心跳里，分毫不差。", chars: [1261, 1265, 1270, 1273, 1276, 1281, 1283, 1286, 1291, 1291, 1299, 1304, 1309, 1311, 1311]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "打破一秒钟只是表针一格的直觉", from: 1, to: 190, sentenceStartIdx: 0, sentenceCount: 2},
    {id: "B02", intent: "早期太阳日 1/86400 定义与地球自转误差", from: 191, to: 485, sentenceStartIdx: 2, sentenceCount: 3},
    {id: "B03", intent: "1967 年改写定义，穿进原子尺度", from: 486, to: 673, sentenceStartIdx: 5, sentenceCount: 2},
    {id: "B04", intent: "铯-133 原子 9,192,631,770 次跃迁周期", from: 674, to: 958, sentenceStartIdx: 7, sentenceCount: 3},
    {id: "B05", intent: "十进制拆分成毫秒微秒纳秒，支撑现代导航", from: 959, to: 1182, sentenceStartIdx: 10, sentenceCount: 2},
    {id: "B06", intent: "回到极简 1s 收尾呼应开场", from: 1183, to: 1371, sentenceStartIdx: 12, sentenceCount: 2},
  ],
};

const KineticDemoScene: React.FC = () => {
  const {frame, time, timeline, width, height, safeBottom} = useFilm();
  const portrait = height > width;
  const stageScale = portrait ? width / 1920 : 1;
  const stageTop = portrait ? Math.round((safeBottom - 910 * stageScale) / 2) : 0;
  const b1 = time.beat('B01');
  const b2 = time.beat('B02');
  const b3 = time.beat('B03');
  const b4 = time.beat('B04');
  const b5 = time.beat('B05');
  const b6 = time.beat('B06');

  const fSec = time.mark('一秒', {beatId: 'B01'});
  const fHuman = time.mark('人类', {beatId: 'B01'});
  const fYears = time.mark('四百年', {beatId: 'B01'});
  const f86400 = time.mark('八万六千四百', {beatId: 'B02'});
  const fEarth = time.mark('地球其实', {beatId: 'B02'});
  const fSlow = time.mark('减速', {beatId: 'B02'});
  const f1967 = time.mark('一九六七年', {beatId: 'B03'});
  const fCs = time.mark('铯 133', {beatId: 'B04'});
  const f91bStart = time.mark('九一九', {beatId: 'B04'});
  const fSplit = time.mark('毫秒', {beatId: 'B05'});
  const fGps = time.mark('卫星定位', {beatId: 'B05'});
  const fFinal = time.mark('一秒钟', {beatId: 'B06'});
  const fHeart = time.mark('心跳', {beatId: 'B06'});

  let polarity: 'cream' | 'ink' | 'vermilion' = 'cream';
  if (frame >= b2.from && frame < b3.from + 6) polarity = 'ink';
  else if (frame >= b3.from + 6 && frame < b4.from) polarity = 'vermilion';
  else if (frame >= b4.from && frame < b5.from + 6) polarity = 'cream';
  else if (frame >= b5.from + 6 && frame < b6.from + 6) polarity = 'ink';
  else if (frame >= b6.from + 6) polarity = 'cream';

  let indexMeta: KineticIndexMeta = {section: '01 / PERCEPTION', code: 'Δt = 1s', folio: 'METROLOGY'};
  if (frame >= b2.from && frame < b3.from + 6) indexMeta = {section: '02 / SOLAR DAY', code: '1 / 86,400', folio: 'EARTH ROTATION'};
  else if (frame >= b3.from + 6 && frame < b4.from) indexMeta = {section: '03 / REDEFINITION', code: '1967 CGPM', folio: 'ATOMIC ERA'};
  else if (frame >= b4.from && frame < b5.from + 6) indexMeta = {section: '04 / HYPERFINE', code: 'Cs-133', folio: '9.19 GHz'};
  else if (frame >= b5.from + 6 && frame < b6.from + 6) indexMeta = {section: '05 / SUBDIVISION', code: 'ms · µs · ns', folio: 'NAVIGATION'};
  else if (frame >= b6.from + 6) indexMeta = {section: '06 / STANDARD', code: '1.000000000 s', folio: 'SI UNIT'};

  const camKeys: CameraPathKey[] = [
    {frame: 1, cx: 960, cy: 445, zoom: 1.06},
    {frame: fHuman - 6, cx: 944, cy: 438, zoom: 1.0},
    {frame: b2.from - 1, cx: 974, cy: 452, zoom: 1.09},
    {frame: b2.from, cx: 960, cy: 445, zoom: 0.98},
    {frame: fEarth - 6, cx: 978, cy: 455, zoom: 1.11},
    {frame: b3.from, cx: 946, cy: 440, zoom: 1.0},
    {frame: f1967 + 24, cx: 974, cy: 452, zoom: 1.09},
    {frame: b4.from, cx: 960, cy: 445, zoom: 1.0},
    {frame: f91bStart - 90, cx: 946, cy: 436, zoom: 1.07},
    {frame: f91bStart + 18, cx: 960, cy: 448, zoom: 0.98},
    {frame: b5.from - 1, cx: 976, cy: 455, zoom: 1.1},
    {frame: b5.from, cx: 944, cy: 438, zoom: 0.98},
    {frame: fSplit - 6, cx: 970, cy: 452, zoom: 1.07},
    {frame: fGps - 14, cx: 954, cy: 442, zoom: 1.14},
    {frame: b6.from - 1, cx: 954, cy: 442, zoom: 1.02},
    {frame: b6.from, cx: 944, cy: 440, zoom: 1.16},
    {frame: timeline.totalFrames, cx: 974, cy: 454, zoom: 0.96},
  ];
  const cam = withHandheld(cameraPath(frame, camKeys), 'kinetic-cam', frame, {amp: 6, rotDeg: 0.35, freq: 0.45});
  const heartBreath = breathe('kt-heart', frame, 0.026, 0.46);
  const heartDrift = drift('kt-heart-d', frame, {amp: 7, rotAmp: 0, freq: 0.4});

  const pal = getScreenPolarity(polarity);

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', backgroundColor: pal.bg}}>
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
      <KineticScene
        polarity={polarity}
        cam={cam}
        indexMeta={indexMeta}
        stageSize={portrait ? {width: 1920, height: 1080, safeBottom: 910} : undefined}
      >
        {/* B01: Cream — Escapement dial anchor + SyllableSlam + ScaleLadder */}
        {frame < b2.from ? (
          <>
            <SwissBackdropGlyph glyph="400" polarity="cream" startFrame={1} exitFrame={b2.from - 4} x={1440} y={560} fontSize={540} />
            <SwissGeometricAnchor variant="escapement" polarity="cream" startFrame={4} exitFrame={b2.from - 4} />
            <SyllableSlam
              polarity="cream"
              words={[
                {text: '一', frame: Math.max(4, fSec - 28)},
                {text: '秒', frame: Math.max(12, fSec - 4), accent: true},
                {text: '钟', frame: fSec + 2},
              ]}
              fontSize={290}
              y={420}
              exitFrame={fHuman - 4}
            />
            <ScaleLadder
              polarity="cream"
              eyebrow="定义时间"
              heroText="400 年"
              subText="人类为锁死这一秒走过的路"
              startFrame={fHuman - 4}
              subFrame={fYears - 8}
              heroSize={250}
              subSize={54}
              align="center"
            />
          </>
        ) : null}

        {/* B02: Ink — Solar dial + BeatCounter(86400) + WordSplitStack */}
        {frame >= b2.from && frame < b3.from + 6 ? (
          <>
            <SwissBackdropGlyph glyph="24H" polarity="ink" startFrame={b2.from} exitFrame={b3.from} x={1480} y={560} fontSize={500} />
            <SwissGeometricAnchor variant="solar-dial" polarity="ink" startFrame={b2.from} exitFrame={b3.from} />
            <BeatCounter
              polarity="ink"
              label="平均太阳日拆分"
              subLabel="每一份叫作一秒 · 靠地球自转报时"
              subLabelFrame={f86400 + 34}
              fromValue={1000}
              targetValue={86400}
              suffix=" 份"
              startFrame={b2.from}
              settleFrame={f86400 + 8}
              exitFrame={fEarth - 4}
              fontSize={265}
              labelSize={56}
              y={430}
            />
            <WordSplitStack
              polarity="ink"
              mode="stack"
              leftOrTop="地球在减速"
              rightOrBottom="每天都会产生偏差"
              startFrame={fEarth - 4}
              splitFrame={fSlow}
              heroSize={195}
              subSize={56}
              y={430}
            />
          </>
        ) : null}

        {/* B03: Vermilion via BandWipe + Atomic Monolith right anchor + CounterAperture zoom through '0' */}
        <BandWipe startFrame={b3.from - 6} endFrame={b3.from + 6} bandColor={KINETIC_COLORS.vermilion} />
        {frame >= b3.from && frame < b4.from ? (
          <>
            <SwissBackdropGlyph glyph="1967" polarity="vermilion" startFrame={b3.from} exitFrame={f1967 + 18} x={560} y={640} fontSize={420} />
            <SwissGeometricAnchor
              variant="atomic-monolith"
              polarity="vermilion"
              startFrame={b3.from + 2}
              exitFrame={f1967 + 18}
              bleedGlyph="67"
              specLines={['SI · 1967', 'Cs-133 TRANSITION', '9,192,631,770 Hz']}
            />
            <ScaleLadder
              polarity="vermilion"
              eyebrow="1967 · 基准改写"
              heroText="钻进原子"
              subText="告别不稳定的地球自转"
              startFrame={b3.from}
              subFrame={b3.from + 14}
              exitFrame={f1967 + 18}
              heroSize={204}
              subSize={52}
              maxWidth={890}
              align="left"
            />
            <CounterAperture
              glyph="O"
              startFrame={f1967 + 18}
              zoomStart={f1967 + 36}
              zoomEnd={b4.from}
              outerColor={KINETIC_COLORS.ink}
              innerColor={KINETIC_COLORS.cream}
              baseSize={460}
            />
          </>
        ) : null}

        {/* B04: Cream — Cs-133 + BeatCounter(9,192,631,770) */}
        {frame >= b4.from && frame < b5.from + 6 ? (
          <>
            <SwissBackdropGlyph glyph="133" polarity="cream" startFrame={b4.from} exitFrame={b5.from} x={1460} y={580} fontSize={540} />
            <SwissGeometricAnchor variant="chronometer" polarity="cream" startFrame={b4.from} exitFrame={b5.from} />
            <ScaleLadder
              polarity="cream"
              eyebrow="国际单位制核心"
              heroText="Cs-133"
              subText="电子跃迁发出极其稳定的波"
              startFrame={b4.from}
              subFrame={fCs + 10}
              exitFrame={f91bStart - 90}
              heroSize={240}
              subSize={54}
              align="center"
            />
            <BeatCounter
              polarity="cream"
              label="铯-133 原子连续振动周期"
              fromValue={9100000000}
              targetValue={9192631770}
              startFrame={f91bStart - 90}
              settleFrame={f91bStart + 18}
              fontSize={165}
              labelSize={54}
              y={440}
            />
          </>
        ) : null}

        {/* B05: Ink via BandWipe — WordSplitStack(split) + ScaleLadder with logarithmic scale-bars anchor */}
        <BandWipe startFrame={b5.from - 6} endFrame={b5.from + 6} bandColor={KINETIC_COLORS.ink} direction="left" />
        {frame >= b5.from && frame < b6.from + 6 ? (
          <>
            <SwissBackdropGlyph glyph="10⁻⁹" polarity="ink" startFrame={b5.from} exitFrame={b6.from} x={480} y={620} fontSize={400} />
            <WordSplitStack
              polarity="ink"
              mode="split"
              leftOrTop="一"
              rightOrBottom="秒"
              centerInsert="ms · µs · ns"
              startFrame={b5.from}
              splitFrame={fSplit - 20}
              exitFrame={fGps - 14}
              heroSize={330}
              subSize={72}
              y={420}
            />
            <SwissGeometricAnchor variant="scale-bars" polarity="ink" startFrame={fGps - 14} exitFrame={b6.from} />
            <ScaleLadder
              polarity="ink"
              eyebrow="现实精度"
              heroText="每毫秒"
              subText="卫星定位都在校准这个节拍"
              startFrame={fGps - 14}
              subFrame={fGps + 8}
              heroSize={220}
              subSize={52}
              maxWidth={890}
              align="left"
            />
          </>
        ) : null}

        {/* B06: Cream via BandWipe — 1s Finale with monumental precision chronometer backdrop */}
        <BandWipe startFrame={b6.from - 6} endFrame={b6.from + 6} bandColor={KINETIC_COLORS.cream} />
        {frame >= b6.from ? (
          <>
            <SwissBackdropGlyph glyph="01" polarity="cream" startFrame={b6.from} x={1520} y={560} fontSize={600} />
            <SwissGeometricAnchor variant="chronometer" polarity="cream" startFrame={b6.from} />
            <SyllableSlam
              polarity="cream"
              words={[
                {text: '1', frame: b6.from},
                {text: 's', frame: fFinal + 10, accent: true},
              ]}
              fontSize={360}
              y={305}
            />
            {frame >= b6.from + 14 ? (
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 525,
                  width: 1920,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 20,
                  transform: `translate(${heartDrift.dx.toFixed(1)}px, ${(heartDrift.dy + (1 - EASE.emphasizedDecel(seg(frame, b6.from + 14, b6.from + 26))) * 32).toFixed(1)}px) scale(${heartBreath.toFixed(4)})`,
                }}
              >
                <div
                  style={{
                    height: 6,
                    width: Math.round(1080 * EASE.emphasizedDecel(seg(frame, b6.from + 14, b6.from + 34))),
                    backgroundColor: KINETIC_COLORS.vermilion,
                  }}
                />
                <div
                  style={{
                    fontFamily: FONT_SANS,
                    fontWeight: 800,
                    fontSize: 60,
                    color: KINETIC_COLORS.ink,
                    transform: `translateY(${((1 - EASE.emphasizedDecel(seg(frame, fHeart - 18, fHeart - 4))) * 22 * (frame >= fHeart - 18 ? 1 : 0)).toFixed(1)}px)`,
                  }}
                >
                  {frame >= fHeart - 18 ? '原子的心跳 · 分毫不差' : '从此不再仰望太阳'}
                </div>
              </div>
            ) : null}
          </>
        ) : null}
      </KineticScene>
      </div>

      <KineticSubtitles polarity={polarity} highlights={[{text: '一秒', role: 'A'}]} emphasis={['原子', '铯 133']} />
    </div>
  );
};

export const {Root} = defineFilm({
  style: 'kinetic-type',
  slug: 'demo-kinetic-type',
  defaultAudioSrc: 'demo-audio/kinetic-type.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest: ({timeline, time, manifest}) => {
    const b1 = time.beat('B01');
    const b2 = time.beat('B02');
    const b3 = time.beat('B03');
    const b4 = time.beat('B04');
    const b5 = time.beat('B05');
    const b6 = time.beat('B06');

    const fSec = time.mark('一秒', {beatId: 'B01'});
    const fHuman = time.mark('人类', {beatId: 'B01'});
    const fYears = time.mark('四百年', {beatId: 'B01'});
    const f86400 = time.mark('八万六千四百', {beatId: 'B02'});
    const fEarth = time.mark('地球其实', {beatId: 'B02'});
    const fSlow = time.mark('减速', {beatId: 'B02'});
    const f1967 = time.mark('一九六七年', {beatId: 'B03'});
    const fCs = time.mark('铯 133', {beatId: 'B04'});
    const f91bStart = time.mark('九一九', {beatId: 'B04'});
    const fSplit = time.mark('毫秒', {beatId: 'B05'});
    const fGps = time.mark('卫星定位', {beatId: 'B05'});
    const fFinal = time.mark('一秒钟', {beatId: 'B06'});
    const fHeart = time.mark('心跳', {beatId: 'B06'});

    manifest.eventsMany([
      {frame: Math.max(8, fSec - 12), type: 'slam', gain: 0.8},
      {frame: Math.max(12, fSec - 4), type: 'slam', gain: 0.9},
      {frame: fHuman + 4, type: 'slam', gain: 0.85},
      {frame: b2.from, type: 'click', gain: 0.7},
      {frame: f86400 + 8, type: 'slam', gain: 0.95},
      {frame: fEarth - 2, type: 'click', gain: 0.75},
      {frame: b3.from - 6, type: 'band_wipe', gain: 0.85, duration: 0.4},
      {frame: f1967 + 36, type: 'whoosh', gain: 0.8, duration: 0.9},
      {frame: b4.from + 4, type: 'slam', gain: 0.8},
      {frame: f91bStart - 50, type: 'tick', gain: 0.5},
      {frame: f91bStart - 15, type: 'tick', gain: 0.55},
      {frame: f91bStart + 18, type: 'slam', gain: 1.0},
      {frame: b5.from - 6, type: 'band_wipe', gain: 0.85, duration: 0.4},
      {frame: fSplit, type: 'click', gain: 0.8},
      {frame: fGps - 10, type: 'slam', gain: 0.85},
      {frame: b6.from - 6, type: 'band_wipe', gain: 0.85, duration: 0.4},
      {frame: fFinal, type: 'slam', gain: 0.95},
      {frame: fHeart, type: 'click', gain: 0.7},
    ]);

    registerKineticBlock(manifest, {
      id: 'b1-sec',
      text: '一秒钟',
      fromFrame: Math.max(8, fSec - 12),
      writeEndFrame: fSec + 12,
      toFrame: fHuman - 2,
      fontSize: 290,
      x: 960,
      y: 420,
    });
    registerKineticBlock(manifest, {
      id: 'b1-400',
      text: '400 年',
      fromFrame: fHuman + 4,
      writeEndFrame: fHuman + 15,
      toFrame: b2.from - 6,
      fontSize: 250,
      x: 960,
      y: 340,
    });
    registerKineticBlock(manifest, {
      id: 'b2-86400',
      text: '86,400 份',
      fromFrame: b2.from + 6,
      writeEndFrame: f86400 + 8,
      toFrame: fEarth - 10,
      fontSize: 210,
      x: 960,
      y: 440,
    });
    registerKineticBlock(manifest, {
      id: 'b2-slow',
      text: '地球在减速',
      fromFrame: fEarth - 2,
      writeEndFrame: fEarth + 10,
      toFrame: b3.from - 2,
      fontSize: 195,
      x: 960,
      y: 420,
    });
    registerKineticBlock(manifest, {
      id: 'b3-atom',
      text: '钻进原子',
      fromFrame: b3.from + 6,
      writeEndFrame: b3.from + 20,
      toFrame: f1967 + 20,
      fontSize: 220,
      x: 140,
      y: 396,
      align: 'left',
    });
    registerKineticBlock(manifest, {
      id: 'b3-support',
      text: '告别不稳定的地球自转',
      fromFrame: b3.from + 18,
      writeEndFrame: b3.from + 28,
      toFrame: f1967 + 20,
      fontSize: 54,
      x: 140,
      y: 593,
      align: 'left',
    });
    registerKineticBlock(manifest, {
      id: 'b4-cs',
      text: 'Cs-133',
      fromFrame: b4.from + 4,
      writeEndFrame: fCs + 16,
      toFrame: f91bStart - 92,
      fontSize: 240,
      x: 960,
      y: 360,
    });
    registerKineticBlock(manifest, {
      id: 'b4-91b',
      text: '9,192,631,770',
      fromFrame: f91bStart - 82,
      writeEndFrame: f91bStart + 18,
      toFrame: b5.from - 2,
      fontSize: 148,
      x: 960,
      y: 440,
    });
    registerKineticBlock(manifest, {
      id: 'b5-split',
      text: 'ms µs ns',
      fromFrame: b5.from + 6,
      writeEndFrame: fSplit + 12,
      toFrame: fGps - 14,
      fontSize: 64,
      x: 960,
      y: 420,
    });
    registerKineticBlock(manifest, {
      id: 'b5-gps',
      text: '每毫秒',
      fromFrame: fGps - 10,
      writeEndFrame: fGps + 10,
      toFrame: b6.from - 2,
      fontSize: 240,
      x: 140,
      y: 360,
      align: 'left',
    });
    registerKineticBlock(manifest, {
      id: 'b6-1s',
      text: '1 s',
      fromFrame: fFinal,
      writeEndFrame: fFinal + 20,
      toFrame: timeline.totalFrames,
      fontSize: 340,
      x: 960,
      y: 330,
    });
  },
  Component: KineticDemoScene,
});
