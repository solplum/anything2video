import React from 'react';
import {
  FONT_MONO,
  FONT_SANS,
  ManifestBuilder,
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  easeOutExpo,
  hashSeed,
  seg,
  springStep,
  SPRING,
  useFilm,
  projectRectToScreen,
  type CameraState,
} from '../../../core';
import {CRT_COLORS, resolveCrtColor, type CrtToneKey} from './palette';

export function emitCrtTextEvents(
  manifest: ManifestBuilder,
  opts: {
    id: string;
    text: string;
    x: number;
    y: number;
    size: number;
    startFrame: number;
    endFrame: number;
    toFrame: number;
    align?: 'left' | 'center' | 'right';
    pan?: number;
    pass?: boolean;
    sound?: 'tick' | 'beep' | 'click' | 'none';
    tickStepFrames?: number;
    cam?: CameraState;
  }
): void {
  const {
    id,
    text,
    x,
    y,
    size,
    startFrame,
    endFrame,
    toFrame,
    align = 'left',
    pan = 0,
    pass = false,
    sound = 'tick',
    tickStepFrames = 5,
    cam,
  } = opts;

  if (sound === 'tick') {
    const dur = Math.max(1, endFrame - startFrame);
    const step = Math.max(3, tickStepFrames);
    for (let f = Math.round(startFrame); f <= Math.round(endFrame); f += step) {
      manifest.event({
        frame: f,
        type: 'tick',
        gain: 0.42,
        pan,
        duration: 0.04,
      });
      if (f - startFrame > dur && f > startFrame) break;
    }
  } else if (sound !== 'none') {
    manifest.event({
      frame: Math.round(startFrame),
      type: sound,
      gain: 0.65,
      pan,
      duration: sound === 'beep' ? 0.14 : 0.08,
    });
  }

  const chars = Array.from(text);
  let w = 0;
  for (const ch of chars) {
    w += /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(ch) ? size * 1.04 : ch === ' ' ? size * 0.45 : size * 0.62;
  }
  const wx0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const wy0 = y;
  const box = projectRectToScreen([wx0, wy0, wx0 + w, wy0 + size * 1.18], cam);
  const screenSize = cam ? size * cam.zoom : size;

  manifest.text({
    id,
    text,
    fromFrame: startFrame,
    toFrame,
    writeEndFrame: endFrame,
    fontSize: Math.round(screenSize),
    box,
    pass,
  });
}

/** Native move 1: Electron-beam warmup expanding line + BIOS POST memory check */
export const CrtBootScreen: React.FC<{
  x: number;
  y: number;
  width?: number;
  biosTitle?: string;
  rows: string[];
  startFrame: number;
  endFrame: number;
  hideAtFrame?: number;
  size?: number;
}> = ({
  x,
  y,
  width = 1480,
  biosTitle = 'A2V-CRT BIOS v3.04 // PHOSPHOR MONITOR SELF-TEST',
  rows,
  startFrame,
  endFrame,
  hideAtFrame,
  size = 42,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  if (hideAtFrame !== undefined && frame >= hideAtFrame) return null;

  const warm = clamp01(easeOutExpo(seg(frame, startFrame, Math.min(endFrame, startFrame + 14))));
  const lineCount = rows.length;
  const pRows = clamp01(seg(frame, startFrame + 6, endFrame));
  const shown = Math.max(0, Math.min(lineCount, Math.floor(pRows * (lineCount + 0.99))));
  const memKb = Math.round(clamp01(seg(frame, startFrame + 4, endFrame - 4)) * 640);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        transformOrigin: '50% 50%',
        transform: warm < 0.99 ? `scaleY(${Math.max(0.04, warm).toFixed(3)})` : undefined,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: FONT_MONO,
          fontWeight: 700,
          fontSize: Math.round(size * 0.72),
          color: CRT_COLORS.amber,
          marginBottom: 14,
          textShadow: '0 0 10px rgba(255, 179, 71, 0.45)',
        }}
      >
        {biosTitle}
      </div>
      <div
        style={{
          fontFamily: FONT_MONO,
          fontSize: size,
          color: CRT_COLORS.phosphor,
          marginBottom: 18,
          textShadow: '0 0 10px rgba(125, 255, 138, 0.4)',
        }}
      >
        {`MEM_CHECK: ${String(memKb).padStart(3, ' ')} KB ${memKb >= 640 ? '[OK]' : '...'}`}
      </div>
      {rows.slice(0, shown).map((line, i) => (
        <div
          key={i}
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 700,
            fontSize: size,
            lineHeight: 1.4,
            color: i === rows.length - 1 ? CRT_COLORS.phosphorBright : CRT_COLORS.phosphor,
            textShadow: '0 0 8px rgba(125, 255, 138, 0.35)',
          }}
        >
          {line}
        </div>
      ))}
    </div>
  );
};

