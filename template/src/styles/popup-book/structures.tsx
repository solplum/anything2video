import React, {useMemo} from 'react';
import * as THREE from 'three';
import {SPRING, springTo, useFilm} from '../../core';
import {
  edgeColorFor,
  mixHex,
  POPUP_PALETTE,
  type PopUpLightPreset,
  shadePaper,
} from './palette';
import {createPaperMaterial, createSharedPaperTextures} from './paperMaterial';
import {
  type CardBox,
  computePointsBox,
  type PaintCardContext,
  type Point2D,
  printCardTexture,
} from './paperPrint';

export const CARD_THICKNESS_DEFAULT = 0.078;

export function makeRectPoints(w: number, h: number): Point2D[] {
  return [
    [-w / 2, 0],
    [w / 2, 0],
    [w / 2, h],
    [-w / 2, h],
  ];
}

export function makeRoundedRectPoints(w: number, h: number, r = 0.16, segs = 5): Point2D[] {
  const rad = Math.max(0, Math.min(r, w * 0.48, h * 0.48));
  if (rad < 1e-4) return makeRectPoints(w, h);
  const hw = w / 2;
  const pts: Point2D[] = [];
  const arc = (cx: number, cy: number, a0: number, a1: number) => {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + ((a1 - a0) * i) / segs;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
  };
  arc(hw - rad, rad, -Math.PI / 2, 0);
  arc(hw - rad, h - rad, 0, Math.PI / 2);
  arc(-hw + rad, h - rad, Math.PI / 2, Math.PI);
  arc(-hw + rad, rad, Math.PI, Math.PI * 1.5);
  return pts;
}

export function makeHillStripPoints(w: number, h: number, seedOffset = 0, bumps = 3): Point2D[] {
  const n = 96;
  const top: Point2D[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = -w / 2 + u * w;
    const ridge =
      0.58 +
      0.26 * Math.sin(u * Math.PI * bumps + seedOffset) +
      0.11 * Math.cos(u * Math.PI * (bumps * 2.1) + seedOffset * 1.7) +
      0.04 * Math.sin(u * Math.PI * 7.3 + seedOffset * 0.5);
    const shoulder = Math.pow(Math.sin((Math.PI / 2) * Math.min(1, Math.min(u, 1 - u) * 5.2)), 0.55);
    top.push([x, Math.max(h * 0.14, h * ridge * (0.55 + 0.45 * shoulder))]);
  }
  return [[-w / 2, 0], ...top, [w / 2, 0]];
}

export function makeScallopedWavePoints(w: number, h: number, crests = 6, phase = 0): Point2D[] {
  const n = 96;
  const top: Point2D[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const ph = ((u * crests + phase / (Math.PI * 2)) % 1 + 1) % 1;
    const crest = 0.45 + 0.55 * Math.pow(Math.sin(ph * Math.PI), 0.72);
    const swell = 0.92 + 0.08 * Math.sin(u * 8.4 + phase);
    top.push([-w / 2 + u * w, h * crest * swell]);
  }
  return [[-w / 2, 0], ...top, [w / 2, 0]];
}

export function makePinePoints(w: number, h: number, tiers = 3): Point2D[] {
  const pts: Point2D[] = [
    [-w * 0.09, 0],
    [w * 0.09, 0],
    [w * 0.08, h * 0.2],
  ];
  for (let t = 0; t < tiers; t++) {
    const frac = t / tiers;
    const yBase = h * (0.2 + frac * 0.56);
    const yPeak = h * (0.2 + ((t + 1) / tiers) * 0.78);
    const halfSpan = (w * 0.5) * (1 - frac * 0.34);
    pts.push([halfSpan, yBase]);
    pts.push([halfSpan * 0.28, yPeak - h * 0.02]);
  }
  pts.push([0, h]);
  for (let t = tiers - 1; t >= 0; t--) {
    const frac = t / tiers;
    const yBase = h * (0.2 + frac * 0.56);
    const yPeak = h * (0.2 + ((t + 1) / tiers) * 0.78);
    const halfSpan = (w * 0.5) * (1 - frac * 0.34);
    pts.push([-halfSpan * 0.28, yPeak - h * 0.02]);
    pts.push([-halfSpan, yBase]);
  }
  pts.push([-w * 0.08, h * 0.2]);
  return pts;
}

