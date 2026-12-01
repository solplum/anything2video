import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {REPO_ROOT, resolveStyleId} from './style-catalog.mjs';
import {ICON_WHITELIST, validatePlan} from './validate.mjs';

const TEMPLATE_DIR = path.join(REPO_ROOT, 'template');
const BGM_DIR = path.join(REPO_ROOT, 'assets/audio/bgm');

export const MOOD_TO_BGM = {
  tech: 'staring-at-the-night-sky-168.mp3',
  upbeat: 'tapis-615.mp3',
  knowledge: 'classical-vibes-2-684.mp3',
  epic: 'echoes-188.mp3',
  calm: 'miss-you-592.mp3',
};

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function topicSlug(topic) {
  const ascii = topic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const h = sha256(topic).slice(0, 8);
  return ascii ? `${ascii}-${h}` : `topic-${h}`;
}

export function parseArgs(argv) {
  const args = {music: 'auto', rewrite: false, rerender: false, stage: 'all'};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--rewrite') {
      args.rewrite = true;
      continue;
    }
    if (k === '--rerender') {
      args.rerender = true;
      continue;
    }
    const v = argv[++i];
    if (v === undefined) throw new Error(`Missing value for ${k}`);
    if (k === '--topic') args.topic = v;
    else if (k === '--style') args.style = v;
    else if (k === '--content') args.content = v;
    else if (k === '--music') args.music = v;
    else if (k === '--out') args.out = v;
    else if (k === '--stage') args.stage = v;
    else throw new Error(`Unknown flag: ${k}`);
  }
  if (!args.topic || !args.topic.trim()) throw new Error('--topic is required');
  args.topic = args.topic.trim();
  args.style = resolveStyleId(args.style);
  if (!args.out) args.out = path.join(REPO_ROOT, 'runs', topicSlug(args.topic));
  return args;
}

export function resolveMusicTrack(musicArg, plan, bgmDir = BGM_DIR) {
  if (musicArg === 'none') return {mode: 'none', path: null, key: 'none'};
  if (musicArg === 'auto') {
    const mood = plan.music?.mood || 'knowledge';
    const file = MOOD_TO_BGM[mood];
    if (!file) throw new Error(`Unknown mood for auto music: ${mood}`);
    if (file.startsWith('wx-')) throw new Error(`Unlicensed wx-* track blocked in auto mode: ${file}`);
    const abs = path.join(bgmDir, file);
    if (!fs.existsSync(abs)) throw new Error(`Auto BGM file missing: ${abs}`);
    return {mode: 'auto', mood, path: abs, key: `auto-${mood}`};
  }
  const abs = path.resolve(musicArg);
  if (!fs.existsSync(abs)) throw new Error(`Music file not found: ${abs}`);
  return {mode: 'file', path: abs, key: `file-${sha256(abs).slice(0, 8)}`};
}

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, {headers: {'User-Agent': 'anything2video/6.0', ...headers}});
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.json();
}

