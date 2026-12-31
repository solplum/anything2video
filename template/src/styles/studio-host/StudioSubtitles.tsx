import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {FONT_SANS, resolveWordSpans, useFilm, type TimelineSub, type WordTiming} from '../../core';
import {STUDIO_COLORS as C, STUDIO_LAYOUT as L} from './palette';

type Line = {text: string; start: number};
type Layout = {size: number; lines: Line[]};
type Measure = (s: string, size: number) => number;

export function fitStudioLines(text: string, secondary: boolean, band: boolean, measure: Measure): Layout {
  if (!secondary) text = text.replace(/[‘’]/gu, "'").replace(/[“”]/gu, '"');
  const sizes = secondary ? (band ? [30, 26] : [34, 30]) : (band ? [42, 36] : [46, 42]);
  const width = L.overlay.width - 20;
  const points = Array.from(text);
  for (const size of sizes) {
    if (measure(text, size) <= width) return {size, lines: [{text, start: 0}]};
    if (measure(text, size) > width * 2 + size) continue;
    let best: Line[] | undefined;
    let gap = Infinity;
    for (let i = 1; i < points.length; i++) {
      if (!secondary && !/\s/u.test(points[i - 1])) continue;
      if (secondary && (/^[，。！？；：、）》」]/u.test(points[i]) || /[（《「]$/u.test(points[i - 1])
          || (/[a-z0-9]/i.test(points[i - 1]) && /[a-z0-9]/i.test(points[i])))) continue;
      const a = points.slice(0, i).join('').trimEnd();
      const b = points.slice(i).join('').trimStart();
      if (!a || !b) continue;
      const left = measure(a, size);
      const right = measure(b, size);
      if (Math.max(left, right) <= width && Math.abs(left - right) < gap) {
        gap = Math.abs(left - right);
        best = [{text: a, start: 0}, {text: b, start: points.length - Array.from(b).length}];
      }
    }
    if (best) return {size, lines: best};
  }
  throw new Error('Studio subtitle overflow. Split the ' + (secondary ? 'translation' : 'narration') + ' at |.');
}

function measureLines(text: string, secondary: boolean, band: boolean) {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) throw new Error('Studio subtitles require Canvas 2D');
  ctx.fontKerning = 'none';
  return fitStudioLines(text, secondary, band, (value, size) => {
    ctx.font = (secondary ? 500 : 700) + ' ' + size + 'px ' + FONT_SANS;
    return ctx.measureText(value).width;
  });
}

function highlight(line: Line, words: WordTiming[], current: WordTiming | undefined, band: boolean) {
  const points = Array.from(line.text);
  const runs: React.ReactNode[] = [];
  let cursor = 0;
  for (const word of words) {
    const start = word.startChar - line.start;
    if (start < 0 || start >= points.length) continue;
    const end = word.endChar - line.start;
    const active = word === current;
    runs.push(points.slice(cursor, start).join(''));
    runs.push(
      <span key={word.startChar} data-word={word.startChar} data-active={active}
        style={{color: active ? C.gold : C.paper, position: 'relative'}}>
        {points.slice(start, end).join('')}
        {active && <span data-studio-underline="" aria-hidden="true" style={{position: 'absolute', left: 0, right: 0, height: 3, bottom: band ? -4 : -7, background: C.gold}} />}
      </span>
    );
    cursor = end;
  }
  runs.push(points.slice(cursor).join(''));
  return runs;
}

export function StudioCaption({sub, frame, band = false}: {sub: TimelineSub; frame: number; band?: boolean}) {
  const box = band ? L.band : L.overlay;
  const ref = useRef<HTMLDivElement>(null);
  const words = useMemo(() => resolveWordSpans(sub), [sub]);
  const layout = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const main = measureLines(sub.text, false, band);
    const second = sub.secondaryText ? measureLines(sub.secondaryText, true, band) : null;
    return {main, second};
  }, [sub.text, sub.secondaryText, band]);
  const current = words.find(w => w.from <= frame && frame <= w.to);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const bounds = root.getBoundingClientRect();
    for (const line of Array.from(root.querySelectorAll<HTMLElement>('[data-caption-line], [data-studio-underline]'))) {
      const rect = line.getBoundingClientRect();
      if (line.scrollWidth > box.width || rect.left < bounds.left - 0.5 || rect.right > bounds.right + 0.5 ||
          rect.top < bounds.top - 0.5 || rect.bottom > bounds.bottom + 0.5)
        throw new Error('Studio subtitle outside safe area: ' + line.textContent);
    }
  }, [layout, box, current]);
  if (!layout) return null;
  const {main, second} = layout;
  const tight = band && main.lines.length + (second?.lines.length ?? 0) === 4;
  return <>
    <div data-studio-mask="" style={{position: 'absolute', inset: (band ? 910 : 750) + 'px 0 0',
      background: band ? C.ink : 'linear-gradient(transparent, rgba(3,9,16,.72) 37%, rgba(3,9,16,.92))'}} />
    <div ref={ref} data-studio-captions="" style={{
      position: 'absolute', left: box.x, top: box.y, width: box.width, height: box.height,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      fontFamily: FONT_SANS, fontKerning: 'none', fontVariantLigatures: 'none', whiteSpace: 'pre',
      textShadow: '0 2px 5px rgba(0,0,0,.85)', lineHeight: 1.2, color: C.paper,
    }}>
      {main.lines.map(line => <div data-caption-line="en" key={line.start}
        style={{flex: 'none', fontSize: tight ? 36 : main.size, fontWeight: 700, lineHeight: 1.25}}>
        {highlight(line, words, current, band)}
      </div>)}
      {second?.lines.map(line => <div data-caption-line="zh" key={'zh' + line.start}
        style={{flex: 'none', marginTop: line.start === 0 ? (band ? 4 : 15) : 0,
          fontSize: tight ? 26 : second.size, fontWeight: 500, color: C.translation}}>
        {line.text}
      </div>)}
    </div>
  </>;
}

export function StudioSubtitles() {
  const {frame, time, subtitleMode} = useFilm();
  const sub = time.cueAt(frame);
  return subtitleMode !== 'none' && sub ? <StudioCaption sub={sub} frame={frame} band={subtitleMode === 'band'} /> : null;
}
