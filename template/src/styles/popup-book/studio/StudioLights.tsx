import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {PopUpLightConfig, PopUpLightPreset} from '../palette';
import {TUNABLES} from '../tunables';

const {studio, shadow} = TUNABLES;

// Project the three broad studio reflectors onto the diffuse basis sampled by Lambert.
function studioProbe(light: PopUpLightConfig) {
  const sh = new THREE.SphericalHarmonics3();
  const basis = new Array<number>(9);
  const panel = (x: number, y: number, z: number, tint: string, power: number) => {
    THREE.SphericalHarmonics3.getBasisAt(new THREE.Vector3(x, y, z).normalize(), basis);
    const color = new THREE.Vector3().setFromColor(new THREE.Color(tint));
    sh.coefficients.forEach((coefficient, i) => coefficient.addScaledVector(color, basis[i] * power));
  };
  panel(-0.7, 1, 0.1, light.hemiSky, studio.bounce.ceiling);
  panel(1, 0.1, 0.65, light.fill, studio.bounce.reflector);
  panel(0, -1, 0.6, light.hemiGround, studio.bounce.floor);
  return new THREE.LightProbe(sh);
}

export const StudioLights: React.FC<{preset: PopUpLightPreset}> = ({preset}) => {
  const light = studio.presets[preset];
  const rim = studio.rimLight[preset];
  const probe = useMemo(() => studioProbe(light), [light]);
  return (
    <>
      <hemisphereLight args={[light.hemiSky, light.hemiGround, light.hemiIntensity]} />
      <primitive object={probe} />
      <directionalLight
        position={studio.key}
        intensity={light.keyIntensity}
        color={light.key}
        castShadow
        shadow-mapSize={[shadow.size, shadow.size]}
        shadow-camera-left={-shadow.halfWidth}
        shadow-camera-right={shadow.halfWidth}
        shadow-camera-top={shadow.halfHeight}
        shadow-camera-bottom={-shadow.halfHeight}
        shadow-camera-near={shadow.near}
        shadow-camera-far={shadow.far}
        shadow-bias={shadow.bias}
        shadow-normalBias={shadow.normalBias}
        shadow-radius={shadow.radius}
      />
      <directionalLight position={studio.fill} intensity={light.fillIntensity} color={light.fill} />
      <directionalLight position={studio.rim} intensity={rim.intensity} color={rim.color} />
    </>
  );
};
