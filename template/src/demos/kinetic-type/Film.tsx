import React from 'react';
import {
  FONT_SANS,
  defineFilm,
  seg,
  useFilm,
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
  SyllableSlam,
  WordSplitStack,
  registerKineticBlock,
} from '../../styles/kinetic-type';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: '一秒钟有多长',
  title: '一秒钟有多长',
  mood: 'upbeat',
  sources: [],
  beats: [
    {
      id: 'B01',
      intent: '打破直觉',
      sourceIds: [],
      visual: '一秒 vs 400 年',
      narration: ['你以为的一秒，只是秒针轻跳一小格。'],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 90,
  sentences: [{id: 'S01', beatId: 'B01', from: 10, to: 80, text: '你以为的一秒，只是秒针轻跳一小格。', subs: [{from: 10, to: 80, text: '你以为的一秒，只是秒针轻跳一小格。', chars: [10]}]}],
  beats: [{id: 'B01', intent: '开场', from: 1, to: 90, sentenceStartIdx: 0, sentenceCount: 1}],
};

const KineticDemoScene: React.FC = () => {
  const {frame, time} = useFilm();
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
  if (frame >= b2.from && frame < b3.from) polarity = 'ink';
  else if (frame >= b3.from && frame < b4.from) polarity = 'vermilion';
  else if (frame >= b4.from && frame < b5.from) polarity = 'cream';
  else if (frame >= b5.from && frame < b6.from) polarity = 'ink';
  else if (frame >= b6.from) polarity = 'cream';

  return (
    <KineticScene polarity={polarity}>
      {/* B01: Cream — SyllableSlam + ScaleLadder */}
      {frame < b2.from ? (
        <>
          <SyllableSlam
            polarity="cream"
            words={[
              {text: '一', frame: Math.max(8, fSec - 12)},
              {text: '秒', frame: Math.max(12, fSec - 4), accent: true},
              {text: '钟', frame: fSec + 2},
            ]}
            fontSize={290}
            y={420}
            exitFrame={fHuman - 2}
          />
          <ScaleLadder
            polarity="cream"
            eyebrow="定义时间"
            heroText="400 年"
            subText="人类为锁死这一秒走过的路"
            startFrame={fHuman + 4}
            subFrame={fYears - 8}
            exitFrame={b2.from - 6}
            heroSize={250}
            subSize={54}
            align="center"
          />
        </>
      ) : null}

      {/* B02: Ink — BeatCounter(86400) + WordSplitStack */}
      {frame >= b2.from && frame < b3.from + 12 ? (
        <>
          <BeatCounter
            polarity="ink"
            label="平均太阳日拆分"
            fromValue={1000}
            targetValue={86400}
            suffix=" 份"
            startFrame={b2.from + 6}
            settleFrame={f86400 + 8}
            exitFrame={fEarth - 10}
            fontSize={210}
            labelSize={52}
            y={430}
          />
          <WordSplitStack
            polarity="ink"
            mode="stack"
            leftOrTop="地球在减速"
            rightOrBottom="每天都会产生偏差"
            startFrame={fEarth - 2}
            splitFrame={fSlow}
            exitFrame={b3.from}
            heroSize={195}
            subSize={56}
            y={430}
          />
        </>
      ) : null}

      {/* B03: Vermilion via BandWipe + CounterAperture zoom through '0' */}
      <BandWipe startFrame={b3.from - 6} endFrame={b3.from + 6} bandColor={KINETIC_COLORS.vermilion} />
      {frame >= b3.from && frame < b4.from ? (
        <>
          <ScaleLadder
            polarity="vermilion"
            eyebrow="1967 · 基准改写"
            heroText="钻进原子"
            subText="告别不稳定的地球自转"
            startFrame={b3.from + 6}
            subFrame={f1967}
            exitFrame={f1967 + 20}
            heroSize={220}
            subSize={54}
            align="left"
          />
          <CounterAperture
            glyph="O"
            startFrame={f1967 + 16}
            zoomStart={f1967 + 26}
            zoomEnd={b4.from - 1}
            outerColor={KINETIC_COLORS.ink}
            innerColor={KINETIC_COLORS.cream}
            baseSize={460}
          />
        </>
      ) : null}

      {/* B04: Cream — Cs-133 + BeatCounter(9,192,631,770) */}
      {frame >= b4.from && frame < b5.from + 12 ? (
        <>
          <ScaleLadder
            polarity="cream"
            eyebrow="国际单位制核心"
            heroText="Cs-133"
            subText="电子跃迁发出极其稳定的波"
            startFrame={b4.from + 4}
            subFrame={fCs + 10}
            exitFrame={f91bStart - 92}
            heroSize={240}
            subSize={54}
            align="center"
          />
          <BeatCounter
            polarity="cream"
            label="铯-133 原子连续振动周期"
            fromValue={9100000000}
            targetValue={9192631770}
            startFrame={f91bStart - 82}
            settleFrame={f91bStart + 18}
            exitFrame={b5.from}
            fontSize={148}
            labelSize={52}
            y={440}
          />
        </>
      ) : null}

      {/* B05: Ink via BandWipe — WordSplitStack(split) + ScaleLadder */}
      <BandWipe startFrame={b5.from - 6} endFrame={b5.from + 6} bandColor={KINETIC_COLORS.ink} direction="left" />
      {frame >= b5.from && frame < b6.from + 12 ? (
        <>
          <WordSplitStack
            polarity="ink"
            mode="split"
            leftOrTop="一"
            rightOrBottom="秒"
            centerInsert="ms · µs · ns"
            startFrame={b5.from + 6}
            splitFrame={fSplit}
            exitFrame={fGps - 14}
            heroSize={230}
            subSize={64}
            y={420}
          />
          <ScaleLadder
            polarity="ink"
            eyebrow="现实精度"
            heroText="每毫秒"
            subText="卫星定位都在校准这个节拍"
            startFrame={fGps - 10}
            subFrame={fGps + 8}
            exitFrame={b6.from}
            heroSize={240}
            subSize={56}
            align="left"
          />
        </>
      ) : null}

      {/* B06: Cream via BandWipe — 1s Finale */}
      <BandWipe startFrame={b6.from - 6} endFrame={b6.from + 6} bandColor={KINETIC_COLORS.cream} />
      {frame >= b6.from ? (
        <>
          <SyllableSlam
            polarity="cream"
            words={[
              {text: '1', frame: fFinal},
              {text: 's', frame: fFinal + 10, accent: true},
            ]}
            fontSize={340}
            y={330}
          />
          {frame >= fHeart ? (
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 560,
                width: 1920,
                textAlign: 'center',
                fontFamily: FONT_SANS,
                fontWeight: 800,
                fontSize: 56,
                color: KINETIC_COLORS.ink,
                transform: `translateY(${((1 - seg(frame, fHeart, fHeart + 10)) * 28).toFixed(1)}px)`,
              }}
            >
              原子的心跳 · 分毫不差
            </div>
          ) : null}
        </>
      ) : null}

      <KineticSubtitles polarity={polarity} highlights={[{text: '一秒', role: 'A'}]} emphasis={['原子', '铯 133']} />
    </KineticScene>
  );
};

export const {Root} = defineFilm({
  style: 'kinetic-type',
  slug: 'demo-kinetic-type',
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
      {frame: f1967 + 26, type: 'whoosh', gain: 0.8, duration: 0.9},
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
      y: 360,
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
