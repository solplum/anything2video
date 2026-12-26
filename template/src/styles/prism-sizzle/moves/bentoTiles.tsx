import React from 'react';
import {
  FONT_MONO,
  FONT_NUM,
  FONT_SANS,
  clamp01,
  seg,
  wavefrontCascade,
  type LayoutRect,
} from '../../../core';
import {PrismMediaPlate, resolvePrismMedia, type PrismMediaSlot} from '../media';
import {PRISM_COLORS} from '../palette';

const CJK_RE = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const EMOJI_OR_SYM_RE = /[\u2600-\u27bf\u{1f300}-\u{1faff}]/u;
const WIDE_LATIN_RE = /[WM@%&]/;
const UPPER_OR_DIGIT_RE = /[A-Z0-9]/;
const NARROW_LATIN_RE = /[il.,:;!|'()[\]]/;

export function estimatePrismTextUnits(text: string, cjkEm = 1.06, latinEm = 0.68): number {
  let units = 0;
  for (const ch of text) {
    if (CJK_RE.test(ch)) units += cjkEm;
    else if (EMOJI_OR_SYM_RE.test(ch)) units += Math.max(cjkEm, 1.16);
    else if (/\s/.test(ch)) units += 0.34;
    else if (NARROW_LATIN_RE.test(ch)) units += Math.min(latinEm, 0.42);
    else if (WIDE_LATIN_RE.test(ch)) units += Math.max(latinEm, 0.96);
    else if (UPPER_OR_DIGIT_RE.test(ch)) units += Math.max(latinEm, 0.74);
    else units += latinEm;
  }
  return Math.max(1, units);
}

export interface BentoKpiTileProps {
  rect: LayoutRect;
  kpiLabel: string;
  kpiValue: number;
  kpiRoll: number;
  kpiUnit: string;
  kpiCaption: string;
  media?: PrismMediaSlot;
  beatPulse: number;
  local: number;
  span: number;
  startFrame: number;
  endFrame: number;
}

export const BentoKpiTile: React.FC<BentoKpiTileProps> = ({
  rect: kpiR,
  kpiLabel,
  kpiValue,
  kpiRoll,
  kpiUnit,
  kpiCaption,
  media: tile1Media,
  beatPulse,
  local,
  span,
  startFrame,
  endFrame,
}) => (
  <>
      {/* Tile 1: International Signal Orange KPI */}
      {kpiR.w > 24 && kpiR.h > 24 && (
        <div
          style={{
            position: 'absolute',
            left: kpiR.x,
            top: kpiR.y,
            width: kpiR.w,
            height: kpiR.h,
            borderRadius: kpiR.r,
            backgroundColor: PRISM_COLORS.orange,
            padding: '24px 30px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            overflow: 'hidden',
          }}
        >
          {tile1Media && (
            <div style={{position: 'absolute', inset: 0, opacity: 0.28}}>
              <PrismMediaPlate
                slot={{...tile1Media, scrim: tile1Media.scrim ?? 0.55}}
                width={Math.round(kpiR.w)}
                height={Math.round(kpiR.h)}
                radius={kpiR.r ?? 22}
                beatPulse={beatPulse}
                startFrame={startFrame}
                endFrame={endFrame}
              />
            </div>
          )}
          <div
            style={{
              position: 'relative',
              fontFamily: FONT_MONO,
              fontSize: 14,
              fontWeight: 700,
              color: 'rgba(255,255,255,0.94)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {kpiLabel}
          </div>
          {(() => {
            const numFloor = Number.isInteger(kpiValue) && kpiValue > 0 ? Math.max(1, Math.round(kpiRoll)) : kpiRoll;
            const numStr = Number.isInteger(kpiValue) ? String(Math.round(numFloor)) : numFloor.toFixed(1);
            const unitTrim = kpiUnit.trim();
            const hasCjkUnit = CJK_RE.test(unitTrim);
            const isWordUnit = unitTrim.length >= 2 || hasCjkUnit;
            const innerW = Math.max(88, kpiR.w - 60);
            const maxByHeight = Math.max(24, Math.floor((kpiR.h - 92) * 0.68));
            const numEm = estimatePrismTextUnits(numStr, 1.08, 0.86);
            const unitEm = estimatePrismTextUnits(unitTrim, 1.08, 0.82);
            const estUnits = numEm + (unitTrim ? (isWordUnit ? unitEm * 0.52 + 0.38 : unitEm * 0.88) : 0);
            const numSize = Math.max(22, Math.min(74, maxByHeight, Math.floor(innerW / Math.max(1, estUnits))));
            const unitSize = isWordUnit ? Math.max(15, Math.round(numSize * 0.46)) : numSize;
            return (
              <div
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: isWordUnit ? 10 : 2,
                  fontFamily: hasCjkUnit ? FONT_SANS : FONT_NUM,
                  fontWeight: 800,
                  color: PRISM_COLORS.white,
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                <span style={{fontFamily: FONT_NUM, fontSize: numSize}}>{numStr}</span>
                {unitTrim && (
                  <span style={{fontSize: unitSize, letterSpacing: isWordUnit ? '0.04em' : undefined, opacity: isWordUnit ? 0.95 : 1}}>
                    {unitTrim}
                  </span>
                )}
              </div>
            );
          })()}
          {(() => {
            const innerW = Math.max(120, kpiR.w - 60);
            const capSize = Math.max(14, Math.min(18, Math.floor(innerW / estimatePrismTextUnits(kpiCaption, 1.05, 0.62))));
            return (
              <div
                style={{
                  position: 'relative',
                  fontSize: capSize,
                  fontWeight: 700,
                  lineHeight: 1.15,
                  color: PRISM_COLORS.white,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {kpiCaption}
              </div>
            );
          })()}
        </div>
      )}
  </>
);

export interface BentoTelemetryTileProps {
  rect: LayoutRect;
  telemetryLabel: string;
  telemetryValue: string;
  toggleOn: number;
  media?: PrismMediaSlot;
  beatPulse: number;
  wf: number;
  local: number;
  span: number;
  startFrame: number;
  endFrame: number;
}

export const BentoTelemetryTile: React.FC<BentoTelemetryTileProps> = ({
  rect: teleR,
  telemetryLabel,
  telemetryValue,
  toggleOn,
  media: tile2Media,
  beatPulse,
  wf,
  local,
  span,
  startFrame,
  endFrame,
}) => (
  <>
      {/* Tile 2: Ceramic Telemetry or Framed Real Asset */}
      {teleR.w > 24 && teleR.h > 24 && (
        <div
          style={{
            position: 'absolute',
            left: teleR.x,
            top: teleR.y,
            width: teleR.w,
            height: teleR.h,
            borderRadius: teleR.r,
            backgroundColor: PRISM_COLORS.white,
            border: `1.5px solid ${PRISM_COLORS.hairlineLight}`,
            padding: '22px 26px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 10,
            overflow: 'hidden',
          }}
        >
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <span style={{fontFamily: FONT_MONO, fontSize: 14, color: PRISM_COLORS.mutedLight, fontWeight: 700}}>
              {telemetryLabel}
            </span>
            <div
              style={{
                width: 62,
                height: 32,
                borderRadius: 16,
                backgroundColor: toggleOn > 0.5 ? PRISM_COLORS.cobalt : '#cfd6e2',
                padding: 4,
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: PRISM_COLORS.white,
                  transform: `translateX(${(clamp01(toggleOn) * 30).toFixed(1)}px)`,
                }}
              />
            </div>
          </div>

          {tile2Media ? (
            <div style={{display: 'flex', justifyContent: 'center'}}>
              <PrismMediaPlate
                slot={{...tile2Media, frame: tile2Media.frame ?? 'device'}}
                width={Math.max(40, Math.round(teleR.w - 52))}
                height={Math.max(36, Math.round(teleR.h - 132))}
                radius={14}
                beatPulse={beatPulse}
                zoomProgress={seg(local, 0, span)}
                accentColor={PRISM_COLORS.cobalt}
                startFrame={startFrame}
                endFrame={endFrame}
              />
            </div>
          ) : (
            <svg width="100%" height={84} viewBox="0 0 420 84" preserveAspectRatio="none">
              <path
                d={(() => {
                  const pts: string[] = [];
                  for (let x = 0; x <= 420; x += 14) {
                    const env = Math.exp(-Math.pow((x - 240) / 110, 2));
                    const y = 62 - (10 + 38 * env) * (0.55 + 0.45 * Math.sin(x * 0.055 - wf * 0.25));
                    pts.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
                  }
                  return pts.join(' ');
                })()}
                fill="none"
                stroke={PRISM_COLORS.cobalt}
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
          )}

          {(() => {
            const innerW = Math.max(88, teleR.w - 56);
            const valSize = Math.max(18, Math.min(34, Math.floor(innerW / estimatePrismTextUnits(telemetryValue, 1.08, 0.74))));
            return (
              <div
                style={{
                  fontFamily: CJK_RE.test(telemetryValue) ? FONT_SANS : FONT_NUM,
                  fontSize: valSize,
                  fontWeight: 800,
                  lineHeight: 1.1,
                  color: PRISM_COLORS.ink,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {telemetryValue}
              </div>
            );
          })()}
        </div>
      )}
  </>
);

export interface BentoChipRibbonProps {
  rect: LayoutRect;
  local: number;
  chips: ReadonlyArray<{code: string; title: string; sub: string}>;
}

export const BentoChipRibbon: React.FC<BentoChipRibbonProps> = ({
  rect: ribR,
  local,
  chips,
}) => (
  <>
      {/* Tile 3: Spec Ribbon (4-col) */}
      {ribR.w > 24 && ribR.h > 24 && (
        <div
          style={{
            position: 'absolute',
            left: ribR.x,
            top: ribR.y,
            width: ribR.w,
            height: ribR.h,
            borderRadius: ribR.r,
            backgroundColor: PRISM_COLORS.white,
            border: `1.5px solid ${PRISM_COLORS.hairlineLight}`,
            padding: '16px 22px',
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.max(1, Math.min(4, chips.length))}, minmax(0, 1fr))`,
            gap: 16,
            overflow: 'hidden',
          }}
        >
          {chips.map((chip, idx) => {
            const wfItem = wavefrontCascade(local, idx, {startFrame: 6, speedCellsPerFrame: 0.3, settleFrames: 12});
            return (
              <div
                key={chip.code}
                style={{
                  borderRadius: 14,
                  backgroundColor: PRISM_COLORS.ceramic,
                  border: `1px solid ${PRISM_COLORS.hairlineLight}`,
                  padding: '12px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  opacity: wfItem.progress,
                  transform: `translateY(${((1 - wfItem.progress) * 18).toFixed(1)}px)`,
                }}
              >
                <div
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 13,
                    color: idx === 1 ? PRISM_COLORS.orange : PRISM_COLORS.cobalt,
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                  }}
                >
                  0{idx + 1} // {chip.code}
                </div>
                <div
                  style={{
                    fontFamily: CJK_RE.test(chip.title) ? FONT_SANS : FONT_NUM,
                    fontSize: Math.max(
                      18,
                      Math.min(
                        26,
                        Math.floor(
                          Math.max(96, (ribR.w - 44) / Math.max(1, Math.min(4, chips.length)) - 44) /
                            estimatePrismTextUnits(chip.title, 1.08, 0.72),
                        ),
                      ),
                    ),
                    fontWeight: 800,
                    lineHeight: 1.15,
                    color: PRISM_COLORS.ink,
                    marginTop: 3,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {chip.title}
                </div>
                <div
                  style={{
                    fontFamily: CJK_RE.test(chip.sub) ? FONT_SANS : FONT_MONO,
                    fontSize: 14,
                    fontWeight: 600,
                    lineHeight: 1.2,
                    color: '#4b5565',
                    marginTop: 3,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {chip.sub}
                </div>
              </div>
            );
          })}
        </div>
      )}
  </>
);
