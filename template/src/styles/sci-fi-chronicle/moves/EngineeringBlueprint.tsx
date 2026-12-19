import React from 'react';
import {FONT_MONO, FONT_SANS, SPRING, springTo, useFilm} from '../../../core';
import {SCIFI_COLORS} from '../palette';

const TUNABLES = {scanSpeed: 10, spinSpeed: 0.18};
const MIRROR_ANGLES = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150, 180] as const;

export interface EngineeringBlueprintProps {
  readonly codeId: string;
  readonly label: string;
  readonly startFrame?: number;
}

export const EngineeringBlueprint: React.FC<EngineeringBlueprintProps> = ({
  codeId,
  label,
  startFrame = 1,
}) => {
  const {frame, width, height} = useFilm();
  const uid = 'sf-bp-' + React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const portrait = height > width;
  const headerY = portrait ? 208 : 294;
  const settle = springTo(frame, startFrame, 0, 1, SPRING.snappy);
  const scanX = 200 + ((frame * TUNABLES.scanSpeed) % 1520);
  const coreX = 720;
  const coreY = 628;
  const arraySpin = (frame - startFrame) * TUNABLES.spinSpeed;

  return (
    <g id={uid} opacity={settle}>
      {/* Film supplies the adjacent orbital projection with a legacy paint reference. */}
      <style>{`#${uid} + g > circle[fill="url(#sf-bp-solar-core)"] { fill: url(#${uid}-solar-core); }`}</style>
      <defs>
        <linearGradient id={`${uid}-bg-grad`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#081A33" />
          <stop offset="55%" stopColor="#0C2446" />
          <stop offset="100%" stopColor="#07162B" />
        </linearGradient>
        <radialGradient id={`${uid}-solar-core`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FFF8D8" stopOpacity="1" />
          <stop offset="38%" stopColor="#FFD26A" stopOpacity="0.82" />
          <stop offset="72%" stopColor="#F47A1E" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#F47A1E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-scan-trail`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#6CE2FF" stopOpacity="0" />
          <stop offset="85%" stopColor="#6CE2FF" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#B8F4FF" stopOpacity="0.82" />
        </linearGradient>
        <pattern id={`${uid}-scanlines`} width="8" height="6" patternUnits="userSpaceOnUse">
          <line x1={0} y1={0} x2={8} y2={0} stroke="#7EE6FF" strokeWidth={1} opacity={0.08} />
        </pattern>
      </defs>

      {/* Outer recessed holographic engineering frame */}
      <rect x={156} y={268} width={1608} height={630} rx={12} fill="#050F1F" stroke="#3670AD" strokeWidth={2.5} />
      <rect x={170} y={282} width={1580} height={602} rx={8} fill={`url(#${uid}-bg-grad)`} stroke="#62B6F0" strokeWidth={1.8} />

      {/* Minor + major CAD grid */}
      <g stroke={SCIFI_COLORS.blueprintGrid} opacity={0.55}>
        {Array.from({length: 32}, (_, i) => (
          <line key={`mv-${i}`} x1={190 + i * 49} y1={290} x2={190 + i * 49} y2={876} strokeWidth={i % 4 === 0 ? 1.3 : 0.6} />
        ))}
        {Array.from({length: 13}, (_, i) => (
          <line key={`mh-${i}`} x1={178} y1={308 + i * 45} x2={1742} y2={308 + i * 45} strokeWidth={i % 3 === 0 ? 1.3 : 0.6} />
        ))}
      </g>
      <rect x={170} y={282} width={1580} height={602} rx={8} fill={`url(#${uid}-scanlines)`} />

      {/* Corner mounting bolts & chamfered HUD corner brackets */}
      <g stroke="#7EE6FF" strokeWidth={2.5} fill="none">
        <polyline points="178,318 178,290 206,290" />
        <polyline points="1714,290 1742,290 1742,318" />
        <polyline points="178,848 178,876 206,876" />
        <polyline points="1714,876 1742,876 1742,848" />
      </g>
      {[
        [188, 300],
        [1732, 300],
        [188, 866],
        [1732, 866],
      ].map(([bx, by], i) => (
        <circle key={i} cx={bx} cy={by} r={4} fill="#508CC4" stroke="#A6E4FF" strokeWidth={1.2} />
      ))}

      {/* Vertical divider separating Main Cutaway Schematic (left) & Orbital Shell Pod (right) */}
      <line x1={1152} y1={302} x2={1152} y2={866} stroke="#3672AC" strokeWidth={1.6} strokeDasharray="8 6" opacity={0.75} />

      {/* Crisp laser scanner beam */}
      <rect x={Math.max(172, scanX - 88)} y={284} width={Math.min(88, scanX - 172)} height={598} fill={`url(#${uid}-scan-trail)`} />
      <line x1={scanX} y1={284} x2={scanX} y2={882} stroke="#B8F4FF" strokeWidth={2} opacity={0.75} />

      {/* LEFT BAY: Dyson Solar-Collector Array Engineering Cutaway */}
      <g>
        {/* Polar coordinate rings & radial structural sightlines */}
        <g stroke="#4E94D4" fill="none" opacity={0.42}>
          <circle cx={coreX} cy={coreY} r={84} strokeWidth={1.2} strokeDasharray="6 6" />
          <circle cx={coreX} cy={coreY} r={146} strokeWidth={1.4} />
          <circle cx={coreX} cy={coreY} r={206} strokeWidth={1.2} strokeDasharray="10 6" />
          <circle cx={coreX} cy={coreY} r={242} strokeWidth={1.5} opacity={0.65} />
          <line x1={230} y1={coreY} x2={1115} y2={coreY} strokeDasharray="12 8" strokeWidth={1.4} />
          <line x1={coreX} y1={345} x2={coreX} y2={845} strokeDasharray="12 8" strokeWidth={1.4} />
        </g>

        {/* Left & Right Cryo-Radiator Truss Wings */}
        {[-1, 1].map((dir) => {
          const xStart = coreX + dir * 212;
          const xEnd = coreX + dir * 425;
          const midX = (xStart + xEnd) / 2;
          return (
            <g key={dir}>
              <polygon
                points={`${xStart},${coreY - 46} ${xEnd},${coreY - 76} ${xEnd},${coreY + 76} ${xStart},${coreY + 46}`}
                fill="rgba(20, 62, 112, 0.45)"
                stroke="#6CCBFF"
                strokeWidth={2}
              />
              <line x1={xStart} y1={coreY - 46} x2={midX} y2={coreY + 61} stroke="#4C9AD8" strokeWidth={1.5} />
              <line x1={midX} y1={coreY - 61} x2={xEnd} y2={coreY + 76} stroke="#4C9AD8" strokeWidth={1.5} />
              <line x1={xStart} y1={coreY + 46} x2={midX} y2={coreY - 61} stroke="#4C9AD8" strokeWidth={1.5} />
              <line x1={midX} y1={coreY + 61} x2={xEnd} y2={coreY - 76} stroke="#4C9AD8" strokeWidth={1.5} />
              <line x1={xStart} y1={coreY - 18} x2={xEnd} y2={coreY - 28} stroke={SCIFI_COLORS.fleetGold} strokeWidth={2.2} opacity={0.85} />
              <line x1={xStart} y1={coreY + 18} x2={xEnd} y2={coreY + 28} stroke={SCIFI_COLORS.fleetGold} strokeWidth={2.2} opacity={0.85} />
              {[0.25, 0.5, 0.75].map((t, k) => {
                const px = xStart + (xEnd - xStart) * t;
                const halfH = 46 + t * 30;
                return <line key={k} x1={px} y1={coreY - halfH} x2={px} y2={coreY + halfH} stroke="#7EE6FF" strokeWidth={1.4} opacity={0.65} />;
              })}
            </g>
          );
        })}

        {/* Concentric Segmented Hexagonal Mirror Collector Array */}
        <g transform={`translate(${coreX}, ${coreY}) rotate(${arraySpin})`}>
          {MIRROR_ANGLES.map((deg, idx) => {
            const inner = idx % 2 === 0;
            return (
              <g key={deg} transform={`rotate(${deg})`}>
                {/* Collector beam from mirror facet toward central focus */}
                <line x1={0} y1={-46} x2={0} y2={-186} stroke="#FFE28A" strokeWidth={1.5} opacity={0.44} />
                {/* Structural truss spoke */}
                <line x1={-14} y1={-112} x2={0} y2={-196} stroke="#5FB8F5" strokeWidth={1.5} opacity={0.75} />
                <line x1={14} y1={-112} x2={0} y2={-196} stroke="#5FB8F5" strokeWidth={1.5} opacity={0.75} />
                {/* Outer faceted mirror tile */}
                <polygon
                  points="-34,-154 34,-154 44,-198 -44,-198"
                  fill={inner ? 'rgba(110, 220, 255, 0.22)' : 'rgba(232, 190, 94, 0.20)'}
                  stroke="#9BEBFF"
                  strokeWidth={2}
                />
                <polygon
                  points="-24,-162 24,-162 30,-190 -30,-190"
                  fill="none"
                  stroke={SCIFI_COLORS.fleetGold}
                  strokeWidth={1.3}
                  opacity={0.85}
                />
                {/* Inner harmonic collector petal */}
                <polygon
                  points="-20,-94 20,-94 26,-126 -26,-126"
                  fill="rgba(126, 230, 255, 0.16)"
                  stroke="#6CE2FF"
                  strokeWidth={1.6}
                />
              </g>
            );
          })}
          <circle cx={0} cy={0} r={146} fill="none" stroke="#9BEBFF" strokeWidth={2.2} strokeDasharray="20 8" opacity={0.82} />
          <circle cx={0} cy={0} r={206} fill="none" stroke={SCIFI_COLORS.fleetGold} strokeWidth={1.8} strokeDasharray="12 10" opacity={0.75} />
        </g>

        {/* Central glowing solar collector focal core */}
        <circle cx={coreX} cy={coreY} r={86} fill={`url(#${uid}-solar-core)`} />
        <circle cx={coreX} cy={coreY} r={34} fill="#FFF5CA" stroke={SCIFI_COLORS.fleetGold} strokeWidth={2.5} />
        <circle cx={coreX} cy={coreY} r={54} fill="none" stroke="#FFE28A" strokeWidth={1.8} strokeDasharray="8 6" />

        {/* Dimension leader brackets */}
        <g stroke="#7EE6FF" strokeWidth={1.4} fill="none" opacity={0.8}>
          <polyline points="240,814 240,828 1110,828 1110,814" />
          <polyline points="920,454 950,418 1040,418" />
        </g>

        {/* Technical Spec Callout Tags via foreignObject (HTML) */}
        <foreignObject x={210} y={744} width={285} height={60}>
          <div style={{fontFamily: FONT_MONO, fontSize: 18, color: '#A6ECFF', lineHeight: 1.25, userSelect: 'none'}}>
            <div style={{color: '#E8BE5E', fontWeight: 700}}>COLLECTOR · 1.24 AU</div>
            <div>THERMAL GAIN ×420</div>
          </div>
        </foreignObject>
        <foreignObject x={820} y={356} width={305} height={60}>
          <div style={{fontFamily: FONT_MONO, fontSize: 18, color: '#A6ECFF', lineHeight: 1.25, textAlign: 'right', userSelect: 'none'}}>
            <div style={{color: '#E8BE5E', fontWeight: 700}}>FLUX 3.84×10²⁶ W</div>
            <div>PHASE LOCK · 99.4%</div>
          </div>
        </foreignObject>
        <foreignObject x={455} y={834} width={460} height={36}>
          <div style={{fontFamily: FONT_MONO, fontSize: 17, color: '#8EE8FF', textAlign: 'center', letterSpacing: '0.06em', whiteSpace: 'nowrap', userSelect: 'none'}}>
            SPAN 2.48 AU · TRUSS LATTICE MK-IV
          </div>
        </foreignObject>
      </g>

      {/* RIGHT BAY: Holographic Orbital Well Frame */}
      <g>
        <circle cx={1435} cy={596} r={222} fill="rgba(6, 18, 38, 0.72)" stroke="#4892D0" strokeWidth={2} />
        <circle cx={1435} cy={596} r={206} fill="none" stroke="#6CE2FF" strokeWidth={1.2} strokeDasharray="4 8" opacity={0.55} />
        {Array.from({length: 16}, (_, i) => {
          const ang = (i * Math.PI) / 8;
          return (
            <line
              key={i}
              x1={1435 + Math.cos(ang) * 208}
              y1={596 + Math.sin(ang) * 208}
              x2={1435 + Math.cos(ang) * 220}
              y2={596 + Math.sin(ang) * 220}
              stroke="#7EE6FF"
              strokeWidth={i % 4 === 0 ? 2.4 : 1.2}
              opacity={0.75}
            />
          );
        })}
      </g>

      {/* Header bar metadata (preserves codeId + optional label without overlapping portrait HTML title) */}
      <foreignObject x={210} y={headerY} width={910} height={54}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            height: '100%',
            userSelect: 'none',
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
            <span style={{fontFamily: FONT_MONO, fontSize: 22, fontWeight: 700, color: '#8EE8FF', letterSpacing: '0.08em'}}>
              {codeId}
            </span>
            {label ? (
              <span style={{fontFamily: FONT_SANS, fontSize: 28, fontWeight: 800, color: '#FFFFFF'}}>{label}</span>
            ) : null}
          </div>
          <span style={{fontFamily: FONT_MONO, fontSize: 17, color: '#E8BE5E', letterSpacing: '0.08em'}}>
            SEC-04 // HELIO-SCHEMATIC
          </span>
        </div>
      </foreignObject>
      <foreignObject x={1185} y={headerY} width={530} height={54}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            height: '100%',
            fontFamily: FONT_MONO,
            fontSize: 18,
            color: '#8EE8FF',
            userSelect: 'none',
          }}
        >
          <span>ORBITAL SHELL PROJECTION</span>
          <span style={{color: '#E8BE5E'}}>LIVE TELEMETRY</span>
        </div>
      </foreignObject>
    </g>
  );
};
