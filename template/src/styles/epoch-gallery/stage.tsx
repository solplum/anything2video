import React from 'react';
import {
  cameraAt,
  clamp01,
  collectProximityEvents,
  easeInOutCubic,
  easeOutCubic,
  FONT_SERIF,
  PortalWindow,
  resolveProximityTriggers,
  seg,
  svgCameraTransform,
  useFilm,
  zlerp,
  type CameraKeyframe,
  type ManifestBuilder,
  type ProximityTriggerSpec,
  type SoundEvent,
  type Timeline,
} from '../../core';
import {EraBackdrop, GALLERY_ERAS} from './eras';
import {GALLERY_PALETTE} from './palette';
import {PelicanRider, type GalleryEraId} from './pelican';

export const FRAME_W = 1040;
export const FRAME_H = 740;
export const FRAME_STEP = 1080;
export const FRAME_TOP_Y = 100;
export const PROLOGUE_X = -1140;

/** Returns world X center for gallery frame index 0..7. */
export function frameLeftX(index: number): number {
  return index * FRAME_STEP;
}

/** Deterministic beat-locked Pelican X trajectory along the exhibition gallery track. */
export function makePelicanTrajectory(timeline: Timeline): (frame: number) => number {
  const beats = timeline.beats;
  const b0 = beats[0] ?? {from: 1, to: 210};
  const exitStart = b0.from + Math.round((b0.to - b0.from) * 0.56);

  return (frame: number) => {
    if (frame <= exitStart) return -410;
    if (frame <= b0.to) {
      const p = clamp01((frame - exitStart) / Math.max(1, b0.to - exitStart));
      return -280 + 280 * p;
    }
    for (let idx = 0; idx < 7; idx++) {
      const b = beats[idx + 1];
      if (!b) break;
      if (frame <= b.to) {
        const p = clamp01((frame - b.from) / Math.max(1, b.to - b.from));
        return frameLeftX(idx) + FRAME_STEP * p;
      }
    }
    return frameLeftX(6) + FRAME_STEP;
  };
}

export function buildGalleryTriggers(timeline: Timeline): ProximityTriggerSpec[] {
  return GALLERY_ERAS.slice(0, 7).map((era, idx) => ({
    id: era.id,
    triggerX: frameLeftX(idx) + FRAME_W * 0.5,
    durationFrames: 65,
    foley: era.foley,
    gain: 0.72,
  }));
}

export function emitGalleryEvents({
  manifest,
  timeline,
  extraEvents = [],
}: {
  manifest: ManifestBuilder;
  timeline: Timeline;
  extraEvents?: readonly SoundEvent[];
}): void {
  const traj = makePelicanTrajectory(timeline);
  const triggers = buildGalleryTriggers(timeline);
  const prox = collectProximityEvents(triggers, traj, timeline.totalFrames);

  const b0 = timeline.beats[0] ?? {from: 1, to: 210};
  const bFin = timeline.beats.at(-1) ?? {from: 1471, to: timeline.totalFrames};
  const finMid = bFin.from + Math.round((bFin.to - bFin.from) * 0.48);

  manifest.eventsMany([
    {frame: Math.max(1, b0.from + 8), type: 'page_turn', gain: 0.6},
    ...prox,
    {frame: Math.min(timeline.totalFrames, bFin.from + 4), type: 'archival_swell', gain: 0.68},
    {frame: Math.min(timeline.totalFrames, finMid + 12), type: 'camera_shutter', gain: 0.75},
    {frame: Math.min(timeline.totalFrames, finMid + 46), type: 'camera_shutter', gain: 0.72},
    {frame: Math.min(timeline.totalFrames, bFin.to - 24), type: 'ding', gain: 0.65},
    ...extraEvents,
  ]);
}

export interface GalleryWallProps {
  readonly prologueQuote?: string;
  readonly prologueCredit?: string;
  readonly overviewCaption?: string;
  readonly finaleCaption?: string;
  readonly finaleDelayRatio?: number;
}

