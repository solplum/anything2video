import React, {useLayoutEffect, useRef} from 'react';
import {
  FONT_MONO,
  FONT_SANS,
  FONT_SERIF,
  LiveStatHUD,
  MilestoneCard,
  SPRING,
  springTo,
  stepFrame,
  useFilm,
  type LiveStatHudSpec,
  type ManifestBuilder,
  type MilestoneCardSpec,
} from '../../core';

export const BAYER_4X4: readonly (readonly [number, number, number, number])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const SIM_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  [14, 16, 26],
  [26, 30, 48],
  [44, 52, 78],
  [76, 86, 116],
  [152, 92, 44],
  [224, 152, 56],
  [252, 224, 134],
  [224, 67, 40],
  [235, 228, 208],
  [242, 198, 156],
  [54, 128, 116],
];

export type LifeSimSound = 'stat_tick' | 'stat_breakthrough' | 'chip_confirm' | 'chip_levelup';

export function emitLifeSimEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: LifeSimSound; frame: number; gain?: number; pan?: number; duration?: number}>
): void {
  for (const ev of events) {
    manifest.event({
      type: ev.type,
      frame: ev.frame,
      gain: ev.gain ?? 0.6,
      pan: ev.pan ?? 0,
      ...(ev.duration ? {duration: ev.duration} : {}),
    });
  }
}

export function quantizeBayerColor(
  x: number,
  y: number,
  r: number,
  g: number,
  b: number
): readonly [number, number, number] {
  const threshold = (BAYER_4X4[y & 3][x & 3] / 16 - 0.5) * 44;
  const rr = r + threshold;
  const gg = g + threshold;
  const bb = b + threshold;
  let best = SIM_PALETTE[0];
  let bestDist = Infinity;
  for (const col of SIM_PALETTE) {
    const dr = rr - col[0];
    const dg = gg - col[1];
    const db = bb - col[2];
    const d = dr * dr + dg * dg + db * db;
    if (d < bestDist) {
      bestDist = d;
      best = col;
    }
  }
  return best;
}

export type LifeMontagePreset = 'stadium' | 'bedroom' | 'city-night' | 'summit';

