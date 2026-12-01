import React from 'react';
import {delayRender, continueRender, staticFile} from 'remotion';

export const FONT_HEADING = `'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', sans-serif`;
export const FONT_BODY = `'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', sans-serif`;
export const FONT_NUM = `'Orbitron', 'Audiowide', 'Noto Sans SC', sans-serif`;
export const FONT_SERIF = `'Noto Serif SC', 'Songti SC', 'STSong', serif`;
export const FONT_MONO = `'Orbitron', 'SF Mono', 'Menlo', 'Noto Sans SC', monospace`;

let fontsPromise: Promise<void> | null = null;

export function ensureFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      new FontFace('Noto Sans SC', `url(${staticFile('fonts/NotoSansSC.ttf')})`, {weight: '100 900'} as FontFaceDescriptors).load(),
      new FontFace('Audiowide', `url(${staticFile('fonts/Audiowide-Regular.ttf')})`).load(),
      new FontFace('Orbitron', `url(${staticFile('fonts/Orbitron[wght].ttf')})`, {weight: '400 900'} as FontFaceDescriptors).load(),
      new FontFace('Noto Serif SC', `url(${staticFile('fonts/NotoSerifSC[wght].ttf')})`, {weight: '100 900'} as FontFaceDescriptors).load(),
    ])
      .then((fs) => {
        fs.forEach((f) => (document.fonts as unknown as {add: (f: FontFace) => void}).add(f));
        return document.fonts.ready.then(() => undefined);
      })
      .catch(() => undefined);
  }
  return fontsPromise;
}

export const Fonts: React.FC = () => {
  const [handle] = React.useState(() => delayRender('fonts'));
  React.useEffect(() => {
    ensureFontsLoaded().finally(() => continueRender(handle));
  }, [handle]);
  return null;
};
