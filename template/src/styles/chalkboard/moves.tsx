import React from 'react';
import {EASE, SPRING, seg, springTo, useFilm} from '../../core';
import {ChalkPath, ChalkText, makeHandCirclePath, makeHandRectPath} from './chalkStroke';
import {CHALK_COLORS, ChalkCameraContext, resolveChalkColor, type ChalkColorKey} from './slate';

/** Native move 1: Write wrong claim -> single felt wipe leaving faint haze -> rewrite truth in place */
export const WriteWipeRewrite: React.FC<{
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  wrongText: string;
  rightText: string;
  size: number;
  wrongStart: number;
  wrongEnd: number;
  wipeStart: number;
  wipeEnd: number;
  rewriteStart: number;
  rewriteEnd: number;
  wrongColor?: ChalkColorKey;
  rightColor?: ChalkColorKey;
  align?: 'left' | 'center' | 'right';
  wrongExtras?: React.ReactNode;
}> = ({
  x,
  y,
  width,
  height,
  wrongText,
  rightText,
  size,
  wrongStart,
  wrongEnd,
  wipeStart,
  wipeEnd,
  rewriteStart,
  rewriteEnd,
  wrongColor = 'second',
  rightColor = 'white',
  align = 'left',
  wrongExtras,
}) => {
  const {frame} = useFilm();
  const safeId = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const wipeP = seg(frame, wipeStart, wipeEnd);
  const easedWipe = EASE.glide(wipeP);
  const boxX = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  const clipId = `wipe-clip-${safeId}`;
  const hazeId = `wipe-haze-${safeId}`;
  const wipeX = boxX + (width + 120) * easedWipe - 60;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect
            x={Math.max(boxX - 40, wipeX)}
            y={y - 40}
            width={Math.max(0, boxX + width + 80 - wipeX)}
            height={height + 80}
          />
        </clipPath>
        <radialGradient id={hazeId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#d9e4db" stopOpacity="0.18" />
          <stop offset="52%" stopColor="#c7d5c9" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#14261c" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Wrong claim clipped cleanly away by felt eraser pass */}
      {frame >= wrongStart && easedWipe < 0.995 ? (
        <g clipPath={easedWipe > 0 ? `url(#${clipId})` : undefined}>
          <ChalkText
            text={wrongText}
            x={x}
            y={y}
            size={size}
            startFrame={wrongStart}
            endFrame={wrongEnd}
            color={wrongColor}
            align={align}
          />
          {wrongExtras}
        </g>
      ) : null}

      {/* Thin even chalk haze left behind by the wipe */}
      {easedWipe > 0.05 ? (
        <ellipse
          cx={boxX + width * 0.48}
          cy={y + height * 0.45}
          rx={width * 0.48 * Math.min(1, easedWipe * 1.1)}
          ry={height * 0.45}
          fill={`url(#${hazeId})`}
          opacity={0.45 * (1 - seg(frame, rewriteStart, rewriteEnd) * 0.45)}
        />
      ) : null}

      {/* Curved eraser swipe visual during the wipe */}
      {frame >= wipeStart && frame <= wipeEnd ? (
        <g fill="none" stroke={CHALK_COLORS.slate} strokeLinecap="round">
          {[
            [148, 0.16],
            [114, 0.26],
            [80, 0.34],
          ].map(([sw, op], idx) => (
            <path
              key={idx}
              d={`M ${wipeX - 18} ${y - 20} Q ${wipeX + 18} ${y + height * 0.5} ${wipeX - 12} ${y + height + 20}`}
              strokeWidth={sw}
              opacity={op}
            />
          ))}
        </g>
      ) : null}

      {/* Truth rewritten in the exact same coordinates */}
      {frame >= rewriteStart ? (
        <ChalkText
          text={rightText}
          x={x}
          y={y}
          size={size}
          startFrame={rewriteStart}
          endFrame={rewriteEnd}
          color={rightColor}
          align={align}
        />
      ) : null}
    </g>
  );
};

