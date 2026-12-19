import React from 'react';
import {FONT_SANS, useFilm} from '../../../core';
import {GlassMaterial} from '../optics/GlassMaterial';
import {GLASS_COLORS as C} from '../palette';
import type {GlassBounds} from './types';
import {resolveWindowMotion} from './windowMotion';

export const FloatingGlassWindow: React.FC<GlassBounds & {
  title?: string;
  startFrame?: number;
  endFrame?: number;
  depth?: number;
  impactFrames?: readonly number[];
  packetArrivalFrames?: readonly number[];
  children?: React.ReactNode;
}> = ({
  x,
  y,
  width,
  height,
  title,
  startFrame = 1,
  endFrame = startFrame,
  depth = 0,
  impactFrames = [],
  packetArrivalFrames = [],
  children,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  const motion = resolveWindowMotion(frame, startFrame, endFrame, depth, impactFrames, packetArrivalFrames);
  const {translateY, settleTilt, scale, opacity} = motion;

  return (
    <GlassMaterial light={{...motion, depth, frame}} style={{
      position: 'absolute', left: x, top: y, width, height, opacity,
      transform: `translate(0, ${translateY.toFixed(2)}px) rotate(${settleTilt.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
    }}>
      <div style={{
        position: 'relative', flex: '0 0 64px', display: 'flex', alignItems: 'center', gap: 22, padding: '0 24px',
        borderBottom: '1px solid rgba(1,6,17,0.45)',
        background: 'linear-gradient(180deg, rgba(223,241,255,0.14), rgba(166,210,251,0.06) 45%, rgba(9,22,41,0.12))',
      }}>
        <div aria-hidden="true" style={{display: 'flex', gap: 10}}>
          {['#e98b89', '#e5c085', '#72d6af'].map((color) => (
            <span key={color} style={{
              width: 12, height: 12, borderRadius: '50%',
              background: `radial-gradient(circle at 32% 22%, #fff9, transparent 36%), ${color}`,
              boxShadow: 'inset 0 -2px 3px #09162b55, inset 0 1px 0 #ffffff77, 0 1px 3px #020812cc',
            }} />
          ))}
        </div>
        {title && <div style={{
          color: C.ink, fontFamily: FONT_SANS, fontSize: 38, fontWeight: 700,
          lineHeight: 1.25, whiteSpace: 'nowrap', letterSpacing: '0.01em',
        }}>{title}</div>}
        <div aria-hidden="true" style={{
          position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, pointerEvents: 'none',
          background: 'linear-gradient(90deg, transparent, #e1f2ff45 18%, #90c8ff1f 78%, transparent)',
        }} />
      </div>
      <div style={{position: 'relative', flex: 1, minHeight: 0}}>{children}</div>
    </GlassMaterial>
  );
};