function eraTrackY(era: GalleryEraId, x: number, frame: number): number {
  if (era === 'song-bridge') {
    const lx = clamp01((x - frameLeftX(1)) / FRAME_W);
    return FRAME_TOP_Y + 472 - Math.sin(lx * Math.PI) * 52;
  }
  if (era === 'noir-stairs') {
    const lx = clamp01((x - frameLeftX(4)) / FRAME_W);
    return FRAME_TOP_Y + 628 - lx * 265;
  }
  if (era === 'pixel-quest') {
    const lx = clamp01((x - frameLeftX(5)) / FRAME_W);
    // Leap arc over waterfall chasm [0.36..0.64]
    if (lx > 0.34 && lx < 0.66) {
      const jp = (lx - 0.34) / 0.32;
      return FRAME_TOP_Y + 492 - Math.sin(jp * Math.PI) * 145;
    }
    return FRAME_TOP_Y + 492;
  }
  if (era === 'prologue') {
    return FRAME_TOP_Y + 492 + Math.sin(frame * 0.14) * 2;
  }
  return FRAME_TOP_Y + 492;
}

export const GalleryWall: React.FC<GalleryWallProps> = ({
  prologueQuote = '「人类自古以来就痴迷于画鹈鹕骑自行车。」',
  prologueCredit = '「——早在自行车被发明之前。」——《鹈鹕骑行艺术通史》，卷一',
  overviewCaption = '「截至目前，人类共提交了 7 份答卷。」',
  finaleCaption = '「鹈鹕本人对此尚未发表评论。」',
}) => {
  const spotlightId = React.useId();
  const {frame, width, height, safeBottom, timeline} = useFilm();
  const beats = timeline.beats;
  const b0 = beats[0] ?? {from: 1, to: 210};
  const bSong = beats[2] ?? {from: 391, to: 630};
  const bFin = beats.at(-1) ?? {from: 1471, to: timeline.totalFrames};

  const traj = makePelicanTrajectory(timeline);
  const pelicanX = traj(frame);
  const triggers = resolveProximityTriggers(buildGalleryTriggers(timeline), traj, timeline.totalFrames, frame);

  const scaleFit = safeBottom < height ? 0.84 : 1.0;
  const finDur = Math.max(60, bFin.to - bFin.from + 1);
  const finOverviewEnd = bFin.from + Math.round(finDur * 0.48);
  const inFinale = frame >= bFin.from;

  const songStart = bSong.from;
  const songMid = Math.round((bSong.from + bSong.to) / 2);
  const songEnd = bSong.to;

  // Tour camera trajectory (smooth lateral follow + Song bridge vignette zoom)
  const tourKeys: CameraKeyframe[] = [
    {frame: b0.from, cx: -540, cy: 500, zoom: 1.02 * scaleFit},
    {frame: b0.from + Math.round((b0.to - b0.from) * 0.65), cx: -140, cy: 500, zoom: 1.0 * scaleFit},
    {frame: songStart, cx: frameLeftX(1) + 220, cy: 500, zoom: 1.0 * scaleFit},
    {frame: songMid, cx: frameLeftX(1) + 540, cy: 515, zoom: 1.92 * scaleFit},
    {frame: songEnd, cx: frameLeftX(1) + 880, cy: 500, zoom: 1.0 * scaleFit},
    {frame: Math.max(songEnd + 1, bFin.from - 1), cx: frameLeftX(6) + 1160, cy: 500, zoom: 1.08 * scaleFit},
  ];
  const tourCam = frame < bFin.from
    ? (() => {
        const keyCam = cameraAt(frame, tourKeys);
        const followCx = pelicanX > -200 && (frame < songStart || frame > songEnd) ? pelicanX + 80 : keyCam.cx;
        return {
          ...keyCam,
          cx: Math.max(-540, Math.min(frameLeftX(6) + 1160, followCx)),
        };
      })()
    : {cx: 960, cy: 540, zoom: 1.0};

  // Overview 4x2 grid + finale zoom-in into Press Podium (col 3, row 1)
  const gridColW = 396;
  const gridRowH = 290;
  const gridOriginX = 168;
  const gridOriginY = 148;
  const podiumCenter = {
    cx: gridOriginX + 3 * (gridColW + 18) + gridColW * 0.5,
    cy: gridOriginY + 1 * (gridRowH + 26) + gridRowH * 0.5,
  };
  const finaleCam = inFinale
    ? cameraAt(frame, [
        {frame: bFin.from, cx: 960, cy: 510, zoom: 0.90 * scaleFit},
        {frame: finOverviewEnd - 10, cx: 960, cy: 510, zoom: 1.0 * scaleFit},
        {frame: Math.min(bFin.to, finOverviewEnd + 46), cx: podiumCenter.cx, cy: podiumCenter.cy, zoom: 2.38 * scaleFit, ease: 'inOutCubic'},
        {frame: bFin.to, cx: podiumCenter.cx, cy: podiumCenter.cy, zoom: 2.48 * scaleFit},
      ])
    : {cx: 960, cy: 540, zoom: 1.0};

  const crankAngle = (frame - 1) * 0.28;
  const exitStart = b0.from + Math.round((b0.to - b0.from) * 0.56);
  const ridingInPrologue = frame <= exitStart;

  // Viewport culling range during lateral tour
  const viewHalfW = (width * 0.65) / Math.max(0.5, tourCam.zoom);
  const visMinX = tourCam.cx - viewHalfW - FRAME_W;
  const visMaxX = tourCam.cx + viewHalfW + FRAME_W;

  const tourPanels = GALLERY_ERAS.slice(0, 7).map((era, idx) => ({
    era: era.id,
    x: frameLeftX(idx),
    y: FRAME_TOP_Y,
    w: FRAME_W,
    h: FRAME_H,
  }));

  const introReveal = easeOutCubic(seg(frame, b0.from, b0.from + 34));
  const overviewQuoteOpacity = inFinale && frame <= finOverviewEnd + 10 ? easeOutCubic(seg(frame, bFin.from + 6, bFin.from + 22)) : 0;
  const twistQuoteOpacity = inFinale && frame >= finOverviewEnd + 18 ? easeOutCubic(seg(frame, finOverviewEnd + 18, finOverviewEnd + 32)) : 0;

  return (
    <div style={{position: 'relative', width, height, backgroundColor: GALLERY_PALETTE.wallDark, overflow: 'hidden'}}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <radialGradient id={spotlightId} cx="50%" cy="0%" r="100%">
            <stop offset="0%" stopColor="rgba(255, 232, 185, 0.22)" />
            <stop offset="65%" stopColor="rgba(255, 224, 170, 0.05)" />
            <stop offset="100%" stopColor="rgba(22, 20, 18, 0)" />
          </radialGradient>
        </defs>

        {!inFinale ? (
          <g transform={svgCameraTransform(tourCam, width, height)}>
            {/* Gallery wall rail & floor baseboard */}
            <line x1={-1400} y1={56} x2={8200} y2={56} stroke={GALLERY_PALETTE.wallTrim} strokeWidth={4} />
            <rect x={-1400} y={884} width={9600} height={240} fill="#100F0D" />

            {/* Prologue Museum Bookplate */}
            {PROLOGUE_X + 1100 >= visMinX && PROLOGUE_X <= visMaxX && (
              <g transform={`translate(${PROLOGUE_X} ${FRAME_TOP_Y - 20})`}>
                <rect width={1100} height={780} rx={4} fill={GALLERY_PALETTE.ivoryPaper} />
                <rect x={18} y={18} width={1064} height={744} fill="none" stroke="#C9BFA9" strokeWidth={2} />
                <rect x={26} y={26} width={1048} height={728} fill="none" stroke="#DDD5C2" strokeWidth={1} />
                {/* Sketch plate box */}
                <g transform="translate(656 76)">
                  <rect width={356} height={244} fill="#F9F5EC" stroke="#8C7F6C" strokeWidth={2} />
                  <PelicanRider
                    era="prologue"
                    x={178}
                    y={158}
                    crankAngle={crankAngle}
                    scale={ridingInPrologue ? 1.05 : 0.001}
                  />
                  <foreignObject x={10} y={200} width={336} height={36}>
                    <div style={{fontFamily: FONT_SERIF, fontSize: 20, color: GALLERY_PALETTE.ivoryMuted, textAlign: 'center'}}>
                      图一 · 鹈鹕骑行图（草本）
                    </div>
                  </foreignObject>
                </g>
                {/* Bookplate quote rendered deterministically via foreignObject */}
                <foreignObject x={64} y={258} width={556} height={300}>
                  <div style={{opacity: introReveal, fontFamily: FONT_SERIF, color: GALLERY_PALETTE.ivoryInk}}>
                    <div style={{fontSize: 42, fontWeight: 700, lineHeight: 1.4, marginBottom: 20}}>{prologueQuote}</div>
                    <div style={{fontSize: 24, color: GALLERY_PALETTE.ivoryMuted, lineHeight: 1.5}}>{prologueCredit}</div>
                  </div>
                </foreignObject>
              </g>
            )}

            {/* Visible exhibition frames + spotlight cones */}
            {tourPanels.map((panel) => {
              if (panel.x + panel.w < visMinX || panel.x > visMaxX) return null;
              const trig = triggers[panel.era];
              return (
                <g key={panel.era}>
                  <polygon
                    points={`${panel.x + panel.w * 0.5},-20 ${panel.x - 40},${panel.y + panel.h} ${panel.x + panel.w + 40},${panel.y + panel.h}`}
                    fill={`url(#${spotlightId})`}
                  />
                  <EraBackdrop
                    era={panel.era}
                    x={panel.x}
                    y={panel.y}
                    width={panel.w}
                    height={panel.h}
                    frame={frame}
                    triggered={trig?.triggered ?? false}
                    triggerProgress={trig?.progress ?? 0}
                    lod="detail"
                  />
                </g>
              );
            })}

            {/* Cross-frame Portal Windows for PelicanRider */}
            {!ridingInPrologue && (
              <>
                <PortalWindow rect={{x: PROLOGUE_X, y: FRAME_TOP_Y - 20, width: 1120, height: 780}}>
                  <PelicanRider
                    era="prologue"
                    x={pelicanX}
                    y={eraTrackY('prologue', pelicanX, frame)}
                    crankAngle={crankAngle}
                    scale={1.08}
                  />
                </PortalWindow>
                {tourPanels.map((panel) => {
                  if (panel.x + panel.w < visMinX || panel.x > visMaxX) return null;
                  const tilt = panel.era === 'noir-stairs' ? -13 : 0;
                  return (
                    <PortalWindow key={`p-${panel.era}`} rect={{x: panel.x - 20, y: panel.y, width: panel.w + 40, height: panel.h}}>
                      <PelicanRider
                        era={panel.era}
                        x={pelicanX}
                        y={eraTrackY(panel.era, pelicanX, frame)}
                        crankAngle={crankAngle}
                        scale={panel.era === 'song-bridge' ? 0.84 : 1.1}
                        tiltDeg={tilt}
                      />
                    </PortalWindow>
                  );
                })}
              </>
            )}
          </g>
        ) : (
          /* Finale 4x2 Macro Overview Wall -> Zoom into Press Podium */
          <g transform={svgCameraTransform(finaleCam, width, height)}>
            {GALLERY_ERAS.map((era, idx) => {
              const col = idx % 4;
              const row = Math.floor(idx / 4);
              const gx = gridOriginX + col * (gridColW + 18);
              const gy = gridOriginY + row * (gridRowH + 26);
              const isPodium = era.id === 'press-podium';
              const lod = isPodium && frame > finOverviewEnd ? 'detail' : 'overview';
              return (
                <g key={era.id}>
                  <EraBackdrop
                    era={era.id}
                    x={gx}
                    y={gy}
                    width={gridColW}
                    height={gridRowH}
                    frame={frame}
                    triggered={true}
                    triggerProgress={isPodium ? easeInOutCubic(seg(frame, finOverviewEnd, bFin.to)) : 1}
                    lod={lod}
                  />
                  {!isPodium && (
                    <PelicanRider
                      era={era.id}
                      x={gx + gridColW * 0.52}
                      y={gy + gridRowH * 0.66}
                      crankAngle={crankAngle}
                      scale={0.44}
                      tiltDeg={era.id === 'noir-stairs' ? -12 : 0}
                    />
                  )}
                </g>
              );
            })}
          </g>
        )}
      </svg>

      {/* Screen-space museum captions for Overview & Twist Finale */}
      {overviewQuoteOpacity > 0 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: safeBottom < height ? 190 : 72,
            display: 'flex',
            justifyContent: 'center',
            opacity: overviewQuoteOpacity,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(18, 16, 14, 0.88)',
              border: `1.5px solid ${GALLERY_PALETTE.brass}`,
              borderRadius: 10,
              padding: '14px 34px',
              fontFamily: FONT_SERIF,
              fontSize: 44,
              fontWeight: 700,
              color: GALLERY_PALETTE.captionLight,
            }}
          >
            {overviewCaption}
          </div>
        </div>
      )}

      {twistQuoteOpacity > 0 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: safeBottom < height ? 190 : 72,
            display: 'flex',
            justifyContent: 'center',
            opacity: twistQuoteOpacity,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(18, 16, 14, 0.92)',
              border: `1.5px solid ${GALLERY_PALETTE.brass}`,
              borderRadius: 10,
              padding: '14px 36px',
              fontFamily: FONT_SERIF,
              fontSize: 44,
              fontWeight: 700,
              color: GALLERY_PALETTE.captionGold,
            }}
          >
            {finaleCaption}
          </div>
        </div>
      )}
    </div>
  );
};

