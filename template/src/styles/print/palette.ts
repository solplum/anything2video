export const PRINT_COLORS = {
  newsprint: '#efe7d5',
  clipping: '#e3d7bc',
  deskDark: '#dfd4bb',
  ink: '#171514',
  charcoal: '#3d3834',
  crimson: '#9b1d20',
  rule: '#24201d',
  ruleLight: '#a69a82',
} as const;

export type PrintToneKey = 'ink' | 'charcoal' | 'crimson' | 'newsprint';

export function resolvePrintColor(tone: PrintToneKey | string): string {
  switch (tone) {
    case 'ink':
      return PRINT_COLORS.ink;
    case 'charcoal':
      return PRINT_COLORS.charcoal;
    case 'crimson':
      return PRINT_COLORS.crimson;
    case 'newsprint':
      return PRINT_COLORS.newsprint;
    default:
      return tone;
  }
}
