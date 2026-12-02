import {useLayoutEffect, type ReactNode} from 'react';
import {useThree} from '@react-three/fiber';
import {PerspectiveCamera, Vector3, type Vector3Tuple} from 'three';
import {easeInOutCubic, seg, useFilm} from '../../core';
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
const FOV = 36;

function pose(frame: number, {
  target = [0, 0.26, 0], radius = 10.9, azimuth = 0.52, elevation = 0.48,
  sweep = 0.3, push = 0.7, startFrame = 1, endFrame = 150,
}: AnatomyCamera = {}) {
  const progress = easeInOutCubic(seg(frame, startFrame, endFrame));
  return {target, position: orbitPosition(radius - push * progress, azimuth + sweep * progress, elevation, target)};
}

export function projectAnatomyPoint(point: Vector3Tuple, frame: number, width: number, height: number, view?: AnatomyCamera) {
  const {target, position} = pose(frame, view);
  const camera = new PerspectiveCamera(FOV, width / height, 0.1, 80);
  camera.position.set(...position);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  const projected = new Vector3(...point).project(camera);
  return [(projected.x + 1) * width / 2, (1 - projected.y) * height / 2] as const;
}

function BenchCamera({position, target}: ReturnType<typeof pose>) {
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

export function AnatomyThreeStage({children, camera}: {children?: ReactNode; camera?: AnatomyCamera}) {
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
        <BenchCamera {...pose(frame, camera)} />
        <hemisphereLight args={['#dceaff', '#283342', 1.12]} />
        <directionalLight position={[-4, 7, 4]} color="#fff2df" intensity={2.7} />
        <directionalLight position={[3, 2, -5]} color="#80c6ff" intensity={2.1} />
        <directionalLight position={[0, 1, 6]} color="#cdddf4" intensity={0.66} />
        <gridHelper args={[22, 44, ANATOMY.gridAxis, ANATOMY.grid]} position={[0, -0.63, 0]} />
        {children}
      </DeterministicThreeCanvas>
    </div>
  );
}
