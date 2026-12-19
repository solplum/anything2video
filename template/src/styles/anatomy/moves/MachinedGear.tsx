import {useCallback, useMemo} from 'react';
import {Path, Shape, type ExtrudeGeometry} from 'three';
import {MACHINED} from '../palette';
import {Finish} from '../materials/Surfaces';
import {TUNABLES} from '../tunables';

type Metal = keyof typeof MACHINED;
const {gear} = TUNABLES;

export function MachinedGear({
  radius,
  bore,
  teeth,
  depth = 0.14,
  material = 'brass',
  angle = 0,
}: {
  radius: number;
  bore: number;
  teeth: number;
  depth?: number;
  material?: Metal;
  angle?: number;
}) {
  if (bore <= 0 || bore >= radius * 0.84 || !Number.isInteger(teeth) || teeth < 6 || depth <= 0) {
    throw new Error('MachinedGear requires an interior bore, at least six teeth and positive depth');
  }
  // Keep the five original contact vertices and bevel envelope at every tooth.
  const shape = useMemo(() => {
    const profile = new Shape();
    for (let tooth = 0; tooth < teeth; tooth++) {
      [0, 0.2, 0.37, 0.65, 0.82].forEach((fraction, i) => {
        const a = ((tooth + fraction) * Math.PI * 2) / teeth;
        const r = radius * (i === 2 || i === 3 ? 1 : gear.rootRatio);
        const x = r * Math.cos(a);
        const y = r * Math.sin(a);
        if (tooth === 0 && i === 0) profile.moveTo(x, y);
        else profile.lineTo(x, y);
      });
    }
    profile.closePath();
    const hole = new Path();
    hole.absarc(0, 0, bore, 0, Math.PI * 2, true);
    profile.holes.push(hole);
    return profile;
  }, [radius, bore, teeth]);
  const bevel = Math.min(radius * gear.bevelRatio, depth * 0.18, (radius * gear.rootRatio - bore) * 0.2);
  const options = useMemo(
    () => ({
      depth,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: gear.bevelSegments,
      curveSegments: 32,
    }),
    [depth, bevel],
  );
  const turnFace = useCallback(({attributes: {position, uv}, groups}: ExtrudeGeometry) => {
    const cap = groups[0];
    for (let i = cap.start; i < cap.start + cap.count; i++) {
      uv.setXY(i, 0.5 + position.getX(i) / (2 * radius), 0.5 + position.getY(i) / (2 * radius));
    }
    uv.needsUpdate = true;
  }, [radius]);
  return (
    <group rotation={[0, angle, 0]}>
      <mesh castShadow receiveShadow position={[0, -depth / 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <extrudeGeometry args={[shape, options]} onUpdate={turnFace} />
        <Finish attach="material-0" metal={material} cut="turned" />
        <meshStandardMaterial attach="material-1" {...MACHINED[material]} roughness={0.145} />
      </mesh>
      {[0.34, 0.68].map((fraction) => (
        <mesh castShadow receiveShadow key={fraction} position={[0, depth / 2 + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[bore + (radius * 0.84 - bore) * fraction, 0.014, 8, 72]} />
          <meshStandardMaterial {...MACHINED[material]} roughness={0.23} />
        </mesh>
      ))}
      <mesh castShadow receiveShadow position={[0, depth / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[bore + Math.min(0.06, (radius - bore) * 0.14), 0.018, 10, 48]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
    </group>
  );
}
