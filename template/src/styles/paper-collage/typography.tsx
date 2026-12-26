import React from 'react';
import {staticFile} from 'remotion';
import {
  FONT_SANS,
  FONT_SERIF,
  ManifestBuilder,
  clamp01,
  hashSeed,
  springStep,
  SPRING,
  useFilm,
  projectRectToScreen,
  type CameraState,
} from '../../core';
import {COLLAGE_COLORS, paperForeground, resolvePaperColor, type PaperToneKey} from './palette';

export function emitCollageTextEvents(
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
    sound?: 'paper_tear' | 'paper_flip' | 'tape_pull' | 'click' | 'thud' | 'none';
    cam?: CameraState;
    screenWidth?: number;
    screenHeight?: number;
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
    sound = 'paper_tear',
    cam,
    screenWidth = 1920,
    screenHeight = 1080,
  } = opts;

  if (sound !== 'none') {
    manifest.event({
      frame: Math.round(startFrame),
      type: sound,
      gain: sound === 'paper_tear' ? 0.7 : 0.65,
      pan,
      duration: sound === 'tape_pull' ? 0.25 : 0.35,
    });
  }

  const chars = Array.from(text);
  let w = 0;
  for (const ch of chars) {
    w += /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(ch) ? size * 1.04 : ch === ' ' ? size * 0.35 : size * 0.62;
  }
  const wx0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const wy0 = y;
  const box = projectRectToScreen([wx0, wy0, wx0 + w, wy0 + size * 1.18], cam, screenWidth, screenHeight);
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

function buildStripTornGeom(width: number, height: number, seed: number): {
  poly: string;
  pulpPoly: string;
  fibers: Array<{x1: number; y1: number; x2: number; y2: number}>;
} {
  const cols = Math.max(8, Math.floor(width / 16));
  const rows = Math.max(4, Math.floor(height / 14));
  const dx = width / cols;
  const dy = height / rows;
  const pts: Array<[number, number]> = [];
  const pulpPts: Array<[number, number]> = [];

  const pushPt = (px: number, py: number, nx: number, ny: number, idx: number, tag: string) => {
    pts.push([px, py]);
    const exp = 2.6 + (hashSeed(seed, 'pulp', tag, idx) % 32) / 10;
    pulpPts.push([px + nx * exp, py + ny * exp]);
  };

  for (let i = 0; i <= cols; i++) {
    const j = i === 0 || i === cols ? 0 : ((hashSeed(seed, 't', i) % 8) - 4);
    pushPt(i * dx, j, 0, -1, i, 't');
  }
  for (let i = 1; i <= rows; i++) {
    const j = i === rows ? 0 : ((hashSeed(seed, 'r', i) % 9) - 4);
    pushPt(width + j, i * dy, 1, 0, i, 'r');
  }
  for (let i = cols - 1; i >= 0; i--) {
    const j = i === 0 ? 0 : ((hashSeed(seed, 'b', i) % 8) - 4);
    pushPt(i * dx, height + j, 0, 1, i, 'b');
  }
  for (let i = rows - 1; i >= 1; i--) {
    const j = ((hashSeed(seed, 'l', i) % 9) - 4);
    pushPt(j, i * dy, -1, 0, i, 'l');
  }

  const fibers = pts
    .filter((_, idx) => idx % 2 === 0)
    .map(([px, py], idx) => {
      const dxC = px - width / 2;
      const dyC = py - height / 2;
      const len = Math.hypot(dxC, dyC) || 1;
      const fray = 3.2 + (hashSeed(seed, 'fib', idx) % 36) / 10;
      return {
        x1: Number(px.toFixed(1)),
        y1: Number(py.toFixed(1)),
        x2: Number((px + (fray * dxC) / len).toFixed(1)),
        y2: Number((py + (fray * dyC) / len).toFixed(1)),
      };
    });

  return {
    poly: pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' '),
    pulpPoly: pulpPts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' '),
    fibers,
  };
}

