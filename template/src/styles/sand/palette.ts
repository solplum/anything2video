export const SAND_COLORS = {
  backlitCore: '#fff5d6',
  backlitWarm: '#ffd984',
  backlitMid: '#f6c46a',
  backlitDeep: '#d48636',
  sandThin: '#7a4b24',
  sandMid: '#4e3018',
  sandThick: '#351f0e',
  sandRidge: '#241409',
  woodFrame: '#4b2e1a',
  woodBezel: '#6d4427',
  subText: '#f8efd9',
  subHighlight: '#ffdf8e',
} as const;

export type SandToneKey = 'bright' | 'warm' | 'amber' | 'soft';

export function resolveSandStrokeColor(tone: SandToneKey | string): string {
  if (tone === 'bright') return SAND_COLORS.backlitCore;
  if (tone === 'warm') return SAND_COLORS.backlitWarm;
  if (tone === 'amber') return SAND_COLORS.backlitMid;
  if (tone === 'soft') return SAND_COLORS.backlitDeep;
  return tone;
}