/** Native move 2: Tracked accent highlight (single orange chalk element across film) */
export const TrackedAccentBox: React.FC<{
  kind?: 'rect' | 'circle' | 'underline';
  x: number;
  y: number;
  w: number;
  h: number;
  startFrame: number;
  endFrame: number;
  seed?: number;
}> = ({kind = 'circle', x, y, w, h, startFrame, endFrame, seed = 31}) => {
  if (kind === 'underline') {
    const d = `M ${x} ${y + h} Q ${x + w * 0.5} ${y + h - 6} ${x + w} ${y + h + 2}`;
    return <ChalkPath d={d} length={w + 20} startFrame={startFrame} endFrame={endFrame} color="accent" strokeWidth={7} />;
  }
  if (kind === 'rect') {
    const r = makeHandRectPath(x, y, w, h, seed);
    return <ChalkPath d={r.d} length={r.length} startFrame={startFrame} endFrame={endFrame} color="accent" strokeWidth={5.5} />;
  }
  const c = makeHandCirclePath(x + w / 2, y + h / 2, w / 2, h / 2, seed);
  return <ChalkPath d={c.d} length={c.length} startFrame={startFrame} endFrame={endFrame} color="accent" strokeWidth={5.5} />;
};

/** Native move 3: Sliding front slate panel revealing clean back board */
export const SlidingPanel: React.FC<{
  panelX?: number;
  panelWidth?: number;
  slideStart: number;
  slideEnd: number;
  slideDistance: number;
  backContent: React.ReactNode;
  frontContent: React.ReactNode;
}> = ({
  panelX = 0,
  panelWidth = 2390,
  slideStart,
  slideEnd,
  slideDistance,
  backContent,
  frontContent,
}) => {
  const {frame} = useFilm();
  const view = React.useContext(ChalkCameraContext);
  const safeId = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const rawSlide = seg(frame, slideStart, slideEnd);
  const baseP = rawSlide <= 0 ? 0 : rawSlide >= 1 ? 1 : EASE.glide(rawSlide);
  // Subtle wooden track elastic overshoot when the heavy panel latches open
  const settle =
    frame >= slideEnd - 4 && frame <= slideEnd + 22 && Math.abs(slideDistance) > 100
      ? springTo(frame, slideEnd - 4, 0, 1, SPRING.snappy) - 1
      : 0;
  const offset = (baseP + settle * 0.014) * slideDistance;
  const stageClipId = `slide-stage-clip-${safeId}`;
  const shiftedView = React.useMemo(
    () => (view ? {...view, cam: {...view.cam, cx: view.cam.cx - offset}} : null),
    [view, offset]
  );

  return (
    <g>
      <defs>
        <clipPath id={stageClipId}>
          <rect x={0} y={0} width={4800} height={1700} />
        </clipPath>
      </defs>

      {/* Back board revealed when panel slides away */}
      <g>
        <rect x={panelX} y={0} width={panelWidth} height={1700} fill={CHALK_COLORS.slateBack} />
        <ellipse cx={panelX + 760} cy={380} rx={620} ry={340} fill="url(#chalk-wear-light)" opacity={0.24} />
        <ellipse cx={panelX + 1480} cy={720} rx={680} ry={380} fill="url(#chalk-wear-dark)" opacity={0.24} />
        <rect x={panelX} y={0} width={panelWidth} height={1700} fill="url(#chalk-slate-grain-a)" opacity={0.44} />
        <rect x={panelX} y={0} width={panelWidth} height={1700} fill="url(#chalk-slate-grain-b)" opacity={0.42} />
        <rect x={panelX} y={0} width={panelWidth} height={1700} fill="url(#chalk-slate-grain-c)" opacity={0.4} />
        {backContent}
      </g>

      {/* Sliding front board clipped cleanly inside blackboard inner frame */}
      <g clipPath={`url(#${stageClipId})`}>
        <g transform={`translate(${offset.toFixed(1)}, 0)`}>
          <rect x={panelX} y={0} width={panelWidth} height={1700} fill={CHALK_COLORS.slate} />
          <ellipse cx={panelX + 660} cy={420} rx={640} ry={360} fill="url(#chalk-wear-light)" opacity={0.24} />
          <ellipse cx={panelX + 1460} cy={920} rx={720} ry={400} fill="url(#chalk-wear-dark)" opacity={0.24} />
          <rect x={panelX} y={0} width={panelWidth} height={1700} fill="url(#chalk-slate-grain-a)" opacity={0.44} />
          <rect x={panelX} y={0} width={panelWidth} height={1700} fill="url(#chalk-slate-grain-b)" opacity={0.42} />
          <rect x={panelX} y={0} width={panelWidth} height={1700} fill="url(#chalk-slate-grain-c)" opacity={0.4} />
          {/* Wooden vertical stile */}
          <rect
            x={panelX + panelWidth - 26}
            y={0}
            width={26}
            height={1700}
            fill={CHALK_COLORS.wood}
            stroke={CHALK_COLORS.woodDark}
            strokeWidth={3}
          />
          <rect x={panelX} y={0} width={22} height={1700} fill={CHALK_COLORS.wood} stroke={CHALK_COLORS.woodDark} strokeWidth={3} />
          <rect x={panelX + panelWidth - 48} y={770} width={12} height={160} rx={4} fill={CHALK_COLORS.woodLight} />
          <ChalkCameraContext.Provider value={shiftedView}>{frontContent}</ChalkCameraContext.Provider>
        </g>
      </g>
    </g>
  );
};

