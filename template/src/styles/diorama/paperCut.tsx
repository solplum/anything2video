import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {
  hashSeed,
  mulberry32,
  SPRING,
  springTo,
  useFilm,
  type CameraState,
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
import {DeterministicThreeCanvas, orbitPosition} from '../../core/three';

export type PaperCutSound =
  | 'paper_pop'
  | 'sword_chime'
  | 'camera_shutter'
  | 'footstep_gravel'
  | 'blade_clash'
  | 'chain_snap';

export function emitPaperCutEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: PaperCutSound; frame: number; gain?: number; pan?: number; duration?: number}>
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

export function makeKraftPaperTexture(seedKey: string, baseHex: string, veinHex: string): THREE.Texture {
  const size = 128;
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    tex.needsUpdate = true;
    return tex;
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  const rng = mulberry32(hashSeed('papercut-tex', seedKey));
  for (let i = 0; i < 240; i++) {
    ctx.strokeStyle = veinHex;
    ctx.globalAlpha = 0.08 + rng() * 0.14;
    ctx.lineWidth = 0.7 + rng() * 1.1;
    const x = rng() * size;
    const y = rng() * size;
    const ang = rng() * Math.PI * 2;
    const len = 6 + rng() * 16;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function makePaperWaveShape(width: number, height: number, amp: number, phase: number): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, -height / 2);
  shape.lineTo(width / 2, -height / 2);
  shape.lineTo(width / 2, 0);
  const steps = 36;
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const x = -width / 2 + t * width;
    const y = Math.sin(t * Math.PI * 4 + phase) * amp + Math.cos(t * Math.PI * 8 + phase) * amp * 0.3;
    shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

export function makePaperHeroShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.72, 0);
  s.lineTo(0.72, 0);
  s.lineTo(0.48, 0.78);
  s.lineTo(0.86, 1.02);
  s.lineTo(0.42, 1.38);
  s.lineTo(0.22, 1.54);
  s.lineTo(0.26, 1.82);
  s.lineTo(0.08, 2.02);
  s.lineTo(0.04, 2.2);
  s.lineTo(-0.08, 2.04);
  s.lineTo(-0.26, 1.82);
  s.lineTo(-0.22, 1.54);
  s.lineTo(-0.42, 1.38);
  s.lineTo(-0.86, 1.02);
  s.lineTo(-0.48, 0.78);
  s.closePath();
  return s;
}

function makeTotemShape(w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.5, 0);
  s.lineTo(w * 0.5, 0);
  s.lineTo(w * 0.36, h * 0.72);
  s.lineTo(w * 0.44, h * 0.8);
  s.lineTo(0, h);
  s.lineTo(-w * 0.44, h * 0.8);
  s.lineTo(-w * 0.36, h * 0.72);
  s.closePath();
  return s;
}

function makeSwordShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0.75);
  s.lineTo(0.11, 0.25);
  s.lineTo(0.08, -0.35);
  s.lineTo(0.24, -0.4);
  s.lineTo(0.24, -0.48);
  s.lineTo(0.06, -0.48);
  s.lineTo(0.06, -0.75);
  s.lineTo(-0.06, -0.75);
  s.lineTo(-0.06, -0.48);
  s.lineTo(-0.24, -0.48);
  s.lineTo(-0.24, -0.4);
  s.lineTo(-0.08, -0.35);
  s.lineTo(-0.11, 0.25);
  s.closePath();
  return s;
}

