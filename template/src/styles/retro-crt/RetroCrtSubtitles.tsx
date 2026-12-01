import React from 'react';
import {FONT_MONO, FONT_SANS, Subtitles} from '../../core';
import {CRT_COLORS} from './palette';

export const RetroCrtSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => (
  <Subtitles
    theme={{
      bandBg: CRT_COLORS.subBand,
      borderTop: '2px solid rgba(125, 255, 138, 0.45)',
      fontFamily: FONT_SANS,
      fontSize: 58,
      fontWeight: 700,
      textColor: CRT_COLORS.phosphorBright,
      accentColor: CRT_COLORS.phosphor,
      accent2Color: CRT_COLORS.amber,
      accentTextColor: '#041009',
      accent2TextColor: '#1a0f04',
      highlights,
      emphasis,
      textShadow: '0 0 12px rgba(125, 255, 138, 0.28)',
      bandDecor: (
        <div
          style={{
            position: 'absolute',
            left: 26,
            top: 10,
            fontFamily: FONT_MONO,
            fontSize: 16,
            color: CRT_COLORS.phosphorDim,
            letterSpacing: '0.12em',
          }}
        >
          CH01 // DECODER_OUT
        </div>
      ),
    }}
  />
);
