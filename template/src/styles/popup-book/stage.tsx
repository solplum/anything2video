import React, {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {clamp01, useFilm, type CameraState} from '../../core';
import {DeterministicThreeCanvas, orbitPosition} from '../../core/three';
import {POPUP_LIGHT_PRESETS, type PopUpLightPreset} from './palette';

function PopUpMacroCamera({
  azimuth,
  elevation,
  distance,
  zoom,
  target,
  rollDeg = 0,
}: {
  azimuth: number;
  elevation: number;
  distance: number;
  zoom: number;
  target: readonly [number, number, number];
  rollDeg?: number;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const invalidate = useThree((s) => s.invalidate);
  const pos = orbitPosition(distance, azimuth, elevation, target);
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.up.set(0, 1, 0);
    camera.lookAt(...target);
    if (rollDeg !== 0) {
      camera.rotateZ((rollDeg * Math.PI) / 180);
    }
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    invalidate();
  }, [camera, invalidate, pos, target, zoom, rollDeg]);
  return null;
}

export interface PopUpFocusBandOptions {
  readonly center?: number;
  readonly halfWidth?: number;
  readonly blurPx?: number;
  readonly vignetteStrength?: number;
}

export const MacroTiltShiftLens: React.FC<PopUpFocusBandOptions> = ({
  center = 0.5,
  halfWidth = 0.25,
  blurPx = 3.2,
  vignetteStrength = 0.34,
}) => {
  const topPct = (clamp01(center - halfWidth) * 100).toFixed(1);
  const botPct = (clamp01(center + halfWidth) * 100).toFixed(1);
  const topFeather = (clamp01(center - halfWidth * 1.45) * 100).toFixed(1);
  const botFeather = (clamp01(center + halfWidth * 1.45) * 100).toFixed(1);
  const softAlpha = Math.min(0.45, Math.max(0.08, blurPx * 0.085)).toFixed(2);
  const softEdge = Math.min(0.28, Math.max(0.04, blurPx * 0.045)).toFixed(2);
  const focusBandOverlay = `linear-gradient(to bottom, rgba(36,22,12,${softAlpha}) 0%, rgba(36,22,12,${softEdge}) ${topFeather}%, rgba(36,22,12,0) ${topPct}%, rgba(36,22,12,0) ${botPct}%, rgba(36,22,12,${softEdge}) ${botFeather}%, rgba(36,22,12,${softAlpha}) 100%)`;

  return (
    <div aria-hidden style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {blurPx > 0.1 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: focusBandOverlay,
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse at 50% 48%, transparent 56%, rgba(28, 17, 10, ${vignetteStrength.toFixed(2)}) 100%)`,
        }}
      />
    </div>
  );
};

export interface PopUpBookStageProps {
  readonly azimuth?: number;
  readonly elevation?: number;
  readonly distance?: number;
  readonly zoom?: number;
  readonly target?: readonly [number, number, number];
  readonly camera?: CameraState;
  readonly lightPreset?: PopUpLightPreset;
  readonly focusBand?: PopUpFocusBandOptions | false;
  readonly children?: React.ReactNode;
}

export const PopUpBookStage: React.FC<PopUpBookStageProps> = ({
  azimuth,
  elevation,
  distance = 22.5,
  zoom,
  target,
  camera,
  lightPreset = 'golden-hour',
  focusBand,
  children,
}) => {
  const {frame, width, height} = useFilm();
  const light = POPUP_LIGHT_PRESETS[lightPreset];

  const autoAz =
    azimuth ??
    (camera ? 0.12 + ((camera.cx - 960) / 960) * 0.42 : 0.14 + Math.sin(frame * 0.022) * 0.12);
  const autoEl =
    elevation ??
    (camera ? 0.61 + ((540 - camera.cy) / 540) * 0.12 : 0.62 + Math.cos(frame * 0.018) * 0.04);
  const portraitScale = width < height ? 0.64 : 1.0;
  const autoZoom = zoom ?? (camera ? camera.zoom * portraitScale : portraitScale);
  const resolvedTarget: readonly [number, number, number] =
    target ?? (camera ? [(camera.cx - 960) / 170, 0.08 - (camera.cy - 540) / 180, 0] : [0, 0.1, 0]);
  const rollDeg = camera?.rot ?? 0;

  const backdropStyle: React.CSSProperties = {
    position: 'relative',
    width,
    height,
    overflow: 'hidden',
    background: `linear-gradient(180deg, ${light.skyTop} 0%, ${light.skyBottom} 68%, ${light.haze} 100%)`,
  };

  if (typeof window === 'undefined') {
    return <div data-popup-book-stage="ssr" style={backdropStyle} />;
  }
  if (typeof WebGLRenderingContext === 'undefined') {
    throw new Error('PopUpBookStage requires WebGLRenderingContext in browser renders');
  }

  return (
    <div data-popup-book-stage="webgl" style={backdropStyle}>
      <DeterministicThreeCanvas
        shadows
        camera={{fov: 26, near: 0.5, far: 120}}
      >
        <PopUpMacroCamera
          azimuth={autoAz}
          elevation={autoEl}
          distance={distance}
          zoom={autoZoom}
          target={resolvedTarget}
          rollDeg={rollDeg}
        />
        <hemisphereLight args={[light.hemiSky, light.hemiGround, light.hemiIntensity]} />
        <directionalLight
          position={[-9.5, 11.5, 7.5]}
          intensity={light.keyIntensity}
          color={light.key}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-15}
          shadow-camera-right={15}
          shadow-camera-top={13}
          shadow-camera-bottom={-13}
          shadow-camera-near={1}
          shadow-camera-far={42}
          shadow-bias={-0.0005}
          shadow-normalBias={0.025}
          shadow-radius={3.5}
        />
        <directionalLight position={[7, 5.5, 10]} intensity={light.fillIntensity} color={light.fill} />
        {children}
      </DeterministicThreeCanvas>
      {focusBand !== false && <MacroTiltShiftLens {...focusBand} />}
    </div>
  );
};
