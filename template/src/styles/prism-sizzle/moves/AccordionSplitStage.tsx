import React from 'react';
import {
  EASE,
  SPRING,
  anticipateOvershoot,
  chromaticShiftOffsets,
  evalAccordionWeights,
  evalBeatPulse,
  morphRing,
  pickBeatHitFrame,
  seg,
  slotRollValue,
  specularSweepX,
  splitPaneRects,
  useFilm,
  type LayoutRect,
} from '../../../core';
import {assertUniqueAudibleVideoSlots, type PrismMediaSlot} from '../media';
import {AccordionCorePane} from './accordionCorePane';
import {AccordionKpiPane, AccordionSpecPane} from './accordionPanes';
import {regularPolygonRing, starPolygonRing} from './shared';

export interface AccordionSplitStageProps {
  startFrame: number;
  endFrame: number;
  kpiValue?: number;
  kpiUnit?: string;
  kpiCaption?: string;
  specRows?: ReadonlyArray<{label: string; value: string}>;
  latencyLabel?: string;
  paneMedia?: readonly [PrismMediaSlot | undefined, PrismMediaSlot | undefined, PrismMediaSlot | undefined];
  paneTitles?: readonly [string?, string?, string?];
  paneFooter?: string;
  weightPresets?: readonly (readonly [number, number, number])[];
  beatSync?: boolean;
}

const DEFAULT_ACCORDION_PRESETS: readonly (readonly [number, number, number])[] = [
  [1.05, 2.0, 1.15],
  [1.5, 1.7, 1.0],
  [1.08, 2.42, 0.85],
  [1.26, 1.87, 1.53],
];

/**
 * Fused B+A+C dynamic 3-pane accordion split-screen:
 * - Pane 1 (Acid Lime): rolling KPI + optional media preview + staggered equalizer
 * - Pane 2 (Obsidian): real media showcase or morphing chromatic crystal + specular sheen + 16-bar beat spectrum
 * - Pane 3 (Chalk Editorial): crisp spec table + optional framed screenshot + machined toggle
 * Adapts automatically between horizontal (16:9) and vertical (9:16).
 */
