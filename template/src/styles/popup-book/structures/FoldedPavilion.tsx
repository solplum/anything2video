import React, {useMemo} from 'react';
import {useFilm} from '../../../core';
import {POPUP_PALETTE, type PopUpLightPreset, shadePaper} from '../palette';
import {type PaintCardContext, type Point2D} from '../paperPrint';
import {makeRectPoints} from './geometry';
import {buildCardMeshBundle} from './cardMesh';
import {evalPopUpHingeAngle} from './Cards';

export interface PopUpFoldedPavilionProps {
  readonly position?: readonly [number, number, number];
  readonly yaw?: number;
  readonly w?: number;
  readonly d?: number;
  readonly wallH?: number;
  readonly roofH?: number;
  readonly wallColor?: string;
  readonly roofColor?: string;
  readonly trimColor?: string;
  readonly enterFrame?: number;
  readonly seed?: string | number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpFoldedPavilion: React.FC<PopUpFoldedPavilionProps> = ({
  position = [0, 0, 0],
  yaw = 0,
  w = 1.9,
  d = 1.45,
  wallH = 1.65,
  roofH = 0.85,
  wallColor = POPUP_PALETTE.sandstone,
  roofColor = POPUP_PALETTE.cinnabar,
  trimColor = POPUP_PALETTE.warmUmber,
  enterFrame = 1,
  seed = 'pavilion',
  lightPreset = 'golden-hour',
}) => {
  const {frame} = useFilm();
  const {angle, p} = evalPopUpHingeAngle(frame, enterFrame, 0);
  const k = Math.min(1, Math.max(0, p));
  const gableSwing = Math.min(1, Math.max(0, (k - 0.08) / 0.52));
  const gableAngle = gableSwing * gableSwing * (3 - 2 * gableSwing) * (Math.PI / 2);
  const roofSwing = Math.min(1, Math.max(0, (k - 0.42) / 0.54));
  const roofSmooth = roofSwing * roofSwing * (3 - 2 * roofSwing);

  const thickness = 0.068;
  const overhang = 0.22;
  const phi = Math.atan2(roofH, d / 2);
  const slopeLen = Math.hypot(d / 2, roofH) + overhang;

  const {frontWall, rightGable, leftGable, frontRoof, backRoof} = useMemo(() => {
    const paintFacade = (P: PaintCardContext) => {
      P.fill(wallColor, 0.04);
      // Timber framing + double paper eave lintels as layered applique
      P.layer((g) => {
        g.fillStyle = trimColor;
        g.fillRect(-w * 0.47, 0, w * 0.08, wallH);
        g.fillRect(w * 0.39, 0, w * 0.08, wallH);
        g.fillRect(-w * 0.49, wallH * 0.84, w * 0.98, wallH * 0.14);
        g.fillRect(-w * 0.44, wallH * 0.45, w * 0.88, wallH * 0.07);
      });
      // Warm glowing paper lattice windows + arched entry plaque
      P.layer((g) => {
        g.fillStyle = '#3b2418';
        g.fillRect(-w * 0.16, 0, w * 0.32, wallH * 0.42);
        g.fillStyle = '#f8cf76';
        g.fillRect(-w * 0.32, wallH * 0.56, w * 0.2, wallH * 0.2);
        g.fillRect(w * 0.12, wallH * 0.56, w * 0.2, wallH * 0.2);
        g.fillStyle = trimColor;
        for (const center of [-0.22, 0.22]) {
          g.fillRect(w * (center - 0.01), wallH * 0.56, w * 0.02, wallH * 0.2);
          g.fillRect(w * (center - 0.1), wallH * 0.65, w * 0.2, wallH * 0.02);
        }
      });
    };

    const paintGable = (P: PaintCardContext) => {
      P.fill(shadePaper(wallColor, -0.06), 0.03);
      P.layer((g, b) => {
        g.fillStyle = trimColor;
        g.fillRect(b.x0 + 0.06, 0, b.w - 0.12, wallH * 0.09);
        g.fillRect(b.x0 + 0.06, wallH * 0.78, b.w - 0.12, wallH * 0.08);
        g.fillStyle = '#f2c56c';
        g.fillRect(b.x0 + b.w * 0.34, wallH * 0.44, b.w * 0.32, wallH * 0.22);
      });
    };

    const paintRoof = (P: PaintCardContext) => {
      P.fill(roofColor, 0.05);
      P.layer((g, b) => {
        const rows = 4;
        for (let r = 0; r < rows; r++) {
          g.fillStyle = r % 2 === 0 ? shadePaper(roofColor, -0.1) : shadePaper(roofColor, 0.08);
          const y = b.y0 + (r / rows) * b.h;
          g.fillRect(b.x0 + 0.04, y, b.w - 0.08, (b.h / rows) * 0.76);
        }
        g.fillStyle = shadePaper(roofColor, -0.24);
        for (let x = b.x0 + 0.12; x < b.x1; x += 0.22) {
          g.fillRect(x, b.y0, 0.018, b.h - 0.1);
        }
        g.fillStyle = POPUP_PALETTE.ochre;
        g.fillRect(b.x0 + 0.04, b.y1 - 0.11, b.w - 0.08, 0.08);
        g.fillStyle = shadePaper(roofColor, -0.38);
        g.fillRect(b.x0, b.y1 - 0.03, b.w, 0.03);
      });
    };

    const fPts = makeRectPoints(w, wallH);
    const rgPts: Point2D[] = [
      [0, 0],
      [d, 0],
      [d, wallH],
      [d * 0.5, wallH + roofH],
      [0, wallH],
    ];
    const lgPts: Point2D[] = rgPts.map(([gx, gy]): Point2D => [-gx, gy]).reverse();
    const rPts: Point2D[] = [
      [-w * 0.5 - 0.18, -overhang],
      [w * 0.5 + 0.18, -overhang],
      [w * 0.5 + 0.18, slopeLen - overhang],
      [-w * 0.5 - 0.18, slopeLen - overhang],
    ];

    return {
      frontWall: buildCardMeshBundle({
        pts: fPts,
        thickness,
        baseColor: wallColor,
        paint: paintFacade,
        seed: `${seed}-front`,
        folds: ['bottom', 'left', 'right'],
        lightPreset,
        pxPerUnit: 84,
      }),
      rightGable: buildCardMeshBundle({
        pts: rgPts,
        thickness,
        baseColor: wallColor,
        paint: paintGable,
        seed: `${seed}-rg`,
        folds: ['bottom', 'left'],
        lightPreset,
        pxPerUnit: 76,
      }),
      leftGable: buildCardMeshBundle({
        pts: lgPts,
        thickness,
        baseColor: wallColor,
        paint: paintGable,
        seed: `${seed}-lg`,
        folds: ['bottom', 'right'],
        lightPreset,
        pxPerUnit: 76,
      }),
      frontRoof: buildCardMeshBundle({
        pts: rPts,
        thickness: thickness * 0.92,
        baseColor: roofColor,
        paint: paintRoof,
        seed: `${seed}-fr`,
        folds: ['top'],
        lightPreset,
        pxPerUnit: 80,
      }),
      backRoof: buildCardMeshBundle({
        pts: rPts,
        thickness: thickness * 0.92,
        baseColor: shadePaper(roofColor, -0.09),
        paint: paintRoof,
        seed: `${seed}-br`,
        backMode: 'mirror',
        folds: ['top'],
        lightPreset,
        pxPerUnit: 72,
      }),
    };
  }, [w, d, wallH, roofH, wallColor, roofColor, trimColor, seed, lightPreset, overhang, slopeLen]);

  const frontSlopeRot = -(Math.PI / 2 - phi) * roofSmooth;
  // The rear panel runs from the ridge down its local -Y axis, opposite the front slope.
  const ridgeRot = -2 * frontSlopeRot;
  const foldedGap = thickness * (1 - roofSmooth);
  const eaveY = wallH + thickness * 0.5 * roofSmooth;

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, yaw, 0]}>
      <group rotation={[angle, 0, 0]}>
        <mesh geometry={frontWall.geometry} material={frontWall.materials} castShadow receiveShadow />
        <group position={[w * 0.5, 0, 0]} rotation={[0, gableAngle, 0]}>
          <mesh geometry={rightGable.geometry} material={rightGable.materials} castShadow receiveShadow />
        </group>
        <group position={[-w * 0.5, 0, 0]} rotation={[0, -gableAngle, 0]}>
          <mesh geometry={leftGable.geometry} material={leftGable.materials} castShadow receiveShadow />
        </group>
        <group position={[0, eaveY, foldedGap]} rotation={[frontSlopeRot, 0, 0]}>
          <mesh geometry={frontRoof.geometry} material={frontRoof.materials} castShadow receiveShadow />
          <group position={[0, slopeLen - overhang, -2 * foldedGap]} rotation={[ridgeRot, 0, 0]}>
            <mesh
              position={[0, -(slopeLen - overhang), 0]}
              geometry={backRoof.geometry}
              material={backRoof.materials}
              castShadow
              receiveShadow
            />
          </group>
        </group>
      </group>
    </group>
  );
};