async function callLlm(messages) {
  const base = (process.env.A2V_LLM_BASE || 'https://api.minimaxi.com/v1').replace(/\/+$/, '');
  const key = (process.env.A2V_LLM_KEY || process.env.MINIMAX_API_KEY || '').trim();
  const model = process.env.A2V_LLM_MODEL || 'MiniMax-M3';
  if (!key) throw new Error('Missing A2V_LLM_KEY or MINIMAX_API_KEY');

  const body = {model, messages, max_tokens: 32768, temperature: 0.35};
  if (/minimax/i.test(base)) body.reasoning_split = true;

  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {Authorization: `Bearer ${key}`, 'Content-Type': 'application/json'},
    body: JSON.stringify(body),
  });
  const txt = await res.text();
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}: ${txt.slice(0, 600)}`);
  const data = JSON.parse(txt);
  const choice = data?.choices?.[0];
  const content = choice?.message?.content;
  if (!content) throw new Error(`LLM empty content (finish_reason=${choice?.finish_reason}): ${txt.slice(0, 600)}`);
  return content;
}

function extractJsonObject(text) {
  const stripped = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenced = stripped.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1].trim() : stripped;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start < 0 || end <= start) {
    throw new Error(`LLM output did not contain a JSON object:\n${stripped.slice(0, 500)}`);
  }
  return JSON.parse(body.slice(start, end + 1));
}

async function stageResearch(runDir, topic, contentArg, rewrite) {
  const outPath = path.join(runDir, 'research.json');
  const sig = sha256(JSON.stringify({v: 3, topic, contentArg: contentArg ?? null}));
  if (!rewrite && fs.existsSync(outPath)) {
    const existing = JSON.parse(fs.readFileSync(outPath, 'utf8'));
    if (existing.inputSig === sig) return existing;
  }

  const sources = [];
  if (contentArg) {
    if (/^https?:\/\//i.test(contentArg)) {
      const res = await fetch(contentArg, {headers: {'User-Agent': 'anything2video/6.0'}});
      if (!res.ok) throw new Error(`Failed to fetch --content URL (${res.status}): ${contentArg}`);
      const text = stripHtml(await res.text()).slice(0, 12000);
      sources.push({id: `S${sources.length + 1}`, title: contentArg, url: contentArg, text});
    } else {
      const abs = path.resolve(contentArg);
      if (fs.existsSync(abs)) {
        const raw = fs.readFileSync(abs, 'utf8');
        const text = (/\.(html?|xhtml)$/i.test(abs) ? stripHtml(raw) : raw).trim().slice(0, 12000);
        if (!text) throw new Error(`--content file is empty: ${abs}`);
        sources.push({id: `S${sources.length + 1}`, title: path.basename(abs), url: `file://${abs}`, text});
      } else if (!/[\/\\]/.test(contentArg) && !/\.[a-z0-9]{1,5}$/i.test(contentArg) && contentArg.trim().length >= 20) {
        sources.push({id: `S${sources.length + 1}`, title: 'User Input Content', url: 'inline://user-content', text: contentArg.trim().slice(0, 12000)});
      } else {
        throw new Error(`--content file not found: ${abs}`);
      }
    }
  }

  const seenPageIds = new Set();
  const addWikiHits = async (query) => {
    const searchUrl = `https://zh.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json`;
    const searchData = await fetchJson(searchUrl, {'Accept-Language': 'zh-CN'});
    const hits = (searchData?.query?.search ?? []).filter((h) => !seenPageIds.has(h.pageid));
    if (hits.length === 0) return;
    const picked = hits.slice(0, 2);
    picked.forEach((h) => seenPageIds.add(h.pageid));
    const pageIds = picked.map((h) => h.pageid).join('|');
    const extUrl = `https://zh.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&pageids=${pageIds}&format=json`;
    const extData = await fetchJson(extUrl, {'Accept-Language': 'zh-CN'});
    const pages = Object.values(extData?.query?.pages ?? {});
    for (const p of pages) {
      if (!p?.extract) continue;
      sources.push({
        id: `S${sources.length + 1}`,
        title: p.title,
        url: `https://zh.wikipedia.org/wiki/${encodeURIComponent(p.title)}`,
        text: p.extract.trim().slice(0, 8000),
      });
    }
  };

  await addWikiHits(topic);

  const kwRaw = await callLlm([
    {role: 'system', content: '给出1到2个最适合在中文维基百科检索该主题核心原理、专有名词或核心人物的百科词条名，只返回JSON字符串数组，例如 ["词条1","词条2"]。'},
    {role: 'user', content: topic},
  ]);
  const stripped = kwRaw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const m = stripped.match(/\[[\s\S]*\]/);
  if (!m) throw new Error(`Research expansion did not return a JSON array: ${stripped.slice(0, 300)}`);
  const expansionTerms = JSON.parse(m[0]).filter((x) => typeof x === 'string' && x.trim()).slice(0, 2);
  for (const term of expansionTerms) {
    await addWikiHits(term.trim());
  }

  const grounded = sources.length > 0;
  const result = {inputSig: sig, topic, expansionTerms, grounded, sources};
  fs.writeFileSync(outPath, JSON.stringify(result, null, 2));
  return result;
}

