import React from 'react';
import {breathe, useFilm} from '../../core';
import {MANGA_PALETTES, SCREENTONE, type MangaPaletteName} from './palette';

export const MangaFrame = React.createContext<number | null>(null);
const Palette = React.createContext<(typeof MANGA_PALETTES)[MangaPaletteName]>(MANGA_PALETTES.clash);
type MangaPaletteCut = {frame: number; palette: MangaPaletteName};

export function useMangaFrame(): number {
  const frozenFrame = React.useContext(MangaFrame);
  const {frame} = useFilm();
  return frozenFrame ?? frame;
}

export function useMangaPalette() {
  return React.useContext(Palette);
}

export const MangaPageStage: React.FC<{
  children: React.ReactNode;
  palette?: MangaPaletteName;
  paletteCuts?: readonly MangaPaletteCut[];
}> = ({children, palette = 'clash', paletteCuts}) => {
  const frame = useMangaFrame();
  const {width, height, safeBottom} = useFilm();
  const selected = paletteCuts?.reduce<MangaPaletteCut | undefined>(
    (last, cut) => (cut.frame <= frame && (!last || cut.frame >= last.frame) ? cut : last),
    undefined,
  );
  const colors = MANGA_PALETTES[selected?.palette ?? palette];
  const portrait = height > width;
  const stripe = portrait
    ? 'polygon(0 59%, 100% 22%, 100% 87%, 0 100%)'
    : 'polygon(0 62%, 100% 16%, 100% 65%, 0 96%)';
  const rails = portrait
    ? `M-20 ${safeBottom * 0.92}L${width + 20} ${safeBottom * 0.56} M-20 ${safeBottom * 0.16}L${width + 20} ${safeBottom * 0.06}`
    : `M-20 ${safeBottom * 0.88}L${width + 20} ${safeBottom * 0.54} M-20 ${safeBottom * 0.24}L${width + 20} ${safeBottom * 0.07}`;

  const railPulse = 0.92 + 0.08 * Math.sin(frame * 0.22);
  const halftoneBreath = breathe(31, frame, 0.06, 0.65);

  return (
    <Palette.Provider value={colors}>
      <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: colors.ink}}>
        <div style={{position: 'absolute', inset: 0, height: safeBottom, background: colors.field, isolation: 'isolate', overflow: 'hidden'}}>
          <div style={{position: 'absolute', inset: 0, clipPath: stripe, backgroundColor: colors.counter}} />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: 'polygon(0 38%, 100% 10%, 100% 34%, 0 83%)',
              color: colors.ink,
              opacity: 0.42 * halftoneBreath,
              backgroundImage: SCREENTONE,
              backgroundSize: '8px 8px',
              backgroundPosition: `${(frame * 0.45).toFixed(1)}px 0px`,
            }}
          />
          <svg
            width={width}
            height={safeBottom}
            aria-hidden="true"
            style={{position: 'absolute', inset: 0, opacity: 0.95 * railPulse, pointerEvents: 'none'}}
          >
            <path d={rails} stroke={colors.ink} strokeWidth={18} fill="none" />
            <path d={rails} stroke={colors.light} strokeWidth={5} fill="none" />
          </svg>
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: 'radial-gradient(rgba(8, 4, 15, 0.16) 0.75px, transparent 0.75px)',
              backgroundSize: '12px 12px',
              pointerEvents: 'none',
            }}
          />
          {children}
          <svg
            width={width}
            height={safeBottom}
            aria-hidden="true"
            style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
          >
            <rect x={1.5} y={1.5} width={width - 3} height={safeBottom - 3} fill="none" stroke={colors.ink} strokeWidth={3} />
          </svg>
        </div>
      </div>
    </Palette.Provider>
  );
};
