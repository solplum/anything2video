import React from 'react';
import {
  FONT_MONO,
  cameraCssTransform,
  seg,
  easeOutCubic,
  easeOutExpo,
  useFilm,
  type CameraState,
} from '../../../core';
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
  cam,
  worldWidth,
  worldHeight,
  headerLeft = 'VT-CRT // P1 PHOSPHOR',
  headerRight = '60Hz SYNC LOCK',
  powerOffStart,
  children,
}) => {
  const {frame, timeline, width = 1920, height = 1080, safeBottom = 910} = useFilm();
  const camera = cam ?? {cx: width / 2, cy: height / 2, zoom: 1};
  const totalFrames = timeline.totalFrames;
  const screenTop = 18;
  const screenBottom = safeBottom - 10;
  const bandH = screenBottom - screenTop + 120;
  const sweepY = ((frame * 7.5) % bandH) - 100;
  const sweepY2 = (((frame * 4.2) + 340) % bandH) - 100;
  const gridGlow = 0.035 + 0.015 * Math.sin(frame * 0.14);

  // Classic CRT collapse: leave one dim dot on the final authored frame
  let scaleX = 1;
  let scaleY = 1;
  let beamFlash = 0;
  let coreDotOpacity = 0;
  let offCollapse = false;

  if (powerOffStart !== undefined && frame >= powerOffStart) {
    offCollapse = true;
    const p = seg(frame, powerOffStart, totalFrames - 2);
    if (p < 0.52) {
      const yp = easeOutExpo(p / 0.52);
      scaleY = Math.max(0.014, 1 - 0.986 * yp);
      beamFlash = yp * 0.85;
    } else {
      const xp = easeOutCubic((p - 0.52) / 0.48);
      scaleY = 0.014;
      scaleX = Math.max(0.018, 1 - 0.982 * xp);
      beamFlash = Math.max(0, 0.95 - xp * 0.55);
      coreDotOpacity = frame < totalFrames ? 0.96 : 0.15;
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        isolation: 'isolate',
        backgroundColor: CRT_COLORS.casing,
        overflow: 'hidden',
      }}
    >
      {/* Inner curved CRT glass area */}
      <div
        style={{
          position: 'absolute',
          left: 24,
          top: screenTop,
          right: 24,
          bottom: height - screenBottom,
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
            left: -27,
            top: -screenTop - 3,
            width: worldWidth ?? width,
            height: worldHeight ?? height,
            transformOrigin: '0 0',
            transform: cameraCssTransform(camera, width, height),
          }}
        >
          {/* Subtle world coordinate bezel header inside monitor */}
          <div
            style={{
              position: 'absolute',
              left: 112,
              top: 26,
              right: 112,
              display: 'flex',
              justifyContent: 'space-between',
              fontFamily: FONT_MONO,
              fontSize: 19,
              letterSpacing: '0.12em',
              color: CRT_COLORS.phosphorMid,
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

        {/* Moving primary + secondary phosphor raster refresh bands */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: sweepY,
            height: 110,
            background: `linear-gradient(180deg, transparent 0%, rgba(125, 255, 138, ${(gridGlow + 0.025).toFixed(3)}) 50%, transparent 100%)`,
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: sweepY2,
            height: 64,
            background: `linear-gradient(180deg, transparent 0%, rgba(220, 255, 226, ${gridGlow.toFixed(3)}) 50%, transparent 100%)`,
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
            top: (screenTop + screenBottom) / 2,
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
