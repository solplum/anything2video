import {useLayoutEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import type {PopUpFocusBandOptions} from '../stage';
import {TUNABLES} from '../tunables';

const {lens} = TUNABLES;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D imageMap;
  uniform sampler2D zMap;
  uniform vec2 pixel;
  uniform vec2 band;
  uniform float aperture;
  uniform float focus;
  uniform float nearPlane;
  uniform float farPlane;

  float eyeDepth(vec2 uv) {
    float z = texture2D(zMap, uv).x;
    return nearPlane * farPlane / (farPlane - z * (farPlane - nearPlane));
  }

  void main() {
    float depth = eyeDepth(vUv);
    float offAxis = abs(1.0 - vUv.y - band.x) - band.y;
    float tilt = smoothstep(0.0, ${lens.feather}, offAxis);
    float coc = smoothstep(0.065, ${lens.depthRange}, abs(1.0 - focus / depth));
    float radius = aperture * (0.72 * tilt + 0.28 * coc);
    vec4 color = texture2D(imageMap, vUv);
    if (radius > 0.3) {
      float weight = 1.0;
      for (int i = 0; i < 10; ++i) {
        float t = float(i) + 0.5;
        float angle = t * 2.399963;
        vec2 sampleUV = vUv + vec2(cos(angle), sin(angle)) * pixel * radius * sqrt(t * 0.1);
        // Keep distant page colours out of foreground cut edges.
        float w = 1.0 - smoothstep(0.025, 0.085, abs(eyeDepth(sampleUV) / depth - 1.0));
        color += w * texture2D(imageMap, sampleUV);
        weight += w;
      }
      color /= weight;
    }
    gl_FragColor = vec4(color.rgb / max(color.a, 0.0001), color.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <premultiplied_alpha_fragment>
  }
`;

function makeFocusPass(width: number, height: number) {
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    samples: 4,
    depthTexture: new THREE.DepthTexture(width, height),
  });
  const uniforms = {
    imageMap: {value: target.texture},
    zMap: {value: target.depthTexture},
    pixel: {value: new THREE.Vector2(1 / width, 1 / height)},
    band: {value: new THREE.Vector2()},
    focus: {value: 0},
    aperture: {value: 0},
    nearPlane: {value: lens.camera.near},
    farPlane: {value: lens.camera.far},
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  return {target, uniforms, quad, camera: new THREE.Camera()};
}

export function MacroFocus({
  distance,
  center = lens.center,
  halfWidth = lens.halfWidth,
  blurPx = lens.blurPx,
}: PopUpFocusBandOptions & {distance: number}) {
  const scene = useThree((state) => state.scene);
  const {width, height} = useThree((state) => state.size);
  const pass = useMemo(() => makeFocusPass(width, height), [width, height]);

  useLayoutEffect(() => {
    pass.uniforms.band.value.set(center, halfWidth);
    pass.uniforms.aperture.value = blurPx;
    pass.uniforms.focus.value = distance;
  }, [pass, center, halfWidth, blurPx, distance]);

  // Remotion owns the draw. Resolve this scene's MSAA colour and depth in that same draw.
  useLayoutEffect(() => {
    const before = scene.onBeforeRender;
    const after = scene.onAfterRender;
    scene.onBeforeRender = function (...args) {
      before.apply(this, args);
      const [renderer] = args;
      if (renderer.getRenderTarget() === null) renderer.setRenderTarget(pass.target);
    };
    scene.onAfterRender = function (...args) {
      const [renderer] = args;
      if (renderer.getRenderTarget() === pass.target) {
        renderer.setRenderTarget(null);
        renderer.render(pass.quad, pass.camera);
      }
      after.apply(this, args);
    };
    return () => {
      scene.onBeforeRender = before;
      scene.onAfterRender = after;
      pass.target.dispose();
      pass.quad.geometry.dispose();
      pass.quad.material.dispose();
    };
  }, [pass, scene]);
  return null;
}
