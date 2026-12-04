import React from 'react';
import {flushSync} from 'react-dom';
import {Img, OffthreadVideo, Sequence, staticFile, useDelayRender} from 'remotion';
import {clamp01, easeOutCubic, FONT_MONO, seg, useFilm} from '../../core';
import {FloatingGlassWindow} from './moves';
import {GLASS_COLORS as C} from './palette';
import {GlassCodeLine} from './typography';

function StagedCode({src, startLine, lineCount, size}: {
  src: string; startLine: number; lineCount: number; size: number;
}) {
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [source, setSource] = React.useState<string>();
  React.useLayoutEffect(() => {
    const handle = delayRender(`Load staged code ${src}`);
    const controller = new AbortController();
    fetch(src, {signal: controller.signal})
      .then((response) => {
        if (!response.ok) throw new Error(`Could not read staged code ${src} (HTTP ${response.status})`);
        return response.text();
      })
      .then((text) => {
        if (!controller.signal.aborted) flushSync(() => setSource(text));
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) cancelRender(error);
      })
      .finally(() => continueRender(handle));
    return () => controller.abort();
  }, [src, delayRender, continueRender, cancelRender]);

  if (source === undefined) return null;
  const lines = source.split(/\r\n|\n|\r/);
  return (
    <pre style={{
      position: 'absolute', inset: 0, margin: 0, padding: '20px 26px',
      background: '#080d1ac9', color: C.ink, fontFamily: FONT_MONO, fontSize: size,
      lineHeight: 1.35, overflow: 'hidden', whiteSpace: 'pre', tabSize: 2,
    }}>
      {lines.slice(startLine - 1, startLine - 1 + lineCount).map((text, i) => (
        <div key={i}><GlassCodeLine text={text || ' '} /></div>
      ))}
    </pre>
  );
}

function ProceduralProduct() {
  const {frame} = useFilm();
  const chartDraw = easeOutCubic(seg(frame, 1, 28));
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.14);
  const sweepX = ((frame * 9) % 460) - 40;
  return (
    <div aria-hidden="true" style={{
      position: 'absolute', inset: '9% 6%', display: 'grid', gridTemplateColumns: '26% 1fr', gap: '5%',
    }}>
      <div style={{
        display: 'flex', flexDirection: 'column', gap: '10%', padding: '14% 13%',
        background: '#0e182b96', border: `1px solid ${C.edge}`, borderRadius: 14,
      }}>
        {[1, 0.76, 0.9, 0.55].map((w, i) => {
          const active = Math.floor((frame * 0.08) % 4) === i;
          return (
            <div key={w} style={{
              width: `${w * 100}%`, height: 9, borderRadius: 6,
              background: active ? C.cyan : i === 0 ? 'rgba(167, 195, 255, 0.58)' : 'rgba(167, 195, 255, 0.28)',
              boxShadow: active ? `0 0 10px ${C.cyan}` : 'none',
            }} />
          );
        })}
      </div>
      <div style={{
        display: 'grid', gridTemplateRows: '1fr 1fr', gap: '9%',
      }}>
        <svg viewBox="0 0 420 140" preserveAspectRatio="none" width="100%" height="100%" style={{
          border: `1px solid ${C.edge}`, borderRadius: 14, background: '#111d327d', overflow: 'hidden',
        }}>
          <path d="M0 110L60 95 106 101 170 62 223 79 286 42 331 54 420 14V140H0Z" fill="#68bde333"
            opacity={0.45 + 0.35 * chartDraw} />
          <path d="M0 110L60 95 106 101 170 62 223 79 286 42 331 54 420 14" fill="none" stroke={C.cyan}
            strokeWidth={2.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={(1 - chartDraw).toFixed(3)} />
          <line x1={sweepX} y1={0} x2={sweepX} y2={140} stroke={C.indigo} strokeWidth={18} opacity={0.14} />
          <circle cx={420} cy={14} r={4.5 + pulse * 3} fill={C.mint} opacity={0.35 + pulse * 0.55} />
          <circle cx={420} cy={14} r={3.5} fill="#ffffff" />
        </svg>
        <div style={{display: 'flex', gap: '5%'}}>
          {[0.76, 0.48, 0.63].map((level, idx) => {
            const wave = clamp01(level + Math.sin(frame * 0.12 + idx * 1.3) * 0.08);
            return (
              <div key={level} style={{
                flex: 1, border: `1px solid ${C.edge}`, borderRadius: 12, padding: '12px 10px',
                background: '#14203982', display: 'grid', alignItems: 'end',
              }}>
                <div style={{
                  height: `${(wave * 100).toFixed(1)}%`, borderRadius: 5,
                  background: `linear-gradient(${idx === 2 ? C.cyan : C.indigo}, rgba(75, 90, 155, 0.18))`,
                }} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export const ProductMediaFrame: React.FC<React.ComponentProps<typeof FloatingGlassWindow> & {
  assetId?: string;
  codeStartLine?: number;
  codeLineCount?: number;
  codeSize?: number;
}> = ({assetId, codeStartLine = 1, codeLineCount = 8, codeSize = 42, children, ...window}) => {
  const {assetsManifest} = useFilm();
  if (assetId === undefined) {
    return <FloatingGlassWindow {...window}>{children ?? <ProceduralProduct />}</FloatingGlassWindow>;
  }
  const asset = assetsManifest?.assets.find((entry) => entry.id === assetId);
  if ((assetsManifest?.policy !== 'real-assets' && assetsManifest?.policy !== 'hybrid') ||
      !asset?.publicPath || (asset.kind !== 'image' && asset.kind !== 'video' && asset.kind !== 'code')) {
    throw new Error(`ProductMediaFrame requires an unlocked staged image, video or code asset for "${assetId}"`);
  }

  const src = staticFile(asset.publicPath);
  const style = {display: 'block', width: '100%', height: '100%', objectFit: 'contain' as const};
  let media: React.ReactNode;
  switch (asset.kind) {
    case 'image':
      media = <Img src={src} style={style} />;
      break;
    case 'video':
      media = <Sequence from={(window.startFrame ?? 1) - 1} layout="none">
        <OffthreadVideo src={src} muted style={style} />
      </Sequence>;
      break;
    case 'code':
      media = <StagedCode key={src} src={src} startLine={codeStartLine} lineCount={codeLineCount} size={codeSize} />;
      break;
  }
  return <FloatingGlassWindow {...window}>{media}</FloatingGlassWindow>;
};
