import React from 'react';
import {useFilm} from '../film';
import {EASE, SPRING, springTo} from '../motion';
import {FONT_SANS, FONT_SERIF} from '../text';
import {clamp01, seg} from '../time';
import type {BriefingBarSpec} from './types';
import {getBriefingLayout, getNarrativeZones} from './zones';

export interface StoryBriefingBarProps {
  readonly spec: BriefingBarSpec;
}

export const StoryBriefingBar: React.FC<StoryBriefingBarProps> = ({spec}) => {
  const {frame, width, height, safeBottom} = useFilm();
  if (frame < spec.fromFrame || frame > spec.toFrame) return null;

  const zones = getNarrativeZones(width, height, safeBottom);
  const layout = getBriefingLayout(spec, width);
  const box =
    spec.placement === 'top-center'
      ? zones.topCenter
      : spec.placement === 'mid-left'
        ? zones.midLeft
        : zones.topLeft;
  const [x0, y0, x1] = box;
  const maxW = x1 - x0;

  const enter = EASE.emphasizedDecel(seg(frame, spec.fromFrame, spec.fromFrame + 12));
  const settle = springTo(frame, spec.fromFrame, 0, 1, SPRING.snappy);
  const exitFade = spec.toFrame - spec.fromFrame > 18 ? clamp01((spec.toFrame - frame) / 8) : 1;
  const opacity = enter * exitFade;

  if (spec.variant === 'poetic-serif') {
    const accent = spec.accentColor ?? '#E8BA6B';
    return (
      <div
        style={{
          position: 'absolute',
          left: x0,
          top: y0,
          maxWidth: maxW,
          opacity,
          transform: `translateY(${(1 - settle) * 16}px)`,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            fontFamily: FONT_SERIF,
            fontWeight: 800,
            fontSize: layout.headlineSize,
            lineHeight: 1.2,
            color: accent,
            letterSpacing: '0.02em',
            textShadow: '0 4px 20px rgba(4, 8, 16, 0.88)',
          }}
        >
          {spec.headline}
        </div>
        {spec.subline && (
          <div
            style={{
              marginTop: 10,
              fontFamily: FONT_SERIF,
              fontWeight: 600,
              fontSize: layout.sublineSize,
              lineHeight: 1.25,
              color: '#F2F4F7',
              textShadow: '0 2px 12px rgba(4, 8, 16, 0.85)',
            }}
          >
            {spec.subline}
          </div>
        )}
      </div>
    );
  }

  const stripe = spec.accentColor ?? (spec.variant === 'system-alert' ? '#F5C242' : '#DF3838');
  return (
    <div
      style={{
        position: 'absolute',
        left: x0,
        top: y0,
        maxWidth: maxW,
        opacity,
        transform: `translateY(${(1 - settle) * 10}px)`,
        clipPath: `inset(0 ${((1 - enter) * 100).toFixed(1)}% 0 0)`,
        backgroundColor: 'rgba(15, 20, 28, 0.86)',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        borderLeft: `6px solid ${stripe}`,
        padding: '14px 24px',
        boxShadow: '0 12px 30px rgba(0, 0, 0, 0.5)',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: FONT_SANS,
          fontWeight: 800,
          fontSize: layout.headlineSize,
          lineHeight: 1.2,
          color: '#FFFFFF',
          letterSpacing: '0.01em',
        }}
      >
        {spec.headline}
      </div>
      {spec.subline && (
        <div
          style={{
            marginTop: 6,
            fontFamily: FONT_SANS,
            fontWeight: 500,
            fontSize: layout.sublineSize,
            lineHeight: 1.25,
            color: '#C7D0DC',
          }}
        >
          {spec.subline}
        </div>
      )}
    </div>
  );
};
