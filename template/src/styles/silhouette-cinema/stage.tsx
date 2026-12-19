import React from 'react';
import {resolveActMood, svgCameraTransform, useFilm, type ActPaletteKey, type CameraState} from '../../core';
import {AtmosphereCanvas} from './atmosphere/AtmosphereCanvas';
import {projectSky} from './atmosphere/projection';
import {Lighting, resolveAtmosphere} from './lighting';
import {Landscape} from './stage/landscape';
import {Foreground} from './stage/foreground';

export interface SilhouetteStageProps {
  readonly acts?: readonly ActPaletteKey[];
  readonly horizonY?: number;
  readonly panX?: number;
  readonly camera?: CameraState;
  readonly showArmy?: boolean;
  readonly nativeCoords?: boolean;
  readonly children?: React.ReactNode;
}

export const SilhouetteStage: React.FC<SilhouetteStageProps> = ({
  acts = [{frame: 1, mood: 'dusk-amber'}],
  horizonY = 0.68,
  panX = 0,
  camera,
  showArmy = true,
  nativeCoords = false,
  children,
}) => {
  const {frame, width, height} = useFilm();
  const portrait = height > width;
  const usePortraitSlot = portrait && !nativeCoords;
  const camW = portrait && nativeCoords ? 1080 : 1920;
  const camH = portrait && nativeCoords ? 1920 : 1080;
  const mood = resolveActMood(frame, acts);
  const atmosphere = resolveAtmosphere(frame, acts);
  const projection = projectSky(width, height, usePortraitSlot, horizonY, panX, camera);
  const time = (frame - 1) / 30;
  const lighting = {...atmosphere, sunX: projection.actorLightX, rim: mood.rimLight};

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', isolation: 'isolate', backgroundColor: mood.bgTop}}>
      <AtmosphereCanvas {...atmosphere} {...{width, height, projection, mood, time}} />
      <svg
        width={width}
        height={height}
        viewBox={portrait ? '0 0 1080 1920' : '0 0 1920 1080'}
        preserveAspectRatio="xMidYMid slice"
        style={{position: 'absolute', inset: 0, display: 'block'}}
      >
        <g
          data-stage-fit={usePortraitSlot ? 'portrait-fit' : portrait ? 'portrait-native' : 'landscape'}
          transform={usePortraitSlot ? 'translate(0, 520) scale(0.5625)' : undefined}
        >
          <g transform={camera ? svgCameraTransform(camera, camW, camH) : undefined}>
            <Landscape {...{mood, time, camera, panX, showArmy, camW}} density={atmosphere.optics.fog} />
            <g transform={`translate(${camera ? 0 : panX}, 0)`}>
              <Foreground mood={mood} portrait={portrait} />
              <Lighting.Provider value={lighting}>{children}</Lighting.Provider>
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
