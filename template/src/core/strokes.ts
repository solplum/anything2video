import {staticFile} from 'remotion';
import hersheyRaw from 'hersheytext/hersheytext.min.json';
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

export const isHanzi = (ch: string): boolean => /[\u3400-\u4dbf\u4e00-\u9fff\u{20000}-\u{323af}]/u.test(ch);

export function collectHanziFromStrings(texts: Array<string | undefined | null>): string[] {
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

const HANZI_DATA_MEMO = new Map<string, HanziCharData>();

async function defaultHanziLoader(ch: string): Promise<HanziCharData> {
  if (typeof fetch !== 'function') {
    throw new Error(`No fetch() available in this runtime; pass a custom loader to loadHanziChars() for "${ch}"`);
  }
  const url = staticFile(`hanzi/${ch}.json`);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Missing hanzi-writer-data for "${ch}" (${res.status} at ${url})`);
  }
  const data = (await res.json()) as HanziCharData;
  if (!Array.isArray(data.strokes) || !Array.isArray(data.medians)) {
    throw new Error(`Invalid hanzi-writer-data for "${ch}"`);
  }
  return data;
}

export async function loadHanziChars(
  chars: Iterable<string>,
  loader: HanziLoader = defaultHanziLoader
): Promise<Record<string, HanziCharData>> {
  const unique = [...new Set([...chars].filter((ch) => isHanzi(ch)))];
  const out: Record<string, HanziCharData> = {};
  await Promise.all(
    unique.map(async (ch) => {
      const hit = HANZI_DATA_MEMO.get(ch);
      if (hit) {
        out[ch] = hit;
        return;
      }
      const loaded = await loader(ch);
      HANZI_DATA_MEMO.set(ch, loaded);
      out[ch] = loaded;
    })
  );
  return out;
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
  totalLength: number;
}

const PREPARED_HANZI_MEMO = new Map<string, PreparedHanziGlyph>();

function medianPointsToPath(pts: [number, number][]): {path: string; length: number} {
  if (pts.length === 0) return {path: '', length: 0};
  const parts: string[] = [];
  let len = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    parts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    if (i > 0) {
      len += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
    }
  }
  return {path: parts.join(' '), length: Math.max(1, len)};
}

function inferWidthProfile(pts: [number, number][]): [number, number, number] {
  if (pts.length < 2) return [120, 105, 115];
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
  const hit = PREPARED_HANZI_MEMO.get(char);
  if (hit) return hit;

  const strokes: PreparedHanziStroke[] = data.strokes.map((outlinePath, idx) => {
    const rawPts = data.medians[idx] ?? [];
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
  const prepared: PreparedHanziGlyph = {char, strokes, totalLength};
  PREPARED_HANZI_MEMO.set(char, prepared);
  return prepared;
}

export type HersheyFontName = 'futural' | 'scriptc' | 'scripts' | 'timesr';

export interface PreparedSingleLineGlyph {
  char: string;
  /** Paths normalized into 1024×1024 y-down box (baseline ~880, cap height ~700) */
  paths: string[];
  lengths: number[];
  totalLength: number;
  advance: number;
}

const HERSHEY_MEMO = new Map<string, PreparedSingleLineGlyph>();

const FALLBACK_PUNCT: Record<string, {d: string; advance: number}> = {
  ' ': {d: '', advance: 340},
  '\u3000': {d: '', advance: 1024},
  '，': {d: 'M 260,820 Q 290,890 220,960', advance: 520},
  '。': {d: 'M 240,800 A 60,60 0 1,1 239,800 Z', advance: 520},
  '、': {d: 'M 190,770 L 310,900', advance: 520},
  '：': {d: 'M 250,470 L 250,515 M 250,790 L 250,835', advance: 520},
  '；': {d: 'M 250,470 L 250,515 M 250,790 Q 270,870 210,940', advance: 520},
  '！': {d: 'M 250,180 L 250,690 M 250,800 L 250,845', advance: 520},
  '？': {d: 'M 140,300 Q 260,150 380,290 Q 380,430 250,520 L 250,680 M 250,800 L 250,845', advance: 560},
  '·': {d: 'M 240,510 L 260,510', advance: 480},
  '—': {d: 'M 60,530 L 960,530', advance: 1024},
  '→': {d: 'M 100,530 L 890,530 M 690,350 L 890,530 L 690,710', advance: 1024},
  '←': {d: 'M 900,530 L 110,530 M 310,350 L 110,530 L 310,710', advance: 1024},
  '✓': {d: 'M 160,560 L 410,810 L 860,240', advance: 1024},
  '×': {d: 'M 200,260 L 820,820 M 820,260 L 200,820', advance: 1024},
  '÷': {d: 'M 160,540 L 860,540 M 510,280 L 510,320 M 510,760 L 510,800', advance: 1024},
  '∞': {
    d: 'M 512,540 C 390,340 160,340 160,540 C 160,740 390,740 512,540 C 634,340 864,340 864,540 C 864,740 634,740 512,540',
    advance: 1024,
  },
  '≠': {d: 'M 160,420 L 860,420 M 160,640 L 860,640 M 660,240 L 360,820', advance: 1024},
  '≈': {d: 'M 160,430 Q 335,330 510,430 Q 685,530 860,430 M 160,650 Q 335,550 510,650 Q 685,750 860,650', advance: 1024},
  '≤': {d: 'M 800,260 L 220,470 L 800,660 M 220,790 L 800,790', advance: 1024},
  '≥': {d: 'M 220,260 L 800,470 L 220,660 M 220,790 L 800,790', advance: 1024},
  '°': {d: 'M 240,210 A 70,70 0 1,1 239,210 Z', advance: 480},
  '（': {d: 'M 380,150 Q 170,520 380,910', advance: 540},
  '）': {d: 'M 160,150 Q 370,520 160,910', advance: 540},
  '「': {d: 'M 420,170 L 200,170 L 200,560', advance: 560},
  '」': {d: 'M 340,500 L 340,890 L 120,890', advance: 560},
  '《': {d: 'M 440,220 L 180,530 L 440,840 M 620,220 L 360,530 L 620,840', advance: 760},
  '》': {d: 'M 140,220 L 400,530 L 140,840 M 320,220 L 580,530 L 320,840', advance: 760},
  '“': {d: 'M 200,190 Q 140,290 190,370 M 360,190 Q 300,290 350,370', advance: 520},
  '”': {d: 'M 180,190 Q 240,290 190,370 M 340,190 Q 400,290 350,370', advance: 520},
};

function parseSvgSubpathsAndLengths(d: string, scale = 1, offsetX = 0, offsetY = 0): {paths: string[]; lengths: number[]} {
  if (!d || !d.trim()) return {paths: [], lengths: []};
  // Handle Hershey's `M x,y L x1,y1 x2,y2 ...` format as well as standard M/L/Q/A/Z
  const subpaths = d.trim().split(/(?=M)/);
  const paths: string[] = [];
  const lengths: number[] = [];

  for (const sp of subpaths) {
    const trimmed = sp.trim();
    if (!trimmed) continue;
    if (/[QAqaCcSsTtZz]/.test(trimmed)) {
      // Scale coordinate pairs roughly for fallback punctuation already in 1024 space
      paths.push(trimmed);
      const nums = trimmed.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
      let approx = 0;
      for (let i = 2; i < nums.length; i += 2) {
        approx += Math.hypot(nums[i] - nums[i - 2], (nums[i + 1] ?? nums[i - 1]) - nums[i - 1]);
      }
      lengths.push(Math.max(40, approx));
      continue;
    }

    const tokens = trimmed.match(/[ML]|-?\d+(?:\.\d+)?/g) ?? [];
    let cmd = 'M';
    let i = 0;
    const pts: [number, number][] = [];
    while (i < tokens.length) {
      const tk = tokens[i];
      if (tk === 'M' || tk === 'L') {
        cmd = tk;
        i++;
        continue;
      }
      const rawX = Number(tokens[i++]);
      const rawY = Number(tokens[i++]);
      if (Number.isFinite(rawX) && Number.isFinite(rawY)) {
        pts.push([rawX * scale + offsetX, rawY * scale + offsetY]);
      }
      if (cmd === 'M') cmd = 'L';
    }
    if (pts.length === 0) continue;
    let pStr = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    let len = 0;
    for (let k = 1; k < pts.length; k++) {
      pStr += ` L ${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}`;
      len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    }
    paths.push(pStr);
    lengths.push(Math.max(20, len));
  }
  return {paths, lengths};
}

export function getHersheyGlyph(ch: string, font: HersheyFontName = 'futural'): PreparedSingleLineGlyph {
  const key = `${font}:${ch}`;
  const hit = HERSHEY_MEMO.get(key);
  if (hit) return hit;

  const fb = FALLBACK_PUNCT[ch];
  if (fb) {
    const {paths, lengths} = parseSvgSubpathsAndLengths(fb.d, 1, 0, 0);
    const totalLength = lengths.reduce((a, b) => a + b, 0);
    const out: PreparedSingleLineGlyph = {char: ch, paths, lengths, totalLength, advance: fb.advance};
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
  const {paths, lengths} = parseSvgSubpathsAndLengths(raw.d, scale, 40, 145);
  const totalLength = lengths.reduce((a, b) => a + b, 0);
  const advance = Math.max(240, raw.o * 1.68 * scale);
  const out: PreparedSingleLineGlyph = {char: ch, paths, lengths, totalLength, advance};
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
  for (const item of items) {
    item.x += shiftX;
    item.y = y;
  }

  return {
    items,
    width: totalWidth,
    height: size,
    box: [Math.round(shiftX), Math.round(y), Math.round(shiftX + totalWidth), Math.round(y + size)],
  };
}