/** Native move 2: Prompt + discrete char-by-char terminal typing with hard 15f block cursor */
export const CommandTypewriter: React.FC<{
  prompt?: string;
  command: string;
  outputLines?: Array<{text: string; tone?: CrtToneKey}>;
  x: number;
  y: number;
  width?: number;
  size?: number;
  startFrame: number;
  typeEndFrame: number;
  outputStartFrame?: number;
  outputStepFrames?: number;
  hideAtFrame?: number;
  tone?: CrtToneKey | string;
}> = ({
  prompt = 'root@crt:~#',
  command,
  outputLines = [],
  x,
  y,
  width = 1600,
  size = 48,
  startFrame,
  typeEndFrame,
  outputStartFrame,
  outputStepFrames = 14,
  hideAtFrame,
  tone = 'bright',
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  if (hideAtFrame !== undefined && frame >= hideAtFrame + 5) return null;
  const exitFade = hideAtFrame !== undefined && frame >= hideAtFrame
    ? clamp01(1 - (frame - hideAtFrame) / 5)
    : 1;

  const chars = Array.from(command);
  const rawType = clamp01(seg(frame, startFrame, typeEndFrame));
  const p = 0.28 * rawType + 0.72 * easeInOutCubic(rawType);
  const visCount = Math.min(chars.length, Math.floor(p * (chars.length + 0.99)));
  const typed = chars.slice(0, visCount).join('');
  const cursorOn = Math.floor(frame / 14) % 2 === 0;
  const col = resolveCrtColor(tone);
  const outBase = outputStartFrame ?? typeEndFrame + 4;
  const lastOutFrame = outBase + Math.max(0, outputLines.length - 1) * outputStepFrames;
  const waitingIdle = frame >= lastOutFrame && outputLines.length > 0;

  return (
    <div style={{position: 'absolute', left: x, top: y, width, opacity: exitFade, pointerEvents: 'none'}}>
      <div style={{display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap'}}>
        <span
          style={{
            fontFamily: FONT_MONO,
            fontWeight: 700,
            fontSize: Math.max(32, Math.round(size * 0.78)),
            color: CRT_COLORS.phosphorMid,
          }}
        >
          {prompt}
        </span>
        <span
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 700,
            fontSize: size,
            color: col,
            textShadow: `0 0 12px ${col}55`,
          }}
        >
          {typed}
          {frame < outBase || outputLines.length === 0 ? (
            <span
              style={{
                display: 'inline-block',
                width: Math.round(size * 0.48),
                height: Math.round(size * 0.88),
                marginLeft: 6,
                verticalAlign: 'text-bottom',
                backgroundColor: cursorOn ? CRT_COLORS.phosphor : 'transparent',
                boxShadow: cursorOn ? `0 0 10px ${CRT_COLORS.phosphor}` : 'none',
              }}
            />
          ) : null}
        </span>
      </div>

      {outputLines.map((ln, idx) => {
        const showF = outBase + idx * outputStepFrames;
        if (frame < showF) return null;
        const lCol = resolveCrtColor(ln.tone ?? 'green');
        const lineP = clamp01(springStep((frame - showF) / 30, SPRING.snappy));
        return (
          <div
            key={idx}
            style={{
              marginTop: 14,
              paddingLeft: 18,
              borderLeft: `4px solid ${lCol}`,
              fontFamily: FONT_SANS,
              fontWeight: 700,
              fontSize: Math.max(40, Math.round(size * 0.92)),
              lineHeight: 1.32,
              color: lCol,
              textShadow: `0 0 10px ${lCol}44`,
              opacity: 0.2 + 0.8 * lineP,
              transform: `translateX(${((1 - lineP) * 14).toFixed(1)}px)`,
            }}
          >
            {ln.text}
          </div>
        );
      })}
      {waitingIdle ? (
        <div style={{marginTop: 16, display: 'flex', alignItems: 'center', gap: 12}}>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontWeight: 700,
              fontSize: Math.max(28, Math.round(size * 0.68)),
              color: CRT_COLORS.phosphorDim,
            }}
          >
            {prompt}
          </span>
          <span
            style={{
              display: 'inline-block',
              width: Math.round(size * 0.44),
              height: Math.round(size * 0.82),
              backgroundColor: cursorOn ? CRT_COLORS.phosphor : 'transparent',
              boxShadow: cursorOn ? `0 0 8px ${CRT_COLORS.phosphor}` : 'none',
            }}
          />
        </div>
      ) : null}
    </div>
  );
};