function drawMontageFrame(
  ctx: CanvasRenderingContext2D,
  preset: LifeMontagePreset,
  stepped: number,
  logicalW: number,
  logicalH: number
): void {
  const img = ctx.createImageData(logicalW, logicalH);
  const data = img.data;
  const phase = stepped * 0.14;
  const bob = stepped % 16 < 8 ? 0 : -1;
  const sweep = Math.sin(phase) * 18;

  for (let y = 0; y < logicalH; y++) {
    for (let x = 0; x < logicalW; x++) {
      let r = 16 + (y / logicalH) * 14;
      let g = 18 + (y / logicalH) * 14;
      let b = 30 + (y / logicalH) * 20;

      if (preset === 'stadium') {
        const beam1 = Math.max(0, 1 - Math.abs(x - (66 + sweep * 0.4 + y * 0.52)) / (8 + y * 0.24));
        const beam2 = Math.max(0, 1 - Math.abs(x - (174 - sweep * 0.4 - y * 0.52)) / (8 + y * 0.24));
        const cone = Math.min(1, beam1 * 0.72 + beam2 * 0.72) * (y > 8 && y < 108 ? 1 : 0.2);
        r += cone * 195;
        g += cone * 140;
        b += cone * 52;
        if (y >= 96) {
          const glow = Math.max(0, 1 - Math.abs(x - 120) / 72) * 0.75;
          r = 34 + glow * 135;
          g = 36 + glow * 95;
          b = 54 + glow * 40;
          if (y === 96 && x > 66 && x < 174) {
            r = 230;
            g = 185;
            b = 98;
          }
        }
        if (x >= 86 && x <= 154 && y >= 14 && y <= 40) {
          const border = x === 86 || x === 154 || y === 14 || y === 40;
          if (border) {
            r = 224;
            g = 152;
            b = 56;
          } else if (y <= 21) {
            r = 188;
            g = 48;
            b = 34;
          } else {
            r = 20;
            g = 24;
            b = 36;
          }
        }
        const hx = x - 120;
        const hy = y - (70 + bob);
        if (Math.abs(hx) <= 3 && hy >= 0 && hy <= 5) {
          r = 242;
          g = 198;
          b = 156;
        } else if (
          (Math.abs(hx) <= 5 && hy >= 6 && hy <= 16) ||
          ((Math.abs(hx + 3) <= 1 || Math.abs(hx - 3) <= 1) && hy >= 17 && hy <= 25)
        ) {
          r = 224;
          g = 67;
          b = 40;
        } else if ((Math.abs(hx + 7) <= 1 || Math.abs(hx - 7) <= 1) && hy >= -4 && hy <= 7) {
          r = 235;
          g = 186;
          b = 140;
        } else if (Math.abs(hx) <= 22 && hy === -5) {
          r = 235;
          g = 228;
          b = 208;
        } else if ((Math.abs(hx + 20) <= 3 || Math.abs(hx - 20) <= 3) && hy >= -10 && hy <= 0) {
          r = 250;
          g = 200;
          b = 72;
        }
      } else if (preset === 'bedroom') {
        const lampDist = Math.hypot(x - (168 + sweep * 0.2), y - 48);
        const warm = Math.max(0, 1 - lampDist / 76);
        r = 26 + warm * 195;
        g = 28 + warm * 145;
        b = 42 + warm * 55;
        if (y > 88) {
          r = 76 + warm * 80;
          g = 52 + warm * 46;
          b = 36 + warm * 22;
        }
        if (x > 26 && x < 72 && y > 22 && y < 64) {
          r = 38 + Math.sin(phase + x * 0.1) * 16;
          g = 64 + Math.cos(phase) * 18;
          b = 108;
        }
      } else if (preset === 'city-night') {
        const horizon = 78;
        if (y < horizon) {
          const building = ((Math.floor(x / 18) * 37) % 34) + 22;
          if (y > building) {
            r = 20;
            g = 24;
            b = 38;
            if ((x % 6 === 2 || x % 6 === 4) && y % 7 === 3 && ((x + y + Math.floor(stepped / 12)) % 5 !== 0)) {
              r = 246;
              g = 204;
              b = 98;
            }
          }
        } else {
          const roadGlow = Math.max(0, 1 - Math.abs(x - (120 + sweep * 1.4)) / 52);
          r = 24 + roadGlow * 145;
          g = 28 + roadGlow * 96;
          b = 42 + roadGlow * 48;
          if (y === 96 && ((x + stepped * 2) % 14) < 7) {
            r = 235;
            g = 202;
            b = 108;
          }
        }
      } else {
        // summit sunrise
        const sunDist = Math.hypot(x - 120, y - (48 - Math.min(18, stepped * 0.08) + Math.sin(phase * 0.5) * 6));
        const sunGlow = Math.max(0, 1 - sunDist / (84 + Math.cos(phase * 0.45) * 14));
        r = 28 + sunGlow * 220;
        g = 34 + sunGlow * 150;
        b = 62 + sunGlow * 78;
        const ridgeY = 82 + Math.sin(x * 0.06) * 12 + Math.cos(x * 0.14) * 6;
        if (y > ridgeY) {
          r = 18 + sunGlow * 45;
          g = 22 + sunGlow * 28;
          b = 36 + sunGlow * 18;
        }
        if (Math.abs(x - 120) <= 3 && Math.abs(y - (ridgeY - 8 + bob)) <= 7) {
          r = 232;
          g = 78;
          b = 44;
        }
      }

      const [qr, qg, qb] = quantizeBayerColor(x, y, r, g, b);
      const off = (y * logicalW + x) * 4;
      data[off] = qr;
      data[off + 1] = qg;
      data[off + 2] = qb;
      data[off + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

export interface PixelLifeMontageStageProps {
  readonly preset?: LifeMontagePreset;
  readonly stepFps?: number;
  readonly logicalWidth?: number;
  readonly logicalHeight?: number;
  readonly children?: React.ReactNode;
}

export const PixelLifeMontageStage: React.FC<PixelLifeMontageStageProps> = ({
  preset = 'stadium',
  stepFps = 6,
  logicalWidth = 240,
  logicalHeight = 135,
  children,
}) => {
  const {frame, width, height} = useFilm();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepped = stepFrame(frame, stepFps, 30);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawMontageFrame(ctx, preset, stepped, logicalWidth, logicalHeight);
  }, [preset, stepped, logicalWidth, logicalHeight]);

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', backgroundColor: '#0E101A'}}>
      <canvas
        ref={canvasRef}
        width={logicalWidth}
        height={logicalHeight}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          imageRendering: 'pixelated',
        }}
      />
      {children}
    </div>
  );
};

