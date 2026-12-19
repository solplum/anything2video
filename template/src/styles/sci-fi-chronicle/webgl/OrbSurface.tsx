import React from 'react';
import {useFilm} from '../../../core';
import {SpaceContext, skyUniforms} from './SpaceBackground';
import type {Material} from './glsl/program';
import {draw, type Uniforms} from './renderer';

const TUNABLES = {
  extent: 1.07,
  corona: 1.56,
  lens: 2.53,
  ringExtent: 1.82,
  ringTiltDeg: -18,
  rings: [[1.48, 0.42], [1.74, 0.54]] as const,
  oversample: 1.45,
  radiansPerFrame: 0.004,
};

interface OrbProps {
  kind: Material;
  cx: number;
  cy: number;
  r: number;
  spinSpeed: number;
  ringColor?: string;
}

function drawOrbitalArcs(
  ctx: CanvasRenderingContext2D,
  pixels: number,
  r: number,
  extent: number,
  color: string,
  near: boolean,
) {
  const unit = pixels / (2 * r * extent);
  ctx.save();
  ctx.translate(pixels / 2, pixels / 2);
  ctx.rotate((TUNABLES.ringTiltDeg * Math.PI) / 180);
  ctx.strokeStyle = color;
  ctx.fillStyle = 'none';
  TUNABLES.rings.forEach(([a, b], i) => {
    ctx.beginPath();
    ctx.ellipse(0, 0, a * r * unit, b * r * unit, 0, 0, Math.PI, !near);
    ctx.lineWidth = (i ? 1.1 : 1.55) * unit;
    ctx.setLineDash(i ? [8 * unit, 8 * unit] : []);
    ctx.globalAlpha = (near ? 0.54 : 0.36) * (i ? 0.75 : 1);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.restore();
}

export const OrbSurface: React.FC<OrbProps> = ({kind, cx, cy, r, spinSpeed, ringColor}) => {
  const {frame, width, height, fps} = useFilm();
  const {camera, mood, driftSpeed} = React.useContext(SpaceContext);
  const ref = React.useRef<HTMLCanvasElement>(null);
  const baseExtent = kind === 'solar' ? TUNABLES.corona : kind === 'void' ? TUNABLES.lens : TUNABLES.extent;
  const extent = ringColor ? Math.max(baseExtent, TUNABLES.ringExtent) : baseExtent;
  const size = 2 * r * extent;
  const zoom = camera?.zoom ?? 1;
  const fit = width / 1920;
  const pixels = Math.ceil(size * TUNABLES.oversample * Math.max(1, fit * zoom));

  React.useLayoutEffect(() => {
    const uniforms: Uniforms = {
      spin: (frame - 1) * spinSpeed * TUNABLES.radiansPerFrame,
      time: (frame - 1) / fps,
      extent,
    };
    if (kind === 'void') {
      // Convert sky coordinates to bottom-left origin, including the two nested SVG transforms.
      const a = ((camera?.rot ?? 0) * Math.PI) / 180;
      const c = Math.cos(a) * fit * zoom;
      const s = Math.sin(a) * fit * zoom;
      const dx = cx - (camera?.cx ?? 960);
      const dy = cy - (camera?.cy ?? 540);
      const y = height > width ? (520 * height) / 1920 : 0;
      Object.assign(uniforms, skyUniforms(width, height, frame, {camera, mood, driftSpeed}));
      uniforms.center = [width / 2 + c * dx - s * dy, height - y - 540 * fit - s * dx - c * dy];
      uniforms.axisX = [r * c, -r * s];
      uniforms.axisY = [r * s, r * c];
    }
    const canvas = ref.current!;
    if (ringColor) {
      const ctx = canvas.getContext('2d', {willReadFrequently: false});
      if (!ctx) throw new Error('Cannot allocate 2D destination');
      ctx.clearRect(0, 0, pixels, pixels);
      drawOrbitalArcs(ctx, pixels, r, extent, ringColor, false);
      draw(canvas, kind, uniforms, 'source-over');
      drawOrbitalArcs(ctx, pixels, r, extent, ringColor, true);
    } else {
      draw(canvas, kind, uniforms);
    }
  }, [frame, fps, kind, cx, cy, r, spinSpeed, ringColor, width, height, camera, camera?.cx, camera?.cy, camera?.rot,
    zoom, fit, extent, pixels, mood, driftSpeed]);

  return (
    <foreignObject x={cx - size / 2} y={cy - size / 2} width={size} height={size}>
      <canvas ref={ref} width={pixels} height={pixels} style={{display: 'block', width: '100%', height: '100%'}} />
    </foreignObject>
  );
};
