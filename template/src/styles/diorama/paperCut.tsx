import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {
  hashSeed,
  mulberry32,
  SPRING,
  springTo,
  useFilm,
  type ManifestBuilder,
} from '../../core';
import {DeterministicThreeCanvas, orbitPosition} from '../../core/three';

export type PaperCutSound = 'paper_pop' | 'sword_chime' | 'camera_shutter';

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
}: {
  azimuth: number;
  elevation: number;
  zoom: number;
  target: [number, number, number];
}) {
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  const invalidate = useThree((s) => s.invalidate);
  const pos = orbitPosition(16, azimuth, elevation, target);
  React.useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.lookAt(...target);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    invalidate();
  }, [camera, invalidate, pos, target, zoom]);
  return null;
}

export interface PaperCutTheaterStageProps {
  readonly azimuth?: number;
  readonly elevation?: number;
  readonly zoom?: number;
  readonly target?: [number, number, number];
  readonly children?: React.ReactNode;
}

export const PaperCutTheaterStage: React.FC<PaperCutTheaterStageProps> = ({
  azimuth,
  elevation,
  zoom,
  target = [0, 0.55, 0],
  children,
}) => {
  const {frame, width, height} = useFilm();
  const autoAz = azimuth ?? 0.14 + Math.sin(frame * 0.025) * 0.14;
  const autoEl = elevation ?? 0.32 + Math.cos(frame * 0.02) * 0.05;
  const autoZoom = zoom ?? (width < 1200 ? 92 : 132);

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
        <PaperCutCamera azimuth={autoAz} elevation={autoEl} zoom={autoZoom} target={target} />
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

export const PaperCutStandee: React.FC<{
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly enterFrame?: number;
}> = ({x = 0, y = -0.3, z = 0.25, enterFrame = 1}) => {
  const {frame} = useFilm();
  const hinge = springTo(frame, enterFrame, -Math.PI * 0.45, 0, SPRING.bouncy);
  const floatY = Math.sin(frame * 0.09) * 0.06;
  const {heroGeo, heroMat, goldMat, edgeMat} = useMemo(() => {
    const hg = new THREE.ExtrudeGeometry(makePaperHeroShape(), {depth: 0.1, bevelEnabled: false});
    const heroTex = makeKraftPaperTexture('standee-hero', '#162033', '#4B648E');
    const goldTex = makeKraftPaperTexture('standee-gold', '#E5B24C', '#FFF0B8');
    return {
      heroGeo: hg,
      heroMat: new THREE.MeshStandardMaterial({map: heroTex, roughness: 0.78}),
      goldMat: new THREE.MeshStandardMaterial({map: goldTex, emissive: '#D49A30', emissiveIntensity: 0.55, roughness: 0.45}),
      edgeMat: new THREE.MeshStandardMaterial({color: '#EFE4CC', roughness: 0.85}),
    };
  }, []);

  return (
    <group position={[x, y + floatY, z]}>
      <mesh position={[0, 1.65, -0.28]}>
        <torusGeometry args={[1.42, 0.075, 12, 48]} />
        <primitive object={goldMat} attach="material" />
      </mesh>
      <mesh geometry={heroGeo} position={[0, 0.05, 0]} rotation={[hinge * 0.4, 0, 0]} material={[heroMat, edgeMat]} />
    </group>
  );
};

export const PaperCutSwordSwarm: React.FC<{readonly count?: number; readonly enterFrame?: number}> = ({
  count = 10,
  enterFrame = 1,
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

  return (
    <group scale={[pop, pop, pop]}>
      {Array.from({length: count}, (_, i) => {
        const side = i < Math.ceil(count / 2) ? -1 : 1;
        const k = i % Math.max(1, Math.ceil(count / 2));
        const xOff = side * (2.4 + k * 0.9) + Math.cos(frame * 0.05 + i * 0.75) * 0.2;
        const yOff = 0.7 + (k % 3) * 0.8 + Math.sin(frame * 0.08 + i * 0.75) * 0.18;
        const zOff = -0.6 + (k % 2) * 1.1;
        const scale = 0.7 + (k % 3) * 0.14;
        return (
          <mesh
            key={i}
            geometry={swordGeo}
            position={[xOff, yOff, zOff]}
            rotation={[0.2, 0.25, side > 0 ? -0.35 : 0.35]}
            scale={[scale, scale, scale]}
            material={[swordMat, edgeMat]}
          />
        );
      })}
    </group>
  );
};