/** 12fps stepped hand-torn paper label strip (4-layer torn cardstock + pulp rim + soft shadow) */
export const CutoutHeadline: React.FC<{
  text: string;
  x: number;
  y: number;
  size: number;
  startFrame: number;
  endFrame: number;
  paper?: PaperToneKey | string;
  textColor?: string;
  tiltDeg?: number;
  sans?: boolean;
  align?: 'left' | 'center' | 'right';
}> = ({
  text,
  x,
  y,
  size,
  startFrame,
  endFrame,
  paper = 'cream',
  textColor,
  tiltDeg = -1.2,
  sans = false,
  align = 'left',
}) => {
  const {frame} = useFilm();
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const chars = Array.from(text);
  let textW = 0;
  for (const ch of chars) {
    textW += /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(ch) ? size * 1.04 : ch === ' ' ? size * 0.35 : size * 0.62;
  }
  const boxW = Math.round(textW + 68);
  const boxH = Math.round(size * 1.24 + 28);
  const seed = hashSeed('cutout-strip', text, Math.round(x), Math.round(y));
  const geom = React.useMemo(() => buildStripTornGeom(boxW, boxH, seed), [boxW, boxH, seed]);
  if (frame < startFrame) return null;

  const steppedF = Math.floor((frame * 12) / 30) * 2.5;
  const sp = springStep(Math.max(0, steppedF - startFrame) / 30, SPRING.bouncy);
  const bg = resolvePaperColor(paper);
  const col = textColor ?? paperForeground(bg);
  const left = align === 'center' ? x - boxW / 2 : align === 'right' ? x - boxW : x;
  const airborne = 1 - clamp01(sp);
  const slideY = (1 - sp) * -32;
  const scale = 1 + 0.04 * airborne;
  const boil = (((hashSeed('hl-boil', seed, Math.floor((frame * 12) / 30) % 6) % 100) / 50) - 1) * 0.45;
  const shX = (5 + 11 * airborne).toFixed(1);
  const shY = (7 + 13 * airborne).toFixed(1);
  const blurId = `hl-blur-${uid}`;

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: y,
        width: boxW,
        height: boxH,
        transform: `translateY(${slideY.toFixed(1)}px) scale(${scale.toFixed(4)}) rotate(${(tiltDeg + boil).toFixed(2)}deg)`,
        pointerEvents: 'none',
      }}
    >
      <svg width={boxW} height={boxH} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <defs>
          <filter id={blurId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={4 + 4 * airborne} />
          </filter>
        </defs>
        {/* 1. Soft directional cast shadow */}
        <polygon
          points={geom.pulpPoly}
          fill={COLLAGE_COLORS.espresso}
          opacity={0.22 + 0.06 * airborne}
          transform={`translate(${shX}, ${shY})`}
          filter={`url(#${blurId})`}
        />
        {/* 2. Tight contact shadow */}
        <polygon
          points={geom.pulpPoly}
          fill={COLLAGE_COLORS.espresso}
          opacity={0.14}
          transform="translate(2, 3)"
        />
        {/* 3. Exposed torn cotton-pulp rim & fibers */}
        <polygon points={geom.pulpPoly} fill={COLLAGE_COLORS.paperPulp} />
        <g stroke={COLLAGE_COLORS.paperPulp} strokeWidth={0.9} strokeLinecap="round" opacity={0.85}>
          {geom.fibers.map((f, idx) => (
            <line key={idx} x1={f.x1} y1={f.y1} x2={f.x2} y2={f.y2} />
          ))}
        </g>
        {/* 4. Colored cardstock face (MUST remain last <polygon> for style-collage test) */}
        <polygon points={geom.poly} fill={bg} stroke="rgba(38, 31, 26, 0.16)" strokeWidth={1} strokeLinejoin="round" />
      </svg>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 2,
          backgroundImage: `url("${staticFile('textures/newsprint.png')}")`,
          backgroundSize: '360px 360px',
          opacity: 0.22,
          mixBlendMode: 'multiply',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'relative',
          width: boxW,
          height: boxH,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: sans ? FONT_SANS : FONT_SERIF,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.15,
          color: col,
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    </div>
  );
};
