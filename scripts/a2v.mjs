#!/usr/bin/env node
import {generateDocsAndSamples, isEntrypoint} from './lib/catalog.mjs';
import {runCheck} from './lib/check.mjs';
import {runCheckScript} from './lib/check-script.mjs';
import {runDoctor} from './lib/doctor.mjs';
import {buildRunsIndex} from './lib/index-html.mjs';
import {runInit} from './lib/init.mjs';
import {runLint, runSchema} from './lib/lint.mjs';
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
import {runLookdev} from './lib/lookdev.mjs';

const COMMANDS = {
  studio: async args => (await import('./lib/studio/index.mjs')).runStudio(args),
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
  lookdev: async (args) => runLookdev(args),
  render: async (args) => runRender(args),
  'patch-beat': async (args) => runPatchBeat(args),
  lint: async (args) => runLint(args),
  schema: async (args) => runSchema(args),
  check: async (args) => runCheck(args),
  stills: async (args) => runStills(args),
  index: async () => buildRunsIndex(),
  catalog: async () => generateDocsAndSamples(),
};

const SUBCOMMAND_HELP = {
  studio: 'node scripts/a2v.mjs studio <init|record|voice|prepare|preview|build|check> --project <dir> [--use-project-art] [init: --storage library|project --retention compact|full] | compact --project <dir> [--dry-run] [--history] | restore --project <dir> --generation <uuid> | presenters | enroll --from <dir> | guide',
  cast: 'node scripts/a2v.mjs cast --topic "<topic>" [--content <input>] [--json]',
  init: 'node scripts/a2v.mjs init --topic "<topic>" [--style <id|auto>] [--slug <slug>] [--out <dir>] [--duration short|standard|long] [--lang <tag>] [--tts auto|minimax|edge|openai|elevenlabs|audio|none] [--subtitle-mode band|overlay|none] [--narration-mode spoken|silent-cards|visual-only] [--music auto|beat-segments|none|<file>] [--allow-real-assets] [--storyboard]',
  research: 'node scripts/a2v.mjs research --film <runDir> [--terms "a,b"] [--force]',
  ingest: 'node scripts/a2v.mjs ingest --film <runDir> --content <input> [--content <input2>] [--assets-dir <dir>]',
  assets: 'node scripts/a2v.mjs assets --film <runDir> [--add <file> --id <id> --license <lic>] | list --film <runDir>',
  'generate-asset': 'node scripts/a2v.mjs generate-asset --film <runDir> --id <id> --prompt <text> [--provider openai|gemini]',
  'check-script': 'node scripts/a2v.mjs check-script --film <runDir>',
  voice: 'node scripts/a2v.mjs voice --film <runDir> [--force] [--tts <engine>] [--voice-file <wav>] [--timeline-file <path> (requires --tts audio --voice-file <wav>)] [--beat-align|--no-beat-align] [--beat-grid] [--beat-grid-file <json>]',
  music: 'node scripts/a2v.mjs music --film <runDir> [--events <path>] [--remux]',
  storyboard: 'node scripts/a2v.mjs storyboard --film <runDir> [--times <secList>] [--half|--scale <num>] [--approve]',
  lookdev: 'node scripts/a2v.mjs lookdev --film <runDir> [--out <path>] [--json]',
  render: 'node scripts/a2v.mjs render --film <runDir> [--no-subtitles] [--beats B01,B02] [--approved]',
  'patch-beat': 'node scripts/a2v.mjs patch-beat --film <runDir> --beat <id> [--narration <txt>|--narration-file <path>] [--intent <txt>] [--visual <txt>] [--no-render]',
  lint: 'node scripts/a2v.mjs lint [--repo] [--film <runDir>] [--motion] [--strict] [--no-typecheck] [--json]',
  schema: 'node scripts/a2v.mjs schema [all|script|contracts|foley|styles|aspect|readability|motion|style <id>]',
  check: 'node scripts/a2v.mjs check --film <runDir-or-film.json> [--richness-threshold <num>] [--strict]',
  stills: 'node scripts/a2v.mjs stills --film <runDir> [--times 2,12,24] [--outdir <dir>] [--prefix <name>] [--half|--scale <num>]',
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
  if ((argv[3] === '--help' || argv[3] === '-h') && Object.hasOwn(SUBCOMMAND_HELP, cmd)) {
    console.log(`Usage: ${SUBCOMMAND_HELP[cmd]}`);
    process.exit(0);
  }
  await COMMANDS[cmd](argv.slice(3));
}

if (isEntrypoint(import.meta.url)) {
  main(process.argv).catch((err) => {
    console.error(`[a2v ERROR] ${err?.stack || err}`);
    process.exit(1);
  });
}
