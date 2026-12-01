import React from 'react';
import {cameraCssTransform, type CameraState} from '../../core';
import {SAND_COLORS} from './palette';

export const SandLightboxStage: React.FC<{
  cam: CameraState;
  children: React.ReactNode;
}> = ({cam, children}) => {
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
          width: 1920,
          height: 1080,
          transformOrigin: '0 0',
          transform: cameraCssTransform(cam, 1920, 1080),
        }}
      >
        <svg
          width={2400}
          height={1500}
          viewBox="-240 -210 2400 1500"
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
          <rect x={-160} y={-140} width={2240} height={1360} rx={12} fill={SAND_COLORS.woodFrame} stroke={SAND_COLORS.sandRidge} strokeWidth={10} />
          <rect x={-48} y={-44} width={2016} height={1168} rx={6} fill={SAND_COLORS.woodBezel} stroke={SAND_COLORS.sandRidge} strokeWidth={6} />

          {/* Backlit frosted glass + sand thickness bed */}
          <rect x={0} y={0} width={1920} height={1080} fill="url(#sand-backlight-glow)" />
          <rect x={0} y={0} width={1920} height={1080} fill="url(#sand-center-warmth)" />

          {/* Organic sand-thickness dunes ensuring warm backlit texture from frame 1 */}
          <ellipse cx={420} cy={310} rx={480} ry={250} fill={SAND_COLORS.sandThick} opacity={0.42} />
          <ellipse cx={1480} cy={690} rx={520} ry={270} fill={SAND_COLORS.sandThick} opacity={0.40} />
          <ellipse cx={960} cy={470} rx={560} ry={290} fill={SAND_COLORS.sandThin} opacity={0.28} />

          {/* Static world-space sand grain */}
          <rect x={0} y={0} width={1920} height={1080} fill="url(#sand-grain-pattern)" />

          {children}
        </svg>
      </div>
    </div>
  );
};
