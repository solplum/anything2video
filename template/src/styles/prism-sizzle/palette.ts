export const PRISM_COLORS = {
  obsidian: '#07070b',
  obsidianCard: '#10121a',
  graphite: '#161923',
  chalk: '#f5f4ef',
  ceramic: '#f2f3f7',
  ink: '#0c0d12',
  white: '#ffffff',
  mutedDark: '#96a0b6',
  mutedLight: '#586073',
  hairlineDark: 'rgba(255, 255, 255, 0.16)',
  hairlineLight: '#d6dbe5',
  lime: '#c8ff00',
  cobalt: '#2b59ff',
  magenta: '#ff2a85',
  orange: '#ff5a1f',
  gold: '#f5be6b',
  goldHot: '#ffe6b8',
  sapphire: '#4a9eff',
  sapphireHot: '#9ecbff',
} as const;

export type PrismPolarity = 'obsidian' | 'chalk' | 'lime' | 'titanium';

export interface PrismPolarityTokens {
  mode: PrismPolarity;
  bg: string;
  cardBg: string;
  fg: string;
  accent: string;
  secondary: string;
  muted: string;
  border: string;
  subBg: string;
  subFg: string;
  subAccent: string;
}

export function getPrismPolarity(mode: PrismPolarity): PrismPolarityTokens {
  switch (mode) {
    case 'chalk':
      return {
        mode,
        bg: PRISM_COLORS.chalk,
        cardBg: PRISM_COLORS.white,
        fg: PRISM_COLORS.ink,
        accent: PRISM_COLORS.cobalt,
        secondary: PRISM_COLORS.orange,
        muted: PRISM_COLORS.mutedLight,
        border: PRISM_COLORS.hairlineLight,
        subBg: PRISM_COLORS.obsidian,
        subFg: PRISM_COLORS.chalk,
        subAccent: PRISM_COLORS.lime,
      };
    case 'lime':
      return {
        mode,
        bg: PRISM_COLORS.lime,
        cardBg: PRISM_COLORS.ink,
        fg: PRISM_COLORS.ink,
        accent: PRISM_COLORS.obsidian,
        secondary: PRISM_COLORS.cobalt,
        muted: '#2d3312',
        border: 'rgba(12, 13, 18, 0.22)',
        subBg: PRISM_COLORS.obsidian,
        subFg: PRISM_COLORS.chalk,
        subAccent: PRISM_COLORS.lime,
      };
    case 'titanium':
      return {
        mode,
        bg: PRISM_COLORS.ceramic,
        cardBg: PRISM_COLORS.obsidianCard,
        fg: PRISM_COLORS.ink,
        accent: PRISM_COLORS.orange,
        secondary: PRISM_COLORS.cobalt,
        muted: PRISM_COLORS.mutedLight,
        border: PRISM_COLORS.hairlineLight,
        subBg: PRISM_COLORS.obsidian,
        subFg: PRISM_COLORS.chalk,
        subAccent: PRISM_COLORS.orange,
      };
    case 'obsidian':
    default:
      return {
        mode: 'obsidian',
        bg: PRISM_COLORS.obsidian,
        cardBg: PRISM_COLORS.obsidianCard,
        fg: PRISM_COLORS.white,
        accent: PRISM_COLORS.lime,
        secondary: PRISM_COLORS.magenta,
        muted: PRISM_COLORS.mutedDark,
        border: PRISM_COLORS.hairlineDark,
        subBg: PRISM_COLORS.obsidian,
        subFg: PRISM_COLORS.chalk,
        subAccent: PRISM_COLORS.lime,
      };
  }
}
