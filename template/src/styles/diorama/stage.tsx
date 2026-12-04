import {useLayoutEffect, type ReactNode} from 'react';
import {useThree} from '@react-three/fiber';
import {Img, OffthreadVideo, staticFile} from 'remotion';
import {DataTexture, RGBAFormat, type OrthographicCamera, type Vector3Tuple} from 'three';
import {EASE, fbm1, seg, useFilm} from '../../core';
import {DeterministicThreeCanvas, orbitPosition} from '../../core/three';
import {DIORAMA} from './palette';
import {TiltShiftFocusBand, type FocusBandProps} from './typography';

export interface DioramaCamera {
  target?: Vector3Tuple; azimuth?: number; elevation?: number; sweep?: number;
  rise?: number; viewWidth?: number; startFrame?: number; endFrame?: number;
}

function MiniatureCamera({position, target, zoom}: {position: Vector3Tuple; target: Vector3Tuple; zoom: number}) {
  const camera = useThree((state) => state.camera) as OrthographicCamera;
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    camera.position.set(...position);
    camera.lookAt(...target);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    invalidate();
  }, [camera, invalidate, position, target, zoom]);
  return null;
}

const shadowSize = 64;
const rgba = new Uint8Array(shadowSize * shadowSize * 4);
for (let y = 0; y < shadowSize; y++) {
  for (let x = 0; x < shadowSize; x++) {
    const r = Math.hypot((x + 0.5) / shadowSize * 2 - 1, (y + 0.5) / shadowSize * 2 - 1);
    const alpha = Math.max(0, 1 - r * r) ** 3;
    rgba.set([255, 255, 255, Math.round(255 * alpha)], (y * shadowSize + x) * 4);
  }
}
const contactShadow = new DataTexture(rgba, shadowSize, shadowSize, RGBAFormat);
contactShadow.needsUpdate = true;

function StudioTable() {
  return <>
    <mesh position={[0, -0.94, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[60, 60]} />
      <meshStandardMaterial color={DIORAMA.cyclorama} roughness={0.96} />
    </mesh>
    <mesh position={[0, -0.936, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[13.6, 10.6]} />
      <meshBasicMaterial color={DIORAMA.shadow} map={contactShadow} transparent opacity={0.34} depthWrite={false} />
    </mesh>
  </>;
}

export type DioramaEngine = 'three' | 'blender';
export interface PlateSelection {engine: DioramaEngine; assetId: string}

export function BlenderPlateLayer({engine, assetId}: PlateSelection) {
  const {assetsManifest} = useFilm();
  if (engine !== 'blender') return null;
  const asset = assetsManifest?.assets.find(({id}) => id === assetId);
  if (!asset?.publicPath || (asset.kind !== 'image' && asset.kind !== 'video')) {
    throw new Error(`Blender plate "${assetId}" must be a staged image or video with a publicPath`);
  }
  const src = staticFile(asset.publicPath);
  const style = {position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'} as const;
  return asset.kind === 'video' ? <OffthreadVideo src={src} muted style={style} /> : <Img src={src} style={style} />;
}

export interface DioramaCameraPose {
  position: Vector3Tuple;
  target: Vector3Tuple;
  zoom: number;
}

type StageProps = {children?: ReactNode; camera?: DioramaCamera; cameraPose?: DioramaCameraPose; focus?: FocusBandProps | false} &
  ({engine?: 'three'} | {engine: 'blender'; assetId: string});

export function DioramaThreeStage(props: StageProps) {
  const {frame, width, height} = useFilm();
  const background = {
    position: 'absolute', inset: 0, overflow: 'hidden',
    background: `radial-gradient(ellipse at 42% 30%, ${DIORAMA.cream}, ${DIORAMA.cyclorama} 76%)`,
  } as const;
  if (props.engine === 'blender') {
    return <div data-diorama-stage="blender" style={background}>
      <BlenderPlateLayer engine="blender" assetId={props.assetId} />
      {props.focus && <TiltShiftFocusBand {...props.focus} />}
    </div>;
  }
  if (typeof window === 'undefined' || typeof WebGLRenderingContext === 'undefined') {
    return <div data-diorama-stage="ssr" style={background}>
      <div aria-hidden style={{position: 'absolute', inset: '47% 24% 22%', borderRadius: 24,
        background: DIORAMA.sand, boxShadow: `0 14px 0 ${DIORAMA.mortar}, 0 28px 38px #74604e44`}} />
    </div>;
  }
  let position: Vector3Tuple;
  let target: Vector3Tuple;
  let zoom: number;
  if (props.cameraPose) {
    position = props.cameraPose.position;
    target = props.cameraPose.target;
    zoom = props.cameraPose.zoom;
  } else {
    const {
      target: camTarget = [0, 0.08, 0], azimuth = 0.35, elevation = 0.66, sweep = 0.15, rise = 0.08,
      viewWidth = 12.1, startFrame = 1, endFrame = 150,
    } = props.camera ?? {};
    const raw = seg(frame, startFrame, endFrame);
    const p = 0.78 * raw + 0.22 * EASE.standard(raw);
    const driftAz = fbm1(11, frame * 0.025) * 0.014;
    const driftEl = fbm1(73, frame * 0.025) * 0.008;
    target = camTarget;
    position = orbitPosition(14, azimuth + sweep * p + driftAz, elevation + rise * p + driftEl, target);
    zoom = Math.min(width / viewWidth, height / (viewWidth * 0.63));
  }

  return (
    <div data-diorama-stage="webgl" style={background}>
      <DeterministicThreeCanvas orthographic camera={{near: 0.1, far: 90}}>
        <MiniatureCamera {...{position, target, zoom}} />
        <hemisphereLight args={['#fff5dc', '#ae9580', 1.78]} />
        <directionalLight position={[-4, 8, 3]} intensity={1.88} color="#fff0d7" />
        <directionalLight position={[5, 6, -3]} intensity={0.75} color="#fffaf2" />
        <StudioTable />
        {props.children}
      </DeterministicThreeCanvas>
      {props.focus !== false && <TiltShiftFocusBand {...props.focus} />}
    </div>
  );
}