export const AccordionSplitStage: React.FC<AccordionSplitStageProps> = ({
  startFrame,
  endFrame,
  kpiValue = 10.4,
  kpiUnit = '×',
  kpiCaption = '实测吞吐跃升',
  specRows = [
    {label: 'PIPELINE', value: '4K HDR'},
    {label: 'SYNC LOCK', value: '0.4ms'},
    {label: 'COLOR DEPTH', value: '12-BIT'},
  ],
  latencyLabel = 'ZERO-JITTER CLOCK',
  paneMedia,
  paneTitles,
  paneFooter = 'PROGRAMMATIC RENDER',
  weightPresets = DEFAULT_ACCORDION_PRESETS,
  beatSync = true,
}) => {
  const {frame, fps, width, safeBottom, aspect, time, assetsManifest} = useFilm();
  const pane0Media = paneMedia?.[0];
  const pane1Media = paneMedia?.[1];
  const pane2Media = paneMedia?.[2];
  assertUniqueAudibleVideoSlots(assetsManifest, [pane0Media, pane1Media, pane2Media], fps);
  if (frame < startFrame || frame > endFrame) return null;

  const isPortrait = aspect === '9:16' || width < safeBottom;
  const local = frame - startFrame;
  const span = Math.max(1, endFrame - startFrame);
  const useGrid = beatSync ? time.beatGrid : null;

  let weights: number[];
  if (useGrid) {
    weights = evalAccordionWeights(frame, startFrame, endFrame, weightPresets, useGrid, {
      kind: 'auto',
      transitionFrames: 10,
    }).weights;
  } else {
    const wPhase1 = EASE.emphasizedDecel(seg(local, 4, Math.min(28, span * 0.25)));
    const wPhase2 = EASE.emphasizedDecel(seg(local, span * 0.3, span * 0.55));
    const wPhase3 = EASE.emphasizedDecel(seg(local, span * 0.62, span * 0.86));
    weights = [
      1.05 + 0.45 * wPhase1 - 0.42 * wPhase2 + 0.18 * wPhase3,
      2.0 - 0.3 * wPhase1 + 0.72 * wPhase2 - 0.55 * wPhase3,
      1.15 - 0.15 * wPhase1 - 0.3 * wPhase2 + 0.68 * wPhase3,
    ];
  }

  const beatPulse = useGrid
    ? evalBeatPulse(frame, startFrame, endFrame, useGrid, {kind: 'beat', decayFrames: 9}).pulse
    : 0;
  const toggleHitLocal = useGrid
    ? pickBeatHitFrame(useGrid, startFrame, endFrame, 0.34, {kind: 'auto'}).frame - startFrame
    : Math.round(span * 0.34);
  const sheenHitLocal = useGrid
    ? pickBeatHitFrame(useGrid, startFrame, endFrame, 0.22, {kind: 'beat'}).frame - startFrame
    : Math.round(span * 0.2);

  const padX = isPortrait ? 44 : 64;
  const topY = isPortrait ? 86 : 74;
  const padB = isPortrait ? 44 : 52;
  const bounds: LayoutRect = {
    x: padX,
    y: topY,
    w: width - padX * 2,
    h: safeBottom - topY - padB,
    r: 22,
  };
  const panes = splitPaneRects(weights, bounds, isPortrait ? 16 : 18, isPortrait ? 'vertical' : 'horizontal');

  const kpiRoll = slotRollValue(kpiValue, seg(local, 8, Math.max(24, span * 0.42)));
  const toggleOn = anticipateOvershoot(local, toggleHitLocal, Math.max(toggleHitLocal + 12, Math.round(span * 0.55)), {
    pullback: 0.14,
    springCfg: SPRING.bouncy,
  });

  const crystalRadius = Math.min(panes[1].w, panes[1].h) * (isPortrait ? 0.27 : 0.28);
  const triRing = regularPolygonRing(0, 0, crystalRadius * 0.96, 3, -90);
  const hexRing = regularPolygonRing(0, 0, crystalRadius, 6, -90);
  const starRing = starPolygonRing(0, 0, crystalRadius * 1.12, crystalRadius * 0.52, 8);
  const half = span * 0.5;
  const activeCrystal =
    local < half
      ? morphRing(triRing, hexRing, EASE.emphasizedDecel(seg(local, 6, half - 4)), {count: 64, arcRad: 0.38})
      : morphRing(hexRing, starRing, EASE.emphasizedDecel(seg(local, half, span - 14)), {count: 64, arcRad: -0.35});
  const paneChroma = chromaticShiftOffsets(5.5 + 2.5 * Math.sin(local * 0.35) + beatPulse * 4, local * 5);
  const sheen = specularSweepX(local, sheenHitLocal, 28, panes[1].w);

  const enterOpacity = EASE.emphasizedDecel(seg(local, 0, 10));
  const exitOpacity = 1 - EASE.emphasizedAccel(seg(frame, endFrame - 7, endFrame));

  const pane1ShowcaseTop = isPortrait ? 56 : 62;
  const pane1SpectrumReserve = isPortrait ? 82 : 108;
  const pane1ShowcaseW = Math.max(40, Math.round(panes[1].w - 48));
  const pane1ShowcaseH = Math.max(40, Math.round(panes[1].h - pane1ShowcaseTop - pane1SpectrumReserve));
  const pane0MediaH = Math.max(40, Math.round(isPortrait ? Math.min(132, panes[0].h - 44) : Math.min(180, panes[0].h * 0.24)));
  const pane0MediaW = Math.max(40, Math.round(isPortrait ? Math.min(236, pane0MediaH * 1.65) : panes[0].w - 68));
  const pane2MediaH = Math.max(40, Math.round(isPortrait ? Math.max(76, Math.min(120, panes[2].h - 108)) : Math.min(188, panes[2].h * 0.26)));
  const pane2MediaW = Math.max(40, Math.round(isPortrait ? Math.min(220, pane2MediaH * 1.65) : panes[2].w - 68));

  return (
    <div style={{position: 'absolute', inset: 0, opacity: enterOpacity * exitOpacity}}>
      <AccordionKpiPane
        rect={panes[0]}
        isPortrait={isPortrait}
        local={local}
        span={span}
        beatPulse={beatPulse}
        useGrid={useGrid}
        kpiRoll={kpiRoll}
        kpiUnit={kpiUnit}
        kpiCaption={kpiCaption}
        paneTitle={paneTitles?.[0]}
        paneFooter={paneFooter}
        media={pane0Media}
        mediaW={pane0MediaW}
        mediaH={pane0MediaH}
        startFrame={startFrame}
        endFrame={endFrame}
      />
      <AccordionCorePane
        rect={panes[1]}
        isPortrait={isPortrait}
        local={local}
        span={span}
        useGrid={useGrid}
        beatPulse={beatPulse}
        paneTitle={paneTitles?.[1]}
        media={pane1Media}
        showcaseTop={pane1ShowcaseTop}
        showcaseW={pane1ShowcaseW}
        showcaseH={pane1ShowcaseH}
        crystalRadius={crystalRadius}
        activeCrystal={activeCrystal}
        paneChroma={paneChroma}
        sheen={sheen}
        startFrame={startFrame}
        endFrame={endFrame}
      />
      <AccordionSpecPane
        rect={panes[2]}
        isPortrait={isPortrait}
        local={local}
        span={span}
        beatPulse={beatPulse}
        paneTitle={paneTitles?.[2]}
        specRows={specRows}
        latencyLabel={latencyLabel}
        toggleOn={toggleOn}
        media={pane2Media}
        mediaW={pane2MediaW}
        mediaH={pane2MediaH}
        startFrame={startFrame}
        endFrame={endFrame}
      />
    </div>
  );
};
