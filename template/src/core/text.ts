import React from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';

export const FONT_SANS = `'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', sans-serif`;
export const FONT_SERIF = `'Noto Serif SC', 'Songti SC', 'STSong', serif`;
export const FONT_NUM = `'Orbitron', 'Audiowide', 'Noto Sans SC', sans-serif`;
export const FONT_MONO = `'SF Mono', 'Menlo', 'Monaco', 'Noto Sans SC', monospace`;

export const wlen = (s: string): number =>
  Array.from(s).reduce((n, ch) => n + (ch === ' ' ? 0.3 : ch.charCodeAt(0) < 0x2000 ? 0.48 : 1), 0);

/** DP line wrapping at clause punctuation without dropping trailing period. */
export const wrapLines = (text: string, maxEm: number): string[] => {
  const src = text.trim();
  if (!src) return [''];
  type Atom = {s: string; sep: string};
  const atoms: Atom[] = [];
  let cur = '';
  const chs = Array.from(src);
  for (let i = 0; i < chs.length; i++) {
    const ch = chs[i];
    if (ch === '·' && chs[i - 1] === ' ' && chs[i + 1] === ' ') {
      atoms.push({s: cur.replace(/\s+$/, ''), sep: ' · '});
      cur = '';
      i++;
      continue;
    }
    cur += ch;
    if ('，：；'.includes(ch)) {
      atoms.push({s: cur, sep: ''});
      cur = '';
    }
  }
  if (cur) atoms.push({s: cur, sep: ''});

  const rowW = (s: string): number => wlen(s.replace(/[，：；、]$/, ''));
  const fit = maxEm * 1.06;
  for (let i = 0; i < atoms.length; i++) {
    if (rowW(atoms[i].s) <= fit) continue;
    const arr = Array.from(atoms[i].s);
    let best = -1;
    let sep = '';
    for (let j = 1; j < arr.length - 1; j++) {
      const cut = arr[j] === ' ' ? j : arr[j - 1] === '、' ? j : -1;
      if (cut > 0 && wlen(arr.slice(0, cut).join('')) <= fit) {
        best = cut;
        sep = arr[j] === ' ' ? ' ' : '';
      }
    }
    if (best < 0) {
      best = Math.max(1, Math.floor(arr.length / 2));
      sep = '';
    }
    const left = arr.slice(0, best).join('').replace(/\s+$/, '');
    const right = arr.slice(best).join('').replace(/^\s+/, '');
    const tail = atoms[i].sep;
    atoms.splice(i, 1, {s: left, sep}, {s: right, sep: tail});
    if (rowW(left) > fit) i--;
  }

  const join = (lo: number, hi: number): string => {
    let s = '';
    for (let k = lo; k <= hi; k++) s += (k > lo ? atoms[k - 1].sep : '') + atoms[k].s;
    return s;
  };
  const wr = (lo: number, hi: number): number => {
    for (let k = lo; k < hi; k++) if (/[：；]$/.test(atoms[k].s)) return Infinity;
    return rowW(join(lo, hi));
  };
  const total = wlen(join(0, atoms.length - 1));
  const nMin = Math.min(atoms.length, Math.max(1, Math.ceil(total / maxEm), total > 8 && atoms.length > 1 ? 2 : 1));
  for (let nRows = nMin; nRows <= atoms.length; nRows++) {
    const memo = new Map<string, {w: number; cuts: number[]}>();
    const best = (i: number, k: number): {w: number; cuts: number[]} => {
      if (k === 1) return {w: wr(i, atoms.length - 1), cuts: []};
      const key = `${i},${k}`;
      const hit = memo.get(key);
      if (hit) return hit;
      let r = {w: Infinity, cuts: [] as number[]};
      for (let j = i; j <= atoms.length - k; j++) {
        const rest = best(j + 1, k - 1);
        const w = Math.max(wr(i, j), rest.w);
        if (w < r.w) r = {w, cuts: [j, ...rest.cuts]};
      }
      memo.set(key, r);
      return r;
    };
    const top = best(0, nRows);
    if (Number.isFinite(top.w)) {
      const cuts = [...top.cuts, atoms.length - 1];
      const rows: string[] = [];
      let lo = 0;
      for (const c of cuts) {
        rows.push(join(lo, c));
        lo = c + 1;
      }
      return rows;
    }
  }
  return [src];
};

export function countCjkAndOther(text: string): {cjk: number; other: number} {
  let cjk = 0;
  let other = 0;
  for (const ch of Array.from(text)) {
    if (/\s/.test(ch)) continue;
    if (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) {
      cjk++;
    } else {
      other++;
    }
  }
  return {cjk, other};
}

export function requiredReadSeconds(text: string): number {
  const {cjk, other} = countCjkAndOther(text);
  return cjk / 4.5 + other / 15 + 1.0;
}

let fontsPromise: Promise<void> | null = null;

export function ensureFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      new FontFace('Noto Sans SC', `url(${staticFile('fonts/NotoSansSC.ttf')})`, {weight: '100 900'} as FontFaceDescriptors).load(),
      new FontFace('Audiowide', `url(${staticFile('fonts/Audiowide-Regular.ttf')})`).load(),
      new FontFace('Orbitron', `url(${staticFile('fonts/Orbitron[wght].ttf')})`, {weight: '400 900'} as FontFaceDescriptors).load(),
      new FontFace('Noto Serif SC', `url(${staticFile('fonts/NotoSerifSC[wght].ttf')})`, {weight: '100 900'} as FontFaceDescriptors).load(),
    ])
      .then((loaded) => {
        loaded.forEach((f) => (document.fonts as unknown as {add: (font: FontFace) => void}).add(f));
        return document.fonts.ready.then(() => undefined);
      })
      .catch((err) => {
        console.error('[core/text] Failed to load self-hosted fonts:', err);
        throw err;
      });
  }
  return fontsPromise;
}

export const Fonts: React.FC = () => {
  const [handle] = React.useState(() => delayRender('fonts'));
  React.useEffect(() => {
    ensureFontsLoaded()
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, [handle]);
  return null;
};