/** Native move 4: Continuous accent chalk line crossing the center seam between boards */
export const SeamLine: React.FC<{
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  startFrame: number;
  endFrame: number;
  color?: ChalkColorKey | string;
}> = ({x1, y1, cx, cy, x2, y2, startFrame, endFrame, color = 'accent'}) => {
  const d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
  const len = Math.hypot(cx - x1, cy - y1) + Math.hypot(x2 - cx, y2 - cy);
  const ang = Math.atan2(y2 - cy, x2 - cx);
  const head = 28;
  const arrowD = `${d} M ${(x2 + Math.cos(ang + Math.PI * 0.82) * head).toFixed(1)} ${(y2 + Math.sin(ang + Math.PI * 0.82) * head).toFixed(1)} L ${x2} ${y2} L ${(x2 + Math.cos(ang - Math.PI * 0.82) * head).toFixed(1)} ${(y2 + Math.sin(ang - Math.PI * 0.82) * head).toFixed(1)}`;
  return (
    <ChalkPath
      d={arrowD}
      length={len + head * 2.5}
      startFrame={startFrame}
      endFrame={endFrame}
      color={color}
      strokeWidth={7}
    />
  );
};

/** Native move 5: Soft-edged damp cloth wet streak drying back cleanly */
export const WetStreak: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  dryStart: number;
  dryEnd: number;
}> = ({x, y, width, height, dryStart, dryEnd}) => {
  const {frame} = useFilm();
  const safeId = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const dryP = EASE.glide(seg(frame, dryStart, dryEnd));
  if (dryP >= 0.995) return null;
  const scale = 1 - dryP * 0.45;
  const opacity = 0.56 * (1 - dryP);
  const cx = x + width / 2;
  const cy = y + height / 2;
  const gradId = `wet-streak-${safeId}`;

  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#040906" stopOpacity="1" />
          <stop offset="62%" stopColor="#050b07" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#050b07" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={cx} cy={cy} rx={(width * 0.52) * scale} ry={(height * 0.46) * scale} fill={`url(#${gradId})`} />
      <ellipse
        cx={cx - width * 0.14 * scale}
        cy={cy - height * 0.08 * scale}
        rx={width * 0.36 * scale}
        ry={height * 0.3 * scale}
        fill={`url(#${gradId})`}
      />
    </g>
  );
};

