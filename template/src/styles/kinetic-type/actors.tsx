import React from 'react';
import {
  FONT_NUM,
  FONT_SANS,
  FONT_SERIF,
  ManifestBuilder,
  cameraCssTransform,
  clamp01,
  coverZoom,
  easeInExpo,
  easeOutExpo,
  seg,
  springClosed,
  useFilm,
  zlerp,
  type CameraState,
} from '../../core';
import {KINETIC_COLORS, getScreenPolarity, type PolarityMode} from './palette';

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

export const KineticScene: React.FC<{
  polarity: PolarityMode;
  cam?: CameraState;
  children: React.ReactNode;
}> = ({polarity, cam, children}) => {
  const {width, height} = useFilm();
  const pal = getScreenPolarity(polarity);
  return (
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
    </div>
  );
};

/** Native move 1: Syllable/word slam keyed to exact speech timestamps (entrance 0.3-0.4s, exit ~0.18s) */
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
  const {frame, fps, width = 1920, safeBottom = 910} = useFilm();
  const centered = x === undefined || x === width / 2;
  const pal = getScreenPolarity(polarity);
  const exitDur = Math.round(0.18 * fps); // ~5-6 frames fast exit

  if (exitFrame !== undefined && frame > exitFrame + exitDur) return null;
  const exitP = exitFrame !== undefined && frame >= exitFrame ? easeInExpo(seg(frame, exitFrame, exitFrame + exitDur)) : 0;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: y ?? Math.round(410 * safeBottom / 910),
        width,
        transform: `translateY(${(-50 - exitP * 32).toFixed(2)}%) scale(${(1 - exitP * 0.14).toFixed(4)})`,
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
        if (frame < w.frame) return null;
        const sec = (frame - w.frame) / fps;
        const p = clamp01(springClosed(sec, 22, 0.76));
        const sc = 1.48 - 0.48 * p;
        const ty = (1 - easeOutExpo(seg(frame, w.frame, w.frame + 10))) * 46;
        const fs = w.fontSize ?? fontSize;
        return (
          <div key={idx} style={{overflow: 'hidden', padding: '8px 4px'}}>
            <span
              style={{
                display: 'inline-block',
                fontFamily: serif ? FONT_SERIF : FONT_SANS,
                fontWeight: 900,
                fontSize: fs,
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
                color: w.accent ? pal.accent : pal.fg,
                transform: `translateY(${ty.toFixed(1)}px) scale(${sc.toFixed(4)})`,
                transformOrigin: '50% 65%',
                whiteSpace: 'nowrap',
              }}
            >
              {w.text}
            </span>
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
  const {frame, width = 1920, height = 1080, safeBottom = 910} = useFilm();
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
            <circle cx={200} cy={200} r={130} fill={innerColor} stroke={outerColor} strokeWidth={66} />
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
  const {frame, fps, width = 1920, safeBottom = 910} = useFilm();
  const top = y ?? Math.round(400 * safeBottom / 910);
  const pal = getScreenPolarity(polarity);
  const exitDur = Math.round(0.18 * fps);
  if (frame < startFrame || (exitFrame !== undefined && frame > exitFrame + exitDur)) return null;

  const enterP = easeOutExpo(seg(frame, startFrame, startFrame + 11));
  const splitP = easeOutExpo(seg(frame, splitFrame, splitFrame + 12));
  const exitP = exitFrame !== undefined && frame >= exitFrame ? easeInExpo(seg(frame, exitFrame, exitFrame + exitDur)) : 0;

  if (mode === 'split') {
    const gap = splitP * (centerInsert ? Math.max(260, centerInsert.length * subSize * 1.15) : 180);
    return (
      <div
        style={{
          position: 'absolute',
          left: 0,
          top,
          width,
          transform: `translateY(-50%) scale(${(1 - exitP * 0.1).toFixed(4)})`,
          opacity: 1 - exitP,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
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
              color: pal.accent,
              transform: `scale(${(0.5 + 0.5 * splitP).toFixed(3)})`,
              opacity: splitP,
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
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top,
        width,
        transform: `translateY(-50%) scale(${(1 - exitP * 0.1).toFixed(4)})`,
        opacity: 1 - exitP,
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

/** Native move 4: Full-screen solid band wipe sweeping to flip polarity */
export const BandWipe: React.FC<{
  startFrame: number;
  endFrame: number;
  bandColor: string;
  direction?: 'left' | 'right';
}> = ({startFrame, endFrame, bandColor, direction = 'right'}) => {
  const {frame, width = 1920, height = 1080} = useFilm();
  if (frame < startFrame || frame > endFrame) return null;
  const p = easeOutExpo(seg(frame, startFrame, endFrame));
  const bandWidth = width * p;
  const left = direction === 'right' ? 0 : width - bandWidth;
  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: 0,
        width: bandWidth,
        height,
        backgroundColor: bandColor,
        pointerEvents: 'none',
      }}
    />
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
  polarity,
  align = 'left',
}) => {
  const {frame, fps, width = 1920, safeBottom = 910} = useFilm();
  const margin = align === 'left' ? Math.round(140 * width / 1920) : 0;
  const pal = getScreenPolarity(polarity);
  const exitDur = Math.round(0.18 * fps);
  if (frame < startFrame || (exitFrame !== undefined && frame > exitFrame + exitDur)) return null;

  const pHero = easeOutExpo(seg(frame, startFrame, startFrame + 11));
  const pSub = easeOutExpo(seg(frame, subFrame, subFrame + 10));
  const exitP = exitFrame !== undefined && frame >= exitFrame ? easeInExpo(seg(frame, exitFrame, exitFrame + exitDur)) : 0;

  return (
    <div
      style={{
        position: 'absolute',
        left: margin,
        top: Math.round(190 * safeBottom / 910),
        width: width - 2 * margin,
        textAlign: align,
        opacity: 1 - exitP,
        transform: `translateY(${(-exitP * 28).toFixed(1)}px)`,
        pointerEvents: 'none',
      }}
    >
      {eyebrow ? (
        <div
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 700,
            fontSize: Math.max(44, Math.round(subSize * 0.85)),
            color: pal.accent,
            marginBottom: 14,
            letterSpacing: '0.08em',
            transform: `translateX(${((1 - pHero) * -36).toFixed(1)}px)`,
          }}
        >
          {eyebrow}
        </div>
      ) : null}
      <div style={{overflow: 'hidden'}}>
        <div
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 900,
            fontSize: heroSize,
            lineHeight: 1.05,
            letterSpacing: '-0.03em',
            color: pal.fg,
            transform: `translateY(${((1 - pHero) * 105).toFixed(1)}%)`,
          }}
        >
          {heroText}
        </div>
      </div>
      {/* Crisp 4px vermilion rule */}
      <div
        style={{
          height: 4,
          width: `${(pHero * (align === 'left' ? 52 : 34)).toFixed(1)}%`,
          backgroundColor: KINETIC_COLORS.vermilion,
          margin: align === 'left' ? '26px 0' : '26px auto',
        }}
      />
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

