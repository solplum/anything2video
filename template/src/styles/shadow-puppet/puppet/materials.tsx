import React from 'react';
import {LACQUER_GRADIENT_STOPS, SHADOW_COLORS, type LacquerTone} from '../palette';
import {TUNABLES} from '../tunables';

const {hide} = TUNABLES;

export function createMaterials(uid: string, lacquer: LacquerTone) {
  const paint = (tone: string) => `url(#${uid}-${tone})`;
  return {
    uid,
    main: paint(lacquer),
    accent: paint(lacquer === 'turquoise' ? 'gold' : 'turquoise'),
    crimson: paint('crimson'),
    gold: paint('gold'),
    ink: paint('ink'),
    brass: paint('brass'),
    veins: paint('veins'),
    trim: LACQUER_GRADIENT_STOPS[lacquer].trim,
  };
}

type Materials = ReturnType<typeof createMaterials>;
export type Paint = Materials | null;

export function PuppetMaterialDefs({uid, focusX, focusY, intensity}: {
  uid: string; focusX: number; focusY: number; intensity: number;
}) {
  const glow = Math.min(1, Math.max(0, intensity * 0.9));
  return (
    <>
      {Object.entries(LACQUER_GRADIENT_STOPS).map(([tone, stop]) => (
        <radialGradient key={tone} id={`${uid}-${tone}`} cx={0.5 + focusX * 0.24} cy={0.42 + focusY * 0.22} r="70%">
          <stop stopColor={stop.core} stopOpacity={1 - glow * 0.14} />
          <stop offset="63%" stopColor={stop.mid} />
          <stop offset="100%" stopColor={stop.edge} />
        </radialGradient>
      ))}
      <radialGradient id={`${uid}-brass`} cx={0.41 + focusX * 0.25} cy={0.31 + focusY * 0.18} r="68%">
        <stop stopColor={SHADOW_COLORS.brassHighlight} stopOpacity={glow} />
        <stop offset="0.42" stopColor={SHADOW_COLORS.brass} />
        <stop offset="0.78" stopColor="#b06926" />
        <stop offset="1" stopColor="#4a2817" />
      </radialGradient>
      <pattern id={`${uid}-veins`} patternUnits="userSpaceOnUse" width="36" height="29">
        <path d="M0 4 Q9 3 16 8 T36 4 M3 23 Q9 17 17 18 T35 13 M12 6 L16 4 M23 18 L26 22"
          fill="none" stroke={SHADOW_COLORS.ink} strokeWidth={0.85} />
        <path d="M0 15 Q11 9 22 12 T36 15 M9 27 Q14 23 19 25" fill="none" stroke={SHADOW_COLORS.brassHighlight} />
        <circle cx={7} cy={8} r={1.4} fill={SHADOW_COLORS.ink} />
      </pattern>
    </>
  );
}

// A null paint reuses the exact pierced geometry, inheriting monochrome ink from <use>.
export function Hide({paint, outline, cuts = '', tone, opacity}: {
  paint: Paint;
  outline: string;
  cuts?: string;
  tone: 'main' | 'accent' | 'crimson' | 'gold' | 'ink';
  opacity: number;
}) {
  const d = `${outline} ${cuts}`;
  if (!paint) return <path d={d} fillRule="evenodd" />;
  return (
    <>
      <path d={d} fill={paint[tone]} fillOpacity={opacity} fillRule="evenodd" strokeWidth={hide.cutEdgeWidth} />
      <path d={d} fill={paint.veins} fillRule="evenodd" opacity={hide.veinOpacity} stroke="none" />
      <path d={outline} fill="none" />
    </>
  );
}
