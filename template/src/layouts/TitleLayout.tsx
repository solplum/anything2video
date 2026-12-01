import React from 'react';
import type {TitleScene} from '../plan';
import type {LayoutCtx} from './types';

export const TitleLayout: React.FC<{scene: TitleScene; ctx: LayoutCtx}> = ({scene, ctx}) => {
  const {theme, N, f0} = ctx;
  const headingY = 272;
  return (
    <>
      <div style={{position: 'absolute', left: 604, top: 162}}>
        <theme.Icon name={scene.icon ?? 'sparkles'} size={72} N={N} f0={f0} delay={2} color={theme.palette.accent} />
      </div>
      <theme.Heading
        text={scene.heading}
        N={N}
        f0={f0}
        x={640}
        y={headingY}
        maxW={1060}
        size={60}
        align="center"
        color={theme.palette.ink}
        delay={0}
      />
      <theme.Connector
        x1={440}
        y1={headingY + 92}
        x2={840}
        y2={headingY + 92}
        N={N}
        f0={f0}
        delay={10}
        dur={18}
        color={theme.palette.accent}
        arrow={false}
      />
      {scene.sub && (
        <theme.Body
          text={scene.sub}
          N={N}
          f0={f0}
          x={640}
          y={headingY + 122}
          maxW={920}
          size={28}
          align="center"
          color={theme.palette.muted}
          delay={14}
        />
      )}
    </>
  );
};
