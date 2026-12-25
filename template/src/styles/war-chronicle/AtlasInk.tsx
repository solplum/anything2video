import React from 'react';
import {interpolateRgb} from 'd3-interpolate';
import type {CameraState} from '../../core';
import type {ChronicleProjection} from './geo';
import {CHRONICLE_COLORS as C} from './palette';
import type {Terrain} from './parchment/terrainMask';
import {TUNABLES} from './tunables';

const {atlas, relief} = TUNABLES;
const elevationTint = interpolateRgb(C.lowland, C.mountain);

type ParsedSubpath = {
  coords: Float64Array;
  closed: boolean;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

const MAX_PARSED_PATHS = 64;
const parsedPathCache = new Map<string, ParsedSubpath[] | null>();

function parsePolylinePath(d: string): ParsedSubpath[] | null {
  const cached = parsedPathCache.get(d);
  if (cached !== undefined) return cached;
  if (/[CcSsQqTtAaHhVv]/.test(d)) {
    if (parsedPathCache.size >= MAX_PARSED_PATHS) {
      const oldest = parsedPathCache.keys().next();
      if (!oldest.done) parsedPathCache.delete(oldest.value);
    }
    parsedPathCache.set(d, null);
    return null;
  }
  const subpaths: ParsedSubpath[] = [];
  const cmdRe = /([MLZmlz])([^MLZmlz]*)/g;
  const numRe = /-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi;
  let pts: number[] = [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const flush = (closed: boolean) => {
    if (pts.length >= 2) {
      subpaths.push({coords: Float64Array.from(pts), closed, minX, minY, maxX, maxY});
    }
    pts = [];
    minX = Infinity;
    minY = Infinity;
    maxX = -Infinity;
    maxY = -Infinity;
  };

  let m: RegExpExecArray | null;
  let lastX = 0;
  let lastY = 0;
  let startX = 0;
  let startY = 0;
  while ((m = cmdRe.exec(d)) !== null) {
    const cmd = m[1];
    if (cmd === 'Z' || cmd === 'z') {
      flush(true);
      lastX = startX;
      lastY = startY;
      continue;
    }
    const nums = m[2].match(numRe);
    if (!nums || nums.length < 2) continue;
    const isRel = cmd === 'm' || cmd === 'l';
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const rawX = Number(nums[i]);
      const rawY = Number(nums[i + 1]);
      const x = isRel ? lastX + rawX : rawX;
      const y = isRel ? lastY + rawY : rawY;
      if ((cmd === 'M' || cmd === 'm') && i === 0) {
        if (pts.length > 0) flush(false);
        startX = x;
        startY = y;
      }
      pts.push(x, y);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      lastX = x;
      lastY = y;
    }
  }
  if (pts.length > 0) flush(false);

  if (parsedPathCache.size >= MAX_PARSED_PATHS) {
    const oldest = parsedPathCache.keys().next();
    if (!oldest.done) parsedPathCache.delete(oldest.value);
  }
  parsedPathCache.set(d, subpaths);
  return subpaths;
}

function liangBarsky(
  ax: number, ay: number, bx: number, by: number,
  wx0: number, wy0: number, wx1: number, wy1: number,
): [number, number] | null {
  const dx = bx - ax;
  const dy = by - ay;
  let t0 = 0;
  let t1 = 1;
  const clip = (p: number, q: number): boolean => {
    if (p === 0) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  if (
    !clip(-dx, ax - wx0) ||
    !clip(dx, wx1 - ax) ||
    !clip(-dy, ay - wy0) ||
    !clip(dy, wy1 - ay)
  ) {
    return null;
  }
  return [t0, t1];
}

function fmt(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

function clipStrokePath(
  d: string, wx0: number, wy0: number, wx1: number, wy1: number,
  dashPeriodScreen = 0, zoom = 1,
): string {
  const subpaths = parsePolylinePath(d);
  if (!subpaths) return d;
  const parts: string[] = [];
  for (let s = 0; s < subpaths.length; s++) {
    const sp = subpaths[s];
    if (sp.maxX < wx0 || sp.minX > wx1 || sp.maxY < wy0 || sp.minY > wy1) continue;
    const coords = sp.coords;
    const count = coords.length / 2;
    if (count < 2) continue;
    const segCount = sp.closed ? count : count - 1;
    let cumWorld = 0;
    let runOpen = false;
    let prevX = NaN;
    let prevY = NaN;
    for (let i = 0; i < segCount; i++) {
      const i0 = i * 2;
      const i1 = i + 1 < count ? (i + 1) * 2 : 0;
      const ax = coords[i0];
      const ay = coords[i0 + 1];
      const bx = coords[i1];
      const by = coords[i1 + 1];
      const dx = bx - ax;
      const dy = by - ay;
      const segLen = Math.hypot(dx, dy);
      if (segLen <= 1e-9) {
        continue;
      }
      const res = liangBarsky(ax, ay, bx, by, wx0, wy0, wx1, wy1);
      if (res) {
        const [t0, t1] = res;
        const cx0 = ax + dx * t0;
        const cy0 = ay + dy * t0;
        const cx1 = ax + dx * t1;
        const cy1 = ay + dy * t1;
        if (!runOpen || t0 > 0 || cx0 !== prevX || cy0 !== prevY) {
          if (dashPeriodScreen > 0 && t0 > 0) {
            const phaseScreen = ((cumWorld + t0 * segLen) * zoom) % dashPeriodScreen;
            if (phaseScreen > 1e-3) {
              const stubWorld = phaseScreen / zoom;
              const ux = dx / segLen;
              const uy = dy / segLen;
              parts.push(`M${fmt(cx0 - ux * stubWorld)},${fmt(cy0 - uy * stubWorld)}L${fmt(cx0)},${fmt(cy0)}`);
            } else {
              parts.push(`M${fmt(cx0)},${fmt(cy0)}`);
            }
          } else {
            parts.push(`M${fmt(cx0)},${fmt(cy0)}`);
          }
        }
        parts.push(`L${fmt(cx1)},${fmt(cy1)}`);
        runOpen = t1 === 1;
        prevX = cx1;
        prevY = cy1;
      } else {
        runOpen = false;
      }
      cumWorld += segLen;
    }
  }
  return parts.join('');
}

function cullClosedRings(d: string, wx0: number, wy0: number, wx1: number, wy1: number): string {
  const subpaths = parsePolylinePath(d);
  if (!subpaths) return d;
  const parts: string[] = [];
  for (let s = 0; s < subpaths.length; s++) {
    const sp = subpaths[s];
    if (sp.maxX < wx0 || sp.minX > wx1 || sp.maxY < wy0 || sp.minY > wy1) continue;
    const coords = sp.coords;
    if (coords.length < 4) continue;
    let ring = `M${fmt(coords[0])},${fmt(coords[1])}`;
    for (let i = 2; i < coords.length; i += 2) {
      ring += `L${fmt(coords[i])},${fmt(coords[i + 1])}`;
    }
    if (sp.closed) ring += 'Z';
    parts.push(ring);
  }
  return parts.length > 0 ? parts.join('') : 'M0 0';
}

function bboxIntersectsPath(d: string, wx0: number, wy0: number, wx1: number, wy1: number): boolean {
  const subpaths = parsePolylinePath(d);
  if (!subpaths) return true;
  for (let s = 0; s < subpaths.length; s++) {
    const sp = subpaths[s];
    if (sp.maxX >= wx0 && sp.minX <= wx1 && sp.maxY >= wy0 && sp.minY <= wy1) return true;
  }
  return false;
}

const MAX_HACHURE_PATHS = 128;
const hachurePathCache = new Map<string, string | null>();
const HACHURE_DX = Math.sin((35 * Math.PI) / 180);
const HACHURE_DY = Math.cos((35 * Math.PI) / 180);

function ridgeHachurePath(d: string, span: number): string | null {
  const key = `${span}:${d}`;
  const cached = hachurePathCache.get(key);
  if (cached !== undefined) return cached;
  const subpaths = parsePolylinePath(d);
  if (!subpaths) {
    if (hachurePathCache.size >= MAX_HACHURE_PATHS) {
      const oldest = hachurePathCache.keys().next();
      if (!oldest.done) hachurePathCache.delete(oldest.value);
    }
    hachurePathCache.set(key, null);
    return null;
  }
  const half = span * 0.5;
  const parts: string[] = [];
  for (let s = 0; s < subpaths.length; s++) {
    const coords = subpaths[s].coords;
    const count = coords.length / 2;
    if (count < 2) continue;
    const segCount = subpaths[s].closed ? count : count - 1;
    let carry = 0.6;
    let tick = 0;
    for (let i = 0; i < segCount; i++) {
      const i0 = i * 2;
      const i1 = i + 1 < count ? (i + 1) * 2 : 0;
      const ax = coords[i0];
      const ay = coords[i0 + 1];
      const bx = coords[i1];
      const by = coords[i1 + 1];
      const sdx = bx - ax;
      const sdy = by - ay;
      const len = Math.hypot(sdx, sdy);
      if (len <= 1e-6) continue;
      let dist = carry;
      while (dist <= len) {
        const t = dist / len;
        const px = ax + sdx * t;
        const py = ay + sdy * t;
        const a = (tick & 1) ? -half * 0.55 : -half * 0.92;
        const b = (tick & 1) ? half * 0.92 : half * 0.62;
        parts.push(
          `M${fmt(px + HACHURE_DX * a)},${fmt(py + HACHURE_DY * a)}L${fmt(px + HACHURE_DX * b)},${fmt(py + HACHURE_DY * b)}`,
        );
        tick++;
        dist += 1.35;
      }
      carry = dist - len;
    }
  }
  const out = parts.join('');
  if (hachurePathCache.size >= MAX_HACHURE_PATHS) {
    const oldest = hachurePathCache.keys().next();
    if (!oldest.done) hachurePathCache.delete(oldest.value);
  }
  hachurePathCache.set(key, out);
  return out;
}

export function AtlasInk({terrain, paths, borders, print, camera, viewportWidth, viewportHeight}: {
  terrain: Terrain; paths: ChronicleProjection['paths']; borders: boolean; print: boolean;
  camera?: CameraState; viewportWidth?: number; viewportHeight?: number;
}) {
  const id = React.useId().replace(/:/g, '');
  const clip = `url(#land-${id})`;
  const useClip = !print && camera !== undefined && viewportWidth !== undefined && viewportHeight !== undefined;

  let wx0 = -Infinity;
  let wy0 = -Infinity;
  let wx1 = Infinity;
  let wy1 = Infinity;
  let zoom = 1;
  if (useClip) {
    zoom = camera.zoom;
    const angle = ((camera.rot ?? 0) * Math.PI) / 180;
    const c = Math.abs(Math.cos(angle));
    const s = Math.abs(Math.sin(angle));
    const padWorld = 36 / zoom;
    const rx = (viewportWidth * c + viewportHeight * s) / (2 * zoom) + padWorld;
    const ry = (viewportHeight * c + viewportWidth * s) / (2 * zoom) + padWorld;
    wx0 = camera.cx - rx;
    wy0 = camera.cy - ry;
    wx1 = camera.cx + rx;
    wy1 = camera.cy + ry;
  }

  const clippedLand = useClip ? clipStrokePath(terrain.land, wx0, wy0, wx1, wy1) : terrain.land;
  const clipRings = useClip ? cullClosedRings(terrain.land, wx0, wy0, wx1, wy1) : terrain.land;
  const clippedGraticule = useClip ? clipStrokePath(paths.graticulePath, wx0, wy0, wx1, wy1, 8, zoom) : paths.graticulePath;
  const clippedBorders = borders
    ? (useClip ? clipStrokePath(paths.borderPath, wx0, wy0, wx1, wy1) : paths.borderPath)
    : '';
  const visibleRidges = useClip
    ? terrain.ridges.filter(({d, width}) => {
        const pad = width * 1.6;
        return bboxIntersectsPath(d, wx0 - pad, wy0 - pad, wx1 + pad, wy1 + pad);
      })
    : terrain.ridges;
  const visibleRivers = useClip
    ? terrain.rivers.filter(({d, width}) => {
        const pad = width * 1.6;
        return bboxIntersectsPath(d, wx0 - pad, wy0 - pad, wx1 + pad, wy1 + pad);
      })
    : terrain.rivers;

  return <g fill="none" strokeLinejoin="round">
    <defs>
      <clipPath id={`land-${id}`}><path d={clipRings} /></clipPath>
    </defs>
    {clippedLand && [18, 10, 5].map((w, i) => (
      <g key={w} opacity={i === 1 ? 0.1 : 0.22}>
        <path d={clippedLand} stroke={i === 1 ? C.indigo : C.paper}
          strokeWidth={w} vectorEffect="non-scaling-stroke" />
      </g>
    ))}
    {print && <path d={terrain.land} fill={C.lowland} />}
    <g clipPath={clip}>
      {print && terrain.polygons.map(({d, elevation}, i) => <path key={i} d={d} fill={elevationTint(elevation)} />)}
      {visibleRidges.map(({d, width}, i) => {
        const hachures = ridgeHachurePath(d, width * 1.3);
        return <g key={i} strokeLinecap="round">
          {print && <path d={d} stroke={C.mountain} opacity=".42" strokeWidth={width * 1.55} />}
          {hachures === null
            ? <path d={d} stroke={C.ridgeInk} strokeWidth={width * 1.3} strokeDasharray="0.31 1.04"
                strokeLinecap="butt" strokeOpacity={relief.hatchOpacity}
                transform={`translate(${width * 0.16} ${width * 0.23})`} />
            : (hachures && <path d={hachures} stroke={C.ridgeInk} strokeWidth=".31"
                strokeOpacity={relief.hatchOpacity}
                transform={`translate(${width * 0.16} ${width * 0.23})`} />)}
          <path d={d} stroke={C.ridgeInk} strokeWidth=".85" strokeOpacity=".48" vectorEffect="non-scaling-stroke" />
        </g>;
      })}
    </g>
    {clippedGraticule && (
      <g opacity={atlas.graticuleOpacity}>
        <path d={clippedGraticule} stroke={C.ridgeInk}
          strokeDasharray="2 6" strokeWidth={atlas.graticuleWidth} vectorEffect="non-scaling-stroke" />
      </g>
    )}
    {borders && clippedBorders && (
      <g opacity={atlas.borderOpacity}>
        <path d={clippedBorders} stroke={C.borderInk}
          strokeWidth={atlas.borderWidth} vectorEffect="non-scaling-stroke" />
      </g>
    )}
    {clippedLand && (
      <g opacity={0.82}>
        <path d={clippedLand} stroke={C.borderInk}
          strokeWidth={atlas.coastWidth} vectorEffect="non-scaling-stroke" />
      </g>
    )}
    <g clipPath={clip} strokeLinecap="round">
      {visibleRivers.map(({d, width}, i) => <g key={i}>
        <path d={d} stroke={C.paper} strokeWidth={width * 1.45} strokeOpacity={0.68} />
        <path d={d} stroke={atlas.riverInk} strokeWidth={width} />
        <path d={d} stroke={C.coastalShelf} strokeWidth={width * 0.26} strokeOpacity=".65" />
      </g>)}
    </g>
  </g>;
}
