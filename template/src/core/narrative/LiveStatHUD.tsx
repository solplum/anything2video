import React from 'react';
import {useFilm} from '../film';
import {EASE, SPRING, springTo} from '../motion';
import {FONT_NUM, FONT_SANS} from '../text';
import {clamp01, seg} from '../time';
import {evalStatSeries, formatStatNumber} from './stats';
import type {LiveStatHudSpec} from './types';
import {getNarrativeZones} from './zones';

export interface LiveStatHUDProps {
  readonly spec: LiveStatHudSpec;
}

export const LiveStatHUD: React.FC<LiveStatHUDProps> = ({spec}) => {
  const {frame, width, height, safeBottom} = useFilm();
  if (frame < spec.fromFrame || frame > spec.toFrame) return null;

  const zones = getNarrativeZones(width, height, safeBottom);
  const enter = EASE.emphasizedDecel(seg(frame, spec.fromFrame, spec.fromFrame + 10));
  const exitFade = spec.toFrame - spec.fromFrame > 18 ? clamp01((spec.toFrame - frame) / 8) : 1;
  const opacity = enter * exitFade;

  if (spec.variant === 'single-ticker') {
    const [x0, y0] = zones.topLeft;
    const settle = springTo(frame, spec.fromFrame, 0, 1, SPRING.snappy);
    const stripe = spec.stripeColor ?? '#E04328';
    return (
      <div
        style={{
          position: 'absolute',
          left: x0,
          top: Math.max(24, y0 - 24),
          opacity,
          transform: `translateY(${(1 - settle) * -10}px)`,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 24,
          padding: '10px 24px 10px 20px',
          backgroundColor: 'rgba(20, 22, 28, 0.92)',
          border: '2px solid #ECECEC',
          borderLeft: `7px solid ${stripe}`,
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.55)',
          pointerEvents: 'none',
        }}
      >
        {spec.entries.map((entry, idx) => {
          const sample = evalStatSeries(frame, entry.keys, entry.mode);
          const formatted =
            sample.displayOverride ??
            formatStatNumber(sample.value, {
              prefix: entry.prefix,
              suffix: entry.suffix,
              decimals: entry.decimals ?? 0,
              groupThousands: entry.groupThousands ?? false,
            });
          return (
            <div
              key={`${entry.label}:${idx}`}
              style={{
                display: 'inline-flex',
                alignItems: 'baseline',
                gap: 10,
                fontFamily: FONT_SANS,
                whiteSpace: 'nowrap',
              }}
            >
              <span style={{fontSize: 40, fontWeight: 700, color: '#C6CBD4'}}>{entry.label}</span>
              <span
                style={{
                  fontFamily: FONT_NUM,
                  fontSize: 42,
                  fontWeight: 800,
                  fontVariantNumeric: 'tabular-nums',
                  color: entry.accent ? '#F5C242' : '#FFFFFF',
                }}
              >
                {formatted}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  const [x0, y0, x1] = zones.topRight;
  const cardWidth = Math.max(460, x1 - x0);
  const settle = springTo(frame, spec.fromFrame, 0, 1, SPRING.gentle);
  const leftSample = evalStatSeries(frame, spec.left.keys, 'linear');
  const rightSample = evalStatSeries(frame, spec.right.keys, 'linear');
  const leftVal = leftSample.value;
  const rightVal = rightSample.value;
  const yearSample = spec.yearKeys ? evalStatSeries(frame, spec.yearKeys, 'linear') : null;
  const leftRatio = clamp01(leftVal / Math.max(0.01, spec.maxScale));
  const rightRatio = clamp01(rightVal / Math.max(0.01, spec.maxScale));
  const overtaken = leftVal >= rightVal;
  const subSample = spec.subCounter ? evalStatSeries(frame, spec.subCounter.keys, 'linear') : null;

  return (
    <div
      style={{
        position: 'absolute',
        right: width - x1,
        top: y0,
        width: cardWidth,
        opacity,
        transform: `translateX(${(1 - settle) * 16}px)`,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          borderRadius: 10,
          backgroundColor: 'rgba(14, 18, 26, 0.88)',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          borderTop: `3px solid ${overtaken ? '#F5D87A' : '#C8A85A'}`,
          padding: '14px 18px 16px',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginBottom: 12,
          }}
        >
          <span style={{fontFamily: FONT_SANS, fontSize: 40, fontWeight: 700, color: '#EAECEF', lineHeight: 1.1}}>
            {spec.title}
          </span>
          {yearSample && (
            <span
              style={{
                fontFamily: FONT_NUM,
                fontSize: 40,
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                color: '#E0BE6B',
                lineHeight: 1.1,
              }}
            >
              {yearSample.displayOverride ?? formatStatNumber(Math.round(yearSample.value))}
            </span>
          )}
        </div>

        {[
          {side: spec.left, sample: leftSample, ratio: leftRatio},
          {side: spec.right, sample: rightSample, ratio: rightRatio},
        ].map(({side, sample, ratio}, i) => (
          <div
            key={`${side.label}:${i}`}
            style={{
              display: 'grid',
              gridTemplateColumns: '128px 1fr 104px',
              alignItems: 'center',
              gap: 10,
              marginTop: i === 0 ? 0 : 10,
            }}
          >
            <span style={{fontFamily: FONT_SANS, fontSize: 40, fontWeight: 600, color: '#E2E6EE', lineHeight: 1.1}}>
              {side.label}
            </span>
            <div
              style={{
                height: 16,
                borderRadius: 8,
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${(ratio * 100).toFixed(2)}%`,
                  height: '100%',
                  borderRadius: 8,
                  background: `linear-gradient(90deg, ${side.colorFrom}, ${side.colorTo})`,
                }}
              />
            </div>
            <span
              style={{
                textAlign: 'right',
                fontFamily: FONT_NUM,
                fontSize: 40,
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                lineHeight: 1.1,
                color: i === 0 && overtaken ? '#F7DF8D' : '#F4F6FA',
              }}
            >
              {sample.displayOverride ?? formatStatNumber(sample.value, {decimals: side.decimals ?? 2})}
            </span>
          </div>
        ))}
      </div>

      {spec.subCounter && subSample && (
        <div
          style={{
            marginTop: 10,
            padding: '10px 18px',
            borderRadius: 8,
            backgroundColor: 'rgba(14, 18, 26, 0.86)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderLeft: `5px solid ${spec.subCounter.accentColor ?? '#DF3838'}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
          }}
        >
          <span style={{fontFamily: FONT_SANS, fontSize: 40, fontWeight: 600, color: '#CBD4E0', lineHeight: 1.1}}>
            {spec.subCounter.label}
          </span>
          <span
            style={{
              fontFamily: FONT_NUM,
              fontSize: 40,
              fontWeight: 800,
              fontVariantNumeric: 'tabular-nums',
              lineHeight: 1.1,
              color: '#F5F7FA',
            }}
          >
            {subSample.displayOverride ??
              formatStatNumber(Math.round(subSample.value), {
                suffix: spec.subCounter.unit ? ` ${spec.subCounter.unit}` : '',
                groupThousands: true,
              })}
          </span>
        </div>
      )}
    </div>
  );
};
