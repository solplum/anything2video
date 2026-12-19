import React, {useMemo} from 'react';
import {SPRING, springTo, useFilm} from '../../../core';
import {POPUP_PALETTE, type PopUpLightPreset} from '../palette';
import {type PaintCardContext, type Point2D} from '../paperPrint';
import {CARD_THICKNESS_DEFAULT, buildCardMeshBundle} from './cardMesh';

export function evalPopUpHingeAngle(
  frame: number,
  enterFrame: number,
  restAngle = 0,
  flatAngle = -Math.PI * 0.48
): {readonly angle: number; readonly p: number} {
  if (enterFrame <= 1) {
    return {angle: restAngle, p: 1};
  }
  const p = springTo(frame, enterFrame, 0, 1, SPRING.bouncy);
  return {angle: flatAngle + (restAngle - flatAngle) * p, p};
}

export interface PopUpCardProps {
  readonly pts: ReadonlyArray<Point2D>;
  readonly position?: readonly [number, number, number];
  readonly yaw?: number;
  readonly restAngle?: number;
  readonly enterFrame?: number;
  readonly swayAmp?: number;
  readonly swayPhase?: number;
  readonly thickness?: number;
  readonly baseColor?: string;
  readonly paint?: (p: PaintCardContext) => void;
  readonly seed?: string | number;
  readonly pxPerUnit?: number;
  readonly edgeWidth?: number;
  readonly folds?: ReadonlyArray<'bottom' | 'top' | 'left' | 'right'>;
  readonly backMode?: 'kraft' | 'mirror';
  readonly lightPreset?: PopUpLightPreset;
  readonly holes?: ReadonlyArray<ReadonlyArray<Point2D>>;
}

const bottomFold = ['bottom'] as const;

export const PopUpCard: React.FC<PopUpCardProps> = ({
  pts,
  position = [0, 0, 0],
  yaw = 0,
  restAngle = 0,
  enterFrame = 1,
  swayAmp = 0.012,
  swayPhase = 0,
  thickness = CARD_THICKNESS_DEFAULT,
  baseColor = POPUP_PALETTE.parchment,
  paint,
  seed = 1,
  pxPerUnit = 72,
  edgeWidth = 0.055,
  folds = bottomFold,
  backMode = 'kraft',
  lightPreset = 'golden-hour',
  holes,
}) => {
  const {frame} = useFilm();
  const {angle, p} = evalPopUpHingeAngle(frame, enterFrame, restAngle);
  const sway = swayAmp * Math.min(1, Math.max(0, p)) * Math.sin(frame * 0.055 + swayPhase);
  const bundle = useMemo(
    () =>
      buildCardMeshBundle({
        pts,
        holes,
        thickness,
        baseColor,
        paint,
        seed,
        pxPerUnit,
        edgeWidth,
        folds,
        backMode,
        lightPreset,
      }),
    [pts, holes, thickness, baseColor, paint, seed, pxPerUnit, edgeWidth, folds, backMode, lightPreset]
  );

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, yaw, 0]}>
      <group rotation={[angle - sway, 0, 0]}>
        <mesh
          geometry={bundle.geometry}
          material={bundle.materials}
          castShadow
          receiveShadow
        />
      </group>
    </group>
  );
};

function clipHalfPoints(pts: ReadonlyArray<Point2D>, side: 1 | -1): Point2D[] {
  const out: Point2D[] = [];
  const inside = (p: Point2D) => p[0] * side >= -1e-6;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const ia = inside(a);
    const ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) {
      const denom = a[0] - b[0];
      const t = Math.abs(denom) > 1e-8 ? a[0] / denom : 0;
      out.push([0, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out.length >= 3 ? out : [...pts];
}

export interface PopUpSlottedCrossProps {
  readonly pts: ReadonlyArray<Point2D>;
  readonly position?: readonly [number, number, number];
  readonly yaw?: number;
  readonly crossAngleDeg?: number;
  readonly enterFrame?: number;
  readonly swayAmp?: number;
  readonly swayPhase?: number;
  readonly thickness?: number;
  readonly baseColor?: string;
  readonly paint?: (p: PaintCardContext) => void;
  readonly seed?: string | number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpSlottedCross: React.FC<PopUpSlottedCrossProps> = ({
  pts,
  position = [0, 0, 0],
  yaw = 0,
  crossAngleDeg = 90,
  enterFrame = 1,
  swayAmp = 0.014,
  swayPhase = 0,
  thickness = 0.068,
  baseColor = POPUP_PALETTE.celadon,
  paint,
  seed = 'cross',
  lightPreset = 'golden-hour',
}) => {
  const {frame} = useFilm();
  const {angle, p} = evalPopUpHingeAngle(frame, enterFrame, 0);
  const sway = swayAmp * Math.min(1, Math.max(0, p)) * Math.sin(frame * 0.05 + swayPhase);
  const openProgress = Math.min(1, Math.max(0, (p - 0.1) / 0.72));
  const openSmooth = openProgress * openProgress * (3 - 2 * openProgress);
  const crossRad = ((crossAngleDeg * Math.PI) / 180) * openSmooth;

  const {main, rightHalf, leftHalf} = useMemo(() => {
    const mainBundle = buildCardMeshBundle({
      pts,
      thickness,
      baseColor,
      paint,
      seed,
      backMode: 'mirror',
      lightPreset,
      pxPerUnit: 76,
      edgeWidth: 0.05,
    });
    const rPts = clipHalfPoints(pts, 1);
    const lPts = clipHalfPoints(pts, -1);
    const rBundle = buildCardMeshBundle({
      pts,
      geomPts: rPts,
      thickness,
      baseColor,
      paint,
      seed: `${seed}-cross`,
      backMode: 'mirror',
      lightPreset,
      pxPerUnit: 68,
      edgeWidth: 0.048,
      toneMultiplier: 0.92,
    });
    const lBundle = buildCardMeshBundle({
      pts,
      geomPts: lPts,
      thickness,
      baseColor,
      paint,
      seed: `${seed}-cross`,
      backMode: 'mirror',
      lightPreset,
      pxPerUnit: 68,
      edgeWidth: 0.048,
      toneMultiplier: 0.92,
    });
    return {main: mainBundle, rightHalf: rBundle, leftHalf: lBundle};
  }, [pts, thickness, baseColor, paint, seed, lightPreset]);

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, yaw, 0]}>
      <group rotation={[angle - sway, 0, 0]}>
        <mesh geometry={main.geometry} material={main.materials} castShadow receiveShadow />
        <group position={[0, 0, thickness * 0.92]} rotation={[0, -crossRad, 0]}>
          <mesh geometry={rightHalf.geometry} material={rightHalf.materials} castShadow receiveShadow />
        </group>
        <group position={[0, 0, -thickness * 0.92]} rotation={[0, -crossRad, 0]}>
          <mesh geometry={leftHalf.geometry} material={leftHalf.materials} castShadow receiveShadow />
        </group>
      </group>
    </group>
  );
};
