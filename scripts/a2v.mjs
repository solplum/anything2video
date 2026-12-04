#!/usr/bin/env node
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {generateDocsAndSamples} from './lib/catalog.mjs';
import {runCheck} from './lib/check.mjs';
import {runCheckScript} from './lib/check-script.mjs';
import {runDoctor} from './lib/doctor.mjs';
import {buildRunsIndex} from './lib/index-html.mjs';
import {runInit} from './lib/init.mjs';
import {runMusic} from './lib/music.mjs';
import {runRender} from './lib/render.mjs';
import {runResearch} from './lib/research.mjs';
import {runStills} from './lib/stills.mjs';
import {runVoice} from './lib/voice.mjs';
import {runIngest} from './lib/ingest.mjs';
import {runAssets} from './lib/assets.mjs';
import {runCast} from './lib/cast.mjs';
import {runGenerateAsset} from './lib/image-gen.mjs';
import {runStoryboard} from './lib/storyboard.mjs';
import {runPatchBeat} from './lib/patch-beat.mjs';

const COMMANDS = {
  doctor: async () => runDoctor(),
  cast: async (args) => runCast(args),
  init: async (args) => runInit(args),
  research: async (args) => runResearch(args),
  ingest: async (args) => runIngest(args),
  assets: async (args) => runAssets(args),
  'generate-asset': async (args) => runGenerateAsset(args),
  'check-script': async (args) => runCheckScript(args),
  voice: async (args) => runVoice(args),
  music: async (args) => runMusic(args),
  storyboard: async (args) => runStoryboard(args),
  render: async (args) => runRender(args),
  'patch-beat': async (args) => runPatchBeat(args),
  check: async (args) => runCheck(args),
  stills: async (args) => runStills(args),
  index: async () => buildRunsIndex(),
  catalog: async () => generateDocsAndSamples(),
};

async function main(argv) {
  const cmd = argv[2];
  if (!cmd || cmd === '--help' || cmd === '-h') {
    console.log(`Usage: node scripts/a2v.mjs <${Object.keys(COMMANDS).join('|')}> [options]`);
    process.exit(cmd ? 0 : 1);
  }
  if (!Object.hasOwn(COMMANDS, cmd)) {
    throw new Error(`Unknown command "${cmd}". Available: ${Object.keys(COMMANDS).join(', ')}`);
  }
  if (['doctor', 'index', 'catalog'].includes(cmd) && argv.length > 3) {
    throw new Error(`Unexpected argument for ${cmd}: ${argv[3]}`);
  }
  await COMMANDS[cmd](argv.slice(3));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv).catch((err) => {
    console.error(`[a2v ERROR] ${err?.stack || err}`);
    process.exit(1);
  });
}
