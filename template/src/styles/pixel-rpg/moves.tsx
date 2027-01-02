import {
  EASE,
  clamp01,
  pixelSnap,
  pixelSquashBox,
  seg,
  actionAt,
  springImpulse,
  stepFrame,
  useFilm,
  wavefrontCascade,
  type ManifestBuilder,
} from '../../core';
import {PIXEL} from './palette';
import {snapPixel, tileOrigin, tileSize, type TileCell, type TileGrid} from './stage';

const spriteTop = [
  '.....oooooo.....', '....oYYYYYYo....', '...oYYYYYYYYo...', '...oYYyyyYYYo...',
  '..oYYYYYYYYYYo..', '..oooooooooooo..', '...ossSssSso....', '...ossssssso....',
  '....ossssso.....', '...oocgcco......', '..ooccccggco....', '..oboccccgocoo..',
  '..o.ooggo.oobbo.',
];
const legs = [
  ['....obbboobboo..', '....obbo..obbo..', '....oooo..oooo..'],
  ['...oobboobbo....', '..obbbo.obbbo...', '..ooooo.ooooo...'],
  ['.....obboobbo...', '.....obbo.obbbo.', '.....oooo.ooooo.'],
];
const spriteInk: Record<string, string> = {
  o: PIXEL.shadow, Y: PIXEL.gold, y: '#bd813c', s: '#fdc59d',
  S: '#4c3442', c: PIXEL.mana, g: '#248d9d', b: '#65548b',
};

export interface SpriteWaypoint {cell: TileCell; frame: number}
const WALK_FPS = 6;

export function evalHitstopTime(
  frame: number,
  hitFrames: readonly number[],
  holdFrames: number,
  catchupFrames = 8,
): {actorFrame: number; inHitstop: boolean; hitAge: number; activeHitAt: number} {
  if (!hitFrames.length || holdFrames <= 0) {
    return {actorFrame: frame, inHitstop: false, hitAge: 0, activeHitAt: -Infinity};
  }
  const sorted = [...hitFrames].sort((a, b) => a - b);
  let holdStart = -Infinity;
  let holdEnd = -Infinity;
  let catchupEnd = -Infinity;
  let heldActor = -Infinity;

  for (const at of sorted) {
    if (frame < at) break;
    let actorAtAt: number;
    if (at < holdEnd) {
      actorAtAt = heldActor;
    } else if (at < catchupEnd) {
      const u = catchupFrames > 0 ? (at - holdEnd) / catchupFrames : 1;
      actorAtAt = heldActor + u * (catchupEnd - heldActor);
    } else {
      actorAtAt = at;
    }
    holdStart = at;
    holdEnd = at + holdFrames;
    catchupEnd = holdEnd + Math.max(0, catchupFrames);
    heldActor = actorAtAt;
  }

  if (frame < holdEnd) {
    return {actorFrame: heldActor, inHitstop: true, hitAge: frame - holdStart, activeHitAt: holdStart};
  }
  if (frame < catchupEnd && catchupFrames > 0) {
    const u = (frame - holdEnd) / catchupFrames;
    return {
      actorFrame: heldActor + u * (catchupEnd - heldActor),
      inHitstop: false,
      hitAge: 0,
      activeHitAt: holdStart,
    };
  }
  return {actorFrame: frame, inHitstop: false, hitAge: 0, activeHitAt: holdStart};
}

