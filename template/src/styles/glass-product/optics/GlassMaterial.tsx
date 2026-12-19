import React from 'react';
import {TUNABLES} from '../tunables';
import {glassLighting, type GlassLight} from './glassLighting';

const {glass, sweep} = TUNABLES;
const decor: React.CSSProperties = {position: 'absolute', inset: 0, pointerEvents: 'none'};

export function GlassMaterial({light, style, children}: {
  light: GlassLight;
  style: React.CSSProperties;
  children: React.ReactNode;
}) {
  const {position, surface, glint, edge, shadow} = glassLighting(light);
  const bevel = glass.bevelWidth;
  const span = sweep.rimSpan * 50;
  const reflection = `linear-gradient(90deg, transparent ${position - span}%, rgba(247,252,255,${glint}) ${position}%, transparent ${position + span}%)`;
  return (
    <div style={{
      ...style, display: 'flex', flexDirection: 'column', overflow: 'hidden',
      boxSizing: 'border-box', isolation: 'isolate', borderRadius: glass.radius,
      border: '1px solid rgba(149,193,237,0.26)',
      borderTopColor: `rgba(228,244,255,${glass.rimHighlight})`,
      borderLeftColor: 'rgba(195,227,255,0.46)',
      background: [
        `linear-gradient(${sweep.angleDeg}deg, transparent ${position - 9}%, rgba(232,248,255,${surface}) ${position}%, transparent ${position + 10}%)`,
        'radial-gradient(ellipse 85% 45% at 0 0, rgba(165,209,255,0.15), transparent)',
        `linear-gradient(163deg, rgba(40,60,85,${1 - glass.topTransmission}), rgba(16,26,43,${1 - glass.bodyTransmission}) 41%, rgba(7,13,26,${1 - glass.bottomTransmission}))`,
      ].join(', '),
      boxShadow: shadow,
    }}>
      {children}
      <div aria-hidden="true" style={{
        ...decor, borderRadius: glass.radius - 1,
        boxShadow: 'inset 1px 1px 1px rgba(231,248,255,0.22), inset -1px -1px 1px rgba(116,137,235,0.16)',
        background: [
          `${reflection} top / 100% 2px`,
          `linear-gradient(90deg, #e7f8ff59, #b4d8ff0f 39%, transparent) top / 100% ${bevel}px`,
          `linear-gradient(180deg, transparent 14%, rgba(105,226,255,${light.packetPulse}) 54%, transparent 86%) left / ${bevel}px 100%`,
          `linear-gradient(90deg, transparent 44%, rgba(121,211,255,${glass.lowerRefraction + edge * 0.52}) 78%, transparent) bottom / 100% ${bevel}px`,
        ].map((layer) => layer + ' no-repeat').join(', '),
      }} />
      <div aria-hidden="true" style={{
        ...decor, inset: bevel, borderRadius: glass.radius - bevel - 1,
        boxShadow: '0 0 0 1px rgba(1,6,17,0.35), inset 0 1px 0 rgba(206,235,255,0.12), inset 0 -1px 0 rgba(126,184,255,0.13)',
      }} />
    </div>
  );
}
