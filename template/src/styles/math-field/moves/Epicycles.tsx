import React from 'react';
import {SPRING, clamp01, springStep} from '../../../core';
import {MATH_COLORS} from '../palette';
import {TUNABLES} from '../tunables';
import {Focus, pathFor, samples, type Point} from './plot';
import type {Harmonic} from './WaveDistribution';

const tau = 2 * Math.PI;
const accents = [MATH_COLORS.gold, MATH_COLORS.magenta, MATH_COLORS.emerald, MATH_COLORS.cyan];
const radial = ([x, y]: Point, r: number, a: number): Point => [x + r * Math.cos(a), y - r * Math.sin(a)];

export function harmonicSystem(terms: readonly Harmonic[], center: Point, radius: number, time: number, fps: number) {
  const total = terms.reduce((sum, term) => sum + Math.abs(term.amplitude), 0) || 1;
  const gain = (t: number) => radius * (0.88 + 0.12 * clamp01(springStep(t * 1.35, SPRING.snappy))) / total;
  const circles = terms.map(({amplitude, frequency, phase = 0}) => ({
    magnitude: Math.abs(amplitude), omega: tau * frequency, start: phase + (amplitude < 0 ? Math.PI : 0),
  }));

  function at(t: number) {
    let tip = center;
    const scale = gain(t);
    const items = circles.map(({magnitude, omega, start}) => {
      const origin = tip;
      const r = magnitude * scale;
      const angle = omega * t;
      tip = radial(origin, r, start + angle);
      return {origin, tip, r, start, sweep: angle % tau};
    });
    return {items, tip};
  }
  // A horizontal slice uses the current radii, including during the entrance.
  const scale = gain(time);
  const heightAt = (delay: number) => circles.reduce((y, {magnitude, omega, start}) =>
    y - magnitude * scale * Math.sin(start + omega * (time - delay)), center[1]);
  const {trailFrames, trailSteps} = TUNABLES.wave;
  const trail = samples(trailSteps + 1, Math.max(0, time - trailFrames / fps), time).map((t) => at(t).tip);
  return {...at(time), heightAt, trail, time};
}

export function Epicycles({system, color, left}: {
  system: ReturnType<typeof harmonicSystem>;
  color: string;
  left: number;
}) {
  const {items, tip, trail, time} = system;
  const projection = pathFor([tip, [left, tip[1]]]);
  return (
    <g fill="none" strokeLinecap="round">
      {items.map(({origin, tip: joint, r, start, sweep}, i) => {
        if (r === 0) return null;
        const [cx, cy] = origin;
        const accent = accents[i % accents.length];
        const arm = pathFor([origin, joint]);
        const arc = `M${radial(origin, r, start)} A${r} ${r} 0 ${Math.abs(sweep) > Math.PI ? 1 : 0} ${sweep < 0 ? 1 : 0} ${joint}`;
        return (
          <g key={i} stroke={accent}>
            <circle cx={cx} cy={cy} r={r} fill={accent} fillOpacity={i ? 0.04 : 0.075}
              strokeOpacity={0.58} strokeWidth={i ? 1.3 : 1.8} />
            {i === 0 && r > 24 && (
              <path strokeWidth={1.6} d={[0, 1, 2, 3].map((k) =>
                pathFor([radial(origin, r - 6, k * tau / 4), radial(origin, r + 6, k * tau / 4)])).join(' ')} />
            )}
            <path d={arc} strokeWidth={6} opacity={0.12} />
            <path d={arc} strokeWidth={2.5} />
            <path d={arm} strokeWidth={3.2} />
            <path d={arm} stroke={MATH_COLORS.text} strokeWidth={0.9} opacity={0.7} />
            <circle cx={cx} cy={cy} r={3.6} fill={MATH_COLORS.text} strokeWidth={1.8} />
          </g>
        );
      })}
      {trail.slice(1).map((pt, i) => {
        const prev = trail[i];
        const age = (i + 1) / (trail.length - 1);
        const speed = Math.hypot(pt[0] - prev[0], pt[1] - prev[1]);
        return <path key={i} d={pathFor([prev, pt])} stroke={color} strokeWidth={1 + age * 3}
          opacity={0.68 * age ** 2 * clamp01(speed / 3)} />;
      })}
      <path d={projection} stroke={MATH_COLORS.muted} strokeWidth={1.5} strokeDasharray="6 7" opacity={0.8} />
      <path d={projection} pathLength={1} stroke={color} strokeWidth={2.2}
        strokeDasharray="0.1 0.9" strokeDashoffset={-(time % 1)} />
      <Focus at={tip} color={color} />
    </g>
  );
}
