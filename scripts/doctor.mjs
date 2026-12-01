import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT} from './style-catalog.mjs';
import {MOOD_TO_BGM} from './make.mjs';

const failures = [];
const check = (label, fn) => {
  try {
    const detail = fn();
    console.log(`[OK]   ${label}: ${detail}`);
  } catch (err) {
    failures.push(`${label}: ${err.message}`);
    console.error(`[FAIL] ${label}: ${err.message}`);
  }
};

check('Node >= 20', () => {
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 20) throw new Error(`found ${process.version}`);
  return process.version;
});

check('ffmpeg', () => execFileSync('ffmpeg', ['-version'], {encoding: 'utf8'}).split('\n')[0]);
check('ffprobe', () => execFileSync('ffprobe', ['-version'], {encoding: 'utf8'}).split('\n')[0]);

check('Python venv (numpy + PIL)', () => {
  const py = path.join(REPO_ROOT, 'template/.venv/bin/python');
  if (!fs.existsSync(py)) throw new Error(`missing ${py}; run "uv sync --project template"`);
  return execFileSync(py, ['-c', 'import sys, numpy, PIL; print(sys.version.split()[0])'], {encoding: 'utf8'}).trim();
});

check('Remotion CLI', () => {
  const tplDir = path.join(REPO_ROOT, 'template');
  const bin = path.join(tplDir, 'node_modules/.bin/remotion');
  if (!fs.existsSync(bin)) throw new Error(`missing ${bin}; run "npm ci --prefix template"`);
  const out = execFileSync(bin, ['versions'], {cwd: tplDir, encoding: 'utf8'});
  const m = out.match(/On version:\s*([^\s]+)/);
  return m ? `remotion ${m[1]}` : 'remotion installed';
});

check('Bundled Mixkit BGM (5 moods)', () => {
  const bgmDir = path.join(REPO_ROOT, 'assets/audio/bgm');
  const files = [...new Set(Object.values(MOOD_TO_BGM))];
  for (const f of files) {
    if (!fs.existsSync(path.join(bgmDir, f))) throw new Error(`missing ${f}`);
  }
  return `${files.length} verified Mixkit MP3 tracks`;
});

check('LLM / TTS API key', () => {
  const hasKey = Boolean((process.env.MINIMAX_API_KEY || process.env.A2V_LLM_KEY || '').trim());
  if (!hasKey) throw new Error('missing MINIMAX_API_KEY (or A2V_LLM_KEY)');
  return 'MINIMAX_API_KEY set';
});

if (failures.length > 0) {
  console.error(`\nDoctor failed (${failures.length} issue(s)).`);
  process.exit(1);
}
console.log('\nAll prerequisites ready.');
