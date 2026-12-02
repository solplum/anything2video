import {FONT_MONO, Subtitles, type SubtitleTheme} from '../../core';
import {PIXEL} from './palette';

export function PixelSubtitles({highlights, emphasis}: Pick<SubtitleTheme, 'highlights' | 'emphasis'>) {
  return <Subtitles theme={{
    bandBg: PIXEL.dungeon, borderTop: `4px solid ${PIXEL.gold}`,
    textColor: PIXEL.parchment, accentColor: PIXEL.mana, accent2Color: PIXEL.gold,
    fontFamily: FONT_MONO, fontWeight: 700, textShadow: `4px 4px 0 ${PIXEL.shadow}`, highlights, emphasis,
  }} />;
}