export function registerGalleryTexts(manifest: ManifestBuilder, timeline: Timeline, safeBottom = 1080): void {
  const b0 = timeline.beats[0] ?? {from: 1, to: 210};
  const bFin = timeline.beats.at(-1) ?? {from: 1531, to: timeline.totalFrames};
  const finDur = Math.max(60, bFin.to - bFin.from + 1);
  const finOverviewEnd = bFin.from + Math.round(finDur * 0.48);
  const capBottom = Math.min(safeBottom - 16, 860);
  const capTop = capBottom - 120;

  manifest.text({
    id: 'gallery-prologue-quote',
    text: '「人类自古以来就痴迷于画鹈鹕骑自行车。」',
    fromFrame: b0.from,
    writeEndFrame: Math.min(b0.to, b0.from + 34),
    toFrame: b0.to,
    fontSize: 42,
    box: [180, 320, 920, 480],
  });
  manifest.text({
    id: 'gallery-overview-caption',
    text: '「截至目前，人类共提交了 7 份答卷。」',
    fromFrame: bFin.from,
    writeEndFrame: Math.min(bFin.to, bFin.from + 20),
    toFrame: Math.min(bFin.to, finOverviewEnd + 10),
    fontSize: 44,
    box: [420, capTop, 1500, capBottom],
  });
  manifest.text({
    id: 'gallery-finale-twist',
    text: '「鹈鹕本人对此尚未发表评论。」',
    fromFrame: Math.min(bFin.to, finOverviewEnd + 18),
    writeEndFrame: Math.min(bFin.to, finOverviewEnd + 28),
    toFrame: bFin.to,
    fontSize: 44,
    box: [420, capTop, 1500, capBottom],
  });
}