function renderScriptMd(plan, research) {
  const lines = [`# ${plan.title}`, '', `- Topic: ${plan.topic}`, `- Grounded: ${research.grounded}`, ''];
  if (!research.grounded) {
    lines.push('> WARNING: zero external sources retrieved; claims in this script were not grounded in research.', '');
  }
  lines.push('## Scenes', '');
  for (const s of plan.scenes) {
    lines.push(`### ${s.id} (${s.type})`);
    if (s.sourceIds?.length) lines.push(`Sources: ${s.sourceIds.join(', ')}`);
    for (const line of s.narration) lines.push(`- ${line}`);
    lines.push('');
  }
  lines.push('## Sources', '');
  for (const src of plan.sources) {
    lines.push(`- [${src.id}] ${src.title}: ${src.url}`);
  }
  return lines.join('\n') + '\n';
}

async function stageWrite(runDir, topic, research, rewrite, metrics) {
  const outPath = path.join(runDir, 'plan.json');
  const scriptPath = path.join(runDir, 'script.md');
  const metaPath = path.join(runDir, 'plan.meta.json');
  const sig = sha256(JSON.stringify({v: 3, topic, researchSig: research.inputSig}));
  if (!rewrite && fs.existsSync(outPath) && fs.existsSync(scriptPath) && fs.existsSync(metaPath)) {
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    if (meta.sig === sig) return JSON.parse(fs.readFileSync(outPath, 'utf8'));
  }

  const t0 = Date.now();
  const sourcesText = research.sources.length
    ? research.sources.map((s) => `[${s.id}] ${s.title} (${s.url})\n${s.text.slice(0, 3500)}`).join('\n\n---\n\n')
    : '(No external sources found; stay general and avoid inventing unverified exact numbers.)';

  const systemPrompt = `你是专业中文短视频编剧与分镜师。只输出一个合法 JSON 对象，不要解释文字。
JSON schema:
{
  "version": 1,
  "topic": string,
  "lang": "zh",
  "title": string,
  "music": {"mode": "auto", "mood": "tech"|"upbeat"|"knowledge"|"epic"|"calm"},
  "sources": [{"id": "S1", "title": string, "url": string}],
  "scenes": [ ... ] // 6 to 9 scenes
}

规则（必须全部严格遵守）：
1. 不要包含任何 "style" 或 "imagePrompt" 字段。
2. scenes[0].type 必须是 "title"，最后一个必须是 "end"，中间场景至少包含 3 种不同 type。
3. 9 种场景 type（均含共用字段 id:"S01".., narration:string[], sourceIds?:string[], icon?:IconName）：
   - title: {heading(<=14字), sub?(<=28字)}
   - point: {heading(<=14字), body?(<=40字)}
   - list: {heading(<=14字), items:[{text(<=14字), icon?}](2..5个)}。硬约束：narration.length >= items.length
   - compare: {heading?(<=14字), left:{label(<=12字), points:string[](1..3条,每条<=14字)}, right:{label(<=12字), points:string[](1..3条,每条<=14字)}}。硬约束：narration.length >= 2
   - steps: {heading?(<=14字), steps:[{text(<=14字), icon?}](3..6个)}。硬约束：narration.length >= steps.length
   - stat: {value:number, decimals?:number, prefix?:string, unit?(<=8字), label(<=24字)}（仅当数字明确出现在资料中才用 stat）
   - timeline: {heading?(<=14字), events:[{when(<=10字), text(<=14字)}](3..6个)}。硬约束：narration.length >= events.length
   - quote: {text(<=40字), by(<=16字)}
   - end: {heading(<=14字), takeaway(<=40字)}
4. narration 约束：中文口语化，第 1 句就是抓人钩子。每句严格 <= 24 字（含标点）。全片 narration 总字数（不含空格）在 260–330 字之间（约 55 秒到 65 秒）。
5. icon 必须从以下白名单挑选（不可自造）：
${ICON_WHITELIST.join(', ')}
6. 事实只取自下方提供的 sources，并在每个中间场景填 sourceIds；资料里没有的具体数字不要编造。
7. 视频必须直接回答主题的核心问题或讲清核心机制；优先原理/对比/步骤镜头，不要堆砌无关冷知识。
8. 旁白和屏幕文字中禁止出现“资料”“来源”“文献”“维基”等检索过程元叙述字眼。`;

  const userPrompt = `主题：${topic}\n\n可用资料：\n${sourcesText}\n\n请生成完整的 plan.json。`;
  let llmCalls = 0;

  const raw = await callLlm([
    {role: 'system', content: systemPrompt},
    {role: 'user', content: userPrompt},
  ]);
  llmCalls++;

  let plan;
  let errors;
  try {
    plan = extractJsonObject(raw);
    errors = validatePlan(plan, research.sources);
  } catch (err) {
    errors = [String(err.message || err)];
  }

  if (errors.length > 0) {
    console.log(`[write] initial plan had ${errors.length} error(s): ${errors.join(' | ')} -> repair call...`);
    const repairRaw = await callLlm([
      {role: 'system', content: systemPrompt},
      {role: 'user', content: userPrompt},
      {role: 'assistant', content: raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()},
      {role: 'user', content: `修复以下 JSON 校验错误，只输出修复后的完整 JSON：\n- ${errors.join('\n- ')}`},
    ]);
    llmCalls++;
    plan = extractJsonObject(repairRaw);
    errors = validatePlan(plan, research.sources);
    if (errors.length > 0) {
      throw new Error(`Plan validation failed after repair:\n- ${errors.join('\n- ')}`);
    }
  }

  fs.writeFileSync(outPath, JSON.stringify(plan, null, 2));
  fs.writeFileSync(scriptPath, renderScriptMd(plan, research));
  const writeSec = Number(((Date.now() - t0) / 1000).toFixed(2));
  fs.writeFileSync(metaPath, JSON.stringify({sig, llmCalls, writeSec}, null, 2));
  metrics.llmCalls = llmCalls;
  metrics.writeSec = writeSec;
  return plan;
}

