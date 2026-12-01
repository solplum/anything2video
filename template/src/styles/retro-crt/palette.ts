export const CRT_COLORS = {
  casing: '#050907',
  screen: '#041009',
  screenEdge: '#0a1c12',
  phosphorDim: '#276b3b',
  phosphorMid: '#39c960',
  phosphor: '#7dff8a',
  phosphorBright: '#dcffe2',
  amber: '#ffb347',
  alert: '#ff6b4a',
  subBand: 'rgba(4, 16, 9, 0.94)',
} as const;

export type CrtToneKey = 'green' | 'bright' | 'amber' | 'alert' | 'dim';

export function resolveCrtColor(tone?: CrtToneKey | string): string {
  switch (tone) {
    case 'bright':
      return CRT_COLORS.phosphorBright;
    case 'amber':
      return CRT_COLORS.amber;
    case 'alert':
      return CRT_COLORS.alert;
    case 'dim':
      return CRT_COLORS.phosphorDim;
    case 'green':
    case undefined:
      return CRT_COLORS.phosphor;
    default:
      return tone;
  }
}
