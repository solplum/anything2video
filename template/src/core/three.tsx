import {ThreeCanvas, type ThreeCanvasProps} from '@remotion/three';
import {MathUtils, type Vector3Tuple} from 'three';
import {useFilm} from './film';

type DeterministicThreeCanvasProps = Omit<ThreeCanvasProps, 'width' | 'height' | 'gl' | 'dpr' | 'frameloop'>;

export function DeterministicThreeCanvas({shadows = false, ...props}: DeterministicThreeCanvasProps) {
  const {width, height} = useFilm();
  return (
    <ThreeCanvas
      {...props}
      width={width}
      height={height}
      gl={{antialias: true, preserveDrawingBuffer: true, alpha: true, powerPreference: 'high-performance'}}
      dpr={1}
      shadows={shadows}
      frameloop="demand"
    />
  );
}

type Vec3 = Readonly<Vector3Tuple>;

/** Azimuth starts at +Z and rotates toward +X. Elevation rises toward +Y. */
export function orbitPosition(radius: number, azimuthRad: number, elevationRad: number, target: Vec3 = [0, 0, 0]): Vector3Tuple {
  const horizontalRadius = radius * Math.cos(elevationRad);
  return [
    target[0] + horizontalRadius * Math.sin(azimuthRad),
    target[1] + radius * Math.sin(elevationRad),
    target[2] + horizontalRadius * Math.cos(azimuthRad),
  ];
}

export function lerpVec3(a: Vec3, b: Vec3, t: number): Vector3Tuple {
  return [MathUtils.lerp(a[0], b[0], t), MathUtils.lerp(a[1], b[1], t), MathUtils.lerp(a[2], b[2], t)];
}

export function explodeOffset(base: Vec3, dir: Vec3, amount: number): Vector3Tuple {
  return [base[0] + dir[0] * amount, base[1] + dir[1] * amount, base[2] + dir[2] * amount];
}
