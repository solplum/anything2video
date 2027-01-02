import React from 'react';
import {useFilm} from '../../../core';
import {SHADOW_COLORS, type LacquerTone} from '../palette';
import {usePuppetLight} from '../stage';
import {TUNABLES} from '../tunables';
import {drawPuppet, type PuppetDrawOptions} from './drawPuppet';
import type {PuppetHeadwear} from './Head';
import type {PuppetHandProp} from './Limbs';
import {createMaterials, PuppetMaterialDefs} from './materials';
import {resolvePose, type PuppetPose} from './pose';
import {resolveProjection} from './projection';
import {Silhouette} from './Silhouette';

const subscribe = () => () => {};

function CanvasPuppet(props: PuppetDrawOptions) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = el.getContext('2d', {willReadFrequently: true});
    if (ctx) {
      drawPuppet(ctx, props);
    }
  });
  return (
    <canvas
      ref={ref}
      width={props.width}
      height={props.height}
      aria-hidden="true"
      style={{position: 'absolute', left: 0, top: 0, width: props.width, height: props.height, pointerEvents: 'none'}}
    />
  );
}

export const ArticulatedPuppet: React.FC<{
  x?: number;
  y?: number;
  scale?: number;
  facing?: 'left' | 'right';
  distance?: number;
  lacquer?: LacquerTone;
  pose?: PuppetPose;
  rods?: boolean;
  flags?: boolean;
  headwear?: PuppetHeadwear;
  handProp?: PuppetHandProp;
  /** Optional authored contact frame for a gesture clock. */
  actionContactFrame?: number;
}> = ({
  x,
  y,
  scale,
  facing = 'right',
  distance = 32,
  lacquer = 'crimson',
  pose,
  rods = true,
  flags = false,
  headwear = 'general',
  handProp = 'none',
  actionContactFrame,
}) => {
  const {frame, width, safeBottom} = useFilm();
  const light = usePuppetLight();
  const uid = React.useId().replace(/:/g, '');
  const server = React.useSyncExternalStore(subscribe, () => false, () => true);
  const cx = x ?? width * 0.5;
  const cy = y ?? safeBottom * 0.42;
  const size = scale ?? Math.min(width, safeBottom) / 505;
  const direction = facing === 'right' ? 1 : -1;
  const projection = resolveProjection(light, distance, cx, cy, size, direction, safeBottom);
  const resolvedPose = resolvePose(frame, cx, projection.rodEndY, pose, actionContactFrame);

  if (!server) {
    return (
      <CanvasPuppet
        width={width}
        height={safeBottom}
        px={projection.px}
        py={projection.py}
        scale={projection.scale}
        direction={direction}
        lacquer={lacquer}
        pose={resolvedPose}
        rods={rods}
        flags={flags}
        headwear={headwear}
        handProp={handProp}
        softness={projection.softness}
        weight={projection.weight}
        spread={projection.spread}
        focusX={projection.focusX}
        focusY={projection.focusY}
        intensity={light.intensity}
      />
    );
  }

  const body = {pose: resolvedPose, rods, flags, headwear, handProp, softness: projection.softness};
  const paint = createMaterials(uid, lacquer);
  const {outlineWidth} = TUNABLES.hide;
  const {shellWeights} = TUNABLES.projection;

  return (
    <svg width={width} height={safeBottom} aria-hidden="true" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs>
        <PuppetMaterialDefs uid={uid} focusX={projection.focusX} focusY={projection.focusY} intensity={light.intensity} />
      </defs>
      <g transform={projection.placement} stroke={SHADOW_COLORS.ink} strokeLinejoin="round">
        {projection.weight > 0 && (
          <g fill={SHADOW_COLORS.ink}>
            {shellWeights.map((opacity, i) => (
              <g key={i} opacity={projection.weight * opacity}
                strokeWidth={outlineWidth + projection.spread * (i + 1) / shellWeights.length}>
                <Silhouette {...body} paint={null} />
              </g>
            ))}
          </g>
        )}
        <g strokeWidth={outlineWidth} opacity={1 - 0.18 * projection.softness}>
          <Silhouette {...body} paint={paint} />
        </g>
      </g>
    </svg>
  );
};
