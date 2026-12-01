import React from 'react';
import {emphasisPulse} from '../common/easing';
import type {PointScene} from '../plan';
import type {LayoutCtx} from './types';

export const PointLayout: React.FC<{scene: PointScene; ctx: LayoutCtx}> = ({scene, ctx}) => {
  const {theme, N, f0, sentenceStarts} = ctx;
  const x = 112;
  const w = 1056;
  const bodyText = scene.body ?? '';
  const bodyLen = [...bodyText].length;
  const estRows = bodyLen > 22 ? 2.6 : /[，：；、]/.test(bodyText) && bodyLen > 10 ? 2 : 1;
  const cardH = estRows > 2 ? 250 : 200;
  const bodySize = estRows === 1 ? 35 : 30;
  const bodyY = Math.max(28, Math.round((cardH - estRows * bodySize * 1.48) / 2));
  const pulseAt = sentenceStarts[1] ?? f0 + 45;
  const pulse = emphasisPulse(N - pulseAt);

  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: x,
          top: 122,
          width: 74,
          height: 74,
          transform: `scale(${pulse.toFixed(3)})`,
          transformOrigin: 'center',
        }}
      >
        <theme.Card N={N} f0={f0} x={0} y={0} w={74} h={74} delay={2} highlight seed={21}>
          <div style={{width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <theme.Icon name={scene.icon ?? 'lightbulb'} size={36} N={N} f0={f0} delay={5} color={theme.palette.accent} />
          </div>
        </theme.Card>
      </div>
      <theme.Heading text={scene.heading} N={N} f0={f0} x={x + 96} y={132} maxW={w - 96} size={44} color={theme.palette.ink} delay={0} />
      <theme.Connector x1={x} y1={224} x2={x + Math.min(520, w)} y2={224} N={N} f0={f0} delay={8} dur={16} color={theme.palette.accent2} arrow={false} />
      {scene.body && (
        <theme.Card N={N} f0={f0} x={x} y={260} w={w} h={cardH} delay={10} seed={34}>
          <theme.Body text={scene.body} N={N} f0={f0} x={40} y={bodyY} maxW={w - 80} size={bodySize} color={theme.palette.ink} delay={14} lineHeight={1.5} />
        </theme.Card>
      )}
    </>
  );
};
