export const SHADOW_COLORS = {
  paper: '#f4d9a0',
  amber: '#b8722c',
  wood: '#1e120a',
  crimson: '#b91c1c',
  turquoise: '#0f766e',
  gold: '#d97706',
  ink: '#1c1410',
  bamboo: '#7a501f',
  lampCore: '#fff8dc',
  lampHalo: '#f6cf82',
  screenEdge: '#431e08',
  vermilion: '#c8281d',
  cinnabarGlow: '#ea582e',
  malachite: '#138275',
  jadeGlow: '#2bb6a3',
  orpiment: '#e69a24',
  curtainDeep: '#44110e',
  curtainMid: '#6e1d16',
  brass: '#d89b3c',
  brassHighlight: '#fbe094',
} as const;

export type LacquerTone = 'crimson' | 'turquoise' | 'gold' | 'ink';

export const LACQUER_GRADIENT_STOPS: Record<
  LacquerTone,
  {core: string; mid: string; edge: string; trim: string}
> = {
  crimson: {core: '#e84a2f', mid: '#b91c1c', edge: '#6d0f0f', trim: '#f6ba4c'},
  turquoise: {core: '#25a795', mid: '#0f766e', edge: '#094440', trim: '#f2be5c'},
  gold: {core: '#fbbf45', mid: '#d97706', edge: '#8c4407', trim: '#fff0bd'},
  ink: {core: '#45352b', mid: '#221813', edge: '#110b08', trim: '#d89b3c'},
};
