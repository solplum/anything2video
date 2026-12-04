import {useLayoutEffect, type ReactNode} from 'react';
import {useThree} from '@react-three/fiber';
import {PerspectiveCamera, Vector3, type Vector3Tuple} from 'three';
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

const FOV = 36;

function pose(frame: number, {
  target = [0, 0.26, 0], radius = 10.9, azimuth = 0.52, elevation = 0.48,
  sweep = 0.3, push = 0.7, startFrame = 1, endFrame = 150,
}: AnatomyCamera = {}): AnatomyCameraPose {
  const raw = seg(frame, startFrame, endFrame);
  const progress = 0.78 * raw + 0.22 * EASE.standard(raw);
  const driftAz = fbm1(13, frame * 0.025) * 0.015;
  const driftEl = fbm1(59, frame * 0.025) * 0.008;
  return {
    target,
    position: orbitPosition(radius - push * progress, azimuth + sweep * progress + driftAz, elevation + driftEl, target),
  };
}

export function projectAnatomyPosePoint(
  point: Vector3Tuple,
  cameraPose: AnatomyCameraPose,
  width: number,
  height: number,
) {
  const camera = new PerspectiveCamera(FOV, width / height, 0.1, 80);
  camera.position.set(...cameraPose.position);
  camera.lookAt(...cameraPose.target);
  camera.updateMatrixWorld();
  const projected = new Vector3(...point).project(camera);
  return [(projected.x + 1) * width / 2, (1 - projected.y) * height / 2] as const;
}

export function projectAnatomyPoint(point: Vector3Tuple, frame: number, width: number, height: number, view?: AnatomyCamera) {
  return projectAnatomyPosePoint(point, pose(frame, view), width, height);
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

export function AnatomyThreeStage({children, camera, cameraPose}: {
  children?: ReactNode; camera?: AnatomyCamera; cameraPose?: AnatomyCameraPose;
}) {
  const {frame} = useFilm();
  const background = {
    position: 'absolute', inset: 0, overflow: 'hidden',
    background: `radial-gradient(ellipse at 46% 37%, ${ANATOMY.bench} 0%, ${ANATOMY.night} 76%)`,
  } as const;
  if (typeof window === 'undefined' || typeof WebGLRenderingContext === 'undefined') {
    return <div data-anatomy-stage="ssr" style={background}>
      <div aria-hidden style={{position: 'absolute', inset: '55% 14% 17%', border: `1px solid ${ANATOMY.grid}`,
        backgroundImage: `repeating-linear-gradient(0deg, transparent 0 31px, ${ANATOMY.grid} 31px 32px),
          repeating-linear-gradient(90deg, transparent 0 31px, ${ANATOMY.grid} 31px 32px)`}} />
    </div>;
  }

  return (
    <div data-anatomy-stage="webgl" style={background}>
      <DeterministicThreeCanvas camera={{fov: FOV, near: 0.1, far: 80}}>
        <BenchCamera {...(cameraPose ?? pose(frame, camera))} />
        <hemisphereLight args={['#dceaff', '#232e3d', 1.15]} />
        <directionalLight position={[-4, 7.5, 4]} color="#fff2df" intensity={2.95} />
        <directionalLight position={[3.5, 2.2, -5]} color="#7ac4ff" intensity={2.35} />
        <directionalLight position={[0, 1.2, 6]} color="#cdddf4" intensity={0.72} />
        <gridHelper args={[22, 44, ANATOMY.gridAxis, ANATOMY.grid]} position={[0, -0.63, 0]} />
        {children}
      </DeterministicThreeCanvas>
    </div>
  );
}
