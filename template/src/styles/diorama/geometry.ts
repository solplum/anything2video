import {Shape, Vector3, type ExtrudeGeometry, type SphereGeometry} from 'three';

const BEVEL = {bevelSegments: 3, curveSegments: 5};
const CROWN = {warp: 0.058, fleck: 0.023};

export function slabProfile(width: number, depth: number, radius: number) {
  const shape = new Shape();
  const x = width / 2;
  const y = depth / 2;
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y);
  if (radius) shape.quadraticCurveTo(x, -y, x, -y + radius);
  shape.lineTo(x, y - radius);
  if (radius) shape.quadraticCurveTo(x, y, x - radius, y);
  shape.lineTo(-x + radius, y);
  if (radius) shape.quadraticCurveTo(-x, y, -x, y - radius);
  shape.lineTo(-x, -y + radius);
  if (radius) shape.quadraticCurveTo(-x, -y, -x + radius, -y);
  return shape;
}

export function extrusion(depth: number, edge: number) {
  return {...BEVEL, depth: depth - edge * 2, bevelEnabled: edge > 0, bevelThickness: edge, bevelSize: edge};
}

// ExtrudeGeometry emits independent triangles in XY with depth along Z.
// Choose one projection per face so bevels never interpolate between unrelated axes.
export function localUV(geometry: ExtrudeGeometry) {
  const {position, normal, uv} = geometry.attributes;
  for (let i = 0; i < position.count; i += 3) {
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    const top = Math.abs(normal.getZ(i)) >= Math.max(nx, ny);
    for (let j = i; j < i + 3; j++) {
      const u = top || ny >= nx ? position.getX(j) : position.getY(j);
      const v = top ? position.getY(j) : position.getZ(j);
      uv.setXY(j, u, v);
    }
  }
  uv.needsUpdate = true;
}

export function sculptCrown(geometry: SphereGeometry, seed: number) {
  const {position} = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const r = 1 + CROWN.warp * Math.sin(x * 6 + y * 4 + seed) * Math.cos(z * 7 - seed)
      + CROWN.fleck * Math.cos(y * 14 - x * 9 + seed) * Math.sin(z * 12 + x * 7);
    position.setXYZ(i, x * r, y * r, z * r);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();

  // SphereGeometry duplicates the meridian and pole vertices for UVs. Share their lighting.
  const {widthSegments, heightSegments} = geometry.parameters;
  const normals = geometry.attributes.normal;
  const sum = new Vector3();
  const n = new Vector3();
  for (let row = 0; row <= heightSegments; row++) {
    const first = row * (widthSegments + 1);
    const stride = row === 0 || row === heightSegments ? 1 : widthSegments;
    sum.set(0, 0, 0);
    for (let j = first; j <= first + widthSegments; j += stride) sum.add(n.fromBufferAttribute(normals, j));
    sum.normalize();
    for (let j = first; j <= first + widthSegments; j += stride) normals.setXYZ(j, sum.x, sum.y, sum.z);
  }
}
