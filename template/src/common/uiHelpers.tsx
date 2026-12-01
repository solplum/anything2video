import React from 'react';
import {fitSize} from './textfit';
import {FONT_BODY} from './Fonts';

export function formatStatText(
  value: number,
  decimals = 0,
  prefix = '',
  unit = '',
  progress = 1
): string {
  const cur = value * progress;
  const isYear =
    decimals === 0 &&
    Number.isInteger(value) &&
    value >= 1000 &&
    value <= 2999 &&
    !prefix &&
    (!unit || ['年', '年前', '世纪'].includes(unit));
  const formatted =
    decimals > 0 ? cur.toFixed(decimals) : isYear ? String(Math.round(cur)) : Math.round(cur).toLocaleString('en-US');
  return `${prefix}${formatted}${unit ? ' ' + unit : ''}`;
}

export const SubtitlePill: React.FC<{
  text: string;
  style?: React.CSSProperties;
}> = ({text, style}) => {
  if (!text) return null;
  const fs = fitSize(text, 1080, 31, 22);
  return (
    <div
      style={{
        position: 'absolute',
        left: 640,
        bottom: 28,
        transform: 'translateX(-50%)',
        maxWidth: 1120,
        padding: '7px 22px',
        borderRadius: 999,
        fontFamily: FONT_BODY,
        fontWeight: 700,
        fontSize: fs,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {text}
    </div>
  );
};