export function makeArchGatePoints(w: number, h: number): Point2D[] {
  return [
    [-w / 2, 0],
    [w / 2, 0],
    [w * 0.46, h * 0.72],
    [w * 0.54, h * 0.8],
    [w * 0.22, h * 0.92],
    [0, h],
    [-w * 0.22, h * 0.92],
    [-w * 0.54, h * 0.8],
    [-w * 0.46, h * 0.72],
  ];
}

function splitExtrudeLids(geo: THREE.ExtrudeGeometry): void {
  const lids = geo.groups.find((g) => g.materialIndex === 0);
  const sides = geo.groups.find((g) => g.materialIndex === 1);
  if (!lids || !sides) return;
  geo.clearGroups();
  geo.addGroup(lids.start, lids.count / 2, 2); // back lid (-z)
  geo.addGroup(lids.start + lids.count / 2, lids.count / 2, 0); // front lid (+z)
  geo.addGroup(sides.start, sides.count, 1); // extruded paper stock thickness edge
}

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

export interface CardMeshSpec {
  readonly pts: ReadonlyArray<Point2D>;
  readonly geomPts?: ReadonlyArray<Point2D>;
  readonly holes?: ReadonlyArray<ReadonlyArray<Point2D>>;
  readonly thickness?: number;
  readonly baseColor?: string;
  readonly paint?: (p: PaintCardContext) => void;
  readonly seed?: string | number;
  readonly pxPerUnit?: number;
  readonly edgeWidth?: number;
  readonly folds?: ReadonlyArray<'bottom' | 'top' | 'left' | 'right'>;
  readonly backMode?: 'kraft' | 'mirror';
  readonly lightPreset?: PopUpLightPreset;
  readonly contactAmount?: number;
  readonly contactHeight?: number;
  readonly toneMultiplier?: number;
  readonly emissive?: string;
  readonly emissiveIntensity?: number;
}

