import React from 'react';
import {FONT_MONO, cameraCssTransform, type CameraState} from '../../core';
import {SKETCH_COLORS} from './palette';

export const DraftingSheetStage: React.FC<{
  cam: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  sheetLabel?: string;
  children: React.ReactNode;
}> = ({
  cam,
  worldWidth = 3800,
  worldHeight = 2000,
  sheetLabel = 'DWG-01 · SCALE 1:1',
  children,
}) => {
  const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const rows = ['1', '2', '3', '4'];

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: SKETCH_COLORS.paperMargin,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: worldWidth,
          height: worldHeight,
          transformOrigin: '0 0',
          transform: cameraCssTransform(cam, 1920, 1080),
        }}
      >
        <svg
          width={worldWidth + 800}
          height={worldHeight + 800}
          viewBox={`-400 -400 ${worldWidth + 800} ${worldHeight + 800}`}
          style={{position: 'absolute', left: -400, top: -400, overflow: 'visible'}}
        >
          <defs>
            <pattern id="sketch-mm-grid" width="125" height="125" patternUnits="userSpaceOnUse">
              <rect width="125" height="125" fill="transparent" />
              <path d="M 25 0 L 25 125 M 50 0 L 50 125 M 75 0 L 75 125 M 100 0 L 100 125" stroke={SKETCH_COLORS.gridMinor} strokeWidth="1" />
              <path d="M 0 25 L 125 25 M 0 50 L 125 50 M 0 75 L 125 75 M 0 100 L 125 100" stroke={SKETCH_COLORS.gridMinor} strokeWidth="1" />
              <path d="M 125 0 L 0 0 0 125" fill="none" stroke={SKETCH_COLORS.gridMajor} strokeWidth="1.8" />
            </pattern>
            <pattern id="sketch-paper-grain" width="160" height="160" patternUnits="userSpaceOnUse">
              <rect width="160" height="160" fill="transparent" />
              <circle cx="24" cy="36" r="1.1" fill="#d3cab6" opacity="0.45" />
              <circle cx="94" cy="68" r="1.0" fill="#d3cab6" opacity="0.4" />
              <circle cx="136" cy="128" r="1.2" fill="#cfc5ae" opacity="0.45" />
            </pattern>
          </defs>

          {/* Desk surface */}
          <rect x={-400} y={-400} width={worldWidth + 800} height={worldHeight + 800} fill={SKETCH_COLORS.paperMargin} />

          {/* Drafting paper base + dual millimeter grid */}
          <rect x={0} y={0} width={worldWidth} height={worldHeight} fill={SKETCH_COLORS.paper} />
          <rect x={0} y={0} width={worldWidth} height={worldHeight} fill="url(#sketch-mm-grid)" />
          <rect x={0} y={0} width={worldWidth} height={worldHeight} fill="url(#sketch-paper-grain)" />

          {/* Outer engineering border frame + coordinate markers */}
          <rect
            x={36}
            y={36}
            width={worldWidth - 72}
            height={worldHeight - 72}
            fill="none"
            stroke={SKETCH_COLORS.graphite}
            strokeWidth={2.5}
          />
          {cols.map((c, idx) => {
            const tx = Math.round(((idx + 0.5) / cols.length) * worldWidth);
            return (
              <text
                key={c}
                x={tx}
                y={26}
                textAnchor="middle"
                fontFamily={FONT_MONO}
                fontSize={18}
                fill={SKETCH_COLORS.graphite}
              >
                {c}
              </text>
            );
          })}
          {rows.map((r, idx) => {
            const ty = Math.round(((idx + 0.5) / rows.length) * worldHeight);
            return (
              <text
                key={r}
                x={18}
                y={ty}
                textAnchor="middle"
                fontFamily={FONT_MONO}
                fontSize={18}
                fill={SKETCH_COLORS.graphite}
              >
                {r}
              </text>
            );
          })}
          <text
            x={worldWidth - 64}
            y={64}
            textAnchor="end"
            fontFamily={FONT_MONO}
            fontWeight={700}
            fontSize={22}
            fill={SKETCH_COLORS.graphite}
          >
            {sheetLabel}
          </text>

          {children}
        </svg>
      </div>
    </div>
  );
};