/** Native move 3: Line-by-line raster ASCII art matrix or monospace waveform box */
export const AsciiArtPlot: React.FC<{
  rows: string[];
  x: number;
  y: number;
  width?: number;
  size?: number;
  startFrame: number;
  rowStepFrames?: number;
  hideAtFrame?: number;
  tone?: CrtToneKey | string;
  rowTones?: Record<number, CrtToneKey>;
}> = ({
  rows,
  x,
  y,
  width = 1600,
  size = 42,
  startFrame,
  rowStepFrames = 4,
  hideAtFrame,
  tone = 'green',
  rowTones = {},
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  if (hideAtFrame !== undefined && frame >= hideAtFrame) return null;

  const revealed = Math.min(rows.length, Math.floor((frame - startFrame) / Math.max(1, rowStepFrames)) + 1);
  const baseCol = resolveCrtColor(tone);

  return (
    <div style={{position: 'absolute', left: x, top: y, width, pointerEvents: 'none'}}>
      {rows.slice(0, revealed).map((row, idx) => {
        const activeRow = idx === revealed - 1 && revealed < rows.length;
        const rCol = activeRow ? CRT_COLORS.phosphorBright : resolveCrtColor(rowTones[idx] ?? baseCol);
        return (
          <div
            key={idx}
            style={{
              fontFamily: FONT_MONO,
              fontWeight: 700,
              fontSize: size,
              lineHeight: 1.24,
              letterSpacing: '0.02em',
              color: rCol,
              whiteSpace: 'pre',
              textShadow: activeRow ? `0 0 14px ${CRT_COLORS.phosphor}` : `0 0 6px ${rCol}40`,
            }}
          >
            {row}
          </div>
        );
      })}
    </div>
  );
};

/** Native move 4: Stepped bracket terminal progress bar */
export const TerminalProgressBar: React.FC<{
  label: string;
  percent: number;
  x: number;
  y: number;
  width?: number;
  segments?: number;
  size?: number;
  startFrame: number;
  endFrame: number;
  hideAtFrame?: number;
  tone?: CrtToneKey | string;
  warnAbove?: number;
}> = ({
  label,
  percent,
  x,
  y,
  width = 1400,
  segments = 16,
  size = 44,
  startFrame,
  endFrame,
  hideAtFrame,
  tone = 'green',
  warnAbove = 101,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  if (hideAtFrame !== undefined && frame >= hideAtFrame + 5) return null;
  const exitFade = hideAtFrame !== undefined && frame >= hideAtFrame
    ? clamp01(1 - (frame - hideAtFrame) / 5)
    : 1;

  const raw = clamp01(seg(frame, startFrame, endFrame));
  const p = 0.25 * raw + 0.75 * easeOutCubic(raw);
  const curPct = Math.round(percent * p);
  const filled = Math.round((curPct / 100) * segments);
  const isWarn = curPct >= warnAbove;
  const col = isWarn ? CRT_COLORS.amber : resolveCrtColor(tone);
  const bar = `${'#'.repeat(filled)}${'-'.repeat(Math.max(0, segments - filled))}`;

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        opacity: exitFade,
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        pointerEvents: 'none',
      }}
    >
      <span style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: size, color: CRT_COLORS.phosphorBright, whiteSpace: 'nowrap'}}>
        {label}
      </span>
      <span style={{fontFamily: FONT_MONO, fontWeight: 700, fontSize: size, color: col, textShadow: `0 0 10px ${col}55`, whiteSpace: 'nowrap'}}>
        {`[${bar}] ${String(curPct).padStart(3, ' ')}%`}
      </span>
    </div>
  );
};

