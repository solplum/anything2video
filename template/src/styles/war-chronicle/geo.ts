import {geoConicConformal, geoGraticule10, geoMercator, geoNaturalEarth1, geoPath} from 'd3-geo';
import {interpolateZoom} from 'd3-interpolate';
import type {LineString} from 'geojson';
import {feature, mesh} from 'topojson-client';
import type {GeometryCollection, Topology} from 'topojson-specification';
import atlas from 'world-atlas/countries-110m.json';
import {
  aspectFromDimensions, easeInOutCubic, easeOutCubic, projectRectToScreen, smooth, worldToScreen,
  type CameraState,
} from '../../core';

export type GeoLonLat = readonly [number, number];
export type ChroniclePoint = Readonly<{x: number; y: number}>;
export type ChronicleBox = readonly [number, number, number, number];
export type ChronicleView = {cx: number; cy: number; viewWidth: number; rot?: number};
export type ChronicleCameraKeyframe = ChronicleView & {
  frame: number;
  ease?: 'inOutCubic' | 'outCubic' | 'smooth' | 'linear' | 'cut';
  rho?: number;
};
export type ChronicleProjectionOptions = {
  projection?: 'naturalEarth1' | 'mercator' | 'conicConformal';
  center?: GeoLonLat;
  parallels?: readonly [number, number];
  scale?: number;
  worldWidth?: number;
  worldHeight?: number;
};

// D3 3.x ships rho on the factory, while the installed declaration only types the call signature.
const zoomFactory = interpolateZoom as typeof interpolateZoom & {rho: (value: number) => typeof interpolateZoom};

function positive(value: number, name: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`Chronicle ${name} must be finite and positive`);
  return value;
}

export function chronicleViewAt(frame: number, keyframes: readonly ChronicleCameraKeyframe[]): ChronicleView {
  if (!Number.isFinite(frame)) throw new Error('Chronicle frame must be finite');
  if (!keyframes.length) throw new Error('chronicleViewAt requires at least one keyframe');
  const keys = [...keyframes].sort((a, b) => a.frame - b.frame);
  for (const [i, key] of keys.entries()) {
    if (![key.frame, key.cx, key.cy, key.rot ?? 0].every(Number.isFinite) || key.frame === keys[i - 1]?.frame) {
      throw new Error(`Invalid or duplicate chronicle camera keyframe at ${key.frame}`);
    }
    positive(key.viewWidth, 'viewWidth');
    if (key.rho !== undefined) positive(key.rho, 'rho');
  }

  const intervalEnd = keys.findIndex((key) => frame <= key.frame);
  const b = keys[intervalEnd < 0 ? keys.length - 1 : intervalEnd];
  const {cx, cy, viewWidth, rot} = b;
  if (intervalEnd <= 0 || frame === b.frame) return {cx, cy, viewWidth, rot};
  const a = keys[intervalEnd - 1];
  const {ease = 'inOutCubic', rho} = b;
  if (ease === 'cut') return {cx: a.cx, cy: a.cy, viewWidth: a.viewWidth, rot: a.rot};

  const t = (frame - a.frame) / (b.frame - a.frame);
  const p = ease === 'linear' ? t : ease === 'smooth' ? smooth(t)
    : ease === 'outCubic' ? easeOutCubic(t) : easeInOutCubic(t);

  // Normalizing by the larger width keeps the close-translation branch in zoom's relative scale.
  const unit = Math.max(a.viewWidth, b.viewWidth);
  const dx = (cx - a.cx) / unit;
  const dy = (cy - a.cy) / unit;
  const zoom = rho === undefined ? zoomFactory : zoomFactory.rho(rho);
  const [x, y, w] = zoom([0, 0, a.viewWidth / unit], [dx, dy, viewWidth / unit])(p);
  const startRot = a.rot ?? 0;
  const rotation = ((((rot ?? 0) - startRot + 180) % 360) + 360) % 360 - 180;
  return {cx: a.cx + x * unit, cy: a.cy + y * unit, viewWidth: w * unit, rot: startRot + rotation * p};
}

export function chronicleViewToCamera(view: ChronicleView, viewportWidth: number): CameraState {
  return {cx: view.cx, cy: view.cy, rot: view.rot, zoom: positive(viewportWidth, 'viewportWidth') / positive(view.viewWidth, 'viewWidth')};
}

export function projectChroniclePoint(point: ChroniclePoint, view: ChronicleView, width = 1920, height = 1080): ChroniclePoint {
  const {safeBottom} = aspectFromDimensions(width, height);
  const [x, y] = worldToScreen(point.x, point.y, chronicleViewToCamera(view, width), width, safeBottom);
  return {x, y};
}

export function projectChronicleBox(box: ChronicleBox, view: ChronicleView, width = 1920, height = 1080): [number, number, number, number] {
  const {safeBottom} = aspectFromDimensions(width, height);
  return projectRectToScreen([...box], chronicleViewToCamera(view, width), width, safeBottom);
}

