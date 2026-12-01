import React from 'react';
import {fitSize} from '../common/textfit';
import type {TimelineScene} from '../plan';
import {sceneF0For, type LayoutCtx} from './types';

export const TimelineLayout: React.FC<{scene: TimelineScene; ctx: LayoutCtx}> = ({scene, ctx}) => {
  const {theme, N, f0, sentenceStarts} = ctx;
  const x = 116;
  const totalW = 1048;
  const baseTop = scene.heading ? 152 : 102;
  const events = scene.events;
  const n = events.length;
  const lead = Math.max(0, scene.narration.length - n);
  const gap = 16;
  const availH = 576 - baseTop;
  const rowH = Math.min(82, Math.floor((availH - (n - 1) * gap) / n));
  const stackH = n * rowH + (n - 1) * gap;
  const topY = baseTop + (n <= 3 ? Math.round((availH - stackH) / 2) : 0);
  const axisX = x + 190;
  const cardX = axisX + 34;
  const cardW = totalW - 224;
  const textSize = n >= 5 ? 21 : 24;

  return (
    <>
      {scene.heading && (
        <theme.Heading text={scene.heading} N={N} f0={f0} x={x} y={74} maxW={totalW} size={38} color={theme.palette.ink} delay={0} />
      )}
      {events.map((ev, k) => {
        const delay = k === 0 ? 0 : Math.max(8, sceneF0For(sentenceStarts, f0, lead + k) - f0);
        const rowY = topY + k * (rowH + gap);
        const cy = rowY + rowH / 2;
        const prevCy = topY + (k - 1) * (rowH + gap) + rowH / 2;
        const fs = rowH < 70 ? fitSize(ev.text, cardW - 44, textSize, 18) : textSize;
        return (
          <React.Fragment key={k}>
            {k > 0 && (
              <theme.Connector
                x1={axisX}
                y1={prevCy + 8}
                x2={axisX}
                y2={cy - 8}
                N={N}
                f0={f0}
                delay={Math.max(4, delay - 6)}
                dur={14}
                color={theme.palette.accent2}
                arrow={false}
              />
            )}
            <theme.Badge text={ev.when} N={N} f0={f0} x={x} y={cy - 16} color={theme.palette.accent} delay={delay} />
            <div
              style={{
                position: 'absolute',
                left: axisX - 7,
                top: cy - 7,
                width: 14,
                height: 14,
                borderRadius: '50%',
                background: theme.palette.accent,
                border: `2px solid ${theme.palette.ink}`,
                opacity: N >= f0 + delay ? 1 : 0,
              }}
            />
            <theme.Card N={N} f0={f0} x={cardX} y={rowY} w={cardW} h={rowH} delay={delay + 2} seed={200 + k * 11}>
              <theme.Body
                text={ev.text}
                N={N}
                f0={f0}
                x={24}
                y={Math.round((rowH - fs * 1.45) / 2)}
                maxW={cardW - 48}
                size={fs}
                color={theme.palette.ink}
                delay={delay + 4}
                lineHeight={1.45}
                singleLine
              />
            </theme.Card>
          </React.Fragment>
        );
      })}
    </>
  );
};
