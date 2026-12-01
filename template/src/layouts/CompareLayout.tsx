import React from 'react';
import type {CompareScene} from '../plan';
import {sceneF0For, type LayoutCtx} from './types';

export const CompareLayout: React.FC<{scene: CompareScene; ctx: LayoutCtx}> = ({scene, ctx}) => {
  const {theme, N, f0, sentenceStarts} = ctx;
  const x = 76;
  const totalW = 1128;
  const gap = 24;
  const colW = Math.floor((totalW - gap) / 2);
  const maxPts = Math.max(scene.left.points.length, scene.right.points.length);
  const colH = maxPts <= 1 ? 250 : maxPts === 2 ? 336 : 424;
  const baseTop = scene.heading ? 148 : 96;
  const availH = 576 - baseTop;
  const topY = baseTop + Math.max(0, Math.round((availH - colH) / 2));

  const leftPtsDelay = Math.max(6, sceneF0For(sentenceStarts, f0, 0) - f0);
  const rightPtsDelay = Math.max(12, sceneF0For(sentenceStarts, f0, Math.min(1, Math.max(0, sentenceStarts.length - 1))) - f0);

  const cols = [
    {data: scene.left, colX: x, cardDelay: 4, ptsDelay: leftPtsDelay, color: theme.palette.accent, seed: 81},
    {data: scene.right, colX: x + colW + gap, cardDelay: 10, ptsDelay: rightPtsDelay, color: theme.palette.accent2, seed: 97},
  ];

  return (
    <>
      {scene.heading && (
        <theme.Heading text={scene.heading} N={N} f0={f0} x={x} y={74} maxW={totalW} size={38} color={theme.palette.ink} delay={0} />
      )}
      {cols.map((col, idx) => (
        <theme.Card
          key={idx}
          N={N}
          f0={f0}
          x={col.colX}
          y={topY}
          w={colW}
          h={colH}
          delay={col.cardDelay}
          accentColor={col.color}
          highlight
          seed={col.seed}
        >
          <theme.Heading text={col.data.label} N={N} f0={f0} x={26} y={24} maxW={colW - 52} size={32} color={col.color} delay={col.cardDelay + 2} />
          <theme.Connector x1={26} y1={74} x2={colW - 26} y2={74} N={N} f0={f0} delay={col.cardDelay + 3} dur={14} color={col.color} arrow={false} />
          {col.data.points.map((pt, pIdx) => (
            <theme.Body
              key={pIdx}
              text={`• ${pt}`}
              N={N}
              f0={f0}
              x={26}
              y={96 + pIdx * 76}
              maxW={colW - 52}
              size={25}
              color={theme.palette.ink}
              delay={col.ptsDelay + pIdx * 5}
              lineHeight={1.36}
            />
          ))}
        </theme.Card>
      ))}
    </>
  );
};