export function buildCardMeshBundle(spec: CardMeshSpec): {
  readonly geometry: THREE.ExtrudeGeometry;
  readonly materials: THREE.MeshLambertMaterial[];
  readonly box: CardBox;
} {
  const {
    pts,
    geomPts,
    holes,
    thickness = CARD_THICKNESS_DEFAULT,
    baseColor = POPUP_PALETTE.parchment,
    paint,
    seed = 1,
    pxPerUnit = 72,
    edgeWidth = 0.055,
    folds = ['bottom'],
    backMode = 'kraft',
    lightPreset = 'golden-hour',
    contactAmount = 0.13,
    contactHeight = 0.36,
    toneMultiplier = 1,
    emissive,
    emissiveIntensity = 0,
  } = spec;

  const shape = new THREE.Shape((geomPts ?? pts).map(([x, y]) => new THREE.Vector2(x, y)));
  if (holes?.length) {
    shape.holes = holes.map((h) => new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {depth: thickness, bevelEnabled: false, curveSegments: 2});
  geometry.translate(0, 0, -thickness / 2);
  splitExtrudeLids(geometry);

  const paper = createSharedPaperTextures({seed: 'popup-base', color: '#f3ead9'});
  const frontPrint = printCardTexture(pts, {
    paint,
    baseColor,
    pxPerUnit,
    seed,
    sheet: paper.sheet,
    folds,
    edgeWidth,
    contactAmount,
    contactHeight,
    holes,
  });

  const box = frontPrint?.box ?? computePointsBox(pts);
  const meanColor = frontPrint?.meanColor ?? baseColor;

  let frontTex: THREE.Texture | null = paper.map;
  if (frontPrint?.canvas) {
    const tex = new THREE.CanvasTexture(frontPrint.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(1 / box.w, 1 / box.h);
    tex.offset.set(-box.x0 / box.w, -box.y0 / box.h);
    tex.needsUpdate = true;
    frontTex = tex;
  }

  let backTex: THREE.Texture | null = paper.map;
  if (backMode === 'mirror' && frontPrint?.canvas) {
    const tex = new THREE.CanvasTexture(frontPrint.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(-1 / box.w, 1 / box.h);
    tex.offset.set(box.x1 / box.w, -box.y0 / box.h);
    tex.needsUpdate = true;
    backTex = tex;
  } else {
    const backPrint = printCardTexture(pts, {
      baseColor: mixHex(meanColor, POPUP_PALETTE.kraft, 0.55),
      pxPerUnit: Math.max(28, Math.round(pxPerUnit * 0.45)),
      seed: `${seed}-back`,
      sheet: paper.sheet,
      folds,
      edgeWidth: edgeWidth * 0.7,
      contactAmount: contactAmount * 0.9,
      contactHeight,
    });
    if (backPrint?.canvas) {
      const tex = new THREE.CanvasTexture(backPrint.canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(-1 / box.w, 1 / box.h);
      tex.offset.set(box.x1 / box.w, -box.y0 / box.h);
      tex.needsUpdate = true;
      backTex = tex;
    }
  }

  const toneColor =
    toneMultiplier === 1
      ? '#ffffff'
      : shadePaper('#ffffff', toneMultiplier - 1);
  const frontMat = createPaperMaterial({
    color: toneColor,
    map: frontTex,
    normalMap: paper.normalMap,
    normalScale: 0.62,
    lightPreset,
    emissive,
    emissiveIntensity,
  });
  const sideMat = createPaperMaterial({
    color: edgeColorFor(meanColor),
    map: paper.map,
    normalMap: paper.normalMap,
    normalScale: 0.25,
    lightPreset,
  });
  const backMat = createPaperMaterial({
    color: toneColor,
    map: backTex,
    normalMap: paper.normalMap,
    normalScale: 0.42,
    lightPreset,
  });

  return {geometry, materials: [frontMat, sideMat, backMat], box};
}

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
  folds = ['bottom'],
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
        g.fillStyle = POPUP_PALETTE.ochre;
        g.fillRect(b.x0 + 0.04, b.y1 - 0.11, b.w - 0.08, 0.08);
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
        folds: ['top'],
        lightPreset,
        pxPerUnit: 72,
      }),
    };
  }, [w, d, wallH, roofH, wallColor, roofColor, trimColor, seed, lightPreset, overhang, slopeLen]);

  const frontSlopeRot = -(Math.PI / 2 - phi) * roofSmooth;
  const ridgeRot = -2 * phi * roofSmooth;

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, yaw, 0]}>
      <group rotation={[angle, 0, 0]}>
        <mesh geometry={frontWall.geometry} material={frontWall.materials} castShadow receiveShadow />
        <group position={[w * 0.5, 0, -thickness * 0.6]} rotation={[0, -gableAngle, 0]}>
          <mesh geometry={rightGable.geometry} material={rightGable.materials} castShadow receiveShadow />
        </group>
        <group position={[-w * 0.5, 0, -thickness * 0.6]} rotation={[0, gableAngle, 0]}>
          <mesh geometry={leftGable.geometry} material={leftGable.materials} castShadow receiveShadow />
        </group>
        <group position={[0, wallH, thickness * 0.55]} rotation={[frontSlopeRot, 0, 0]}>
          <mesh geometry={frontRoof.geometry} material={frontRoof.materials} castShadow receiveShadow />
          <group position={[0, slopeLen - overhang, 0]} rotation={[ridgeRot, 0, 0]}>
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

export interface ReliefLayerSpec {
  readonly pts: ReadonlyArray<Point2D>;
  readonly color: string;
  readonly z: number;
  readonly thickness?: number;
  readonly paint?: (p: PaintCardContext) => void;
}

