import {getLayoutSpec, type CameraState} from '../../core';

export function scrollLayout(safeBottom = getLayoutSpec().safeBottom) {
  const unit = safeBottom / getLayoutSpec().safeBottom;
  const top = 76 * unit;
  const bottom = safeBottom - 68 * unit;
  const seam = 8 * unit;
  return {top, bottom, seam, foot: bottom - seam, outer: 14 * unit, safeBottom};
}

export function scrollCamera(cam: CameraState, width: number, height: number) {
  const cx = Number(cam.cx.toFixed(2));
  const cy = Number(cam.cy.toFixed(2));
  const degrees = Number((cam.rot ?? 0).toFixed(4));
  const angle = degrees * Math.PI / 180;
  const c = Math.cos(angle) / cam.zoom;
  const s = Math.sin(angle) / cam.zoom;
  return {
    cx, cy,
    // GLSL matrices use column-major order. Both layers use downward-positive Y.
    inverse: [c, -s, s, c],
    svg: `translate(${width / 2} ${height / 2}) rotate(${degrees}) scale(${cam.zoom}) translate(${-cx} ${-cy})`,
  };
}
