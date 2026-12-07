const spec = (aspect, width, height, subtitleTop, stillW, stillH) => Object.freeze({
  aspect, width, height, subtitleTop, subtitleHeight: height - subtitleTop, safeBottom: subtitleTop,
  richnessW: stillW, richnessH: stillH, contactW: stillW, contactH: stillH, stillW, stillH,
});

export const ASPECT_SPECS = Object.freeze({
  '16:9': spec('16:9', 1920, 1080, 910, 480, 270),
  '9:16': spec('9:16', 1080, 1920, 1600, 270, 480),
});

export function getAspectSpec(aspect = '16:9') {
  if (!Object.hasOwn(ASPECT_SPECS, aspect)) throw new Error(`Invalid aspect "${aspect}"; expected 16:9 or 9:16`);
  return ASPECT_SPECS[aspect];
}

export function getLayoutSpec(aspect = '16:9', subtitleMode = 'band') {
  const base = getAspectSpec(aspect);
  if (subtitleMode === 'band') return base;
  if (subtitleMode === 'none' || subtitleMode === 'overlay') {
    return Object.freeze({
      ...base,
      subtitleMode,
      subtitleTop: base.height,
      subtitleHeight: 0,
      safeBottom: base.height,
    });
  }
  throw new Error(`Invalid subtitleMode "${subtitleMode}"; expected band|overlay|none`);
}