function PaperCutCamera({
  azimuth,
  elevation,
  zoom,
  target,
  rollDeg = 0,
}: {
  azimuth: number;
  elevation: number;
  zoom: number;
  target: [number, number, number];
  rollDeg?: number;
}) {
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  const invalidate = useThree((s) => s.invalidate);
  const pos = orbitPosition(16, azimuth, elevation, target);
  React.useLayoutEffect(() => {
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

export interface PaperCutTheaterStageProps {
  readonly azimuth?: number;
  readonly elevation?: number;
  readonly zoom?: number;
  readonly target?: [number, number, number];
  readonly camera?: CameraState;
  readonly children?: React.ReactNode;
}

export const PaperCutTheaterStage: React.FC<PaperCutTheaterStageProps> = ({
  azimuth,
  elevation,
  zoom,
  target,
  camera,
  children,
}) => {
  const {frame, width, height} = useFilm();
  const autoAz =
    azimuth ??
    (camera ? 0.08 + ((camera.cx - 960) / 960) * 0.44 : 0.14 + Math.sin(frame * 0.025) * 0.14);
  const autoEl =
    elevation ??
    (camera ? 0.24 + ((540 - camera.cy) / 540) * 0.14 : 0.32 + Math.cos(frame * 0.02) * 0.05);
  const baseZoom = width < 1200 ? 92 : 120;
  const autoZoom = zoom ?? (camera ? baseZoom * camera.zoom : (width < 1200 ? 92 : 132));
  const resolvedTarget: [number, number, number] =
    target ??
    (camera ? [(camera.cx - 960) / 150, 0.38 - (camera.cy - 540) / 155, 0] : [0, 0.55, 0]);
  const rollDeg = camera?.rot ?? 0;

  if (typeof window === 'undefined') {
    return (
      <div
        data-papercut-stage="ssr"
        style={{
          position: 'relative',
          width,
          height,
          background: 'radial-gradient(circle at 50% 38%, #283554, #0E1322 76%)',
        }}
      />
    );
  }
  if (typeof WebGLRenderingContext === 'undefined') {
    throw new Error('PaperCutTheaterStage requires WebGLRenderingContext in browser renders');
  }

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        background: 'radial-gradient(circle at 50% 38%, #283554, #0E1322 76%)',
      }}
    >
      <DeterministicThreeCanvas orthographic camera={{near: 0.1, far: 100}}>
        <PaperCutCamera azimuth={autoAz} elevation={autoEl} zoom={autoZoom} target={resolvedTarget} rollDeg={rollDeg} />
        <hemisphereLight args={['#FFEAD0', '#2E283D', 1.4]} />
        <directionalLight position={[4, 9, 6]} intensity={2.2} color="#FFF2D6" />
        <directionalLight position={[-6, 4, -4]} intensity={0.95} color="#7DA8E0" />
        <mesh position={[0, -1.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[48, 48]} />
          <meshStandardMaterial color="#121828" roughness={0.94} />
        </mesh>
        {children}
      </DeterministicThreeCanvas>
    </div>
  );
};

export const StageSpotlightCone: React.FC<{
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly color?: string;
  readonly opacity?: number;
}> = ({x = 0, y = 2.4, z = -0.4, color = '#F7C56E', opacity = 0.12}) => (
  <mesh position={[x, y, z]}>
    <coneGeometry args={[4.6, 8.4, 32, 1, true]} />
    <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} />
  </mesh>
);

export const PaperCutWaveLayer: React.FC<{
  readonly z: number;
  readonly y?: number;
  readonly phase?: number;
  readonly baseHex?: string;
}> = ({z, y = -0.45, phase = 0.6, baseHex = '#1F304D'}) => {
  const {frame} = useFilm();
  const {geo, faceMat, edgeMat} = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(makePaperWaveShape(28, 2.0, 0.32, phase), {depth: 0.09, bevelEnabled: false});
    const tex = makeKraftPaperTexture(`wave-${baseHex}-${phase}`, baseHex, '#6285B5');
    return {
      geo: g,
      faceMat: new THREE.MeshStandardMaterial({map: tex, roughness: 0.88}),
      edgeMat: new THREE.MeshStandardMaterial({color: '#EFE4CC', roughness: 0.85}),
    };
  }, [baseHex, phase]);

  return (
    <mesh
      geometry={geo}
      position={[Math.sin(frame * 0.05 + phase) * 0.18, y, z]}
      rotation={[0, 0, Math.sin(frame * 0.04 + phase) * 0.014]}
      material={[faceMat, edgeMat]}
    />
  );
};