export const SystemLifeHud: React.FC<{
  readonly ticker: Extract<LiveStatHudSpec, {variant: 'single-ticker'}>;
  readonly milestone?: MilestoneCardSpec;
}> = ({ticker, milestone}) => (
  <>
    <LiveStatHUD spec={ticker} />
    {milestone && <MilestoneCard spec={milestone} />}
  </>
);

export const PixelScoreboardProp: React.FC<{
  readonly title: string;
  readonly mainValue: string;
  readonly subtext: string;
}> = ({title, mainValue, subtext}) => {
  const {width} = useFilm();
  const compact = width < 1200;
  return (
    <div
      style={{
        position: 'absolute',
        left: compact ? 278 : 696,
        top: compact ? 420 : 120,
        width: compact ? 524 : 528,
        height: 196,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 16px 16px',
        boxSizing: 'border-box',
        backgroundColor: 'rgba(18, 22, 34, 0.86)',
        border: '3px solid #E09838',
        pointerEvents: 'none',
      }}
    >
      <div style={{fontFamily: FONT_MONO, fontSize: 24, fontWeight: 800, letterSpacing: '0.14em', color: '#FCE086'}}>
        {title}
      </div>
      <div style={{fontFamily: FONT_MONO, fontSize: 48, fontWeight: 900, color: '#FFFFFF', letterSpacing: '0.06em'}}>
        {mainValue}
      </div>
      <div style={{fontFamily: FONT_MONO, fontSize: 22, fontWeight: 700, color: '#9BE4A8', letterSpacing: '0.08em'}}>
        {subtext}
      </div>
    </div>
  );
};

export const PixelNewspaperProp: React.FC<{
  readonly masthead: string;
  readonly tag: string;
  readonly headline: string;
  readonly deck: string;
  readonly enterFrame?: number;
}> = ({masthead, tag, headline, deck, enterFrame = 1}) => {
  const {frame, width} = useFilm();
  if (frame < enterFrame) return null;
  const pop = springTo(frame, enterFrame, 0, 1, SPRING.snappy);
  const compact = width < 1200;
  return (
    <div
      style={{
        position: 'absolute',
        right: compact ? 64 : 76,
        top: compact ? 760 : 300,
        width: compact ? 520 : 470,
        transform: `translateY(${(1 - pop) * 32}px) rotate(-6deg)`,
        backgroundColor: '#EFE7D2',
        border: '4px solid #1E2028',
        boxShadow: '12px 14px 0 rgba(8, 10, 16, 0.72)',
        padding: '18px 24px',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          borderBottom: '3px solid #1E2028',
          paddingBottom: 6,
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: FONT_SERIF,
          fontWeight: 900,
          fontSize: 24,
          color: '#1E2028',
        }}
      >
        <span>{masthead}</span>
        <span style={{color: '#B93B32'}}>{tag}</span>
      </div>
      <div style={{marginTop: 10, fontFamily: FONT_SANS, fontWeight: 900, fontSize: 42, color: '#181A22', lineHeight: 1.1}}>
        {headline}
      </div>
      <div style={{marginTop: 8, fontFamily: FONT_SANS, fontWeight: 700, fontSize: 22, color: '#5C4D3C', whiteSpace: 'nowrap'}}>
        {deck}
      </div>
    </div>
  );
};