function evalSpriteKinematics(sampleFrame: number, grid: TileGrid, waypoints: readonly SpriteWaypoint[]) {
  const first = waypoints[0];
  if (!first || sampleFrame < first.frame) {
    const [fx, fy] = first ? tileOrigin(grid, first.cell) : [0, 0];
    return {
      left: fx,
      top: fy,
      facingLeft: false,
      pose: 0,
      idleBob: 0,
      sx: 1,
      sy: 1,
      moving: false,
      showDust: false,
    };
  }
  const nextIndex = waypoints.findIndex((point) => point.frame > sampleFrame);
  const from = waypoints[nextIndex < 0 ? waypoints.length - 1 : nextIndex - 1];
  const to = waypoints[nextIndex] ?? from;
  const moving = from.cell[0] !== to.cell[0] || from.cell[1] !== to.cell[1];
  const previous = waypoints[nextIndex < 0 ? waypoints.length - 2 : nextIndex - 2];
  const facingLeft =
    to.cell[0] === from.cell[0]
      ? from.cell[0] < (previous?.cell[0] ?? from.cell[0])
      : to.cell[0] < from.cell[0];
  const [x0, y0] = tileOrigin(grid, from.cell);
  const [x1, y1] = tileOrigin(grid, to.cell);
  const pixel = grid.pixel ?? 6;
  const elapsed = sampleFrame - from.frame;
  const sample = stepFrame(elapsed, WALK_FPS);

  let moveP = seg(sampleFrame, from.frame, to.frame);
  let hopLiftPx = 0;
  let sx = 1;
  let sy = 1;
  let showDust = false;

  if (moving) {
    const raw = moveP;
    if (raw < 0.18) {
      moveP = 0;
      const crouch = Math.sin((raw / 0.18) * Math.PI);
      sx = 1 + crouch * 0.12;
      sy = 1 - crouch * 0.12;
      showDust = raw > 0.08;
    } else if (raw < 0.82) {
      const airU = (raw - 0.18) / 0.64;
      moveP = EASE.emphasizedDecel(airU);
      const arc = Math.sin(airU * Math.PI);
      hopLiftPx = -pixelSnap(arc * 2.2 * pixel, pixel);
      sx = 1 - arc * 0.07;
      sy = 1 + arc * 0.1;
    } else {
      moveP = 1;
      const landU = (raw - 0.82) / 0.18;
      const squash = Math.sin(landU * Math.PI);
      sx = 1 + squash * 0.14;
      sy = 1 - squash * 0.14;
      showDust = landU < 0.8;
    }
  }

  const pose = moving ? [1, 0, 2, 0][Math.floor(sample / 5) % 4] : 0;
  const idleBob = !moving ? Math.floor(sample / 3) % 2 : 0;

  return {
    left: pixelSnap(x0 + (x1 - x0) * moveP, pixel),
    top: pixelSnap(y0 + (y1 - y0) * moveP + hopLiftPx, pixel),
    facingLeft,
    pose,
    idleBob,
    sx,
    sy,
    moving,
    showDust,
  };
}

