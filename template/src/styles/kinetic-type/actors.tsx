import React, {createContext, useContext} from 'react';
import {staticFile} from 'remotion';
import {
  EASE,
  FONT_SANS,
  FONT_SERIF,
  ManifestBuilder,
  SPRING,
  anticipateOvershoot,
  breathe,
  cameraCssTransform,
  clamp01,
  coverZoom,
  drift,
  easeOutExpo,
  followChain,
  hitstopWarp,
  laggedWave,
  seg,
  shockwaveRing,
  springImpulse,
  springTo,
  stagger,
  useFilm,
  usePreloadTexture,
  velocityGate,
  zlerp,
  type CameraState,
  type TimeHelper,
} from '../../core';
import {KINETIC_COLORS, getScreenPolarity, type PolarityMode} from './palette';

export interface KineticStageSize {
  width: number;
  height: number;
  safeBottom: number;
}

type TaggedKineticStageSize = KineticStageSize & {isKineticStageSize: true};

const KineticStageSizeContext = createContext<TaggedKineticStageSize | null>(null);

export function useKineticStageSize(): KineticStageSize {
  const override = useContext(KineticStageSizeContext);
  const {width = 1920, height = 1080, safeBottom = 910} = useFilm();
  if (override && typeof override === 'object' && 'isKineticStageSize' in override && override.isKineticStageSize) {
    return override;
  }
  return {width, height, safeBottom};
}

function beatPulse(frame: number, startFrame: number, time: TimeHelper, pulseFrames = 7): number {
  const hit = time.isOnBeat(frame, 0, 'beat')
    ? frame
    : time.beatsIn(Math.max(startFrame, frame - pulseFrames + 1), frame - 1, 'beat').at(-1);
  if (hit === undefined) return 0;
  const u = clamp01((frame - hit) / pulseFrames);
  return (1 - u) * (1 - u);
}

export interface KineticIndexMeta {
  section: string;
  code: string;
  folio: string;
}

export function registerKineticBlock(
  manifest: ManifestBuilder,
  opts: {
    id: string;
    text: string;
    fromFrame: number;
    writeEndFrame: number;
    toFrame: number;
    fontSize: number;
    x: number;
    y: number;
    align?: 'left' | 'center' | 'right';
    pass?: boolean;
  }
): void {
  const {id, text, fromFrame, writeEndFrame, toFrame, fontSize, x, y, align = 'center', pass = false} = opts;
  const chars = Array.from(text);
  let w = 0;
  for (const ch of chars) {
    w += /[\u4e00-\u9fff]/.test(ch) ? fontSize * 1.02 : ch === ' ' ? fontSize * 0.34 : fontSize * 0.62;
  }
  const h = fontSize * 1.12;
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  manifest.text({
    id,
    text,
    fromFrame,
    writeEndFrame,
    toFrame,
    fontSize,
    box: [Math.round(left), Math.round(y - h / 2), Math.round(left + w), Math.round(y + h / 2)],
    pass,
  });
}

const SwissModularGrid: React.FC<{
  polarity: PolarityMode;
  indexMeta?: KineticIndexMeta;
  stageSize?: KineticStageSize;
}> = ({polarity, indexMeta, stageSize}) => {
  const {frame, time} = useFilm();
  const ctxSize = useKineticStageSize();
  const {width, safeBottom} = stageSize ?? ctxSize;
  const pal = getScreenPolarity(polarity);
  const mx = Math.round(76 * (width / 1920));
  const topY = Math.round(44 * (safeBottom / 910));
  const botY = safeBottom - Math.round(34 * (safeBottom / 910));
  const innerW = width - mx * 2;
  const innerH = botY - topY;
  const bp = beatPulse(frame, 1, time, 8);
  const cols = [0.25, 0.5, 0.75];
  const rows = [0.22, 0.52, 0.8];

  return (
    <div style={{position: 'absolute', left: 0, top: 0, width, height: safeBottom, pointerEvents: 'none'}}>
      <svg width={width} height={safeBottom} viewBox={`0 0 ${width} ${safeBottom}`} style={{display: 'block'}}>
        {/* Outer editorial frame & internal modular Swiss hairlines */}
        <rect x={mx} y={topY} width={innerW} height={innerH} fill="none" stroke={pal.gridBold} strokeWidth={1.6} />
        {cols.map((c, idx) => {
          const cx = mx + innerW * c;
          return (
            <line
              key={`c-${idx}`}
              x1={cx}
              y1={topY}
              x2={cx}
              y2={botY}
              stroke={idx === 1 ? pal.gridBold : pal.gridLine}
              strokeWidth={idx === 1 ? 1.5 : 1}
              strokeDasharray={idx === 1 ? undefined : '6 8'}
            />
          );
        })}
        {rows.map((r, idx) => {
          const ry = topY + innerH * r;
          return <line key={`r-${idx}`} x1={mx} y1={ry} x2={mx + innerW} y2={ry} stroke={pal.gridLine} strokeWidth={1} />;
        })}
        {/* Registration crosshairs at 4 corners */}
        {[
          [mx, topY],
          [mx + innerW, topY],
          [mx, botY],
          [mx + innerW, botY],
        ].map(([rx, ry], idx) => (
          <g key={`reg-${idx}`}>
            <line x1={rx - 14} y1={ry} x2={rx + 14} y2={ry} stroke={pal.fg} strokeWidth={2} opacity={0.48} />
            <line x1={rx} y1={ry - 14} x2={rx} y2={ry + 14} stroke={pal.fg} strokeWidth={2} opacity={0.48} />
          </g>
        ))}
        {/* Live beat indicator bar top-right */}
        <rect
          x={mx + innerW - 76}
          y={topY + 12}
          width={Math.round(48 + 20 * bp)}
          height={6}
          fill={pal.accent}
          opacity={0.72 + 0.28 * bp}
        />
      </svg>
      {indexMeta ? (
        <div
          style={{
            position: 'absolute',
            left: mx + 18,
            right: mx + 110,
            top: topY + 10,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: FONT_SANS,
            fontWeight: 800,
            fontSize: 22,
            letterSpacing: '0.12em',
            color: pal.fg,
            opacity: 0.78,
          }}
        >
          <span>{indexMeta.section}</span>
          <span>{indexMeta.code}</span>
          <span>{indexMeta.folio}</span>
        </div>
      ) : null}
    </div>
  );
};

