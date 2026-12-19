import React from 'react';
import {seg, springImpulse, useFilm} from '../../../core';
import {GLASS_COLORS as C} from '../palette';
import {TUNABLES} from '../tunables';
import type {CodeStreamLine} from '../typography';
import {beamGeometry} from './beamGeometry';
import type {GlassPoint} from './types';

const beam = TUNABLES.beam;

type FlowLink = {from: GlassPoint; to: GlassPoint; viaX?: number};

export const DataflowBeam: React.FC<FlowLink & {
  packets: readonly (number | CodeStreamLine)[];
  travelFrames?: number;
  stageSize?: {width: number; height: number};
}> = ({
  from, to, viaX = (from.x + to.x) / 2, packets, travelFrames = 30, stageSize,
}) => {
  const {frame, width, height} = useFilm();
  const stageW = stageSize?.width ?? width;
  const stageH = stageSize?.height ?? height;
  const {d, length, pointAt, evalProgress} = beamGeometry(from, to, viaX, travelFrames);

  let fromRes = 0;
  let toRes = 0;
  let conduitSurge = 0;
  for (const packet of packets) {
    const start = typeof packet === 'number' ? packet : packet.endFrame;
    if (frame >= start && frame < start + 18) {
      fromRes = Math.max(fromRes, Math.abs(springImpulse(frame, start - 1, {amp: 1, f: 4.0, zeta: 0.38})));
    }
    const arr = start + travelFrames;
    if (frame >= arr && frame < arr + 20) {
      toRes = Math.max(toRes, Math.abs(springImpulse(frame, arr - 1, {amp: 1, f: 3.8, zeta: 0.36})));
    }
    if (frame >= start && frame <= arr) {
      conduitSurge = Math.max(conduitSurge, Math.sin(seg(frame, start, arr) * Math.PI));
    }
  }

  return (
    <svg aria-hidden="true" width={stageW} height={stageH} fill="none"
      strokeLinejoin="round" strokeLinecap="round"
      style={{position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none'}}>
      <path d={d} stroke="#020a18" strokeWidth={beam.channelWidth} opacity={0.72} />
      <path d={d} stroke="#8cbadb" strokeWidth={beam.sheathWidth} opacity={0.24 + conduitSurge * 0.18} />
      <path d={d} stroke={C.cyan} strokeWidth={beam.coreWidth} opacity={0.52 + conduitSurge * 0.28} />
      <Port point={from} energy={fromRes} />
      <Port point={to} energy={toRes} />
      {packets.map((packet, i) => {
        const start = typeof packet === 'number' ? packet : packet.endFrame;
        if (frame < start || frame > start + travelFrames) return null;
        const p = evalProgress(frame, start);
        const {x, y} = pointAt(p);
        const distance = length * p;
        const speed = (p - evalProgress(frame - 0.5, start)) * 2 * length;
        const tail = Math.min(length * 0.6, beam.tailLength, 24 + speed);
        const core = Math.min(length * 0.26, beam.packetLength);
        // Trim the same path in distance units so even a short pulse follows both elbows.
        const dash = (span: number) => ({
          strokeDasharray: `${Math.min(distance, span)} ${length + 1}`,
          strokeDashoffset: -Math.max(0, distance - span),
        });
        return (
          <g key={i}>
            {[1, 0.8, 0.6, 0.4].map((ratio) => (
              <path key={ratio} d={d} {...dash(tail * ratio)} stroke={C.cyan}
                strokeWidth={beam.packetWidth * (1.45 - ratio)} opacity={0.64 - 0.42 * ratio} />
            ))}
            <path d={d} {...dash(core)} stroke={C.cyan} strokeWidth={beam.packetWidth + 1.5} />
            <path d={d} {...dash(core)} stroke="#effeff" strokeWidth={beam.packetWidth} />
            <circle cx={x} cy={y} r={5.5} fill={C.cyan} opacity={0.32} />
            <circle cx={x} cy={y} r={3} fill="#ffffff" />
          </g>
        );
      })}
    </svg>
  );
};

function Port({point, energy}: {point: GlassPoint; energy: number}) {
  const r = beam.portRadius;
  return (
    <g transform={`translate(${point.x} ${point.y})`}>
      {energy > 0.04 && (
        <circle r={r + (beam.portPulseRadius - r) * (1 - energy)} stroke={C.cyan}
          strokeWidth={1.6} opacity={energy * 0.86} />
      )}
      <circle r={r} fill="#071221" stroke="#638197" strokeWidth={2} />
      <circle r={r} stroke="#daf6ff" strokeWidth={1.6} pathLength={100} strokeDasharray="32 68" strokeDashoffset={-47} />
      <circle r={r - 3} fill={C.cyan} opacity={0.34 + 0.66 * energy} />
      <circle r={1.6 + energy} fill="#fff" opacity={0.55 + 0.45 * energy} />
    </g>
  );
}
