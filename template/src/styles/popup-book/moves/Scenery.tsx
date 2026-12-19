import React, {useMemo} from 'react';
import {mixHex, POPUP_PALETTE, type PopUpLightPreset} from '../palette';
import {type PaintCardContext, type Point2D} from '../paperPrint';
import {makeRectPoints, makePinePoints, makeArchGatePoints} from '../structures/geometry';
import {PopUpSlottedCross} from '../structures/Cards';
import {type ReliefLayerSpec, PopUpReliefStack} from '../structures/ReliefStack';

export interface PopUpPineTreeProps {
  readonly position?: readonly [number, number, number];
  readonly scale?: number;
  readonly enterFrame?: number;
  readonly seed?: string | number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpPineTree: React.FC<PopUpPineTreeProps> = ({
  position = [0, -1.35, 0],
  scale = 1,
  enterFrame = 1,
  seed = 'pine',
  lightPreset = 'golden-hour',
}) => {
  const pts = useMemo(() => makePinePoints(1.45 * scale, 2.55 * scale, 3), [scale]);
  const paint = useMemo(
    () => (P: PaintCardContext) => {
      P.fill(POPUP_PALETTE.celadon, 0.05);
      P.layer((g, b) => {
        g.fillStyle = POPUP_PALETTE.warmUmber;
        g.fillRect(-b.w * 0.08, 0, b.w * 0.16, b.h * 0.22);
      });
      P.layer((g, b) => {
        g.fillStyle = mixHex(POPUP_PALETTE.celadon, '#9eb48c', 0.45);
        g.beginPath();
        g.moveTo(0, b.h * 0.96);
        g.lineTo(b.w * 0.26, b.h * 0.62);
        g.lineTo(-b.w * 0.2, b.h * 0.62);
        g.closePath();
        g.fill();
      });
      P.layer((g, b) => {
        g.fillStyle = POPUP_PALETTE.pineNeedle;
        g.beginPath();
        g.moveTo(0, b.h * 0.54);
        g.lineTo(b.w * 0.4, b.h * 0.22);
        g.lineTo(-b.w * 0.34, b.h * 0.22);
        g.closePath();
        g.fill();
      });
    },
    []
  );

  return (
    <PopUpSlottedCross
      pts={pts}
      position={position}
      enterFrame={enterFrame}
      baseColor={POPUP_PALETTE.celadon}
      paint={paint}
      seed={seed}
      swayAmp={0.015}
      swayPhase={typeof seed === 'number' ? seed : String(seed).length * 0.7}
      lightPreset={lightPreset}
    />
  );
};

export interface PopUpLanternPostProps {
  readonly position?: readonly [number, number, number];
  readonly scale?: number;
  readonly enterFrame?: number;
  readonly seed?: string | number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpLanternPost: React.FC<PopUpLanternPostProps> = ({
  position = [0, -1.35, 0],
  scale = 1,
  enterFrame = 1,
  seed = 'lantern',
  lightPreset = 'golden-hour',
}) => {
  const pts: Point2D[] = useMemo(() => {
    const s = scale;
    return [
      [-0.12 * s, 0],
      [0.12 * s, 0],
      [0.1 * s, 1.05 * s],
      [0.32 * s, 1.08 * s],
      [0.26 * s, 1.68 * s],
      [0.44 * s, 1.72 * s],
      [0, 2.02 * s],
      [-0.44 * s, 1.72 * s],
      [-0.26 * s, 1.68 * s],
      [-0.32 * s, 1.08 * s],
      [-0.1 * s, 1.05 * s],
    ];
  }, [scale]);

  const paint = useMemo(
    () => (P: PaintCardContext) => {
      P.fill(POPUP_PALETTE.warmUmber, 0.04);
      P.layer((g, b) => {
        // Warm glowing paper lantern window inside timber frame
        g.fillStyle = '#fbe088';
        g.fillRect(-b.w * 0.2, b.h * 0.58, b.w * 0.4, b.h * 0.24);
        g.fillStyle = POPUP_PALETTE.cinnabar;
        g.fillRect(-b.w * 0.34, b.h * 0.84, b.w * 0.68, b.h * 0.06);
      });
    },
    []
  );

  return (
    <PopUpSlottedCross
      pts={pts}
      position={position}
      enterFrame={enterFrame}
      baseColor={POPUP_PALETTE.warmUmber}
      paint={paint}
      seed={seed}
      swayAmp={0.008}
      lightPreset={lightPreset}
    />
  );
};

export interface PopUpTotemPillarProps {
  readonly x: number;
  readonly z: number;
  readonly y?: number;
  readonly yaw?: number;
  readonly enterFrame?: number;
  readonly seed?: string | number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpTotemPillar: React.FC<PopUpTotemPillarProps> = ({
  x,
  z,
  y = -1.35,
  yaw = 0,
  enterFrame = 1,
  seed = 'totem',
  lightPreset = 'golden-hour',
}) => {
  const layers: ReadonlyArray<ReliefLayerSpec> = useMemo(
    () => [
      {
        pts: makeArchGatePoints(1.62, 4.4),
        color: POPUP_PALETTE.violetPaper,
        z: -0.09,
        thickness: 0.08,
        paint: (P) => {
          P.fill(POPUP_PALETTE.violetPaper, 0.05);
          P.layer((g, b) => {
            g.fillStyle = POPUP_PALETTE.ochre;
            g.fillRect(-b.w * 0.38, b.h * 0.12, b.w * 0.76, b.h * 0.06);
            g.fillRect(-b.w * 0.38, b.h * 0.68, b.w * 0.76, b.h * 0.06);
          });
        },
      },
      {
        pts: makeArchGatePoints(1.26, 3.85),
        color: POPUP_PALETTE.plum,
        z: 0.02,
        thickness: 0.075,
        paint: (P) => {
          P.fill(POPUP_PALETTE.plum, 0.05);
          P.layer((g, b) => {
            g.fillStyle = POPUP_PALETTE.antiqueGold;
            g.fillRect(-b.w * 0.14, b.h * 0.18, b.w * 0.28, b.h * 0.58);
          });
          P.layer((g, b) => {
            g.fillStyle = POPUP_PALETTE.parchment;
            g.beginPath();
            g.arc(0, b.h * 0.76, b.w * 0.14, 0, Math.PI * 2);
            g.fill();
          });
        },
      },
      {
        pts: makeRectPoints(0.84, 1.3),
        color: POPUP_PALETTE.kraft,
        z: 0.11,
        thickness: 0.065,
        paint: (P) => {
          P.fill(POPUP_PALETTE.kraft, 0.04);
          P.layer((g, b) => {
            g.fillStyle = POPUP_PALETTE.cinnabar;
            g.fillRect(-b.w * 0.28, b.h * 0.2, b.w * 0.56, b.h * 0.62);
          });
        },
      },
    ],
    []
  );

  return (
    <PopUpReliefStack
      layers={layers}
      position={[x, y, z]}
      yaw={yaw}
      enterFrame={enterFrame}
      seed={seed}
      lightPreset={lightPreset}
    />
  );
};