function stageVoice(runDir, plan, rewrite, metrics) {
  const outTimeline = path.join(runDir, 'timeline.json');
  const outWav = path.join(runDir, 'audio_narration.wav');
  const metaPath = path.join(runDir, 'voice.meta.json');
  const narrLines = [];
  plan.scenes.forEach((s, idx) => {
    const chTitle = (s.heading || s.label || s.type).replace(/[\r\n]/g, ' ');
    narrLines.push(`# CHAPTER ${idx + 1} ${chTitle}`);
    for (const line of s.narration) {
      narrLines.push(line.replace(/[\r\n]/g, ' ').trim());
    }
  });
  const narrText = narrLines.join('\n') + '\n';
  const sig = sha256(narrText);

  if (!rewrite && fs.existsSync(outTimeline) && fs.existsSync(outWav) && fs.existsSync(metaPath)) {
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    if (meta.sig === sig) return JSON.parse(fs.readFileSync(outTimeline, 'utf8'));
  }

  const key = (process.env.MINIMAX_API_KEY || '').trim();
  if (!key) throw new Error('Missing MINIMAX_API_KEY for voice stage');
  const pyBin = path.join(TEMPLATE_DIR, '.venv/bin/python');
  if (!fs.existsSync(pyBin)) throw new Error(`Missing Python venv at ${pyBin}`);

  const t0 = Date.now();
  const vp = path.join(runDir, 'voice_proj');
  for (const sub of ['scripts', 'script', 'src/common', 'public/assets/v']) {
    fs.mkdirSync(path.join(vp, sub), {recursive: true});
  }
  fs.writeFileSync(
    path.join(vp, 'project.json'),
    JSON.stringify({schemaVersion: 1, status: 'draft', slug: 'v', fps: 30, width: 1280, height: 720}, null, 2)
  );
  fs.writeFileSync(path.join(vp, 'src/config.ts'), `export const VIDEO = { slug: 'v', lang: 'zh' };\n`);
  fs.writeFileSync(path.join(vp, 'script/narration.txt'), narrText);
  for (const py of ['tts_build.py', 'narration_lib.py', 'voice_fx.py', 'audio_project.py']) {
    fs.copyFileSync(path.join(REPO_ROOT, 'scripts', py), path.join(vp, 'scripts', py));
  }

  execFileSync(pyBin, [path.join(vp, 'scripts/tts_build.py'), '--force'], {
    cwd: vp,
    stdio: 'inherit',
    env: {
      ...process.env,
      TTS_ENGINE: 'minimax',
      MINIMAX_SPEED: '1.15',
      LEAD: '10',
      CHAPTER_GAP: '16',
      GAP: '8',
      TAIL: '45',
    },
  });

  const rawTl = JSON.parse(fs.readFileSync(path.join(vp, 'script/timeline.json'), 'utf8'));
  fs.copyFileSync(path.join(vp, 'public/assets/v/audio_narration.wav'), outWav);

  let cursor = 0;
  const starts = plan.scenes.map((s) => {
    const first = rawTl.sentences[cursor];
    cursor += s.narration.length;
    return first ? first.from : 1;
  });

  cursor = 0;
  const sceneSpans = plan.scenes.map((s, idx) => {
    const startIdx = cursor;
    const count = s.narration.length;
    cursor += count;
    const from = idx === 0 ? 1 : Math.max(1, starts[idx] - 12);
    const to = idx === plan.scenes.length - 1 ? rawTl.total_frames : Math.max(from, starts[idx + 1] - 12 - 1);
    return {id: s.id, from, to, sentenceStartIdx: startIdx, sentenceCount: count};
  });

  const timeline = {
    fps: rawTl.fps || 30,
    totalFrames: rawTl.total_frames,
    sentences: rawTl.sentences,
    chapters: rawTl.chapters,
    sceneSpans,
  };
  fs.writeFileSync(outTimeline, JSON.stringify(timeline, null, 2));
  const voiceSec = Number(((Date.now() - t0) / 1000).toFixed(2));
  fs.writeFileSync(metaPath, JSON.stringify({sig, voiceSec}, null, 2));
  metrics.voiceSec = voiceSec;
  return timeline;
}

