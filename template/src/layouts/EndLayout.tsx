import React from 'react';
import type {EndScene} from '../plan';
import type {LayoutCtx} from './types';

export const EndLayout: React.FC<{scene: EndScene; ctx: LayoutCtx}> = ({scene, ctx}) => {
  const {theme, N, f0} = ctx;
  const cardW = 860;
  const tLen = [...scene.takeaway].length;
  const tSize = tLen > 24 ? 25 : 30;
  const cardH = tLen > 24 ? 236 : 210;
  const tY = tLen > 24 ? 82 : 94;
  const iconColor = theme.palette.onCard ?? theme.palette.accent;

  return (
    <>
      <theme.Heading text={scene.heading} N={N} f0={f0} x={640} y={140} maxW={1020} size={52} align="center" color={theme.palette.ink} delay={0} />
      <theme.Card N={N} f0={f0} x={210} y={248} w={cardW} h={cardH} delay={8} highlight seed={261}>
        <div style={{position: 'absolute', left: (cardW - 44) / 2, top: 22}}>
          <theme.Icon name={scene.icon ?? 'check-circle'} size={44} N={N} f0={f0} delay={10} color={iconColor} />
        </div>
        <theme.Body text={scene.takeaway} N={N} f0={f0} x={cardW / 2} y={tY} maxW={760} size={tSize} align="center" color={theme.palette.ink} delay={12} lineHeight={1.45} />
      </theme.Card>
    </>
  );
};
