import React from 'react';
import {cameraCssTransform, useFilm, type CameraState} from '../../core';
import {SAND_COLORS} from './palette';

export const SandLightboxStage: React.FC<{
  cam: CameraState;
  children: React.ReactNode;
}> = ({cam, children}) => {
  const {width, height} = useFilm();
  const sx = width / 1920;
  const sy = height / 1080;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: SAND_COLORS.woodFrame,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          transformOrigin: '0 0',
          transform: cameraCssTransform(cam, width, height),
        }}
      >
        <svg
          width={width + 480}
          height={height + 420}
          viewBox={`-240 -210 ${width + 480} ${height + 420}`}
          style={{position: 'absolute', left: -240, top: -210, overflow: 'visible'}}
        >
          <defs>
            <radialGradient id="sand-backlight-glow" cx="50%" cy="46%" r="64%">
              <stop offset="0%" stopColor={SAND_COLORS.sandThin} />
              <stop offset="56%" stopColor={SAND_COLORS.sandMid} />
              <stop offset="100%" stopColor={SAND_COLORS.sandThick} />
            </radialGradient>
            <radialGradient id="sand-center-warmth" cx="50%" cy="45%" r="52%">
              <stop offset="0%" stopColor={SAND_COLORS.backlitDeep} stopOpacity="0.28" />
              <stop offset="65%" stopColor={SAND_COLORS.sandThin} stopOpacity="0.10" />
              <stop offset="100%" stopColor={SAND_COLORS.sandThick} stopOpacity="0" />
            </radialGradient>
            <pattern id="sand-grain-pattern" width="120" height="120" patternUnits="userSpaceOnUse">
              <rect width="120" height="120" fill="transparent" />
              <circle cx="14" cy="18" r="1.2" fill="#231207" opacity="0.55" />
              <circle cx="42" cy="11" r="1.0" fill="#a86d35" opacity="0.35" />
              <circle cx="76" cy="28" r="1.4" fill="#1e0f06" opacity="0.50" />
              <circle cx="104" cy="19" r="1.1" fill="#c0803f" opacity="0.32" />
              <circle cx="29" cy="54" r="1.3" fill="#241308" opacity="0.52" />
              <circle cx="62" cy="68" r="1.0" fill="#a86d35" opacity="0.30" />
              <circle cx="95" cy="59" r="1.5" fill="#1e0f06" opacity="0.48" />
              <circle cx="18" cy="96" r="1.1" fill="#bd7d3c" opacity="0.32" />
              <circle cx="53" cy="102" r="1.4" fill="#231207" opacity="0.52" />
              <circle cx="88" cy="94" r="1.1" fill="#241308" opacity="0.48" />
              <circle cx="112" cy="108" r="1.3" fill="#b47536" opacity="0.30" />
            </pattern>
            <radialGradient id="sand-sweep-light" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor={SAND_COLORS.backlitCore} stopOpacity="0.92" />
              <stop offset="62%" stopColor={SAND_COLORS.backlitMid} stopOpacity="0.72" />
              <stop offset="100%" stopColor={SAND_COLORS.sandThin} stopOpacity="0.16" />
            </radialGradient>
          </defs>

          {/* Outer wooden sandbox frame */}
          <rect x={-160} y={-140} width={width + 320} height={height + 280} rx={12} fill={SAND_COLORS.woodFrame} stroke={SAND_COLORS.sandRidge} strokeWidth={10} />
          <rect x={-48} y={-44} width={width + 96} height={height + 88} rx={6} fill={SAND_COLORS.woodBezel} stroke={SAND_COLORS.sandRidge} strokeWidth={6} />

          {/* Backlit frosted glass + sand thickness bed */}
          <rect x={0} y={0} width={width} height={height} fill="url(#sand-backlight-glow)" />
          <rect x={0} y={0} width={width} height={height} fill="url(#sand-center-warmth)" />

          {/* Organic sand-thickness dunes ensuring warm backlit texture from frame 1 */}
          <ellipse cx={420 * sx} cy={310 * sy} rx={480 * sx} ry={250 * sy} fill={SAND_COLORS.sandThick} opacity={0.42} />
          <ellipse cx={1480 * sx} cy={690 * sy} rx={520 * sx} ry={270 * sy} fill={SAND_COLORS.sandThick} opacity={0.40} />
          <ellipse cx={960 * sx} cy={470 * sy} rx={560 * sx} ry={290 * sy} fill={SAND_COLORS.sandThin} opacity={0.28} />

          {/* Static world-space sand grain */}
          <rect x={0} y={0} width={width} height={height} fill="url(#sand-grain-pattern)" />

          {children}
        </svg>
      </div>
    </div>
  );
};
