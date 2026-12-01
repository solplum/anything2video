import fs from 'node:fs';
import path from 'node:path';
import {resolveFilmContext} from './catalog.mjs';

const FORBIDDEN_META_RE = /(资料|来源|文献|维基)/;
const FORBIDDEN_LAYOUT_FIELDS = ['type', 'layout', 'scenes', 'style', 'card'];
const GENERIC_HOOK_RE = /^(大家好|今天我们来聊|欢迎来到|在这一期|本期视频)/;
const MOODS = new Set(['tech', 'upbeat', 'knowledge', 'epic', 'calm']);

const charCount = (s) => [...String(s ?? '').trim()].length;
const nonWsCount = (s) => [...String(s ?? '').replace(/\s+/g, '')].length;

export function validateScript(script, researchSources = []) {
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

  if (!Array.isArray(script.sources)) {
    errors.push('sources must be an array');
  }
  const sourceIds = new Set(Array.isArray(script.sources) ? script.sources.map((s) => s?.id).filter(Boolean) : []);
  if (researchSources.length > 0) {
    for (const rs of researchSources) {
      if (rs?.id && !sourceIds.has(rs.id)) {
        // Not strictly required to copy every unused research source, only cited ones must exist
      }
    }
  }

  if (!Array.isArray(script.beats) || script.beats.length < 3) {
    errors.push('beats must be an array with at least 3 beats');
    return errors;
  }

  let totalNarrationChars = 0;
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
        if (!sourceIds.has(sid)) {
          errors.push(`${pfx}: sourceId "${sid}" missing from script.sources`);
        }
      }
      if (researchSources.length > 0 && idx > 0 && idx < script.beats.length - 1 && b.sourceIds.length === 0) {
        errors.push(`${pfx}: factual middle beat must cite at least one sourceId when research sources exist`);
      }
    }

    if (!Array.isArray(b.narration) || b.narration.length === 0) {
      errors.push(`${pfx}: narration must be a non-empty array of lines`);
    } else {
      b.narration.forEach((line, li) => {
        if (typeof line !== 'string' || !line.trim()) {
          errors.push(`${pfx}.narration[${li}]: empty line`);
          return;
        }
        const mMeta = line.match(FORBIDDEN_META_RE);
        if (mMeta) {
          errors.push(`${pfx}.narration[${li}]: forbidden meta-narration word "${mMeta[0]}"`);
        }
        const len = charCount(line);
        if (len > 28) {
          errors.push(`${pfx}.narration[${li}]: line length ${len} > 28 ("${line}")`);
        }
        totalNarrationChars += nonWsCount(line);
      });
    }

    const visMeta = typeof b.visual === 'string' ? b.visual.match(FORBIDDEN_META_RE) : null;
    if (visMeta) errors.push(`${pfx}.visual: forbidden meta word "${visMeta[0]}"`);
  });

  if (totalNarrationChars < 200 || totalNarrationChars > 420) {
    errors.push(`total narration length ${totalNarrationChars} chars must be within 200..420`);
  }

  const firstBeat = script.beats[0];
  const firstLine = firstBeat?.narration?.[0]?.trim() || '';
  if (!firstLine) {
    errors.push('beats[0] must have a non-empty opening hook line');
  } else if (GENERIC_HOOK_RE.test(firstLine)) {
    errors.push(`beats[0].narration[0] is a generic greeting instead of a hook: "${firstLine}"`);
  }

  return errors;
}

export function renderScriptMarkdown(script, research) {
  const grounded = Boolean(research?.grounded ?? (script.sources?.length > 0));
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
  const scriptPath = path.join(runDir, 'script.json');
  if (!fs.existsSync(scriptPath)) {
    throw new Error(`script.json not found: ${scriptPath}`);
  }
  const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
  const research =
    film.researchPath && fs.existsSync(film.researchPath)
      ? JSON.parse(fs.readFileSync(film.researchPath, 'utf8'))
      : {grounded: false, sources: []};

  const errors = validateScript(script, research.sources || []);
  if (errors.length > 0) {
    throw new Error(`check-script failed (${errors.length} error(s)):\n- ${errors.join('\n- ')}`);
  }

  const scriptMdPath = path.join(runDir, 'script.md');
  fs.writeFileSync(scriptMdPath, renderScriptMarkdown(script, research));
  console.log(`[check-script] OK -> ${scriptMdPath}`);
  return {script, scriptMdPath};
}
