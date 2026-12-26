import {parallaxOffset, type CameraState} from '../../../core';
import {TUNABLES} from '../tunables';

export function projectSky(
  width: number, height: number, horizonY: number, panX: number, camera?: CameraState,
) {
  const viewW = 1920;
  const viewH = 1080;
  const scale = Math.max(width / viewW, height / viewH);
  const angle = ((camera?.rot ?? 0) * Math.PI) / 180;
  const shift = (depth: number) => camera ? parallaxOffset(camera, depth, viewW / 2) : panX * depth;
  const skyShift = shift(TUNABLES.sky.skyParallax);
  const sunX = viewW * TUNABLES.sky.sunX + skyShift;
  // Anchor the optical horizon above the valley floor on the 1080-unit relief.
  const dx = sunX - (camera?.cx ?? viewW / 2);
  const dy = (horizonY - 0.11) * 1080 - (camera?.cy ?? viewH / 2);
  const unit = scale * (camera?.zoom ?? 1);
  return {
    x: width / 2 + unit * (dx * Math.cos(angle) - dy * Math.sin(angle)),
    y: height / 2 + unit * (dx * Math.sin(angle) + dy * Math.cos(angle)),
    angle, focal: unit * 1080,
    cloudOffset: (skyShift - shift(TUNABLES.sky.cloudParallax)) / 1080,
    actorLightX: sunX - (camera ? 0 : panX),
  };
}
