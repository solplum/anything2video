import type {SubtitleMode} from './contract';

export type AspectRatio = '16:9';

export interface AspectSpec {
  readonly aspect: AspectRatio;
  readonly width: number;
  readonly height: number;
  readonly subtitleTop: number;
  readonly subtitleHeight: number;
  readonly subtitleContentWidth: number;
  readonly subtitlePaddingX: number;
  readonly safeBottom: number;
  readonly minSubtitleFontSize: number;
  readonly maxTwoRowSubtitleFontSize: number;
  readonly minBodyFontSize: number;
}

const landscape = Object.freeze({
  aspect: '16:9',
  width: 1920,
  height: 1080,
  subtitleTop: 910,
  subtitleHeight: 170,
  subtitleContentWidth: 1752,
  subtitlePaddingX: 84,
  safeBottom: 910,
  minSubtitleFontSize: 56,
  maxTwoRowSubtitleFontSize: 56,
  minBodyFontSize: 40,
} satisfies AspectSpec);

export function getAspectSpec(aspect: AspectRatio = '16:9'): AspectSpec {
  if (aspect === '16:9') return landscape;
  throw new Error(`Unsupported aspect ratio: ${aspect}`);
}

export function aspectFromDimensions(width: number, height: number): AspectSpec {
  if (width === landscape.width && height === landscape.height) return landscape;
  throw new Error(`Unsupported composition dimensions: ${width}×${height}`);
}

export function getLayoutSpec(aspect: AspectRatio = '16:9', subtitleMode: SubtitleMode = 'band'): AspectSpec {
  const base = getAspectSpec(aspect);
  if (subtitleMode === 'band') return base;
  return Object.freeze({
    ...base,
    subtitleTop: base.height,
    subtitleHeight: 0,
    safeBottom: base.height,
  });
}