export function PixelSpriteActor({
  grid,
  waypoints,
  endFrame,
  hitFrames = [],
  hitHoldFrames = 4,
}: {
  grid: TileGrid;
  waypoints: readonly SpriteWaypoint[];
  endFrame?: number;
  hitFrames?: readonly number[];
  hitHoldFrames?: number;
}) {
  const {frame} = useFilm();
  const first = waypoints[0];
  if (!first || frame < first.frame || (endFrame !== undefined && frame > endFrame)) return null;

  const pixel = grid.pixel ?? 6;
  const size = tileSize(grid);
  const {actorFrame, inHitstop, hitAge, activeHitAt} = evalHitstopTime(frame, hitFrames, hitHoldFrames);
  const cur = evalSpriteKinematics(actorFrame, grid, waypoints);
  const hitOrigin = Number.isFinite(activeHitAt) ? evalSpriteKinematics(activeHitAt, grid, waypoints) : cur;

  const postHit = frame - (activeHitAt + hitHoldFrames);
  const knockDir = hitOrigin.facingLeft ? 1 : -1;
  let knockbackX = 0;
  let knockbackArcY = 0;
  if (Number.isFinite(activeHitAt) && postHit >= 0 && postHit < 14) {
    // Hold the collision pose first, then release it in whole sprite pixels.
    const rebound = actionAt(postHit,3,'strike',{drive:4,prep:0,settle:10});
    const land = actionAt(postHit,13,'gravity',{drive:10});
    const rec = rebound.progress*(1-land.progress);
    knockbackX = knockDir * pixelSnap(rec * 3.5 * pixel, pixel);
    knockbackArcY = -pixelSnap(4*seg(postHit,0,11)*(1-seg(postHit,0,11))*2.5*pixel,pixel);
  }

  const vibX = inHitstop ? (hitAge % 2 === 0 ? pixel : -pixel) : 0;
  const hitFlash = inHitstop && hitAge % 2 === 0;
  const squash = pixelSquashBox(size, inHitstop ? 1.14 : cur.sx, inHitstop ? 0.86 : cur.sy, pixel);
  const showSparks = Number.isFinite(activeHitAt) && frame >= activeHitAt && frame < activeHitAt + 11;

  return (
    <>
      {cur.showDust && (
        <svg
          aria-hidden
          width={size}
          height={size}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          style={{
            position: 'absolute',
            left: cur.left + (cur.facingLeft ? pixel * 2 : -pixel * 2),
            top: cur.top + pixel,
            imageRendering: 'pixelated',
            pointerEvents: 'none',
          }}
        >
          <rect x={1} y={13} width={2} height={2} fill={PIXEL.parchment} opacity={0.85} />
          <rect x={4} y={12} width={1} height={1} fill={PIXEL.stoneLight} opacity={0.75} />
        </svg>
      )}
      <svg
        aria-label="Pixel sprite"
        width={squash.w}
        height={squash.h}
        viewBox="0 0 16 16"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        style={{
          position: 'absolute',
          left: cur.left + squash.dx + knockbackX + vibX,
          top: cur.top + squash.dy + knockbackArcY,
          imageRendering: 'pixelated',
        }}
      >
        <rect x={2} y={14} width={12} height={2} fill={PIXEL.shadow} opacity={0.52} />
        <g transform={cur.facingLeft ? 'translate(16 0) scale(-1 1)' : undefined}>
          <g transform={cur.idleBob ? `translate(0 ${cur.idleBob})` : undefined}>
            {spriteTop.flatMap((row, y) =>
              Array.from(row, (ch, x) =>
                spriteInk[ch] ? (
                  <rect
                    key={`t-${x},${y}`}
                    x={x}
                    y={y}
                    width={1}
                    height={1}
                    fill={hitFlash ? PIXEL.parchment : spriteInk[ch]}
                  />
                ) : null,
              ),
            )}
          </g>
          {legs[cur.pose].flatMap((row, y) =>
            Array.from(row, (ch, x) =>
              spriteInk[ch] ? (
                <rect
                  key={`l-${x},${y}`}
                  x={x}
                  y={spriteTop.length + y}
                  width={1}
                  height={1}
                  fill={hitFlash ? PIXEL.parchment : spriteInk[ch]}
                />
              ) : null,
            ),
          )}
        </g>
      </svg>
      {showSparks && (() => {
        const age = frame - activeHitAt;
        const spread = Math.min(4, Math.floor(age / 2));
        return (
          <svg
            aria-hidden
            width={size * 2}
            height={size * 2}
            viewBox="0 0 32 32"
            shapeRendering="crispEdges"
            style={{
              position: 'absolute',
              left: hitOrigin.left + (hitOrigin.facingLeft ? -pixelSnap(size * 0.6, pixel) : pixelSnap(size * 0.4, pixel)),
              top: hitOrigin.top - pixelSnap(size * 0.35, pixel),
              imageRendering: 'pixelated',
              pointerEvents: 'none',
            }}
          >
            <rect x={14 - spread * 2} y={14 - spread} width={2} height={2} fill={PIXEL.parchment} />
            <rect x={16 + spread} y={12 - spread * 2} width={2} height={2} fill={PIXEL.gold} />
            <rect x={14 - spread} y={18 + spread} width={2} height={2} fill={PIXEL.hp} />
            <rect x={17 + spread * 2} y={17 + spread} width={2} height={2} fill={PIXEL.parchment} />
          </svg>
        );
      })()}
    </>
  );
}

