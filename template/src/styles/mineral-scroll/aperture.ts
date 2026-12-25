import {getLayoutSpec, type AspectRatio, type SubtitleMode} from '../../core';

export type ApertureMode = 'full' | 'wide-205' | 'scope-239';

export interface ApertureSpec {
  readonly mode: ApertureMode;
  readonly aspect: AspectRatio;
  readonly width: number;
  readonly height: number;
  readonly topBarPx: number;
  readonly bottomBarPx: number;
  readonly visibleTop: number;
  readonly visibleBottom: number;
  readonly visibleHeight: number;
  readonly safeBottom: number;
  readonly opticalCenter: readonly [number, number];
}

/**
 * Resolve widescreen cinema aperture bars without altering Remotion composition dimensions
 * or encroaching on `getLayoutSpec()` subtitle safe zones.
 */
export function resolveAperture(
  aspect: AspectRatio,
  subtitleMode: SubtitleMode,
  mode: ApertureMode = 'wide-205'
): ApertureSpec {
  const layout = getLayoutSpec(aspect, subtitleMode);
  const {width, height, safeBottom} = layout;

  if (mode === 'full') {
    return {
      mode,
      aspect,
      width,
      height,
      topBarPx: 0,
      bottomBarPx: 0,
      visibleTop: 0,
      visibleBottom: height,
      visibleHeight: height,
      safeBottom,
      opticalCenter: [width * 0.5, height * 0.5],
    };
  }

  // Landscape cinema framing: 2.05:1 = 72px bars (matches 《过海》), 2.39:1 = 138px bars (visual-only).
  const targetBar = mode === 'scope-239' && subtitleMode === 'none' ? 138 : 72;
  const topBarPx = targetBar;
  const bottomBarPx = subtitleMode === 'band' ? Math.min(targetBar, Math.max(0, height - safeBottom)) : targetBar;
  const visibleTop = topBarPx;
  const visibleBottom = height - bottomBarPx;

  return {
    mode,
    aspect,
    width,
    height,
    topBarPx,
    bottomBarPx,
    visibleTop,
    visibleBottom,
    visibleHeight: Math.max(1, visibleBottom - visibleTop),
    safeBottom,
    opticalCenter: [width * 0.5, 0.5 * (visibleTop + visibleBottom)],
  };
}
