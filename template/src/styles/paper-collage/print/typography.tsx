import React from 'react';
import {FONT_SERIF, easeInCubic, seg, useFilm, worldToScreen, type CameraState, type ManifestBuilder} from '../../../core';
import {WOODCUT_COLORS as colors} from './palette';

interface SlugFace {
  text: string;
  x: number;
  y: number;
  width: number;
  height?: number;
  size: number;
  rotation?: number;
}

export function emitWoodcutTextEvents(
  manifest: ManifestBuilder,
  {id, text, x, y, width, size, height = size * 1.34, rotation = 0, startFrame, endFrame, toFrame,
    cam, screenWidth = 1920, screenHeight = 1080}: SlugFace & {
    id: string;
    startFrame: number;
    endFrame: number;
    toFrame: number;
    cam?: CameraState;
    screenWidth?: number;
    screenHeight?: number;
  },
): void {
  const angle = rotation * Math.PI / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const corners = [-width / 2, width / 2].flatMap(dx => [-height / 2, height / 2].map(dy => {
    const wx = x + width / 2 + dx * cos - dy * sin;
    const wy = y + height / 2 + dx * sin + dy * cos;
    return cam ? worldToScreen(wx, wy, cam, screenWidth, screenHeight) : [wx, wy];
  }));
  const xs = corners.map(([px]) => px);
  const ys = corners.map(([, py]) => py);
  manifest.text({
    id, text, fromFrame: startFrame, writeEndFrame: endFrame, toFrame,
    fontSize: size * (cam?.zoom ?? 1),
    box: [Math.floor(Math.min(...xs)), Math.floor(Math.min(...ys)),
      Math.ceil(Math.max(...xs)), Math.ceil(Math.max(...ys))],
  });
}

export const LetterpressSlug: React.FC<SlugFace & {
  startFrame: number;
  endFrame: number;
  mode?: 'deboss' | 'emboss';
  ink?: string;
}> = ({text, x, y, width, size, height = size * 1.34, rotation = 0,
  startFrame, endFrame, mode = 'deboss', ink = colors.ink}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const lift = 38 * (1 - easeInCubic(seg(frame, startFrame, endFrame)));
  const depth = 4 + lift * 0.15;
  return (
    <g transform={`rotate(${rotation} ${x + width / 2} ${y + height / 2})`}>
      <rect x={x + depth / 2} y={y + depth} width={width} height={height} fill={colors.ink} opacity={0.23} />
      <g transform={`translate(0 ${-lift})`}>
        <rect x={x} y={y} width={width} height={height + 4} fill={colors.lead} />
        <rect x={x + 1} y={y + 1} width={width - 2} height={height - 2} fill="#e6d5b7" stroke={colors.ink} strokeWidth={2} />
        <path d={`M${x + 8} ${y + height - 8}v-${height - 16}h${width - 16}`}
          fill="none" stroke="#fff6df" strokeWidth={2} opacity={0.85} />
        <foreignObject x={x} y={y} width={width} height={height}>
          <div style={{
            height: '100%', display: 'grid', placeItems: 'center', whiteSpace: 'nowrap',
            overflow: 'hidden', fontFamily: FONT_SERIF, fontSize: size, lineHeight: 1.12,
            fontWeight: 900, color: ink,
            textShadow: mode === 'deboss' ? '0 2px #fff6df, 0 -1px #2e251d' : '0 -1px #fff6df, 0 3px #594233',
          }}>{text}</div>
        </foreignObject>
      </g>
    </g>
  );
};
