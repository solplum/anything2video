import React from 'react';
import {
  EASE,
  FONT_MONO,
  FONT_NUM,
  FONT_SANS,
  evalBeatPulse,
  pickBeatHitFrame,
  seg,
  specularSweepX,
  splitPaneRects,
  useFilm,
  type LayoutRect,
} from '../../../core';
import {PrismMediaPlate, assertUniqueAudibleVideoSlots, type PrismMediaSlot} from '../media';
import {PRISM_COLORS} from '../palette';

export interface ArchitectureCompareSplitProps {
  startFrame: number;
  endFrame: number;
  leftTitle?: string;
  leftMetric?: string;
  leftCaption?: string;
  leftBarPct?: number;
  leftMedia?: PrismMediaSlot;
  rightTitle?: string;
  rightMetric?: string;
  rightBadge?: string;
  rightCaption?: string;
  rightBarPct?: number;
  rightMedia?: PrismMediaSlot;
  beatSync?: boolean;
}

/**
 * Dual-pane product benchmark comparison (left/right in 16:9, top/bottom in 9:16).
 */
export const ArchitectureCompareSplit: React.FC<ArchitectureCompareSplitProps> = ({
  startFrame,
  endFrame,
  leftTitle = 'LEGACY PIPELINE',
  leftMetric = '1.0×',
  leftCaption = '离线批处理 · 帧间手工对齐',
  leftBarPct = 14,
  leftMedia,
  rightTitle = 'AETHER N1 ENGINE',
  rightMetric = '10.4×',
  rightBadge = 'REALTIME',
  rightCaption = '纯数学驱动 · 确定性零抖动输出',
  rightBarPct = 96,
  rightMedia,
  beatSync = true,
}) => {
  const {frame, fps, width, safeBottom, aspect, time, assetsManifest} = useFilm();
  assertUniqueAudibleVideoSlots(assetsManifest, [leftMedia, rightMedia], fps);
  if (frame < startFrame || frame > endFrame) return null;

  const isPortrait = aspect === '9:16' || width < safeBottom;
  const local = frame - startFrame;
  const span = Math.max(1, endFrame - startFrame);
  const useGrid = beatSync ? time.beatGrid : null;
  const barPeakLocal = useGrid
    ? pickBeatHitFrame(useGrid, startFrame, endFrame, 0.45, {kind: 'auto'}).frame - startFrame
    : 48;
  const beatPulse = useGrid
    ? evalBeatPulse(frame, startFrame, endFrame, useGrid, {kind: 'beat', decayFrames: 8}).pulse
    : 0;
  const enter = EASE.emphasizedDecel(seg(local, 0, 18));
  const exit = 1 - EASE.emphasizedAccel(seg(frame, endFrame - 7, endFrame));
  const padX = isPortrait ? 44 : 72;
  const topY = isPortrait ? 86 : 78;
  const bounds: LayoutRect = {
    x: padX,
    y: topY,
    w: width - padX * 2,
    h: safeBottom - topY - (isPortrait ? 44 : 52),
    r: 26,
  };
  const panes = splitPaneRects([1, 1.18], bounds, 18, isPortrait ? 'vertical' : 'horizontal');
  const barProg = EASE.emphasizedDecel(seg(local, 10, Math.max(24, barPeakLocal)));
  const mediaH0 = Math.max(60, Math.round(panes[0].h * (isPortrait ? 0.30 : 0.35)));
  const mediaH1 = Math.max(60, Math.round(panes[1].h * (isPortrait ? 0.30 : 0.36)));
  const pad0 = isPortrait ? 24 : 36;
  const pad1 = isPortrait ? 24 : 36;

  return (
    <div style={{position: 'absolute', inset: 0, opacity: enter * exit}}>
      {/* Left/Top: Legacy baseline */}
      <div
        style={{
          position: 'absolute',
          left: panes[0].x,
          top: panes[0].y,
          width: panes[0].w,
          height: panes[0].h,
          borderRadius: panes[0].r,
          backgroundColor: '#12141c',
          border: '1.5px solid rgba(255,255,255,0.12)',
          padding: pad0,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{fontFamily: FONT_MONO, fontSize: 16, letterSpacing: '0.16em', color: PRISM_COLORS.mutedDark}}>
          BEFORE // {leftTitle}
        </div>
        <div>
          <div style={{fontFamily: FONT_NUM, fontSize: isPortrait ? 62 : 84, fontWeight: 800, color: '#646d82'}}>
            {leftMetric}
          </div>
          <div style={{marginTop: 14, height: 16, borderRadius: 8, backgroundColor: '#1f2433', overflow: 'hidden'}}>
            <div style={{width: `${(leftBarPct * barProg).toFixed(1)}%`, height: '100%', backgroundColor: '#566077'}} />
          </div>
        </div>
        {leftMedia && (
          <PrismMediaPlate
            slot={{...leftMedia, punchZoom: leftMedia.punchZoom ?? 0.06, frame: leftMedia.frame ?? 'device'}}
            width={Math.max(40, Math.round(panes[0].w - pad0 * 2))}
            height={mediaH0}
            radius={14}
            zoomProgress={seg(local, 0, span)}
            accentColor="#566077"
            startFrame={startFrame}
            endFrame={endFrame}
          />
        )}
        <div style={{fontSize: isPortrait ? 20 : 24, color: PRISM_COLORS.mutedDark}}>{leftCaption}</div>
      </div>

      {/* Right/Bottom: Modern Engine */}
      <div
        style={{
          position: 'absolute',
          left: panes[1].x,
          top: panes[1].y,
          width: panes[1].w,
          height: panes[1].h,
          borderRadius: panes[1].r,
          backgroundColor: PRISM_COLORS.chalk,
          border: `3px solid ${beatPulse > 0.5 ? PRISM_COLORS.orange : PRISM_COLORS.lime}`,
          padding: pad1,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <span style={{fontFamily: FONT_MONO, fontSize: 16, letterSpacing: '0.16em', color: PRISM_COLORS.cobalt, fontWeight: 700}}>
            NOW // {rightTitle}
          </span>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 13,
              fontWeight: 700,
              color: PRISM_COLORS.ink,
              backgroundColor: PRISM_COLORS.lime,
              padding: '5px 12px',
              borderRadius: 999,
            }}
          >
            {rightBadge}
          </span>
        </div>
        <div>
          <div style={{fontFamily: FONT_NUM, fontSize: isPortrait ? 68 : 92, fontWeight: 900, color: PRISM_COLORS.ink}}>
            {rightMetric}
          </div>
          <div style={{marginTop: 14, height: 16, borderRadius: 8, backgroundColor: '#dde2ec', overflow: 'hidden'}}>
            <div
              style={{
                width: `${Math.min(100, rightBarPct * barProg + beatPulse * 3.5).toFixed(1)}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${PRISM_COLORS.cobalt}, ${PRISM_COLORS.orange})`,
              }}
            />
          </div>
        </div>
        {rightMedia && (
          <PrismMediaPlate
            slot={{...rightMedia, punchZoom: rightMedia.punchZoom ?? 0.08, frame: rightMedia.frame ?? 'browser'}}
            width={Math.max(40, Math.round(panes[1].w - pad1 * 2))}
            height={mediaH1}
            radius={14}
            beatPulse={beatPulse}
            zoomProgress={seg(local, 0, span)}
            accentColor={PRISM_COLORS.cobalt}
            startFrame={startFrame}
            endFrame={endFrame}
          />
        )}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span style={{fontSize: isPortrait ? 22 : 26, fontWeight: 700, color: PRISM_COLORS.ink}}>
            {rightCaption}
          </span>
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: beatPulse > 0.35 ? PRISM_COLORS.orange : PRISM_COLORS.cobalt,
              transform: `scale(${(1 + beatPulse * 0.45).toFixed(2)})`,
            }}
          />
        </div>
      </div>
    </div>
  );
};
