import {FONT_SERIF, clamp01, seg, SPRING, springTo, useFilm, type ManifestBuilder} from '../../core';
import {DIORAMA} from './palette';

export interface DioramaLabel {
  id: string; text: string; x: number; y: number; width: number; size?: number;
  startFrame: number; endFrame: number;
}

export interface FocusBandProps {
  center?: number; halfWidth?: number; blur?: number; shutterFrame?: number;
}

export function TiltShiftFocusBand({center = 0.47, halfWidth = 0.24, blur = 7, shutterFrame}: FocusBandProps) {
  const {frame} = useFilm();
  const top = clamp01(center - halfWidth) * 100;
  const bottom = clamp01(center + halfWidth) * 100;
  const shutterAge = shutterFrame === undefined ? -1 : frame - shutterFrame;
  const strength = clamp01(blur / 10);
  const topAlpha = (0.36 * strength).toFixed(3);
  const botAlpha = (0.38 * strength).toFixed(3);
  return <div aria-hidden style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    <div style={{position: 'absolute', inset: 0,
      background: `linear-gradient(to bottom, rgba(235,228,214,${topAlpha}) 0%, rgba(235,228,214,${(0.14 * strength).toFixed(3)}) ${(top * 0.65).toFixed(1)}%, transparent ${top.toFixed(1)}%, transparent ${bottom.toFixed(1)}%, rgba(71,55,47,${(0.16 * strength).toFixed(3)}) ${(bottom + (100 - bottom) * 0.35).toFixed(1)}%, rgba(71,55,47,${botAlpha}) 100%)`}} />
    {shutterAge >= 0 && shutterAge < 5 && <div style={{position: 'absolute', inset: 0,
      background: DIORAMA.cream, opacity: 0.15 * (1 - shutterAge / 5)}} />}
  </div>;
}

export function emitFocusEvents(manifest: ManifestBuilder, {shutterFrame}: FocusBandProps) {
  if (shutterFrame !== undefined) manifest.event({type: 'camera_shutter', frame: shutterFrame, gain: 0.41});
}

export function emitDioramaTextEvents(manifest: ManifestBuilder, {
  id, text, x, y, width, startFrame, endFrame, size = 48,
}: DioramaLabel) {
  const settledFrame = Math.min(endFrame, startFrame + 6);
  manifest.text({id, text, fromFrame: startFrame, toFrame: endFrame, writeEndFrame: settledFrame,
    fontSize: size, box: [x + 29, y + 14, x + width - 29, y + 14 + Math.ceil(size * 1.2)]});
}

export function DioramaSignpost({text, x, y, width, startFrame, endFrame, size = 48}: DioramaLabel) {
  const {frame} = useFilm();
  if (frame < startFrame || frame > endFrame) return null;
  const pop = springTo(frame, startFrame, 0, 1, SPRING.snappy);
  const fadeOut = endFrame - startFrame > 20 ? clamp01((endFrame - frame) / 5) : 1;
  return (
    <div style={{position: 'absolute', left: x, top: y, width, boxSizing: 'border-box', padding: '10px 25px',
      opacity: clamp01(seg(frame, startFrame, startFrame + 5)) * fadeOut,
      transform: `translateY(${((1 - pop) * 14).toFixed(1)}px) scale(${(0.94 + 0.06 * pop).toFixed(4)})`,
      transformOrigin: 'center bottom',
      background: `linear-gradient(96deg, ${DIORAMA.darkWood}, #654b3a 44%, ${DIORAMA.darkWood})`,
      color: DIORAMA.cream, border: `4px solid ${DIORAMA.brass}`, borderRadius: 8,
      boxShadow: '0 5px 0 #5e452b, 0 14px 30px rgba(34, 24, 18, 0.46), inset 0 0 0 1px rgba(242, 218, 192, 0.42)',
      fontFamily: FONT_SERIF, fontWeight: 700, fontSize: size, lineHeight: 1.2, whiteSpace: 'nowrap'}}>
      {[8, width - 22].map((left) => <span key={left} aria-hidden style={{position: 'absolute', left, top: 'calc(50% - 4px)',
        width: 6, height: 6, borderRadius: '50%', background: DIORAMA.sand, boxShadow: '0 1px 1px #0008'}} />)}
      {text}
    </div>
  );
}
