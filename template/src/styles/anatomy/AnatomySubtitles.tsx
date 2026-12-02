import {FONT_SANS, Subtitles, type SubtitleTheme} from '../../core';
import {ANATOMY} from './palette';

export function AnatomySubtitles({highlights, emphasis}: Pick<SubtitleTheme, 'highlights' | 'emphasis'>) {
  return <Subtitles theme={{
    bandBg: ANATOMY.night, borderTop: `2px solid ${ANATOMY.gridAxis}`, textColor: ANATOMY.ink,
    accentColor: ANATOMY.cyan, accent2Color: ANATOMY.amber, fontFamily: FONT_SANS, fontWeight: 650, highlights, emphasis,
  }} />;
}