const topology = atlas as unknown as Topology<{land: GeometryCollection; countries: GeometryCollection}>;

function freezeGeometry<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeGeometry(child);
    Object.freeze(value);
  }
  return value;
}

const land = freezeGeometry(feature(topology, topology.objects.land));
const borders = freezeGeometry(mesh(topology, topology.objects.countries, (a, b) => a !== b));
const graticule = geoGraticule10();

// Broad relief references for the atlas. Regional elevation contours can replace them in the stage.
const ridgeAxes: readonly GeoLonLat[][] = [
  [[-149, 62], [-133, 58], [-122, 49], [-113, 43], [-107, 37], [-105, 29], [-98, 19]],
  [[-78, 8], [-77, -5], [-73, -13], [-68, -19], [-69, -30], [-71, -43], [-73, -51]],
  [[-10, 31], [-5, 33], [3, 35], [9, 36]],
  [[-5, 43], [3, 43], [8, 46], [15, 47], [22, 46], [24, 42]],
  [[6, 61], [12, 64], [17, 67], [25, 70]],
  [[35, 38], [44, 42], [51, 37], [58, 34], [65, 35], [72, 38]],
  [[69, 39], [77, 36], [84, 31], [92, 29], [99, 29]],
  [[70, 42], [82, 43], [91, 47], [103, 49]],
  [[37, 13], [39, 4], [35, -4], [32, -11], [30, -23], [28, -31]],
  [[146, -18], [150, -25], [151, -32], [147, -37]],
  [[172, -41], [169, -44], [167, -46]],
];
const ridgeLines: LineString[] = ridgeAxes.map((axis) => ({
  type: 'LineString', coordinates: axis.map(([lon, lat]) => [lon, lat]),
}));

type AtlasPaths = Readonly<{
  landPath: string;
  borderPath: string;
  graticulePath: string;
  reliefPaths: readonly string[];
}>;
const pathCache = new Map<string, AtlasPaths>();
const MAX_PROJECTIONS = 24;

export function createChronicleProjection(options: ChronicleProjectionOptions = {}) {
  const {
    projection: kind = 'naturalEarth1', parallels = [30, 60],
    worldWidth = 1920, worldHeight = 1080,
  } = options;
  const [lon, lat] = options.center ?? [0, kind === 'conicConformal' ? (parallels[0] + parallels[1]) / 2 : 0];
  positive(worldWidth, 'worldWidth');
  positive(worldHeight, 'worldHeight');
  const scale = positive(options.scale ?? worldWidth / (kind === 'naturalEarth1' ? 5.6 : 2 * Math.PI), 'projection scale');
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat) >= 90) {
    throw new Error('Chronicle projection center requires finite longitude and latitude strictly between the poles');
  }
  const parallelKey = kind === 'conicConformal' ? [...parallels] as [number, number] : undefined;
  if (parallelKey?.some((value) => !Number.isFinite(value) || Math.abs(value) >= 90)) {
    throw new Error('Chronicle conic parallels must be finite and strictly between the poles');
  }
  const padX = Math.max(worldWidth * 1.5, 1600);
  const padY = Math.max(worldHeight * 1.5, 1200);
  const makeProjection = () => (parallelKey ? geoConicConformal().parallels(parallelKey)
    : kind === 'mercator' ? geoMercator() : geoNaturalEarth1())
    .rotate([-lon, 0])
    .center([0, lat])
    .scale(scale)
    .translate([worldWidth / 2, worldHeight / 2])
    .clipExtent([[-padX, -padY], [worldWidth + padX, worldHeight + padY]])
    .precision(0.8);
  const atlasProjection = makeProjection();

  const key = JSON.stringify([kind, lon, lat, scale, worldWidth, worldHeight, parallelKey]);
  let paths = pathCache.get(key);
  if (!paths) {
    const path = geoPath(atlasProjection).digits(2);
    paths = Object.freeze({
      landPath: path(land) ?? '',
      borderPath: path(borders) ?? '',
      graticulePath: path(graticule) ?? '',
      reliefPaths: Object.freeze(ridgeLines.map((line) => path(line) ?? '')),
    });
    if (pathCache.size === MAX_PROJECTIONS) {
      const oldest = pathCache.keys().next();
      if (!oldest.done) pathCache.delete(oldest.value);
    }
    pathCache.set(key, paths);
  }

  // Keep the public D3 projection mutable for callers while isolating its setters
  // from the cached path data and the coordinate conversion used by the stage.
  return {
    projection: makeProjection(), worldWidth, worldHeight, land, borders, paths,
    geoToMap([longitude, latitude]: GeoLonLat): ChroniclePoint {
      const point = Number.isFinite(longitude) && Math.abs(latitude) <= 90
        ? atlasProjection([longitude, latitude]) : null;
      if (!point?.every(Number.isFinite)) {
        throw new Error(`Chronicle cannot project [${longitude}, ${latitude}]`);
      }
      return {x: point[0], y: point[1]};
    },
  };
}

export type ChronicleProjection = ReturnType<typeof createChronicleProjection>;
