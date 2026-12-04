export const ANATOMY = {
  night: '#0a0f16', bench: '#131d29', grid: '#28384a', gridAxis: '#40576b',
  ink: '#edf4fa', label: '#141e2c', edge: '#7892a7',
  steel: '#94a6b8', aluminum: '#47596e', brass: '#cfa04e', ceramic: '#e2e5e6',
  cyan: '#38bdf8', amber: '#f59e0b',
} as const;

export const MACHINED = {
  steel: {color: ANATOMY.steel, metalness: 0.88, roughness: 0.22},
  aluminum: {color: ANATOMY.aluminum, metalness: 0.42, roughness: 0.54},
  brass: {color: ANATOMY.brass, metalness: 0.82, roughness: 0.24},
  ceramic: {color: ANATOMY.ceramic, metalness: 0.04, roughness: 0.44},
} as const;
