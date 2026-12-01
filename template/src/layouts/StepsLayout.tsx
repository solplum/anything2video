import React from 'react';
import {fitSize} from '../common/textfit';
import type {StepsScene} from '../plan';
import {sceneF0For, type LayoutCtx} from './types';

export const StepsLayout: React.FC<{scene: StepsScene; ctx: LayoutCtx}> = ({scene, ctx}) => {
  const {theme, N, f0, sentenceStarts} = ctx;
  const x = 76;
  const totalW = 1128;
  const topY = scene.heading ? 152 : 104;
  const steps = scene.steps;
  const n = steps.length;
  const lead = Math.max(0, scene.narration.length - n);
  const useHorizontal = n <= 4;
  const stepNumColor = theme.palette.onCard ?? theme.palette.accent;

  if (useHorizontal) {
    const arrowW = 50;
    const cardW = Math.floor((totalW - (n - 1) * arrowW) / n);
    const cardH = 248;
    const cardY = topY + 56;
    return (
      <>
        {scene.heading && (
          <theme.Heading text={scene.heading} N={N} f0={f0} x={x} y={74} maxW={totalW} size={38} color={theme.palette.ink} delay={0} />
        )}
        {steps.map((st, k) => {
          const delay = k === 0 ? 0 : Math.max(8, sceneF0For(sentenceStarts, f0, lead + k) - f0);
          const cx = x + k * (cardW + arrowW);
          return (
            <React.Fragment key={k}>
              {k > 0 && (
                <theme.Connector
                  x1={cx - arrowW + 6}
                  y1={cardY + cardH / 2}
                  x2={cx - 6}
                  y2={cardY + cardH / 2}
                  N={N}
                  f0={f0}
                  delay={Math.max(4, delay - 6)}
                  dur={12}
                  color={theme.palette.accent}
                />
              )}
              <theme.Card N={N} f0={f0} x={cx} y={cardY} w={cardW} h={cardH} delay={delay} seed={110 + k * 9}>
                <div style={{position: 'absolute', left: 22, top: 20, fontFamily: theme.fonts.num, fontWeight: 900, fontSize: 22, color: stepNumColor}}>
                  0{k + 1}
                </div>
                <div style={{position: 'absolute', left: Math.round((cardW - 46) / 2), top: 62}}>
                  <theme.Icon name={st.icon ?? scene.icon ?? 'arrow-right'} size={46} N={N} f0={f0} delay={delay + 3} color={theme.palette.accent2} />
                </div>
                <theme.Body
                  text={st.text}
                  N={N}
                  f0={f0}
                  x={cardW / 2}
                  y={138}
                  maxW={cardW - 32}
                  size={23}
                  align="center"
                  color={theme.palette.ink}
                  delay={delay + 5}
                  lineHeight={1.38}
                />
              </theme.Card>
            </React.Fragment>
          );
        })}
      </>
    );
  }

  const gap = 18;
  const availH = 576 - topY;
  const rowH = Math.min(80, Math.floor((availH - (n - 1) * gap) / n));
  const stackH = n * rowH + (n - 1) * gap;
  const startY = topY + (n <= 3 ? Math.round((availH - stackH) / 2) : 0);
  const textSize = n >= 5 ? 21 : 24;

  return (
    <>
      {scene.heading && (
        <theme.Heading text={scene.heading} N={N} f0={f0} x={x} y={74} maxW={totalW} size={38} color={theme.palette.ink} delay={0} />
      )}
      {steps.map((st, k) => {
        const delay = k === 0 ? 0 : Math.max(8, sceneF0For(sentenceStarts, f0, lead + k) - f0);
        const rowY = startY + k * (rowH + gap);
        const fs = rowH < 70 ? fitSize(st.text, totalW - 134, textSize, 18) : textSize;
        return (
          <React.Fragment key={k}>
            {k > 0 && (
              <theme.Connector
                x1={x + 36}
                y1={rowY - gap + 2}
                x2={x + 36}
                y2={rowY - 2}
                N={N}
                f0={f0}
                delay={Math.max(4, delay - 4)}
                dur={10}
                color={theme.palette.accent}
                arrow={false}
              />
            )}
            <theme.Card N={N} f0={f0} x={x} y={rowY} w={totalW} h={rowH} delay={delay} seed={140 + k * 7}>
              <div style={{position: 'absolute', left: 20, top: Math.round((rowH - 24) / 2), fontFamily: theme.fonts.num, fontWeight: 900, fontSize: 20, color: stepNumColor}}>
                0{k + 1}
              </div>
              <div style={{position: 'absolute', left: 64, top: Math.round((rowH - 28) / 2)}}>
                <theme.Icon name={st.icon ?? scene.icon ?? 'cog'} size={28} N={N} f0={f0} delay={delay + 2} color={theme.palette.accent2} />
              </div>
              <theme.Body
                text={st.text}
                N={N}
                f0={f0}
                x={108}
                y={Math.round((rowH - fs * 1.45) / 2)}
                maxW={totalW - 134}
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
