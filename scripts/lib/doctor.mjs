import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {BGM_DIR, MOOD_TO_BGM, TEMPLATE_DIR} from './catalog.mjs';

const require = createRequire(import.meta.url);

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

  await check('Node >= 20', () => {
    const major = Number(process.versions.node.split('.')[0]);
    if (major < 20) throw new Error(`found ${process.version}`);
    return process.version;
  });

  await check('ffmpeg', () => execFileSync('ffmpeg', ['-version'], {encoding: 'utf8'}).split('\n')[0]);
  await check('ffprobe', () => execFileSync('ffprobe', ['-version'], {encoding: 'utf8'}).split('\n')[0]);

  await check('Python venv (numpy, scipy, PIL, soundfile, pyloudnorm, edge_tts)', () => {
    const py = path.join(TEMPLATE_DIR, '.venv/bin/python');
    if (!fs.existsSync(py)) throw new Error(`missing ${py}; run "uv sync --project template"`);
    return execFileSync(
      py,
      ['-c', 'import sys, numpy, scipy, PIL, soundfile, pyloudnorm, edge_tts; print(sys.version.split()[0])'],
      {encoding: 'utf8'}
    ).trim();
  });

  await check('Remotion CLI & Renderer', () => {
    const bin = path.join(TEMPLATE_DIR, 'node_modules/.bin/remotion');
    if (!fs.existsSync(bin)) throw new Error(`missing ${bin}; run "npm ci --prefix template"`);
    const out = execFileSync(bin, ['versions'], {cwd: TEMPLATE_DIR, encoding: 'utf8'});
    const m = out.match(/On version:\s*([^\s]+)/);
    return m ? `remotion ${m[1]}` : 'remotion installed';
  });

  await check('MINIMAX_API_KEY (TTS only)', () => {
    const hasKey = Boolean((process.env.MINIMAX_API_KEY || '').trim());
    if (!hasKey) throw new Error('missing MINIMAX_API_KEY');
    return 'MINIMAX_API_KEY set';
  });

  await check('Bundled Mixkit BGM (5 moods, no wx-*)', () => {
    const files = [...new Set(Object.values(MOOD_TO_BGM))];
    for (const f of files) {
      if (f.startsWith('wx-')) throw new Error(`forbidden wx-* track: ${f}`);
      if (!fs.existsSync(path.join(BGM_DIR, f))) throw new Error(`missing ${f}`);
    }
    return `${files.length} verified Mixkit MP3 tracks`;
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

  if (failures.length > 0) {
    throw new Error(`Doctor failed (${failures.length} issue(s)):\n- ${failures.join('\n- ')}`);
  }
  console.log('\nAll prerequisites ready.');
}
