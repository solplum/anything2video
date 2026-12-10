import {useLayoutEffect, type ReactNode} from 'react';
import {useThree} from '@react-three/fiber';
import {staticFile} from 'remotion';
import {
  ACESFilmicToneMapping,
  BackSide,
  Color,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  Vector3,
  type Vector3Tuple,
} from 'three';
import {EASE, fbm1, seg, useFilm, usePreloadTexture} from '../../core';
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
  const aspectScale = portrait ? 1.42 : 1;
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
  const camera = new PerspectiveCamera(FOV, width / height, 0.1, 80);
  camera.position.set(...cameraPose.position);
  camera.lookAt(...cameraPose.target);
  camera.updateMatrixWorld();
  const projected = new Vector3(...point).project(camera);
  return [(projected.x + 1) * width / 2, (1 - projected.y) * height / 2] as const;
}

export function projectAnatomyPoint(point: Vector3Tuple, frame: number, width: number, height: number, view?: AnatomyCamera) {
  return projectAnatomyPosePoint(point, pose(frame, view, height > width), width, height);
}

function StudioEnvironment() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    const prevToneMapping = gl.toneMapping;
    const prevExposure = gl.toneMappingExposure;
    gl.toneMapping = ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.18;

    const envScene = new Scene();
    const disposables: Array<{dispose: () => void}> = [];

    const domeGeo = new SphereGeometry(24, 24, 16);
    const domeMat = new MeshBasicMaterial({color: new Color('#162336'), side: BackSide});
    disposables.push(domeGeo, domeMat);
    envScene.add(new Mesh(domeGeo, domeMat));

    const softboxes: Array<{
      pos: Vector3Tuple;
      look: Vector3Tuple;
      size: [number, number];
      color: string;
    }> = [
      {pos: [-7, 9, 6], look: [0, 0, 0], size: [11, 7], color: '#fff4e0'},
      {pos: [8, 5.5, 4], look: [0, 0, 0], size: [9, 6], color: '#e6f2ff'},
      {pos: [0, 11, -1], look: [0, 0, 0], size: [12, 12], color: '#ffffff'},
      {pos: [5, 2.5, -8], look: [0, 0, 0], size: [10, 4.5], color: '#7dd3fc'},
      {pos: [-6, 1.8, -6], look: [0, 0, 0], size: [7, 4], color: '#ffd99e'},
      {pos: [0, -8, 0], look: [0, 0, 0], size: [16, 16], color: '#1b293b'},
    ];

    for (const box of softboxes) {
      const geo = new PlaneGeometry(box.size[0], box.size[1]);
      const mat = new MeshBasicMaterial({color: new Color(box.color)});
      const mesh = new Mesh(geo, mat);
      mesh.position.set(...box.pos);
      mesh.lookAt(...box.look);
      envScene.add(mesh);
      disposables.push(geo, mat);
    }

    const pmrem = new PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const rt = pmrem.fromScene(envScene, 0.04);
    const prevEnv = scene.environment;
    scene.environment = rt.texture;
    invalidate();

    return () => {
      scene.environment = prevEnv;
      gl.toneMapping = prevToneMapping;
      gl.toneMappingExposure = prevExposure;
      rt.dispose();
      pmrem.dispose();
      for (const item of disposables) item.dispose();
    };
  }, [gl, scene, invalidate]);

  return null;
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
  usePreloadTexture('textures/dust.png');
  const {frame, width, height, safeBottom} = useFilm();
  const portrait = height > width;
  const resolvedPose = cameraPose ?? pose(frame, camera, portrait);
  const background = {
    position: 'absolute',
    inset: 0,
    overflow: 'hidden',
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
      <DeterministicThreeCanvas camera={{fov: FOV, near: 0.1, far: 80}}>
        <StudioEnvironment />
        <BenchCamera {...resolvedPose} />
        <hemisphereLight args={['#e8f1ff', '#16202e', 0.95]} />
        <directionalLight position={[-5, 8.5, 4.5]} color="#fff5e4" intensity={2.6} />
        <directionalLight position={[4.5, 2.8, -5.5]} color="#7dd3fc" intensity={2.1} />
        <directionalLight position={[0, 2.2, 6.5]} color="#d7e6f9" intensity={0.75} />
        <gridHelper args={[24, 48, ANATOMY.gridAxis, ANATOMY.grid]} position={[0, -0.63, 0]} />
        {children}
      </DeterministicThreeCanvas>

      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          backgroundImage: `url("${staticFile('textures/dust.png')}")`,
          backgroundSize: '440px 440px',
          opacity: 0.08,
          mixBlendMode: 'screen',
        }}
      />

      <svg
        width={width}
        height={safeBottom}
        viewBox={`0 0 ${width} ${safeBottom}`}
        aria-hidden="true"
        style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}
      >
        <g stroke={ANATOMY.cyan} strokeWidth={1.6} opacity={0.34} fill="none">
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
