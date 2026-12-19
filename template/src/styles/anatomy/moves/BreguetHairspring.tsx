import {useLayoutEffect, useMemo} from 'react';
import {BufferGeometry, Float32BufferAttribute} from 'three';
import {TUNABLES} from '../tunables';

const {hairspring: spring} = TUNABLES;

function ribbon(inner: number, outer: number, turns: number, size: number, y: number) {
  const steps = Math.max(2, Math.ceil(Math.abs(turns) * spring.stepsPerTurn));
  const sweep = 2 * Math.PI * turns;
  const dr = outer - inner;
  const w = size / spring.crossSectionRatio;
  const h = size;
  const edge = w * 0.28;
  const section = [
    [w, h - edge], [w - edge, h], [edge - w, h], [-w, h - edge],
    [-w, edge - h], [edge - w, -h], [w - edge, -h], [w, edge - h],
  ];
  const n = section.length;
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = sweep * t;
    const r = inner + dr * t;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const lift = Math.max(0, (t - spring.overcoilStart) / (1 - spring.overcoilStart));
    const level = y + spring.terminalLift * lift * lift * (3 - 2 * lift);
    // Horizontal normal to the spiral tangent keeps the ribbon upright through the overcoil.
    const len = Math.hypot(r * sweep, dr) || 1;
    const nx = (dr * s + r * sweep * c) / len;
    const nz = (r * sweep * s - dr * c) / len;
    section.forEach(([offset, rise], j) => {
      vertices.push(r * c + offset * nx, level + rise, r * s + offset * nz);
      if (i === steps) return;
      const a = i * n + j;
      const b = i * n + (j + 1) % n;
      indices.push(a, b, a + n, b, b + n, a + n);
    });
  }
  const end = steps * n;
  for (let j = 1; j < n - 1; j++) indices.push(0, j + 1, j, end, end + j, end + j + 1);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function BreguetHairspring({
  innerRadius = 0.15,
  outerRadius = 0.62,
  turns = 3.2,
  tubeRadius = 0.012,
  y = 0.15,
  glow = 0,
}: {
  innerRadius?: number;
  outerRadius?: number;
  turns?: number;
  tubeRadius?: number;
  y?: number;
  glow?: number;
}) {
  const geometry = useMemo(
    () => ribbon(innerRadius, outerRadius, turns, tubeRadius, y),
    [innerRadius, outerRadius, turns, tubeRadius, y],
  );
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  const end = Math.PI * 2 * turns;
  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial {...TUNABLES.blue} emissive="#114d8c" emissiveIntensity={glow * 0.85} />
      </mesh>
      <mesh castShadow receiveShadow position={[outerRadius * Math.cos(end), y + spring.terminalLift, outerRadius * Math.sin(end)]}>
        <cylinderGeometry args={[0.038, 0.038, 0.06, 24]} />
        <meshStandardMaterial {...TUNABLES.gold} />
      </mesh>
    </group>
  );
}
