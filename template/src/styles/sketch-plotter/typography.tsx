import React from 'react';
import {
  getHersheyGlyph, hashSeed, isHanzi, layoutStrokeLine, projectRectToScreen, seg, useFilm,
  type CameraState, type HersheyFontName, type ManifestBuilder,
} from '../../core';
import {handwritingSchedule} from '../handwriting';
import {PLOTTER_COLORS as colors} from './palette';

interface Line {
  text: string;
  x: number;
  y: number;
  size: number;
  startFrame: number;
  endFrame: number;
  align?: 'left' | 'center' | 'right';
  hersheyFont?: HersheyFontName;
  strokeWidth?: number;
}

interface TextTiming {
  id: string;
  text: string;
  size: number;
  startFrame: number;
  endFrame?: number;
  toFrame: number;
  cam?: CameraState;
  screenWidth?: number;
  screenHeight?: number;
}

export function emitPlotterTextEvents(
  manifest: ManifestBuilder,
  {id, text, size, startFrame, endFrame = startFrame, toFrame, box, cam,
    screenWidth = 1920, screenHeight = 1080}: TextTiming & {box: [number, number, number, number]},
): void {
  manifest.text({
    id, text, fromFrame: startFrame, writeEndFrame: endFrame, toFrame, fontSize: size * (cam?.zoom ?? 1),
    box: projectRectToScreen(box, cam, screenWidth, screenHeight),
  });
}

export function emitPlotterLineEvents(
  manifest: ManifestBuilder,
  opts: Line & TextTiming & {pan?: number},
): void {
  const {id, text, x, y, size, align = 'left', hersheyFont = 'futural', strokeWidth = 3.2, pan = 0} = opts;
  manifest.handwriting(opts, (i, span) => ({
    type: 'pen_stroke', gain: 0.57, pan,
    duration: Math.max(0.06, Math.min(0.28, span / 30)),
    pitch: 0.94 + (hashSeed(id, i) % 16) / 100,
  }));

  // The manifest precedes Hanzi loading. Use the same advances as layoutStrokeLine with room for glyph overhang.
  const width = Array.from(text).reduce((sum, char) => sum + size * (isHanzi(char)
    ? 1.04
    : getHersheyGlyph(char, hersheyFont).advance / 1024 + 0.016), 0);
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  const pad = strokeWidth / 2 + size * 0.12;
  emitPlotterTextEvents(manifest, {...opts, box: [left - pad, y - pad, left + width + pad, y + size + pad]});
}

export const PlotterStrokeLine: React.FC<Line & {stroke?: string}> = ({
  text, x, y, size, startFrame, endFrame, align, hersheyFont, strokeWidth = 3.2, stroke = colors.ink,
}) => {
  const {frame, hanziData} = useFilm();
  if (frame < startFrame) return null;
  const {items} = layoutStrokeLine(text, {x, y, size, align, hersheyFont, hanziData});
  const scale = size / 1024;

  return (
    <g fill="none" stroke={stroke} strokeWidth={strokeWidth / scale} strokeLinecap="round" strokeLinejoin="round">
      {handwritingSchedule(items, startFrame, endFrame).map(({item, onset, start, end}, i) => {
        if (frame < onset) return null;

        const paths = item.hanzi?.strokes.map(stroke => stroke.medianPath) ?? item.hershey?.paths ?? [];
        return (
          <g key={i} transform={`translate(${item.x} ${item.y}) scale(${scale})`}>
            <g transform={item.hanzi ? 'translate(0 900) scale(1 -1)' : undefined}>
              {paths.map((d, j) => {
                const span = (end - start) / paths.length;
                const at = start + j * span;
                const p = seg(frame, at, at + span * 0.9);
                if (p <= 0) return null;
                return <path key={j} d={d} pathLength={1}
                  strokeDasharray={p < 1 ? 1 : undefined} strokeDashoffset={p < 1 ? 1 - p : undefined} />;
              })}
            </g>
          </g>
        );
      })}
    </g>
  );
};
