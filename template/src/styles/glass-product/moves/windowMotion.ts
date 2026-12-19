import {clamp01, seg, SPRING, springImpulse, springStep} from '../../../core';
import {TUNABLES} from '../tunables';

export function resolveWindowMotion(
  frame: number, startFrame: number, endFrame: number, depth: number,
  impactFrames: readonly number[], packetArrivalFrames: readonly number[],
) {
  const elapsed = Math.max(0, frame - startFrame);
  const env = endFrame > startFrame ? clamp01(seg(frame, startFrame, Math.min(endFrame, startFrame + 10)) * 1.15) : 1;
  const sp = springStep(elapsed / 30, SPRING.snappy);

  let impactDip = 0;
  let impactGlow = 0;
  for (const hitF of impactFrames) {
    if (frame >= hitF && frame < hitF + 24) {
      impactDip += springImpulse(frame, hitF - 1, {amp: 1, f: 3.8, zeta: 0.44});
      impactGlow = Math.max(impactGlow, Math.exp(-(frame - hitF) * 0.18));
    }
  }
  let packetPulse = 0;
  for (const arrF of packetArrivalFrames) {
    if (frame >= arrF && frame < arrF + 20) {
      packetPulse = Math.max(packetPulse, springImpulse(frame, arrF - 1, {amp: 1, f: 4.2, zeta: 0.48}));
    }
  }

  const depthScale = 1 / Math.max(0.6, 1 - depth / 2400);
  const floatY = Math.sin((frame + depth * 2) * 0.055) * (1.8 + Math.abs(depth) * 0.08);
  const dipPx = impactDip * 4.5 + packetPulse * 1.8;
  const scaleRecoil = 1 - impactDip * 0.015 + packetPulse * 0.008;
  const scale = depthScale * (0.93 + 0.07 * sp) * scaleRecoil;
  const translateY = (1 - sp) * 44 + floatY + dipPx;
  const settleTilt = (1 - clamp01(sp)) * -0.7;

  const {peakFrame, riseFrames, decayFrames} = TUNABLES.sweep;
  const settleFrame = startFrame + peakFrame;
  const arrivalSweep = seg(frame, settleFrame - riseFrames, settleFrame + decayFrames);
  return {
    translateY, settleTilt, scale, impactGlow, packetPulse, arrivalSweep,
    opacity: clamp01(Math.max(env * 0.25, sp)),
    lift: 1 - clamp01(sp),
  };
}
