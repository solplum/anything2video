import {createRequire} from 'node:module';
import path from 'node:path';
import {TEMPLATE_DIR} from '../../scripts/lib/catalog.mjs';

export const templateRequire = createRequire(path.join(TEMPLATE_DIR, 'package.json'));

// Compile the actual TS/TSX entry; host overrides supply frame hooks or capture standalone registration.
export function loadTemplate(entry, overrides = {}) {
  const {outputFiles} = templateRequire('esbuild').buildSync({
    entryPoints: [path.join(TEMPLATE_DIR, 'src', entry)],
    bundle: true,
    write: false,
    format: 'cjs',
    packages: 'external',
    platform: 'node',
  });
  const module = {exports: {}};
  const require = (name) => overrides[name] ?? templateRequire(name);
  new Function('module', 'exports', 'require', outputFiles[0].text)(module, module.exports, require);
  return module.exports;
}
