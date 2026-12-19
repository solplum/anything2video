import React from 'react';
import {
  FONT_MONO,
  FONT_NUM,
  FONT_SANS,
  clamp01,
  laggedWave,
  seg,
  type LayoutRect,
} from '../../../core';
import {PrismMediaPlate, type PrismMediaSlot} from '../media';
import {PRISM_COLORS} from '../palette';

export interface AccordionKpiPaneProps {
  rect: LayoutRect;
  isPortrait: boolean;
  local: number;
  span: number;
  beatPulse: number;
  useGrid: unknown;
  kpiRoll: number;
  kpiUnit: string;
  kpiCaption: string;
  paneTitle?: string;
  paneFooter: string;
  media?: PrismMediaSlot;
  mediaW: number;
  mediaH: number;
  startFrame: number;
  endFrame: number;
}

export const AccordionKpiPane: React.FC<AccordionKpiPaneProps> = ({
  rect,
  isPortrait,
  local,
  span,
  beatPulse,
  useGrid,
  kpiRoll,
  kpiUnit,
  kpiCaption,
  paneTitle,
  paneFooter,
  media: pane0Media,
  mediaW: pane0MediaW,
  mediaH: pane0MediaH,
  startFrame,
  endFrame,
}) => {
  const panes = [rect];
  const paneTitles = [paneTitle];
  return (
      <div
        style={{
          position: 'absolute',
          left: panes[0].x,
          top: panes[0].y,
          width: panes[0].w,
          height: panes[0].h,
          borderRadius: panes[0].r,
          backgroundColor: PRISM_COLORS.lime,
          padding: isPortrait ? '22px 28px' : '32px 34px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: isPortrait ? 'row' : 'column',
          alignItems: isPortrait ? 'center' : 'stretch',
          justifyContent: 'space-between',
          gap: isPortrait ? 16 : 12,
          overflow: 'hidden',
        }}
      >
        <div style={{display: 'flex', flexDirection: 'column', gap: isPortrait ? 6 : 10}}>
          <div style={{fontFamily: FONT_MONO, fontSize: isPortrait ? 14 : 17, fontWeight: 700, color: PRISM_COLORS.ink}}>
            {paneTitles?.[0] ?? '01 // VELOCITY'}
          </div>
          <div>
            <div
              style={{
                fontFamily: FONT_NUM,
                fontSize: isPortrait ? 62 : 84,
                fontWeight: 900,
                lineHeight: 0.95,
                color: PRISM_COLORS.ink,
              }}
            >
              {kpiRoll.toFixed(1)}
              {kpiUnit}
            </div>
            <div style={{fontSize: isPortrait ? 22 : 28, fontWeight: 800, color: PRISM_COLORS.ink, marginTop: 8}}>
              {kpiCaption}
            </div>
          </div>
        </div>

        {pane0Media && pane0MediaW >= 60 && pane0MediaH >= 60 && (
          <PrismMediaPlate
            slot={{...pane0Media, frame: pane0Media.frame ?? 'device'}}
            width={pane0MediaW}
            height={pane0MediaH}
            radius={14}
            beatPulse={beatPulse}
            zoomProgress={seg(local, 0, span)}
            accentColor={PRISM_COLORS.ink}
            startFrame={startFrame}
            endFrame={endFrame}
          />
        )}

        {/* Staggered Equalizer */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 14, alignItems: isPortrait ? 'flex-end' : 'stretch'}}>
          <div style={{display: 'flex', alignItems: 'flex-end', gap: 6, height: isPortrait ? 56 : 72}}>
            {Array.from({length: 8}, (_, i) => {
              const p = laggedWave(local, 8, i, 8, 22, 0.18);
              const baseWave = 0.65 + 0.35 * Math.sin(local * 0.24 + i * 0.7);
              const pulse = useGrid ? clamp01(baseWave * 0.7 + beatPulse * (0.45 - i * 0.03)) : baseWave;
              return (
                <div
                  key={i}
                  style={{
                    width: isPortrait ? 8 : 11,
                    height: 12 + (isPortrait ? 40 : 56) * p * pulse,
                    borderRadius: 3,
                    backgroundColor: i >= 6 ? PRISM_COLORS.cobalt : PRISM_COLORS.ink,
                  }}
                />
              );
            })}
          </div>
          {!isPortrait && (
            <div
              style={{
                borderTop: `2.5px solid ${PRISM_COLORS.ink}`,
                paddingTop: 12,
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 700,
                color: PRISM_COLORS.ink,
              }}
            >
              {paneFooter}
            </div>
          )}
        </div>
      </div>
  );
};

