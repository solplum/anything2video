import React from 'react';
import {fitSize} from '../common/textfit';
import type {ListScene} from '../plan';
import {sceneF0For, type LayoutCtx} from './types';

export const ListLayout: React.FC<{scene: ListScene; ctx: LayoutCtx}> = ({scene, ctx}) => {
  const {theme, N, f0, sentenceStarts} = ctx;
  const x = 116;
  const w = 1048;
  const items = scene.items;
  const n = items.length;
  const lead = Math.max(0, scene.narration.length - n);
  const gap = 14;
  const availH = 428;
  const rowH = Math.min(92, Math.floor((availH - (n - 1) * gap) / n));
  const stackH = n * rowH + (n - 1) * gap;
  const topY = 148 + (n <= 3 ? Math.round((availH - stackH) / 2) : 0);
  const textSize = n >= 5 ? 23 : 26;

  return (
    <>
      <theme.Heading text={scene.heading} N={N} f0={f0} x={x} y={74} maxW={w} size={40} color={theme.palette.ink} delay={0} />
      {items.map((item, k) => {
        const delay = k === 0 ? 0 : Math.max(8, sceneF0For(sentenceStarts, f0, lead + k) - f0);
        const rowY = topY + k * (rowH + gap);
        const accent = k % 2 === 0 ? theme.palette.accent : theme.palette.accent2;
        const fs = fitSize(item.text, w - 120, textSize, 19);
        return (
          <theme.Card key={k} N={N} f0={f0} x={x} y={rowY} w={w} h={rowH} delay={delay} accentColor={accent} seed={50 + k * 7}>
            <div style={{position: 'absolute', left: 24, top: Math.round((rowH - 32) / 2)}}>
              <theme.Icon name={item.icon ?? scene.icon ?? 'check-circle'} size={32} N={N} f0={f0} delay={delay + 3} color={accent} />
            </div>
            <theme.Body
              text={item.text}
              N={N}
              f0={f0}
              x={76}
              y={Math.round((rowH - fs * 1.45) / 2)}
              maxW={w - 110}
              size={fs}
              color={theme.palette.ink}
              delay={delay + 4}
              lineHeight={1.45}
              singleLine
            />
          </theme.Card>
        );
      })}
    </>
  );
};
