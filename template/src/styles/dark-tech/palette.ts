export const DARK_TECH_COLORS = {
  abyss: '#070a12',
  stage: '#0d1322',
  moduleFill: '#101b30',
  gridLine: 'rgba(45, 226, 230, 0.08)',
  hairline: '#243554',
  textPrimary: '#eaf2ff',
  textMuted: '#88a0c6',
  cyan: '#2de2e6',
  cyanGlow: 'rgba(45, 226, 230, 0.32)',
  amber: '#ff9f38',
  amberGlow: 'rgba(255, 159, 56, 0.30)',
  subBand: 'linear-gradient(180deg, rgba(7, 10, 18, 0.95) 0%, rgba(7, 10, 18, 0.99) 100%)',
} as const;

export type DarkTechToneKey = 'cyan' | 'amber' | 'silver' | 'muted';

export function resolveDarkTechColor(tone?: DarkTechToneKey | string): string {
  switch (tone) {
    case 'amber':
      return DARK_TECH_COLORS.amber;
    case 'silver':
      return DARK_TECH_COLORS.textPrimary;
    case 'muted':
      return DARK_TECH_COLORS.textMuted;
    case 'cyan':
    case undefined:
      return DARK_TECH_COLORS.cyan;
    default:
      return tone;
  }
}
