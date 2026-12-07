import React from 'react';
import {aspectFromDimensions, type AspectSpec} from '../aspect';
import {useFilm} from '../film';
import {layoutSubtitle} from '../Subtitles';
import {FONT_SANS, FONT_SERIF} from '../text';

export interface NarrativeSubtitlesProps {
  readonly highlights?: readonly string[];
  readonly accentColor?: string;
  readonly textColor?: string;
  readonly face?: 'sans' | 'serif';
  readonly fontSize?: number;
}

const NarrativeCaption: React.FC<{
  readonly text: string;
  readonly spec: AspectSpec;
  readonly size: number;
  readonly family: string;
  readonly highlightsKey: string;
  readonly accentColor: string;
  readonly textColor: string;
}> = ({text, spec, size, family, highlightsKey, accentColor, textColor}) => {
  const {subtitleContentWidth: contentWidth, maxTwoRowSubtitleFontSize} = spec;
  const weight = 700;

  const {rows, renderSize} = React.useMemo(() => {
    const words = (JSON.parse(highlightsKey) as string[]).map((word) => ({text: word, role: 'A' as const}));
    const twoRowSize = Math.min(size, maxTwoRowSubtitleFontSize);
    const ctx = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
    let layoutSize = size;
    const measureFor = (fs: number) => {
      if (!ctx) return (s: string) => s.length * fs;
      ctx.font = `${weight} ${fs}px ${family}`;
      ctx.letterSpacing = `${fs * 0.02}px`;
      return (s: string) => ctx.measureText(s).width;
    };
    if (spec.aspect === '9:16' && twoRowSize < size) {
      const single = layoutSubtitle(text, words, undefined, measureFor(layoutSize), contentWidth);
      if (single.length > 1) layoutSize = twoRowSize;
    }
    const rows = layoutSubtitle(text, words, undefined, measureFor(layoutSize), contentWidth);
    return {rows, renderSize: rows.length > 1 ? twoRowSize : layoutSize};
  }, [text, size, family, highlightsKey, spec.aspect, contentWidth, maxTwoRowSubtitleFontSize]);

  const captionRef = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const el = captionRef.current;
    if (!el || !el.parentElement) return;
    if (el.offsetHeight > el.parentElement.clientHeight || el.scrollWidth > contentWidth) {
      throw new Error(`Narrative subtitle exceeds its ${contentWidth}×${spec.subtitleHeight} content box: "${text}"`);
    }
  }, [rows, contentWidth, spec.subtitleHeight, text]);

  return (
    <div
      ref={captionRef}
      style={{
        position: 'relative',
        width: contentWidth,
        fontFamily: family,
        fontWeight: weight,
        fontSize: renderSize,
        lineHeight: 1.25,
        letterSpacing: '0.02em',
        color: textColor,
        textShadow: '0 3px 12px rgba(0, 0, 0, 0.92), 0 0 4px rgba(0, 0, 0, 0.96)',
      }}
    >
      {rows.map((row, rIdx) => (
        <div key={rIdx} style={{display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'pre'}}>
          {row.map((token, tIdx) => (
            <span
              key={tIdx}
              style={{
                flexShrink: 0,
                ...(token.role === 'A' ? {color: accentColor} : {}),
              }}
            >
              {token.text}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
};

export const NarrativeSubtitles: React.FC<NarrativeSubtitlesProps> = ({
  highlights = [],
  accentColor = '#F2BE5C',
  textColor = '#FFFFFF',
  face = 'sans',
  fontSize,
}) => {
  const {frame, time, noSubtitles, subtitleMode, width, height} = useFilm();
  if (noSubtitles || subtitleMode === 'none') return null;
  const spec = aspectFromDimensions(width, height);
  const cue = time.cueAt(frame);
  if (!cue) return null;

  const size = Math.max(spec.minSubtitleFontSize, fontSize ?? spec.minSubtitleFontSize);
  if (!Number.isFinite(size)) throw new Error('Narrative subtitle font size must be finite');
  const family = face === 'serif' ? FONT_SERIF : FONT_SANS;
  const highlightsKey = JSON.stringify(highlights.filter(Boolean));

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: spec.subtitleTop,
        width,
        height: spec.subtitleHeight,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: `0 ${spec.subtitlePaddingX}px`,
        boxSizing: 'border-box',
        pointerEvents: 'none',
      }}
    >
      <NarrativeCaption
        text={cue.text}
        spec={spec}
        size={size}
        family={family}
        highlightsKey={highlightsKey}
        accentColor={accentColor}
        textColor={textColor}
      />
    </div>
  );
};
