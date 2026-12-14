import {staticFile} from 'remotion';
// Unmodified glyphs from hersheytext 2.0.0 (LICENSE-THIRDPARTY/MIT-hersheytext.txt).
import hersheyRaw from './data/hersheytext.min.json';
import {isHanzi} from './hanzi';
export {isHanzi} from './hanzi';
import {emptyBounds, hanziInkBounds, include, type Bounds} from './strokeBounds';
import type {HanziCharData} from './types';

interface HersheyRawGlyph {
  d: string;
  o: number;
}

interface HersheyRawFont {
  name: string;
  chars: Array<HersheyRawGlyph | undefined>;
}

const HERSHEY_FONTS = hersheyRaw as Record<string, HersheyRawFont>;

export function collectHanziFromStrings(texts: Iterable<string | undefined | null>): string[] {
  const seen = new Set<string>();
  for (const text of texts) {
    if (!text) continue;
    for (const ch of text) {
      if (isHanzi(ch)) seen.add(ch);
    }
  }
  return [...seen];
}

export type HanziLoader = (ch: string) => Promise<HanziCharData>;

const rawGlyphs = new WeakMap<HanziLoader | typeof fetch, Map<string, Promise<HanziCharData>>>();

function validateGlyph(char: string, data: HanziCharData) {
  if (
    !Array.isArray(data?.strokes) ||
    !data.strokes.length ||
    !Array.isArray(data.medians) ||
    data.strokes.length !== data.medians.length
  )
    throw new Error(`Invalid stroke/median count for "${char}"`);
  for (let i = 0; i < data.strokes.length; i++) {
    const median = data.medians[i];
    if (
      typeof data.strokes[i] !== 'string' ||
      !data.strokes[i].trim() ||
      !Array.isArray(median) ||
      median.length < 2 ||
      !Array.from(median).every((p) => Array.isArray(p) && p.length === 2 && Array.from(p).every(Number.isFinite)) ||
      !median.some(([x, y]) => x !== median[0][0] || y !== median[0][1])
    )
      throw new Error(`Invalid stroke ${i} for "${char}"`);
  }
}

