import React from 'react';
import {AtlasInk} from './AtlasInk';
import {CitySeal, CompassRose, PlateFrame} from './MapFurniture';
import {ParchmentCanvas} from './parchment/ParchmentCanvas';
import {clamp01, useFilm} from '../../core';
import {
  chronicleViewAt, chronicleViewToCamera, createChronicleProjection,
  type ChronicleCameraKeyframe, type ChroniclePoint, type ChronicleProjection,
} from './geo';
import {CHRONICLE_COLORS as C} from './palette';
import {pathData} from './paths';

export type ChronicleTerrainPolygon = {points: readonly ChroniclePoint[]; elevation: number};
export type ChronicleRiver = {points: readonly ChroniclePoint[]; width?: number};
export type ChronicleMountainRidge = {points: readonly ChroniclePoint[]; width?: number};
export type ChronicleCityMarker = ChroniclePoint & {kind?: 'city' | 'fort' | 'port'; radius?: number};
export type ChronicleMapStageProps = {
  geography?: ChronicleProjection;
  keyframes?: readonly ChronicleCameraKeyframe[];
  terrainPolygons?: readonly ChronicleTerrainPolygon[];
  rivers?: readonly ChronicleRiver[];
  mountainRidges?: readonly ChronicleMountainRidge[];
  cityMarkers?: readonly ChronicleCityMarker[];
  showCountryBorders?: boolean;
  children?: React.ReactNode;
  overlay?: React.ReactNode;
};

const defaultGeography = createChronicleProjection();
const empty = [] as const;
const subscribe = () => () => {};

export const ChronicleMapStage: React.FC<ChronicleMapStageProps> = ({
  geography = defaultGeography, keyframes, terrainPolygons = empty, rivers = empty, mountainRidges,
  cityMarkers = [], showCountryBorders = true, children, overlay,
}) => {
  const {frame, width, safeBottom} = useFilm();
  const {paths, worldWidth, worldHeight} = geography;
  const print = React.useSyncExternalStore(subscribe, () => false, () => true);
  const view = keyframes ? chronicleViewAt(frame, keyframes)
    : {cx: worldWidth / 2, cy: worldHeight / 2, viewWidth: worldWidth};
  const camera = chronicleViewToCamera(view, width);
  const {cx, cy, zoom, rot = 0} = camera;
  const transform = `translate(${width / 2} ${safeBottom / 2}) rotate(${rot}) scale(${zoom}) translate(${-cx} ${-cy})`;
  const terrain = React.useMemo(() => ({
    land: paths.landPath,
    polygons: terrainPolygons.map(({points, elevation}) => ({d: pathData(points, true), elevation: clamp01(elevation)})),
    rivers: rivers.map(({points, width = 2.2}) => ({d: pathData(points), width})),
    ridges: mountainRidges === undefined
      ? paths.reliefPaths.map((d) => ({d, width: worldWidth * 0.009}))
      : mountainRidges.map(({points, width = 12}) => ({d: pathData(points), width})),
  }), [paths, worldWidth, terrainPolygons, rivers, mountainRidges]);

  return <div style={{position: 'absolute', inset: 0, isolation: 'isolate', background: C.bandBg}}>
    <div style={{position: 'absolute', inset: '0 0 auto', height: safeBottom, overflow: 'hidden',
      background: print ? `radial-gradient(ellipse at 29% 21%, ${C.coastalShelf}, ${C.ocean})` : undefined}}>
      {!print && <ParchmentCanvas width={width} height={safeBottom} frame={frame} camera={camera} terrain={terrain} />}
      <svg width={width} height={safeBottom} style={{position: 'absolute', inset: 0, display: 'block'}}>
        <g transform={transform}>
          <AtlasInk terrain={terrain} paths={paths} borders={showCountryBorders} print={print}
            camera={camera} viewportWidth={width} viewportHeight={safeBottom} />
          {cityMarkers.map((marker, i) => <CitySeal key={i} {...marker} />)}
          {children}
        </g>
        <CompassRose x={width < 1200 ? 86 : 103} y={safeBottom - 94} rotation={rot} />
        <PlateFrame width={width} height={safeBottom} />
      </svg>
      {overlay}
    </div>
  </div>;
};