export interface PopUpReliefStackProps {
  readonly layers: ReadonlyArray<ReliefLayerSpec>;
  readonly position?: readonly [number, number, number];
  readonly yaw?: number;
  readonly enterFrame?: number;
  readonly seed?: string | number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpReliefStack: React.FC<PopUpReliefStackProps> = ({
  layers,
  position = [0, 0, 0],
  yaw = 0,
  enterFrame = 1,
  seed = 'relief',
  lightPreset = 'golden-hour',
}) => {
  const {frame} = useFilm();
  const {angle, p} = evalPopUpHingeAngle(frame, enterFrame, 0);
  const k = Math.min(1, Math.max(0, p));

  const bundles = useMemo(
    () =>
      layers.map((layer, idx) =>
        buildCardMeshBundle({
          pts: layer.pts,
          thickness: layer.thickness ?? 0.072,
          baseColor: layer.color,
          paint: layer.paint,
          seed: `${seed}-${idx}`,
          lightPreset,
          pxPerUnit: 76,
          edgeWidth: 0.052,
        })
      ),
    [layers, seed, lightPreset]
  );

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, yaw, 0]}>
      <group rotation={[angle, 0, 0]}>
        {bundles.map((b, idx) => (
          <mesh
            key={idx}
            position={[0, 0, layers[idx].z * k]}
            geometry={b.geometry}
            material={b.materials}
            castShadow
            receiveShadow
          />
        ))}
      </group>
    </group>
  );
};

export interface PopUpTerrainSpreadProps {
  readonly baseY?: number;
  readonly lightPreset?: PopUpLightPreset;
  readonly groundColor?: string;
  readonly accentColor?: string;
  readonly stoneColor?: string;
  readonly showBookSpine?: boolean;
}

