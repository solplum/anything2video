import React from 'react';
import {FONT_MONO, FONT_SANS, useFilm} from '../../../../core';
import {CRT_COLORS, resolveCrtColor, type CrtToneKey} from '../palette';

export const TerminalMenu: React.FC<{
  items: Array<{label: string; tag?: string; tone?: CrtToneKey}>;
  activeIndex: number;
  stepFrames?: number;
  x: number;
  y: number;
  width?: number;
  size?: number;
  startFrame: number;
  hideAtFrame?: number;
}> = ({
  items,
  activeIndex,
  stepFrames = 18,
  x,
  y,
  width = 1280,
  size = 46,
  startFrame,
  hideAtFrame,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  if (hideAtFrame !== undefined && frame >= hideAtFrame) return null;

  const elapsed = Math.max(0, frame - startFrame);
  const steppedIdx = Math.min(activeIndex, Math.floor(elapsed / Math.max(1, stepFrames)));

  return (
    <div style={{position: 'absolute', left: x, top: y, width, pointerEvents: 'none'}}>
      {items.map((item, idx) => {
        const selected = idx === steppedIdx;
        const barCol = resolveCrtColor(item.tone ?? 'green');
        return (
          <div
            key={idx}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 18px',
              marginBottom: 10,
              backgroundColor: selected ? barCol : 'transparent',
              border: `2px solid ${selected ? barCol : CRT_COLORS.phosphorDim}`,
              color: selected ? CRT_COLORS.screen : CRT_COLORS.phosphorBright,
              fontFamily: FONT_SANS,
              fontWeight: 700,
              fontSize: size,
            }}
          >
            <span>{`${selected ? '>' : ' '} [${idx + 1}] ${item.label}`}</span>
            {item.tag ? (
              <span style={{fontFamily: FONT_MONO, fontSize: Math.round(size * 0.78), opacity: selected ? 0.95 : 0.75}}>
                {item.tag}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
