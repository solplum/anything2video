import {useId, type ReactNode} from 'react';
import {stepFrame, useFilm} from '../../core';
import {PIXEL} from './palette';

export type PixelScale = 4 | 6;
export type TileCell = readonly [column: number, row: number];
export interface TileGrid {x: number; y: number; pixel?: PixelScale}

export const tileSize = (grid: TileGrid) => 16 * (grid.pixel ?? 6);
export const snapPixel = (position: number, pixel: PixelScale) => Math.round(position / pixel) * pixel;
export function tileOrigin(grid: TileGrid, [column, row]: TileCell): [number, number] {
  const pixel = grid.pixel ?? 6;
  const size = tileSize(grid);
  return [snapPixel(grid.x, pixel) + column * size, snapPixel(grid.y, pixel) + row * size];
}

type Tile = '.' | '#' | '~' | '=' | 'T' | '*';
const swatches = {
  g: PIXEL.grass, d: PIXEL.grassDark, l: PIXEL.grassLight, v: PIXEL.leaf,
  s: PIXEL.stone, b: PIXEL.stoneDark, h: PIXEL.stoneLight,
  w: PIXEL.water, a: PIXEL.waterLight, n: PIXEL.bank,
  p: PIXEL.path, o: PIXEL.pathLight, j: PIXEL.pathDark, k: '#543b33', f: PIXEL.gold,
};
type Mark = readonly [number, number, number, number, keyof typeof swatches];
const grass: readonly Mark[] = [
  [2, 3, 2, 1, 'l'], [3, 2, 1, 1, 'l'], [11, 5, 2, 1, 'd'], [12, 4, 1, 1, 'd'],
  [6, 12, 2, 1, 'd'], [7, 11, 1, 1, 'l'], [14, 13, 1, 1, 'l'],
];
const art: Record<Tile, {base: keyof typeof swatches; marks: readonly Mark[]}> = {
  '.': {base: 'g', marks: grass},
  '#': {base: 'b', marks: [[0, 0, 16, 11, 's'], [1, 0, 14, 1, 'h'], [2, 3, 5, 1, 'h'], [8, 5, 8, 1, 'b'],
    [7, 0, 1, 6, 'b'], [4, 6, 1, 5, 'b'], [0, 11, 16, 1, 'h'], [0, 13, 16, 1, 's'], [10, 12, 1, 4, 's']]},
  '~': {base: 'w', marks: [[0, 0, 16, 1, 'n'], [0, 15, 16, 1, 'n'], [2, 11, 4, 1, 'n'], [11, 4, 3, 1, 'n']]},
  '=': {base: 'p', marks: [[0, 0, 16, 2, 'o'], [0, 14, 16, 2, 'j'], [3, 5, 2, 1, 'o'], [9, 10, 4, 1, 'o'],
    [13, 5, 1, 1, 'j'], [1, 11, 2, 1, 'j'], [6, 7, 1, 1, 'j']]},
  T: {base: 'g', marks: [...grass, [3, 12, 11, 2, 'd'], [7, 8, 3, 5, 'k'], [3, 3, 10, 6, 'd'],
    [5, 1, 6, 9, 'd'], [4, 3, 8, 4, 'l'], [6, 2, 4, 1, 'v'], [4, 5, 3, 1, 'v'], [10, 6, 2, 1, 'v']]},
  '*': {base: 'g', marks: [...grass, [5, 7, 1, 4, 'd'], [10, 7, 1, 3, 'd'], [4, 6, 3, 1, 'f'], [10, 6, 2, 1, 'f']]},
};

export function PixelTileStage({grid, map, children}: {grid: TileGrid; map: readonly string[]; children?: ReactNode}) {
  const {frame} = useFilm();
  const id = useId();
  const [left, top] = tileOrigin(grid, [0, 0]);
  const size = tileSize(grid);
  const columns = map[0]?.length ?? 0;
  if (!columns || map.some((row) => row.length !== columns || /[^.#~=T*]/.test(row))) {
    throw new Error('PixelTileStage requires a rectangular map using . # ~ = T *');
  }
  const shimmer = Math.floor(stepFrame(frame - 1, 4) / 7.5) % 4;
  return (
    <div style={{position: 'absolute', inset: 0, background: PIXEL.dungeon, overflow: 'hidden', imageRendering: 'pixelated'}}>
      <svg aria-hidden width={columns * size} height={map.length * size} viewBox={`0 0 ${columns * 16} ${map.length * 16}`}
        style={{position: 'absolute', left, top, boxShadow: `0 0 0 4px ${PIXEL.stone}, 0 0 0 12px ${PIXEL.shadow}`}}
        shapeRendering="crispEdges">
        <defs>
          {Object.entries(art).map(([tile, {base, marks}]) => (
            <g id={`${id}-${base}-${tile === 'T' ? 'tree' : tile === '*' ? 'flowers' : 'tile'}`} key={tile}>
              <rect width={16} height={16} fill={swatches[base]} />
              {marks.map(([x, y, width, height, color], i) =>
                <rect key={i} {...{x, y, width, height}} fill={swatches[color]} />)}
            </g>
          ))}
        </defs>
        {map.map((row, y) => Array.from(row, (letter, x) => {
          const tile = letter as Tile;
          const phase = (shimmer + x + y * 3) % 4;
          const variant = tile === 'T' ? 'tree' : tile === '*' ? 'flowers' : 'tile';
          const hasTorch = tile === '#' && ((x * 7 + y * 13) % 5 === 0);
          return (
            <g key={`${x},${y}`} transform={`translate(${x * 16} ${y * 16})`}>
              <use href={`#${id}-${art[tile].base}-${variant}`} />
              {tile === '~' && <>
                <rect x={2 + phase} y={5} width={4} height={1} fill={PIXEL.waterLight} />
                <rect x={10 - phase} y={9} width={5} height={1} fill={PIXEL.mana} opacity={0.55} />
              </>}
              {tile === '.' && (x + y) % 3 === 0 && (
                <rect x={[3, 8, 11, 5][phase]} y={[5, 9, 6, 11][phase]} width={2} height={1} fill={PIXEL.grassLight} />
              )}
              {tile === 'T' && (
                <rect x={5 + (phase % 3) * 2} y={3 + (phase < 2 ? 0 : 1)} width={2} height={1} fill={PIXEL.leaf} />
              )}
              {tile === '*' && (
                <>
                  <rect x={4 + (phase < 2 ? 0 : 1)} y={6} width={2} height={1} fill={phase < 2 ? '#fff5b8' : PIXEL.gold} />
                  <rect x={10} y={6 - (phase < 2 ? 1 : 0)} width={2} height={1} fill={phase >= 2 ? '#fff5b8' : PIXEL.gold} />
                </>
              )}
              {hasTorch && (
                <>
                  <rect x={phase < 2 ? 6 : 5} y={phase < 2 ? 3 : 2} width={phase < 2 ? 4 : 6} height={phase < 2 ? 4 : 5} fill={PIXEL.gold} opacity={0.14 + phase * 0.07} />
                  <rect x={7} y={5} width={2} height={3} fill="#78421e" />
                  <rect x={7} y={phase === 1 || phase === 2 ? 3 : 4} width={2} height={phase === 1 || phase === 2 ? 2 : 1} fill="#ff7b24" />
                  <rect x={7 + (phase < 2 ? 0 : 1)} y={phase === 2 ? 2 : 3} width={1} height={1} fill="#fff3b0" />
                </>
              )}
            </g>
          );
        }))}
      </svg>
      {children}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 58%, rgba(6, 5, 10, 0.42) 100%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}