/** Native move 6: Accent chalk laid out repeatedly as a measuring ruler */
export const ChalkRuler: React.FC<{
  x: number;
  y: number;
  unitWidth: number;
  units: number;
  startFrame: number;
  endFrame: number;
  color?: ChalkColorKey | string;
}> = ({x, y, unitWidth, units, startFrame, endFrame, color = 'accent'}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  const strokeColor = resolveChalkColor(color);
  const perUnit = Math.max(1, (endFrame - startFrame) / Math.max(1, units));

  return (
    <g>
      {/* Baseline in white chalk */}
      <ChalkPath
        d={`M ${x} ${y} L ${x + unitWidth * units} ${y}`}
        length={unitWidth * units + 20}
        startFrame={startFrame}
        endFrame={startFrame + Math.min(12, perUnit)}
        color="white"
        strokeWidth={4.5}
      />
      {Array.from({length: units}).map((_, idx) => {
        const uStart = startFrame + idx * perUnit;
        const uEnd = uStart + perUnit * 0.78;
        const raw = seg(frame, uStart, uEnd);
        if (raw <= 0) return null;
        const p = raw >= 1 ? 1 : EASE.emphasizedDecel(raw);
        const tickPop = frame >= uStart + perUnit * 0.52 ? springTo(frame, uStart + perUnit * 0.52, 0, 1, SPRING.stamp) : 0;
        const ux = x + idx * unitWidth;
        const barW = (unitWidth - 10) * p;
        return (
          <g key={idx}>
            <ChalkPath
              d={`M ${(ux + 6).toFixed(1)} ${y - 18} L ${(ux + 6 + Math.max(4, barW)).toFixed(1)} ${y - 18}`}
              length={unitWidth + 10}
              startFrame={uStart}
              endFrame={uEnd}
              color={color}
              strokeWidth={11}
            />
            {tickPop > 0.02 ? (
              <line
                x1={ux + unitWidth}
                y1={y - 9 - 27 * tickPop}
                x2={ux + unitWidth}
                y2={y - 9 + 27 * tickPop}
                stroke={strokeColor}
                strokeWidth={4}
                strokeLinecap="round"
              />
            ) : null}
          </g>
        );
      })}
    </g>
  );
};

/** Hand-drawn double-stroke chalk theorem / proof box */
export const ChalkBox: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  endFrame: number;
  color?: ChalkColorKey | string;
  seed?: number;
  dashed?: string;
  fillOpacity?: number;
  children?: React.ReactNode;
}> = ({x, y, width, height, startFrame, endFrame, color = 'second', seed = 41, dashed, fillOpacity = 0.045, children}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  const outer = makeHandRectPath(x, y, width, height, seed);
  const inner = makeHandRectPath(x + 8, y + 8, Math.max(20, width - 16), Math.max(20, height - 16), seed + 17);
  const fillCol = resolveChalkColor(color);
  const p = seg(frame, startFrame, endFrame);

  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={4} fill={fillCol} opacity={fillOpacity * p} />
      <ChalkPath d={outer.d} length={outer.length} startFrame={startFrame} endFrame={endFrame} color={color} strokeWidth={4.5} dashed={dashed} />
      <ChalkPath d={inner.d} length={inner.length} startFrame={startFrame + 6} endFrame={endFrame + 6} color={color} strokeWidth={2.2} dashed="10 10" />
      {children}
    </g>
  );
};

