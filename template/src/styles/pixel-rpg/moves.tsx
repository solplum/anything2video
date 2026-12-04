import {clamp01, seg, stepFrame, useFilm, type ManifestBuilder} from '../../core';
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

export function PixelSpriteActor({grid, waypoints, endFrame}: {
  grid: TileGrid; waypoints: readonly SpriteWaypoint[]; endFrame?: number;
}) {
  const {frame} = useFilm();
  const first = waypoints[0];
  if (!first || frame < first.frame || (endFrame !== undefined && frame > endFrame)) return null;
  const nextIndex = waypoints.findIndex((point) => point.frame > frame);
  const from = waypoints[nextIndex < 0 ? waypoints.length - 1 : nextIndex - 1];
  const to = waypoints[nextIndex] ?? from;
  const moving = from.cell[0] !== to.cell[0] || from.cell[1] !== to.cell[1];
  const previous = waypoints[nextIndex < 0 ? waypoints.length - 2 : nextIndex - 2];
  const facingLeft = to.cell[0] === from.cell[0] ? from.cell[0] < (previous?.cell[0] ?? from.cell[0]) : to.cell[0] < from.cell[0];
  const [x0, y0] = tileOrigin(grid, from.cell);
  const [x1, y1] = tileOrigin(grid, to.cell);
  const elapsed = frame - from.frame;
  const sample = stepFrame(elapsed, WALK_FPS);
  const progress = seg(from.frame + sample, from.frame, to.frame);
  const pose = moving ? [1, 0, 2, 0][Math.floor(sample / 5) % 4] : 0;
  const idleBob = !moving ? (Math.floor(sample / 3) % 2) : 0;
  const pixel = grid.pixel ?? 6;
  const size = tileSize(grid);
  return (
    <svg aria-label="Pixel sprite" width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges"
      style={{position: 'absolute', left: snapPixel(x0 + (x1 - x0) * progress, pixel),
        top: snapPixel(y0 + (y1 - y0) * progress, pixel), imageRendering: 'pixelated'}}>
      <rect x={2} y={14} width={12} height={2} fill={PIXEL.shadow} opacity={0.52} />
      <g transform={facingLeft ? 'translate(16 0) scale(-1 1)' : undefined}>
        <g transform={idleBob ? `translate(0 ${idleBob})` : undefined}>
          {spriteTop.flatMap((row, y) => Array.from(row, (ch, x) =>
            spriteInk[ch] && <rect key={`t-${x},${y}`} {...{x, y}} width={1} height={1} fill={spriteInk[ch]} />))}
        </g>
        {legs[pose].flatMap((row, y) => Array.from(row, (ch, x) =>
          spriteInk[ch] && <rect key={`l-${x},${y}`} x={x} y={spriteTop.length + y} width={1} height={1} fill={spriteInk[ch]} />))}
      </g>
    </svg>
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
  const cue = cues[next < 0 ? cues.length - 1 : next - 1];
  if (!cue || (endFrame !== undefined && frame > endFrame)) return null;
  const active = Math.round(clamp01(cue.value) * segments);
  const flash = frame - cue.frame < 12 && Math.floor((frame - cue.frame) / 3) % 2 === 0;
  const color = flash && cue.effect === 'damage' ? PIXEL.parchment :
    flash && cue.effect === 'levelup' ? PIXEL.gold : PIXEL.hp;
  const barWidth = Math.floor(width / 4) * 4;
  const blocks = (barWidth - 16) / 4 - (segments - 1);
  if (!Number.isInteger(segments) || segments < 1 || !(blocks >= segments)) {
    throw new Error('HpStatBar requires room for its segments on the 4px grid');
  }
  return (
    <div role="meter" aria-valuemin={0} aria-valuemax={segments} aria-valuenow={active} aria-label={label}
      style={{position: 'absolute', left: snapPixel(x, 4), top: snapPixel(y, 4), width: barWidth, height: 40, boxSizing: 'border-box',
        background: PIXEL.shadow, border: `4px solid ${PIXEL.gold}`, padding: 4,
        display: 'flex', gap: 4, boxShadow: `4px 4px 0 ${PIXEL.shadow}`}}>
      {Array.from({length: segments}, (_, i) => <div key={i}
        style={{width: 4 * (Math.floor((i + 1) * blocks / segments) - Math.floor(i * blocks / segments)),
          background: i < active ? color : PIXEL.stoneDark,
          borderTop: `4px solid ${i < active ? 'rgba(255,255,255,0.25)' : PIXEL.panel}`}} />)}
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
    {[...cells.entries()].map(([key, {cell, state}]) => {
      const [left, top] = tileOrigin(grid, cell);
      const tint = pathTint[state];
      const dash = state === 'closed' ? '1 1' : undefined;
      const glyph = state === 'open' ? 'M 3 5 h 5 M 5.5 3 v 5' :
        state === 'closed' ? 'M 3 3 h 1 v 1 h 1 v 1 h 1 v 1 h 1 v 1 h 1 M 7 3 h -1 v 1 h -1 v 1 h -1 v 1 h -1 v 1' :
          'M 5.5 3 v 5 M 4.5 4 v 3 M 6.5 4 v 3 M 3.5 5 v 1 M 7.5 5 v 1';
      return (
        <svg key={key} aria-hidden width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges"
          style={{position: 'absolute', left, top, imageRendering: 'pixelated'}}>
          <rect x={1.5} y={1.5} width={13} height={13} stroke={tint} strokeDasharray={dash}
            fill={tint} fillOpacity={state === 'path' ? 0.32 : 0.16} />
          <path d={glyph} stroke={tint} fill="none" />
        </svg>
      );
    })}
  </>;
}

export function emitPathfinderEvents(manifest: ManifestBuilder, cues: readonly PathfinderCue[], endFrame = Infinity) {
  const start = cues.find(({state, frame}) => state === 'path' && frame <= endFrame);
  if (start) manifest.event({type: 'chip_confirm', frame: start.frame, gain: 0.46});
}
