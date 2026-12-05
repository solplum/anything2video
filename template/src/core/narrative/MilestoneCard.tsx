import React from 'react';
import {useFilm} from '../film';
import {EASE, SPRING, springTo} from '../motion';
import {FONT_NUM, FONT_SANS, FONT_SERIF} from '../text';
import {clamp01, seg} from '../time';
import type {MilestoneCardSpec} from './types';
import {getMilestoneLayout, getNarrativeZones} from './zones';

export interface MilestoneCardProps {
  readonly spec: MilestoneCardSpec;
}

export const MilestoneCard: React.FC<MilestoneCardProps> = ({spec}) => {
  const {frame, width, height, safeBottom} = useFilm();
  if (frame < spec.fromFrame || frame > spec.toFrame) return null;

  const zones = getNarrativeZones(width, height, safeBottom);
  const layout = getMilestoneLayout(spec, width);
  const [x0, y0, x1] = zones.milestoneLeft;
  const enter = EASE.emphasizedDecel(seg(frame, spec.fromFrame, spec.fromFrame + 10));
  const settle = springTo(frame, spec.fromFrame, 0, 1, SPRING.snappy);
  const exitFade = spec.toFrame - spec.fromFrame > 18 ? clamp01((spec.toFrame - frame) / 8) : 1;
  const opacity = enter * exitFade;

  if (spec.variant === 'artifact-banner') {
    const accent = spec.accentColor ?? '#B93B32';
    return (
      <div
        style={{
          position: 'absolute',
          left: x0,
          top: y0,
          width: x1 - x0,
          opacity,
          transform: `translateY(${(1 - settle) * 14}px) rotate(-1.5deg)`,
          backgroundColor: '#F9F3E3',
          border: `3px solid ${accent}`,
          padding: '18px 24px',
          boxShadow: '0 18px 38px rgba(0, 0, 0, 0.48)',
          pointerEvents: 'none',
        }}
      >
        <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12}}>
          <div
            style={{
              fontFamily: FONT_SERIF,
              fontWeight: 800,
              fontSize: layout.headlineSize,
              color: accent,
            }}
          >
            {spec.headline}
          </div>
          {spec.badge && (
            <span
              style={{
                fontFamily: FONT_SERIF,
                fontWeight: 700,
                fontSize: layout.badgeSize,
                color: '#7A5438',
                whiteSpace: 'nowrap',
              }}
            >
              {spec.badge}
            </span>
          )}
        </div>
        <div
          style={{
            marginTop: 6,
            fontFamily: FONT_SERIF,
            fontWeight: 600,
            fontSize: layout.subtitleSize,
            color: '#2B221B',
          }}
        >
          {spec.subtitle}
        </div>
      </div>
    );
  }

  const stripe = spec.accentColor ?? '#E04328';
  const isVersus = spec.variant === 'versus-summary';
  return (
    <div
      style={{
        position: 'absolute',
        left: x0,
        top: y0,
        minWidth: Math.min(540, x1 - x0),
        maxWidth: x1 - x0,
        opacity,
        transform: `translateY(${(1 - settle) * 14}px) scale(${0.94 + 0.06 * settle})`,
        transformOrigin: 'left top',
        backgroundColor: isVersus ? 'rgba(14, 18, 26, 0.90)' : 'rgba(22, 23, 28, 0.94)',
        border: isVersus ? '1px solid rgba(255, 255, 255, 0.16)' : '2px solid #ECECEC',
        borderLeft: `7px solid ${stripe}`,
        padding: '16px 24px',
        boxShadow: '0 16px 36px rgba(0, 0, 0, 0.6)',
        pointerEvents: 'none',
      }}
    >
      <div style={{display: 'flex', alignItems: 'baseline', gap: 16, flexWrap: 'wrap'}}>
        <span
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 900,
            fontSize: layout.headlineSize,
            lineHeight: 1.05,
            color: '#FFFFFF',
          }}
        >
          {spec.headline}
        </span>
        {spec.badge && (
          <span
            style={{
              fontFamily: FONT_NUM,
              fontWeight: 800,
              fontSize: layout.badgeSize,
              fontVariantNumeric: 'tabular-nums',
              color: '#F5C242',
            }}
          >
            {spec.badge}
          </span>
        )}
        {spec.rightValue && (
          <span
            style={{
              marginLeft: 'auto',
              fontFamily: FONT_NUM,
              fontWeight: 800,
              fontSize: layout.rightSize,
              color: '#7CE4FF',
            }}
          >
            {spec.rightValue}
            {spec.rightLabel ? ` ${spec.rightLabel}` : ''}
          </span>
        )}
      </div>
      <div
        style={{
          marginTop: 8,
          fontFamily: FONT_SANS,
          fontWeight: 600,
          fontSize: layout.subtitleSize,
          lineHeight: 1.25,
          color: '#D5DAE2',
        }}
      >
        {spec.subtitle}
      </div>
      {spec.takeaway && (
        <div
          style={{
            marginTop: 10,
            paddingTop: 8,
            borderTop: '1px solid rgba(255, 255, 255, 0.14)',
            fontFamily: FONT_SANS,
            fontWeight: 600,
            fontSize: layout.takeawaySize,
            color: '#E8C56E',
          }}
        >
          {spec.takeaway}
        </div>
      )}
    </div>
  );
};