async function fetchGlyph(ch: string, url: string): Promise<HanziCharData> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Missing hanzi-writer-data for "${ch}" (${res.status} at ${url})`);
  }
  return res.json();
}

async function loadGlyph(ch: string, loader?: HanziLoader): Promise<HanziCharData> {
  const source = loader ?? globalThis.fetch;
  if (!source) {
    throw new Error(`No fetch() available in this runtime; pass a custom loader to loadHanziChars() for "${ch}"`);
  }
  let cache = rawGlyphs.get(source);
  if (!cache) rawGlyphs.set(source, cache = new Map());
  const key = loader ? ch : staticFile(`hanzi/${ch}.json`);
  const cached = cache.get(key);
  if (cached) return cached;

  const pending = (loader ? loader(ch) : fetchGlyph(ch, key)).then((data) => {
    validateGlyph(ch, data);
    return data;
  });
  cache.set(key, pending);
  try {
    return await pending;
  } catch (error) {
    cache.delete(key);
    throw error;
  }
}

export async function loadHanziChars(
  chars: Iterable<string>,
  loader?: HanziLoader
): Promise<Record<string, HanziCharData>> {
  const unique = [...new Set(chars)].filter(isHanzi);
  return Object.fromEntries(await Promise.all(unique.map(async (ch) => [ch, await loadGlyph(ch, loader)] as const)));
}

export interface PreparedHanziStroke {
  outlinePath: string;
  medianPath: string;
  medianPoints: [number, number][];
  medianLength: number;
  /** Suggested width profile [start, mid, end] in 1024-unit space */
  widthProfile: [number, number, number];
}

export interface PreparedHanziGlyph {
  char: string;
  strokes: PreparedHanziStroke[];
  inkBounds: Bounds;
  totalLength: number;
}

const PREPARED_HANZI_MEMO = new WeakMap<HanziCharData, Map<string, PreparedHanziGlyph>>();

function medianPointsToPath(pts: [number, number][]): {path: string; length: number} {
  const parts: string[] = [];
  let len = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    parts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    if (i > 0) {
      len += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
    }
  }
  return {path: parts.join(' '), length: len};
}

function inferWidthProfile(pts: [number, number][]): [number, number, number] {
  const [x0, y0] = pts[0];
  const [x1, y1] = pts[pts.length - 1];
  const dx = x1 - x0;
  const dy = y1 - y0; // in hanzi-writer raw coords, y increases UPWARD
  // Na (down-right): widens at foot
  if (dx > 120 && dy < -120) return [95, 110, 165];
  // Pie (down-left): tapers at tip
  if (dx < -100 && dy < -120) return [130, 105, 62];
  // Ti (up-right): tapers at tip
  if (dx > 80 && dy > 60) return [132, 96, 65];
  // Dot: heavier body
  if (Math.hypot(dx, dy) < 160) return [95, 130, 125];
  // Standard heng / shu / zhe: pressed start & end, lighter middle
  return [130, 96, 124];
}

export function prepareHanziGlyph(char: string, data: HanziCharData): PreparedHanziGlyph {
  let cache = PREPARED_HANZI_MEMO.get(data);
  const hit = cache?.get(char);
  if (hit) return hit;

  validateGlyph(char, data);
  const strokes: PreparedHanziStroke[] = data.strokes.map((outlinePath, idx) => {
    const rawPts = data.medians[idx];
    const {path, length} = medianPointsToPath(rawPts);
    return {
      outlinePath,
      medianPath: path,
      medianPoints: rawPts,
      medianLength: length,
      widthProfile: inferWidthProfile(rawPts),
    };
  });

  const totalLength = strokes.reduce((acc, s) => acc + s.medianLength, 0);
  const prepared = {char, strokes, totalLength, inkBounds: hanziInkBounds(data.strokes)};
  if (!cache) PREPARED_HANZI_MEMO.set(data, cache = new Map());
  cache.set(char, prepared);
  return prepared;
}

export type HersheyFontName = 'futural' | 'scriptc' | 'scripts' | 'timesr';

export interface PreparedSingleLineGlyph {
  char: string;
  /** Paths normalized into 1024×1024 y-down box (baseline ~880, cap height ~700) */
  inkBounds: Bounds;
  paths: string[];
  lengths: number[];
  totalLength: number;
  advance: number;
}

const HERSHEY_MEMO = new Map<string, PreparedSingleLineGlyph>();

// Curve lengths integrate the Bezier speed or circular sweep plus its closing chord.
// Bounds include the curve extrema; M/L-only glyphs are measured from their vertices below.
const FALLBACK_PUNCT: Record<string, {d: string; advance: number; lengths?: number[]; bounds?: Bounds}> = {
  ' ': {d: '', advance: 340},
  '\u3000': {d: '', advance: 1024},
  '，': {d: 'M 260,820 Q 290,890 220,960', advance: 520, lengths: [155.73619760793], bounds: [220, 820, 269, 960]},
  '。': {d: 'M 240,800 A 60,60 0 1,1 239,800 Z', advance: 520, lengths: [376.99110685634], bounds: [179.5, 800, 299.5, 919.9979166305]},
  '、': {d: 'M 190,770 L 310,900', advance: 520},
  '：': {d: 'M 250,470 L 250,515 M 250,790 L 250,835', advance: 520},
  '；': {d: 'M 250,470 L 250,515 M 250,790 Q 270,870 210,940', advance: 520, lengths: [45, 161.85808402008], bounds: [210, 470, 255, 940]},
  '！': {d: 'M 250,180 L 250,690 M 250,800 L 250,845', advance: 520},
  '？': {d: 'M 140,300 Q 260,150 380,290 Q 380,430 250,520 L 250,680 M 250,800 L 250,845', advance: 560, lengths: [725.53189954383, 45], bounds: [140, 222.41379310345, 380, 845]},
  '·': {d: 'M 240,510 L 260,510', advance: 480},
  '—': {d: 'M 60,530 L 960,530', advance: 1024},
  '→': {d: 'M 100,530 L 890,530 M 690,350 L 890,530 L 690,710', advance: 1024},
  '←': {d: 'M 900,530 L 110,530 M 310,350 L 110,530 L 310,710', advance: 1024},
  '✓': {d: 'M 160,560 L 410,810 L 860,240', advance: 1024},
  '×': {d: 'M 200,260 L 820,820 M 820,260 L 200,820', advance: 1024},
  '÷': {d: 'M 160,540 L 860,540 M 510,280 L 510,320 M 510,760 L 510,800', advance: 1024},
  '∞': {
    d: 'M 512,540 C 390,340 160,340 160,540 C 160,740 390,740 512,540 C 634,340 864,340 864,540 C 864,740 634,740 512,540', advance: 1024, lengths: [2013.1106169997], bounds: [160, 390, 864, 690],
  },
  '≠': {d: 'M 160,420 L 860,420 M 160,640 L 860,640 M 660,240 L 360,820', advance: 1024},
  '≈': {d: 'M 160,430 Q 335,330 510,430 Q 685,530 860,430 M 160,650 Q 335,550 510,650 Q 685,750 860,650', advance: 1024, lengths: [736.41776846381, 736.41776846381], bounds: [160, 380, 860, 700]},
  '≤': {d: 'M 800,260 L 220,470 L 800,660 M 220,790 L 800,790', advance: 1024},
  '≥': {d: 'M 220,260 L 800,470 L 220,660 M 220,790 L 800,790', advance: 1024},
  '°': {d: 'M 240,210 A 70,70 0 1,1 239,210 Z', advance: 480, lengths: [439.82296299897], bounds: [169.5, 210, 309.5, 349.99821426294]},
  '（': {d: 'M 380,150 Q 170,520 380,910', advance: 540, lengths: [797.09291101163], bounds: [275, 150, 380, 910]},
  '）': {d: 'M 160,150 Q 370,520 160,910', advance: 540, lengths: [797.09291101163], bounds: [160, 150, 265, 910]},
  '「': {d: 'M 420,170 L 200,170 L 200,560', advance: 560},
  '」': {d: 'M 340,500 L 340,890 L 120,890', advance: 560},
  '《': {d: 'M 440,220 L 180,530 L 440,840 M 620,220 L 360,530 L 620,840', advance: 760},
  '》': {d: 'M 140,220 L 400,530 L 140,840 M 320,220 L 580,530 L 320,840', advance: 760},
  '“': {d: 'M 200,190 Q 140,290 190,370 M 360,190 Q 300,290 350,370', advance: 520, lengths: [190.77387270168, 190.77387270168], bounds: [167.27272727273, 190, 360, 370]},
  '”': {d: 'M 180,190 Q 240,290 190,370 M 340,190 Q 400,290 350,370', advance: 520, lengths: [190.77387270168, 190.77387270168], bounds: [180, 190, 372.72727272727, 370]},
};

function polylineGeometry(d: string, scale = 1, offsetX = 0, offsetY = 0) {
  const paths: string[] = [];
  const lengths: number[] = [];
  const inkBounds = emptyBounds();
  for (const subpath of d.split(/(?=M)/)) {
    const coords = subpath.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    const pts: [number, number][] = [];
    for (let i = 0; i < coords.length; i += 2) {
      const x = coords[i] * scale + offsetX;
      const y = coords[i + 1] * scale + offsetY;
      pts.push([x, y]);
      include(inkBounds, x, y);
    }
    if (pts.length === 0) continue;
    let pStr = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    let len = 0;
    for (let k = 1; k < pts.length; k++) {
      pStr += ` L ${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}`;
      len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    }
    paths.push(pStr);
    lengths.push(len);
  }
  return {paths, lengths, inkBounds};
}

export function getHersheyGlyph(ch: string, font: HersheyFontName = 'futural'): PreparedSingleLineGlyph {
  const key = `${font}:${ch}`;
  const hit = HERSHEY_MEMO.get(key);
  if (hit) return hit;

  const fb = FALLBACK_PUNCT[ch];
  if (fb) {
    const {paths, lengths, inkBounds} = fb.lengths && fb.bounds
      ? {paths: fb.d.split(/(?=M)/).map((p) => p.trim()), lengths: fb.lengths, inkBounds: fb.bounds}
      : polylineGeometry(fb.d);
    const totalLength = lengths.reduce((a, b) => a + b, 0);
    const out: PreparedSingleLineGlyph = {char: ch, paths, lengths, inkBounds, totalLength, advance: fb.advance};
    HERSHEY_MEMO.set(key, out);
    return out;
  }

  const code = ch.charCodeAt(0);
  const f = HERSHEY_FONTS[font] ?? HERSHEY_FONTS.futural;
  const raw = code >= 33 && code <= 126 ? f.chars[code - 33] : undefined;
  if (!raw) {
    throw new Error(`Unsupported single-line glyph "${ch}" (charCode=${code}) in Hershey font "${font}"`);
  }

  // Hershey cap height is ~21 units (y from 1 to 22). Map to 1024-unit box (baseline ~880, cap top ~160 => scale ~33).
  const scale = 33.5;
  const {paths, lengths, inkBounds} = polylineGeometry(raw.d, scale, 40, 145);
  const totalLength = lengths.reduce((a, b) => a + b, 0);
  const advance = Math.max(240, raw.o * 1.68 * scale);
  const out: PreparedSingleLineGlyph = {char: ch, paths, lengths, inkBounds, totalLength, advance};
  HERSHEY_MEMO.set(key, out);
  return out;
}

export interface LayoutGlyphItem {
  char: string;
  kind: 'hanzi' | 'hershey';
  x: number;
  y: number;
  size: number;
  advance: number;
  hanzi?: PreparedHanziGlyph;
  hershey?: PreparedSingleLineGlyph;
}

export interface LayoutStrokeLineResult {
  items: LayoutGlyphItem[];
  width: number;
  height: number;
  box: [number, number, number, number];
}

export function layoutStrokeLine(
  text: string,
  opts: {
    x: number;
    y: number;
    size: number;
    hanziData?: Record<string, HanziCharData>;
    hersheyFont?: HersheyFontName;
    letterSpacing?: number;
    align?: 'left' | 'center' | 'right';
  }
): LayoutStrokeLineResult {
  const {x, y, size, hanziData = {}, hersheyFont = 'futural', letterSpacing = 0.04, align = 'left'} = opts;
  const scale = size / 1024;
  const items: LayoutGlyphItem[] = [];
  let cursor = 0;

  for (const ch of Array.from(text)) {
    if (isHanzi(ch)) {
      const raw = hanziData[ch];
      if (!raw) {
        throw new Error(`Missing Hanzi stroke data for "${ch}" during layoutStrokeLine("${text}")`);
      }
      const hanzi = prepareHanziGlyph(ch, raw);
      const adv = size * (1 + letterSpacing);
      items.push({char: ch, kind: 'hanzi', x: cursor, y: 0, size, advance: adv, hanzi});
      cursor += adv;
    } else {
      const hershey = getHersheyGlyph(ch, hersheyFont);
      const adv = hershey.advance * scale + size * letterSpacing * 0.4;
      items.push({char: ch, kind: 'hershey', x: cursor, y: 0, size, advance: adv, hershey});
      cursor += adv;
    }
  }

  const totalWidth = Math.max(0, cursor);
  const shiftX = align === 'center' ? x - totalWidth / 2 : align === 'right' ? x - totalWidth : x;
  const box = emptyBounds();
  for (const item of items) {
    item.x += shiftX;
    item.y = y;
    const ink = (item.hanzi ?? item.hershey)!.inkBounds;
    if (ink[0] <= ink[2]) {
      include(box, item.x + ink[0] * scale, y + ink[1] * scale);
      include(box, item.x + ink[2] * scale, y + ink[3] * scale);
    }
  }

  return {
    items,
    width: totalWidth,
    height: size,
    box: box[0] <= box[2] ? box : [shiftX, y, shiftX, y],
  };
}