/** Hand-drawn chalk curly brace spanning horizontal or vertical span */
export const ChalkBrace: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  depth?: number;
  startFrame: number;
  endFrame: number;
  color?: ChalkColorKey | string;
}> = ({x1, y1, x2, y2, depth = 24, startFrame, endFrame, color = 'second'}) => {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const horiz = Math.abs(x2 - x1) >= Math.abs(y2 - y1);
  let d: string;
  let len: number;
  if (horiz) {
    const dir = depth;
    const span = x2 - x1;
    d = `M ${x1} ${y1} Q ${x1 + span * 0.08} ${y1 - dir * 0.7} ${x1 + span * 0.28} ${y1 - dir * 0.65} Q ${mx - span * 0.08} ${y1 - dir * 0.6} ${mx} ${y1 - dir * 1.15} Q ${mx + span * 0.08} ${y2 - dir * 0.6} ${x2 - span * 0.28} ${y2 - dir * 0.65} Q ${x2 - span * 0.08} ${y2 - dir * 0.7} ${x2} ${y2}`;
    len = Math.abs(span) + Math.abs(dir) * 4;
  } else {
    const dir = depth;
    const span = y2 - y1;
    d = `M ${x1} ${y1} Q ${x1 + dir * 0.7} ${y1 + span * 0.08} ${x1 + dir * 0.65} ${y1 + span * 0.28} Q ${x1 + dir * 0.6} ${my - span * 0.08} ${x1 + dir * 1.15} ${my} Q ${x2 + dir * 0.6} ${my + span * 0.08} ${x2 + dir * 0.65} ${y2 - span * 0.28} Q ${x2 + dir * 0.7} ${y2 - span * 0.08} ${x2} ${y2}`;
    len = Math.abs(span) + Math.abs(dir) * 4;
  }
  return <ChalkPath d={d} length={len} startFrame={startFrame} endFrame={endFrame} color={color} strokeWidth={4} />;
};

/** Hand-drawn curved chalk jump arc (supports wide hops or self-looping hops) */
export const ChalkJumpArc: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  cx: number;
  cy: number;
  startFrame: number;
  endFrame: number;
  color?: ChalkColorKey | string;
  strokeWidth?: number;
  dashed?: string;
  headSize?: number;
}> = ({x1, y1, x2, y2, cx, cy, startFrame, endFrame, color = 'second', strokeWidth = 4.5, dashed, headSize = 18}) => {
  const len = Math.hypot(cx - x1, cy - y1) + Math.hypot(x2 - cx, y2 - cy);
  const ang = Math.atan2(y2 - cy, x2 - cx);
  const h1x = (x2 + Math.cos(ang + Math.PI * 0.82) * headSize).toFixed(1);
  const h1y = (y2 + Math.sin(ang + Math.PI * 0.82) * headSize).toFixed(1);
  const h2x = (x2 + Math.cos(ang - Math.PI * 0.82) * headSize).toFixed(1);
  const h2y = (y2 + Math.sin(ang - Math.PI * 0.82) * headSize).toFixed(1);
  const span = Math.max(2, endFrame - startFrame);
  const shaftEnd = startFrame + Math.max(1, Math.round(span * 0.78));
  const shaftD = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
  const headD = `M ${h1x} ${h1y} L ${x2} ${y2} L ${h2x} ${h2y}`;
  return (
    <g>
      <ChalkPath
        d={shaftD}
        length={len}
        startFrame={startFrame}
        endFrame={shaftEnd}
        color={color}
        strokeWidth={strokeWidth}
        dashed={dashed}
      />
      <ChalkPath
        d={headD}
        length={headSize * 2.4}
        startFrame={shaftEnd}
        endFrame={endFrame}
        color={color}
        strokeWidth={strokeWidth}
      />
    </g>
  );
};

/** Vertical chalk section divider rule */
export const ChalkColumnRule: React.FC<{
  x: number;
  y1: number;
  y2: number;
  startFrame: number;
  endFrame: number;
  color?: ChalkColorKey | string;
}> = ({x, y1, y2, startFrame, endFrame, color = 'white'}) => (
  <ChalkPath
    d={`M ${x} ${y1} L ${x} ${y2}`}
    length={Math.abs(y2 - y1) + 20}
    startFrame={startFrame}
    endFrame={endFrame}
    color={color}
    strokeWidth={3.2}
    dashed="14 12"
  />
);
