import React from 'react';
import {AtlasInk} from './AtlasInk';
import {ChronicleTimelineBar} from './ChronicleTimelineBar';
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
  topClearance?: number;
  children?: React.ReactNode;
  overlay?: React.ReactNode;
};

const defaultGeography = createChronicleProjection();
const empty = [] as const;
const subscribe = () => () => {};

function containsTimelineBar(node: React.ReactNode): boolean {
  for (const child of React.Children.toArray(node)) {
    if (!React.isValidElement<{children?: React.ReactNode}>(child)) continue;
    if (child.type === ChronicleTimelineBar) return true;
    if (child.props?.children && containsTimelineBar(child.props.children)) return true;
  }
  return false;
}

export const ChronicleMapStage: React.FC<ChronicleMapStageProps> = ({
  geography = defaultGeography, keyframes, terrainPolygons = empty, rivers = empty, mountainRidges,
  cityMarkers = [], showCountryBorders = true, topClearance, children, overlay,
}) => {
  const {frame, width, safeBottom} = useFilm();
  const {paths, worldWidth, worldHeight} = geography;
  const print = React.useSyncExternalStore(subscribe, () => false, () => true);
  const view = keyframes ? chronicleViewAt(frame, keyframes)
    : {cx: worldWidth / 2, cy: worldHeight / 2, viewWidth: worldWidth};
  const camera = chronicleViewToCamera(view, width);
  const {cx, cy, zoom, rot = 0} = camera;
  const transform = `translate(${width / 2} ${safeBottom / 2}) rotate(${rot}) scale(${zoom}) translate(${-cx} ${-cy})`;
  const hasBar = containsTimelineBar(overlay);
  const resolvedTop = topClearance ?? (hasBar ? 92 : 18);
  // Deterministic integer scissor box: tuck top clip behind solid timeline bar (y=24..76) so nothing ever pokes out at y=0..24
  const scissorTop = hasBar ? Math.min(resolvedTop, 48) : Math.max(0, resolvedTop);
  const scissorBottom = Math.max(scissorTop + 32, safeBottom - 16);
  const rotRad = (rot * Math.PI) / 180;
  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);
  const markerScreenOpacity = (mx: number, my: number) => {
    const dx = mx - cx;
    const dy = my - cy;
    const sy = safeBottom * 0.5 + (dx * sinR + dy * cosR) * zoom;
    return clamp01((sy - resolvedTop) / 22) * clamp01((scissorBottom - 4 - sy) / 24);
  };
  const terrain = React.useMemo(() => ({
    land: paths.landPath,
    polygons: terrainPolygons.map(({points, elevation}) => ({d: pathData(points, true), elevation: clamp01(elevation)})),
    rivers: rivers.map(({points, width = 2.2}) => ({d: pathData(points), width})),
    ridges: mountainRidges === undefined
      ? paths.reliefPaths.map((d) => ({d, width: worldWidth * 0.009}))
      : mountainRidges.map(({points, width = 12}) => ({d: pathData(points), width})),
  }), [paths, worldWidth, terrainPolygons, rivers, mountainRidges]);

  return <div key={frame} style={{position: 'absolute', inset: 0, isolation: 'isolate', background: C.bandBg}}>
    <div style={{position: 'absolute', inset: '0 0 auto', height: safeBottom, overflow: 'hidden',
      background: print ? `radial-gradient(ellipse at 29% 21%, ${C.coastalShelf}, ${C.ocean})` : undefined}}>
      {!print && <ParchmentCanvas width={width} height={safeBottom} frame={frame} camera={camera} terrain={terrain} />}
      <svg width={width} height={safeBottom} style={{position: 'absolute', inset: 0, display: 'block'}}>
        <g transform={transform}>
          <AtlasInk terrain={terrain} paths={paths} borders={showCountryBorders} print={print}
            camera={camera} viewportWidth={width} viewportHeight={safeBottom} />
        </g>
      </svg>
      <div style={{
        position: 'absolute',
        left: 16,
        top: scissorTop,
        width: Math.max(1, width - 32),
        height: Math.max(1, scissorBottom - scissorTop),
        overflow: 'hidden',
        pointerEvents: 'none',
      }}>
        <svg width={width} height={safeBottom} style={{position: 'absolute', left: -16, top: -scissorTop, display: 'block'}}>
          <g transform={transform}>
            {cityMarkers.map((marker, i) => {
              const op = markerScreenOpacity(marker.x, marker.y);
              return op > 0.01 ? <g key={i} opacity={op}><CitySeal {...marker} /></g> : null;
            })}
            {children}
          </g>
        </svg>
      </div>
      <svg width={width} height={safeBottom} style={{position: 'absolute', inset: 0, display: 'block', pointerEvents: 'none'}}>
        <CompassRose x={103} y={safeBottom - 94} rotation={rot} />
        <PlateFrame width={width} height={safeBottom} />
      </svg>
      {overlay}
    </div>
  </div>;
};
