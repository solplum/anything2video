import React from 'react';

export const Vignette: React.FC<{strength?: number; color?: string}> = ({
  strength = 0.34,
  color = 'rgba(0,0,0,1)',
}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      background: `radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 54%, ${color.replace(/[\d.]+\)$/, `${strength})`)} 100%)`,
    }}
  />
);

export const LightFalloff: React.FC<{
  x?: number;
  y?: number;
  radius?: number;
  opacity?: number;
  warmth?: string;
}> = ({x = 240, y = 160, radius = 980, opacity = 0.08, warmth = '255, 240, 210'}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      background: `radial-gradient(circle ${radius}px at ${x}px ${y}px, rgba(${warmth}, ${opacity}) 0%, rgba(${warmth}, 0) 70%)`,
    }}
  />
);
