import React from 'react';
import {FONT_MONO, FONT_SANS, FONT_SERIF} from '../../core';
import {GALLERY_PALETTE} from './palette';
import type {GalleryEraId} from './pelican';

export interface EraFrameSpec {
  readonly id: GalleryEraId;
  readonly indexLabel: string;
  readonly title: string;
  readonly year: string;
  readonly scoreTrack: string;
  readonly foley: 'footstep_gravel' | 'scroll_unroll' | 'gong_hit' | 'speed_whoosh' | 'noir_sting' | 'chip_levelup' | 'harmonic_ping' | 'camera_shutter';
}

export const GALLERY_ERAS: readonly EraFrameSpec[] = [
  {id: 'ochre-petroglyph', indexLabel: '01', title: '洞穴岩画', year: '约前 4000', scoreTrack: 'synth:ancient', foley: 'footstep_gravel'},
  {id: 'song-bridge', indexLabel: '02', title: '宋代山水', year: '约 1000', scoreTrack: 'synth:ink', foley: 'scroll_unroll'},
  {id: 'shadow-stage', indexLabel: '03', title: '皮影戏台', year: '约 1800', scoreTrack: 'synth:shadow', foley: 'gong_hit'},
  {id: 'ukiyo-rain', indexLabel: '04', title: '浮世绘', year: '1830s', scoreTrack: 'synth:woodblock', foley: 'speed_whoosh'},
  {id: 'noir-stairs', indexLabel: '05', title: '表现主义默片', year: '1922', scoreTrack: 'synth:noir', foley: 'noir_sting'},
  {id: 'pixel-quest', indexLabel: '06', title: '8-BIT 像素游戏', year: '1980s', scoreTrack: 'synth:chiptune', foley: 'chip_levelup'},
  {id: 'vector-code', indexLabel: '07', title: '代码美学', year: '2020s', scoreTrack: 'synth:code', foley: 'harmonic_ping'},
  {id: 'press-podium', indexLabel: '08', title: '鹈鹕（本人）', year: '现场', scoreTrack: 'synth:finale', foley: 'camera_shutter'},
] as const;

export interface EraBackdropProps {
  readonly era: GalleryEraId;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly frame: number;
  readonly triggerProgress: number; // 0 before crossing, 0..1 after crossing
  readonly triggered: boolean;
  readonly lod?: 'detail' | 'overview';
}

