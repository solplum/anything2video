import {useMemo} from 'react';

const COUNT = 48;
const MOTES = Float32Array.from({length: COUNT * 3}, (_, i) => {
  const n = Math.floor(i / 3) + 1;
  if (i % 3 === 0) return ((n * 0.618034) % 1 - 0.5) * 11;
  if (i % 3 === 1) return 0.24 + (n * 0.414214) % 1 * 2.6;
  return ((n * 0.732051) % 1 - 0.5) * 7;
});

const vertexShader = `
  uniform float seconds;
  varying float glint;
  void main() {
    float phase = dot(position, vec3(2.6, 4.1, 7.3));
    float t = seconds * 0.42 + phase;
    vec3 p = position + vec3(0.24 * sin(t), 0.18 * sin(0.63*t), 0.15 * cos(1.1*t));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
    gl_PointSize = 3.6 + 1.4 * sin(phase);
    glint = 0.29 + 0.16 * cos(1.8*t);
  }
`;
const fragmentShader = `
  varying float glint;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(1., 0.95, 0.82, glint * (1. - smoothstep(0., 0.5, r)));
  }
`;

export function FloatingDust({frame}: {frame: number}) {
  const uniforms = useMemo(() => ({seconds: {value: frame / 30}}), [frame]);
  return <points frustumCulled={false}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[MOTES, 3]} />
    </bufferGeometry>
    <shaderMaterial transparent depthWrite={false} vertexShader={vertexShader}
      fragmentShader={fragmentShader} uniforms={uniforms} />
  </points>;
}