function stageMusic(runDir, plan, timeline, musicArg, rewrite) {
  const spec = resolveMusicTrack(musicArg, plan);
  const outWav = path.join(runDir, `audio-${spec.key}.wav`);
  const narWav = path.join(runDir, 'audio_narration.wav');
  const dur = (timeline.totalFrames / (timeline.fps || 30)).toFixed(3);

  if (!rewrite && fs.existsSync(outWav)) return {wavPath: outWav, spec};

  if (spec.mode === 'none') {
    execFileSync(
      'ffmpeg',
      ['-y', '-i', narWav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '2', outWav],
      {stdio: 'pipe'}
    );
  } else {
    const fadeOutStart = Math.max(0.5, Number(dur) - 2.5).toFixed(3);
    const filter = [
      `[0:a]aresample=48000,pan=stereo|c0=c0|c1=c1[nar_raw]`,
      `[nar_raw]asplit=2[nar][nar_sc]`,
      `[1:a]aresample=48000,atrim=0:${dur},asetpts=PTS-STARTPTS,volume=-19dB,afade=t=in:st=0:d=1.5,afade=t=out:st=${fadeOutStart}:d=2.5[bgm_base]`,
      `[bgm_base][nar_sc]sidechaincompress=threshold=0.015:ratio=3:attack=50:release=1400[bgm_duck]`,
      `[nar][bgm_duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[out]`,
    ].join(';');
    execFileSync(
      'ffmpeg',
      ['-y', '-i', narWav, '-stream_loop', '-1', '-i', spec.path, '-filter_complex', filter, '-map', '[out]', '-t', dur, '-ar', '48000', '-ac', '2', outWav],
      {stdio: 'pipe'}
    );
  }
  return {wavPath: outWav, spec};
}

function fmtSrtTime(frame, fps = 30) {
  const ms = Math.max(0, Math.round(((frame - 1) / fps) * 1000));
  const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
  const m = String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
  const rem = String(ms % 1000).padStart(3, '0');
  return `${h}:${m}:${s},${rem}`;
}

function writeSrt(timeline, outPath) {
  const blocks = [];
  let n = 1;
  for (const s of timeline.sentences) {
    for (const sub of s.subs) {
      blocks.push(`${n++}\n${fmtSrtTime(sub.from, timeline.fps)} --> ${fmtSrtTime(sub.to, timeline.fps)}\n${sub.text}\n`);
    }
  }
  fs.writeFileSync(outPath, blocks.join('\n'));
}