export interface AccordionSpecPaneProps {
  rect: LayoutRect;
  isPortrait: boolean;
  local: number;
  span: number;
  beatPulse: number;
  paneTitle?: string;
  specRows: ReadonlyArray<{label: string; value: string}>;
  latencyLabel: string;
  toggleOn: number;
  media?: PrismMediaSlot;
  mediaW: number;
  mediaH: number;
  startFrame: number;
  endFrame: number;
}

export const AccordionSpecPane: React.FC<AccordionSpecPaneProps> = ({
  rect,
  isPortrait,
  local,
  span,
  beatPulse,
  paneTitle,
  specRows,
  latencyLabel,
  toggleOn,
  media: pane2Media,
  mediaW: pane2MediaW,
  mediaH: pane2MediaH,
  startFrame,
  endFrame,
}) => {
  const panes = [undefined as unknown as LayoutRect, undefined as unknown as LayoutRect, rect];
  const paneTitles = [undefined, undefined, paneTitle];
  return (
      <div
        style={{
          position: 'absolute',
          left: panes[2].x,
          top: panes[2].y,
          width: panes[2].w,
          height: panes[2].h,
          borderRadius: panes[2].r,
          backgroundColor: PRISM_COLORS.chalk,
          padding: isPortrait ? '22px 28px' : '32px 34px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: isPortrait ? 12 : 14,
          overflow: 'hidden',
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <span style={{fontFamily: FONT_MONO, fontSize: isPortrait ? 14 : 17, fontWeight: 700, color: PRISM_COLORS.cobalt}}>
            {paneTitles?.[2] ?? '03 // TELEMETRY'}
          </span>
          <div
            style={{
              width: 68,
              height: 34,
              borderRadius: 17,
              backgroundColor: toggleOn > 0.5 ? PRISM_COLORS.cobalt : '#cfd6e2',
              padding: 4,
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: PRISM_COLORS.white,
                transform: `translateX(${(clamp01(toggleOn) * 34).toFixed(1)}px)`,
              }}
            />
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: isPortrait ? 'row' : 'column',
            alignItems: isPortrait && pane2Media ? 'center' : 'stretch',
            justifyContent: 'space-between',
            gap: isPortrait ? 16 : 14,
            flex: 1,
            minHeight: 0,
          }}
        >
          {pane2Media && pane2MediaW >= 60 && pane2MediaH >= 60 && (
            <PrismMediaPlate
              slot={{...pane2Media, frame: pane2Media.frame ?? 'device'}}
              width={pane2MediaW}
              height={pane2MediaH}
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
              flexDirection: isPortrait ? 'row' : 'column',
              justifyContent: 'space-between',
              gap: isPortrait ? 14 : 12,
              flex: 1,
            }}
          >
            {specRows.map((row) => (
              <div
                key={row.label}
                style={{
                  flex: isPortrait ? 1 : undefined,
                  borderBottom: isPortrait ? 'none' : '2px solid rgba(12,13,18,0.14)',
                  paddingBottom: isPortrait ? 0 : 10,
                }}
              >
                <div style={{fontFamily: FONT_MONO, fontSize: 13, color: PRISM_COLORS.mutedLight}}>{row.label}</div>
                <div
                  style={{
                    fontFamily: FONT_NUM,
                    fontSize: isPortrait ? 26 : 34,
                    fontWeight: 800,
                    color: PRISM_COLORS.ink,
                  }}
                >
                  {row.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{fontFamily: FONT_MONO, fontSize: 14, color: PRISM_COLORS.cobalt, fontWeight: 700}}>
          {latencyLabel}
        </div>
      </div>
  );
};
