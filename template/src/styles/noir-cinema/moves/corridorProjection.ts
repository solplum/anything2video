import {TUNABLES} from '../tunables';

const {distance, travel, subjectScale, vanishingX, vanishingY, farDepth} = TUNABLES.corridor;
export const bays = [[36, 29], [27, 21], [19, 14], [12, 8], [6.5, 3]] as const;
export type Point = [number, number];

export function projectCorridor(progress: number) {
  const subjectDistance = distance - travel * progress;
  const focal = subjectDistance * subjectScale;
  const project = (worldX: number, worldY: number, behindSubject: number): Point => {
    const scale = focal / (subjectDistance + behindSubject);
    return [vanishingX + worldX * scale, vanishingY + worldY * scale];
  };
  const wall = (x: number, top: number, bottom: number, back: number = farDepth, front = 0) =>
    [project(x, top, back), project(x, top, front), project(x, bottom, front), project(x, bottom, back)];
  const plane = (y: number, left: number, right: number, back: number = farDepth, front = 0) =>
    [project(left, y, back), project(right, y, back), project(right, y, front), project(left, y, front)];
  const portal = (z: number, x = 8.5, top = -4.6) =>
    [project(-x, top, z), project(x, top, z), project(x, 4, z), project(-x, 4, z)];
  return {project, wall, plane, portal};
}

export type Projection = ReturnType<typeof projectCorridor>;
export const poly = (points: Point[]) => points.map(([x,y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
