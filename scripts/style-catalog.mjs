import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  CATALOG,
  REPO_ROOT,
  STYLES,
  VALID_STYLE_IDS,
  generateDocsAndSamples,
  getStyleMeta,
  resolveStyleId,
} from './lib/catalog.mjs';

export {CATALOG, REPO_ROOT, STYLES, VALID_STYLE_IDS, generateDocsAndSamples, getStyleMeta, resolveStyleId};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes('--generate')) {
  generateDocsAndSamples();
  console.log(`Updated samples/manifest.json, samples/index.html, and README.md (${STYLES.length} styles)`);
}
