import fs from 'node:fs';
import path from 'node:path';
import {getStyleMeta, resolveFilmContext} from './catalog.mjs';
import {filmContractFromConfig} from './contract.mjs';
import {readJson} from './files.mjs';

const FORBIDDEN_META_RE = /(资料|来源|文献|维基)/;
const FORBIDDEN_LAYOUT_FIELDS = ['type', 'layout', 'scenes', 'style', 'card'];
const GENERIC_HOOK_RE = /^(大家好|今天我们来聊|欢迎来到|在这一期|本期视频)/;
export const VISUAL_DURATION_SECONDS = {short: [4.5, 20], standard: [20, 120], long: [60, 360]};
const MOODS = new Set(['tech', 'upbeat', 'knowledge', 'epic', 'calm']);

const charCount = (s) => [...String(s ?? '').trim()].length;
const nonWsCount = (s) => [...String(s ?? '').replace(/\s+/g, '')].length;

export function spokenChunks(line) {
  return line.replace(/\{#[^}]*\}/g, '').split('|').map(s => s.trim()).filter(Boolean);
}

function sourceMap(records, label, errors) {
  const urls = new Map();
  if (!Array.isArray(records)) errors.push(`${label} must be an array`);
  else for (const rec of records) {
    if (!rec || !['id','title','url'].every(k => typeof rec[k] === 'string' && rec[k].trim()) || !URL.canParse(rec.url)) {
      errors.push(`${label}: invalid source record`);
      continue;
    }
    if (urls.has(rec.id)) errors.push(`${label}: duplicate source id ${rec.id}`);
    urls.set(rec.id, rec.url);
  }
  return urls;
}

export function narrationLanguage(beats, lang) {
  if (lang === 'zh' || lang === 'en') return lang;
  const text = (Array.isArray(beats) ? beats : []).flatMap((beat) =>
    Array.isArray(beat?.narration) ? beat.narration.filter((line) => typeof line === 'string') : []
  ).map((line) => spokenChunks(line).join('')).join('');
  const cjk = text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu)?.length ?? 0;
  return cjk > 0 && cjk >= 0.2 * nonWsCount(text) ? 'zh' : 'en';
}

export function validateScript(script, researchSources = [], options = {}) {
  const errors = [];
  if (!script || typeof script !== 'object') return ['script.json must be an object'];

  for (const field of FORBIDDEN_LAYOUT_FIELDS) {
    if (field in script && script[field] !== undefined) {
      errors.push(`script must NOT contain legacy field "${field}"`);
    }
  }

  if (script.version !== 3) errors.push(`script.version must be 3 (got ${script.version})`);
  if (typeof script.topic !== 'string' || !script.topic.trim()) errors.push('topic must be non-empty string');
  if (typeof script.title !== 'string' || !script.title.trim()) errors.push('title must be non-empty string');
  if (!MOODS.has(script.mood)) errors.push(`mood "${script.mood}" must be one of ${[...MOODS].join(', ')}`);

  const sources = sourceMap(script.sources, 'script.sources', errors);
  const research = sourceMap(researchSources, 'research.sources', errors);
  const anchors = new Set();

  const lang = narrationLanguage(script.beats, options.lang);
  const long = options.duration === 'long';
  const narrationMode = options.contract?.narrationMode ?? 'spoken';
  const isSpoken = narrationMode === 'spoken';
  const short = options.duration === 'short';
  if (short && narrationMode !== 'visual-only') errors.push('short duration requires visual-only narration');
  const minBeats = long ? 5 : 3;
  const maxLine = lang === 'zh' ? 28 : 72;
  const [minChars, maxChars] = lang === 'zh' ? (long ? [550, 2000] : [200, 420]) : (long ? [1200, 4800] : [450, 1200]);
  if (!Array.isArray(script.beats) || script.beats.length < minBeats) {
    errors.push(`beats must be an array with at least ${minBeats} beats`);
    return errors;
  }

  let totalNarrationChars = 0;
  let totalVisualSec = 0;
  const seenIds = new Set();

  script.beats.forEach((b, idx) => {
    const pfx = `beats[${idx}](${b?.id ?? '?'})`;
    if (!b || typeof b !== 'object') {
      errors.push(`${pfx}: must be object`);
      return;
    }
    for (const field of FORBIDDEN_LAYOUT_FIELDS) {
      if (field in b && b[field] !== undefined) {
        errors.push(`${pfx}: forbidden layout/skin field "${field}"`);
      }
    }
    if (typeof b.id !== 'string' || !b.id.trim()) errors.push(`${pfx}: missing id`);
    else if (seenIds.has(b.id)) errors.push(`${pfx}: duplicate id ${b.id}`);
    else seenIds.add(b.id);

    if (typeof b.intent !== 'string' || !b.intent.trim()) errors.push(`${pfx}: missing intent`);
    if (typeof b.visual !== 'string' || !b.visual.trim()) errors.push(`${pfx}: missing visual`);

    if (!Array.isArray(b.sourceIds)) {
      errors.push(`${pfx}: sourceIds must be an array`);
    } else {
      for (const sid of b.sourceIds) {
        if (!sources.has(sid)) {
          errors.push(`${pfx}: sourceId "${sid}" missing from script.sources`);
        } else if (research.size && research.get(sid) !== sources.get(sid)) {
          errors.push(`${pfx}: sourceId "${sid}" missing or URL differs from research record`);
        }
      }
      if (research.size > 0 && idx > 0 && idx < script.beats.length - 1 && b.sourceIds.length === 0) {
        errors.push(`${pfx}: factual middle beat must cite at least one sourceId when research sources exist`);
      }
    }

    if (!Array.isArray(b.narration)) {
      errors.push(`${pfx}: narration must be an array of lines`);
    } else if (isSpoken && b.narration.length === 0) {
      errors.push(`${pfx}: narration must be a non-empty array of lines`);
    } else {
      if (b.translation !== undefined) {
        if (!Array.isArray(b.translation) || b.translation.length !== b.narration.length) {
          errors.push(pfx + '.translation must match the narration line count');
        } else {
          b.translation.forEach((line, li) => {
            const original = b.narration[li];
            const parts = typeof line === 'string' ? line.split('|') : [];
            if (typeof original !== 'string' || !parts.length || parts.length !== original.split('|').length
                || parts.length !== spokenChunks(original).length || parts.some(part => !part.trim())
                || /[\r\n\u0085\u2028\u2029\v\f\x1c-\x1e]/u.test(line)) {
              errors.push(pfx + '.translation[' + li + '] requires one nonempty translation per narration segment');
            }
          });
        }
      }
      b.narration.forEach((line, li) => {
        if (typeof line !== 'string' || !line.trim()) {
          errors.push(`${pfx}.narration[${li}]: empty line`);
          return;
        }
        const normalized = spokenChunks(line);
        if (/^[#@]/.test(line.trim()) || /[\r\n\u0085\u2028\u2029\v\f\x1c-\x1e]/u.test(line) || !normalized.length) {
          errors.push(`${pfx}.narration[${li}]: reserved directive or line has no spoken chunks`);
        }
        for (const m of line.matchAll(/\{#([^}]*)\}/g)) {
          if (!/^[a-z][a-z0-9_-]{0,39}$/.test(m[1]) || anchors.has(m[1]) || !spokenChunks(line.slice(m.index + m[0].length)).length) {
            errors.push(`${pfx}.narration[${li}]: invalid or duplicate anchor ${m[1]}`);
          }
          anchors.add(m[1]);
        }
        if (line.replace(/\{#[^}]*\}/g, '').includes('{#')) errors.push(`${pfx}.narration[${li}]: unclosed anchor`);
        const spokenLine = lang === 'en' ? normalized.join(' ') : normalized.join('');
        const mMeta = spokenLine.match(FORBIDDEN_META_RE);
        if (mMeta) {
          errors.push(`${pfx}.narration[${li}]: forbidden meta-narration word "${mMeta[0]}"`);
        }
        const len = charCount(spokenLine);
        if (len > maxLine) {
          errors.push(`${pfx}.narration[${li}]: line length ${len} > ${maxLine} ("${line}")`);
        }
        totalNarrationChars += nonWsCount(spokenLine);
      });
    }

    if (b.durationSec !== undefined) {
      if (typeof b.durationSec !== 'number' || !Number.isFinite(b.durationSec) || b.durationSec < 1.5 || b.durationSec > 45) {
        errors.push(`${pfx}.durationSec: must be a finite number in 1.5..45`);
      } else {
        totalVisualSec += b.durationSec;
      }
    } else if (!isSpoken) {
      if (!Array.isArray(b.narration) || b.narration.length === 0) {
        errors.push(`${pfx}: non-spoken beat with empty narration requires durationSec`);
      } else {
        totalVisualSec += Math.max(2.5, b.narration.length * 2.2);
      }
    }

    if (b.score !== undefined) {
      if (!b.score || typeof b.score !== 'object' || Array.isArray(b.score)) {
        errors.push(`${pfx}.score: must be an object`);
      } else {
        if (typeof b.score.track !== 'string' || !b.score.track.trim()) {
          errors.push(`${pfx}.score.track: must be a non-empty string`);
        }
        if (b.score.gainDb !== undefined && (typeof b.score.gainDb !== 'number' || !Number.isFinite(b.score.gainDb))) {
          errors.push(`${pfx}.score.gainDb: must be finite`);
        }
        if (
          b.score.sourceStartSec !== undefined &&
          (typeof b.score.sourceStartSec !== 'number' || !Number.isFinite(b.score.sourceStartSec) || b.score.sourceStartSec < 0)
        ) {
          errors.push(`${pfx}.score.sourceStartSec: must be >= 0`);
        }
        if (
          b.score.crossfadeSec !== undefined &&
          (typeof b.score.crossfadeSec !== 'number' || !Number.isFinite(b.score.crossfadeSec) || b.score.crossfadeSec < 0 || b.score.crossfadeSec > 5)
        ) {
          errors.push(`${pfx}.score.crossfadeSec: must be in 0..5`);
        }
      }
    }

    if (b.era !== undefined) {
      if (!b.era || typeof b.era !== 'object' || Array.isArray(b.era) || typeof b.era.label !== 'string' || !b.era.label.trim()) {
        errors.push(`${pfx}.era: must be an object with non-empty label`);
      }
    }

    const visMeta = typeof b.visual === 'string' ? b.visual.match(FORBIDDEN_META_RE) : null;
    if (visMeta) errors.push(`${pfx}.visual: forbidden meta word "${visMeta[0]}"`);
  });

  if (isSpoken) {
    if (totalNarrationChars < minChars || totalNarrationChars > maxChars) {
      errors.push(`total narration length ${totalNarrationChars} chars must be within ${minChars}..${maxChars}`);
    }

    const firstBeat = script.beats[0];
    const firstLine = typeof firstBeat?.narration?.[0] === 'string' ? firstBeat.narration[0].trim() : '';
    const firstSpoken = firstLine ? spokenChunks(firstLine).join('') : '';
    if (!firstSpoken) {
      errors.push('beats[0] must have a non-empty opening hook line');
    } else if (GENERIC_HOOK_RE.test(firstSpoken)) {
      errors.push(`beats[0].narration[0] is a generic greeting instead of a hook: "${firstLine}"`);
    }
  } else {
    const [minSec, maxSec] = VISUAL_DURATION_SECONDS[long ? 'long' : short ? 'short' : 'standard'];
    if (totalVisualSec < minSec || totalVisualSec > maxSec) {
      errors.push(`total visual duration ${totalVisualSec.toFixed(1)}s must be within ${minSec}..${maxSec}s`);
    }
  }

  return errors;
}

export function renderScriptMarkdown(script, research) {
  const grounded = Boolean(research?.grounded && research?.sources?.length && script.sources?.length);
  const lines = [
    `# ${script.title}`,
    '',
    `- Topic: ${script.topic}`,
    `- Mood: ${script.mood}`,
    `- Grounded: ${grounded}`,
    '',
  ];
  if (!grounded) {
    lines.push('> WARNING: zero external sources retrieved; verify claims manually.', '');
  }
  lines.push('## Beats', '');
  for (const b of script.beats) {
    lines.push(`### ${b.id} — ${b.intent}`);
    if (b.durationSec !== undefined) lines.push(`- Duration: ${b.durationSec}s`);
    if (b.era?.label) lines.push(`- Era: ${b.era.label}${b.era.year ? ` (${b.era.year})` : ''}`);
    if (b.score?.track) lines.push(`- Score: ${b.score.track}`);
    if (b.sourceIds?.length) lines.push(`- Sources: ${b.sourceIds.join(', ')}`);
    lines.push(`- Visual: ${b.visual}`);
    for (const line of b.narration) lines.push(`- ${line}`);
    lines.push('');
  }
  lines.push('## Sources', '');
  for (const src of script.sources || []) {
    lines.push(`- [${src.id}] ${src.title}: ${src.url}`);
  }
  return lines.join('\n') + '\n';
}

export function runCheckScript(argv) {
  let filmArg;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--film') filmArg = argv[++i];
    else throw new Error(`Unknown flag for check-script: ${argv[i]}`);
  }
  const {film, runDir} = resolveFilmContext(filmArg);
  const {script, research} = loadValidatedScript(film, runDir);
  const scriptMdPath = path.join(runDir, 'script.md');
  fs.writeFileSync(scriptMdPath, renderScriptMarkdown(script, research));
  console.log(`[check-script] OK -> ${scriptMdPath}`);
  return {script, scriptMdPath};
}

export function loadValidatedScript(film, runDir, scriptOverride) {
  const scriptPath = path.join(runDir, 'script.json');
  if (!fs.existsSync(scriptPath)) {
    throw new Error(`script.json not found: ${scriptPath}`);
  }
  const script = scriptOverride ?? readJson(scriptPath);
  const defaultPath = path.join(path.basename(runDir) === film.style ? path.dirname(runDir) : runDir, 'research.json');
  const researchPath = path.resolve(runDir, film.researchPath ?? defaultPath);
  const research =
    researchPath && fs.existsSync(researchPath)
      ? JSON.parse(fs.readFileSync(researchPath, 'utf8'))
      : {grounded: false, sources: []};

  const contract = filmContractFromConfig(film, getStyleMeta(film.style));
  const errors = validateScript(script, research.sources ?? null, {lang: film?.lang, duration: film?.duration, contract});
  if (errors.length > 0) {
    throw new Error(`Invalid script.json (${errors.length} error(s)):\n- ${errors.join('\n- ')}`);
  }

  return {script, research};
}
