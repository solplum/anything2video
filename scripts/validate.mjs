import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsSrc = fs.readFileSync(path.join(__dirname, '../template/src/icons.ts'), 'utf8');
const match = iconsSrc.match(/ICON_NODES:\s*Record<string,\s*IconNodeItem\[\]>\s*=\s*(\{[\s\S]*?\});\n/);
if (!match) throw new Error('Failed to parse ICON_NODES from template/src/icons.ts');

export const ICON_WHITELIST = Object.keys(JSON.parse(match[1]));
const ICON_SET = new Set(ICON_WHITELIST);
export const MOODS = new Set(['tech', 'upbeat', 'knowledge', 'epic', 'calm']);
export const VALID_TYPES = new Set(['title', 'point', 'list', 'compare', 'steps', 'stat', 'timeline', 'quote', 'end']);

const len = (s) => [...String(s ?? '').trim()].length;
const META_RE = /(资料|来源|文献|维基)/;

function checkNoMeta(val, loc, errors) {
  if (typeof val === 'string' && META_RE.test(val)) {
    errors.push(`${loc}: contains forbidden meta-reference word (${val.match(META_RE)[0]})`);
  }
}

export function validatePlan(plan, researchSources = []) {
  const errors = [];
  if (!plan || typeof plan !== 'object') return ['plan must be an object'];
  if ('style' in plan && plan.style !== undefined) errors.push('plan must NOT contain a style field');
  if (plan.version !== 1) errors.push('version must be 1');
  if (plan.lang !== 'zh') errors.push('lang must be "zh"');
  if (typeof plan.topic !== 'string' || !plan.topic.trim()) errors.push('topic must be non-empty string');
  if (typeof plan.title !== 'string' || !plan.title.trim()) errors.push('title must be non-empty string');

  if (!plan.music || typeof plan.music !== 'object') {
    errors.push('music object missing');
  } else if (plan.music.mode === 'auto') {
    if (!MOODS.has(plan.music.mood)) errors.push(`music.mood "${plan.music.mood}" invalid`);
  } else if (plan.music.mode !== 'none' && plan.music.mode !== 'file') {
    errors.push(`music.mode "${plan.music.mode}" invalid`);
  }

  const sourceIds = new Set(
    Array.isArray(plan.sources) ? plan.sources.map((s) => s?.id).filter(Boolean) : []
  );
  if (!Array.isArray(plan.scenes)) {
    errors.push('scenes must be an array');
    return errors;
  }
  if (plan.scenes.length < 5 || plan.scenes.length > 10) {
    errors.push(`scenes.length=${plan.scenes.length} must be 5..10`);
  }
  if (plan.scenes.length > 0 && plan.scenes[0]?.type !== 'title') {
    errors.push('scenes[0].type must be "title"');
  }
  if (plan.scenes.length > 1 && plan.scenes[plan.scenes.length - 1]?.type !== 'end') {
    errors.push('last scene type must be "end"');
  }
  const middleTypes = new Set(plan.scenes.slice(1, -1).map((s) => s?.type).filter(Boolean));
  if (middleTypes.size < 3) {
    errors.push(`middle scenes must have >=3 distinct types (got ${middleTypes.size})`);
  }

  let totalNarrChars = 0;
  const seenIds = new Set();

  plan.scenes.forEach((s, idx) => {
    const pfx = `scenes[${idx}](${s?.id ?? '?'})`;
    if (!s || typeof s !== 'object') {
      errors.push(`${pfx}: must be object`);
      return;
    }
    if (typeof s.id !== 'string' || !s.id.trim()) errors.push(`${pfx}: missing id`);
    else if (seenIds.has(s.id)) errors.push(`${pfx}: duplicate id ${s.id}`);
    else seenIds.add(s.id);

    if (!VALID_TYPES.has(s.type)) errors.push(`${pfx}: invalid type "${s.type}"`);
    if (s.icon !== undefined && !ICON_SET.has(s.icon)) errors.push(`${pfx}: icon "${s.icon}" not in whitelist`);

    if (Array.isArray(s.sourceIds)) {
      for (const sid of s.sourceIds) {
        if (!sourceIds.has(sid)) errors.push(`${pfx}: sourceId "${sid}" missing from plan.sources`);
      }
    } else if (researchSources.length > 0 && s.type !== 'title' && s.type !== 'end') {
      errors.push(`${pfx}: middle scene must reference sourceIds when sources exist`);
    }

    if (!Array.isArray(s.narration) || s.narration.length === 0) {
      errors.push(`${pfx}: narration must be non-empty array of sentences`);
    } else {
      s.narration.forEach((line, li) => {
        if (typeof line !== 'string' || !line.trim()) {
          errors.push(`${pfx}.narration[${li}]: empty sentence`);
        } else {
          checkNoMeta(line, `${pfx}.narration[${li}]`, errors);
          const nLen = len(line);
          if (nLen > 24) errors.push(`${pfx}.narration[${li}]: length ${nLen} > 24 ("${line}")`);
          totalNarrChars += [...line.replace(/\s+/g, '')].length;
        }
      });
    }

    checkNoMeta(s.heading, `${pfx}.heading`, errors);
    checkNoMeta(s.sub, `${pfx}.sub`, errors);
    checkNoMeta(s.body, `${pfx}.body`, errors);
    checkNoMeta(s.label, `${pfx}.label`, errors);
    checkNoMeta(s.text, `${pfx}.text`, errors);
    checkNoMeta(s.by, `${pfx}.by`, errors);
    checkNoMeta(s.takeaway, `${pfx}.takeaway`, errors);
    if (Array.isArray(s.items)) s.items.forEach((it, k) => checkNoMeta(it?.text, `${pfx}.items[${k}].text`, errors));
    if (Array.isArray(s.steps)) s.steps.forEach((st, k) => checkNoMeta(st?.text, `${pfx}.steps[${k}].text`, errors));
    if (Array.isArray(s.events)) {
      s.events.forEach((ev, k) => {
        checkNoMeta(ev?.when, `${pfx}.events[${k}].when`, errors);
        checkNoMeta(ev?.text, `${pfx}.events[${k}].text`, errors);
      });
    }
    if (s.left) {
      checkNoMeta(s.left.label, `${pfx}.left.label`, errors);
      (s.left.points || []).forEach((pt, k) => checkNoMeta(pt, `${pfx}.left.points[${k}]`, errors));
    }
    if (s.right) {
      checkNoMeta(s.right.label, `${pfx}.right.label`, errors);
      (s.right.points || []).forEach((pt, k) => checkNoMeta(pt, `${pfx}.right.points[${k}]`, errors));
    }

    const narrCount = Array.isArray(s.narration) ? s.narration.length : 0;
    const checkHeading = (req) => {
      if (req && (typeof s.heading !== 'string' || !s.heading.trim())) errors.push(`${pfx}: heading required`);
      if (s.heading !== undefined && len(s.heading) > 14) errors.push(`${pfx}: heading length ${len(s.heading)} > 14`);
    };

    switch (s.type) {
      case 'title':
        checkHeading(true);
        if (s.sub !== undefined && len(s.sub) > 28) errors.push(`${pfx}: sub length ${len(s.sub)} > 28`);
        break;
      case 'point':
        checkHeading(true);
        if (s.body !== undefined && len(s.body) > 40) errors.push(`${pfx}: body length ${len(s.body)} > 40`);
        break;
      case 'list':
        checkHeading(true);
        if (!Array.isArray(s.items) || s.items.length < 2 || s.items.length > 5) {
          errors.push(`${pfx}: list.items must have 2..5 items`);
        } else {
          if (narrCount < s.items.length) errors.push(`${pfx}: narration.length (${narrCount}) < items.length (${s.items.length})`);
          s.items.forEach((it, k) => {
            if (!it || typeof it.text !== 'string' || !it.text.trim() || len(it.text) > 14) {
              errors.push(`${pfx}.items[${k}].text must be 1..14 chars`);
            }
            if (it?.icon !== undefined && !ICON_SET.has(it.icon)) errors.push(`${pfx}.items[${k}].icon "${it.icon}" not in whitelist`);
          });
        }
        break;
      case 'compare':
        checkHeading(false);
        if (narrCount < 2) errors.push(`${pfx}: compare requires narration.length >= 2`);
        for (const side of ['left', 'right']) {
          const col = s[side];
          if (!col || typeof col !== 'object') {
            errors.push(`${pfx}.${side} required`);
          } else {
            if (typeof col.label !== 'string' || !col.label.trim() || len(col.label) > 12) {
              errors.push(`${pfx}.${side}.label must be 1..12 chars`);
            }
            if (!Array.isArray(col.points) || col.points.length < 1 || col.points.length > 3) {
              errors.push(`${pfx}.${side}.points must have 1..3 items`);
            } else {
              col.points.forEach((pt, k) => {
                if (typeof pt !== 'string' || !pt.trim() || len(pt) > 14) {
                  errors.push(`${pfx}.${side}.points[${k}] must be 1..14 chars`);
                }
              });
            }
          }
        }
        break;
      case 'steps':
        checkHeading(false);
        if (!Array.isArray(s.steps) || s.steps.length < 3 || s.steps.length > 6) {
          errors.push(`${pfx}: steps.steps must have 3..6 items`);
        } else {
          if (narrCount < s.steps.length) errors.push(`${pfx}: narration.length (${narrCount}) < steps.length (${s.steps.length})`);
          s.steps.forEach((st, k) => {
            if (!st || typeof st.text !== 'string' || !st.text.trim() || len(st.text) > 14) {
              errors.push(`${pfx}.steps[${k}].text must be 1..14 chars`);
            }
            if (st?.icon !== undefined && !ICON_SET.has(st.icon)) errors.push(`${pfx}.steps[${k}].icon "${st.icon}" not in whitelist`);
          });
        }
        break;
      case 'stat':
        if (typeof s.value !== 'number' || !Number.isFinite(s.value)) errors.push(`${pfx}: stat.value must be finite number`);
        if (typeof s.label !== 'string' || !s.label.trim() || len(s.label) > 24) errors.push(`${pfx}: stat.label must be 1..24 chars`);
        if (s.unit !== undefined && len(s.unit) > 8) errors.push(`${pfx}: stat.unit length > 8`);
        break;
      case 'timeline':
        checkHeading(false);
        if (!Array.isArray(s.events) || s.events.length < 3 || s.events.length > 6) {
          errors.push(`${pfx}: timeline.events must have 3..6 items`);
        } else {
          if (narrCount < s.events.length) errors.push(`${pfx}: narration.length (${narrCount}) < events.length (${s.events.length})`);
          s.events.forEach((ev, k) => {
            if (!ev || typeof ev.when !== 'string' || !ev.when.trim() || len(ev.when) > 10) {
              errors.push(`${pfx}.events[${k}].when must be 1..10 chars`);
            }
            if (!ev || typeof ev.text !== 'string' || !ev.text.trim() || len(ev.text) > 14) {
              errors.push(`${pfx}.events[${k}].text must be 1..14 chars`);
            }
          });
        }
        break;
      case 'quote':
        if (typeof s.text !== 'string' || !s.text.trim() || len(s.text) > 40) errors.push(`${pfx}: quote.text must be 1..40 chars`);
        if (typeof s.by !== 'string' || !s.by.trim() || len(s.by) > 16) errors.push(`${pfx}: quote.by must be 1..16 chars`);
        break;
      case 'end':
        checkHeading(true);
        if (typeof s.takeaway !== 'string' || !s.takeaway.trim() || len(s.takeaway) > 40) {
          errors.push(`${pfx}: end.takeaway must be 1..40 chars`);
        }
        break;
    }
  });

  if (totalNarrChars < 240 || totalNarrChars > 350) {
    errors.push(`total narration length ${totalNarrChars} chars must be 240..350`);
  }
  return errors;
}
