import fs from 'node:fs';
import path from 'node:path';
import {atomicWrite, fileDigest, readJson, writeJson} from '../files.mjs';
import {runCheckScript} from '../check-script.mjs';
import {runInit} from '../init.mjs';
import {runVoice, validateSpokenTimeline, validateWavDuration} from '../voice.mjs';
import {runLint} from '../lint.mjs';
import {runLookdev} from '../lookdev.mjs';
import {runRender} from '../render.mjs';
import {runCheck} from '../check.mjs';
import {compileLesson, narration} from './narration.mjs';
import {approvedPickups} from './cache.mjs';
import {local, projectFiles, text} from './library.mjs';
import {stageFilm,bindArtwork} from './shots.mjs';
import {timingEvidence} from './inspection.mjs';
import {deliver, projectDigest} from './delivery.mjs';
import {openCache,retainGeneration} from './history.mjs';
import {compactProject} from './compact.mjs';

function managedSources(code) {
  const files={};
  for (const name of ['Film.tsx','entry.tsx','lesson.json']) {
    const file=local(code,name);
    if (fs.existsSync(file)) files[name]=fileDigest(file);
  }
  return files;
}

function treatment(plan) {
  const {story} = plan;
  const sections = ['question','task','success','exercise'].map(k=>text(story?.[k],k));
  return ['# '+plan.title,...sections,...plan.beats.map(b=>'## '+b.id+' · '+b.intent+'\n\n'+b.visual)].join('\n\n')+'\n';
}

function music(root,plan,seconds) {
  if (['auto','none'].includes(plan.music)) return plan.music;
  const score = typeof plan.music==='string'? {file:plan.music}:plan.music;
  const source = local(root,score.file);
  if (!fs.statSync(source).isFile() || !['.wav','.mp3','.m4a','.flac','.ogg','.aac'].includes(path.extname(source).toLowerCase()))
    throw new Error('Expected a local music track');
  const manifest = local(root,'work/score.json');
  writeJson(manifest,{duckByNarration:true,segments:[{path:source,fromSec:0,toSec:seconds,
    gainDb:score.gainDb??-14,fadeInSec:score.fadeIn??.7,fadeOutSec:score.fadeOut??1.6}]});
  return manifest;
}

export function verifyScope(root,plan,seconds) {
  const target=plan.targetSeconds;
  const tolerance=plan.toleranceSeconds??.15*target;
  if (!Number.isFinite(target) || target<=0 || !Number.isFinite(tolerance) || tolerance<0)
    throw new Error('Expected a positive targetSeconds and nonnegative toleranceSeconds');
  if (Math.abs(seconds-target)>tolerance+1/30)
    throw new Error('Measured '+seconds.toFixed(1)+'s vs planned '+target+'s. Adjust the lesson or its agreed duration.');
  if (plan.chapters!==false && !plan.beats[0].chapter?.trim())
    throw new Error('Start the chapters at the first beat');
  if (plan.practice!==false) {
    if (!Array.isArray(plan.practice)||!plan.practice.length)
      throw new Error('Include exercise materials in practice');
    for (const name of plan.practice) if (!fs.statSync(local(root,name)).isFile())
      throw new Error('Missing exercise file '+name);
  }
}

function context(root,plan) {
  const {script,duration} = compileLesson(plan);
  const treatmentText = treatment(plan);
  return {script,duration,treatmentText,...projectFiles(root,plan.slug),root,plan};
}

export async function produce(action,root,plan,useArt=false) {
  const ctx = context(root,plan);
  const {script,duration,treatmentText,slug,run,code} = ctx;
  const filmArgs = ['--film',run];
  if (action!=='voice') openCache(ctx,action!=='check');
  if (action !== 'check') {
    const marker=local(root,'work/film-sources.json');
    const previous=fs.existsSync(marker)?readJson(marker):{};
    const current=managedSources(code);
    if (JSON.stringify(previous)!==JSON.stringify(current))
      throw new Error('Refusing to replace changed film sources at '+code);
    if (fs.existsSync(local(run,'film.json')) && readJson(local(run,'film.json')).slug!==slug)
      throw new Error('Work folder belongs to another film: '+run);
    if (action!=='voice') bindArtwork(ctx,useArt);
    ctx.shelf=approvedPickups(plan);
    const voice = narration(root,plan,script,ctx.shelf);
    const timeline=readJson(voice.timeline);
    if (action==='voice') {
      validateSpokenTimeline(script.beats,timeline,'en',true);
      validateWavDuration(voice.audio,timeline);
    }
    const seconds = timeline.totalFrames/30;
    if (action==='build') verifyScope(root,plan,seconds);
    console.log('[studio] narration ' + seconds.toFixed(2) + 's → ' + voice.audio);
    writeJson(local(root,'work/narration.json'),{...voice,seconds,targetSeconds:plan.targetSeconds});
    if (action==='voice') return voice;
    const {filmDir} = runInit(['--topic',plan.topic,'--slug',slug,'--style','studio-host','--out',run,
      '--lang','en','--duration',duration,'--tts','audio','--allow-real-assets','--music',music(root,plan,seconds)]);
    if (filmDir!==code) throw new Error('Unexpected tutorial source location');
    writeJson(marker,managedSources(code));
    atomicWrite(path.join(run,'treatment.md'),treatmentText);
    writeJson(path.join(run,'script.json'),script);
    runCheckScript(filmArgs);
    runVoice([...filmArgs,'--tts','audio','--voice-file',voice.audio,'--timeline-file',voice.timeline]);
    const bound=readJson(local(run,'timeline.json'));
    const timing=timingEvidence(bound,voice.alignment?readJson(voice.alignment):null);
    writeJson(local(run,'studio.timing.json'),timing);
    stageFilm(ctx);
    writeJson(marker,managedSources(code));
    const inputs=projectDigest(ctx);
    await runLint(filmArgs);
    if (action==='prepare') return;
    await runLookdev(filmArgs);
    if (action==='preview') return;
    await runRender(filmArgs);
    writeJson(path.join(run,'studio.generation.json'),{
      inputs,generation:readJson(path.join(run,'render.meta.json')).generation,
    });
  }
  if (action==='check') verifyScope(root,plan,readJson(local(run,'timeline.json')).totalFrames/30);
  const record = readJson(path.join(run,'studio.generation.json'));
  const meta = readJson(path.join(run,'render.meta.json'));
  if (record.generation!==meta.generation || record.inputs!==projectDigest(ctx))
    throw new Error('Lesson or render changed. Rebuild this tutorial.');
  const report = await runCheck(filmArgs);
  const prior=local(root,'work/studio-quality.json');
  const newDelivery=!fs.existsSync(prior) || readJson(prior).generation!==meta.generation;
  const quality=await deliver(ctx,meta,report,record.inputs);
  if (newDelivery && readJson(local(root,'work/studio-owner.json')).retention==='compact') {
    try { compactProject(ctx); }
    catch (error) { console.warn('[studio] automatic compaction skipped: '+error.message); }
  }
  retainGeneration(ctx,quality);
  return quality;
}
