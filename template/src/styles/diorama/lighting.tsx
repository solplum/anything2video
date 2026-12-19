import {useLayoutEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {Color, OrthographicCamera, PCFShadowMap, Vector2} from 'three';
import {DIORAMA} from './palette';

const KEY = {
  color: '#FFE5C4', intensity: 2.35, mapSize: 2048, extent: 6.4, near: 0.5, far: 24,
  bias: -0.00018, normalBias: 0.012, radius: 3,
};
const FILL = {color: '#bddcff', intensity: 1.03};
const RIM = {color: '#fff1d9', intensity: 1.44};
const TABLE_Y = -0.94;

export function StudioLights() {
  const gl = useThree((state) => state.gl);
  const camera = useMemo(() => new OrthographicCamera(
    -KEY.extent, KEY.extent, KEY.extent, -KEY.extent, KEY.near, KEY.far,
  ), []);
  useLayoutEffect(() => {
    gl.shadowMap.type = PCFShadowMap;
  }, [gl]);
  return <>
    <hemisphereLight args={['#fff5e6', '#bda992', 0.64]} />
    <directionalLight position={[-5, 8, 4]} color={KEY.color} intensity={KEY.intensity} castShadow
      shadow-camera={camera} shadow-mapSize={[KEY.mapSize, KEY.mapSize]}
      shadow-bias={KEY.bias} shadow-normalBias={KEY.normalBias} shadow-radius={KEY.radius} />
    <directionalLight position={[5, 3, 4]} {...FILL} />
    <directionalLight position={[2, 4, -6]} {...RIM} />
    <mesh receiveShadow position={[0, TABLE_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[60, 60]} />
      <meshStandardMaterial color={DIORAMA.cyclorama} roughness={0.96} />
    </mesh>
  </>;
}

const vertexShader = `
  varying vec2 point;
  void main() {
    point = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
const fragmentShader = `
  varying vec2 point;
  uniform vec2 bounds;
  uniform float radius, feather, strength;
  uniform vec3 tint;
  void main() {
    vec2 q = abs(point) - bounds + radius;
    float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - radius;
    float t = max(d, 0.) / feather;
    float occlusion = 0.58 * exp(-6. * t) + 0.42 * (1. - smoothstep(0., 1., t));
    gl_FragColor = vec4(tint, strength * occlusion);
    #include <colorspace_fragment>
  }
`;

export function ContactShade({width, depth, radius, feather, strength, y = 0.002}: {
  width: number; depth: number; radius: number; feather: number; strength: number; y?: number;
}) {
  const uniforms = useMemo(() => ({
    bounds: {value: new Vector2(width / 2, depth / 2)}, radius: {value: radius},
    feather: {value: feather}, strength: {value: strength}, tint: {value: new Color('#37281f')},
  }), [width, depth, radius, feather, strength]);
  return <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[width + 2 * feather, depth + 2 * feather]} />
    <shaderMaterial transparent depthWrite={false} uniforms={uniforms} vertexShader={vertexShader}
      fragmentShader={fragmentShader} />
  </mesh>;
}
