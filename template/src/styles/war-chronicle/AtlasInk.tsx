import React from 'react';
import {interpolateRgb} from 'd3-interpolate';
import type {ChronicleProjection} from './geo';
import {CHRONICLE_COLORS as C} from './palette';
import type {Terrain} from './parchment/terrainMask';
import {TUNABLES} from './tunables';

const {atlas, relief} = TUNABLES;
const elevationTint = interpolateRgb(C.lowland, C.mountain);

export function AtlasInk({terrain, paths, borders, print}: {
  terrain: Terrain; paths: ChronicleProjection['paths']; borders: boolean; print: boolean;
}) {
  const id = React.useId().replace(/:/g, '');
  const clip = `url(#land-${id})`;
  return <g fill="none" strokeLinejoin="round">
    <defs>
      <clipPath id={`land-${id}`}><path d={terrain.land} /></clipPath>
      <pattern id={`ridge-${id}`} width="2.4" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <path d="M.3 0V4.8M1.5 2V6" stroke={C.ridgeInk} strokeWidth=".31" />
      </pattern>
    </defs>
    {[18, 10, 5].map((w, i) => <path key={w} d={terrain.land} stroke={i === 1 ? C.indigo : C.paper}
      strokeWidth={w} strokeOpacity={i === 1 ? 0.1 : 0.22} vectorEffect="non-scaling-stroke" />)}
    {print && <path d={terrain.land} fill={C.lowland} />}
    <g clipPath={clip}>
      {print && terrain.polygons.map(({d, elevation}, i) => <path key={i} d={d} fill={elevationTint(elevation)} />)}
      {terrain.ridges.map(({d, width}, i) => <g key={i} strokeLinecap="round">
        {print && <path d={d} stroke={C.mountain} opacity=".42" strokeWidth={width * 1.55} />}
        <path d={d} stroke={`url(#ridge-${id})`} strokeWidth={width * 1.3} opacity={relief.hatchOpacity}
          transform={`translate(${width * 0.16} ${width * 0.23})`} />
        <path d={d} stroke={C.ridgeInk} strokeWidth=".85" strokeOpacity=".48" vectorEffect="non-scaling-stroke" />
      </g>)}
    </g>
    <path d={paths.graticulePath} stroke={C.ridgeInk} strokeOpacity={atlas.graticuleOpacity}
      strokeDasharray="2 6" strokeWidth={atlas.graticuleWidth} vectorEffect="non-scaling-stroke" />
    {borders && <path d={paths.borderPath} stroke={C.borderInk} strokeOpacity={atlas.borderOpacity}
      strokeWidth={atlas.borderWidth} vectorEffect="non-scaling-stroke" />}
    <path d={terrain.land} stroke={C.borderInk} strokeOpacity={0.82}
      strokeWidth={atlas.coastWidth} vectorEffect="non-scaling-stroke" />
    <g clipPath={clip} strokeLinecap="round">
      {terrain.rivers.map(({d, width}, i) => <g key={i}>
        <path d={d} stroke={C.paper} strokeWidth={width * 1.45} strokeOpacity={0.68} />
        <path d={d} stroke={atlas.riverInk} strokeWidth={width} />
        <path d={d} stroke={C.coastalShelf} strokeWidth={width * 0.26} strokeOpacity=".65" />
      </g>)}
    </g>
  </g>;
}
