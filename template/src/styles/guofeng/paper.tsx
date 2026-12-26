import React from 'react';
import {EASE, seg, useFilm, usePreloadTexture, type CameraState} from '../../core';
import {GUOFENG_COLORS} from './palette';
import {scrollCamera, scrollLayout} from './layout';
import {TUNABLES} from './tunables';
import {XuanPaperCanvas} from './webgl/XuanPaperCanvas';

export const WuSiLanColumns: React.FC<{
  x: number;
  y: number;
  colWidth: number;
  cols: number;
  height: number;
  opacity?: number;
  startFrame?: number;
  endFrame?: number;
}> = ({x, y, colWidth, cols, height, opacity = 0.45, startFrame, endFrame}) => {
  const {frame} = useFilm();
  const hasReveal = startFrame !== undefined && endFrame !== undefined && endFrame > startFrame;
  const revealSpan = hasReveal ? endFrame - startFrame : 1;
  const prog = (index: number, count: number) => {
    if (!hasReveal) return 1;
    const t0 = startFrame + (index / Math.max(1, count)) * revealSpan * 0.55;
    const t1 = Math.min(endFrame, t0 + revealSpan * 0.45);
    const r = seg(frame, t0, t1);
    return 0.78 * r + 0.22 * EASE.standard(r);
  };

  const {mainWidth, secondaryWidth, capWidth} = TUNABLES.columns;
  const lines: React.ReactNode[] = [];
  for (let i = 0; i <= cols; i++) {
    const lx = x + i * colWidth;
    const p = prog(i, cols + 2);
    if (p <= 0) continue;
    lines.push(
      <line
        key={i}
        x1={lx}
        y1={y}
        x2={lx}
        y2={y + height}
        stroke={GUOFENG_COLORS.inkMid}
        strokeWidth={mainWidth}
        strokeDasharray={height + 8}
        strokeDashoffset={(height + 8) * (1 - p)}
        opacity={opacity * (i === 0 || i === cols ? 0.85 : 0.54)}
      />
    );
    if (i === 0 || i === cols) {
      const side = lx + (i === 0 ? -5 : 5);
      lines.push(<line key={`edge-${i}`} x1={side} x2={side} y1={y} y2={y + height * p}
        stroke={GUOFENG_COLORS.inkMid} strokeWidth={secondaryWidth} opacity={opacity * 0.75} />);
    }
  }
  const topP = prog(cols, cols + 2);
  const botP = prog(cols + 1, cols + 2);
  const totalW = cols * colWidth;
  return (
    <g>
      {topP > 0 && (
        <line x1={x} y1={y} x2={x + totalW} y2={y} stroke={GUOFENG_COLORS.inkMid} strokeWidth={capWidth}
          strokeDasharray={totalW + 8} strokeDashoffset={(totalW + 8) * (1 - topP)} opacity={opacity} />
      )}
      {botP > 0 && (
        <line x1={x} y1={y + height} x2={x + totalW} y2={y + height} stroke={GUOFENG_COLORS.inkMid} strokeWidth={capWidth}
          strokeDasharray={totalW + 8} strokeDashoffset={(totalW + 8) * (1 - botP)} opacity={opacity} />
      )}
      {lines}
    </g>
  );
};

const subscribe = () => () => {};

export const XuanScrollStage: React.FC<{
  cam: CameraState;
  worldWidth?: number;
  deskColor?: string;
  children: React.ReactNode;
}> = ({cam, worldWidth = 5400, deskColor = '#e2d5bc', children}) => {
  usePreloadTexture('textures/rice_paper.png');
  const {width, height, safeBottom, frame} = useFilm();
  const client = React.useSyncExternalStore(subscribe, () => true, () => false);
  const camera = scrollCamera(cam, width, height);
  const layout = scrollLayout(safeBottom);
  const {top, bottom, outer, seam} = layout;
  const {outerStroke, innerStroke, weaveOpacity} = TUNABLES.mounting;
  const uid = React.useId().replace(/:/g, '');
  const silk = `silk-${uid}`;
  const c = GUOFENG_COLORS;
  const margin = 90;
  const edge = layout.safeBottom - outer;
  const outerPath = `M-${margin} ${outer} H${worldWidth + margin} V${edge} H-${margin}Z`;
  const opening = `M0 ${top} H${worldWidth} V${bottom} H0Z`;
  // Enclose the visible world and the entire aperture even when the camera leaves the scroll.
  const reach = Math.hypot(width, height) / (2 * cam.zoom) + 2;
  const left = Math.min(-margin, camera.cx - reach);
  const right = Math.max(worldWidth + margin, camera.cx + reach);
  const desk = `M${left} ${Math.min(0, camera.cy - reach)} H${right} V${Math.max(edge, camera.cy + reach)} H${left}Z`;
  const style: React.CSSProperties & {'--guofeng-desk': string} = {
    position: 'absolute', inset: 0, isolation: 'isolate', overflow: 'hidden',
    backgroundColor: deskColor, '--guofeng-desk': deskColor,
  };

  return (
    <div style={style}>
      {client && <XuanPaperCanvas {...{width, height, frame, worldWidth, camera, layout}} />}
      <svg key={frame} width={width} height={height} viewBox={`0 0 ${width} ${height}`}
        style={{position: 'absolute', inset: 0, display: 'block'}}>
        <defs>
          <pattern id={silk} patternUnits="userSpaceOnUse" width="28" height="18">
            <rect width="28" height="18" fill={c.brocade} />
            <path d="M0 9L14 0 28 9 14 18Z M8 9L14 5 20 9 14 13Z M0 0L28 18M0 18L28 0"
              fill="none" stroke={c.woodRoller} strokeWidth="0.8" opacity={weaveOpacity} />
            <path d="M0 3H28M0 9H28M0 15H28" stroke={c.paperWarm} opacity="0.35" />
          </pattern>
        </defs>
        <g transform={camera.svg}>
          <g aria-hidden="true" pointerEvents="none">
            <path d={desk + outerPath} fill={deskColor} fillRule="evenodd" />
            {!client && <path d={opening} fill={c.paper} />}
            <path d={outerPath + opening} fill={`url(#${silk})`} fillRule="evenodd"
              stroke={c.silkTrim} strokeWidth={outerStroke} />
            {[top, bottom].map((y, i) => {
              const sign = i === 0 ? 1 : -1;
              return <g key={y} transform={`translate(0 ${y}) scale(1 ${sign})`}>
                <path d={`M0 -9H${worldWidth}M0 -12H${worldWidth}`} stroke={c.goldOchre} opacity="0.6" />
                <path d={`M0 2H${worldWidth}`} stroke={c.paperWarm} strokeWidth="2" />
                <path d={`M0 ${seam}H${worldWidth}`} stroke={c.silkTrim} strokeWidth={innerStroke} opacity="0.74" />
              </g>;
            })}
          </g>
          {children}
        </g>
      </svg>
    </div>
  );
};
