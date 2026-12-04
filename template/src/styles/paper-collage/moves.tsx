import React from 'react';
import {clamp01, easeOutCubic, hashSeed, seg, springStep, SPRING, stepFrame, useFilm, type CameraState} from '../../core';
import {COLLAGE_COLORS, resolvePaperColor, type PaperToneKey} from './palette';

/** Snap continuous 30fps frame number onto a 12fps stop-motion clock */
export function step12(frame: number): number {
  return Math.floor((frame * 12) / 30) * 2.5;
}

/** Deterministic subtle handmade stop-motion angular wiggle at 12fps */
export function boilTilt(frame: number, seed: number, ampDeg = 0.8): number {
  const tick = Math.floor((frame * 12) / 30);
  const h = hashSeed('collage-boil', seed, tick % 6);
  return (((h % 200) / 100) - 1) * ampDeg;
}

function buildTornPolygonPoints(width: number, height: number, seed: number): string {
  const step = 28;
  const cols = Math.max(4, Math.floor(width / step));
  const rows = Math.max(4, Math.floor(height / step));
  const dx = width / cols;
  const dy = height / rows;
  const pts: string[] = [];

  for (let i = 0; i <= cols; i++) {
    const j = i === 0 || i === cols ? 0 : ((hashSeed(seed, 't', i) % 10) - 5);
    pts.push(`${(i * dx).toFixed(1)},${j.toFixed(1)}`);
  }
  for (let i = 1; i <= rows; i++) {
    const j = i === rows ? 0 : ((hashSeed(seed, 'r', i) % 10) - 5);
    pts.push(`${(width + j).toFixed(1)},${(i * dy).toFixed(1)}`);
  }
  for (let i = cols - 1; i >= 0; i--) {
    const j = i === 0 ? 0 : ((hashSeed(seed, 'b', i) % 10) - 5);
    pts.push(`${(i * dx).toFixed(1)},${(height + j).toFixed(1)}`);
  }
  for (let i = rows - 1; i >= 1; i--) {
    const j = ((hashSeed(seed, 'l', i) % 10) - 5);
    pts.push(`${j.toFixed(1)},${(i * dy).toFixed(1)}`);
  }
  return pts.join(' ');
}

/** Native move 1: Deterministic hand-torn cardstock cutout stepping at 12fps with layered paper shadow */
export const TornPaperCutout: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  tiltDeg?: number;
  paper?: PaperToneKey | string;
  seed?: number;
  startFrame: number;
  endFrame: number;
  slideY?: number;
  boil?: boolean;
  children?: React.ReactNode;
}> = ({
  x,
  y,
  width,
  height,
  tiltDeg = -1.6,
  paper = 'cream',
  seed = 104,
  startFrame,
  endFrame,
  slideY = 48,
  boil = true,
  children,
}) => {
  const {frame} = useFilm();

  const poly = React.useMemo(() => buildTornPolygonPoints(width, height, seed), [width, height, seed]);
  if (frame < startFrame) return null;

  const sf = step12(frame);
  const sp = springStep(Math.max(0, sf - startFrame) / 30, SPRING.bouncy);
  const bg = resolvePaperColor(paper);
  const dy = (1 - sp) * -slideY;
  const airborne = 1 - clamp01(sp);
  const scale = 1 + 0.045 * airborne;
  const shadowOffX = (8 + 18 * airborne).toFixed(1);
  const shadowOffY = (10 + 20 * airborne).toFixed(1);
  const rot = tiltDeg + (boil ? boilTilt(frame, seed, 0.65) : 0);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        transformOrigin: '50% 50%',
        transform: `translateY(${dy.toFixed(1)}px) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`,
        pointerEvents: 'none',
      }}
    >
      <svg
        width={width}
        height={height}
        style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}
      >
        <g transform={`translate(${shadowOffX}, ${shadowOffY})`} opacity={0.22 + 0.08 * airborne}>
          <polygon points={poly} fill={COLLAGE_COLORS.espresso} />
        </g>
        <polygon points={poly} fill={bg} stroke={COLLAGE_COLORS.espresso} strokeWidth={2.5} />
      </svg>
      <div style={{position: 'relative', width, height}}>{children}</div>
    </div>
  );
};

/** Native move 2: Translucent jagged-end masking tape slapping across corners at 12fps */
export const MaskingTapeStrip: React.FC<{
  x: number;
  y: number;
  length?: number;
  thickness?: number;
  angleDeg?: number;
  startFrame: number;
  endFrame: number;
}> = ({x, y, length = 156, thickness = 42, angleDeg = -28, startFrame, endFrame}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const sf = step12(frame);
  const p = clamp01(seg(sf, startFrame, endFrame));
  const visW = Math.max(12, length * p);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: visW,
        height: thickness,
        transformOrigin: '0 50%',
        transform: `rotate(${angleDeg}deg)`,
        backgroundColor: COLLAGE_COLORS.tape,
        borderTop: `1.5px solid ${COLLAGE_COLORS.tapeEdge}`,
        borderBottom: `1.5px solid ${COLLAGE_COLORS.tapeEdge}`,
        boxShadow: '2px 3px 0 rgba(38, 31, 26, 0.14)',
        clipPath: 'polygon(0% 0%, 97% 0%, 100% 24%, 95% 52%, 100% 78%, 96% 100%, 0% 100%, 3% 65%, 0% 30%)',
        pointerEvents: 'none',
      }}
    />
  );
};

