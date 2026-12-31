/** Canonical v9 style IDs matching styles/catalog.json. */
export const VALID_STYLE_IDS = [
  'chalkboard',
  'paper-collage',
  'popup-book',
  'guofeng',
  'shadow-puppet',
  'mineral-scroll',
  'jojo',
  'pixel-rpg',
  'cel-cartoon',
  'kinetic-type',
  'sketch-plotter',
  'anatomy',
  'math-field',
  'diorama',
  'glass-product',
  'noir-cinema',
  'prism-sizzle',
  'studio-host',
  'war-chronicle',
  'archival-parallax',
  'epoch-gallery',
  'silhouette-cinema',
  'sci-fi-chronicle',
  'storybook-life',
  'particle-echo',
  'epic-donghua',
] as const;

export type StyleId = (typeof VALID_STYLE_IDS)[number];

export const VALID_STYLE_ID_SET: ReadonlySet<string> = new Set(VALID_STYLE_IDS);
