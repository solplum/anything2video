import React, {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {clamp01, useFilm, type CameraState} from '../../core';
import {DeterministicThreeCanvas, orbitPosition} from '../../core/three';
import type {PopUpLightPreset} from './palette';
import {MacroFocus} from './studio/MacroFocus';
import {StudioLights} from './studio/StudioLights';
import {TUNABLES} from './tunables';

const {lens, studio} = TUNABLES;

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
  center = lens.center,
  halfWidth = lens.halfWidth,
  blurPx = lens.blurPx,
  vignetteStrength = lens.vignetteStrength,
}) => {
  const top = clamp01(center - halfWidth) * 100;
  const bottom = clamp01(center + halfWidth) * 100;
  const edge = Math.min(0.12, Math.max(0, blurPx * 0.023));
  const shade = `rgba(40, 27, 34, ${edge})`;
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: [
          `radial-gradient(ellipse at 50% ${center * 100}%, transparent 48%, rgba(34, 20, 22, ${vignetteStrength}) 100%)`,
          `linear-gradient(to bottom, ${shade}, transparent ${top}%, transparent ${bottom}%, ${shade})`,
        ].join(', '),
      }}
    />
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
  distance = lens.distance,
  zoom,
  target,
  camera,
  lightPreset = 'golden-hour',
  focusBand,
  children,
}) => {
  const {frame, width, height} = useFilm();
  const light = studio.presets[lightPreset];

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
      <DeterministicThreeCanvas shadows="percentage" camera={lens.camera}>
        <PopUpMacroCamera
          azimuth={autoAz}
          elevation={autoEl}
          distance={distance}
          zoom={autoZoom}
          target={resolvedTarget}
          rollDeg={rollDeg}
        />
        <StudioLights preset={lightPreset} />
        {children}
        {focusBand !== false && (focusBand?.blurPx ?? lens.blurPx) > 0 && (
          <MacroFocus {...focusBand} distance={distance} />
        )}
      </DeterministicThreeCanvas>
      {focusBand !== false && <MacroTiltShiftLens {...focusBand} />}
    </div>
  );
};
