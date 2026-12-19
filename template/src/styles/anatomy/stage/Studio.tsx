import {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {
  ACESFilmicToneMapping, Color, Mesh, MeshBasicMaterial, PCFShadowMap, PlaneGeometry,
  PMREMGenerator, Scene, type WebGLRenderer,
} from 'three';
import {texture, smooth} from '../materials/textures';
import {TUNABLES} from '../tunables';

const {studio, shadow, optics} = TUNABLES;

function captureStudio(gl: WebGLRenderer) {
  const room = new Scene();
  room.background = new Color('#283543');
  const diffuser = texture(studio.panelSize, (x, y) => {
    const edge = Math.max(Math.abs(2 * x - 1), Math.abs(2 * y - 1));
    const value = (1 - smooth(0.7, 1, edge)) * (0.72 + 0.28 * y);
    return [value, value, value];
  });
  const plane = new PlaneGeometry();
  const generator = new PMREMGenerator(gl);
  const materials: MeshBasicMaterial[] = [];
  try {
    for (const [position, width, height, color, intensity] of studio.panels) {
      const panel = new MeshBasicMaterial({
        color: new Color(color).multiplyScalar(intensity), map: diffuser, toneMapped: false,
      });
      materials.push(panel);
      const box = new Mesh(plane, panel);
      box.scale.set(width, height, 1);
      box.position.fromArray(position);
      box.lookAt(0, 0, 0);
      room.add(box);
    }
    return generator.fromScene(room, studio.pmremSigma);
  } finally {
    generator.dispose();
    plane.dispose();
    diffuser.dispose();
    materials.forEach((material) => material.dispose());
  }
}

export function Studio() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    const {toneMapping, toneMappingExposure} = gl;
    const {type, enabled} = gl.shadowMap;
    const {environment} = scene;
    const target = captureStudio(gl);
    scene.environment = target.texture;
    gl.toneMapping = ACESFilmicToneMapping;
    gl.toneMappingExposure = studio.exposure;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = PCFShadowMap;
    invalidate();
    return () => {
      scene.environment = environment;
      gl.toneMapping = toneMapping;
      gl.toneMappingExposure = toneMappingExposure;
      gl.shadowMap.type = type;
      gl.shadowMap.enabled = enabled;
      target.dispose();
    };
  }, [gl, scene, invalidate]);

  return (
    <>
      <hemisphereLight args={['#e6edfa', '#182330', studio.hemisphere]} />
      <directionalLight
        {...studio.key} castShadow
        shadow-mapSize-width={shadow.resolution} shadow-mapSize-height={shadow.resolution}
        shadow-camera-left={-shadow.extent} shadow-camera-right={shadow.extent}
        shadow-camera-top={shadow.extent} shadow-camera-bottom={-shadow.extent}
        shadow-camera-near={shadow.near} shadow-camera-far={shadow.far}
        shadow-bias={shadow.bias} shadow-normalBias={shadow.normalBias}
        shadow-radius={shadow.radius} shadow-intensity={shadow.intensity}
      />
      <directionalLight {...studio.rim} />
      <directionalLight {...studio.fill} />
    </>
  );
}

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }`;
const fragmentShader = `
  varying vec2 vUv;
  void main() {
    float d = length(vUv - vec2(.49, .55));
    float edge = smoothstep(${optics.start}, ${optics.end}, d);
    gl_FragColor = vec4(0., 0., 0., edge * ${optics.strength});
  }`;

export function Vignette() {
  return (
    <mesh frustumCulled={false} renderOrder={1000}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial transparent depthTest={false} depthWrite={false} toneMapped={false}
        vertexShader={vertexShader} fragmentShader={fragmentShader} />
    </mesh>
  );
}
