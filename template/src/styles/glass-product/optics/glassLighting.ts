import {TUNABLES} from '../tunables';

const {glass, sweep} = TUNABLES;

export type GlassLight = {
  depth: number;
  lift: number;
  impactGlow: number;
  packetPulse: number;
  arrivalSweep: number;
  frame: number;
};

export function glassLighting({depth, lift, impactGlow, packetPulse, arrivalSweep, frame}: GlassLight) {
  const height = Math.max(0.45, 1 + depth * 0.01 + lift * 0.42 - impactGlow * 0.12);
  const edge = Math.max(impactGlow, packetPulse * 0.85);
  const ambient = 0.5 + 0.5 * Math.sin(frame * 0.014 + depth * 0.09);
  const peak = sweep.riseFrames / (sweep.riseFrames + sweep.decayFrames);
  const focus = Math.min(arrivalSweep / peak, (1 - arrivalSweep) / (1 - peak));
  return {
    position: 100 * (focus > 0 ? arrivalSweep : 0.18 + 0.08 * ambient),
    surface: sweep.ambientStrength * ambient + sweep.surfaceOpacity * focus,
    glint: sweep.rimOpacity * Math.max(focus, edge),
    edge,
    shadow: [
      `0 2px 5px rgba(0,3,10,${glass.contactShadow})`,
      `0 ${12 * height}px ${28 * height}px rgba(0,5,16,${glass.nearShadow})`,
      `0 ${34 * height}px ${78 * height}px rgba(0,4,14,${glass.farShadow})`,
      `inset 0 1px 0 rgba(247,252,255,${glass.innerHighlight})`,
      'inset 0 -4px 8px rgba(1,5,15,0.48)',
      'inset 2px 3px 12px rgba(152,201,255,0.09)',
    ].join(', '),
  };
}
