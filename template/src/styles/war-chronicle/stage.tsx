import React from 'react';
import {interpolateRgb} from 'd3-interpolate';
import {breathe, clamp01, useFilm} from '../../core';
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
const terrainColors = [C.lowland, C.upland, C.highland, C.mountain];
const tintRamps = terrainColors.slice(1).map((color, i) => interpolateRgb(terrainColors[i], color));

function elevationTint(elevation: number): string {
  const scaled = clamp01(elevation) * tintRamps.length;
  const i = Math.min(tintRamps.length - 1, Math.floor(scaled));
  return tintRamps[i](scaled - i);
}

function RidgeRelief({d, width, regional = false}: {d: string; width: number; regional?: boolean}) {
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={regional ? 0.86 : 0.64}>
    <path d={d} stroke={C.upland} strokeWidth={width * 2.1} />
    <path d={d} stroke={C.highland} strokeWidth={width * 1.4} />
    <path d={d} stroke={C.ridgeInk} strokeWidth={width * 0.93} opacity={0.31}
      transform={`translate(${width * 0.16} ${width * 0.21})`} />
    <path d={d} stroke={C.paper} strokeWidth={width * 0.69} opacity={0.49}
      transform={`translate(${-width * 0.18} ${-width * 0.21})`} />
    <path d={d} stroke={C.mountain} strokeWidth={width * 0.55} opacity={0.74} />
    <path d={d} stroke={C.ridgeInk} strokeWidth={width * 0.08} opacity={0.72} />
  </g>;
}

function CitySeal({x, y, kind = 'city', radius = 7}: ChronicleCityMarker) {
  return <g transform={`translate(${x} ${y}) scale(${radius / 7})`} stroke={C.ink} strokeWidth={1.8}>
    {kind === 'fort' ? <path d="M-8-8h6v3h4v-3h6v6H5v4h3v6H2V5h-4v3h-6V2h3v-4h-3Z" fill={C.paper} />
      : kind === 'port' ? <path d="M0-9 8 0 0 9-8 0Z" fill={C.coastalShelf} />
        : <circle r={7} fill={C.paper} />}
    <circle r={2.7} fill={kind === 'port' ? C.indigo : C.ink} stroke="none" />
  </g>;
}

function CompassRose({x, y, rotation, frame}: {x: number; y: number; rotation: number; frame: number}) {
  const tremor = Math.sin(frame * 0.085) * 1.4;
  const ringScale = breathe(9, frame, 0.025, 0.55);
  return <g transform={`translate(${x} ${y})`} opacity={0.8}>
    <circle r={43 * ringScale} fill={C.paper} fillOpacity={0.54} stroke={C.ridgeInk} strokeWidth={1} />
    <circle r={35} fill="none" stroke={C.ridgeInk} strokeWidth={0.8} strokeDasharray="2 3"
      strokeDashoffset={frame * 0.14} />
    <g transform={`rotate(${rotation + tremor})`}>
      <path d="M-24-24 0-9 24-24 9 0 24 24 0 9-24 24-9 0Z"
        fill={C.bronze} fillOpacity={0.46} stroke={C.ridgeInk} strokeWidth={0.8} />
      <path d="M0-39 6-6 30 0 6 6 0 31-6 6-30 0-6-6Z"
        fill={C.paper} stroke={C.borderInk} strokeWidth={1.25} />
      <path d="M0-39 0 0-6-6Z M30 0 0 0 6-6Z M0 31 0 0 6 6Z M-30 0 0 0-6 6Z" fill={C.ink} />
      <circle r={3.8} fill={C.crimson} stroke={C.paper} strokeWidth={1} />
    </g>
  </g>;
}

