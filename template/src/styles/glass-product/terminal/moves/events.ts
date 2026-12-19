import {type ManifestBuilder, projectRectToScreen, type CameraState} from '../../../../core';

export function emitCrtTextEvents(
  manifest: ManifestBuilder,
  opts: {
    id: string;
    text: string;
    x: number;
    y: number;
    size: number;
    startFrame: number;
    endFrame: number;
    toFrame: number;
    align?: 'left' | 'center' | 'right';
    pan?: number;
    pass?: boolean;
    sound?: 'tick' | 'beep' | 'click' | 'none';
    tickStepFrames?: number;
    cam?: CameraState;
  }
): void {
  const {
    id,
    text,
    x,
    y,
    size,
    startFrame,
    endFrame,
    toFrame,
    align = 'left',
    pan = 0,
    pass = false,
    sound = 'tick',
    tickStepFrames = 5,
    cam,
  } = opts;

  if (sound === 'tick') {
    const dur = Math.max(1, endFrame - startFrame);
    const step = Math.max(3, tickStepFrames);
    for (let f = Math.round(startFrame); f <= Math.round(endFrame); f += step) {
      manifest.event({
        frame: f,
        type: 'tick',
        gain: 0.42,
        pan,
        duration: 0.04,
      });
      if (f - startFrame > dur && f > startFrame) break;
    }
  } else if (sound !== 'none') {
    manifest.event({
      frame: Math.round(startFrame),
      type: sound,
      gain: 0.65,
      pan,
      duration: sound === 'beep' ? 0.14 : 0.08,
    });
  }

  const chars = Array.from(text);
  let w = 0;
  for (const ch of chars) {
    w += /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(ch) ? size * 1.04 : ch === ' ' ? size * 0.45 : size * 0.62;
  }
  const wx0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const wy0 = y;
  const box = projectRectToScreen([wx0, wy0, wx0 + w, wy0 + size * 1.18], cam);
  const screenSize = cam ? size * cam.zoom : size;

  manifest.text({
    id,
    text,
    fromFrame: startFrame,
    toFrame,
    writeEndFrame: endFrame,
    fontSize: Math.round(screenSize),
    box,
    pass,
  });
}