/** Native move 3: 3D stepped card fold-open reveal at 12fps with tactile spine crease & deckle edge */
export const PaperFoldFlip: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  endFrame: number;
  axis?: 'Y' | 'X';
  paper?: PaperToneKey | string;
  children: React.ReactNode;
}> = ({x, y, width, height, startFrame, endFrame, axis = 'Y', paper = 'newsprint', children}) => {
  const {frame} = useFilm();

  const poly = React.useMemo(
    () => buildTornPolygonPoints(width, height, hashSeed('fold', x, y, width, height)),
    [width, height, x, y]
  );
  if (frame < startFrame) return null;

  const sf = step12(frame);
  const p = clamp01(springStep(Math.max(0, sf - startFrame) / 30, SPRING.snappy));
  const deg = (1 - p) * -86;
  const origin = axis === 'Y' ? '0% 50%' : '50% 0%';
  const bg = resolvePaperColor(paper);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        perspective: 1200,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'relative',
          width,
          height,
          transformOrigin: origin,
          transform: axis === 'Y' ? `rotateY(${deg.toFixed(1)}deg)` : `rotateX(${deg.toFixed(1)}deg)`,
        }}
      >
        <svg width={width} height={height} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          <g transform="translate(8, 10)" opacity={0.24}>
            <polygon points={poly} fill={COLLAGE_COLORS.espresso} />
          </g>
          <polygon points={poly} fill={bg} stroke={COLLAGE_COLORS.espresso} strokeWidth={2.5} />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              axis === 'Y'
                ? 'linear-gradient(90deg, rgba(38, 31, 26, 0.14) 0%, transparent 14%)'
                : 'linear-gradient(180deg, rgba(38, 31, 26, 0.14) 0%, transparent 14%)',
            pointerEvents: 'none',
          }}
        />
        <div style={{position: 'relative', width, height}}>{children}</div>
      </div>
    </div>
  );
};

/** Native move 4: Torn-edge newspaper halftone-dot collage patch stepping at 12fps */
export const HalftoneCollageBlock: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  cols?: number;
  rows?: number;
  dotTone?: PaperToneKey | string;
  paper?: PaperToneKey | string;
  tiltDeg?: number;
  startFrame: number;
  endFrame: number;
}> = ({
  x,
  y,
  width,
  height,
  cols = 12,
  rows = 6,
  dotTone = 'terracotta',
  paper = 'newsprint',
  tiltDeg = 1.4,
  startFrame,
  endFrame,
}) => {
  const {frame} = useFilm();

  const seed = hashSeed('halftone-torn', x, y, width, height);
  const poly = React.useMemo(() => buildTornPolygonPoints(width, height, seed), [width, height, seed]);
  if (frame < startFrame) return null;

  const sf = step12(frame);
  const sp = springStep(Math.max(0, sf - startFrame) / 30, SPRING.bouncy);
  const p = clamp01(seg(sf, startFrame, endFrame));
  const airborne = 1 - clamp01(sp);
  const dropY = (1 - sp) * -36;
  const scale = 1 + 0.04 * airborne;
  const rot = tiltDeg + boilTilt(frame, seed, 0.5);
  const dotCol = resolvePaperColor(dotTone);
  const bg = resolvePaperColor(paper);
  const dx = (width - 28) / cols;
  const dy = (height - 24) / rows;
  const maxR = Math.min(dx, dy) * 0.34;
  const activeCount = Math.round(cols * rows * p);

  const circles: React.ReactNode[] = [];
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (idx < activeCount) {
        const strength = 0.38 + 0.62 * (c / Math.max(1, cols - 1));
        circles.push(
          <circle
            key={idx}
            cx={(14 + (c + 0.5) * dx).toFixed(1)}
            cy={(12 + (r + 0.5) * dy).toFixed(1)}
            r={(maxR * strength).toFixed(1)}
            fill={dotCol}
          />
        );
      }
      idx++;
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        transform: `translateY(${dropY.toFixed(1)}px) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`,
        pointerEvents: 'none',
      }}
    >
      <svg width={width} height={height} style={{overflow: 'visible'}}>
        <g transform={`translate(${(6 + 14 * airborne).toFixed(1)}, ${(8 + 16 * airborne).toFixed(1)})`} opacity={0.22 + 0.06 * airborne}>
          <polygon points={poly} fill={COLLAGE_COLORS.espresso} />
        </g>
        <polygon points={poly} fill={bg} stroke={COLLAGE_COLORS.espresso} strokeWidth={2.5} />
        {circles}
      </svg>
    </div>
  );
};

