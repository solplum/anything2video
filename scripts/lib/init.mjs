import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR, getStyleMeta, resolveStyleInfo, topicSlug} from './catalog.mjs';
import {castStyle} from './cast.mjs';
import {spawnCommand} from './ffmpeg.mjs';

import {getAspectSpec} from './aspect.mjs';
import {NARRATION_MODES, SUBTITLE_MODES, resolveFilmContract} from './contract.mjs';
import {component, checkedPath, disjoint} from './files.mjs';
import {parseMusicSegments} from './music.mjs';

export const TTS_ENGINES = ['auto', 'minimax', 'edge', 'openai', 'elevenlabs', 'audio', 'none'];
export const IMAGE_PROVIDERS = ['auto', 'gemini', 'openai'];

export function argumentValue(argv, i) {
  const value = argv[i + 1];
  if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for ${argv[i]}`);
  return value;
}

export function parseInitArgs(argv) {
  const args = {music: null, aspect: '16:9', duration: 'standard', lang: 'auto', tts: null,
    subtitleMode: null, narrationMode: null, noSubtitles: false,
    voiceFile: null, allowRealAssets: false, assetsDir: null, allowAiImages: false,
    imageProvider: null, storyboard: false, engine: 'remotion'};
  const values = {
    '--topic': 'topic', '--style': 'style', '--content': 'content', '--music': 'music', '--out': 'out',
    '--slug': 'slug', '--aspect': 'aspect', '--duration': 'duration', '--lang': 'lang', '--tts': 'tts',
    '--subtitle-mode': 'subtitleMode', '--narration-mode': 'narrationMode',
    '--voice-file': 'voiceFile', '--assets-dir': 'assetsDir', '--image-provider': 'imageProvider', '--engine': 'engine',
  };
  const switches = {
    '--allow-real-assets': 'allowRealAssets',
    '--allow-ai-images': 'allowAiImages',
    '--storyboard': 'storyboard',
    '--no-subtitles': 'noSubtitles',
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (Object.hasOwn(switches, flag)) {
      args[switches[flag]] = true;
    } else if (Object.hasOwn(values, flag)) {
      args[values[flag]] = argumentValue(argv, i++);
    } else throw new Error(`Unknown flag for init: ${flag}`);
  }
  if (!args.topic || !args.topic.trim()) throw new Error('--topic is required');
  args.topic = args.topic.trim();
  getAspectSpec(args.aspect);
  for (const [key, allowed] of [
    ['duration', ['short', 'standard', 'long']],
    ['tts', [null, ...TTS_ENGINES]],
    ['subtitleMode', [null, ...SUBTITLE_MODES]],
    ['narrationMode', [null, ...NARRATION_MODES]],
    ['imageProvider', [null, ...IMAGE_PROVIDERS]],
    ['engine', ['remotion', 'blender']],
  ]) {
    if (!allowed.includes(args[key])) throw new Error(`Invalid ${key} "${args[key]}"; expected ${allowed.filter(Boolean).join('|')}`);
  }
  if (args.lang !== 'auto') {
    try { args.lang = Intl.getCanonicalLocales(args.lang)[0]; }
    catch { throw new Error(`Invalid --lang tag: ${args.lang}`); }
  }
  if (args.voiceFile !== null) {
    if (args.tts === 'none') throw new Error('Cannot combine --tts none with --voice-file');
    args.voiceFile = checkedPath(args.voiceFile);
    if (!fs.statSync(args.voiceFile, {throwIfNoEntry: false})?.isFile())
      throw new Error(`Voice file not found: ${args.voiceFile}`);
    if (args.tts === null) args.tts = 'audio';
  }
  if (args.assetsDir !== null) {
    args.assetsDir = checkedPath(args.assetsDir);
    if (!fs.statSync(args.assetsDir, {throwIfNoEntry: false})?.isDirectory())
      throw new Error(`Assets directory not found: ${args.assetsDir}`);
    args.allowRealAssets = true;
  }
  if (args.imageProvider !== null) args.allowAiImages = true;
  const wantsAutoStyle = !args.style || args.style.trim().toLowerCase() === 'auto';
  let autoCast = null;
  if (wantsAutoStyle) {
    autoCast = castStyle({topic: args.topic, content: args.content ?? '', aspect: args.aspect});
    args.style = autoCast.selected.id;
  }
  const namedDiorama = args.style?.trim().toLowerCase() === 'diorama';
  if (args.engine === 'blender' && namedDiorama) ensureBlender();
  args.style = resolveStyleInfo(args.style).id;
  if (autoCast) args.cast = autoCast;
  if (args.engine === 'blender') {
    if (args.style !== 'diorama') throw new Error('--engine blender requires --style diorama');
    if (!namedDiorama) ensureBlender();
  }
  const meta = getStyleMeta(args.style);
  if (!meta.implemented) {
    throw new Error(`Style "${args.style}" is not yet implemented (implemented styles only)`);
  }
  const resolvedContract = resolveFilmContract(meta, {
    subtitleMode: args.subtitleMode,
    narrationMode: args.narrationMode,
    noSubtitles: args.noSubtitles,
    tts: args.tts,
    voiceFile: args.voiceFile,
    music: args.music,
  });
  if (args.duration === 'short' && resolvedContract.contract.narrationMode !== 'visual-only')
    throw new Error('--duration short requires --narration-mode visual-only');
  args.tts = resolvedContract.tts;
  args.music = resolvedContract.musicArg;
  args.contract = resolvedContract.contract;
  args.slug = component(args.slug ?? topicSlug(args.topic), 'slug');
  return args;
}

function ensureBlender() {
  if (spawnCommand('blender', ['--version'], {stdio: 'ignore'}).status !== 0)
    throw new Error('Blender binary unavailable on PATH; install Blender and add it to PATH');
}

export function preflightMusicArg(musicArg) {
  if (musicArg === 'auto' || musicArg === 'none' || musicArg === 'beat-segments') {
    return {mode: musicArg, path: null};
  }
  const abs = path.resolve(musicArg);
  if (!fs.existsSync(abs)) {
    throw new Error(`Music file not found: ${abs}`);
  }
  if (abs.toLowerCase().endsWith('.json')) {
    parseMusicSegments(abs);
    return {mode: 'segments', path: abs};
  }
  return {mode: 'file', path: abs};
}

export function runInit(argv) {
  const rawStyleIdx = argv.indexOf('--style');
  const rawStyle = rawStyleIdx >= 0 ? argv[rawStyleIdx + 1] : null;
  const resolvedStyle =
    rawStyle && rawStyle.trim().toLowerCase() !== 'auto' ? resolveStyleInfo(rawStyle) : null;
  const args = parseInitArgs(argv);
  const music = preflightMusicArg(args.music);

  const runDir = args.out
    ? path.resolve(args.out)
    : path.join(REPO_ROOT, 'runs', args.slug, args.style);


  const researchPath =
    path.basename(runDir) === args.style
      ? path.join(path.dirname(runDir), 'research.json')
      : path.join(runDir, 'research.json');

  const filmDirRel = `template/src/films/${args.slug}__${args.style}`;
  const filmDir = path.join(REPO_ROOT, filmDirRel);
  disjoint(runDir, filmDir);
  for (const file of [path.join(runDir, 'film.json'), path.join(filmDir, 'Film.tsx'), path.join(filmDir, 'entry.tsx')]) checkedPath(file);
  fs.mkdirSync(runDir, {recursive: true});
  fs.mkdirSync(filmDir, {recursive: true});

  const filmJsonPath = path.join(runDir, 'film.json');
  const filmConfig = {
    version: 3,
    topic: args.topic,
    slug: args.slug,
    style: args.style,
    ...(args.cast
      ? {
          casting: {
            auto: true,
            score: args.cast.selected.score,
            rationale: args.cast.selected.rationale,
            alternatives: args.cast.alternatives.map((a) => ({id: a.id, score: a.score})),
          },
        }
      : {}),
    content: args.content ?? null,
    contract: args.contract,
    music,
    aspect: args.aspect,
    duration: args.duration,
    lang: args.lang,
    tts: args.tts,
    voiceFile: args.voiceFile,
    allowRealAssets: args.allowRealAssets,
    assetsDir: args.assetsDir,
    allowAiImages: args.allowAiImages,
    imageProvider: args.imageProvider,
    storyboard: args.storyboard,
    engine: args.engine,
    runDir,
    researchPath,
    filmDir: filmDirRel,
    entryFile: `${filmDirRel}/entry.tsx`,
    filmFile: `${filmDirRel}/Film.tsx`,
    createdAt: new Date().toISOString(),
  };
  fs.writeFileSync(filmJsonPath, JSON.stringify(filmConfig, null, 2) + '\n');

  const filmTsxPath = path.join(filmDir, 'Film.tsx');
  if (!fs.existsSync(filmTsxPath)) {
    const scaffold = `// A2V_SCAFFOLD_UNAUTHORED
// Replace this entire file with your authored film for "${args.topic}" in style "${args.style}".
import React from 'react';
import {defineFilm} from '../../core';
import type {ScriptJson, Timeline} from '../../core';

export const A2V_SCAFFOLD_UNAUTHORED = true;

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: ${JSON.stringify(args.topic)},
  title: ${JSON.stringify(args.topic)},
  mood: 'knowledge',
  sources: [],
  beats: [],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 90,
  sentences: [],
  beats: [],
};

