import {
  CATALOG,
  REPO_ROOT,
  STYLES,
  VALID_STYLE_IDS,
  generateDocsAndSamples,
  getStyleMeta,
  isEntrypoint,
  resolveStyleId,
} from './lib/catalog.mjs';

export {CATALOG, REPO_ROOT, STYLES, VALID_STYLE_IDS, generateDocsAndSamples, getStyleMeta, resolveStyleId};

if (isEntrypoint(import.meta.url) && process.argv.includes('--generate')) {
  generateDocsAndSamples();
  console.log(`Updated samples/manifest.json, samples/index.html, and README.md (${STYLES.length} styles)`);
}
