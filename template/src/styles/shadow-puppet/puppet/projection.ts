import {seg} from '../../../core';
import type {StageLight} from '../stage/light';
import {TUNABLES} from '../tunables';

export function resolveProjection(light: StageLight, distance: number, x: number, y: number, size: number, direction: number, safeBottom: number) {
  if (!Number.isFinite(distance) || distance < 0 || distance >= light.depth) {
    throw new Error(`Puppet distance must be in [0, ${light.depth}) screen pixels`);
  }

  const p = TUNABLES.projection;
  const separation = distance / light.depth;
  const t = seg(separation, p.softnessStart, p.softnessEnd);
  const softness = t * t * (3 - 2 * t);
  const magnification = light.depth / (light.depth - distance);
  const shadowX = light.x + (x - light.x) * magnification;
  const shadowY = light.y + (y - light.y) * magnification;
  // Keep near-screen joint cues registered. Let a fraction of the optical
  // displacement move the whole figure, keeping the ink and shadow concentric.
  const px = x + (shadowX - x) * softness * p.parallax;
  const py = y + (shadowY - y) * softness * p.parallax;
  const scale = size * (1 + (magnification - 1) * softness);
  const spread = p.maxSpread * softness;
  return {
    px,
    py,
    scale,
    placement: `translate(${px.toFixed(3)} ${py.toFixed(3)}) scale(${(scale * direction).toFixed(4)} ${scale.toFixed(4)})`,
    rodEndY: Math.max(TUNABLES.hardware.rodEndY, (safeBottom - py) / Math.max(scale, 0.01)),
    softness,
    spread,
    weight: softness * Math.min(1.2, Math.max(0, light.intensity)),
    focusX: Number((direction * Math.tanh((light.x - x) / light.depth)).toFixed(4)),
    focusY: Number(Math.tanh((light.y - y) / light.depth).toFixed(4)),
  };
}