function stageRender(runDir, plan, timeline, style, audioWav, outName, rewrite, metrics) {
  const mp4Path = path.join(runDir, `${outName}.mp4`);
  const srtPath = path.join(runDir, `${outName}.srt`);
  if (!rewrite && fs.existsSync(mp4Path) && fs.existsSync(srtPath)) {
    return {mp4Path, srtPath};
  }

  const pubDir = path.join(runDir, `public-${outName}`);
  fs.rmSync(pubDir, {recursive: true, force: true});
  fs.mkdirSync(pubDir, {recursive: true});
  fs.symlinkSync(path.join(TEMPLATE_DIR, 'public/fonts'), path.join(pubDir, 'fonts'));
  fs.symlinkSync(path.join(TEMPLATE_DIR, 'public/textures'), path.join(pubDir, 'textures'));
  fs.copyFileSync(audioWav, path.join(pubDir, 'audio.wav'));

  const propsPath = path.join(runDir, `props-${outName}.json`);
  fs.writeFileSync(propsPath, JSON.stringify({plan, timeline, style}));

  const t0 = Date.now();
  try {
    execFileSync(
      'npx',
      ['remotion', 'render', 'src/index.ts', 'Video', mp4Path, `--props=${propsPath}`, '--scale=1.5', `--public-dir=${pubDir}`],
      {cwd: TEMPLATE_DIR, stdio: 'inherit'}
    );
  } finally {
    fs.rmSync(pubDir, {recursive: true, force: true});
  }
  metrics.renderSec = Number(((Date.now() - t0) / 1000).toFixed(2));
  writeSrt(timeline, srtPath);
  return {mp4Path, srtPath};
}

function stageCheck(runDir, mp4Path, timeline, research, musicSpec, outName) {
  const probeRaw = execFileSync('ffprobe', ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', mp4Path], {
    encoding: 'utf8',
  });
  const probe = JSON.parse(probeRaw);
  const vStream = probe.streams?.find((s) => s.codec_type === 'video');
  const aStream = probe.streams?.find((s) => s.codec_type === 'audio');
  const actualDur = Number(probe.format?.duration || 0);
  const expectedDur = timeline.totalFrames / (timeline.fps || 30);

  const violations = [];
  if (!vStream) violations.push('missing video stream');
  else {
    if (vStream.width !== 1920 || vStream.height !== 1080) violations.push(`resolution ${vStream.width}x${vStream.height} != 1920x1080`);
    if (vStream.r_frame_rate !== '30/1') violations.push(`fps ${vStream.r_frame_rate} != 30/1`);
  }
  if (!aStream) violations.push('missing audio stream');
  if (Math.abs(actualDur - expectedDur) > 0.15) violations.push(`duration ${actualDur.toFixed(3)}s != expected ${expectedDur.toFixed(3)}s`);

  const ebuLog = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${mp4Path}" -af ebur128=peak=true -f null - 2>&1`], {
    encoding: 'utf8',
  });
  const summaryIdx = ebuLog.lastIndexOf('Summary:');
  const summaryTail = summaryIdx >= 0 ? ebuLog.slice(summaryIdx) : ebuLog;
  const lufsMatch = summaryTail.match(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/);
  const tpMatch = summaryTail.match(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/);
  const lufs = lufsMatch ? Number(lufsMatch[1]) : null;
  const truePeak = tpMatch ? Number(tpMatch[1]) : null;
  if (lufs === null || lufs < -17.5 || lufs > -14.5) violations.push(`integrated loudness ${lufs} LUFS outside [-17.5, -14.5]`);
  if (truePeak === null || truePeak > -1.0) violations.push(`true peak ${truePeak} dBTP > -1.0`);

  const narStart = timeline.sentences.length ? (timeline.sentences[0].from - 1) / 30 : 0;
  const narEnd = timeline.sentences.length ? timeline.sentences[timeline.sentences.length - 1].to / 30 : actualDur;
  const silLog = execFileSync(
    'sh',
    ['-c', `ffmpeg -hide_banner -i "${mp4Path}" -af "silencedetect=noise=-45dB:d=2.5" -f null - 2>&1`],
    {encoding: 'utf8'}
  );
  const silBad = [];
  for (const m of silLog.matchAll(/silence_start:\s*([\d.]+)[\s\S]*?silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/g)) {
    const st = Number(m[1]), en = Number(m[2]), d = Number(m[3]);
    if (en > narStart && st < narEnd && d > 2.5) silBad.push({st, en, d});
  }
  if (silBad.length > 0) violations.push(`silence >2.5s inside narration: ${JSON.stringify(silBad)}`);

  const blkLog = execFileSync(
    'sh',
    ['-c', `ffmpeg -hide_banner -i "${mp4Path}" -vf "blackdetect=d=0.5:pix_th=0.10" -f null - 2>&1`],
    {encoding: 'utf8'}
  );
  const blkBad = [...blkLog.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g)].map(
    (m) => ({st: Number(m[1]), en: Number(m[2]), d: Number(m[3])})
  );
  if (blkBad.length > 0) violations.push(`black >0.5s detected: ${JSON.stringify(blkBad)}`);

  const contactPath = path.join(runDir, `${outName}-contact.jpg`);
  execFileSync('ffmpeg', ['-y', '-i', mp4Path, '-vf', 'fps=1/3,scale=480:-1,tile=5x4', '-frames:v', '1', contactPath], {
    stdio: 'pipe',
  });

  const report = {
    passed: violations.length === 0,
    grounded: research.grounded,
    warning: research.grounded ? null : 'UNGROUNDED: zero external sources found during research',
    music: musicSpec,
    video: {width: vStream?.width, height: vStream?.height, fps: vStream?.r_frame_rate, duration: actualDur, expectedDur},
    audio: {lufs, truePeak, silenceViolations: silBad},
    blackViolations: blkBad,
    contactSheet: contactPath,
    violations,
  };
  fs.writeFileSync(path.join(runDir, `${outName}-report.json`), JSON.stringify(report, null, 2));
  if (!report.passed) throw new Error(`QC failed for ${outName}:\n- ${violations.join('\n- ')}`);
  return report;
}

