import {FONT_SANS, Subtitles, type SubtitleTheme} from '../../core';
import {DIORAMA} from './palette';

export function DioramaSubtitles({highlights, emphasis}: Pick<SubtitleTheme, 'highlights' | 'emphasis'>) {
  return <Subtitles theme={{
    bandBg: DIORAMA.cream, borderTop: `3px solid ${DIORAMA.brass}`, textColor: DIORAMA.darkWood,
    accentColor: '#eeb9a4', accent2Color: '#adc5b3', fontFamily: FONT_SANS, fontWeight: 650, highlights, emphasis,
  }} />;
}
