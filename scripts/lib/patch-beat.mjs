import fs from 'node:fs';
import path from 'node:path';
import {loadValidatedScript, renderScriptMarkdown} from './check-script.mjs';
import {atomicWrite, checkedPath, readJson, writeJson} from './files.mjs';
import {argumentValue} from './init.mjs';
import {renderFilm} from './render.mjs';
import {withRunStage} from './run-state.mjs';
import {buildVoice} from './voice.mjs';

function narrationLines(text) {
  return text.trimStart().startsWith('[') ? JSON.parse(text) : text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

export async function runPatchBeat(argv) {
  const args = {};
  const flags = {'--film': 'film', '--beat': 'beat', '--narration': 'narration',
    '--narration-file': 'narrationFile', '--visual': 'visual', '--intent': 'intent'};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--no-render') args.noRender = true;
    else if (Object.hasOwn(flags, flag)) args[flags[flag]] = argumentValue(argv, i++);
    else throw new Error(`Unknown flag for patch-beat: ${flag}`);
  }
  if (!args.beat?.trim()) throw new Error('--beat <beatId> is required');
  if (args.narrationFile !== undefined && args.narration !== undefined)
    throw new Error('Choose either --narration or --narration-file');
  if (!['narration', 'narrationFile', 'visual', 'intent'].some((key) => Object.hasOwn(args, key)))
    throw new Error('Provide --narration, --narration-file, --visual or --intent');
  const narration = args.narrationFile !== undefined
    ? fs.readFileSync(checkedPath(args.narrationFile), 'utf8') : args.narration;
  return withRunStage(args.film, 'patch-beat', async (ctx) => {
    const {runDir, film, setPhase} = ctx;
    const scriptPath = checkedPath(path.join(runDir, 'script.json'));
    const before = fs.readFileSync(scriptPath);
    const script = readJson(scriptPath);
    const beat = script.beats?.find(({id}) => id === args.beat);
    if (!beat) throw new Error(`Unknown beat: ${args.beat}`);
    if (narration !== undefined) beat.narration = narrationLines(narration);
    if (args.visual !== undefined) beat.visual = args.visual;
    if (args.intent !== undefined) beat.intent = args.intent;
    const {research} = loadValidatedScript(film, runDir, script);
    let overrides;
    try {
      overrides = readJson(path.join(runDir, 'voice.meta.json'))?.overrides;
    } catch (error) {
      if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
    }
    const markdownPath = checkedPath(path.join(runDir, 'script.md'));
    writeJson(scriptPath, script);
    try {
      setPhase('voice');
      buildVoice(ctx, {...overrides, patchBeat: beat.id});
    } catch (error) {
      atomicWrite(scriptPath, before);
      throw error;
    }
    atomicWrite(markdownPath, renderScriptMarkdown(script, research));
    console.log(`[patch-beat] updated ${beat.id}`);
    if (args.noRender) return {beat};
    setPhase('render');
    const render = await renderFilm(ctx, {beats: [beat.id], approved: true});
    return {beat, render};
  });
}
