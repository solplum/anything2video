export const KINETIC_COLORS = {
  cream: '#f5f0e6',
  creamDeep: '#ebe2d0',
  ink: '#141414',
  inkSoft: '#22201e',
  vermilion: '#d93829',
  vermilionDeep: '#b4271a',
} as const;

export type PolarityMode = 'cream' | 'ink' | 'vermilion';

export interface ScreenPolarity {
  mode: PolarityMode;
  bg: string;
  fg: string;
  accent: string;
  subBg: string;
  subFg: string;
  subAccent: string;
  subBorder: string;
  gridLine: string;
  gridBold: string;
  watermark: string;
  panelBg: string;
  panelFg: string;
  panelAccent: string;
  kickerBg: string;
  kickerFg: string;
  vignette: string;
  grainOpacity: number;
}

export function getScreenPolarity(mode: PolarityMode): ScreenPolarity {
  switch (mode) {
    case 'ink':
      return {
        mode,
        bg: KINETIC_COLORS.ink,
        fg: KINETIC_COLORS.cream,
        accent: KINETIC_COLORS.vermilion,
        subBg: KINETIC_COLORS.ink,
        subFg: KINETIC_COLORS.cream,
        subAccent: KINETIC_COLORS.vermilion,
        subBorder: `3px solid ${KINETIC_COLORS.vermilion}`,
        gridLine: 'rgba(245, 240, 230, 0.08)',
        gridBold: 'rgba(245, 240, 230, 0.24)',
        watermark: 'rgba(245, 240, 230, 0.065)',
        panelBg: KINETIC_COLORS.cream,
        panelFg: KINETIC_COLORS.ink,
        panelAccent: KINETIC_COLORS.vermilion,
        kickerBg: KINETIC_COLORS.vermilion,
        kickerFg: KINETIC_COLORS.cream,
        vignette: 'rgba(0, 0, 0, 0.45)',
        grainOpacity: 0.28,
      };
    case 'vermilion':
      return {
        mode,
        bg: KINETIC_COLORS.vermilion,
        fg: KINETIC_COLORS.cream,
        accent: KINETIC_COLORS.ink,
        subBg: KINETIC_COLORS.ink,
        subFg: KINETIC_COLORS.cream,
        subAccent: KINETIC_COLORS.vermilion,
        subBorder: `3px solid ${KINETIC_COLORS.cream}`,
        gridLine: 'rgba(20, 20, 20, 0.12)',
        gridBold: 'rgba(245, 240, 230, 0.34)',
        watermark: 'rgba(20, 20, 20, 0.11)',
        panelBg: KINETIC_COLORS.ink,
        panelFg: KINETIC_COLORS.cream,
        panelAccent: KINETIC_COLORS.vermilion,
        kickerBg: KINETIC_COLORS.ink,
        kickerFg: KINETIC_COLORS.cream,
        vignette: 'rgba(65, 10, 6, 0.38)',
        grainOpacity: 0.34,
      };
    case 'cream':
    default:
      return {
        mode: 'cream',
        bg: KINETIC_COLORS.cream,
        fg: KINETIC_COLORS.ink,
        accent: KINETIC_COLORS.vermilion,
        subBg: KINETIC_COLORS.cream,
        subFg: KINETIC_COLORS.ink,
        subAccent: KINETIC_COLORS.vermilion,
        subBorder: `3px solid ${KINETIC_COLORS.ink}`,
        gridLine: 'rgba(20, 20, 20, 0.08)',
        gridBold: 'rgba(20, 20, 20, 0.24)',
        watermark: 'rgba(20, 20, 20, 0.06)',
        panelBg: KINETIC_COLORS.ink,
        panelFg: KINETIC_COLORS.cream,
        panelAccent: KINETIC_COLORS.vermilion,
        kickerBg: KINETIC_COLORS.vermilion,
        kickerFg: KINETIC_COLORS.cream,
        vignette: 'rgba(38, 28, 18, 0.18)',
        grainOpacity: 0.36,
      };
  }
}
