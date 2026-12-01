import React from 'react';
import {emphasisPulse} from '../common/easing';
import type {StatScene} from '../plan';
import type {LayoutCtx} from './types';

export const StatLayout: React.FC<{scene: StatScene; ctx: LayoutCtx}> = ({scene, ctx}) => {
  const {theme, N, f0, sentenceStarts} = ctx;
  const x = 180;
  const w = 920;
  const cardY = 152;
  const cardH = 356;
  const pulseAt = sentenceStarts[1] ?? f0 + 40;
  const pulse = emphasisPulse(N - pulseAt);

  return (
    <theme.Card N={N} f0={f0} x={x} y={cardY} w={w} h={cardH} delay={0} highlight seed={171}>
      <div style={{position: 'absolute', right: 48, top: 48, transform: `scale(${pulse.toFixed(3)})`, transformOrigin: 'center'}}>
        <theme.Icon name={scene.icon ?? 'gauge'} size={96} N={N} f0={f0} delay={6} color={theme.palette.accent2} />
      </div>
      <theme.Badge text="DATA" N={N} f0={f0} x={42} y={34} color={theme.palette.accent2} delay={4} />
      <theme.StatNumber
        value={scene.value}
        decimals={scene.decimals}
        prefix={scene.prefix}
        unit={scene.unit}
        N={N}
        f0={f0}
        x={42}
        y={94}
        maxW={w - 210}
        size={108}
      />
      <theme.Body text={scene.label} N={N} f0={f0} x={42} y={258} maxW={w - 84} size={31} color={theme.palette.ink} delay={14} />
    </theme.Card>
  );
};
