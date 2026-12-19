import {parallaxOffset, type CameraState} from '../../../core';
import {TUNABLES} from '../tunables';

export function projectSky(
  width: number, height: number, slot: boolean, horizonY: number, panX: number, camera?: CameraState,
) {
  const portrait = height > width;
  const viewW = portrait ? 1080 : 1920;
  const viewH = portrait ? 1920 : 1080;
  const scale = Math.max(width / viewW, height / viewH);
  const fit = slot ? 0.5625 : 1;
  const worldW = viewW / fit;
  const worldH = slot ? 1080 : viewH;
  const angle = ((camera?.rot ?? 0) * Math.PI) / 180;
  const shift = (depth: number) => camera ? parallaxOffset(camera, depth, worldW / 2) : panX * depth;
  const skyShift = shift(TUNABLES.sky.skyParallax);
  const sunX = worldW * TUNABLES.sky.sunX + skyShift;
  // Anchor the optical horizon above the valley floor, on the same 1080-unit relief in all modes.
  const dx = sunX - (camera?.cx ?? worldW / 2);
  const dy = (horizonY - 0.11) * 1080 - (camera?.cy ?? worldH / 2);
  const unit = scale * fit * (camera?.zoom ?? 1);
  return {
    x: width / 2 + unit * (dx * Math.cos(angle) - dy * Math.sin(angle)),
    y: height / 2 + scale * (slot ? 520 + fit * 540 - viewH / 2 : 0)
      + unit * (dx * Math.sin(angle) + dy * Math.cos(angle)),
    angle, focal: unit * 1080,
    cloudOffset: (skyShift - shift(TUNABLES.sky.cloudParallax)) / 1080,
    actorLightX: sunX - (camera ? 0 : panX),
  };
}
