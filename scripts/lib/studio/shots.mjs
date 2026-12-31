import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {assetRecord,saveAssetsManifest} from '../assets.mjs';
import {atomicWrite,fileDigest,readJson,writeJson} from '../files.mjs';
import {loadTemplateModule} from '../remotion-host.mjs';
import {cropBox,id,local,text,sourceKey} from './library.mjs';
import {observation} from './proof.mjs';
import {driveTakes} from './driver.mjs';
import {cached,seal} from './cache.mjs';

function imageSize(file) {
  const bytes = execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries',
    'stream=width,height','-of','json',file],{windowsHide:true});
  const {width,height}=JSON.parse(bytes).streams[0];
  return {width,height};
}

function themeFor(theme) {
  const out = {};
  for (const name of ['background','ink','accent','muted']) {
    if (!/^#[a-f0-9]{6}$/i.test(theme?.[name])) throw new Error('Choose a six-digit color for theme.'+name);
    out[name]=theme[name];
  }
  return out;
}

function heading(shot,slot) {
  const title=text(shot.title,'panel heading'), label=shot.label??String(slot+1).padStart(2,'0');
  if (title.length>36 || label.length>22) throw new Error('Shorten panel title or label: '+title);
  return {title,label};
}

function camera(shot,media,receipt,mark,range,slot) {
  if (!receipt.screens.includes(media.name) || !receipt.artifacts[media.name])
    throw new Error('Screen is not backed by this observation: '+media.name);
  const {width,height}=imageSize(media.file);
  const rect=box=>cropBox(box,width,height);
  const initial=rect(shot.initial??[0,0,width,height]);
  let available=range.from;
  const focus=(shot.focus??[]).map(f=>{
    const frame=mark(f.at),travel=f.travel??14;
    const [x,y,w,h]=rect(f.view);
    const [a,b,c,d]=rect(f.box);
    if (!Number.isInteger(travel) || travel<0 || frame<available || frame+travel>range.to ||
        a<x || b<y || a+c>x+w || b+d>y+h)
      throw new Error('Focus must fit inside the visible crop and shot: '+range.id);
    available=frame+travel+1;
    return {frame,travel,view:f.view,box:f.box};
  });
  return {kind:'capture',assetId:media.id,width,height,initial,focus,...heading(shot,slot)};
}

function terminal(shot,receipt,range,slot,mark) {
  if (receipt.kind!=='command'||!receipt.commandDigest)
    throw new Error('A terminal needs a recorded command. Run studio record with -- executable args.');
  if (shot.command && sourceKey(shot.command)!==receipt.commandDigest)
    throw new Error('Display command differs from the actual invocation. Omit it to show only the output.');
  const output=receipt.stdout.split(/\r?\n/);
  const rows=shot.rows??output.map((_,i)=>i);
  if (!rows.length || rows.some(n=>!Number.isInteger(n)|| !output[n]?.trim()))
    throw new Error('Terminal lines must reference recorded output rows');
  const content=rows.map(n=>output[n]);
  if (shot.command) content.unshift('$ '+text(shot.command,'display command'));
  if (content.length>7 || content.some(line=>Array.from(line).length>(shot.hostPip||shot.result?38:54)))
    throw new Error('Select fewer or shorter terminal rows');
  const finish=range.from+Math.floor(.32*(range.to-range.from));
  const slotFrames=Math.floor((finish-range.from)/content.length);
  if (slotFrames<2) throw new Error('Terminal reveal too short for '+range.id);
  const lines=content.map((text,i)=>({text,startFrame:range.from+i*slotFrames,endFrame:range.from+(i+1)*slotFrames}));
  const panel={kind:'terminal',lines,...heading(shot,slot)};
  if (shot.result) {
    const {row,field,swatchField,at}=shot.result;
    const index=rows.indexOf(row);
    if (shot.hostPip || index<0) throw new Error('Show the result row and reserve the side panel');
    const fields=output[row].trim().split(/\s+/u);
    const value=fields[field], swatch=fields[swatchField];
    if (!Number.isInteger(field) || !value || Array.from(value).length>10 ||
        (swatchField!==undefined && (!Number.isInteger(swatchField) || !/^#[0-9a-f]{6}$/i.test(swatch))))
      throw new Error('Invalid terminal result field or color');
    const frame=at===undefined?finish:mark(at);
    const lineIndex=index+(shot.command?1:0);
    if (!Number.isInteger(frame) || frame<lines[lineIndex].endFrame || frame+24>range.to)
      throw new Error('Reveal the result after its row and leave time to read it');
    panel.result={frame,lineIndex,value,swatch};
  }
  return panel;
}

export function compileCuts(root,plan,timeline,assets) {
  const {createTimeHelper}=loadTemplateModule('core/time.ts');
  const time=createTimeHelper(timeline);
  const theme=themeFor(plan.theme);
  const cuts=[];
  for (const [slot,beat] of plan.beats.entries()) {
    const span=time.beat(beat.id);
    const shots=beat.shots??[beat.shot];
    if (!shots.length || shots[0]?.at!==undefined) throw new Error('Start the first shot at the beat boundary');
    const mark=at=>typeof at==='string'?time.mark(at,{beatId:beat.id}):span.from+(at??0);
    const starts=shots.map((shot,i)=>i===0?span.from:mark(shot.at));
    for (const [i,shot] of shots.entries()) {
      const from=starts[i],to=(starts[i+1]??span.to+1)-1;
      const range={id:beat.id+'-'+i,beat:beat.id,from,to};
      if (!Number.isInteger(from)||!Number.isInteger(to)||from>to||to>span.to) throw new Error('Invalid cut in '+beat.id);
      if (shot?.kind==='host') {
        const concept=shot.concept && {label:text(shot.concept.label,'card label'),title:text(shot.concept.title,'card'),
          surface:theme.background,accent:theme.accent,ink:theme.ink};
        cuts.push({...range,kind:'host',take:shot.take,zoom:shot.zoom,concept});
        continue;
      }
      if (shot?.kind==='broll') {
        if (!assets.has(id(shot.assetId))) throw new Error('Missing B-roll '+shot.assetId);
        cuts.push({...range,kind:'broll',assetId:shot.assetId,sourceFrame:shot.sourceFrame,transitionFrames:shot.transitionFrames});
        continue;
      }
      let content;
      if (shot?.kind==='scene') {
        content={kind:'scene',scene:id(shot.scene,'scene'),data:shot.data};
      } else if (shot?.kind==='capture'||shot?.kind==='terminal') {
        const receipt=observation(root,shot.proof);
        if (shot.kind==='capture' && !assets.has(id(shot.assetId))) throw new Error('Missing capture '+shot.assetId);
        content=shot.kind==='capture'?camera(shot,assets.get(shot.assetId),receipt,mark,range,slot):
          terminal(shot,receipt,range,slot,mark);
      } else throw new Error('Unknown or missing shot for '+beat.id);
      cuts.push({...range,...content,hostPip:shot.hostPip});
    }
  }
  return {theme,cuts};
}

function mediaFiles(root,plan) {
  const assets = new Map();
  for (const entry of plan.media??[]) {
    const key = id(entry.id,'media');
    if (assets.has(key)||key.startsWith('take-')) throw new Error('Reserved or duplicate media id: '+key);
    let file=local(root,entry.file);
    if (entry.normalize) {
      const directory=local(root,'work/normalized');
      fs.mkdirSync(directory,{recursive:true});
      const output=local(directory,sourceKey('h264-30-v1',fileDigest(file))+'.mp4');
      if (!cached(output)) {
        execFileSync('ffmpeg',['-v','error','-y','-i',file,'-map','0:v:0','-vf','fps=30','-c:v','libx264',
          '-g','30','-pix_fmt','yuv420p','-crf','15','-an',output],{windowsHide:true});
        seal(output);
      }
      file=output;
    }
    assets.set(key,{id:key,file,name:entry.file,license:text(entry.license,'media rights')});
  }
  return assets;
}

export function entrySource(illustrated) {
  return "import {defineTutorial} from '../../styles/studio-host';\n"+
    "import type {TutorialProps} from '../../styles/studio-host';\n"+
    "import lesson from './lesson.json';\n"+
    (illustrated?"import {art} from './Art';\n":"")+
    "export const {Root, resolveProps} = defineTutorial(lesson as unknown as TutorialProps"+(illustrated?", art":"")+");\n";
}

export function usesArtwork(plan) {
  return plan.beats.some(beat=>(beat.shots??[beat.shot]).some(shot=>shot?.kind==='scene'));
}

export function bindArtwork({root,code,plan},approved=false) {
  if (!usesArtwork(plan)) {
    if (approved) throw new Error('No scene uses project artwork');
    return;
  }
  const input=local(root,'scripts/Art.tsx');
  const target=local(code,'Art.tsx');
  const receipt=local(root,'work/art-source.json');
  const digest=fileDigest(input);
  const deployed=fs.existsSync(target)?fileDigest(target):null;
  const prior=fs.existsSync(receipt)?readJson(receipt).digest:null;
  if (deployed && deployed!==prior && deployed!==digest)
    throw new Error('Preserve the independent artwork edit at '+target);
  if (digest===deployed && prior===digest) return;
  if (!approved) throw new Error('Review scripts/Art.tsx before adding --use-project-art');
  fs.mkdirSync(code,{recursive:true});
  if (digest!==deployed) atomicWrite(target,fs.readFileSync(input));
  if (fileDigest(target)!==digest) throw new Error('Artwork changed during import');
  writeJson(receipt,{digest});
}

export function studioFrameRanges(cuts) {
  const ranges=new Map();
  for (const cut of cuts) {
    const video=cut.kind==='host'?cut.take:cut.kind==='broll'?cut:cut.hostPip;
    if (!video) continue;
    const {assetId,sourceFrame=1}=video;
    if (!ranges.has(assetId)) ranges.set(assetId,[]);
    ranges.get(assetId).push([sourceFrame,sourceFrame+cut.to-cut.from]);
  }
  for (const [id,spans] of ranges) {
    const merged=[];
    for (const [start,end] of spans.sort(([a],[b])=>a-b)) {
      const prev=merged.at(-1);
      if (!prev || start>prev[1]+1) merged.push([start,end]);
      else prev[1]=Math.max(prev[1],end);
    }
    ranges.set(id,merged);
  }
  return ranges;
}

export function stageFilm(ctx) {
  const {root,run,code,slug,script,plan}=ctx;
  const assets=mediaFiles(root,plan);
  const timeline=readJson(path.join(run,'timeline.json'));
  const {theme,cuts}=compileCuts(root,plan,timeline,assets);
  const illustrated=usesArtwork(plan);
  driveTakes(ctx,cuts,timeline,assets);
  const ranges=studioFrameRanges(cuts);
  const records=[...assets.values()].map(({id,file,license})=>assetRecord(file,{
    id,license,includeFps:true,studioFrames:ranges.get(id),
  }));
  saveAssetsManifest(run,{version:1,assets:records});
  const lesson={slug,theme,script,timeline,cuts};
  writeJson(local(code,'lesson.json'),lesson);
  atomicWrite(local(code,'Film.tsx'),entrySource(illustrated));
  writeJson(local(run,'cuts.json'),cuts);
}
