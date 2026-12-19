import {useLayoutEffect, type ReactNode} from 'react';
import {useThree} from '@react-three/fiber';
import {Img, OffthreadVideo, staticFile} from 'remotion';
import type {OrthographicCamera, Vector3Tuple} from 'three';
import {EASE, fbm1, seg, useFilm} from '../../core';
import {DeterministicThreeCanvas, orbitPosition} from '../../core/three';
import {FloatingDust} from './atmosphere';
import {StudioLights} from './lighting';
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
      <DeterministicThreeCanvas shadows="percentage" orthographic camera={{near: 0.1, far: 90}}>
        <MiniatureCamera {...{position, target, zoom}} />
        <StudioLights />
        <FloatingDust frame={frame} />
        {props.children}
      </DeterministicThreeCanvas>
      {props.focus !== false && <TiltShiftFocusBand {...props.focus} />}
    </div>
  );
}
