import fs from 'node:fs';
import path from 'node:path';
import {cached, pickups, seal} from './cache.mjs';
import {fileDigest, writeJson} from '../files.mjs';
import {spokenChunks, validateScript} from '../check-script.mjs';
import {home, id, local, presenter, sourceKey, studioWorker, text, worker} from './library.mjs';

export function compileLesson(plan) {
  if (plan.version!==1 || !Array.isArray(plan.beats) || !plan.beats.length) throw new Error('Expected a version 1 studio lesson with beats');
  id(plan.slug,'slug');
  const beats = plan.beats.map(beat=>{
    id(beat.id,'beat');
    if ('say' in beat) throw new Error('Do not override a spoken sentence. Use lexicon for individual terms.');
    if (!beat.lines?.length) throw new Error('Missing bilingual lines: '+beat.id);
    const pairs = beat.lines.map(pair=>{
      if (!Array.isArray(pair) || pair.length!==2) throw new Error('Expected [English, translation] for ' + beat.id);
      return pair.map(s=>text(s,'cue'));
    });
    return {id:beat.id,intent:beat.intent,visual:beat.visual,sourceIds:beat.sourceIds??[],
      narration:pairs.map(pair=>pair[0]),translation:pairs.map(pair=>pair[1])};
  });
  const script = {version:3,topic:plan.topic,title:plan.title,mood:plan.mood??'knowledge',sources:plan.sources??[],beats};
  const count = Array.from(beats.flatMap(b=>b.narration).join('').replace(/\s/g,'')).length;
  const duration = count>1200 ? 'long':'standard';
  const problems = validateScript(script,script.sources,{lang:'en',duration});
  if (problems.length) throw new Error(problems.join('\n'));
  return {script,duration};
}

function frames(value,defaultValue) {
  const n=value??defaultValue;
  if (!Number.isInteger(n) || n<0 || n>300) throw new Error('Lead and hold are frame counts from 0 to 300');
  return n;
}

export function pronunciation(lexicon={}) {
  const entries=new Map();
  const pattern=/[\p{L}\p{N}]+(?:['_’-][\p{L}\p{N}]+)*/gu;
  const token=new RegExp('^'+pattern.source+'$','u');
  for (const [key,value] of Object.entries(lexicon)) {
    if (!token.test(key)) throw new Error('Expected a single lexicon term: '+key);
    const speak=text(typeof value==='string'?value:value?.speak??key,'pronunciation');
    const align=text(typeof value==='string'?value:value?.align??speak,'alignment').toLowerCase();
    if (!/^[a-z]+(?:'[a-z]+)*(?: [a-z]+(?:'[a-z]+)*)*$/.test(align) || /[|\r\n]/.test(speak))
      throw new Error('Use English words for the pronunciation of '+key);
    entries.set(key,{speak,align});
  }
  return {
    align:Object.fromEntries([...entries].map(([key,value])=>[key,value.align])),
    speak:lines=>lines.flatMap(spokenChunks).join(' ').replace(pattern,key=>entries.get(key)?.speak??key),
  };
}

function synthesize(plan,script,work,speak,shelf) {
  const {dir,anchor,anchorText,hashes} = presenter(plan.presenter);
  const fingerprint = [fileDigest(studioWorker('speech')),hashes[anchor],anchorText,
    fileDigest(local(home,'engines/speech/Qwen/config.json'))];
  const lines = script.beats.map((beat,i)=>{
    const authored = plan.beats[i];
    const spoken = speak(beat.narration);
    const seed = authored.seed ?? 9624;
    if (!Number.isInteger(seed) || seed<0 || seed>4294967295) throw new Error('Invalid pickup seed');
    const output = path.join(work,sourceKey(fingerprint,spoken,seed)+'.wav');
    shelf?.request(beat.id,output);
    return {id:beat.id,text:spoken,seed,output,lead:frames(authored.lead,i?3:9),
      hold:frames(authored.hold,i===script.beats.length-1?26:6)};
  });
  pickups(work,lines,(missing,ticket)=>{
    writeJson(ticket,{anchor:local(dir,anchor),anchorText,lines:missing});
    worker('speech','speech',[ticket],work);
  });
  return lines;
}

export function narration(root,plan,script,shelf) {
  const voice = plan.voice;
  const work = local(root,'work/narration');
  fs.mkdirSync(work,{recursive:true});
  const scriptFile = path.join(work,'script.json');
  writeJson(scriptFile,script);
  const dict=pronunciation(plan.lexicon);
  const job = {script:scriptFile,lexicon:dict.align};
  if (voice?.kind==='local') job.lines = synthesize(plan,script,work,dict.speak,shelf);
  else if (voice?.kind==='wav') {
    job.wav = local(root,voice.file??'media/audio_narration.wav');
    if (voice.timeline) return {audio:job.wav,timeline:local(root,voice.timeline)};
  } else throw new Error('Use voice.kind local or wav');
  const spoken=script.beats.map(({id,narration,translation})=>({id,narration,translation}));
  const key = sourceKey(spoken,job,job.wav ? fileDigest(job.wav) : job.lines.map(line=>fileDigest(line.output)),
    fileDigest(studioWorker('dialogue')),fileDigest(path.resolve(studioWorker('dialogue'),'../../align_whisperx.py')));
  const out = path.join(work,key);
  const audio = path.join(out,'audio_narration.wav'), timeline = path.join(out,'timeline.json');
  const alignment = path.join(out,'alignment.json');
  if (![audio,timeline,alignment].every(cached)) {
    fs.mkdirSync(out,{recursive:true});
    const ticket = path.join(out,'job.json');
    writeJson(ticket,{...job,out});
    worker('align','dialogue',[ticket],out);
    for (const file of [audio,timeline,alignment]) seal(file);
  }
  return {audio,timeline,alignment};
}
