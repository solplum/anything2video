import {FONT_SERIF, clamp01, useFilm, type ManifestBuilder} from '../../core';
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
  return <div aria-hidden style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    <div style={{position: 'absolute', inset: 0, backdropFilter: `blur(${blur}px)`,
      maskImage: `linear-gradient(to bottom, #000 0%, transparent ${top}%, transparent ${bottom}%, #000 100%)`,
      background: '#47372f12'}} />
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
  manifest.text({id, text, fromFrame: startFrame, toFrame: endFrame, writeEndFrame: startFrame,
    fontSize: size, box: [x + 29, y + 14, x + width - 29, y + 14 + Math.ceil(size * 1.2)]});
}

export function DioramaSignpost({text, x, y, width, startFrame, endFrame, size = 48}: DioramaLabel) {
  const {frame} = useFilm();
  if (frame < startFrame || frame > endFrame) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, width, boxSizing: 'border-box', padding: '10px 25px',
      background: `linear-gradient(96deg, ${DIORAMA.darkWood}, #654b3a 44%, ${DIORAMA.darkWood})`,
      color: DIORAMA.cream, border: `4px solid ${DIORAMA.brass}`, borderRadius: 8,
      boxShadow: '0 5px 0 #725638, 0 12px 28px #47372f32, inset 0 0 0 1px #e6ccb250',
      fontFamily: FONT_SERIF, fontWeight: 700, fontSize: size, lineHeight: 1.2, whiteSpace: 'nowrap'}}>
      {[8, width - 22].map((left) => <span key={left} aria-hidden style={{position: 'absolute', left, top: 'calc(50% - 4px)',
        width: 6, height: 6, borderRadius: '50%', background: DIORAMA.sand, boxShadow: '0 1px 1px #0008'}} />)}
      {text}
    </div>
  );
}
