import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {BGM_DIR, MOOD_TO_BGM, TEMPLATE_DIR, VENV_PYTHON} from './catalog.mjs';

import {resolveStaticBeatGrid} from './voice.mjs';

const python = VENV_PYTHON;
const available = (bin, args, options = {}) => spawnSync(bin, args, {stdio: 'ignore', timeout: 10000, ...options}).status === 0;
const pythonModule = (module) => available(python, ['-c', `import ${module}`]);
const uvPython = process.platform === 'win32' ? 'template/.venv/Scripts/python.exe' : 'template/.venv/bin/python';
const uvInstall = (module) => `uv pip install --python ${uvPython} ${module}`;

export async function runDoctor() {
  const failures = [];
  const check = async (label, fn) => {
    try {
      const detail = await fn();
      console.log(`[OK]   ${label}: ${detail}`);
    } catch (err) {
      failures.push(`${label}: ${err.message}`);
      console.error(`[FAIL] ${label}: ${err.message}`);
    }
  };

  console.log('Core Prerequisites');
  await check('Node >= 20', () => {
    const major = Number(process.versions.node.split('.')[0]);
    if (major < 20) throw new Error(`found ${process.version}`);
    return process.version;
  });

  await check('ffmpeg', () => execFileSync('ffmpeg', ['-version'], {encoding: 'utf8'}).split('\n')[0]);
  await check('ffprobe', () => execFileSync('ffprobe', ['-version'], {encoding: 'utf8'}).split('\n')[0]);

  await check('Python venv (numpy, scipy, PIL, soundfile, pyloudnorm, edge_tts)', () => {
    if (!fs.existsSync(python)) throw new Error(`missing ${python}; run "uv sync --project template"`);
    return execFileSync(
      python,
      ['-c', 'import sys, numpy, scipy, PIL, soundfile, pyloudnorm, edge_tts; print(sys.version.split()[0])'],
      {encoding: 'utf8'}
    ).trim();
  });

  await check('Remotion CLI & Renderer', () => {
    const bin = path.join(TEMPLATE_DIR, 'node_modules/.bin', process.platform === 'win32' ? 'remotion.cmd' : 'remotion');
    if (!fs.existsSync(bin)) throw new Error(`missing ${bin}; run "npm ci --prefix template"`);
    execFileSync(process.execPath, ['-e', "require('@remotion/renderer')"], {cwd: TEMPLATE_DIR, stdio: 'pipe'});
    const out = process.platform === 'win32'
      ? execFileSync(process.execPath, [path.join(TEMPLATE_DIR, 'node_modules/@remotion/cli/remotion-cli.js'), 'versions'], {cwd: TEMPLATE_DIR, encoding: 'utf8'})
      : execFileSync(bin, ['versions'], {cwd: TEMPLATE_DIR, encoding: 'utf8'});
    const m = out.match(/On version:\s*([^\s]+)/);
    return m ? `remotion ${m[1]}` : 'remotion installed';
  });

  await check('Bundled Mixkit BGM and beat_grid.json', () => {
    const files = [...new Set(Object.values(MOOD_TO_BGM))];
    for (const f of files) {
      if (f.startsWith('wx-')) throw new Error(`forbidden wx-* track: ${f}`);
      if (!fs.existsSync(path.join(BGM_DIR, f))) throw new Error(`missing ${f}`);
    }
    for (const mood of Object.keys(MOOD_TO_BGM)) resolveStaticBeatGrid(mood);
    return `${files.length} verified Mixkit MP3 tracks with offline beat grids`;
  });

  await check('Self-hosted fonts (template/public/fonts)', () => {
    const required = [
      'NotoSansSC.ttf',
      'NotoSerifSC[wght].ttf',
      'Audiowide-Regular.ttf',
      'Orbitron[wght].ttf',
    ];
    for (const f of required) {
      const fp = path.join(TEMPLATE_DIR, 'public/fonts', f);
      if (!fs.existsSync(fp)) throw new Error(`missing font ${fp}`);
    }
    return `${required.length} fonts present`;
  });

  await check('Stroke data (hanzi-writer-data + hersheytext)', () => {
    const hwPath = path.join(TEMPLATE_DIR, 'node_modules/hanzi-writer-data/天.json');
    if (!fs.existsSync(hwPath)) throw new Error('missing hanzi-writer-data/天.json');
    const tian = JSON.parse(fs.readFileSync(hwPath, 'utf8'));
    if (!Array.isArray(tian.strokes) || !Array.isArray(tian.medians)) {
      throw new Error('invalid hanzi-writer-data/天.json');
    }
    const htPath = path.join(TEMPLATE_DIR, 'node_modules/hersheytext/hersheytext.min.json');
    if (!fs.existsSync(htPath)) throw new Error('missing hersheytext/hersheytext.min.json');
    const ht = JSON.parse(fs.readFileSync(htPath, 'utf8'));
    if (!ht?.futural?.chars?.length) throw new Error('invalid hersheytext.min.json');
    return `hanzi-writer-data (${tian.strokes.length} strokes for 天) + hersheytext (${Object.keys(ht).length} fonts)`;
  });

  await check('Geo vector data (d3-geo + world-atlas)', () => {
    execFileSync(
      process.execPath,
      ['--input-type=module', '-e', "import 'd3-geo'; import 'd3-interpolate'; import 'topojson-client';"],
      {cwd: TEMPLATE_DIR, stdio: 'pipe'},
    );
    const atlasFile = 'world-atlas/countries-110m.json';
    const atlasPath = path.join(TEMPLATE_DIR, 'node_modules', atlasFile);
    const {size} = fs.statSync(atlasPath);
    if (size >= 200_000) throw new Error(`${atlasFile} is ${size} bytes, expected under 200 KB`);
    const atlas = JSON.parse(fs.readFileSync(atlasPath, 'utf8'));
    const countries = atlas?.objects?.countries;
    if (atlas?.type !== 'Topology' || !Array.isArray(atlas.arcs) || !atlas.arcs.length ||
        countries?.type !== 'GeometryCollection' || !Array.isArray(countries.geometries) || !countries.geometries.length) {
      throw new Error(`invalid country topology in ${atlasFile}`);
    }
    return `d3-geo, d3-interpolate, topojson-client and ${atlasFile} (${size} bytes)`;
  });

  await check('Remotion Browser', async () => {
    const out = execFileSync(
      process.execPath,
      [
        '-e',
        "const r = require('@remotion/renderer'); r.ensureBrowser({logLevel:'error'}).then(x => { console.log(JSON.stringify(x)); process.exit(0); }).catch(e => { console.error(e); process.exit(1); });",
      ],
      {cwd: TEMPLATE_DIR, encoding: 'utf8'}
    ).trim();
    const res = JSON.parse(out.split('\n').pop());
    if (!res?.path || !fs.existsSync(res.path)) throw new Error('Remotion browser executable missing');
    return `${res.type} (${path.basename(res.path)})`;
  });

  console.log('\nOn-Demand Capabilities');
  const optional = (label, ready, hint) => console.log(
    ready ? `[OK]   ${label}` : `[OPT]  ${label}: ${hint}`
  );
  optional('edge-tts (zero-key)', pythonModule('edge_tts'), 'uv sync --project template');
  for (const key of ['MINIMAX_API_KEY', 'OPENAI_API_KEY', 'ELEVENLABS_API_KEY', 'GEMINI_API_KEY'])
    optional(key, Boolean(process.env[key]?.trim()), `export ${key}=<your-key>`);
  optional('@remotion/three + three', available(process.execPath, ['-e',
    "require.resolve('@remotion/three'); require.resolve('three')"], {cwd: TEMPLATE_DIR}),
    'npm install --prefix template @remotion/three@4.0.507 three');
  optional('blender', available('blender', ['--version']), 'brew install --cask blender; add the blender binary to PATH');
  for (const module of ['whisperx', 'librosa']) optional(module, pythonModule(module), uvInstall(module));
  optional('PDF extractor (pdftotext / pypdf)', available('pdftotext', ['-v']) || pythonModule('pypdf'),
    `brew install poppler or ${uvInstall('pypdf')}`);

  if (failures.length > 0) {
    throw new Error(`Doctor failed (${failures.length} issue(s)):\n- ${failures.join('\n- ')}`);
  }
  console.log('\nAll prerequisites ready.');
}
