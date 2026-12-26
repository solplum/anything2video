import React from 'react';
import {FONT_MONO, clamp01, ringToSvgPath, seg, type LayoutRect, type Vec2} from '../../../core';
import {PrismMediaPlate, type PrismMediaSlot} from '../media';
import {PRISM_COLORS} from '../palette';

export interface AccordionCorePaneProps {
  rect: LayoutRect;
  local: number;
  span: number;
  useGrid: unknown;
  beatPulse: number;
  paneTitle?: string;
  centerBadge?: string;
  media?: PrismMediaSlot;
  showcaseTop: number;
  showcaseW: number;
  showcaseH: number;
  crystalRadius: number;
  activeCrystal: Vec2[];
  paneChroma: {rx: number; ry: number; bx: number; by: number};
  sheen: {active: boolean; x: number; alpha: number};
  startFrame: number;
  endFrame: number;
}

export const AccordionCorePane: React.FC<AccordionCorePaneProps> = ({
  rect,
  local,
  span,
  useGrid,
  beatPulse,
  paneTitle,
  centerBadge = 'OPTICAL SYNC',
  media: pane1Media,
  showcaseTop: pane1ShowcaseTop,
  showcaseW: pane1ShowcaseW,
  showcaseH: pane1ShowcaseH,
  crystalRadius,
  activeCrystal,
  paneChroma,
  sheen,
  startFrame,
  endFrame,
}) => {
  const panes = [undefined as unknown as LayoutRect, rect];
  const paneTitles = [undefined, paneTitle];
  // Pane 2: Obsidian Prism Morph Core or Real Media Showcase
  return (
      <div
        style={{
          position: 'absolute',
          left: panes[1].x,
          top: panes[1].y,
          width: panes[1].w,
          height: panes[1].h,
          borderRadius: panes[1].r,
          backgroundColor: PRISM_COLORS.obsidianCard,
          border: `2px solid ${beatPulse > 0.55 ? PRISM_COLORS.lime : 'rgba(255,255,255,0.16)'}`,
          overflow: 'hidden',
        }}
      >
        {pane1Media ? (
          pane1ShowcaseW >= 60 && pane1ShowcaseH >= 60 ? (
            <div style={{position: 'absolute', left: 24, top: pane1ShowcaseTop}}>
              <PrismMediaPlate
                slot={{...pane1Media, frame: pane1Media.frame ?? 'browser'}}
                width={pane1ShowcaseW}
                height={pane1ShowcaseH}
                radius={16}
                beatPulse={beatPulse}
                zoomProgress={seg(local, 0, span)}
                accentColor={PRISM_COLORS.lime}
                startFrame={startFrame}
                endFrame={endFrame}
              />
            </div>
          ) : null
        ) : (
          <svg
            width={panes[1].w}
            height={panes[1].h}
            viewBox={`0 0 ${Math.max(1, panes[1].w)} ${Math.max(1, panes[1].h)}`}
            style={{position: 'absolute', inset: 0}}
          >
            <circle
              cx={panes[1].w * 0.5}
              cy={panes[1].h * 0.45}
              r={crystalRadius * 1.4}
              fill="none"
              stroke="rgba(245,190,107,0.22)"
              strokeWidth={1.5}
            />
            <g transform={`translate(${panes[1].w * 0.5}, ${panes[1].h * 0.45})`}>
              <path
                d={ringToSvgPath(activeCrystal, true)}
                transform={`translate(${paneChroma.rx}, ${paneChroma.ry})`}
                fill="none"
                stroke={PRISM_COLORS.magenta}
                strokeWidth={3.5}
                opacity={0.84}
              />
              <path
                d={ringToSvgPath(activeCrystal, true)}
                transform={`translate(${paneChroma.bx}, ${paneChroma.by})`}
                fill="none"
                stroke={PRISM_COLORS.cobalt}
                strokeWidth={3.5}
                opacity={0.84}
              />
              <path
                d={ringToSvgPath(activeCrystal, true)}
                fill="rgba(200,255,0,0.08)"
                stroke={PRISM_COLORS.lime}
                strokeWidth={4}
              />
            </g>
          </svg>
        )}

        <div
          style={{
            position: 'absolute',
            left: 28,
            top: 22,
            right: 28,
            display: 'flex',
            justifyContent: 'space-between',
            gap: 12,
            fontFamily: FONT_MONO,
            fontSize: 16,
            color: PRISM_COLORS.lime,
            letterSpacing: '0.14em',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{overflow: 'hidden', textOverflow: 'ellipsis'}}>{paneTitles?.[1] ?? '02 // PRISM CORE'}</span>
          <span style={{color: PRISM_COLORS.goldHot, flexShrink: 0}}>{centerBadge}</span>
        </div>

        {/* 16-bar beat spectrum */}
        <div
          style={{
            position: 'absolute',
            left: 28,
            right: 28,
            bottom: 22,
            display: 'flex',
            alignItems: 'flex-end',
            gap: 7,
            height: 68,
          }}
        >
          {Array.from({length: 16}, (_, i) => {
            const wave = 0.4 + 0.6 * Math.abs(Math.sin(local * 0.22 + i * 0.55));
            const amp = useGrid ? clamp01(wave * 0.62 + beatPulse * (0.58 - (i % 4) * 0.08)) : wave;
            const h = 12 + 52 * amp;
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: h,
                  borderRadius: 3,
                  backgroundColor: i % 3 === 0 ? PRISM_COLORS.lime : i % 3 === 1 ? PRISM_COLORS.cobalt : PRISM_COLORS.magenta,
                }}
              />
            );
          })}
        </div>

        {sheen.active && (
          <div
            style={{
              position: 'absolute',
              top: -40,
              bottom: -40,
              left: sheen.x,
              width: 150,
              background:
                'linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0) 100%)',
              transform: 'skewX(-18deg)',
              opacity: sheen.alpha,
              pointerEvents: 'none',
            }}
          />
        )}
      </div>
  );
};

