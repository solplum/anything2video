import React from 'react';
import {
  FONT_MONO,
  cameraCssTransform,
  clamp01,
  easeOutCubic,
  easeOutExpo,
  useFilm,
  type CameraState,
} from '../../core';
import {CRT_COLORS} from './palette';

export const CrtMonitorStage: React.FC<{
  cam?: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  headerLeft?: string;
  headerRight?: string;
  powerOffStart?: number;
  children: React.ReactNode;
}> = ({
  cam = {cx: 960, cy: 540, zoom: 1},
  worldWidth = 1920,
  worldHeight = 1080,
  headerLeft = 'VT-CRT // P1 PHOSPHOR',
  headerRight = '60Hz SYNC LOCK',
  powerOffStart,
  children,
}) => {
  const {frame, timeline} = useFilm();
  const totalFrames = timeline.totalFrames;
  const sweepY = ((frame * 7) % 1160) - 80;

  // Classic CRT collapse: keep luminous core alive through totalFrames - 3 so black tail < 0.35s
  let scaleX = 1;
  let scaleY = 1;
  let beamFlash = 0;
  let coreDotOpacity = 0;
  let offCollapse = false;

  if (powerOffStart !== undefined && frame >= powerOffStart) {
    offCollapse = true;
    const span = Math.max(8, totalFrames - powerOffStart - 2);
    const p = clamp01((frame - powerOffStart) / span);
    if (p < 0.52) {
      const yp = easeOutExpo(p / 0.52);
      scaleY = Math.max(0.014, 1 - 0.986 * yp);
      beamFlash = yp * 0.85;
    } else {
      const xp = easeOutCubic((p - 0.52) / 0.48);
      scaleY = 0.014;
      scaleX = Math.max(0.018, 1 - 0.982 * xp);
      beamFlash = Math.max(0, 0.95 - xp * 0.55);
      coreDotOpacity = frame <= totalFrames - 2 ? 0.96 : 0.15;
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: CRT_COLORS.casing,
        overflow: 'hidden',
      }}
    >
      {/* Inner curved CRT glass area */}
      <div
        style={{
          position: 'absolute',
          left: 24,
          top: 18,
          right: 24,
          bottom: 18,
          borderRadius: 24,
          backgroundColor: CRT_COLORS.screen,
          backgroundImage: `radial-gradient(ellipse 76% 68% at 50% 45%, #082012 0%, ${CRT_COLORS.screen} 76%, #020805 100%)`,
          border: `3px solid ${CRT_COLORS.phosphorDim}`,
          boxShadow: 'inset 0 0 65px rgba(0, 0, 0, 0.88)',
          overflow: 'hidden',
          transform: offCollapse ? `scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})` : undefined,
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
          {/* Subtle world coordinate bezel header inside monitor */}
          <div
            style={{
              position: 'absolute',
              left: 56,
              top: 26,
              right: 56,
              display: 'flex',
              justifyContent: 'space-between',
              fontFamily: FONT_MONO,
              fontSize: 19,
              letterSpacing: '0.12em',
              color: CRT_COLORS.phosphorDim,
              borderBottom: `1px solid ${CRT_COLORS.phosphorDim}66`,
              paddingBottom: 8,
              pointerEvents: 'none',
            }}
          >
            <span>{headerLeft}</span>
            <span>{headerRight}</span>
          </div>

          {children}
        </div>

        {/* Moving subtle phosphor raster refresh band */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: sweepY,
            height: 90,
            background: 'linear-gradient(180deg, transparent 0%, rgba(125, 255, 138, 0.045) 50%, transparent 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Crisp 4px horizontal CRT scanline mask */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'repeating-linear-gradient(180deg, rgba(0, 0, 0, 0) 0px, rgba(0, 0, 0, 0) 2px, rgba(0, 0, 0, 0.22) 2px, rgba(0, 0, 0, 0.22) 4px)',
            opacity: 0.62,
            pointerEvents: 'none',
          }}
        />

        {/* Curved CRT corner vignette */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(ellipse at 50% 48%, transparent 62%, rgba(2, 6, 4, 0.68) 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Collapsing electron beam flash line */}
        {beamFlash > 0.02 ? (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: '50%',
              height: 16,
              marginTop: -8,
              background: CRT_COLORS.phosphorBright,
              opacity: beamFlash,
              boxShadow: `0 0 28px ${CRT_COLORS.phosphor}`,
            }}
          />
        ) : null}
      </div>

      {/* Central phosphor shutdown afterglow dot */}
      {coreDotOpacity > 0.02 ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 24,
            height: 24,
            marginLeft: -12,
            marginTop: -12,
            borderRadius: '50%',
            backgroundColor: '#ffffff',
            opacity: coreDotOpacity,
            boxShadow: `0 0 28px 8px ${CRT_COLORS.phosphor}`,
          }}
        />
      ) : null}
    </div>
  );
};
