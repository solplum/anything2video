import React, {useMemo} from 'react';
import * as THREE from 'three';
import {
  hashSeed,
  mulberry32,
  SPRING,
  springTo,
  useFilm,
  type ManifestBuilder,
} from '../../core';
import {
  type ChainSpec,
  type ClashReactionPose,
  type DramaPose,
  evalSeverableChain,
  type StrikePose,
  type WalkPose,
} from '../../core/narrative';
import {
  edgeColorFor,
  mixHex,
  POPUP_PALETTE,
  type PopUpLightPreset,
  shadePaper,
} from './palette';
import {createPaperMaterial, createSharedPaperTextures} from './paperMaterial';
import {type PaintCardContext, type Point2D} from './paperPrint';
import {
  buildCardMeshBundle,
  evalPopUpHingeAngle,
  makeArchGatePoints,
  makeHillStripPoints,
  makePinePoints,
  makeRectPoints,
  makeScallopedWavePoints,
  PopUpCard,
  PopUpReliefStack,
  PopUpSlottedCross,
  type ReliefLayerSpec,
} from './structures';

export type PopUpSound =
  | 'paper_pop'
  | 'page_flip'
  | 'paper_tear'
  | 'sword_chime'
  | 'camera_shutter'
  | 'footstep_gravel'
  | 'blade_clash'
  | 'chain_snap';

export function emitPopUpBookEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: PopUpSound; frame: number; gain?: number; pan?: number; duration?: number}>
): void {
  for (const ev of events) {
    manifest.event({
      type: ev.type,
      frame: ev.frame,
      gain: ev.gain ?? 0.62,
      pan: ev.pan ?? 0,
      ...(ev.duration ? {duration: ev.duration} : {}),
    });
  }
}

