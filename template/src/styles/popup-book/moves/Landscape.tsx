import React, {useMemo} from 'react';
import {useFilm} from '../../../core';
import {POPUP_PALETTE, type PopUpLightPreset, shadePaper} from '../palette';
import {type PaintCardContext} from '../paperPrint';
import {makeHillStripPoints, makeScallopedWavePoints} from '../structures/geometry';
import {buildCardMeshBundle} from '../structures/cardMesh';
import {evalPopUpHingeAngle} from '../structures/Cards';
import {type ReliefLayerSpec, PopUpReliefStack} from '../structures/ReliefStack';

export interface PopUpWaveBankProps {
  readonly z: number;
  readonly y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly phase?: number;
  readonly crests?: number;
  readonly baseHex?: string;
  readonly foamHex?: string;
  readonly enterFrame?: number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpWaveBank: React.FC<PopUpWaveBankProps> = ({
  z,
  y = -1.35,
  width = 24,
  height = 1.65,
  phase = 0.6,
  crests = 7,
  baseHex = POPUP_PALETTE.slateIndigo,
  foamHex = '#e6dec8',
  enterFrame = 1,
  lightPreset = 'golden-hour',
}) => {
  const {frame} = useFilm();
  const {angle, p} = evalPopUpHingeAngle(frame, enterFrame, 0.04);
  const pts = useMemo(() => makeScallopedWavePoints(width, height, crests, phase), [width, height, crests, phase]);
  const paint = useMemo(
    () => (P: PaintCardContext) => {
      P.fill(baseHex, 0.05);
      P.layer((g, b) => {
        // Scalloped foam lace band tucked below the wave crest
        g.fillStyle = foamHex;
        g.beginPath();
        g.moveTo(b.x0, b.y1);
        for (let i = 0; i <= 72; i++) {
          const u = i / 72;
          const x = b.x0 + u * b.w;
          const ph = ((u * crests + phase / (Math.PI * 2)) % 1 + 1) % 1;
          const yTop = b.h * (0.45 + 0.55 * Math.pow(Math.sin(ph * Math.PI), 0.72));
          g.lineTo(x, yTop - 0.14);
        }
        g.lineTo(b.x1, b.y1);
        g.closePath();
        g.fill();
      });
      P.layer((g, b) => {
        // Secondary deep current ribbon across lower third
        g.fillStyle = shadePaper(baseHex, -0.14);
        g.fillRect(b.x0, 0, b.w, b.h * 0.28);
      });
    },
    [baseHex, foamHex, crests, phase]
  );

  const bundle = useMemo(
    () =>
      buildCardMeshBundle({
        pts,
        thickness: 0.072,
        baseColor: baseHex,
        paint,
        seed: `wave-${baseHex}-${phase}`,
        folds: ['bottom'],
        edgeWidth: 0.052,
        pxPerUnit: 56,
        lightPreset,
      }),
    [pts, baseHex, paint, phase, lightPreset]
  );

  const swayX = Math.sin(frame * 0.045 + phase) * 0.16 * Math.min(1, Math.max(0, p));
  const swayZ = Math.sin(frame * 0.036 + phase) * 0.012 * Math.min(1, Math.max(0, p));

  return (
    <group position={[swayX, y, z]} rotation={[angle, 0, swayZ]}>
      <mesh geometry={bundle.geometry} material={bundle.materials} castShadow receiveShadow />
    </group>
  );
};

export interface PopUpMountainRangeProps {
  readonly z?: number;
  readonly y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly enterFrame?: number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpMountainRange: React.FC<PopUpMountainRangeProps> = ({
  z = -4.2,
  y = -1.35,
  width = 24,
  height = 3.9,
  enterFrame = 1,
  lightPreset = 'golden-hour',
}) => {
  const layers: ReadonlyArray<ReliefLayerSpec> = useMemo(
    () => [
      {
        pts: makeHillStripPoints(width, height, 0.4, 3),
        color: '#6d7788',
        z: -0.34,
        thickness: 0.075,
        paint: (P) => {
          P.fill('#6d7788', 0.05);
          P.layer((g, b) => {
            g.fillStyle = '#e7dfd0';
            g.fillRect(b.x0, b.h * 0.74, b.w, b.h * 0.28);
          });
        },
      },
      {
        pts: makeHillStripPoints(width * 0.92, height * 0.74, 2.1, 4),
        color: '#4e6268',
        z: 0,
        thickness: 0.075,
        paint: (P) => {
          P.fill('#4e6268', 0.05);
          P.layer((g, b) => {
            g.fillStyle = '#627975';
            g.fillRect(b.x0, 0, b.w, b.h * 0.36);
          });
        },
      },
      {
        pts: makeHillStripPoints(width * 0.84, height * 0.5, 4.0, 5),
        color: '#5a6e59',
        z: 0.32,
        thickness: 0.072,
        paint: (P) => {
          P.fill('#5a6e59', 0.05);
          P.layer((g, b) => {
            g.fillStyle = '#7b8c6b';
            g.fillRect(b.x0, b.h * 0.22, b.w, b.h * 0.3);
          });
        },
      },
    ],
    [width, height]
  );

  return (
    <PopUpReliefStack
      layers={layers}
      position={[0, y, z]}
      enterFrame={enterFrame}
      seed="bg-mountains"
      lightPreset={lightPreset}
    />
  );
};
