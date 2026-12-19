import {createContext, useContext, useLayoutEffect, useMemo, type ReactNode} from 'react';
import type {DataTexture} from 'three';
import {factories} from './textures';
import {MACHINED} from '../palette';
import {TUNABLES} from '../tunables';

type Surface = keyof typeof factories;
type Metal = keyof typeof MACHINED;
const Cache = createContext<Map<Surface, DataTexture> | null>(null);

export function SurfaceResources({children}: {children: ReactNode}) {
  const cache = useMemo(() => new Map<Surface, DataTexture>(), []);
  useLayoutEffect(() => () => cache.forEach((map) => map.dispose()), [cache]);
  return <Cache.Provider value={cache}>{children}</Cache.Provider>;
}

export function useSurface(name: Surface) {
  const cache = useContext(Cache);
  const map = useMemo(() => {
    const current = cache?.get(name);
    if (current) return current;
    const created = factories[name]();
    cache?.set(name, created);
    return created;
  }, [name, cache]);
  // Public parts may also be mounted in a caller's own Three canvas.
  useLayoutEffect(() => () => {
    if (!cache) map.dispose();
  }, [cache, map]);
  return map;
}

const finishes = {
  brushed: {roughness: 0.32, bumpScale: 0.0012},
  turned: {roughness: 0.29, bumpScale: 0.0015},
  perlage: {roughness: 0.39, bumpScale: TUNABLES.perlage.bumpScale},
  geneva: {roughness: 0.34, bumpScale: TUNABLES.geneva.bumpScale},
};

export function Finish({metal, cut = 'brushed', attach}: {
  metal: Metal;
  cut?: keyof typeof finishes;
  attach?: string;
}) {
  const map = useSurface(cut);
  const base = metal === 'goldChaton' ? TUNABLES.gold : metal === 'bluedSteel' ? TUNABLES.blue : MACHINED[metal];
  return (
    <meshStandardMaterial attach={attach} {...base} {...finishes[cut]}
      bumpMap={map} roughnessMap={map} />
  );
}
