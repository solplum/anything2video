import React, {useLayoutEffect, useRef} from 'react';
import {useFilm} from '../../core/film';
import {NarrativeSubtitles} from '../../core/narrative/NarrativeSubtitles';
import {Vignette} from '../../core/post';
import {applyRadialSpeedBlur} from './atmosphere';
import {resolveAperture, type ApertureMode, type ApertureSpec} from './aperture';
import {mineralMoment, type MineralMoment, type MineralShot} from './direction';
import {MINERAL_TOKENS, hexRgba} from './palette';
import {drawMineralPaperGrain} from './pigment';

export interface MineralDrawContext {
  readonly ctx: CanvasRenderingContext2D;
  readonly moment: MineralMoment;
  readonly aperture: ApertureSpec;
  readonly frame: number;
  readonly width: number;
  readonly height: number;
  readonly isPortrait: boolean;
}

export interface MineralStageProps {
  readonly shots: readonly MineralShot[];
  readonly apertureMode?: ApertureMode;
  readonly highlights?: readonly string[];
  readonly drawScene: (draw: MineralDrawContext) => {
    readonly focusX?: number;
    readonly focusY?: number;
    readonly radialBlur?: number;
    readonly paperGrainAlpha?: number;
  } | void;
  readonly children?: (moment: MineralMoment, aperture: ApertureSpec) => React.ReactNode;
}

/**
 * Full-bleed procedural Canvas 2D + SVG stage for mineral-scroll.
 * Renders deterministically from `frame`, applies edge-protecting radial speed blur & mineral grain,
 * and isolates widescreen aperture bars + NarrativeSubtitles outside scene shake.
 */
export const MineralStage: React.FC<MineralStageProps> = ({
  shots,
  apertureMode = 'wide-205',
  highlights,
  drawScene,
  children,
}) => {
  const {frame, width, height, aspect, subtitleMode} = useFilm();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);

  const aperture = resolveAperture(aspect, subtitleMode, apertureMode);
  const moment = mineralMoment(frame, shots, {width, height});

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!offscreenRef.current || offscreenRef.current.width !== width || offscreenRef.current.height !== height) {
      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      offscreenRef.current = off;
    }
    const off = offscreenRef.current;
    const octx = off.getContext('2d')!;

    octx.setTransform(1, 0, 0, 1, 0, 0);
    octx.clearRect(0, 0, width, height);
    octx.fillStyle = MINERAL_TOKENS.indigo;
    octx.fillRect(0, 0, width, height);

    // Apply camera impact punch (frame-0 zoom + decoupled shake) to world canvas
    octx.save();
    if (moment.impact.active) {
      const [ox, oy] = aperture.opticalCenter;
      octx.translate(ox + moment.impact.dx, oy + moment.impact.dy);
      octx.rotate((moment.impact.rotationDeg * Math.PI) / 180);
      octx.scale(moment.impact.zoomFactor, moment.impact.zoomFactor);
      octx.translate(-ox, -oy);
    }

    const fx =
      drawScene({
        ctx: octx,
        moment,
        aperture,
        frame,
        width,
        height,
        isPortrait: aperture.isPortrait,
      }) ?? {};
    octx.restore();

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(off, 0, 0);

    const blurStrength = Math.max(moment.radialBlur, fx.radialBlur ?? 0);
    if (blurStrength > 0.025) {
      applyRadialSpeedBlur(
        ctx,
        off,
        fx.focusX ?? aperture.opticalCenter[0],
        fx.focusY ?? aperture.opticalCenter[1],
        blurStrength,
        width,
        height
      );
    }

    // Subtle cool-indigo shadow unification + procedural mineral paper grain
    ctx.fillStyle = hexRgba(MINERAL_TOKENS.indigo, 0.045);
    ctx.fillRect(0, 0, width, height);
    drawMineralPaperGrain(ctx, width, height, fx.paperGrainAlpha ?? 0.075);
  }, [frame, width, height, aperture, moment, drawScene]);

  return (
    <div
      data-mineral-phase={moment.shot.phase}
      data-mineral-shot={moment.shot.id}
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        backgroundColor: MINERAL_TOKENS.indigo,
      }}
    >
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />
      {children ? children(moment, aperture) : null}
      <Vignette strength={0.46} color="#040D16" />

      {aperture.topBarPx > 0 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width,
            height: aperture.topBarPx,
            backgroundColor: '#03080E',
            pointerEvents: 'none',
          }}
        />
      )}
      {aperture.bottomBarPx > 0 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            bottom: 0,
            width,
            height: aperture.bottomBarPx,
            backgroundColor: '#03080E',
            pointerEvents: 'none',
          }}
        />
      )}
      {subtitleMode === 'band' && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: height - aperture.safeBottom + 110,
            background: 'linear-gradient(to bottom, rgba(7,19,32,0) 0%, rgba(7,19,32,0.84) 72%, rgba(7,19,32,0.94) 100%)',
            pointerEvents: 'none',
          }}
        />
      )}
      <NarrativeSubtitles
        face="serif"
        highlights={highlights}
        accentColor="#FFA34D"
        textColor={MINERAL_TOKENS.pearl}
      />
    </div>
  );
};