export const KineticScene: React.FC<{
  polarity: PolarityMode;
  cam?: CameraState;
  grid?: boolean;
  indexMeta?: KineticIndexMeta;
  stageSize?: KineticStageSize;
  children: React.ReactNode;
}> = ({polarity, cam, grid = true, indexMeta, stageSize, children}) => {
  usePreloadTexture('textures/newsprint.png');
  const film = useFilm();
  const resolvedSize: TaggedKineticStageSize = {
    isKineticStageSize: true,
    width: stageSize?.width ?? film.width,
    height: stageSize?.height ?? film.height,
    safeBottom: stageSize?.safeBottom ?? film.safeBottom,
  };
  const {width, height} = resolvedSize;
  const pal = getScreenPolarity(polarity);
  const isInk = polarity === 'ink';
  return (
    <KineticStageSizeContext.Provider value={resolvedSize}>
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width,
        height,
        backgroundColor: pal.bg,
        color: pal.fg,
        overflow: 'hidden',
      }}
    >
      {/* Subtle studio overhead light falloff & edge depth */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: isInk
            ? 'radial-gradient(ellipse 75% 70% at 38% 36%, rgba(255,244,225,0.06) 0%, rgba(0,0,0,0) 68%)'
            : 'radial-gradient(ellipse 72% 68% at 34% 32%, rgba(255,250,240,0.22) 0%, rgba(0,0,0,0) 68%)',
          pointerEvents: 'none',
        }}
      />
      {cam ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width,
            height,
            transformOrigin: '0 0',
            transform: cameraCssTransform(cam, width, height),
          }}
        >
          {children}
        </div>
      ) : (
        children
      )}
      {grid ? <SwissModularGrid polarity={polarity} indexMeta={indexMeta} stageSize={resolvedSize} /> : null}
      {/* Uncoated poster paper texture & studio vignette */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/newsprint.png')}")`,
          backgroundSize: '420px 420px',
          opacity: pal.grainOpacity,
          mixBlendMode: isInk ? 'screen' : 'multiply',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 56%, ${pal.vignette} 100%)`,
          pointerEvents: 'none',
        }}
      />
    </div>
    </KineticStageSizeContext.Provider>
  );
};

/** Bleed watermark numeral/glyph anchoring large background negative space */
export const SwissBackdropGlyph: React.FC<{
  glyph: string;
  polarity: PolarityMode;
  startFrame: number;
  exitFrame?: number;
  x?: number;
  y?: number;
  fontSize?: number;
  echo?: boolean;
}> = ({glyph, polarity, startFrame, exitFrame, x, y, fontSize = 540, echo = true}) => {
  const {frame, fps, time} = useFilm();
  const {width, safeBottom} = useKineticStageSize();
  const pal = getScreenPolarity(polarity);
  const exitDur = Math.max(5, Math.round(0.2 * fps));
  if (frame < startFrame || (exitFrame !== undefined && frame > exitFrame + exitDur)) return null;

  const enterP = EASE.emphasizedDecel(seg(frame, startFrame, startFrame + 14));
  const exitP = exitFrame !== undefined && frame >= exitFrame ? EASE.emphasizedAccel(seg(frame, exitFrame, exitFrame + exitDur)) : 0;
  const d = drift(`kt-wm-${glyph}`, frame, {amp: 10, rotAmp: 0, freq: 0.3, fps});
  const bp = beatPulse(frame, startFrame, time);
  const left = x ?? Math.round(width * 0.68);
  const top = y ?? Math.round(safeBottom * 0.56);

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        left,
        top,
        transform: `translate(-50%, -50%) translate(${(d.dx + (1 - enterP) * 90).toFixed(1)}px, ${(d.dy - exitP * 90).toFixed(1)}px) scale(${(1 + bp * 0.025).toFixed(4)})`,
        opacity: enterP * (1 - exitP),
        fontFamily: FONT_SANS,
        fontWeight: 900,
        fontSize,
        lineHeight: 0.88,
        letterSpacing: '-0.06em',
        color: pal.watermark,
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      {echo ? (
        <span
          style={{
            position: 'absolute',
            left: 16,
            top: -14,
            color: 'transparent',
            WebkitTextStroke: `2px ${pal.gridBold}`,
            opacity: 0.55,
          }}
        >
          {glyph}
        </span>
      ) : null}
      <span>{glyph}</span>
    </div>
  );
};

export type SwissAnchorVariant = 'escapement' | 'solar-dial' | 'atomic-monolith' | 'scale-bars' | 'chronometer';

/** Architectural Swiss poster geometric counterpoint anchored on the right/flank */
export const SwissGeometricAnchor: React.FC<{
  variant: SwissAnchorVariant;
  polarity: PolarityMode;
  startFrame: number;
  exitFrame?: number;
  bleedGlyph?: string;
  specLines?: string[];
  progress?: number;
}> = ({variant, polarity, startFrame, exitFrame, bleedGlyph = '67', specLines = [], progress}) => {
  const {frame, fps, time} = useFilm();
  const {width, safeBottom} = useKineticStageSize();
  const pal = getScreenPolarity(polarity);
  const exitDur = Math.max(5, Math.round(0.2 * fps));
  if (frame < startFrame || (exitFrame !== undefined && frame > exitFrame + exitDur)) return null;

  const enterP = EASE.emphasizedDecel(seg(frame, startFrame, startFrame + 14));
  const exitP = exitFrame !== undefined && frame >= exitFrame ? EASE.emphasizedAccel(seg(frame, exitFrame, exitFrame + exitDur)) : 0;
  const bp = beatPulse(frame, startFrame, time);
  const age = Math.max(0, frame - startFrame);

  if (variant === 'atomic-monolith') {
    const cardW = Math.round(740 * (width / 1920));
    const cardH = Math.round(716 * (safeBottom / 910));
    const cardX = width - Math.round(88 * (width / 1920)) - cardW;
    const cardY = Math.round(108 * (safeBottom / 910));
    const cx = cardW * 0.52;
    const cy = cardH * 0.48;
    const orbitAngle = (age * 2.4) % 360;
    const orbitAngle2 = (-age * 1.45 + 110) % 360;

    return (
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: cardX,
          top: cardY,
          width: cardW,
          height: cardH,
          transform: `translateX(${((1 - enterP) * 110 + exitP * 110).toFixed(1)}px) scale(${(0.96 + 0.04 * enterP + bp * 0.012).toFixed(4)})`,
          opacity: enterP * (1 - exitP),
          backgroundColor: pal.panelBg,
          color: pal.panelFg,
          overflow: 'hidden',
          boxShadow: `18px 18px 0 ${KINETIC_COLORS.ink}`,
          border: `3px solid ${pal.panelFg}`,
          pointerEvents: 'none',
        }}
      >
        {/* Uncoated paper tooth inside monolith */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url("${staticFile('textures/newsprint.png')}")`,
            backgroundSize: '360px 360px',
            opacity: 0.16,
            mixBlendMode: 'screen',
          }}
        />
        {/* Giant cropped bleed numeral */}
        <div
          style={{
            position: 'absolute',
            right: -28,
            bottom: -58,
            fontFamily: FONT_SANS,
            fontWeight: 900,
            fontSize: 430,
            lineHeight: 0.84,
            letterSpacing: '-0.06em',
            color: 'rgba(245, 240, 230, 0.09)',
          }}
        >
          {bleedGlyph}
        </div>
        {/* Halftone dot matrix corner */}
        <svg width={cardW} height={cardH} viewBox={`0 0 ${cardW} ${cardH}`} style={{position: 'absolute', inset: 0}}>
          {Array.from({length: 6}, (_, r) =>
            Array.from({length: 8}, (_, c) => (
              <circle
                key={`${r}-${c}`}
                cx={cardW - 36 - c * 22}
                cy={42 + r * 22}
                r={(1.8 + (7 - c) * 0.45).toFixed(2)}
                fill={pal.panelAccent}
                opacity={0.45 + 0.05 * r}
              />
            ))
          )}
          {/* Swiss crosshairs & resonance rings */}
          <line x1={32} y1={cy} x2={cardW - 32} y2={cy} stroke={pal.panelFg} strokeWidth={1.2} opacity={0.28} />
          <line x1={cx} y1={32} x2={cx} y2={cardH - 32} stroke={pal.panelFg} strokeWidth={1.2} opacity={0.28} />
          <circle cx={cx} cy={cy} r={220} fill="none" stroke={pal.panelFg} strokeWidth={1.5} strokeDasharray="8 10" opacity={0.34} />
          <circle cx={cx} cy={cy} r={168} fill="none" stroke={pal.panelFg} strokeWidth={3} opacity={0.78} />
          <circle cx={cx} cy={cy} r={116 + bp * 8} fill="none" stroke={pal.panelAccent} strokeWidth={8} opacity={0.92} />
          <circle cx={cx} cy={cy} r={62} fill={pal.panelAccent} opacity={0.95} />
          <circle cx={cx} cy={cy} r={20} fill={pal.panelFg} />
          {/* 24 tick marks around primary resonance ring */}
          {Array.from({length: 24}, (_, tIdx) => {
            const ang = (tIdx / 24) * Math.PI * 2;
            const r0 = tIdx % 6 === 0 ? 150 : 158;
            const r1 = 178;
            return (
              <line
                key={tIdx}
                x1={(cx + Math.cos(ang) * r0).toFixed(1)}
                y1={(cy + Math.sin(ang) * r0).toFixed(1)}
                x2={(cx + Math.cos(ang) * r1).toFixed(1)}
                y2={(cy + Math.sin(ang) * r1).toFixed(1)}
                stroke={tIdx % 6 === 0 ? pal.panelAccent : pal.panelFg}
                strokeWidth={tIdx % 6 === 0 ? 4 : 2}
              />
            );
          })}
          {/* Orbiting hyperfine transition nodes */}
          <circle
            cx={(cx + Math.cos((orbitAngle * Math.PI) / 180) * 168).toFixed(1)}
            cy={(cy + Math.sin((orbitAngle * Math.PI) / 180) * 168).toFixed(1)}
            r={11}
            fill={pal.panelFg}
            stroke={pal.panelAccent}
            strokeWidth={4}
          />
          <circle
            cx={(cx + Math.cos((orbitAngle2 * Math.PI) / 180) * 220).toFixed(1)}
            cy={(cy + Math.sin((orbitAngle2 * Math.PI) / 180) * 220).toFixed(1)}
            r={7}
            fill={pal.panelAccent}
          />
        </svg>
        {/* Top-left Swiss specification badge inside monolith */}
        <div
          style={{
            position: 'absolute',
            left: 34,
            top: 32,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            fontFamily: FONT_SANS,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              alignSelf: 'flex-start',
              backgroundColor: pal.panelAccent,
              color: pal.panelFg,
              fontWeight: 900,
              fontSize: 24,
              padding: '4px 12px',
              letterSpacing: '0.08em',
            }}
          >
            {specLines[0] ?? 'SI · 1967'}
          </div>
          {specLines.slice(1).map((line, i) => (
            <div
              key={i}
              style={{
                fontWeight: 700,
                fontSize: 22,
                letterSpacing: '0.06em',
                color: pal.panelFg,
                opacity: 0.86,
              }}
            >
              {line}
            </div>
          ))}
        </div>
        {/* Bottom-left metric scale ruler */}
        <div
          style={{
            position: 'absolute',
            left: 34,
            bottom: 30,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontFamily: FONT_SANS,
            fontWeight: 800,
            fontSize: 22,
            letterSpacing: '0.1em',
            color: pal.panelFg,
          }}
        >
          <span style={{display: 'inline-block', width: 42, height: 6, backgroundColor: pal.panelAccent}} />
          <span>ATOMIC HYPERFINE</span>
        </div>
      </div>
    );
  }

  if (variant === 'scale-bars') {
    const panelW = Math.round(720 * (width / 1920));
    const panelH = Math.round(670 * (safeBottom / 910));
    const panelX = width - Math.round(92 * (width / 1920)) - panelW;
    const panelY = Math.round(126 * (safeBottom / 910));
    const bars = [
      {unit: '10⁰ s', label: '1 SECOND', ratio: 1.0, active: false},
      {unit: '10⁻³ s', label: 'MILLISECOND', ratio: 0.72, active: true},
      {unit: '10⁻⁶ s', label: 'MICROSECOND', ratio: 0.48, active: false},
      {unit: '10⁻⁹ s', label: 'NANOSECOND', ratio: 0.28, active: false},
    ];
    return (
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: panelX,
          top: panelY,
          width: panelW,
          height: panelH,
          border: `3px solid ${pal.fg}`,
          backgroundColor: 'rgba(245, 240, 230, 0.04)',
          padding: '38px 40px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          transform: `translateX(${((1 - enterP) * 90 + exitP * 90).toFixed(1)}px)`,
          opacity: enterP * (1 - exitP),
          pointerEvents: 'none',
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: FONT_SANS, fontWeight: 800, fontSize: 24, letterSpacing: '0.1em'}}>
          <span style={{color: pal.accent}}>DECIMAL PRECISION</span>
          <span style={{color: pal.fg, opacity: 0.75}}>GNSS SYNC</span>
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 30}}>
          {bars.map((b, idx) => {
            const p = EASE.emphasizedDecel(seg(frame, startFrame + idx * 4, startFrame + idx * 4 + 14));
            const pulseW = b.active ? bp * 0.04 : 0;
            return (
              <div key={b.unit} style={{display: 'flex', flexDirection: 'column', gap: 10}}>
                <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: FONT_SANS, fontWeight: 800, fontSize: 26, color: b.active ? pal.accent : pal.fg}}>
                  <span>{b.unit}</span>
                  <span>{b.label}</span>
                </div>
                <div style={{height: 36, width: '100%', border: `2px solid ${pal.gridBold}`, position: 'relative', overflow: 'hidden'}}>
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.min(100, Math.round((b.ratio + pulseW) * p * 100))}%`,
                      backgroundColor: b.active ? pal.accent : pal.fg,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: `2px solid ${pal.gridBold}`, paddingTop: 18, fontFamily: FONT_SANS, fontWeight: 700, fontSize: 22, color: pal.fg, opacity: 0.85}}>
          <span>Δt = 1 ns → c · Δt ≈ 30 cm</span>
          <span style={{color: pal.accent}}>LIVE LOCK</span>
        </div>
      </div>
    );
  }

  if (variant === 'escapement' || variant === 'solar-dial' || variant === 'chronometer') {
    const isChrono = variant === 'chronometer';
    const size = isChrono ? 680 : 380;
    const left = isChrono ? width / 2 : width - Math.round(168 * (width / 1920));
    const top = isChrono ? Math.round(safeBottom * 0.44) : Math.round(safeBottom * 0.28);
    const sweepDeg = variant === 'solar-dial'
      ? (age * 1.1) % 360
      : variant === 'escapement'
        ? Math.sin(age * 0.16) * 26 - 18
        : (age * 1.8) % 360;
    const ticks = variant === 'solar-dial' ? 24 : 60;
    const ringAccent = variant === 'solar-dial' ? pal.fg : pal.accent;
    return (
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left,
          top,
          width: size,
          height: size,
          transform: `translate(-50%, -50%) scale(${(0.9 + 0.1 * enterP + bp * 0.018).toFixed(4)})`,
          opacity: (isChrono ? 0.22 : 0.44) * enterP * (1 - exitP),
          pointerEvents: 'none',
        }}
      >
        <svg width={size} height={size} viewBox="0 0 400 400" style={{display: 'block'}}>
          <circle cx={200} cy={200} r={176} fill="none" stroke={pal.gridBold} strokeWidth={2} />
          <circle cx={200} cy={200} r={136} fill="none" stroke={ringAccent} strokeWidth={variant === 'solar-dial' ? 4.5 : 3} strokeDasharray={variant === 'solar-dial' ? '14 8' : undefined} opacity={0.78} />
          {variant === 'solar-dial' ? (
            <circle cx={208} cy={196} r={154} fill="none" stroke={pal.fg} strokeWidth={2} strokeDasharray="4 8" opacity={0.5} />
          ) : null}
          {Array.from({length: ticks}, (_, i) => {
            const ang = (i / ticks) * Math.PI * 2 - Math.PI / 2;
            const major = i % (ticks / 12) === 0;
            const r0 = major ? 156 : 168;
            return (
              <line
                key={i}
                x1={(200 + Math.cos(ang) * r0).toFixed(1)}
                y1={(200 + Math.sin(ang) * r0).toFixed(1)}
                x2={(200 + Math.cos(ang) * 182).toFixed(1)}
                y2={(200 + Math.sin(ang) * 182).toFixed(1)}
                stroke={major ? ringAccent : pal.fg}
                strokeWidth={major ? 3.5 : 1.5}
                opacity={major ? 0.9 : 0.45}
              />
            );
          })}
          {!isChrono ? (
            <line
              x1={200}
              y1={200}
              x2={(200 + Math.cos(((sweepDeg - 90) * Math.PI) / 180) * 144).toFixed(1)}
              y2={(200 + Math.sin(((sweepDeg - 90) * Math.PI) / 180) * 144).toFixed(1)}
              stroke={ringAccent}
              strokeWidth={5}
              strokeLinecap="round"
            />
          ) : null}
          <circle cx={200} cy={200} r={9} fill={ringAccent} />
        </svg>
        {progress !== undefined ? (
          <div style={{position: 'absolute', bottom: -16, left: 0, right: 0, textAlign: 'center', fontFamily: FONT_SANS, fontWeight: 800, fontSize: 22, color: pal.accent}}>
            {Math.round(progress * 100)}%
          </div>
        ) : null}
      </div>
    );
  }

  return null;
};

/** Native move 1: Syllable/word slam keyed to exact speech timestamps (slot-stable + hitstop punch + velocity echo + shockwave) */
export const SyllableSlam: React.FC<{
  words: Array<{
    text: string;
    frame: number;
    accent?: boolean;
    fontSize?: number;
  }>;
  x?: number;
  y?: number;
  gap?: number;
  fontSize?: number;
  exitFrame?: number;
  polarity: PolarityMode;
  serif?: boolean;
}> = ({words, x, y, gap = 28, fontSize = 240, exitFrame, polarity, serif = false}) => {
  const {frame, fps, time} = useFilm();
  const {width, safeBottom} = useKineticStageSize();
  const centered = x === undefined || x === width / 2;
  const pal = getScreenPolarity(polarity);
  const exitDur = Math.max(5, Math.round(0.2 * fps));
  if (exitFrame !== undefined && frame > exitFrame + exitDur) return null;
  const exitP = exitFrame !== undefined && frame >= exitFrame ? EASE.emphasizedAccel(seg(frame, exitFrame, exitFrame + exitDur)) : 0;
  const firstFrame = words[0]?.frame ?? 1;
  const holdBreath = breathe('kt-slam', frame, 0.028, 0.48, fps);
  const holdDrift = drift('kt-slam-d', frame, {amp: 8, rotAmp: 0, freq: 0.42, fps});
  const bp = beatPulse(frame, firstFrame, time);

  const mapWordFrame = (fEval: number, wFrame: number, isAccent?: boolean) =>
    isAccent ? hitstopWarp(fEval, [{at: wFrame + 2, holdFrames: 2}]).warpedFrame : fEval;

  const evalGlyphPose = (wf: number, gf: number) => {
    if (wf < gf) return {ty: 64, sc: 1.32, alpha: 0};
    const p = anticipateOvershoot(wf, gf, gf + 11, {
      pullback: 0.07,
      anticipateRatio: 0.16,
      springCfg: SPRING.bouncy,
      fps,
    });
    const imp = springImpulse(wf, gf + 2, {amp: 0.16, f: 4.2, zeta: 0.42, fps});
    return {
      ty: (1 - p) * 62,
      sc: 1 + imp + (1 - p) * 0.16,
      alpha: clamp01((wf - gf + 1) / 2.5),
    };
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: y ?? Math.round((410 * safeBottom) / 910),
        width,
        transform: `translate(${holdDrift.dx.toFixed(1)}px, calc(-50% + ${(holdDrift.dy - exitP * 165).toFixed(1)}px)) scale(${((holdBreath + bp * 0.042) * (1 - exitP * 0.08)).toFixed(4)})`,
        opacity: 1 - exitP,
        display: 'flex',
        justifyContent: centered ? 'center' : 'flex-start',
        paddingLeft: centered ? 0 : x,
        alignItems: 'baseline',
        gap,
        pointerEvents: 'none',
      }}
    >
      {words.map((w, idx) => {
        const fs = w.fontSize ?? fontSize;
        const glyphs = Array.from(w.text);
        const wordVisible = frame >= w.frame;
        const mf = mapWordFrame(frame, w.frame, w.accent);
        const mfPrev = mapWordFrame(frame - 1, w.frame, w.accent);
        const isFrozen = Math.abs(mf - mfPrev) < 1e-6;
        const rBase1 = Math.min(28, Math.round(fs * 0.25));
        const rMax1 = Math.max(rBase1, Math.round(fs * 0.92));
        const rBase2 = Math.min(18, Math.round(fs * 0.16));
        const rMax2 = Math.max(rBase2, Math.round(fs * 0.68));
        const w1 = w.accent ? shockwaveRing(frame, w.frame + 1, {durationFrames: 16, baseRadius: rBase1, maxRadius: rMax1, maxStroke: 8}) : null;
        const w2 = w.accent ? shockwaveRing(frame, w.frame + 4, {durationFrames: 14, baseRadius: rBase2, maxRadius: rMax2, maxStroke: 4}) : null;
        return (
          <div
            key={idx}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'baseline',
              visibility: wordVisible ? 'visible' : 'hidden',
            }}
          >
            {wordVisible && (w1?.active || w2?.active) && (
              <svg
                width={fs * 2.1}
                height={fs * 2.1}
                viewBox={`${-fs * 1.05} ${-fs * 1.05} ${fs * 2.1} ${fs * 2.1}`}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  pointerEvents: 'none',
                }}
              >
                {w1?.active && (
                  <circle cx={0} cy={0} r={w1.radius} fill="none" stroke={pal.accent} strokeWidth={w1.strokeWidth} opacity={w1.opacity * 0.85} />
                )}
                {w2?.active && (
                  <circle cx={0} cy={0} r={w2.radius} fill="none" stroke={pal.fg} strokeWidth={w2.strokeWidth} opacity={w2.opacity * 0.72} />
                )}
              </svg>
            )}
            {glyphs.map((ch, gIdx) => {
              const offsetF = stagger(gIdx, glyphs.length, {spread: Math.min(8, 2.5 * Math.max(1, glyphs.length - 1))});
              const gf = w.frame + offsetF;
              const glyphVisible = frame >= gf;
              const cur = evalGlyphPose(mf, gf);
              const prev = evalGlyphPose(mfPrev, gf);
              const speed =
                !glyphVisible || cur.alpha <= 0 || prev.alpha <= 0 || isFrozen
                  ? 0
                  : Math.abs(cur.ty - prev.ty) + Math.abs(cur.sc - prev.sc) * 140;
              const gate = velocityGate(speed, 5, 22);
              const chain =
                gate > 0.05
                  ? followChain(frame, (f) => evalGlyphPose(mapWordFrame(f, w.frame, w.accent), gf), 3, 1.35).slice(1)
                  : [];
              return (
                <div key={gIdx} style={{position: 'relative', padding: '8px 2px', visibility: glyphVisible ? 'visible' : 'hidden'}}>
                  {chain.map((tap) => (
                    <span
                      key={tap.index}
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: 2,
                        top: 8,
                        fontFamily: serif ? FONT_SERIF : FONT_SANS,
                        fontWeight: 900,
                        fontSize: fs,
                        lineHeight: 1.05,
                        letterSpacing: '-0.03em',
                        color: tap.index === 1 ? pal.accent : 'transparent',
                        WebkitTextStroke: tap.index > 1 ? `2.5px ${w.accent ? pal.accent : pal.fg}` : undefined,
                        opacity: Number((tap.alpha * tap.value.alpha * 0.34 * gate).toFixed(3)),
                        transform: `translateY(${tap.value.ty.toFixed(1)}px) scale(${tap.value.sc.toFixed(4)})`,
                        transformOrigin: '50% 65%',
                        whiteSpace: 'pre',
                        pointerEvents: 'none',
                      }}
                    >
                      {ch}
                    </span>
                  ))}
                  <span
                    style={{
                      display: 'inline-block',
                      fontFamily: serif ? FONT_SERIF : FONT_SANS,
                      fontWeight: 900,
                      fontSize: fs,
                      lineHeight: 1.05,
                      letterSpacing: '-0.03em',
                      color: w.accent ? pal.accent : pal.fg,
                      textShadow: w.accent ? `6px 6px 0 ${pal.gridBold}` : `5px 5px 0 ${pal.watermark}`,
                      transform: `translateY(${cur.ty.toFixed(1)}px) scale(${cur.sc.toFixed(4)})`,
                      transformOrigin: '50% 65%',
                      opacity: cur.alpha,
                      whiteSpace: 'pre',
                    }}
                  >
                    {ch}
                  </span>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

/** Native move 2: Zoom straight through the inner aperture of a giant character/digit into the next polarity */
export const CounterAperture: React.FC<{
  glyph: string;
  startFrame: number;
  zoomStart: number;
  zoomEnd: number;
  innerColor: string;
  outerColor: string;
  baseSize?: number;
  cx?: number;
  cy?: number;
}> = ({
  glyph,
  startFrame,
  zoomStart,
  zoomEnd,
  innerColor,
  outerColor,
  baseSize = 460,
  cx,
  cy,
}) => {
  const {frame} = useFilm();
  const {width, height, safeBottom} = useKineticStageSize();
  if (frame < startFrame || frame > zoomEnd) return null;

  const enterP = easeOutExpo(seg(frame, startFrame, startFrame + 10));
  const targetZ = coverZoom(baseSize * 0.14, width, height);
  const zoomP = seg(frame, zoomStart, zoomEnd);
  const z = zoomP <= 0 ? 0.85 + 0.15 * enterP : zlerp(1, targetZ, Math.pow(zoomP, 1.35));

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width,
        height: safeBottom,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: cx ?? width / 2,
          top: cy ?? Math.round(435 * safeBottom / 910),
          transform: `translate(-50%, -50%) scale(${z.toFixed(4)})`,
          transformOrigin: '50% 50%',
          fontFamily: FONT_SANS,
          fontWeight: 900,
          fontSize: baseSize,
          lineHeight: 1,
          color: outerColor,
        }}
      >
        {glyph === 'O' || glyph === '0' ? (
          <svg width={baseSize} height={baseSize} viewBox="0 0 400 400" style={{display: 'block'}}>
            <circle cx={200} cy={200} r={192} fill="none" stroke={outerColor} strokeWidth={2} strokeDasharray="8 10" opacity={0.42} />
            <circle cx={200} cy={200} r={130} fill={innerColor} stroke={outerColor} strokeWidth={66} />
            <line x1={12} y1={200} x2={48} y2={200} stroke={outerColor} strokeWidth={4} />
            <line x1={352} y1={200} x2={388} y2={200} stroke={outerColor} strokeWidth={4} />
          </svg>
        ) : (
          <span style={{position: 'relative', display: 'inline-block'}}>
            <span
              style={{
                position: 'absolute',
                left: '50%',
                top: '53%',
                width: baseSize * 0.42,
                height: baseSize * 0.52,
                borderRadius: '50%',
                backgroundColor: innerColor,
                transform: 'translate(-50%, -50%)',
                zIndex: -1,
              }}
            />
            {glyph}
          </span>
        )}
      </div>
    </div>
  );
};

/** Native move 3: Word splits apart to reveal core insert or stacks crisply in vertical rhythm */
export const WordSplitStack: React.FC<{
  mode: 'split' | 'stack';
  leftOrTop: string;
  rightOrBottom: string;
  centerInsert?: string;
  startFrame: number;
  splitFrame: number;
  exitFrame?: number;
  heroSize?: number;
  subSize?: number;
  y?: number;
  polarity: PolarityMode;
}> = ({
  mode,
  leftOrTop,
  rightOrBottom,
  centerInsert,
  startFrame,
  splitFrame,
  exitFrame,
  heroSize = 180,
  subSize = 54,
  y,
  polarity,
}) => {
  const {frame, fps, time} = useFilm();
  const {width, safeBottom} = useKineticStageSize();
  const top = y ?? Math.round(400 * safeBottom / 910);
  const pal = getScreenPolarity(polarity);
  const exitDur = Math.max(5, Math.round(0.22 * fps));
  if (frame < startFrame || (exitFrame !== undefined && frame > exitFrame + exitDur)) return null;

  const enterP = anticipateOvershoot(frame, startFrame, startFrame + 10, {
    pullback: 0.07,
    anticipateRatio: 0.16,
    springCfg: SPRING.snappy,
    fps,
  });
  const evalSplit = (fEval: number) =>
    anticipateOvershoot(fEval, splitFrame, splitFrame + 13, {
      pullback: 0.10,
      anticipateRatio: 0.16,
      springCfg: SPRING.bouncy,
      fps,
    });
  const splitP = evalSplit(frame);
  const splitPrev = evalSplit(frame - 1);
  const splitGate = velocityGate(Math.abs(splitP - splitPrev) * 420, 8, 40);
  const splitEchoes = splitGate > 0.05 ? followChain(frame, evalSplit, 3, 1.3).slice(1) : [];
  const splitWave = shockwaveRing(frame, splitFrame + 2, {durationFrames: 16, baseRadius: 24, maxRadius: 250, maxStroke: 7});
  const exitP = exitFrame !== undefined && frame >= exitFrame ? EASE.emphasizedAccel(seg(frame, exitFrame, exitFrame + exitDur)) : 0;
  const holdBreath = breathe('kt-split', frame, 0.028, 0.46, fps);
  const holdDrift = drift('kt-split-d', frame, {amp: 8, rotAmp: 0, freq: 0.42, fps});
  const bp = beatPulse(frame, startFrame, time);

  if (mode === 'split') {
    const gap = splitP * (centerInsert ? Math.max(260, centerInsert.length * subSize * 1.15) : 180);
    return (
      <div
        style={{
          position: 'absolute',
          left: 0,
          top,
          width,
          transform: `translate(${holdDrift.dx.toFixed(1)}px, calc(-50% + ${(holdDrift.dy + (1 - enterP) * 145 - exitP * 165).toFixed(1)}px)) scale(${((holdBreath + bp * 0.038) * (1 - exitP * 0.08)).toFixed(4)})`,
          opacity: clamp01(enterP * 1.3) * (1 - exitP),
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18,
          pointerEvents: 'none',
        }}
      >
        <div style={{position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          {splitWave.active && (
            <svg
              width={540}
              height={540}
              viewBox="-270 -270 540 540"
              aria-hidden="true"
              style={{position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none'}}
            >
              <circle cx={0} cy={0} r={splitWave.radius} fill="none" stroke={pal.accent} strokeWidth={splitWave.strokeWidth} opacity={splitWave.opacity * 0.8} />
            </svg>
          )}
          {splitEchoes.map((tap) => {
            const tapGap = tap.value * (centerInsert ? Math.max(260, centerInsert.length * subSize * 1.15) : 180);
            const ghostOffset = heroSize * 0.55;
            return (
              <React.Fragment key={tap.index}>
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    fontFamily: FONT_SANS,
                    fontWeight: 900,
                    fontSize: heroSize,
                    color: tap.index === 1 ? pal.accent : 'transparent',
                    WebkitTextStroke: tap.index > 1 ? `2px ${pal.fg}` : undefined,
                    opacity: Number((tap.alpha * 0.32 * splitGate).toFixed(3)),
                    transform: `translateX(${(-tapGap * 0.5 - ghostOffset).toFixed(1)}px)`,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {leftOrTop}
                </span>
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    fontFamily: FONT_SANS,
                    fontWeight: 900,
                    fontSize: heroSize,
                    color: tap.index === 1 ? pal.accent : 'transparent',
                    WebkitTextStroke: tap.index > 1 ? `2px ${pal.fg}` : undefined,
                    opacity: Number((tap.alpha * 0.32 * splitGate).toFixed(3)),
                    transform: `translateX(${(tapGap * 0.5 + ghostOffset).toFixed(1)}px)`,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {rightOrBottom}
                </span>
              </React.Fragment>
            );
          })}
          <span
            style={{
              fontFamily: FONT_SANS,
              fontWeight: 900,
              fontSize: heroSize,
              color: pal.fg,
              transform: `translateX(${(-gap * 0.5 + (1 - enterP) * -40).toFixed(1)}px)`,
              whiteSpace: 'nowrap',
            }}
          >
            {leftOrTop}
          </span>
          {centerInsert && splitP > 0.05 ? (
            <span
              style={{
                position: 'absolute',
                fontFamily: FONT_SANS,
                fontWeight: 800,
                fontSize: subSize,
                color: pal.kickerFg,
                backgroundColor: pal.kickerBg,
                padding: '6px 22px',
                transform: `scale(${(0.5 + 0.5 * splitP).toFixed(3)})`,
                opacity: clamp01(splitP),
                whiteSpace: 'nowrap',
              }}
            >
              {centerInsert}
            </span>
          ) : null}
          <span
            style={{
              fontFamily: FONT_SANS,
              fontWeight: 900,
              fontSize: heroSize,
              color: pal.fg,
              transform: `translateX(${(gap * 0.5 + (1 - enterP) * 40).toFixed(1)}px)`,
              whiteSpace: 'nowrap',
            }}
          >
            {rightOrBottom}
          </span>
        </div>
        <div
          style={{
            height: 4,
            width: Math.max(0, Math.round((360 + gap * 1.1) * clamp01(enterP))),
            backgroundColor: pal.accent,
          }}
        />
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top,
        width,
        transform: `translate(${holdDrift.dx.toFixed(1)}px, calc(-50% + ${(holdDrift.dy + (1 - enterP) * 145 - exitP * 165).toFixed(1)}px)) scale(${((holdBreath + bp * 0.038) * (1 - exitP * 0.08)).toFixed(4)})`,
        opacity: clamp01(enterP * 1.3) * (1 - exitP),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        pointerEvents: 'none',
      }}
    >
      <div style={{overflow: 'hidden'}}>
        <div
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 900,
            fontSize: heroSize,
            lineHeight: 1.04,
            color: pal.fg,
            transform: `translateY(${((1 - enterP) * 100).toFixed(1)}%)`,
          }}
        >
          {leftOrTop}
        </div>
      </div>
      {frame >= splitFrame ? (
        <div style={{overflow: 'hidden'}}>
          <div
            style={{
              fontFamily: FONT_SANS,
              fontWeight: 800,
              fontSize: subSize,
              lineHeight: 1.15,
              color: pal.accent,
              transform: `translateY(${((1 - splitP) * 100).toFixed(1)}%)`,
            }}
          >
            {rightOrBottom}
          </div>
        </div>
      ) : null}
    </div>
  );
};

/** Native move 4: Full-screen solid band wipe sweeping to flip polarity (overbleeds camera handheld margin) */
export const BandWipe: React.FC<{
  startFrame: number;
  endFrame: number;
  bandColor: string;
  direction?: 'left' | 'right';
}> = ({startFrame, endFrame, bandColor, direction = 'right'}) => {
  const {frame} = useFilm();
  const {width, height} = useKineticStageSize();
  if (frame < startFrame || frame > endFrame) return null;
  const p = EASE.glide(seg(frame, startFrame, endFrame));
  const pPrev = EASE.glide(seg(frame - 1, startFrame, endFrame));
  const totalW = width + 160;
  const bandWidth = totalW * p;
  const echoLead = Math.min(44, Math.max(0, (p - pPrev) * 260)) * (1 - p);
  const left = direction === 'right' ? -80 : width + 80 - bandWidth;
  return (
    <>
      {echoLead > 2 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: direction === 'right' ? -80 : width + 80 - Math.min(totalW, bandWidth + echoLead),
            top: -80,
            width: Math.min(totalW, bandWidth + echoLead),
            height: height + 160,
            backgroundColor: KINETIC_COLORS.vermilion,
            opacity: 0.65,
            pointerEvents: 'none',
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          left,
          top: -80,
          width: bandWidth,
          height: height + 160,
          backgroundColor: bandColor,
          borderLeft: direction === 'left' ? `14px solid ${KINETIC_COLORS.cream}` : undefined,
          borderRight: direction === 'right' ? `14px solid ${KINETIC_COLORS.ink}` : undefined,
          pointerEvents: 'none',
        }}
      />
    </>
  );
};

/** Native move 5: Extreme typographic scale ladder (>= 3:1 hero to sub) */
export const ScaleLadder: React.FC<{
  heroText: string;
  subText: string;
  eyebrow?: string;
  startFrame: number;
  subFrame: number;
  exitFrame?: number;
  heroSize?: number;
  subSize?: number;
  maxWidth?: number;
  polarity: PolarityMode;
  align?: 'left' | 'center';
}> = ({
  heroText,
  subText,
  eyebrow,
  startFrame,
  subFrame,
  exitFrame,
  heroSize = 260,
  subSize = 54,
  maxWidth,
  polarity,
  align = 'left',
}) => {
  const {frame, fps, time} = useFilm();
  const {width, safeBottom} = useKineticStageSize();
  const margin = align === 'left' ? Math.round(128 * width / 1920) : 0;
  const boxWidth = maxWidth ?? width - 2 * margin;
  const pal = getScreenPolarity(polarity);
  const exitDur = Math.max(5, Math.round(0.22 * fps));
  if (frame < startFrame || (exitFrame !== undefined && frame > exitFrame + exitDur)) return null;

  const pHero = EASE.emphasizedDecel(seg(frame, startFrame, startFrame + 11));
  const pSub = EASE.emphasizedDecel(seg(frame, subFrame, subFrame + 10));
  const exitP = exitFrame !== undefined && frame >= exitFrame ? EASE.emphasizedAccel(seg(frame, exitFrame, exitFrame + exitDur)) : 0;
  const holdBreath = breathe('kt-ladder', frame, 0.026, 0.44, fps);
  const holdDrift = drift('kt-ladder-d', frame, {amp: 8, rotAmp: 0, freq: 0.38, fps});
  const bp = beatPulse(frame, startFrame, time);
  const ruleSlap = springImpulse(frame, startFrame + 2, {amp: 0.25, f: 4.0, zeta: 0.40, fps});
  const glyphs = Array.from(heroText);

  return (
    <div
      style={{
        position: 'absolute',
        left: margin,
        top: Math.round(196 * safeBottom / 910),
        width: boxWidth,
        textAlign: align,
        opacity: Math.min(1, pHero * 1.4) * (1 - exitP),
        transform: `translate(${holdDrift.dx.toFixed(1)}px, ${(holdDrift.dy + (1 - pHero) * 145 - exitP * 175).toFixed(1)}px) scale(${(holdBreath + bp * 0.035).toFixed(4)})`,
        transformOrigin: align === 'left' ? '0% 45%' : '50% 45%',
        pointerEvents: 'none',
      }}
    >
      {eyebrow ? (
        <div
          style={{
            display: 'inline-block',
            fontFamily: FONT_SANS,
            fontWeight: 800,
            fontSize: Math.max(42, Math.round(subSize * 0.84)),
            color: pal.kickerFg,
            backgroundColor: pal.kickerBg,
            padding: '8px 22px',
            marginBottom: 22,
            letterSpacing: '0.08em',
            transform: `translateX(${((1 - pHero) * -36).toFixed(1)}px) scale(${(1 + ruleSlap * 0.14).toFixed(4)})`,
          }}
        >
          {eyebrow}
        </div>
      ) : null}
      <div style={{overflow: 'hidden'}}>
        <div
          style={{
            display: 'inline-flex',
            justifyContent: align === 'left' ? 'flex-start' : 'center',
            fontFamily: FONT_SANS,
            fontWeight: 900,
            fontSize: heroSize,
            lineHeight: 1.05,
            letterSpacing: '-0.03em',
            color: pal.fg,
            textShadow: `6px 6px 0 ${pal.watermark}`,
          }}
        >
          {glyphs.map((ch, gIdx) => {
            // Syncopated cascade order for multi-glyph hero ladders
            const syncIdx = glyphs.length > 2 && gIdx % 2 === 1 ? glyphs.length - 1 - gIdx : gIdx;
            const gp = laggedWave(frame, startFrame, syncIdx, glyphs.length, 14, 0.22);
            const gImp = springImpulse(frame, startFrame + syncIdx * 2, {amp: 0.12, f: 4.5, zeta: 0.44, fps});
            return (
              <span
                key={gIdx}
                style={{
                  display: 'inline-block',
                  whiteSpace: 'pre',
                  transform: `translateY(${((1 - gp) * 108).toFixed(1)}%) scale(${(1 + gImp).toFixed(4)})`,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
      </div>
      {/* Dual architectural Swiss bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: align === 'left' ? 'flex-start' : 'center',
          gap: 10,
          margin: align === 'left' ? '26px 0' : '26px auto',
          width: align === 'left' ? '88%' : '44%',
        }}
      >
        <div
          style={{
            height: Math.max(6, Math.round(8 + ruleSlap * 8)),
            width: `${(pHero * 42).toFixed(1)}%`,
            backgroundColor: polarity === 'vermilion' ? KINETIC_COLORS.ink : KINETIC_COLORS.vermilion,
          }}
        />
        <div
          style={{
            height: 2,
            flex: 1,
            backgroundColor: pal.fg,
            opacity: 0.48 * pHero,
          }}
        />
        <div
          style={{
            width: 12,
            height: 12,
            backgroundColor: polarity === 'vermilion' ? KINETIC_COLORS.cream : KINETIC_COLORS.vermilion,
            transform: `scale(${(1 + bp * 0.45 + Math.max(0, ruleSlap) * 0.5).toFixed(3)})`,
          }}
        />
      </div>
      {frame >= subFrame ? (
        <div style={{overflow: 'hidden'}}>
          <div
            style={{
              fontFamily: FONT_SANS,
              fontWeight: 700,
              fontSize: Math.max(44, subSize),
              lineHeight: 1.25,
              color: pal.fg,
              transform: `translateY(${((1 - pSub) * 100).toFixed(1)}%)`,
            }}
          >
            {subText}
          </div>
        </div>
      ) : null}
    </div>
  );
};

/** Native move 6: Numeric counter settling on exact spoken-word frame (uses FONT_SANS weight 900 tabular) */
export const BeatCounter: React.FC<{
  fromValue?: number;
  targetValue: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  label: string;
  subLabel?: string;
  subLabelFrame?: number;
  startFrame: number;
  settleFrame: number;
  exitFrame?: number;
  fontSize?: number;
  labelSize?: number;
  y?: number;
  polarity: PolarityMode;
  accentNumber?: boolean;
}> = ({
  fromValue = 0,
  targetValue,
  decimals = 0,
  prefix = '',
  suffix = '',
  label,
  subLabel,
  subLabelFrame,
  startFrame,
  settleFrame,
  exitFrame,
  fontSize = 250,
  labelSize = 54,
  y,
  polarity,
  accentNumber = true,
}) => {
  const {frame, fps, time} = useFilm();
  const {width, safeBottom} = useKineticStageSize();
  const pal = getScreenPolarity(polarity);
  const exitDur = Math.max(5, Math.round(0.2 * fps));
  if (frame < startFrame || (exitFrame !== undefined && frame > exitFrame + exitDur)) return null;

  const enterP = EASE.emphasizedDecel(seg(frame, startFrame, startFrame + 7));
  const p = easeOutExpo(seg(frame, startFrame, settleFrame));
  const cur = fromValue + (targetValue - fromValue) * p;
  const formatted =
    frame >= settleFrame
      ? targetValue.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals})
      : cur.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals});

  const lockImpulse = frame >= settleFrame ? springImpulse(frame, settleFrame, {amp: 0.18, f: 4.0, zeta: 0.36, fps}) : 0;
  const lockPop = (frame >= settleFrame ? springTo(frame, settleFrame, 1.09, 1, SPRING.snappy, fps) : 1) + lockImpulse;
  const lockWave = shockwaveRing(frame, settleFrame, {durationFrames: 16, baseRadius: 38, maxRadius: 290, maxStroke: 8});
  const lockEcho = frame >= settleFrame && frame < settleFrame + 12 ? clamp01(1 - (frame - settleFrame) / 12) : 0;
  const exitP = exitFrame !== undefined && frame >= exitFrame ? EASE.emphasizedAccel(seg(frame, exitFrame, exitFrame + exitDur)) : 0;
  const holdBreath = breathe('kt-counter', frame, 0.028, 0.48, fps);
  const holdDrift = drift('kt-counter-d', frame, {amp: 8, rotAmp: 0, freq: 0.42, fps});
  const bp = beatPulse(frame, startFrame, time);
  const sf = subLabelFrame ?? settleFrame + 14;
  const subP = subLabel ? EASE.emphasizedDecel(seg(frame, sf, sf + 12)) : 0;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: y ?? Math.round(420 * safeBottom / 910),
        width,
        transform: `translate(${holdDrift.dx.toFixed(1)}px, calc(-50% + ${(holdDrift.dy + (1 - enterP) * 155 - exitP * 170).toFixed(1)}px)) scale(${((holdBreath + bp * 0.042) * (1 - exitP * 0.08)).toFixed(4)})`,
        opacity: enterP * (1 - exitP),
        textAlign: 'center',
        pointerEvents: 'none',
      }}
    >
      {lockWave.active && (
        <svg
          width={620}
          height={620}
          viewBox="-310 -310 620 620"
          aria-hidden="true"
          style={{position: 'absolute', left: '50%', top: '52%', transform: 'translate(-50%, -50%)', pointerEvents: 'none'}}
        >
          <circle cx={0} cy={0} r={lockWave.radius} fill="none" stroke={pal.accent} strokeWidth={lockWave.strokeWidth} opacity={lockWave.opacity * 0.72} />
        </svg>
      )}
      <div
        style={{
          display: 'inline-block',
          fontFamily: FONT_SANS,
          fontWeight: 800,
          fontSize: Math.max(44, labelSize),
          color: pal.kickerFg,
          backgroundColor: pal.kickerBg,
          padding: '6px 24px',
          marginBottom: 18,
          letterSpacing: '0.06em',
        }}
      >
        {label}
      </div>
      <div style={{position: 'relative', display: 'block'}}>
        {lockEcho > 0.05 && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              fontFamily: FONT_SANS,
              fontWeight: 900,
              fontSize,
              lineHeight: 1.0,
              fontVariantNumeric: 'tabular-nums',
              color: 'transparent',
              WebkitTextStroke: `2.5px ${accentNumber ? pal.accent : pal.fg}`,
              transform: `scale(${(lockPop + (1 - lockEcho) * 0.14).toFixed(4)})`,
              opacity: Number((lockEcho * 0.65).toFixed(3)),
            }}
          >
            {prefix}
            {formatted}
            {suffix}
          </div>
        )}
        <div
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 900,
            fontSize,
            lineHeight: 1.0,
            fontVariantNumeric: 'tabular-nums',
            color: accentNumber ? pal.accent : pal.fg,
            textShadow: `8px 8px 0 ${pal.watermark}`,
            transform: `scale(${lockPop.toFixed(4)})`,
            display: 'block',
          }}
        >
          {prefix}
          {formatted}
          {suffix}
        </div>
      </div>
      <div
        style={{
          height: 5,
          width: `${Math.round((0.22 + 0.28 * p + bp * 0.06 + lockEcho * 0.08) * 100)}%`,
          backgroundColor: pal.fg,
          margin: '20px auto 0',
        }}
      />
      {subLabel && frame >= sf ? (
        <div
          style={{
            marginTop: 20,
            fontFamily: FONT_SANS,
            fontWeight: 700,
            fontSize: Math.max(44, Math.round(labelSize * 0.92)),
            color: pal.fg,
            opacity: subP,
            transform: `translateY(${((1 - subP) * 28).toFixed(1)}px)`,
          }}
        >
          {subLabel}
        </div>
      ) : null}
    </div>
  );
};