export function emitPixelWalkEvents(manifest: ManifestBuilder, waypoints: readonly SpriteWaypoint[], endFrame = Infinity) {
  for (const [i, from] of waypoints.entries()) {
    const to = waypoints[i + 1];
    if (!to || (to.cell[0] === from.cell[0] && to.cell[1] === from.cell[1])) continue;
    for (let frame = from.frame; frame < to.frame && frame <= endFrame; frame += 10) {
      manifest.event({type: 'chip_step', frame, gain: 0.24});
    }
  }
}

export interface HpCue {frame: number; value: number; effect?: 'damage' | 'levelup'}

export function HpStatBar({x, y, width = 288, segments = 8, cues, endFrame, label = 'HP'}: {
  x: number; y: number; width?: number; segments?: number; cues: readonly HpCue[]; endFrame?: number; label?: string;
}) {
  const {frame} = useFilm();
  const next = cues.findIndex((entry) => entry.frame > frame);
  const idx = next < 0 ? cues.length - 1 : next - 1;
  const cue = cues[idx];
  if (!cue || (endFrame !== undefined && frame > endFrame)) return null;
  const prevCue = idx > 0 ? cues[idx - 1] : undefined;
  const active = Math.round(clamp01(cue.value) * segments);
  const prevActive = prevCue ? Math.round(clamp01(prevCue.value) * segments) : active;
  const age = frame - cue.frame;
  const flash = age < 12 && Math.floor(age / 3) % 2 === 0;
  const isDamage = cue.effect === 'damage';
  const color = flash && isDamage ? PIXEL.parchment :
    flash && cue.effect === 'levelup' ? PIXEL.gold : PIXEL.hp;
  const trailFrac = isDamage ? clamp01(1 - seg(frame, cue.frame + 4, cue.frame + 18)) : 0;
  const shakeX = isDamage && age < 12
    ? snapPixel(springImpulse(frame, cue.frame - 1, {amp: 8, f: 5.5, zeta: 0.35}), 4)
    : 0;
  const barWidth = Math.floor(width / 4) * 4;
  const blocks = (barWidth - 16) / 4 - (segments - 1);
  if (!Number.isInteger(segments) || segments < 1 || !(blocks >= segments)) {
    throw new Error('HpStatBar requires room for its segments on the 4px grid');
  }
  return (
    <div role="meter" aria-valuemin={0} aria-valuemax={segments} aria-valuenow={active} aria-label={label}
      style={{position: 'absolute', left: snapPixel(x + shakeX, 4), top: snapPixel(y, 4), width: barWidth, height: 40, boxSizing: 'border-box',
        background: PIXEL.shadow, border: `4px solid ${flash && isDamage ? PIXEL.hp : PIXEL.gold}`, padding: 4,
        display: 'flex', gap: 4, boxShadow: `4px 4px 0 ${PIXEL.shadow}`}}>
      {Array.from({length: segments}, (_, i) => {
        const isLostTrail = isDamage && i >= active && i < prevActive && trailFrac > 0.05;
        const bg = i < active ? color : isLostTrail ? PIXEL.parchment : PIXEL.stoneDark;
        const topBorder = i < active || isLostTrail ? 'rgba(255,255,255,0.28)' : PIXEL.panel;
        return (
          <div key={i}
            style={{width: 4 * (Math.floor((i + 1) * blocks / segments) - Math.floor(i * blocks / segments)),
              background: bg,
              borderTop: `4px solid ${topBorder}`}} />
        );
      })}
    </div>
  );
}

