import React from 'react';
import type {QuoteScene} from '../plan';
import type {LayoutCtx} from './types';

export const QuoteLayout: React.FC<{scene: QuoteScene; ctx: LayoutCtx}> = ({scene, ctx}) => {
  const {theme, N, f0} = ctx;
  const x = 160;
  const w = 960;
  const cardY = 148;
  const cardH = 368;
  const txtLen = [...scene.text].length;
  const qSize = txtLen > 28 ? 30 : 34;
  const accentColor = theme.palette.onCard ?? theme.palette.accent;

  return (
    <theme.Card N={N} f0={f0} x={x} y={cardY} w={w} h={cardH} delay={0} highlight seed={233}>
      <div
        style={{
          position: 'absolute',
          left: 36,
          top: 12,
          fontFamily: 'Georgia, serif',
          fontWeight: 900,
          fontSize: 88,
          lineHeight: 1,
          color: accentColor,
          opacity: 0.85,
        }}
      >
        “
      </div>
      <theme.Body text={scene.text} N={N} f0={f0} x={48} y={94} maxW={w - 96} size={qSize} color={theme.palette.ink} delay={6} lineHeight={1.46} />
      <theme.Body text={`—— ${scene.by}`} N={N} f0={f0} x={48} y={cardH - 58} maxW={w - 96} size={24} color={accentColor} delay={16} />
    </theme.Card>
  );
};
