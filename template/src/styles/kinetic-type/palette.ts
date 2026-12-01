export const KINETIC_COLORS = {
  cream: '#f5f0e6',
  ink: '#141414',
  vermilion: '#d93829',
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
      };
  }
}