export function emitHpStatEvents(manifest: ManifestBuilder, cues: readonly HpCue[], endFrame = Infinity) {
  for (const {frame, effect} of cues) {
    if (effect && frame <= endFrame) manifest.event({type: effect === 'damage' ? 'chip_damage' : 'chip_levelup', frame, gain: 0.42});
  }
}

export interface PathfinderCue {frame: number; cell: TileCell; state: 'open' | 'closed' | 'path'}
const pathTint = {open: PIXEL.mana, closed: '#9d8fca', path: PIXEL.gold};

export function TilePathfinderOverlay({grid, cues, endFrame}: {grid: TileGrid; cues: readonly PathfinderCue[]; endFrame?: number}) {
  const {frame} = useFilm();
  if (endFrame !== undefined && frame > endFrame) return null;
  const cells = new Map<string, PathfinderCue>();
  for (const cue of cues) if (cue.frame <= frame) cells.set(cue.cell.join(','), cue);
  const size = tileSize(grid);
  return <>
    {[...cells.entries()].map(([key, {cell, state, frame: cueFrame}]) => {
      const [left, top] = tileOrigin(grid, cell);
      const tint = pathTint[state];
      const wave = wavefrontCascade(frame, 0, {
        startFrame: cueFrame,
        settleFrames: state === 'path' ? 6 : 7,
        ease: state === 'closed' ? EASE.standard : EASE.emphasizedDecel,
      });
      const flashPop = wave.impulse;
      const strokeColor = flashPop > 0.45 ? PIXEL.parchment : tint;
      const fillAlpha =
        state === 'path'
          ? 0.24 + wave.progress * 0.22 + flashPop * 0.25
          : state === 'closed'
            ? 0.16 + flashPop * 0.18
            : 0.14 + flashPop * 0.28;
      const innerBox = Math.max(2, Math.min(7, Math.round(3 + (1 - wave.progress) * 4)));
      const innerSize = 16 - innerBox * 2;
      const glyph = state === 'open' ? 'M 3 5 h 5 M 5.5 3 v 5' :
        state === 'closed' ? 'M 3 3 h 1 v 1 h 1 v 1 h 1 v 1 h 1 v 1 h 1 M 7 3 h -1 v 1 h -1 v 1 h -1 v 1 h -1 v 1' :
          'M 5.5 3 v 5 M 4.5 4 v 3 M 6.5 4 v 3 M 3.5 5 v 1 M 7.5 5 v 1';
      return (
        <svg key={key} aria-hidden width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges"
          style={{position: 'absolute', left, top, imageRendering: 'pixelated'}}>
          <rect x={1} y={1} width={14} height={14} fill={tint} fillOpacity={clamp01(fillAlpha)} />
          <path
            d="M 1 4 V 1 H 4 M 12 1 H 15 V 4 M 1 12 V 15 H 4 M 12 15 H 15 V 12"
            stroke={strokeColor}
            strokeWidth={1.6}
            fill="none"
          />
          {state !== 'path' && innerSize > 0 && (
            <rect
              x={innerBox}
              y={innerBox}
              width={innerSize}
              height={innerSize}
              fill="none"
              stroke={flashPop > 0.3 ? PIXEL.parchment : tint}
              strokeWidth={1}
              opacity={0.72}
            />
          )}
          {state === 'path' && (
            <path
              d="M 5 8 L 8 5 L 11 8 L 8 11 Z"
              fill={flashPop > 0.3 ? PIXEL.parchment : PIXEL.gold}
              opacity={0.85}
            />
          )}
          <path d={glyph} stroke={strokeColor} fill="none" />
        </svg>
      );
    })}
  </>;
}

export function emitPathfinderEvents(manifest: ManifestBuilder, cues: readonly PathfinderCue[], endFrame = Infinity) {
  const start = cues.find(({state, frame}) => state === 'path' && frame <= endFrame);
  if (start) manifest.event({type: 'chip_confirm', frame: start.frame, gain: 0.46});
}
