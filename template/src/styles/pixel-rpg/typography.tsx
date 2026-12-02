import {FONT_MONO, type ManifestBuilder, type TextBlock, useFilm} from '../../core';
import {PIXEL} from './palette';

export interface PixelText {
  id: string; text: string; x: number; y: number; width: number;
  startFrame: number; endFrame: number; size?: number;
}
export interface PixelDialogue extends PixelText {typeEndFrame: number}
export interface PixelInventory extends PixelText {icon: InventoryIcon}

const panelStyle = {
  boxSizing: 'border-box', border: `4px solid ${PIXEL.gold}`,
  boxShadow: `0 0 0 4px ${PIXEL.shadow}, inset 0 0 0 4px ${PIXEL.bevel}, 8px 8px 0 ${PIXEL.shadow}`,
  background: PIXEL.panel, color: PIXEL.parchment, fontFamily: FONT_MONO, fontWeight: 700,
  padding: '12px 20px',
} as const;

function revealFrame(index: number, length: number, start: number, finish: number) {
  return length < 2 ? finish : start + Math.round(index * (finish - start) / (length - 1));
}

function textBlock(props: PixelText | PixelInventory, writeEndFrame: number): TextBlock {
  const {id, text, x, y, width, startFrame, endFrame, size = 48} = props;
  return {id, text, fromFrame: startFrame, toFrame: endFrame, writeEndFrame, fontSize: size,
    box: [x + ('icon' in props ? 72 : 24), y + 16, x + width - 24, y + 16 + Math.ceil(size * 1.25)]};
}

export function emitPixelTextEvents(manifest: ManifestBuilder, props: PixelText | PixelDialogue | PixelInventory) {
  const {startFrame} = props;
  const chars = Array.from(props.text);
  const finish = 'typeEndFrame' in props && chars.length ? props.typeEndFrame : startFrame;
  manifest.text(textBlock(props, finish));
  if (!('typeEndFrame' in props)) return;
  let previous = -Infinity;
  chars.forEach((ch, i) => {
    const frame = revealFrame(i, chars.length, startFrame, finish);
    if (/\s|\p{P}/u.test(ch) || frame - previous < 3) return;
    manifest.event({type: 'chip_blip', frame, gain: 0.24});
    previous = frame;
  });
}

export function RpgDialogueBox(props: PixelDialogue) {
  const {frame} = useFilm();
  const {text, x, y, width, startFrame, typeEndFrame, endFrame, size = 48} = props;
  if (frame < startFrame || frame > endFrame) return null;
  const chars = Array.from(text);
  const shown = chars.filter((_, i) => frame >= revealFrame(i, chars.length, startFrame, typeEndFrame)).join('');
  const cursor = Math.floor((frame - startFrame) / 12) % 2 === 0;
  return (
    <div style={{...panelStyle, position: 'absolute', left: x, top: y, width, fontSize: size, lineHeight: 1.25,
      whiteSpace: 'nowrap'}}>
      {shown}<span aria-hidden style={{display: 'inline-block', width: 12, height: 12, marginLeft: 8,
        background: PIXEL.gold, visibility: cursor ? 'visible' : 'hidden'}} />
    </div>
  );
}

export type InventoryIcon = 'key' | 'potion' | 'compass';
const icons: Record<InventoryIcon, readonly string[]> = {
  key: ['..ooo...', '.oggo...', '.ogo....', '..ogo...', '...ogo..', '....ogo.', '.....ogo', '......oo'],
  potion: ['..oooo..', '...oo...', '..ocoo..', '.occcoo.', '.occgoo.', '.ocgggo.', '.oggggo.', '..oooo..'],
  compass: ['..oooo..', '.ogccgo.', 'ogcccggo', 'ogcggggo', 'oggcgggo', 'oggcgggo', '.oggggo.', '..oooo..'],
};

export function PixelInventoryCard(props: PixelInventory) {
  const {frame} = useFilm();
  const {text, icon, x, y, width, startFrame, endFrame, size = 48} = props;
  if (frame < startFrame || frame > endFrame) return null;
  const colors: Record<string, string> = {o: PIXEL.shadow, g: PIXEL.gold, c: PIXEL.mana};
  return (
    <div style={{...panelStyle, position: 'absolute', left: x, top: y, width, fontSize: size,
      lineHeight: 1.25, whiteSpace: 'nowrap'}}>
      <svg aria-hidden width={32} height={32} viewBox="0 0 8 8" shapeRendering="crispEdges"
        style={{marginRight: 16, imageRendering: 'pixelated'}}>
        {icons[icon].flatMap((row, y) => Array.from(row, (cell, x) => colors[cell] &&
          <rect key={`${x},${y}`} {...{x, y}} width={1} height={1} fill={colors[cell]} />))}
      </svg>{text}
    </div>
  );
}
