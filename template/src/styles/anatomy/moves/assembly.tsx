import {useLayoutEffect, useRef, type ReactNode} from 'react';
import {Mesh, type Group, type Vector3Tuple} from 'three';
import {EASE, seg, SPRING, springTo, useFilm, type ManifestBuilder} from '../../../core';
import {explodeOffset} from '../../../core/three';

export interface AssemblyPart {
  id: string;
  base: Vector3Tuple;
  axis: Vector3Tuple;
  travel: number;
  children: ReactNode;
}
export interface AssemblyTravel {
  startFrame: number;
  endFrame: number;
}

export function ExplodedAssembly({
  parts,
  startFrame,
  endFrame,
  position,
  reverse = false,
}: AssemblyTravel & {
  parts: readonly AssemblyPart[];
  position?: Vector3Tuple;
  reverse?: boolean;
}) {
  const {frame} = useFilm();
  const assembly = useRef<Group>(null);
  // Include opaque parts supplied by the film, such as the escapement and balance wheel.
  useLayoutEffect(() => {
    assembly.current?.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      const materials = Array.isArray(part.material) ? part.material : [part.material];
      if (materials.every((m) => !m.transparent && !m.transmission)) {
        part.castShadow = true;
        part.receiveShadow = true;
      }
    });
  }, [parts]);
  const span = Math.max(1, endFrame - startFrame);
  return (
    <group ref={assembly} position={position}>
      {parts.map(({id, base, axis, travel: distance, children}, idx) => {
        const delay = (idx / Math.max(1, parts.length)) * Math.min(20, span * 0.25);
        const f0 = startFrame + delay;
        const f1 = Math.max(f0 + 1, endFrame - Math.min(10, span * 0.1));
        const raw = seg(frame, f0, f1);
        const spr = springTo(frame, f0, 0, 1, SPRING.gentle);
        const travel = span <= 2 ? raw : 0.55 * spr + 0.45 * (0.72 * raw + 0.28 * EASE.standard(raw));
        const factor = reverse ? Math.max(0, 1 - travel) : travel;
        return (
          <group key={id} position={explodeOffset(base, axis, distance * factor)}>
            {children}
          </group>
        );
      })}
    </group>
  );
}

export function emitAssemblyEvents(manifest: ManifestBuilder, {startFrame, endFrame}: AssemblyTravel) {
  manifest.event({
    type: 'servo_slide',
    frame: startFrame,
    gain: 0.64,
    duration: Math.max(1, endFrame - startFrame) / 30,
  });
}
