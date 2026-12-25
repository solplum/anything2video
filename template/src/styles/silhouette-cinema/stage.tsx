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
  readonly children?: React.ReactNode;
}

export const SilhouetteStage: React.FC<SilhouetteStageProps> = ({
  acts = [{frame: 1, mood: 'dusk-amber'}],
  horizonY = 0.68,
  panX = 0,
  camera,
  showArmy = true,
  children,
}) => {
  const {frame, width, height} = useFilm();
  const mood = resolveActMood(frame, acts);
  const atmosphere = resolveAtmosphere(frame, acts);
  const projection = projectSky(width, height, horizonY, panX, camera);
  const time = (frame - 1) / 30;
  const lighting = {...atmosphere, sunX: projection.actorLightX, rim: mood.rimLight};

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', isolation: 'isolate', backgroundColor: mood.bgTop}}>
      <AtmosphereCanvas {...atmosphere} {...{width, height, projection, mood, time}} />
      <svg
        width={width}
        height={height}
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        style={{position: 'absolute', inset: 0, display: 'block'}}
      >
        <g data-stage-fit="landscape">
          <g transform={camera ? svgCameraTransform(camera, 1920, 1080) : undefined}>
            <Landscape {...{mood, time, camera, panX, showArmy, camW: 1920}} density={atmosphere.optics.fog} />
            <g transform={`translate(${camera ? 0 : panX}, 0)`}>
              <Foreground mood={mood} />
              <Lighting.Provider value={lighting}>{children}</Lighting.Provider>
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
