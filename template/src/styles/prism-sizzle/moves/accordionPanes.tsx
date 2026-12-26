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
import {estimatePrismTextUnits} from './bentoTiles';

export interface AccordionKpiPaneProps {
  rect: LayoutRect;
  local: number;
  span: number;
  beatPulse: number;
  useGrid: unknown;
  kpiRoll: number;
  kpiDecimals?: number;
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
  local,
  span,
  beatPulse,
  useGrid,
  kpiRoll,
  kpiDecimals = 1,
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
          padding: '32px 34px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          justifyContent: 'space-between',
          gap: 12,
          overflow: 'hidden',
        }}
      >
        <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
          <div style={{fontFamily: FONT_MONO, fontSize: 17, fontWeight: 700, color: PRISM_COLORS.ink}}>
            {paneTitles?.[0] ?? '01 // VELOCITY'}
          </div>
          {(() => {
            const numText = kpiDecimals === 0 ? String(Math.max(1, Math.round(kpiRoll))) : kpiRoll.toFixed(kpiDecimals);
            const valText = `${numText}${kpiUnit}`;
            const innerW = Math.max(88, panes[0].w - 68);
            const kpiFontSize = Math.max(24, Math.min(84, Math.floor(innerW / estimatePrismTextUnits(valText, 1.08, 0.82))));
            const capSize = Math.max(15, Math.min(28, Math.floor(innerW / estimatePrismTextUnits(kpiCaption, 1.08, 0.68))));
            return (
              <div>
                <div
                  style={{
                    fontFamily: /[\u2e80-\u9fff]/.test(kpiUnit) ? FONT_SANS : FONT_NUM,
                    fontSize: kpiFontSize,
                    fontWeight: 900,
                    lineHeight: 0.98,
                    color: PRISM_COLORS.ink,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span style={{fontFamily: FONT_NUM}}>{numText}</span>
                  {kpiUnit}
                </div>
                <div
                  style={{
                    fontSize: capSize,
                    fontWeight: 800,
                    lineHeight: 1.15,
                    color: PRISM_COLORS.ink,
                    marginTop: 8,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {kpiCaption}
                </div>
              </div>
            );
          })()}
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
        <div style={{display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'stretch'}}>
          <div style={{display: 'flex', alignItems: 'flex-end', gap: 6, height: 72}}>
            {Array.from({length: 8}, (_, i) => {
              const p = laggedWave(local, 8, i, 8, 22, 0.18);
              const baseWave = 0.65 + 0.35 * Math.sin(local * 0.24 + i * 0.7);
              const pulse = useGrid ? clamp01(baseWave * 0.7 + beatPulse * (0.45 - i * 0.03)) : baseWave;
              return (
                <div
                  key={i}
                  style={{
                    width: 11,
                    height: 12 + 56 * p * pulse,
                    borderRadius: 3,
                    backgroundColor: i >= 6 ? PRISM_COLORS.cobalt : PRISM_COLORS.ink,
                  }}
                />
              );
            })}
          </div>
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
        </div>
      </div>
  );
};

export interface AccordionSpecPaneProps {
  rect: LayoutRect;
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
          padding: '32px 34px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 14,
          overflow: 'hidden',
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <span style={{fontFamily: FONT_MONO, fontSize: 17, fontWeight: 700, color: PRISM_COLORS.cobalt}}>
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
            flexDirection: 'column',
            alignItems: 'stretch',
            justifyContent: 'space-between',
            gap: 14,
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
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 12,
              flex: 1,
            }}
          >
            {specRows.map((row) => (
              <div
                key={row.label}
                style={{
                  borderBottom: '2px solid rgba(12,13,18,0.14)',
                  paddingBottom: 10,
                }}
              >
                <div style={{fontFamily: FONT_MONO, fontSize: 13, color: PRISM_COLORS.mutedLight}}>{row.label}</div>
                <div
                  style={{
                    fontFamily: /[\u2e80-\u9fff]/.test(row.value) ? FONT_SANS : FONT_NUM,
                    fontSize: Math.max(
                      20,
                      Math.min(34, Math.floor(Math.max(110, panes[2].w - 68) / estimatePrismTextUnits(row.value, 1.08, 0.76))),
                    ),
                    fontWeight: 800,
                    lineHeight: 1.12,
                    color: PRISM_COLORS.ink,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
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