export const PaperCutTotem: React.FC<{
  readonly x: number;
  readonly z: number;
  readonly enterFrame?: number;
}> = ({x, z, enterFrame = 1}) => {
  const {frame} = useFilm();
  const hinge = springTo(frame, enterFrame, -Math.PI * 0.48, 0, SPRING.bouncy);
  const {geo, faceMat, edgeMat} = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(makeTotemShape(1.5, 4.4), {depth: 0.1, bevelEnabled: false});
    const tex = makeKraftPaperTexture('totem-violet', '#3A2352', '#C49A52');
    return {
      geo: g,
      faceMat: new THREE.MeshStandardMaterial({map: tex, roughness: 0.82}),
      edgeMat: new THREE.MeshStandardMaterial({color: '#EFE4CC', roughness: 0.85}),
    };
  }, []);

  return (
    <group position={[x, -1.25, z]} rotation={[hinge, 0, 0]}>
      <mesh geometry={geo} material={[faceMat, edgeMat]} />
    </group>
  );
};

export interface PaperCutStandeeProps {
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
}

interface ResolvedPaperCutRig {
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

function paperLimbEnd(sx: number, sy: number, len: number, degFromDown: number): [number, number] {
  const rad = (degFromDown * Math.PI) / 180;
  return [sx + Math.sin(rad) * len, sy - Math.cos(rad) * len];
}

export function resolvePaperCutRig(props: PaperCutStandeeProps): ResolvedPaperCutRig {
  const x = props.x ?? 0;
  const y = props.y ?? -0.3;
  const z = props.z ?? 0.25;
  const scale = props.scale ?? 1;
  const facing: 1 | -1 = props.facing ?? props.walkPose?.facing ?? 1;
  const weapon = props.weapon ?? 'sword';
  const pxScale = RIG_SCALE;

  const hipBobY = -(props.walkPose?.hipBobY ?? 0) * pxScale;
  const crouchY = -((props.strikePose?.crouchY ?? 0) + (props.clashPose?.crouchY ?? 0)) * pxScale;
  const breathY = -(props.dramaPose?.breathY ?? 0) * pxScale * 0.8;
  const posX = x + (props.clashPose?.offsetX ?? 0) * pxScale;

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

  const [fElbowX, fElbowY] = paperLimbEnd(shoulderX + 0.05, shoulderY - 0.04, 0.36, fShoulderDeg + torsoLeanDeg * 0.4);
  const [fHandX, fHandY] = paperLimbEnd(fElbowX, fElbowY, 0.34, fShoulderDeg + fElbowDeg);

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
const WEAPON_LOCAL_Z = 0.16;

export function evalPaperCutWeaponWorld(props: PaperCutStandeeProps): {
  readonly handPos: [number, number, number];
  readonly bladeMidPos: [number, number, number];
  readonly tipPos: [number, number, number];
} {
  const rig = resolvePaperCutRig(props);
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

function makeCapsuleRectShape(w: number, lenDown: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.5, 0.04);
  s.lineTo(w * 0.5, 0.04);
  s.lineTo(w * 0.42, -lenDown);
  s.lineTo(-w * 0.42, -lenDown);
  s.closePath();
  return s;
}

export const PaperCutStandee: React.FC<PaperCutStandeeProps> = (props) => {
  const {
    x = 0,
    y = -0.3,
    z = 0.25,
    scale = 1,
    enterFrame = 1,
    bodyHex = '#162033',
    accentHex = '#E5B24C',
    showHalo = true,
    walkPose,
    strikePose,
    dramaPose,
    clashPose,
  } = props;
  const {frame} = useFilm();
  const isKinetic = Boolean(walkPose || strikePose || dramaPose || clashPose || props.weapon !== undefined);
  const hinge = springTo(frame, enterFrame, -Math.PI * 0.45, 0, SPRING.bouncy);
  const floatY = isKinetic ? 0 : Math.sin(frame * 0.09) * 0.06;

  const {heroGeo, heroMat, goldMat, edgeMat, thighGeo, shinGeo, armGeo, torsoGeo, headGeo, swordGeo} = useMemo(() => {
    const hg = new THREE.ExtrudeGeometry(makePaperHeroShape(), {depth: 0.1, bevelEnabled: false});
    const heroKey = bodyHex === '#162033' ? 'standee-hero' : `standee-hero-${bodyHex}`;
    const goldKey = accentHex === '#E5B24C' ? 'standee-gold' : `standee-gold-${accentHex}`;
    const heroTex = makeKraftPaperTexture(heroKey, bodyHex, '#4B648E');
    const goldTex = makeKraftPaperTexture(goldKey, accentHex, '#FFF0B8');

    const tShape = new THREE.Shape();
    tShape.moveTo(-0.34, 0);
    tShape.lineTo(0.34, 0);
    tShape.lineTo(0.42, 0.78);
    tShape.lineTo(0, 0.88);
    tShape.lineTo(-0.42, 0.78);
    tShape.closePath();

    const hShape = new THREE.Shape();
    hShape.moveTo(-0.18, 0);
    hShape.lineTo(0.18, 0);
    hShape.lineTo(0.21, 0.32);
    hShape.lineTo(0.05, 0.48);
    hShape.lineTo(-0.22, 0.34);
    hShape.closePath();

    return {
      heroGeo: hg,
      heroMat: new THREE.MeshStandardMaterial({map: heroTex, roughness: 0.78}),
      goldMat: new THREE.MeshStandardMaterial({
        map: goldTex,
        emissive: accentHex === '#E5B24C' ? '#D49A30' : accentHex,
        emissiveIntensity: accentHex === '#E5B24C' ? 0.55 : 0.42,
        roughness: 0.45,
      }),
      edgeMat: new THREE.MeshStandardMaterial({color: '#EFE4CC', roughness: 0.85}),
      thighGeo: new THREE.ExtrudeGeometry(makeCapsuleRectShape(0.24, 0.54), {depth: 0.08, bevelEnabled: false}),
      shinGeo: new THREE.ExtrudeGeometry(makeCapsuleRectShape(0.20, 0.52), {depth: 0.08, bevelEnabled: false}),
      armGeo: new THREE.ExtrudeGeometry(makeCapsuleRectShape(0.18, 0.37), {depth: 0.07, bevelEnabled: false}),
      torsoGeo: new THREE.ExtrudeGeometry(tShape, {depth: 0.10, bevelEnabled: false}),
      headGeo: new THREE.ExtrudeGeometry(hShape, {depth: 0.09, bevelEnabled: false}),
      swordGeo: new THREE.ExtrudeGeometry(makeSwordShape(), {depth: 0.05, bevelEnabled: false}),
    };
  }, [bodyHex, accentHex]);

  if (!isKinetic) {
    return (
      <group position={[x, y + floatY, z]}>
        {showHalo && (
          <mesh position={[0, 1.65, -0.28]}>
            <torusGeometry args={[1.42, 0.075, 12, 48]} />
            <primitive object={goldMat} attach="material" />
          </mesh>
        )}
        <mesh geometry={heroGeo} position={[0, 0.05, 0]} rotation={[hinge * 0.4, 0, 0]} material={[heroMat, edgeMat]} />
      </group>
    );
  }

  const rig = resolvePaperCutRig(props);
  const cloakWave = Math.sin(frame * 0.14 + rig.posX * 0.5) * 0.08;

  return (
    <group
      position={[rig.posX, rig.posY, rig.posZ]}
      scale={[rig.facing * rig.scale, rig.scale, rig.scale]}
      rotation={[hinge * 0.35, 0, 0]}
    >
      {showHalo && (
        <mesh position={[0, 1.65, -0.32]}>
          <torusGeometry args={[1.38, 0.07, 12, 48]} />
          <primitive object={goldMat} attach="material" />
        </mesh>
      )}

      {/* Back leg */}
      <group position={[-0.1, rig.hipY, -0.06]} rotation={[0, 0, rig.bThighRad]}>
        <mesh geometry={thighGeo} material={[heroMat, edgeMat]} />
        <group position={[0, -0.5, 0]} rotation={[0, 0, rig.bKneeRad]}>
          <mesh geometry={shinGeo} material={[heroMat, edgeMat]} />
        </group>
      </group>

      {/* Back arm */}
      <group position={[rig.shoulderX - 0.1, rig.shoulderY, -0.08]} rotation={[0, 0, rig.bShoulderRad + rig.torsoLeanRad * 0.4]}>
        <mesh geometry={armGeo} material={[heroMat, edgeMat]} />
        <group position={[0, -0.35, 0]} rotation={[0, 0, rig.bElbowRad]}>
          <mesh geometry={armGeo} material={[heroMat, edgeMat]} />
        </group>
      </group>

      {/* Torso + sash */}
      <group position={[0, rig.hipY, 0]} rotation={[0, 0, -rig.torsoLeanRad]}>
        <mesh geometry={torsoGeo} material={[heroMat, edgeMat]} />
        <mesh position={[-0.18, 0.42, -0.04]} rotation={[0, 0, 0.28 + cloakWave]}>
          <boxGeometry args={[0.16, 0.72, 0.04]} />
          <primitive object={goldMat} attach="material" />
        </mesh>
      </group>

      {/* Head */}
      <group position={[rig.shoulderX, rig.shoulderY + 0.08, 0.02]} rotation={[0, 0, rig.headPitchRad]}>
        <mesh geometry={headGeo} material={[heroMat, edgeMat]} />
      </group>

      {/* Front leg */}
      <group position={[0.1, rig.hipY, 0.06]} rotation={[0, 0, rig.fThighRad]}>
        <mesh geometry={thighGeo} material={[heroMat, edgeMat]} />
        <group position={[0, -0.5, 0]} rotation={[0, 0, rig.fKneeRad]}>
          <mesh geometry={shinGeo} material={[heroMat, edgeMat]} />
        </group>
      </group>

      {/* Front arm + extruded kraft sword */}
      <group position={[rig.shoulderX + 0.05, rig.shoulderY - 0.04, 0.1]} rotation={[0, 0, rig.fShoulderRad + rig.torsoLeanRad * 0.4]}>
        <mesh geometry={armGeo} material={[heroMat, edgeMat]} />
        <group position={[0, -0.35, 0.02]} rotation={[0, 0, rig.fElbowRad]}>
          <mesh geometry={armGeo} material={[heroMat, edgeMat]} />
        </group>
      </group>

      {rig.weapon !== 'none' && (
        <group position={[rig.fHandX, rig.fHandY, WEAPON_LOCAL_Z]} rotation={[0, 0, rig.weaponRad]}>
          <mesh position={[0, SWORD_MESH_OFFSET_Y, 0]} scale={[SWORD_MESH_SCALE, SWORD_MESH_SCALE, SWORD_MESH_SCALE]} geometry={swordGeo} material={[goldMat, edgeMat]} />
        </group>
      )}

      {/* Strike slash trail & starburst sparks */}
      {strikePose?.slashTrail.visible && (
        <mesh position={[rig.fHandX, rig.fHandY, 0.22]} rotation={[0, 0, ((strikePose.slashTrail.startDeg + strikePose.slashTrail.endDeg) * Math.PI) / 360]}>
          <ringGeometry args={[0.72, 1.08, 24, 1, 0, Math.PI * 0.95]} />
          <meshBasicMaterial color="#FFF3C8" transparent opacity={strikePose.slashTrail.opacity * 0.72} side={THREE.DoubleSide} />
        </mesh>
      )}

      {strikePose && strikePose.impactIntensity > 0.02 && (
        <group position={[rig.fHandX - Math.sin(rig.weaponRad) * 0.62, rig.fHandY + Math.cos(rig.weaponRad) * 0.62, 0.26]}>
          {strikePose.sparks.slice(0, 10).map((sp, i) => {
            const rad = (sp.angleDeg * Math.PI) / 180;
            const rDist = (sp.len * 0.014) * (1.2 - strikePose.impactIntensity * 0.4);
            return (
              <mesh key={i} position={[Math.cos(rad) * rDist, -Math.sin(rad) * rDist, 0]} rotation={[0, 0, -rad]}>
                <boxGeometry args={[0.24, 0.035, 0.03]} />
                <meshBasicMaterial color={sp.hot ? '#FFFFFF' : '#FFD464'} transparent opacity={sp.opacity} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Clash recoil flash */}
      {clashPose?.active && clashPose.flash > 0.05 && (
        <mesh position={[0, 1.3, 0.22]}>
          <sphereGeometry args={[0.38 * clashPose.flash, 12, 12]} />
          <meshBasicMaterial color="#FFF6D6" transparent opacity={clashPose.flash * 0.68} />
        </mesh>
      )}
    </group>
  );
};

export interface PaperCutSealChainProps {
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  readonly z?: number;
  readonly links?: number;
  readonly sag?: number;
  readonly cutIndex?: number;
  readonly cutFrame: number;
}

export const PaperCutSealChain: React.FC<PaperCutSealChainProps> = ({
  ax,
  ay,
  bx,
  by,
  z = 0.26,
  links = 14,
  sag = 0.22,
  cutIndex,
  cutFrame,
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
  const {linkMat, shardMat, edgeMat, linkGeo} = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.18, -0.06);
    shape.lineTo(0.18, -0.06);
    shape.lineTo(0.18, 0.06);
    shape.lineTo(-0.18, 0.06);
    shape.closePath();
    return {
      linkGeo: new THREE.ExtrudeGeometry(shape, {depth: 0.05, bevelEnabled: false}),
      linkMat: new THREE.MeshStandardMaterial({color: '#2B364C', roughness: 0.72, metalness: 0.25}),
      shardMat: new THREE.MeshStandardMaterial({color: '#F5C469', emissive: '#D49A30', emissiveIntensity: 0.45}),
      edgeMat: new THREE.MeshStandardMaterial({color: '#EFE4CC', roughness: 0.85}),
    };
  }, []);

  return (
    <group>
      {chain.links.map((lk, idx) => (
        <mesh
          key={idx}
          geometry={linkGeo}
          position={[lk.x / pxScale, -lk.y / pxScale, z + (lk.side === 'shard' ? 0.14 : 0)]}
          rotation={[0, 0, -(lk.angleDeg * Math.PI) / 180]}
          scale={lk.side === 'shard' ? [0.45, 0.45, 0.6] : [1, 1, 1]}
          material={lk.side === 'shard' ? shardMat : [linkMat, edgeMat]}
        />
      ))}
    </group>
  );
};

export interface PaperCutSwordSwarmProps {
  readonly count?: number;
  readonly enterFrame?: number;
  readonly strikePose?: StrikePose;
  readonly targetPos?: [number, number, number];
}

export const PaperCutSwordSwarm: React.FC<PaperCutSwordSwarmProps> = ({
  count = 10,
  enterFrame = 1,
  strikePose,
  targetPos = [1.8, 0.2, 0.25],
}) => {
  const {frame} = useFilm();
  const pop = springTo(frame, enterFrame, 0, 1, SPRING.snappy);
  const {swordGeo, swordMat, edgeMat} = useMemo(() => {
    const sg = new THREE.ExtrudeGeometry(makeSwordShape(), {depth: 0.04, bevelEnabled: false});
    const goldTex = makeKraftPaperTexture('sword-gold', '#E5B24C', '#FFF0B8');
    return {
      swordGeo: sg,
      swordMat: new THREE.MeshStandardMaterial({
        map: goldTex,
        emissive: '#C98A28',
        emissiveIntensity: 0.4,
        roughness: 0.42,
      }),
      edgeMat: new THREE.MeshStandardMaterial({color: '#EFE4CC', roughness: 0.85}),
    };
  }, []);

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
        const baseX = side * (2.4 + k * 0.9) + Math.cos(frame * 0.05 + i * 0.75) * ampX;
        const baseY = 0.7 + (k % 3) * 0.8 + Math.sin(frame * 0.08 + i * 0.75) * ampY;
        const baseZ = -0.6 + (k % 2) * 1.1;
        const xOff = baseX + (targetPos[0] - baseX) * drive * 0.65;
        const yOff = baseY + (targetPos[1] - baseY) * drive * 0.5;
        const zOff = baseZ + (targetPos[2] - baseZ) * drive * 0.4;
        const scale = 0.7 + (k % 3) * 0.14;
        const aimAng = drive > 0.05 ? Math.atan2(targetPos[1] - yOff, targetPos[0] - xOff) - Math.PI / 2 : side > 0 ? -0.35 : 0.35;
        return (
          <mesh
            key={i}
            geometry={swordGeo}
            position={[xOff, yOff, zOff]}
            rotation={[0.2, 0.25, aimAng]}
            scale={[scale, scale, scale]}
            material={[swordMat, edgeMat]}
          />
        );
      })}
    </group>
  );
};