export const EraBackdrop: React.FC<EraBackdropProps> = ({
  era,
  x,
  y,
  width,
  height,
  frame,
  triggerProgress,
  triggered,
  lod = 'detail',
}) => {
  const lampGlowId = React.useId();
  const sx = width / 1040;
  const sy = height / 740;
  const p = triggerProgress;
  const wave = Math.sin(frame * 0.08);
  const slow = Math.sin(frame * 0.035);

  return (
    <g transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
      {era === 'ochre-petroglyph' && (
        <g>
          <rect width={1040} height={740} fill={GALLERY_PALETTE.eras.petroglyph.bg} />
          <rect y={488} width={1040} height={252} fill={GALLERY_PALETTE.eras.petroglyph.ground} />
          <line x1={0} y1={488} x2={1040} y2={488} stroke="#D9A874" strokeWidth={4} />
          {/* Cave ceiling hand stencils */}
          {[140, 220, 790, 860].map((hx, idx) => (
            <g key={hx} transform={`translate(${hx} ${120 + (idx % 2) * 18})`} opacity={0.42}>
              <ellipse rx={22} ry={28} fill="#D8783A" />
              {[-14, -7, 0, 7, 14].map((fx, fi) => (
                <rect key={fi} x={fx - 2} y={-40 + Math.abs(fx) * 0.6} width={4} height={20} rx={2} fill="#D8783A" />
              ))}
            </g>
          ))}
          {/* Ochre bison & leaping hunters (react on trigger) */}
          {[220, 440, 680, 850].map((hx, idx) => {
            const leap = triggered ? Math.sin(p * Math.PI * 2 + idx) * 18 : Math.sin(frame * 0.06 + idx) * 4;
            return (
              <g key={hx} transform={`translate(${hx} ${430 - Math.max(0, leap)})`}>
                <circle cy={-38} r={8} fill="#FAF2E4" />
                <line x1={0} y1={-30} x2={0} y2={-6} stroke="#FAF2E4" strokeWidth={4} />
                <line x1={-16} y1={-22} x2={18} y2={triggered ? -34 : -18} stroke="#FAF2E4" strokeWidth={3.5} />
                <line x1={0} y1={-6} x2={-12} y2={16} stroke="#FAF2E4" strokeWidth={3.5} />
                <line x1={0} y1={-6} x2={12} y2={16} stroke="#FAF2E4" strokeWidth={3.5} />
                <line x1={16} y1={triggered ? -58 : -38} x2={26} y2={triggered ? -18 : 2} stroke="#F6C88B" strokeWidth={2.5} />
              </g>
            );
          })}
          {lod === 'detail' && (
            <g stroke="#E9D6BD" strokeWidth={2} fill="none" opacity={0.62}>
              <path d="M 190 568 Q 225 544 260 568 M 205 568 L 200 594 M 248 568 L 253 594" />
              <path d="M 600 578 Q 645 552 686 576 M 616 576 L 610 604 M 672 576 L 678 604" />
            </g>
          )}
        </g>
      )}

      {era === 'song-bridge' && (
        <g>
          <rect width={1040} height={740} fill={GALLERY_PALETTE.eras.song.bg} />
          {/* Distant misty mountain ridges */}
          <path
            d="M 0 380 Q 150 220 310 330 Q 480 110 660 280 Q 830 150 1040 310 L 1040 740 L 0 740 Z"
            fill="#C7BFA9"
            opacity={0.75}
          />
          <path
            d="M 80 420 Q 250 160 440 310 Q 590 120 790 290 Q 920 220 1040 340 L 1040 740 L 0 740 Z"
            fill="#8E8473"
            opacity={0.82}
          />
          {/* Waterfall stream */}
          <path d="M 620 190 Q 635 340 605 520 L 650 520 Q 665 340 652 190 Z" fill="#EFECE1" opacity={0.88} />
          {/* Jade river */}
          <path d="M 0 540 Q 260 495 520 535 Q 780 570 1040 520 L 1040 740 L 0 740 Z" fill={GALLERY_PALETTE.eras.song.water} />
          {/* Timber arch bridge across river */}
          <path d="M 0 492 Q 260 460 520 432 Q 780 458 1040 492" fill="none" stroke="#3D342A" strokeWidth={18} />
          <path d="M 0 486 Q 260 454 520 426 Q 780 452 1040 486" fill="none" stroke="#D7C8AE" strokeWidth={6} />
          {/* Bridge pilings */}
          {[320, 420, 620, 720].map((px) => (
            <line key={px} x1={px} y1={448} x2={px - 6} y2={620} stroke="#3A3127" strokeWidth={7} />
          ))}
          {/* Pine branch silhouette */}
          <path d="M 0 210 Q 110 195 205 245" fill="none" stroke="#26221C" strokeWidth={9} strokeLinecap="round" />
          {[90, 145, 195].map((cx, idx) => (
            <ellipse key={cx} cx={cx} cy={205 + idx * 14 + slow * 3} rx={42} ry={14} fill="#2A261F" />
          ))}
          {/* Ink swallows taking flight on trigger */}
          {lod === 'detail' &&
            [0, 1, 2].map((bi) => {
              const fly = triggered ? p * 220 : frame * 0.6;
              const bx = 540 + bi * 58 + fly * 0.45;
              const by = 180 + bi * 22 - (triggered ? p * 90 : Math.sin(frame * 0.1 + bi) * 8);
              return (
                <path
                  key={bi}
                  d={`M ${bx - 12} ${by + 4} Q ${bx} ${by - 8} ${bx + 12} ${by + 4}`}
                  fill="none"
                  stroke="#1D1A16"
                  strokeWidth={2.5}
                />
              );
            })}
          {/* Vermilion collector seal */}
          <rect x={950} y={62} width={34} height={58} rx={3} fill="#A83624" opacity={triggered ? 1 : 0.72} />
        </g>
      )}

      {era === 'shadow-stage' && (
        <g>
          <defs>
            <radialGradient id={lampGlowId} cx="50%" cy="46%" r="55%">
              <stop offset="0%" stopColor="#FFF4C2" />
              <stop offset="38%" stopColor="#E6AE4C" />
              <stop offset="78%" stopColor="#8F3C12" />
              <stop offset="100%" stopColor="#4F1C08" />
            </radialGradient>
          </defs>
          <rect width={1040} height={740} fill={`url(#${lampGlowId})`} />
          {/* Proscenium ornate stage pillars */}
          <rect x={0} y={0} width={78} height={740} fill="#361406" />
          <rect x={962} y={0} width={78} height={740} fill="#361406" />
          <path d="M 0 0 L 1040 0 L 1040 76 Q 520 120 0 76 Z" fill="#2A0F04" />
          {/* Stage floor */}
          <rect y={500} width={1040} height={240} fill="#3E1706" />
          <line x1={0} y1={500} x2={1040} y2={500} stroke="#E9B65A" strokeWidth={4} />
          {/* Glowing sun / oil-lamp pulse */}
          <circle
            cx={520}
            cy={310}
            r={(triggered ? 156 + Math.sin(p * Math.PI) * 28 : 138) + slow * 6}
            fill="#FFF0B4"
            opacity={triggered ? 0.42 : 0.28}
          />
          {/* Cutout shadow puppet sage reacting on right */}
          <g transform={`translate(835 496) rotate(${triggered ? Math.sin(p * Math.PI) * -14 : slow * 3})`}>
            <rect x={-16} y={-90} width={32} height={86} rx={8} fill="#2B1005" stroke="#D98324" strokeWidth={2.5} />
            <circle cx={0} cy={-106} r={16} fill="#A33B14" stroke="#2B1005" strokeWidth={2.5} />
            <line x1={-8} y1={-50} x2={-8} y2={160} stroke="#200B03" strokeWidth={2.5} />
          </g>
        </g>
      )}

      {era === 'ukiyo-rain' && (
        <g>
          <rect width={1040} height={740} fill={GALLERY_PALETTE.eras.ukiyo.sky} />
          {/* Mount Fuji */}
          <polygon points="240,390 520,120 800,390" fill={GALLERY_PALETTE.eras.ukiyo.fuji} />
          <polygon points="445,193 520,120 595,193 560,210 535,190 510,212 480,192" fill="#FAF5EA" />
          {/* Sea & sails */}
          <rect y={390} width={1040} height={106} fill={GALLERY_PALETTE.eras.ukiyo.sea} />
          {[320, 680].map((sxPos, i) => (
            <polygon
              key={sxPos}
              points={`${sxPos + wave * 4},428 ${sxPos + 16 + wave * 4},395 ${sxPos + 28 + wave * 4},428`}
              fill="#F5EFE2"
            />
          ))}
          {/* Coastal road & pine */}
          <rect y={496} width={1040} height={244} fill="#D8C7A0" />
          <line x1={0} y1={496} x2={1040} y2={496} stroke="#1E252B" strokeWidth={4} />
          <path d="M 110 496 Q 92 380 135 280" fill="none" stroke="#362A1F" strokeWidth={14} />
          <ellipse cx={145} cy={268} rx={78} ry={24} fill="#2A4E3C" />
          {/* Traveler whose straw hat blows away when pelican passes */}
          <g transform="translate(690 492)">
            <rect x={-12} y={-76} width={24} height={74} rx={5} fill="#365A75" stroke="#1E252B" strokeWidth={2.5} />
            <circle cx={0} cy={-90} r={11} fill="#F2DFC4" stroke="#1E252B" strokeWidth={2} />
            <g
              transform={`translate(${(triggered ? p * 180 : 0).toFixed(1)} ${(triggered ? -p * 230 : -96).toFixed(1)}) rotate(${(triggered ? p * 420 : 0).toFixed(1)})`}
            >
              <polygon points="-28,0 0,-18 28,0" fill="#D4A656" stroke="#1E252B" strokeWidth={2} />
            </g>
          </g>
          {/* Slanted ukiyo rain */}
          {lod === 'detail' && (
            <g stroke="#2B3942" strokeWidth={1.6} opacity={0.35}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
                const rx = ((i * 118 + frame * 7) % 1080) - 20;
                const ry = ((i * 83 + frame * 16) % 520);
                return <line key={i} x1={rx} y1={ry} x2={rx - 32} y2={ry + 90} />;
              })}
            </g>
          )}
        </g>
      )}

      {era === 'noir-stairs' && (
        <g>
          <rect width={1040} height={740} fill={GALLERY_PALETTE.eras.noir.bg} />
          {/* Diagonal chiaroscuro Gothic window beam */}
          <polygon points="180,80 300,80 980,740 420,740" fill={GALLERY_PALETTE.eras.noir.beam} opacity={0.86} />
          {/* Pointed Gothic window */}
          <path d="M 190 250 L 190 120 Q 240 40 290 120 L 290 250 Z" fill="#F2EAD4" stroke="#0D0B09" strokeWidth={8} />
          <line x1={240} y1={72} x2={240} y2={250} stroke="#0D0B09" strokeWidth={5} />
          <line x1={190} y1={168} x2={290} y2={168} stroke="#0D0B09" strokeWidth={5} />
          {/* Stepped Expressionist staircase */}
          <path
            d="M 0 640 L 150 640 L 150 585 L 300 585 L 300 530 L 450 530 L 450 475 L 600 475 L 600 420 L 750 420 L 750 365 L 1040 365 L 1040 740 L 0 740 Z"
            fill="#28231D"
            stroke="#0D0B09"
            strokeWidth={4}
          />
          {/* Startled silent-film bystander */}
          <g transform={`translate(790 365) rotate(${triggered ? Math.sin(p * Math.PI) * 14 : 0})`}>
            <path d="M -14 0 L -8 -74 L 8 -74 L 14 0 Z" fill="#0D0B09" />
            <circle cx={0} cy={-88} r={12} fill="#0D0B09" />
            <line x1={-8} y1={-66} x2={-26} y2={triggered ? -112 : -52} stroke="#0D0B09" strokeWidth={5} strokeLinecap="round" />
            <line x1={8} y1={-66} x2={26} y2={triggered ? -112 : -52} stroke="#0D0B09" strokeWidth={5} strokeLinecap="round" />
          </g>
        </g>
      )}

      {era === 'pixel-quest' && (
        <g>
          <rect width={1040} height={740} fill={GALLERY_PALETTE.eras.pixel.sky} />
          {/* Stepped NES mountains */}
          <polygon points="80,500 240,260 400,500" fill="#5CA3FF" />
          <polygon points="560,500 760,210 960,500" fill="#5CA3FF" />
          {/* Pixel clouds */}
          {[220, 680].map((cx, i) => (
            <g key={cx} transform={`translate(${cx + Math.round(slow * 10)} ${128 + i * 32})`}>
              <rect x={0} y={0} width={88} height={24} fill="#FFFFFF" />
              <rect x={18} y={-16} width={48} height={18} fill="#FFFFFF" />
            </g>
          ))}
          {/* Brick ground with waterfall chasm */}
          <rect x={0} y={500} width={430} height={240} fill={GALLERY_PALETTE.eras.pixel.brick} />
          <rect x={0} y={500} width={430} height={24} fill={GALLERY_PALETTE.eras.pixel.grass} />
          <rect x={610} y={500} width={430} height={240} fill={GALLERY_PALETTE.eras.pixel.brick} />
          <rect x={610} y={500} width={430} height={24} fill={GALLERY_PALETTE.eras.pixel.grass} />
          {/* Waterfall strip */}
          <rect x={430} y={500} width={180} height={240} fill="#1E4B94" />
          {[0, 1, 2, 3].map((wi) => (
            <rect
              key={wi}
              x={452 + wi * 38}
              y={500 + ((frame * 12 + wi * 48) % 190)}
              width={16}
              height={42}
              fill="#9BD4FF"
            />
          ))}
          {/* Mystery ? block that bounces & emits +1UP */}
          <g transform={`translate(500 ${280 - (triggered && p < 0.35 ? Math.sin((p / 0.35) * Math.PI) * 20 : 0)})`}>
            <rect width={56} height={56} fill="#F7C93E" stroke="#141414" strokeWidth={5} />
            <foreignObject x={0} y={4} width={56} height={48}>
              <div style={{fontFamily: FONT_MONO, fontSize: 32, fontWeight: 900, color: '#141414', textAlign: 'center'}}>?</div>
            </foreignObject>
          </g>
          {triggered && (
            <foreignObject x={460} y={210 - p * 85} width={150} height={44}>
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 28,
                  fontWeight: 900,
                  color: '#FFE768',
                  textAlign: 'center',
                  textShadow: '3px 3px 0 #141414',
                }}
              >
                +1UP
              </div>
            </foreignObject>
          )}
          {lod === 'detail' && (
            <foreignObject x={36} y={24} width={968} height={44}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontFamily: FONT_MONO,
                  fontSize: 22,
                  fontWeight: 800,
                  color: '#FFFFFF',
                  textShadow: '2px 2px 0 #141414',
                }}
              >
                <span>WORLD 06-1980s</span>
                <span>{triggered ? 'SCORE 021000' : 'SCORE 019800'}</span>
              </div>
            </foreignObject>
          )}
        </g>
      )}

      {era === 'vector-code' && (
        <g>
          <rect width={1040} height={740} fill={GALLERY_PALETTE.eras.code.bg} />
          {/* Blueprint grid */}
          <g stroke={GALLERY_PALETTE.eras.code.grid} strokeWidth={1.2}>
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <line key={`v${i}`} x1={i * 130} y1={0} x2={i * 130} y2={740} />
            ))}
            {[1, 2, 3, 4, 5].map((i) => (
              <line key={`h${i}`} x1={0} y1={i * 123} x2={1040} y2={i * 123} />
            ))}
          </g>
          {/* Golden Fibonacci spiral */}
          <path
            d="M 520 490 A 180 180 0 0 1 700 310 A 290 290 0 0 1 990 600"
            fill="none"
            stroke="#FFBE4F"
            strokeWidth={2}
            strokeDasharray="6 6"
            opacity={0.55}
          />
          {/* Ground vector baseline */}
          <line x1={0} y1={500} x2={1040} y2={500} stroke="#4AD8FF" strokeWidth={3} />
          {/* Floating dark IDE window */}
          <g transform="translate(86 64)">
            <rect width={560} height={240} rx={12} fill="#111E33" stroke="#2D5587" strokeWidth={2.5} />
            <circle cx={26} cy={22} r={6} fill="#E05C4E" />
            <circle cx={46} cy={22} r={6} fill="#E5B742" />
            <circle cx={66} cy={22} r={6} fill="#46B86C" />
            <foreignObject x={24} y={48} width={512} height={180}>
              <div style={{fontFamily: FONT_MONO, fontSize: 18, lineHeight: 1.55, color: '#CFE2FF'}}>
                <div>
                  <span style={{color: '#7CE0FF'}}>&lt;PortalWindow</span> rect={'{era.bounds}'}&gt;
                </div>
                <div style={{paddingLeft: 18}}>
                  <span style={{color: '#FFBE4F'}}>&lt;PelicanRider</span> x={'{' + Math.round(frame * 3.5) + '}'} /&gt;
                </div>
                <div style={{paddingLeft: 18, color: triggered ? '#6EE7B7' : '#8BA4C7'}}>
                  {triggered ? '// [READY] 30fps phase-locked' : '// compiling path geometry...'}
                </div>
                <div>
                  <span style={{color: '#7CE0FF'}}>&lt;/PortalWindow&gt;</span>
                </div>
              </div>
            </foreignObject>
          </g>
        </g>
      )}

      {era === 'press-podium' && (
        <g>
          <rect width={1040} height={740} fill={GALLERY_PALETTE.eras.podium.curtainFold} />
          {/* Pleated royal-blue curtains */}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
            <rect
              key={i}
              x={i * 80}
              y={0}
              width={44}
              height={460}
              fill={GALLERY_PALETTE.eras.podium.curtain}
              opacity={0.78}
            />
          ))}
          {/* Speaker table & empty chair */}
          <rect x={390} y={248} width={260} height={160} rx={24} fill="#491E12" stroke="#8C492B" strokeWidth={5} />
          <rect x={160} y={410} width={720} height={145} rx={10} fill={GALLERY_PALETTE.eras.podium.desk} stroke="#9E5637" strokeWidth={4} />
          {/* Brass nameplate */}
          <rect x={320} y={448} width={400} height={64} rx={8} fill="#F2ECE0" stroke={GALLERY_PALETTE.brass} strokeWidth={4} />
          <foreignObject x={320} y={454} width={400} height={54}>
            <div
              style={{
                fontFamily: FONT_SERIF,
                fontSize: 34,
                fontWeight: 700,
                color: '#1E1B18',
                textAlign: 'center',
                letterSpacing: '0.06em',
              }}
            >
              鹈鹕（本人）
            </div>
          </foreignObject>
          {/* 5 press microphones */}
          {[360, 430, 520, 610, 680].map((mx, idx) => (
            <g key={mx} transform={`translate(${mx} 410)`}>
              <line x1={0} y1={0} x2={(idx - 2) * 8} y2={-64} stroke="#1B1E24" strokeWidth={5} strokeLinecap="round" />
              <ellipse cx={(idx - 2) * 8} cy={-70} rx={8} ry={13} fill={idx === 2 ? '#C44530' : '#2E3440'} />
            </g>
          ))}
          {/* Audience silhouettes holding phones */}
          <rect y={555} width={1040} height={185} fill={GALLERY_PALETTE.eras.podium.crowd} />
          {[140, 290, 440, 590, 740, 890].map((ax, idx) => (
            <g key={ax} transform={`translate(${ax} ${640 + Math.sin(frame * 0.08 + idx) * 4})`}>
              <circle cy={-38} r={22} fill="#07090D" />
              <path d="M -36 30 Q 0 -16 36 30 Z" fill="#07090D" />
              <rect x={20} y={-56} width={14} height={24} rx={3} fill="#76A9FA" opacity={0.75} />
            </g>
          ))}
          {/* Camera flashes firing periodically in finale */}
          {lod === 'detail' && (frame % 26 < 4 || frame % 39 < 3) && (
            <g opacity={0.85}>
              <circle cx={frame % 2 === 0 ? 220 : 820} cy={580} r={86} fill={GALLERY_PALETTE.eras.podium.flash} opacity={0.35} />
              <circle cx={frame % 2 === 0 ? 220 : 820} cy={580} r={18} fill="#FFFFFF" />
            </g>
          )}
        </g>
      )}

      {/* Subtle brass frame border & inner mat */}
      <rect
        x={0}
        y={0}
        width={1040}
        height={740}
        fill="none"
        stroke={GALLERY_PALETTE.brass}
        strokeWidth={10}
      />
      <rect
        x={7}
        y={7}
        width={1026}
        height={726}
        fill="none"
        stroke={GALLERY_PALETTE.brassDark}
        strokeWidth={2}
      />
      {/* Bottom museum plaque */}
      <g transform="translate(330 752)">
        <rect width={380} height={42} rx={5} fill="#25211C" stroke={GALLERY_PALETTE.brass} strokeWidth={2} />
        <foreignObject x={6} y={4} width={368} height={34}>
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 20,
              fontWeight: 600,
              color: GALLERY_PALETTE.brassBright,
              textAlign: 'center',
              lineHeight: '34px',
            }}
          >
            {GALLERY_ERAS.find((e) => e.id === era)?.indexLabel} · {GALLERY_ERAS.find((e) => e.id === era)?.title} |{' '}
            {GALLERY_ERAS.find((e) => e.id === era)?.year}
          </div>
        </foreignObject>
      </g>
    </g>
  );
};
