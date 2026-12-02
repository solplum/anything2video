import React from 'react';
import {FONT_SERIF, cameraCssTransform, type CameraState} from '../../core';
import {PRINT_COLORS} from './palette';

export const RegistrationMark: React.FC<{cx: number; cy: number; r?: number}> = ({cx, cy, r = 16}) => (
  <g stroke={PRINT_COLORS.crimson} strokeWidth={2} fill="none" opacity={0.8}>
    <circle cx={cx} cy={cy} r={r} />
    <line x1={cx - r * 1.45} y1={cy} x2={cx + r * 1.45} y2={cy} />
    <line x1={cx} y1={cy - r * 1.45} x2={cx} y2={cy + r * 1.45} />
  </g>
);

export const BroadsheetStage: React.FC<{
  cam: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  masthead?: string;
  issueLabel?: string;
  columns?: number[];
  columnRuleEndY?: number;
  children: React.ReactNode;
}> = ({
  cam,
  worldWidth = 3400,
  worldHeight = 2200,
  masthead = '格 物 印 报',
  issueLabel = '第四十二期 · 第七卷 · 铅字版',
  columns = [1150, 2260],
  columnRuleEndY = worldHeight - 64,
  children,
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: PRINT_COLORS.deskDark,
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
          width={worldWidth + 600}
          height={worldHeight + 600}
          viewBox={`-300 -300 ${worldWidth + 600} ${worldHeight + 600}`}
          style={{position: 'absolute', left: -300, top: -300, overflow: 'visible'}}
        >
          <defs>
            <pattern id="print-newsprint-grain" width="140" height="140" patternUnits="userSpaceOnUse">
              <rect width="140" height="140" fill="transparent" />
              <circle cx="16" cy="24" r="1.2" fill="#bcae90" opacity="0.45" />
              <circle cx="58" cy="48" r="1.0" fill="#a89879" opacity="0.35" />
              <circle cx="98" cy="18" r="1.3" fill="#bcae90" opacity="0.4" />
              <circle cx="34" cy="96" r="1.1" fill="#9f9070" opacity="0.32" />
              <circle cx="118" cy="112" r="1.2" fill="#bcae90" opacity="0.42" />
              <path d="M 22 72 L 54 71" stroke="#c5b89c" strokeWidth="1" opacity="0.4" />
            </pattern>
          </defs>

          <rect x={-300} y={-300} width={worldWidth + 600} height={worldHeight + 600} fill={PRINT_COLORS.deskDark} />
          <rect x={0} y={0} width={worldWidth} height={worldHeight} fill={PRINT_COLORS.newsprint} stroke={PRINT_COLORS.ink} strokeWidth={4} />
          <rect x={0} y={0} width={worldWidth} height={worldHeight} fill="url(#print-newsprint-grain)" />

          {/* Corner press registration marks */}
          <RegistrationMark cx={44} cy={44} />
          <RegistrationMark cx={worldWidth - 44} cy={44} />
          <RegistrationMark cx={44} cy={worldHeight - 44} />
          <RegistrationMark cx={worldWidth - 44} cy={worldHeight - 44} />

          {/* Masthead header + thick/thin rules (HTML foreignObject avoids Skia SVG variable-font glyph corruption) */}
          <foreignObject x={96} y={48} width={1400} height={54}>
            <div
              style={{
                fontFamily: FONT_SERIF,
                fontWeight: 700,
                fontSize: 22,
                letterSpacing: '0.12em',
                color: PRINT_COLORS.charcoal,
                lineHeight: '50px',
                whiteSpace: 'nowrap',
              }}
            >
              {issueLabel}
            </div>
          </foreignObject>
          <foreignObject x={worldWidth - 1500} y={40} width={1404} height={64}>
            <div
              style={{
                fontFamily: FONT_SERIF,
                fontWeight: 700,
                fontSize: 38,
                letterSpacing: '0.16em',
                color: PRINT_COLORS.ink,
                textAlign: 'right',
                lineHeight: '60px',
                whiteSpace: 'nowrap',
              }}
            >
              {masthead}
            </div>
          </foreignObject>
          <line x1={76} y1={104} x2={worldWidth - 76} y2={104} stroke={PRINT_COLORS.ink} strokeWidth={5} />
          <line x1={76} y1={114} x2={worldWidth - 76} y2={114} stroke={PRINT_COLORS.ink} strokeWidth={1.8} />

          {/* Multi-column vertical gutter hairlines */}
          {columns.map((cx) => (
            <line
              key={cx}
              x1={cx}
              y1={128}
              x2={cx}
              y2={columnRuleEndY}
              stroke={PRINT_COLORS.rule}
              strokeWidth={2}
              opacity={0.78}
            />
          ))}

          {children}
        </svg>
      </div>
    </div>
  );
};