export interface PopUpWaveBankProps {
  readonly z: number;
  readonly y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly phase?: number;
  readonly crests?: number;
  readonly baseHex?: string;
  readonly foamHex?: string;
  readonly enterFrame?: number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpWaveBank: React.FC<PopUpWaveBankProps> = ({
  z,
  y = -1.35,
  width = 24,
  height = 1.65,
  phase = 0.6,
  crests = 7,
  baseHex = POPUP_PALETTE.slateIndigo,
  foamHex = '#e6dec8',
  enterFrame = 1,
  lightPreset = 'golden-hour',
}) => {
  const {frame} = useFilm();
  const {angle, p} = evalPopUpHingeAngle(frame, enterFrame, 0.04);
  const pts = useMemo(() => makeScallopedWavePoints(width, height, crests, phase), [width, height, crests, phase]);
  const paint = useMemo(
    () => (P: PaintCardContext) => {
      P.fill(baseHex, 0.05);
      P.layer((g, b) => {
        // Scalloped foam lace band tucked below the wave crest
        g.fillStyle = foamHex;
        g.beginPath();
        g.moveTo(b.x0, b.y1);
        for (let i = 0; i <= 72; i++) {
          const u = i / 72;
          const x = b.x0 + u * b.w;
          const ph = ((u * crests + phase / (Math.PI * 2)) % 1 + 1) % 1;
          const yTop = b.h * (0.45 + 0.55 * Math.pow(Math.sin(ph * Math.PI), 0.72));
          g.lineTo(x, yTop - 0.14);
        }
        g.lineTo(b.x1, b.y1);
        g.closePath();
        g.fill();
      });
      P.layer((g, b) => {
        // Secondary deep current ribbon across lower third
        g.fillStyle = shadePaper(baseHex, -0.14);
        g.fillRect(b.x0, 0, b.w, b.h * 0.28);
      });
    },
    [baseHex, foamHex, crests, phase]
  );

  const bundle = useMemo(
    () =>
      buildCardMeshBundle({
        pts,
        thickness: 0.072,
        baseColor: baseHex,
        paint,
        seed: `wave-${baseHex}-${phase}`,
        folds: ['bottom'],
        edgeWidth: 0.052,
        pxPerUnit: 56,
        lightPreset,
      }),
    [pts, baseHex, paint, phase, lightPreset]
  );

  const swayX = Math.sin(frame * 0.045 + phase) * 0.16 * Math.min(1, Math.max(0, p));
  const swayZ = Math.sin(frame * 0.036 + phase) * 0.012 * Math.min(1, Math.max(0, p));

  return (
    <group position={[swayX, y, z]} rotation={[angle, 0, swayZ]}>
      <mesh geometry={bundle.geometry} material={bundle.materials} castShadow receiveShadow />
    </group>
  );
};

export interface PopUpMountainRangeProps {
  readonly z?: number;
  readonly y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly enterFrame?: number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpMountainRange: React.FC<PopUpMountainRangeProps> = ({
  z = -4.2,
  y = -1.35,
  width = 24,
  height = 3.9,
  enterFrame = 1,
  lightPreset = 'golden-hour',
}) => {
  const layers: ReadonlyArray<ReliefLayerSpec> = useMemo(
    () => [
      {
        pts: makeHillStripPoints(width, height, 0.4, 3),
        color: '#6d7788',
        z: -0.34,
        thickness: 0.075,
        paint: (P) => {
          P.fill('#6d7788', 0.05);
          P.layer((g, b) => {
            g.fillStyle = '#e7dfd0';
            g.fillRect(b.x0, b.h * 0.74, b.w, b.h * 0.28);
          });
        },
      },
      {
        pts: makeHillStripPoints(width * 0.92, height * 0.74, 2.1, 4),
        color: '#4e6268',
        z: 0,
        thickness: 0.075,
        paint: (P) => {
          P.fill('#4e6268', 0.05);
          P.layer((g, b) => {
            g.fillStyle = '#627975';
            g.fillRect(b.x0, 0, b.w, b.h * 0.36);
          });
        },
      },
      {
        pts: makeHillStripPoints(width * 0.84, height * 0.5, 4.0, 5),
        color: '#5a6e59',
        z: 0.32,
        thickness: 0.072,
        paint: (P) => {
          P.fill('#5a6e59', 0.05);
          P.layer((g, b) => {
            g.fillStyle = '#7b8c6b';
            g.fillRect(b.x0, b.h * 0.22, b.w, b.h * 0.3);
          });
        },
      },
    ],
    [width, height]
  );

  return (
    <PopUpReliefStack
      layers={layers}
      position={[0, y, z]}
      enterFrame={enterFrame}
      seed="bg-mountains"
      lightPreset={lightPreset}
    />
  );
};

export interface PopUpPineTreeProps {
  readonly position?: readonly [number, number, number];
  readonly scale?: number;
  readonly enterFrame?: number;
  readonly seed?: string | number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpPineTree: React.FC<PopUpPineTreeProps> = ({
  position = [0, -1.35, 0],
  scale = 1,
  enterFrame = 1,
  seed = 'pine',
  lightPreset = 'golden-hour',
}) => {
  const pts = useMemo(() => makePinePoints(1.45 * scale, 2.55 * scale, 3), [scale]);
  const paint = useMemo(
    () => (P: PaintCardContext) => {
      P.fill(POPUP_PALETTE.celadon, 0.05);
      P.layer((g, b) => {
        g.fillStyle = POPUP_PALETTE.warmUmber;
        g.fillRect(-b.w * 0.08, 0, b.w * 0.16, b.h * 0.22);
      });
      P.layer((g, b) => {
        g.fillStyle = mixHex(POPUP_PALETTE.celadon, '#9eb48c', 0.45);
        g.beginPath();
        g.moveTo(0, b.h * 0.96);
        g.lineTo(b.w * 0.26, b.h * 0.62);
        g.lineTo(-b.w * 0.2, b.h * 0.62);
        g.closePath();
        g.fill();
      });
      P.layer((g, b) => {
        g.fillStyle = POPUP_PALETTE.pineNeedle;
        g.beginPath();
        g.moveTo(0, b.h * 0.54);
        g.lineTo(b.w * 0.4, b.h * 0.22);
        g.lineTo(-b.w * 0.34, b.h * 0.22);
        g.closePath();
        g.fill();
      });
    },
    []
  );

  return (
    <PopUpSlottedCross
      pts={pts}
      position={position}
      enterFrame={enterFrame}
      baseColor={POPUP_PALETTE.celadon}
      paint={paint}
      seed={seed}
      swayAmp={0.015}
      swayPhase={typeof seed === 'number' ? seed : String(seed).length * 0.7}
      lightPreset={lightPreset}
    />
  );
};

export interface PopUpLanternPostProps {
  readonly position?: readonly [number, number, number];
  readonly scale?: number;
  readonly enterFrame?: number;
  readonly seed?: string | number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpLanternPost: React.FC<PopUpLanternPostProps> = ({
  position = [0, -1.35, 0],
  scale = 1,
  enterFrame = 1,
  seed = 'lantern',
  lightPreset = 'golden-hour',
}) => {
  const pts: Point2D[] = useMemo(() => {
    const s = scale;
    return [
      [-0.12 * s, 0],
      [0.12 * s, 0],
      [0.1 * s, 1.05 * s],
      [0.32 * s, 1.08 * s],
      [0.26 * s, 1.68 * s],
      [0.44 * s, 1.72 * s],
      [0, 2.02 * s],
      [-0.44 * s, 1.72 * s],
      [-0.26 * s, 1.68 * s],
      [-0.32 * s, 1.08 * s],
      [-0.1 * s, 1.05 * s],
    ];
  }, [scale]);

  const paint = useMemo(
    () => (P: PaintCardContext) => {
      P.fill(POPUP_PALETTE.warmUmber, 0.04);
      P.layer((g, b) => {
        // Warm glowing paper lantern window inside timber frame
        g.fillStyle = '#fbe088';
        g.fillRect(-b.w * 0.2, b.h * 0.58, b.w * 0.4, b.h * 0.24);
        g.fillStyle = POPUP_PALETTE.cinnabar;
        g.fillRect(-b.w * 0.34, b.h * 0.84, b.w * 0.68, b.h * 0.06);
      });
    },
    []
  );

  return (
    <PopUpSlottedCross
      pts={pts}
      position={position}
      enterFrame={enterFrame}
      baseColor={POPUP_PALETTE.warmUmber}
      paint={paint}
      seed={seed}
      swayAmp={0.008}
      lightPreset={lightPreset}
    />
  );
};

export interface PopUpTotemPillarProps {
  readonly x: number;
  readonly z: number;
  readonly y?: number;
  readonly yaw?: number;
  readonly enterFrame?: number;
  readonly seed?: string | number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpTotemPillar: React.FC<PopUpTotemPillarProps> = ({
  x,
  z,
  y = -1.35,
  yaw = 0,
  enterFrame = 1,
  seed = 'totem',
  lightPreset = 'golden-hour',
}) => {
  const layers: ReadonlyArray<ReliefLayerSpec> = useMemo(
    () => [
      {
        pts: makeArchGatePoints(1.62, 4.4),
        color: POPUP_PALETTE.violetPaper,
        z: -0.09,
        thickness: 0.08,
        paint: (P) => {
          P.fill(POPUP_PALETTE.violetPaper, 0.05);
          P.layer((g, b) => {
            g.fillStyle = POPUP_PALETTE.ochre;
            g.fillRect(-b.w * 0.38, b.h * 0.12, b.w * 0.76, b.h * 0.06);
            g.fillRect(-b.w * 0.38, b.h * 0.68, b.w * 0.76, b.h * 0.06);
          });
        },
      },
      {
        pts: makeArchGatePoints(1.26, 3.85),
        color: POPUP_PALETTE.plum,
        z: 0.02,
        thickness: 0.075,
        paint: (P) => {
          P.fill(POPUP_PALETTE.plum, 0.05);
          P.layer((g, b) => {
            g.fillStyle = POPUP_PALETTE.antiqueGold;
            g.fillRect(-b.w * 0.14, b.h * 0.18, b.w * 0.28, b.h * 0.58);
          });
          P.layer((g, b) => {
            g.fillStyle = POPUP_PALETTE.parchment;
            g.beginPath();
            g.arc(0, b.h * 0.76, b.w * 0.14, 0, Math.PI * 2);
            g.fill();
          });
        },
      },
      {
        pts: makeRectPoints(0.84, 1.3),
        color: POPUP_PALETTE.kraft,
        z: 0.11,
        thickness: 0.065,
        paint: (P) => {
          P.fill(POPUP_PALETTE.kraft, 0.04);
          P.layer((g, b) => {
            g.fillStyle = POPUP_PALETTE.cinnabar;
            g.fillRect(-b.w * 0.28, b.h * 0.2, b.w * 0.56, b.h * 0.62);
          });
        },
      },
    ],
    []
  );

  return (
    <PopUpReliefStack
      layers={layers}
      position={[x, y, z]}
      yaw={yaw}
      enterFrame={enterFrame}
      seed={seed}
      lightPreset={lightPreset}
    />
  );
};

function makeCapsulePoints(w: number, lenDown: number): Point2D[] {
  return [
    [-w * 0.5, 0.04],
    [w * 0.5, 0.04],
    [w * 0.42, -lenDown],
    [-w * 0.42, -lenDown],
  ];
}

function makeRingPoints(r: number, segs = 32, centerY = 1.65): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const scallop = i % 2 === 0 ? 1.04 : 0.96;
    pts.push([Math.cos(a) * r * scallop, centerY + Math.sin(a) * r * scallop]);
  }
  return pts;
}

function makeCircleHolePoints(r: number, segs = 28, centerY = 1.65): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = segs - 1; i >= 0; i--) {
    const a = (i / segs) * Math.PI * 2;
    pts.push([Math.cos(a) * r, centerY + Math.sin(a) * r]);
  }
  return pts;
}

function makeSwordPoints(): Point2D[] {
  return [
    [0, 0.75],
    [0.11, 0.25],
    [0.08, -0.35],
    [0.24, -0.4],
    [0.24, -0.48],
    [0.06, -0.48],
    [0.06, -0.75],
    [-0.06, -0.75],
    [-0.06, -0.48],
    [-0.24, -0.48],
    [-0.24, -0.4],
    [-0.08, -0.35],
    [-0.11, 0.25],
  ];
}

export interface PopUpFigureProps {
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly scale?: number;
  readonly facing?: 1 | -1;
  readonly enterFrame?: number;
  readonly weapon?: 'sword' | 'halberd' | 'none';
  readonly bodyHex?: string;
  readonly accentHex?: string;
  readonly showHalo?: boolean;
  readonly walkPose?: WalkPose;
  readonly strikePose?: StrikePose;
  readonly dramaPose?: DramaPose;
  readonly clashPose?: ClashReactionPose;
  readonly lightPreset?: PopUpLightPreset;
}

interface ResolvedPopUpRig {
  readonly posX: number;
  readonly posY: number;
  readonly posZ: number;
  readonly scale: number;
  readonly facing: 1 | -1;
  readonly weapon: 'sword' | 'halberd' | 'none';
  readonly hipY: number;
  readonly torsoLeanRad: number;
  readonly shoulderX: number;
  readonly shoulderY: number;
  readonly headPitchRad: number;
  readonly fThighRad: number;
  readonly fKneeRad: number;
  readonly bThighRad: number;
  readonly bKneeRad: number;
  readonly fShoulderRad: number;
  readonly fElbowRad: number;
  readonly bShoulderRad: number;
  readonly bElbowRad: number;
  readonly fHandX: number;
  readonly fHandY: number;
  readonly weaponRad: number;
}

const RIG_SCALE = 0.0046;

function limbEnd(sx: number, sy: number, len: number, degFromDown: number): [number, number] {
  const rad = (degFromDown * Math.PI) / 180;
  return [sx + Math.sin(rad) * len, sy - Math.cos(rad) * len];
}

export function resolvePopUpRig(props: PopUpFigureProps): ResolvedPopUpRig {
  const x = props.x ?? 0;
  const y = props.y ?? -1.32;
  const z = props.z ?? 0.25;
  const scale = props.scale ?? 1;
  const facing: 1 | -1 = props.facing ?? props.walkPose?.facing ?? 1;
  const weapon = props.weapon ?? 'sword';

  const hipBobY = -(props.walkPose?.hipBobY ?? 0) * RIG_SCALE;
  const crouchY = -((props.strikePose?.crouchY ?? 0) + (props.clashPose?.crouchY ?? 0)) * RIG_SCALE;
  const breathY = -(props.dramaPose?.breathY ?? 0) * RIG_SCALE * 0.8;
  const posX = x + (props.clashPose?.offsetX ?? 0) * RIG_SCALE;

  let torsoLeanDeg = 0;
  if (props.strikePose) torsoLeanDeg = props.strikePose.torsoLeanDeg * facing;
  else if (props.walkPose) torsoLeanDeg = props.walkPose.torsoLeanDeg * facing;
  else if (props.clashPose?.active) torsoLeanDeg = props.clashPose.staggerLeanDeg * facing;

  const fThighDeg = props.strikePose?.frontThighDeg ?? props.walkPose?.frontThighDeg ?? 10;
  const fKneeDeg = props.strikePose?.frontKneeDeg ?? props.walkPose?.frontKneeDeg ?? 8;
  const bThighDeg = props.strikePose?.backThighDeg ?? props.walkPose?.backThighDeg ?? -12;
  const bKneeDeg = props.strikePose?.backKneeDeg ?? props.walkPose?.backKneeDeg ?? 8;

  const hasClashGuard = Boolean(props.clashPose);
  const fShoulderDeg =
    props.strikePose?.weaponArmDeg ??
    (hasClashGuard ? props.clashPose!.guardArmDeg : undefined) ??
    props.walkPose?.frontShoulderDeg ??
    16;
  const fElbowDeg =
    props.strikePose?.weaponElbowDeg ??
    (hasClashGuard ? -36 : undefined) ??
    props.walkPose?.frontElbowDeg ??
    -24;
  const bShoulderDeg = props.strikePose?.offArmDeg ?? props.walkPose?.backShoulderDeg ?? -18;
  const bElbowDeg = props.walkPose?.backElbowDeg ?? -20;

  const weaponAngleDeg = props.strikePose
    ? 180 - props.strikePose.weaponAngleDeg + 10
    : props.clashPose?.active
      ? -18 + Math.max(0, props.clashPose.staggerLeanDeg * facing) * 0.55
      : hasClashGuard
        ? -18
        : 14;

  const torsoLeanRad = (torsoLeanDeg * Math.PI) / 180;
  const fThighRad = (fThighDeg * Math.PI) / 180;
  const fKneeRad = (-fKneeDeg * Math.PI) / 180;
  const bThighRad = (bThighDeg * Math.PI) / 180;
  const bKneeRad = (-bKneeDeg * Math.PI) / 180;
  const plantedDrop = Math.max(
    0.5 * Math.cos(fThighRad) + 0.52 * Math.cos(fThighRad + fKneeRad),
    0.5 * Math.cos(bThighRad) + 0.52 * Math.cos(bThighRad + bKneeRad)
  );
  const hipY = Math.max(0.75, plantedDrop - 0.03 / Math.max(0.25, scale) + hipBobY + crouchY + breathY);
  const torsoLen = 0.78;
  const shoulderX = Math.sin(torsoLeanRad) * torsoLen;
  const shoulderY = hipY + Math.cos(torsoLeanRad) * torsoLen;

  const [fElbowX, fElbowY] = limbEnd(shoulderX + 0.05, shoulderY - 0.04, 0.36, fShoulderDeg + torsoLeanDeg * 0.4);
  const [fHandX, fHandY] = limbEnd(fElbowX, fElbowY, 0.34, fShoulderDeg + fElbowDeg);

  return {
    posX,
    posY: y,
    posZ: z,
    scale,
    facing,
    weapon,
    hipY,
    torsoLeanRad,
    shoulderX,
    shoulderY,
    headPitchRad: -((props.dramaPose?.headPitchDeg ?? 0) * Math.PI) / 180,
    fThighRad,
    fKneeRad,
    bThighRad,
    bKneeRad,
    fShoulderRad: (fShoulderDeg * Math.PI) / 180,
    fElbowRad: (fElbowDeg * Math.PI) / 180,
    bShoulderRad: (bShoulderDeg * Math.PI) / 180,
    bElbowRad: (bElbowDeg * Math.PI) / 180,
    fHandX,
    fHandY,
    weaponRad: (weaponAngleDeg * Math.PI) / 180,
  };
}

const SWORD_MESH_OFFSET_Y = 0.48;
const SWORD_MESH_SCALE = 1.15;
const SWORD_TIP_SHAPE_Y = 0.75;
const WEAPON_LOCAL_Z = 0.21;

export function evalPopUpWeaponWorld(props: PopUpFigureProps): {
  readonly handPos: [number, number, number];
  readonly bladeMidPos: [number, number, number];
  readonly tipPos: [number, number, number];
} {
  const rig = resolvePopUpRig(props);
  const toWorld = (localY: number): [number, number, number] => {
    const lx = rig.fHandX - localY * Math.sin(rig.weaponRad);
    const ly = rig.fHandY + localY * Math.cos(rig.weaponRad);
    return [rig.posX + rig.facing * rig.scale * lx, rig.posY + rig.scale * ly, rig.posZ + rig.scale * WEAPON_LOCAL_Z];
  };
  const midLocal = rig.weapon === 'halberd' ? 0.84 : SWORD_MESH_OFFSET_Y + 0.14;
  const tipLocal = rig.weapon === 'halberd' ? 1.15 : SWORD_MESH_OFFSET_Y + SWORD_MESH_SCALE * SWORD_TIP_SHAPE_Y;
  return {
    handPos: toWorld(0),
    bladeMidPos: toWorld(midLocal),
    tipPos: toWorld(tipLocal),
  };
}

export const PopUpFigure: React.FC<PopUpFigureProps> = (props) => {
  const {
    enterFrame = 1,
    bodyHex = POPUP_PALETTE.slateIndigo,
    accentHex = POPUP_PALETTE.antiqueGold,
    showHalo = true,
    strikePose,
    clashPose,
    lightPreset = 'golden-hour',
  } = props;
  const {frame} = useFilm();
  const rig = resolvePopUpRig(props);
  const {angle: hinge} = evalPopUpHingeAngle(frame, enterFrame, 0, -Math.PI * 0.44);
  const cloakWave = Math.sin(frame * 0.14 + rig.posX * 0.5) * 0.08;

  const {torso, head, thigh, shin, arm, sash, sword, haloCard} = useMemo(() => {
    const torsoPts: Point2D[] = [
      [-0.34, 0],
      [0.34, 0],
      [0.42, 0.78],
      [0, 0.88],
      [-0.42, 0.78],
    ];
    const headPts: Point2D[] = [
      [-0.18, 0],
      [0.18, 0],
      [0.21, 0.32],
      [0.04, 0.5],
      [-0.22, 0.34],
    ];
    const sashPts = makeRectPoints(0.18, 0.72);
    const swordPts = makeSwordPoints();
    const haloOuter = makeRingPoints(1.42, 36, 1.65);
    const haloInner = makeCircleHolePoints(1.22, 32, 1.65);

    return {
      torso: buildCardMeshBundle({
        pts: torsoPts,
        thickness: 0.085,
        baseColor: bodyHex,
        seed: `fig-torso-${bodyHex}`,
        folds: [],
        edgeWidth: 0.05,
        lightPreset,
        pxPerUnit: 88,
        paint: (P) => {
          P.fill(bodyHex, 0.05);
          P.layer((g) => {
            // Layered paper lapel & waist belt
            g.fillStyle = shadePaper(bodyHex, 0.18);
            g.beginPath();
            g.moveTo(-0.22, 0.8);
            g.lineTo(0, 0.42);
            g.lineTo(0.22, 0.8);
            g.closePath();
            g.fill();
            g.fillStyle = accentHex;
            g.fillRect(-0.36, 0.1, 0.72, 0.12);
          });
        },
      }),
      head: buildCardMeshBundle({
        pts: headPts,
        thickness: 0.08,
        baseColor: POPUP_PALETTE.parchment,
        seed: `fig-head-${bodyHex}`,
        folds: [],
        edgeWidth: 0.045,
        lightPreset,
        pxPerUnit: 92,
        paint: (P) => {
          P.fill(POPUP_PALETTE.parchment, 0.04);
          P.layer((g) => {
            // Hair crown + ribbon headband
            g.fillStyle = shadePaper(bodyHex, -0.2);
            g.fillRect(-0.22, 0.25, 0.44, 0.26);
            g.fillStyle = accentHex;
            g.fillRect(-0.21, 0.23, 0.42, 0.06);
          });
        },
      }),
      thigh: buildCardMeshBundle({
        pts: makeCapsulePoints(0.24, 0.54),
        thickness: 0.072,
        baseColor: shadePaper(bodyHex, -0.06),
        seed: `fig-thigh-${bodyHex}`,
        folds: [],
        edgeWidth: 0.04,
        lightPreset,
        pxPerUnit: 80,
      }),
      shin: buildCardMeshBundle({
        pts: makeCapsulePoints(0.2, 0.52),
        thickness: 0.072,
        baseColor: POPUP_PALETTE.warmUmber,
        seed: `fig-shin-${bodyHex}`,
        folds: [],
        edgeWidth: 0.04,
        lightPreset,
        pxPerUnit: 80,
      }),
      arm: buildCardMeshBundle({
        pts: makeCapsulePoints(0.18, 0.37),
        thickness: 0.065,
        baseColor: shadePaper(bodyHex, 0.06),
        seed: `fig-arm-${bodyHex}`,
        folds: [],
        edgeWidth: 0.038,
        lightPreset,
        pxPerUnit: 80,
      }),
      sash: buildCardMeshBundle({
        pts: sashPts,
        thickness: 0.045,
        baseColor: accentHex,
        seed: `fig-sash-${accentHex}`,
        folds: ['top'],
        edgeWidth: 0.036,
        lightPreset,
        pxPerUnit: 76,
      }),
      sword: buildCardMeshBundle({
        pts: swordPts,
        thickness: 0.052,
        baseColor: accentHex,
        seed: `fig-sword-${accentHex}`,
        folds: [],
        edgeWidth: 0.042,
        lightPreset,
        pxPerUnit: 96,
        paint: (P) => {
          P.fill(accentHex, 0.06);
          P.layer((g) => {
            g.fillStyle = POPUP_PALETTE.cream;
            g.fillRect(-0.03, -0.3, 0.06, 0.92);
            g.fillStyle = POPUP_PALETTE.warmUmber;
            g.fillRect(-0.22, -0.48, 0.44, 0.08);
          });
        },
      }),
      haloCard: buildCardMeshBundle({
        pts: haloOuter,
        holes: [haloInner],
        thickness: 0.055,
        baseColor: accentHex,
        seed: `fig-halo-${accentHex}`,
        folds: [],
        edgeWidth: 0.045,
        lightPreset,
        pxPerUnit: 84,
      }),
    };
  }, [bodyHex, accentHex, lightPreset]);

  return (
    <group
      position={[rig.posX, rig.posY, rig.posZ]}
      scale={[rig.facing * rig.scale, rig.scale, rig.scale]}
      rotation={[hinge * 0.35, 0, 0]}
    >
      {/* Die-cut scalloped cardstock ring halo behind figure */}
      {showHalo && (
        <mesh position={[0, 0, -0.36]} geometry={haloCard.geometry} material={haloCard.materials} castShadow receiveShadow />
      )}

      {/* Back leg */}
      <group position={[-0.1, rig.hipY, -0.095]} rotation={[0, 0, rig.bThighRad]}>
        <mesh geometry={thigh.geometry} material={thigh.materials} castShadow receiveShadow />
        <group position={[0, -0.5, 0.01]} rotation={[0, 0, rig.bKneeRad]}>
          <mesh geometry={shin.geometry} material={shin.materials} castShadow receiveShadow />
        </group>
      </group>

      {/* Back arm */}
      <group
        position={[rig.shoulderX - 0.1, rig.shoulderY, -0.115]}
        rotation={[0, 0, rig.bShoulderRad + rig.torsoLeanRad * 0.4]}
      >
        <mesh geometry={arm.geometry} material={arm.materials} castShadow receiveShadow />
        <group position={[0, -0.35, 0]} rotation={[0, 0, rig.bElbowRad]}>
          <mesh geometry={arm.geometry} material={arm.materials} castShadow receiveShadow />
        </group>
      </group>

      {/* Torso + folded sash */}
      <group position={[0, rig.hipY, 0]} rotation={[0, 0, -rig.torsoLeanRad]}>
        <mesh geometry={torso.geometry} material={torso.materials} castShadow receiveShadow />
        <mesh
          position={[-0.18, 0.12, -0.065]}
          rotation={[0, 0, 0.28 + cloakWave]}
          geometry={sash.geometry}
          material={sash.materials}
          castShadow
          receiveShadow
        />
      </group>

      {/* Head */}
      <group position={[rig.shoulderX, rig.shoulderY + 0.08, 0.025]} rotation={[0, 0, rig.headPitchRad]}>
        <mesh geometry={head.geometry} material={head.materials} castShadow receiveShadow />
      </group>

      {/* Front leg */}
      <group position={[0.1, rig.hipY, 0.095]} rotation={[0, 0, rig.fThighRad]}>
        <mesh geometry={thigh.geometry} material={thigh.materials} castShadow receiveShadow />
        <group position={[0, -0.5, 0.01]} rotation={[0, 0, rig.fKneeRad]}>
          <mesh geometry={shin.geometry} material={shin.materials} castShadow receiveShadow />
        </group>
      </group>

      {/* Front arm */}
      <group
        position={[rig.shoulderX + 0.05, rig.shoulderY - 0.04, 0.135]}
        rotation={[0, 0, rig.fShoulderRad + rig.torsoLeanRad * 0.4]}
      >
        <mesh geometry={arm.geometry} material={arm.materials} castShadow receiveShadow />
        <group position={[0, -0.35, 0.02]} rotation={[0, 0, rig.fElbowRad]}>
          <mesh geometry={arm.geometry} material={arm.materials} castShadow receiveShadow />
        </group>
      </group>

      {rig.weapon !== 'none' && (
        <group position={[rig.fHandX, rig.fHandY, WEAPON_LOCAL_Z]} rotation={[0, 0, rig.weaponRad]}>
          <mesh
            position={[0, SWORD_MESH_OFFSET_Y, 0]}
            scale={[SWORD_MESH_SCALE, SWORD_MESH_SCALE, SWORD_MESH_SCALE]}
            geometry={sword.geometry}
            material={sword.materials}
            castShadow
            receiveShadow
          />
        </group>
      )}

      {/* Paper-cut slash ribbon & confetti sparks */}
      {strikePose?.slashTrail.visible && (
        <mesh
          position={[rig.fHandX, rig.fHandY, 0.24]}
          rotation={[0, 0, ((strikePose.slashTrail.startDeg + strikePose.slashTrail.endDeg) * Math.PI) / 360]}
        >
          <ringGeometry args={[0.72, 1.06, 24, 1, 0, Math.PI * 0.95]} />
          <meshBasicMaterial
            color="#fff3d4"
            transparent
            opacity={strikePose.slashTrail.opacity * 0.72}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {strikePose && strikePose.impactIntensity > 0.02 && (
        <group
          position={[
            rig.fHandX - Math.sin(rig.weaponRad) * 0.62,
            rig.fHandY + Math.cos(rig.weaponRad) * 0.62,
            0.27,
          ]}
        >
          {strikePose.sparks.slice(0, 10).map((sp, i) => {
            const rad = (sp.angleDeg * Math.PI) / 180;
            const rDist = sp.len * 0.014 * (1.2 - strikePose.impactIntensity * 0.4);
            return (
              <mesh
                key={i}
                position={[Math.cos(rad) * rDist, -Math.sin(rad) * rDist, 0]}
                rotation={[0, 0, -rad]}
              >
                <boxGeometry args={[0.24, 0.04, 0.035]} />
                <meshBasicMaterial color={sp.hot ? '#fff8e8' : '#f0b84b'} transparent opacity={sp.opacity} />
              </mesh>
            );
          })}
        </group>
      )}

      {clashPose?.active && clashPose.flash > 0.05 && (
        <mesh position={[0, 1.3, 0.24]}>
          <sphereGeometry args={[0.34 * clashPose.flash, 12, 12]} />
          <meshBasicMaterial color="#fff3d6" transparent opacity={clashPose.flash * 0.62} />
        </mesh>
      )}
    </group>
  );
};

export interface PopUpSealChainProps {
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  readonly z?: number;
  readonly links?: number;
  readonly sag?: number;
  readonly cutIndex?: number;
  readonly cutFrame: number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpSealChain: React.FC<PopUpSealChainProps> = ({
  ax,
  ay,
  bx,
  by,
  z = 0.26,
  links = 14,
  sag = 0.22,
  cutIndex,
  cutFrame,
  lightPreset = 'golden-hour',
}) => {
  const {frame} = useFilm();
  const pxScale = 200;
  const spec: ChainSpec = useMemo(
    () => ({
      ax: ax * pxScale,
      ay: -ay * pxScale,
      bx: bx * pxScale,
      by: -by * pxScale,
      links,
      sag: sag * pxScale,
      ...(cutIndex !== undefined ? {cutIndex} : {}),
      cutFrame,
      gravity: 1120,
    }),
    [ax, ay, bx, by, links, sag, cutIndex, cutFrame]
  );
  const chain = evalSeverableChain(frame, spec);
  const {linkGeo, linkMat, shardMat, edgeMat} = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.18, -0.065);
    shape.lineTo(0.18, -0.065);
    shape.lineTo(0.18, 0.065);
    shape.lineTo(-0.18, 0.065);
    shape.closePath();
    const paper = createSharedPaperTextures({seed: 'chain-paper', color: '#f3ead9'});
    return {
      linkGeo: new THREE.ExtrudeGeometry(shape, {depth: 0.06, bevelEnabled: false}),
      linkMat: createPaperMaterial({
        color: '#2e3a4d',
        map: paper.map,
        normalMap: paper.normalMap,
        normalScale: 0.5,
        lightPreset,
      }),
      shardMat: createPaperMaterial({
        color: POPUP_PALETTE.antiqueGold,
        map: paper.map,
        normalMap: paper.normalMap,
        normalScale: 0.4,
        lightPreset,
      }),
      edgeMat: createPaperMaterial({
        color: edgeColorFor('#2e3a4d'),
        map: paper.map,
        normalMap: paper.normalMap,
        normalScale: 0.25,
        lightPreset,
      }),
    };
  }, [lightPreset]);

  return (
    <group>
      {chain.links.map((lk, idx) => (
        <mesh
          key={idx}
          geometry={linkGeo}
          position={[lk.x / pxScale, -lk.y / pxScale, z + (lk.side === 'shard' ? 0.14 : 0)]}
          rotation={[0, 0, -(lk.angleDeg * Math.PI) / 180]}
          scale={lk.side === 'shard' ? [0.48, 0.48, 0.65] : [1, 1, 1]}
          material={lk.side === 'shard' ? shardMat : [linkMat, edgeMat]}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
};

export interface PopUpSwordSwarmProps {
  readonly count?: number;
  readonly enterFrame?: number;
  readonly strikePose?: StrikePose;
  readonly targetPos?: readonly [number, number, number];
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpSwordSwarm: React.FC<PopUpSwordSwarmProps> = ({
  count = 10,
  enterFrame = 1,
  strikePose,
  targetPos = [1.8, 0.2, 0.25],
  lightPreset = 'golden-hour',
}) => {
  const {frame} = useFilm();
  const pop = springTo(frame, enterFrame, 0, 1, SPRING.snappy);
  const bundle = useMemo(
    () =>
      buildCardMeshBundle({
        pts: makeSwordPoints(),
        thickness: 0.05,
        baseColor: POPUP_PALETTE.antiqueGold,
        seed: 'swarm-gold-sword',
        folds: [],
        edgeWidth: 0.04,
        lightPreset,
        pxPerUnit: 88,
        paint: (P) => {
          P.fill(POPUP_PALETTE.antiqueGold, 0.06);
          P.layer((g) => {
            g.fillStyle = POPUP_PALETTE.cream;
            g.fillRect(-0.03, -0.32, 0.06, 0.94);
            g.fillStyle = POPUP_PALETTE.cinnabar;
            g.fillRect(-0.22, -0.48, 0.44, 0.08);
          });
        },
      }),
    [lightPreset]
  );

  const drive =
    strikePose?.phase === 'slash'
      ? 0.55
      : strikePose?.phase === 'impact' || strikePose?.phase === 'followThrough'
        ? 0.88
        : 0;

  return (
    <group scale={[pop, pop, pop]}>
      {Array.from({length: count}, (_, i) => {
        const side = i < Math.ceil(count / 2) ? -1 : 1;
        const k = i % Math.max(1, Math.ceil(count / 2));
        const ampX = strikePose ? 0.16 : 0.2;
        const ampY = strikePose ? 0.14 : 0.18;
        const baseX = side * (1.75 + k * 0.62) + Math.cos(frame * 0.05 + i * 0.75) * ampX;
        const baseY = 0.85 + (k % 3) * 0.75 + Math.sin(frame * 0.08 + i * 0.75) * ampY;
        const baseZ = 0.45 + (k % 2) * 0.7;
        const xOff = baseX + (targetPos[0] - baseX) * drive * 0.65;
        const yOff = baseY + (targetPos[1] - baseY) * drive * 0.5;
        const zOff = baseZ + (targetPos[2] - baseZ) * drive * 0.4;
        const sc = 0.72 + (k % 3) * 0.14;
        const aimAng =
          drive > 0.05
            ? Math.atan2(targetPos[1] - yOff, targetPos[0] - xOff) - Math.PI / 2
            : side > 0
              ? -0.35
              : 0.35;
        return (
          <mesh
            key={i}
            geometry={bundle.geometry}
            material={bundle.materials}
            position={[xOff, yOff, zOff]}
            rotation={[0.2, 0.25, aimAng]}
            scale={[sc, sc, sc]}
            castShadow
            receiveShadow
          />
        );
      })}
    </group>
  );
};

export interface PopUpAtmosphereProps {
  readonly count?: number;
  readonly seed?: string;
  readonly color?: string;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpAtmosphere: React.FC<PopUpAtmosphereProps> = ({
  count = 14,
  seed = 'petals',
  color = '#f4d99e',
  lightPreset = 'golden-hour',
}) => {
  const {frame} = useFilm();
  const particles = useMemo(() => {
    const rng = mulberry32(hashSeed('popup-atmo', seed));
    return Array.from({length: count}, (_, i) => ({
      id: i,
      x0: (rng() - 0.5) * 15,
      y0: -0.6 + rng() * 4.4,
      z0: -3.0 + rng() * 5.4,
      speedX: 0.018 + rng() * 0.016,
      speedY: 0.008 + rng() * 0.01,
      phase: rng() * Math.PI * 2,
      size: 0.075 + rng() * 0.055,
    }));
  }, [count, seed]);

  const {geo, mat} = useMemo(() => {
    const paper = createSharedPaperTextures({seed: 'petal-sheet', color: '#f3ead9'});
    return {
      geo: new THREE.BoxGeometry(1, 0.65, 0.14),
      mat: createPaperMaterial({
        color,
        map: paper.map,
        normalMap: paper.normalMap,
        normalScale: 0.3,
        lightPreset,
      }),
    };
  }, [color, lightPreset]);

  return (
    <group>
      {particles.map((pt) => {
        const px = ((pt.x0 + frame * pt.speedX + 8.5) % 17) - 8.5;
        const py = pt.y0 + Math.sin(frame * 0.045 + pt.phase) * 0.32;
        const pz = pt.z0 + Math.cos(frame * 0.035 + pt.phase) * 0.25;
        return (
          <mesh
            key={pt.id}
            geometry={geo}
            material={mat}
            position={[px, py, pz]}
            rotation={[frame * 0.03 + pt.phase, frame * 0.04, pt.phase]}
            scale={[pt.size, pt.size, pt.size]}
          />
        );
      })}
    </group>
  );
};

export {PopUpCard};
