import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR, getStyleMeta, resolveStyleId, topicSlug} from './catalog.mjs';

import {component, checkedPath, disjoint} from './files.mjs';

export function parseInitArgs(argv) {
  const args = {music: 'auto'};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[++i];
    if (v === undefined) throw new Error(`Missing value for ${k}`);
    if (k === '--topic') args.topic = v;
    else if (k === '--style') args.style = v;
    else if (k === '--content') args.content = v;
    else if (k === '--music') args.music = v;
    else if (k === '--out') args.out = v;
    else if (k === '--slug') args.slug = v;
    else throw new Error(`Unknown flag for init: ${k}`);
  }
  if (!args.topic || !args.topic.trim()) throw new Error('--topic is required');
  args.topic = args.topic.trim();
  args.style = resolveStyleId(args.style);
  const meta = getStyleMeta(args.style);
  if (!meta.implemented) {
    throw new Error(`Style "${args.style}" is not yet implemented (implemented styles only)`);
  }
  args.slug = component(args.slug ?? topicSlug(args.topic), 'slug');
  return args;
}

export function preflightMusicArg(musicArg) {
  if (musicArg === 'auto' || musicArg === 'none') return {mode: musicArg, path: null};
  const abs = path.resolve(musicArg);
  if (!fs.existsSync(abs)) {
    throw new Error(`Music file not found: ${abs}`);
  }
  return {mode: 'file', path: abs};
}

export function runInit(argv) {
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
    content: args.content ?? null,
    music,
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
  buildManifest: () => {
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
  console.log(`[init] src=${filmTsxPath}`);
  return {filmJsonPath, filmConfig, filmDir};
}
