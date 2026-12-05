import React from 'react';
import {useFilm} from '../film';
import {EASE, SPRING, springTo} from '../motion';
import {FONT_MONO, FONT_SANS, FONT_SERIF} from '../text';
import {clamp01, seg} from '../time';
import type {ChronicleStampSpec} from './types';
import {getNarrativeZones, getStampLayout} from './zones';

export interface ChronicleStampProps {
  readonly spec: ChronicleStampSpec;
}

export const ChronicleStamp: React.FC<ChronicleStampProps> = ({spec}) => {
  const {frame, width, height, safeBottom} = useFilm();
  if (frame < spec.fromFrame || frame > spec.toFrame) return null;

  const zones = getNarrativeZones(width, height, safeBottom);
  const layout = getStampLayout(spec, width);
  const enter = EASE.emphasizedDecel(seg(frame, spec.fromFrame, spec.fromFrame + 12));
  const exitFade = spec.toFrame - spec.fromFrame > 18 ? clamp01((spec.toFrame - frame) / 8) : 1;
  const opacity = enter * exitFade;

  if (spec.variant === 'location-dash') {
    const [x0, y0, x1] = zones.topRight;
    const dx = (1 - enter) * 18;
    const color = spec.color ?? 'rgba(206, 218, 232, 0.85)';
    return (
      <div
        style={{
          position: 'absolute',
          right: width - x1,
          top: y0,
          maxWidth: x1 - x0,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 14,
          opacity,
          transform: `translateX(${dx}px)`,
          pointerEvents: 'none',
          textAlign: 'right',
        }}
      >
        <span
          aria-hidden
          style={{
            display: 'inline-block',
            flexShrink: 0,
            width: 34 * enter,
            height: 2,
            background: color,
          }}
        />
        <span
          style={{
            fontFamily: FONT_SERIF,
            fontWeight: 500,
            fontSize: layout.fontSize,
            lineHeight: 1.2,
            letterSpacing: '0.04em',
            overflowWrap: 'anywhere',
            color,
            textShadow: '0 2px 10px rgba(0, 0, 0, 0.72)',
          }}
        >
          {spec.text}
        </span>
      </div>
    );
  }

  if (spec.variant === 'date-countdown') {
    const [x0, y0] = zones.topLeft;
    const settle = springTo(frame, spec.fromFrame, 0, 1, SPRING.gentle);
    const accent = spec.accentColor ?? '#E4BA68';
    const compact = width < 1200;
    return (
      <div
        style={{
          position: 'absolute',
          left: x0,
          top: y0,
          opacity,
          transform: `translateY(${(1 - settle) * 14}px)`,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            fontFamily: FONT_SERIF,
            fontWeight: 700,
            fontSize: layout.dateSize,
            lineHeight: 1.05,
            color: accent,
            letterSpacing: '0.02em',
            textShadow: '0 4px 18px rgba(8, 12, 24, 0.68)',
          }}
        >
          {spec.dateText}
        </div>
        <div
          aria-hidden
          style={{
            marginTop: 12,
            marginBottom: 12,
            width: (compact ? 420 : 520) * enter,
            height: 2,
            background: `linear-gradient(90deg, ${accent}, rgba(228, 186, 104, 0.12))`,
            position: 'relative',
          }}
        >
          <span
            style={{
              position: 'absolute',
              right: 0,
              top: -3,
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: accent,
              opacity: enter,
            }}
          />
        </div>
        <div
          style={{
            fontFamily: FONT_SERIF,
            fontWeight: 600,
            fontSize: layout.subSize,
            lineHeight: 1.15,
            color: '#ECE7DA',
            textShadow: '0 2px 12px rgba(8, 12, 24, 0.72)',
          }}
        >
          {spec.subText}
        </div>
      </div>
    );
  }

  const [x0, y0] = zones.topLeft;
  const settle = springTo(frame, spec.fromFrame, 0, 1, SPRING.snappy);
  const accent = spec.accentColor ?? '#D8B665';
  return (
    <div
      style={{
        position: 'absolute',
        left: x0,
        top: y0,
        opacity,
        transform: `translateY(${(1 - settle) * 12}px)`,
        pointerEvents: 'none',
      }}
    >
      {spec.disclaimerTag && (
        <div
          style={{
            display: 'inline-block',
            marginBottom: 12,
            padding: '5px 14px',
            borderRadius: 6,
            backgroundColor: '#4B161B',
            border: '1px solid rgba(255, 118, 118, 0.35)',
            fontFamily: FONT_SANS,
            fontWeight: 600,
            fontSize: layout.disclaimerSize,
            letterSpacing: '0.06em',
            color: '#F2D6D8',
          }}
        >
          {spec.disclaimerTag}
        </div>
      )}
      <div
        style={{
          fontFamily: FONT_SERIF,
          fontWeight: 800,
          fontSize: layout.chapterSize,
          lineHeight: 1.1,
          color: accent,
          letterSpacing: '0.03em',
          textShadow: '0 4px 16px rgba(0, 0, 0, 0.75)',
        }}
      >
        {spec.chapterText}
      </div>
      <div
        style={{
          marginTop: 8,
          fontFamily: FONT_MONO,
          fontWeight: 500,
          fontSize: layout.eraSize,
          color: '#8896AA',
          letterSpacing: '0.04em',
        }}
      >
        {spec.eraText}
      </div>
    </div>
  );
};