export async function runPipeline(argv = process.argv) {
  const args = parseArgs(argv);
  if (args.music !== 'auto' && args.music !== 'none') {
    const absMusic = path.resolve(args.music);
    if (!fs.existsSync(absMusic)) throw new Error(`Music file not found: ${absMusic}`);
  }
  const runDir = path.resolve(args.out);
  fs.mkdirSync(runDir, {recursive: true});
  const metrics = {
    topic: args.topic,
    style: args.style,
    music: args.music,
    llmCalls: 0,
    writeSec: 0,
    voiceSec: 0,
    renderSec: 0,
  };

  const research = await stageResearch(runDir, args.topic, args.content, args.rewrite);
  if (args.stage === 'research') return;

  const plan = await stageWrite(runDir, args.topic, research, args.rewrite, metrics);
  if (args.stage === 'write') return;

  const timeline = stageVoice(runDir, plan, args.rewrite, metrics);
  if (args.stage === 'voice') return;

  const {wavPath, spec} = stageMusic(runDir, plan, timeline, args.music, args.rewrite);
  if (args.stage === 'music') return;

  const outName = args.music === 'auto' ? args.style : `${args.style}-${spec.key}`;
  const {mp4Path, srtPath} = stageRender(runDir, plan, timeline, args.style, wavPath, outName, args.rewrite || args.rerender, metrics);
  const report = stageCheck(runDir, mp4Path, timeline, research, spec, outName);

  const metricsPath = path.join(runDir, `${outName}-metrics.json`);
  fs.writeFileSync(metricsPath, JSON.stringify(metrics, null, 2));
  console.log(`[DONE] mp4=${mp4Path} srt=${srtPath} script=${path.join(runDir, 'script.md')} | LUFS=${report.audio.lufs} TP=${report.audio.truePeak} | dur=${report.video.duration.toFixed(1)}s | render=${metrics.renderSec}s`);
  return {mp4Path, srtPath, scriptPath: path.join(runDir, 'script.md'), report, metrics};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runPipeline().catch((err) => {
    console.error(`[make.mjs ERROR] ${err?.stack || err}`);
    process.exit(1);
  });
}