type DeckledFaceProps = {
  width: number;
  height: number;
  seed: number;
  paper: string;
  shadow?: number;
};

const DeckledFace: React.FC<DeckledFaceProps> = ({width, height, seed, paper, shadow = 0}) => {
  const points = React.useMemo(() => buildTornPolygonPoints(width, height, seed), [width, height, seed]);
  const fibers = points.split(' ').map((point, i) => {
    const [x, y] = point.split(',').map(Number);
    const dx = x - width / 2;
    const dy = y - height / 2;
    const length = Math.hypot(dx, dy) || 1;
    const fray = 1.8 + (hashSeed(seed, 'fiber', i) % 24) / 10;
    return <line key={i} x1={x} y1={y + 1} x2={x + fray * dx / length} y2={y + 1 + fray * dy / length} />;
  });

  return (
    <svg aria-hidden="true" width={width} height={height} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      {shadow > 0 ? (
        <polygon points={points} fill={COLLAGE_COLORS.espresso} opacity={0.22}
          transform={`translate(${shadow * 0.8} ${shadow})`} style={{filter: `blur(${shadow * 0.26}px)`}} />
      ) : null}
      <polygon points={points} fill={COLLAGE_COLORS.newsprint} transform="translate(0 2.5)" />
      <g stroke={COLLAGE_COLORS.cream} strokeWidth={0.8} strokeLinecap="round" opacity={0.82}>{fibers}</g>
      <polygon points={points} fill={paper} stroke={COLLAGE_COLORS.espresso} strokeOpacity={0.24} strokeWidth={0.9} />
    </svg>
  );
};

export const PopUpFoldLayer: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  endFrame: number;
  angleDeg?: number;
  paper?: PaperToneKey | string;
  seed?: number;
  children: React.ReactNode;
}> = ({x, y, width, height, startFrame, endFrame, angleDeg = 64, paper = 'cream', seed = 0, children}) => {
  const {frame, fps} = useFilm();
  if (frame < startFrame) return null;

  const fold = easeOutCubic(seg(stepFrame(frame, 12, fps), startFrame, endFrame));
  const angle = Math.min(85, Math.max(0, angleDeg)) * fold;
  const radians = angle * Math.PI / 180;
  const elevation = Math.sin(radians) * height;
  const footprint = Math.cos(radians);

  return (
    <div style={{position: 'absolute', left: x, top: y, width, height, perspective: Math.max(width, height) * 3,
      perspectiveOrigin: '50% 100%', pointerEvents: 'none'}}>
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, backgroundColor: COLLAGE_COLORS.espresso, borderRadius: '3% 3% 0 0',
        transformOrigin: '50% 100%',
        transform: `translate(${(4 + elevation * 0.32).toFixed(2)}px, ${(5 + elevation * 0.1).toFixed(2)}px) scaleY(${footprint.toFixed(4)})`,
        filter: `blur(${(2 + elevation * 0.045).toFixed(2)}px)`, opacity: 0.25 - 0.1 * fold,
      }} />
      <div style={{position: 'absolute', inset: 0, transformOrigin: '50% 100%', transform: `rotateX(${-angle}deg)`}}>
        <DeckledFace width={width} height={height} seed={seed} paper={resolvePaperColor(paper)} />
        <div style={{position: 'relative', width, height}}>{children}</div>
        <div aria-hidden="true" style={{position: 'absolute', left: 2, right: 2, bottom: 0, height: 14,
          background: 'linear-gradient(to top, rgba(38, 31, 26, 0.24), transparent)'}} />
      </div>
    </div>
  );
};

type CutoutPlane = {paper?: PaperToneKey | string; children?: React.ReactNode};
const depthPaper = ['newsprint', 'ochre', 'cream'] as const;

export const CutoutDepthStack: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  cam: CameraState;
  planes: readonly [CutoutPlane, CutoutPlane, CutoutPlane];
  spacing?: number;
  seed?: number;
}> = ({x, y, width, height, cam, planes, spacing = 24, seed = 0}) => (
  <div style={{position: 'absolute', left: x, top: y, width, height, pointerEvents: 'none'}}>
    {planes.map(({paper, children}, i) => {
      const depth = (i - 1) * 0.1;
      const dx = i * spacing + depth * (x + width / 2 - cam.cx);
      const dy = -i * spacing * 0.7 + depth * (y + height / 2 - cam.cy);
      return (
        <div key={i} style={{position: 'absolute', inset: 0, transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`}}>
          <DeckledFace width={width} height={height} seed={hashSeed('cutout-depth', seed, i)}
            paper={resolvePaperColor(paper ?? depthPaper[i])} shadow={4 + i * 5} />
          <div style={{position: 'relative', width, height}}>{children}</div>
        </div>
      );
    })}
  </div>
);