export const PopUpTerrainSpread: React.FC<PopUpTerrainSpreadProps> = ({
  baseY = -1.35,
  lightPreset = 'golden-hour',
  groundColor = '#dfd1b6',
  accentColor = '#c2ab86',
  stoneColor = '#cabca4',
  showBookSpine = true,
}) => {
  const {groundMat, leftPageMat, rightPageMat, spineMat, pathBundle, terraceBundle} = useMemo(() => {
    const paper = createSharedPaperTextures({seed: 'spread-ground', color: '#f3ead9', unitsPerTile: 3.8, fibres: 1.25});

    // Build an illustrated printed page floor canvas extending well past camera edges.
    const floorPts = makeRectPoints(64, 48);
    const floorPrint = printCardTexture(floorPts, {
      baseColor: groundColor,
      pxPerUnit: 20,
      seed: 'pop-ground-spread',
      sheet: paper.sheet,
      folds: ['bottom', 'top', 'left', 'right'],
      edgeWidth: 0,
      contactAmount: 0,
      paint: (P) => {
        P.fill(groundColor, 0.03);
        P.layer((g) => {
          // Layered sage moss patches on left and right margins
          g.fillStyle = mixHex(groundColor, '#748464', 0.42);
          g.beginPath();
          g.ellipse(-10.5, 22.0, 9.2, 7.2, 0.18, 0, Math.PI * 2);
          g.fill();
          g.beginPath();
          g.ellipse(11.0, 25.0, 8.8, 6.4, -0.22, 0, Math.PI * 2);
          g.fill();
        });
        P.layer((g) => {
          // Winding courtyard stone runner leading across the stage
          g.fillStyle = stoneColor;
          g.beginPath();
          g.moveTo(-26, 22.2);
          g.bezierCurveTo(-8, 24.4, 7, 21.0, 26, 23.2);
          g.lineTo(26, 26.2);
          g.bezierCurveTo(7, 24.0, -8, 27.2, -26, 25.0);
          g.closePath();
          g.fill();
        });
        P.draw((g) => {
          // Subtle printed book fold score line along center gutter
          g.strokeStyle = 'rgba(71, 49, 35, 0.22)';
          g.lineWidth = 0.09;
          g.setLineDash([0.4, 0.24]);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, 48);
          g.stroke();
          g.setLineDash([]);
        });
      },
    });

    let floorTex: THREE.Texture = paper.map;
    if (floorPrint?.canvas) {
      const t = new THREE.CanvasTexture(floorPrint.canvas);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      floorTex = t;
    }

    const gMat = createPaperMaterial({
      color: '#ffffff',
      map: floorTex,
      normalMap: paper.normalMap,
      normalScale: 0.45,
      lightPreset,
    });
    const lMat = createPaperMaterial({
      color: shadePaper(groundColor, -0.05),
      map: paper.map,
      normalMap: paper.normalMap,
      normalScale: 0.35,
      lightPreset,
    });
    const rMat = createPaperMaterial({
      color: shadePaper(groundColor, -0.02),
      map: paper.map,
      normalMap: paper.normalMap,
      normalScale: 0.35,
      lightPreset,
    });
    const sMat = createPaperMaterial({
      color: POPUP_PALETTE.warmUmber,
      map: paper.map,
      normalMap: paper.normalMap,
      normalScale: 0.25,
      lightPreset,
    });

    const stageDaisPts = makeRoundedRectPoints(11.4, 3.6, 0.32);
    const tBundle = buildCardMeshBundle({
      pts: stageDaisPts,
      thickness: 0.14,
      baseColor: accentColor,
      seed: 'dais-terrace',
      folds: ['bottom', 'top', 'left', 'right'],
      edgeWidth: 0.045,
      contactAmount: 0,
      pxPerUnit: 48,
      lightPreset,
      paint: (P) => {
        P.fill(accentColor, 0.04);
        P.layer((g) => {
          g.fillStyle = shadePaper(accentColor, 0.12);
          g.fillRect(-5.1, 0.35, 10.2, 2.9);
        });
      },
    });

    const innerDaisPts = makeRoundedRectPoints(7.8, 2.2, 0.24);
    const pBundle = buildCardMeshBundle({
      pts: innerDaisPts,
      thickness: 0.11,
      baseColor: stoneColor,
      seed: 'inner-dais',
      folds: ['bottom', 'top', 'left', 'right'],
      edgeWidth: 0.04,
      contactAmount: 0,
      pxPerUnit: 52,
      lightPreset,
      paint: (P) => {
        P.fill(stoneColor, 0.03);
        P.layer((g) => {
          g.fillStyle = mixHex(stoneColor, POPUP_PALETTE.parchment, 0.45);
          for (let sx = -3.2; sx <= 3.2; sx += 0.92) {
            g.fillRect(sx - 0.36, 0.35, 0.72, 1.5);
          }
        });
      },
    });

    return {
      groundMat: gMat,
      leftPageMat: lMat,
      rightPageMat: rMat,
      spineMat: sMat,
      terraceBundle: tBundle,
      pathBundle: pBundle,
    };
  }, [groundColor, accentColor, stoneColor, lightPreset]);

  return (
    <group position={[0, baseY, 0]}>
      {/* Main printed storybook spread extending past camera edges */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[64, 48]} />
        <primitive object={groundMat} attach="material" />
      </mesh>

      {/* Book cover boards & stacked page edges framing the diorama spread */}
      {showBookSpine && (
        <>
          <mesh position={[-16.2, -0.09, 0]} receiveShadow>
            <boxGeometry args={[31.8, 0.16, 36.0]} />
            <primitive object={leftPageMat} attach="material" />
          </mesh>
          <mesh position={[16.2, -0.09, 0]} receiveShadow>
            <boxGeometry args={[31.8, 0.16, 36.0]} />
            <primitive object={rightPageMat} attach="material" />
          </mesh>
          <mesh position={[0, -0.19, 0]} receiveShadow>
            <boxGeometry args={[66.0, 0.14, 38.0]} />
            <primitive object={spineMat} attach="material" />
          </mesh>
        </>
      )}

      {/* Stepped cardstock courtyard dais */}
      <mesh
        position={[0, 0.07, -1.75]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={terraceBundle.geometry}
        material={terraceBundle.materials}
        castShadow
        receiveShadow
      />
      <mesh
        position={[0, 0.17, -0.78]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={pathBundle.geometry}
        material={pathBundle.materials}
        castShadow
        receiveShadow
      />
    </group>
  );
};
