import React from 'react';
import {cancelRender, continueRender, delayRender} from 'remotion';
import {hashSeed, useFilm} from '../../core';
import {TUNABLES as T} from './tunables';

const tiles = new Map<number, string>();

// Indexed grayscale BMP keeps the emulsion entirely integer-based, including encoding.
function emulsion(size: number, seed: number) {
  const cached = tiles.get(seed);
  if (cached) return cached;
  const stride = (size + 3) & ~3;
  const start = 54 + 256 * 4;
  const bytes = new Uint8Array(start + stride * size);
  const view = new DataView(bytes.buffer);
  bytes.set([0x42, 0x4d]);
  view.setUint32(2, bytes.length, true);
  view.setUint32(10, start, true);
  view.setUint32(14, 40, true);
  view.setUint32(18, size, true);
  view.setUint32(22, size, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 8, true);
  for (let i = 0; i < 256; i++) view.setUint32(54 + i * 4, i * 0x010101, true);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) bytes[start + stride * y + x] = hashSeed(seed, x, y) >>> 24;
  }
  let data = '';
  for (let i = 0; i < bytes.length; i += 8192) data += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const url = `data:image/bmp;base64,${btoa(data)}`;
  tiles.set(seed, url);
  return url;
}

function GrainLayer({layer, frame, strength}: {layer: 'fine' | 'cluster'; frame: number; strength: number}) {
  const {size, step, phases, scale, weight} = T.grain[layer];
  const epoch = Math.floor((frame-1) / step);
  const phase = hashSeed(layer, epoch);
  const url = emulsion(size, hashSeed(T.stock.seed, layer, phase % phases));
  React.useLayoutEffect(() => {
    const handle = delayRender(`noir-cinema ${layer} emulsion`);
    const image = new Image();
    image.src = url;
    let pending = true;
    const done = () => {
      if (pending) continueRender(handle);
      pending = false;
    };
    image.decode().then(done, (error) => {
      if (pending) cancelRender(error);
    });
    return done;
  }, [url, layer]);
  return <div style={{position: 'absolute', inset: 0, mixBlendMode: 'soft-light', opacity: strength * weight,
    backgroundImage: `url("${url}")`, backgroundSize: `${size*scale}px ${size*scale}px`,
    backgroundPosition: `${(phase >>> 16) % size}px ${phase % size}px`}} />;
}

function defect(frame: number, period: number, duration: number) {
  const seed = hashSeed(T.stock.seed, period, Math.floor((frame-1) / period));
  const age = (frame-1) % period - Math.floor(period * (0.16 + 0.68 * seed / 0xffffffff));
  if (age < 0 || age >= duration) return null;
  return {x: 45 + (seed >>> 8) % 910, y: (seed >>> 16) % 340, age};
}

export const FilmGrainOverlay: React.FC<{strength?: number}> = ({strength = T.grain.strength}) => {
  const {frame} = useFilm();
  if (strength <= 0) return null;
  const {dustPeriod, scratchPeriod, longPeriod, scratchOpacity} = T.defects;
  const dust = defect(frame, dustPeriod, 2);
  const short = defect(frame, scratchPeriod, 3);
  const long = defect(frame, longPeriod, 5);
  return (
    <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <GrainLayer layer="fine" frame={frame} strength={strength} />
      <GrainLayer layer="cluster" frame={frame} strength={strength} />
      {(dust || long || short) && (
        <svg viewBox="0 0 1000 420" preserveAspectRatio="none" width="100%" height="100%"
          style={{position: 'absolute', inset: 0, opacity: strength / T.grain.strength}}>
          {dust && <path d={`M${dust.x} ${dust.y}l2 1 -1 2 -3 -1Z`} fill="#e8e7e352" />}
          {[short, long].map((mark, i) => mark && (
            <path key={i} d={`M${mark.x} ${i ? 0 : mark.y}q-1 54 0 ${i ? 420 : 84}`}
              fill="none" stroke="#e8e7e3" strokeWidth={0.6} strokeDasharray="29 3 44 1"
              opacity={scratchOpacity * (i ? 0.58 : 1) / (1 + mark.age*0.3)} />
          ))}
        </svg>
      )}
    </div>
  );
};
