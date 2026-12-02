export const ANATOMY = {
  night: '#0c1118', bench: '#141d29', grid: '#28384a', gridAxis: '#40576b',
  ink: '#edf4fa', label: '#141e2c', edge: '#7892a7',
  steel: '#8394a5', aluminum: '#586f85', brass: '#ba8e46', ceramic: '#dcdfdf',
  cyan: '#38bdf8', amber: '#f59e0b',
} as const;

export const MACHINED = {
  steel: {color: ANATOMY.steel, metalness: 0.72, roughness: 0.33},
  aluminum: {color: ANATOMY.aluminum, metalness: 0.54, roughness: 0.37},
  brass: {color: ANATOMY.brass, metalness: 0.58, roughness: 0.3},
  ceramic: {color: ANATOMY.ceramic, metalness: 0.08, roughness: 0.35},
} as const;