/** Native move 5: Reverse-video stepped terminal menu selector */
export const TerminalMenu: React.FC<{
  items: Array<{label: string; tag?: string; tone?: CrtToneKey}>;
  activeIndex: number;
  stepFrames?: number;
  x: number;
  y: number;
  width?: number;
  size?: number;
  startFrame: number;
  hideAtFrame?: number;
}> = ({
  items,
  activeIndex,
  stepFrames = 18,
  x,
  y,
  width = 1280,
  size = 46,
  startFrame,
  hideAtFrame,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  if (hideAtFrame !== undefined && frame >= hideAtFrame) return null;

  const elapsed = Math.max(0, frame - startFrame);
  const steppedIdx = Math.min(activeIndex, Math.floor(elapsed / Math.max(1, stepFrames)));

  return (
    <div style={{position: 'absolute', left: x, top: y, width, pointerEvents: 'none'}}>
      {items.map((item, idx) => {
        const selected = idx === steppedIdx;
        const barCol = resolveCrtColor(item.tone ?? 'green');
        return (
          <div
            key={idx}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 18px',
              marginBottom: 10,
              backgroundColor: selected ? barCol : 'transparent',
              border: `2px solid ${selected ? barCol : CRT_COLORS.phosphorDim}`,
              color: selected ? CRT_COLORS.screen : CRT_COLORS.phosphorBright,
              fontFamily: FONT_SANS,
              fontWeight: 700,
              fontSize: size,
            }}
          >
            <span>{`${selected ? '>' : ' '} [${idx + 1}] ${item.label}`}</span>
            {item.tag ? (
              <span style={{fontFamily: FONT_MONO, fontSize: Math.round(size * 0.78), opacity: selected ? 0.95 : 0.75}}>
                {item.tag}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

/** Native move 6: Deterministic horizontal slice jitter + phosphor RGB tear on transitions */
export const DegaussGlitchTransition: React.FC<{
  triggerFrame: number;
  durationFrames?: number;
  children: React.ReactNode;
}> = ({triggerFrame, durationFrames = 12, children}) => {
  const {frame} = useFilm();
  const active = frame >= triggerFrame && frame < triggerFrame + durationFrames;

  if (!active) {
    return <div style={{position: 'absolute', inset: 0}}>{children}</div>;
  }

  const step = frame - triggerFrame;
  const amp = Math.sin((step / durationFrames) * Math.PI);
  const jx = ((hashSeed('crt-jx', frame) % 36) - 18) * amp;
  const jy = ((hashSeed('crt-jy', frame) % 14) - 7) * amp;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate(${(-jx * 0.9).toFixed(1)}px, 0)`,
          opacity: 0.45 * amp,
          filter: 'hue-rotate(150deg)',
          pointerEvents: 'none',
        }}
      >
        {children}
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate(${jx.toFixed(1)}px, ${jy.toFixed(1)}px)`,
        }}
      >
        {children}
      </div>
    </div>
  );
};
