export const SKETCH_COLORS = {
  paper: '#f6f2e8',
  paperMargin: '#ede7d8',
  gridMinor: '#dce4ed',
  gridMajor: '#c2d0df',
  ink: '#1b2432',
  graphite: '#738091',
  cobalt: '#1f5ea8',
  red: '#c93b2b',
  subBg: 'rgba(244, 240, 230, 0.94)',
} as const;

export type SketchToneKey = 'ink' | 'graphite' | 'cobalt' | 'red';

export function resolveSketchColor(tone: SketchToneKey | string): string {
  switch (tone) {
    case 'ink':
      return SKETCH_COLORS.ink;
    case 'graphite':
      return SKETCH_COLORS.graphite;
    case 'cobalt':
      return SKETCH_COLORS.cobalt;
    case 'red':
      return SKETCH_COLORS.red;
    default:
      return tone;
  }
}