const UnauthoredScene: React.FC = () => {
  throw new Error('A2V_SCAFFOLD_UNAUTHORED: Film.tsx must be authored before rendering.');
};

export const {Root} = defineFilm({
  style: ${JSON.stringify(args.style)},
  slug: ${JSON.stringify(args.slug)},
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
${args.aspect === '9:16' ? "  defaultAspect: '9:16',\n" : ''}  buildManifest: () => {
    throw new Error('A2V_SCAFFOLD_UNAUTHORED: buildManifest must be authored before rendering.');
  },
  Component: UnauthoredScene,
});
`;
    fs.writeFileSync(filmTsxPath, scaffold);
  }

  const entryTsxPath = path.join(filmDir, 'entry.tsx');
  fs.writeFileSync(
    entryTsxPath,
    `import {registerRoot} from 'remotion';\nimport {Root} from './Film';\n\nregisterRoot(Root);\n`
  );

  console.log(`[init] film=${filmJsonPath}`);
  if (args.cast) {
    console.log(
      `[init] auto-cast style → ${args.style} (${args.cast.selected.name}) score=${args.cast.selected.score} | alts: ${args.cast.alternatives.map((a) => `${a.id}(${a.score})`).join(', ')}`
    );
  }
  if (resolvedStyle?.mergedAlias) {
    console.log(`[init] style alias "${rawStyle}" → ${args.style} (merged in v9)`);
  }
  console.log(`[init] src=${filmTsxPath}`);
  return {filmJsonPath, filmConfig, filmDir};
}