export const ChronicleMapStage: React.FC<ChronicleMapStageProps> = ({
  geography = defaultGeography, keyframes, terrainPolygons = [], rivers = [], mountainRidges,
  cityMarkers = [], showCountryBorders = true, children, overlay,
}) => {
  const {frame, width, safeBottom} = useFilm();
  const {paths, worldWidth, worldHeight} = geography;
  const landClip = React.useId();
  const landTint = React.useId();
  const paperFlecks = React.useId();
  const view = keyframes ? chronicleViewAt(frame, keyframes)
    : {cx: worldWidth / 2, cy: worldHeight / 2, viewWidth: worldWidth};
  const {cx, cy, zoom, rot = 0} = chronicleViewToCamera(view, width);
  const transform = `translate(${width / 2} ${safeBottom / 2}) rotate(${rot}) scale(${zoom}) translate(${-cx} ${-cy})`;
  const terrains = React.useMemo(
    () => terrainPolygons.map(({points, elevation}) => ({d: pathData(points, true), fill: elevationTint(elevation)})),
    [terrainPolygons],
  );

  return (
    <div style={{position: 'absolute', inset: 0, background: C.bandBg}}>
      <div style={{
        position: 'absolute', inset: '0 0 auto', height: safeBottom, overflow: 'hidden',
        background: `radial-gradient(ellipse at 26% 14%, ${C.paper}, ${C.coastalShelf} 40%, ${C.ocean} 86%, #b6b29f)`,
      }}>
        <svg width={width} height={safeBottom} style={{position: 'absolute', inset: 0, display: 'block'}}>
          <defs>
            <clipPath id={landClip}><path d={paths.landPath} /></clipPath>
            <linearGradient id={landTint} x2="22%" y2="100%">
              <stop stopColor={C.paper} />
              <stop offset="0.48" stopColor={C.lowland} />
              <stop offset="1" stopColor="#d1c5a7" />
            </linearGradient>
            <pattern id={paperFlecks} width="47" height="41" patternUnits="userSpaceOnUse">
              <path d="M3 6h3m22 9h1m13 17h2M13 30h2M25 38h1" stroke={C.ridgeInk} opacity="0.17" />
              <path d="M9 11h1m27 6h2M6 36h2m15-10h1" stroke={C.paper} opacity="0.52" />
            </pattern>
          </defs>
          <g transform={transform}>
            <path d={paths.landPath} fill="none" stroke={C.coastalShelf} strokeOpacity={0.64}
              strokeWidth={42} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <path d={paths.landPath} fill={`url(#${landTint})`} stroke={C.paper} strokeOpacity={0.48}
              strokeWidth={13} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <g clipPath={`url(#${landClip})`}>
              {mountainRidges === undefined && paths.reliefPaths.map((d, i) =>
                <RidgeRelief key={i} d={d} width={worldWidth * 0.009} />)}
              {terrains.map(({d, fill}, i) => <g key={i}>
                <path d={d} fill="none" stroke={C.ridgeInk} strokeWidth={2.6} opacity={0.28} transform="translate(1.4 2.2)" />
                <path d={d} fill={fill} stroke={C.paper} strokeWidth={1.1} strokeOpacity={0.54} />
              </g>)}
              {mountainRidges?.map(({points, width: ridgeWidth = 12}, i) =>
                <RidgeRelief key={i} d={pathData(points)} width={ridgeWidth} regional />)}
            </g>
            <path d={paths.graticulePath} fill="none" stroke={C.ridgeInk} strokeOpacity={0.17}
              strokeDasharray="2 7" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            {showCountryBorders && <path d={paths.borderPath} fill="none" stroke={C.borderInk}
              strokeOpacity={0.56} strokeWidth={1.15} vectorEffect="non-scaling-stroke" />}
            <path d={paths.landPath} fill="none" stroke={C.borderInk} strokeOpacity={0.82} strokeWidth={1.35}
              strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <g clipPath={`url(#${landClip})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
              {rivers.map(({points, width: riverWidth = 2.2}, i) => <g key={i}>
                <path d={pathData(points)} stroke={C.paper} strokeWidth={riverWidth + 1.5} strokeOpacity={0.59} />
                <path d={pathData(points)} stroke="#627984" strokeWidth={riverWidth} />
              </g>)}
            </g>
          </g>
          <rect aria-hidden="true" width={width} height={safeBottom} fill={`url(#${paperFlecks})`} />
          <g transform={transform}>
            {cityMarkers.map((marker, i) => <CitySeal key={i} {...marker} />)}
            {children}
          </g>
          <CompassRose x={width < 1200 ? 86 : 103} y={safeBottom - 94} rotation={rot} frame={frame} />
          <g aria-hidden="true" fill="none" stroke={C.ridgeInk}>
            <rect x={13} y={13} width={width - 26} height={safeBottom - 26} opacity={0.55} />
            <rect x={19} y={19} width={width - 38} height={safeBottom - 38} strokeWidth={0.65} opacity={0.38} />
            {[[25, 25, 1, 1], [width - 25, 25, -1, 1], [25, safeBottom - 25, 1, -1],
              [width - 25, safeBottom - 25, -1, -1]].map(([x, y, sx, sy]) =>
              <path key={`${x},${y}`} transform={`translate(${x} ${y}) scale(${sx} ${sy})`}
                d="M0 38V0h38M5 24V5h19M7 7l6 3-3 3Z" />)}
          </g>
        </svg>
        {overlay}
      </div>
    </div>
  );
};