/** Native move 6: Numeric counter settling on exact spoken-word frame */
export const BeatCounter: React.FC<{
  fromValue?: number;
  targetValue: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  label: string;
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
  startFrame,
  settleFrame,
  exitFrame,
  fontSize = 250,
  labelSize = 54,
  y,
  polarity,
  accentNumber = true,
}) => {
  const {frame, fps, width = 1920, safeBottom = 910} = useFilm();
  const pal = getScreenPolarity(polarity);
  const exitDur = Math.round(0.18 * fps);
  if (frame < startFrame || (exitFrame !== undefined && frame > exitFrame + exitDur)) return null;

  const p = easeOutExpo(seg(frame, startFrame, settleFrame));
  const cur = fromValue + (targetValue - fromValue) * p;
  const formatted =
    frame >= settleFrame
      ? targetValue.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals})
      : cur.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals});

  const lockPop = frame >= settleFrame ? 1 + 0.08 * (1 - clamp01(seg(frame, settleFrame, settleFrame + 6))) : 1;
  const exitP = exitFrame !== undefined && frame >= exitFrame ? easeInExpo(seg(frame, exitFrame, exitFrame + exitDur)) : 0;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: y ?? Math.round(420 * safeBottom / 910),
        width,
        transform: `translateY(-50%) scale(${(1 - exitP * 0.1).toFixed(4)})`,
        opacity: 1 - exitP,
        textAlign: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: FONT_SANS,
          fontWeight: 700,
          fontSize: Math.max(44, labelSize),
          color: pal.fg,
          marginBottom: 14,
          letterSpacing: '0.04em',
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: FONT_NUM,
          fontWeight: 900,
          fontSize,
          lineHeight: 1.0,
          fontVariantNumeric: 'tabular-nums',
          color: accentNumber ? pal.accent : pal.fg,
          transform: `scale(${lockPop.toFixed(4)})`,
          display: 'inline-block',
        }}
      >
        {prefix}
        {formatted}
        {suffix}
      </div>
    </div>
  );
};
