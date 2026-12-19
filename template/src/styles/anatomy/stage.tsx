import {useLayoutEffect, type ReactNode} from 'react';
import {useThree} from '@react-three/fiber';
import {PerspectiveCamera, Vector3, type Vector3Tuple} from 'three';
import {SurfaceResources} from './materials/Surfaces';
import {InspectionBench} from './stage/InspectionBench';
import {Studio, Vignette} from './stage/Studio';
import {TUNABLES} from './tunables';
import {EASE, fbm1, seg, useFilm} from '../../core';
import {DeterministicThreeCanvas, orbitPosition} from '../../core/three';
import {ANATOMY} from './palette';

export interface AnatomyCamera {
  target?: Vector3Tuple;
  radius?: number;
  azimuth?: number;
  elevation?: number;
  sweep?: number;
  push?: number;
  startFrame?: number;
  endFrame?: number;
}
export interface AnatomyCameraPose {
  target: Vector3Tuple;
  position: Vector3Tuple;
}

const {portraitScale, ...lens} = TUNABLES.camera;

export function pose(
  frame: number,
  {
    target = [0, 0.26, 0],
    radius = 10.9,
    azimuth = 0.52,
    elevation = 0.48,
    sweep = 0.3,
    push = 0.7,
    startFrame = 1,
    endFrame = 150,
  }: AnatomyCamera = {},
  portrait = false,
): AnatomyCameraPose {
  const raw = seg(frame, startFrame, endFrame);
  const progress = 0.78 * raw + 0.22 * EASE.standard(raw);
  const driftAz = fbm1(13, frame * 0.025) * 0.015;
  const driftEl = fbm1(59, frame * 0.025) * 0.008;
  const aspectScale = portrait ? portraitScale : 1;
  return {
    target,
    position: orbitPosition(
      (radius - push * progress) * aspectScale,
      azimuth + sweep * progress + driftAz,
      elevation + driftEl,
      target,
    ),
  };
}

export function projectAnatomyPosePoint(
  point: Vector3Tuple,
  cameraPose: AnatomyCameraPose,
  width: number,
  height: number,
) {
  const camera = new PerspectiveCamera(lens.fov, width / height, lens.near, lens.far);
  camera.position.set(...cameraPose.position);
  camera.lookAt(...cameraPose.target);
  camera.updateMatrixWorld();
  const projected = new Vector3(...point).project(camera);
  return [(projected.x + 1) * width / 2, (1 - projected.y) * height / 2] as const;
}

export function projectAnatomyPoint(point: Vector3Tuple, frame: number, width: number, height: number, view?: AnatomyCamera) {
  return projectAnatomyPosePoint(point, pose(frame, view, height > width), width, height);
}

function BenchCamera({position, target}: AnatomyCameraPose) {
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    camera.position.set(...position);
    camera.lookAt(...target);
    camera.updateMatrixWorld();
    invalidate();
  }, [camera, invalidate, position, target]);
  return null;
}

export function AnatomyThreeStage({children, camera, cameraPose, hudSpec}: {
  children?: ReactNode;
  camera?: AnatomyCamera;
  cameraPose?: AnatomyCameraPose;
  hudSpec?: string;
}) {
  const {frame, width, height, safeBottom} = useFilm();
  const portrait = height > width;
  const resolvedPose = cameraPose ?? pose(frame, camera, portrait);
  const background = {
    position: 'absolute',
    inset: 0,
    overflow: 'hidden',
    isolation: 'isolate',
    background: `radial-gradient(ellipse at 48% 38%, ${ANATOMY.bench} 0%, ${ANATOMY.night} 76%)`,
  } as const;

  if (typeof window === 'undefined' || typeof WebGLRenderingContext === 'undefined') {
    return (
      <div data-anatomy-stage="ssr" style={background}>
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: '55% 14% 17%',
            border: `1px solid ${ANATOMY.grid}`,
            backgroundImage: `repeating-linear-gradient(0deg, transparent 0 31px, ${ANATOMY.grid} 31px 32px),
              repeating-linear-gradient(90deg, transparent 0 31px, ${ANATOMY.grid} 31px 32px)`,
          }}
        />
      </div>
    );
  }

  return (
    <div data-anatomy-stage="webgl" style={background}>
      <DeterministicThreeCanvas shadows camera={lens}>
        <Studio />
        <BenchCamera {...resolvedPose} />
        <SurfaceResources>
          <InspectionBench />
          {children}
        </SurfaceResources>
        <Vignette />
      </DeterministicThreeCanvas>

      <svg
        width={width}
        height={safeBottom}
        viewBox={`0 0 ${width} ${safeBottom}`}
        aria-hidden="true"
        style={{position: 'absolute', left: 0, top: 0, isolation: 'isolate', pointerEvents: 'none'}}
      >
        <g stroke={TUNABLES.hud.cyan} strokeWidth={1.6} opacity={0.34} fill="none">
          <polyline points="24,62 24,24 62,24" />
          <polyline points={`${width - 62},24 ${width - 24},24 ${width - 24},62`} />
          <polyline points={`24,${safeBottom - 62} 24,${safeBottom - 24} 62,${safeBottom - 24}`} />
          <polyline points={`${width - 62},${safeBottom - 24} ${width - 24},${safeBottom - 24} ${width - 24},${safeBottom - 62}`} />
        </g>
        <g stroke={ANATOMY.goldChaton} strokeWidth={1.2} opacity={0.28}>
          {Array.from({length: 13}, (_, i) => {
            const x = Math.round(width * 0.22 + (width * 0.56 * i) / 12);
            const h = i % 3 === 0 ? 10 : 5;
            return <line key={i} x1={x} y1={16} x2={x} y2={16 + h} />;
          })}
        </g>
      </svg>

      {hudSpec && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            right: 36,
            top: 26,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: 16,
            letterSpacing: '0.16em',
            color: 'rgba(200, 214, 228, 0.52)',
            pointerEvents: 'none',
          }}
        >
          {hudSpec}
        </div>
      )}
    </div>
  );
}
