import type {ReactNode} from 'react';
import type {Vector3Tuple} from 'three';
import {breathe, EASE, seg, SPRING, springTo, useFilm, type ManifestBuilder} from '../../../core';
import {ANATOMY} from '../palette';

export interface XrayTiming {
  startFrame: number;
  endFrame: number;
}
export function XrayHighlightPart({
  startFrame,
  endFrame,
  position,
  radius = 0.72,
  tone = 'cyan',
  children,
}: XrayTiming & {
  position?: Vector3Tuple;
  radius?: number;
  tone?: 'cyan' | 'amber';
  children?: (material: {emissive: string; emissiveIntensity: number}) => ReactNode;
}) {
  const {frame} = useFilm();
  const ramp = Math.min(10, Math.max(1, (endFrame - startFrame) / 2));
  const rise = springTo(frame, startFrame, 0, 1, SPRING.snappy);
  const fallRaw = seg(frame, endFrame - ramp, endFrame);
  const fall = 1 - (0.72 * fallRaw + 0.28 * EASE.standard(fallRaw));
  const wave = breathe(19, frame - startFrame, 0.09, 1.9);
  const pulse = Math.max(0, rise * fall) * (0.76 + 0.24 * Math.cos(((frame - startFrame) * Math.PI) / 11));
  const material = {emissive: ANATOMY[tone], emissiveIntensity: pulse * 1.15};
  return (
    <group position={position}>
      {children?.(material)}
      {pulse > 0.01 && (
        <group rotation={[-Math.PI / 2, 0, 0]} scale={radius * wave}>
          <mesh>
            <torusGeometry args={[1, 0.016, 8, 96]} />
            <meshBasicMaterial color={ANATOMY[tone]} transparent opacity={pulse * 0.9} depthWrite={false} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <group key={i} rotation={[0, 0, i * Math.PI / 2]}>
              <mesh position={[1.08, 0, 0]}>
                <boxGeometry args={[0.115, 0.025, 0.014]} />
                <meshBasicMaterial color={ANATOMY[tone]} transparent opacity={pulse * 0.85} depthWrite={false} />
              </mesh>
              <mesh rotation={[0, 0, (frame - startFrame) * 0.033]}>
                <torusGeometry args={[1.14, 0.011, 6, 24, Math.PI * 0.32]} />
                <meshBasicMaterial color={ANATOMY[tone]} transparent opacity={pulse * 0.68} depthWrite={false} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

export function emitXrayEvents(manifest: ManifestBuilder, {startFrame, endFrame}: XrayTiming) {
  manifest.event({
    type: 'xray_hum',
    frame: startFrame,
    gain: 0.42,
    duration: Math.max(1, endFrame - startFrame) / 30,
  });
}
