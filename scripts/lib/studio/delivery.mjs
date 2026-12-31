import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileDigest, readJson, treeDigest, writeJson} from '../files.mjs';
import {local, sourceKey, worker} from './library.mjs';
import {observation} from './proof.mjs';
import {inspect} from './inspection.mjs';
import {usesArtwork} from './shots.mjs';

export function projectDigest({root,plan,code,run}) {
  const names=new Set(['scripts/studio.json',...(plan.practice||[])]);
  if (usesArtwork(plan)) {
    if (fileDigest(local(root,'scripts/Art.tsx'))!==fileDigest(local(code,'Art.tsx')))
      throw new Error('Project artwork differs from the render source');
    names.add('scripts/Art.tsx');
  }
  for (const item of plan.media??[]) names.add(item.file);
  if (plan.voice.kind==='wav') {
    names.add(plan.voice.file??'media/audio_narration.wav');
    if (plan.voice.timeline) names.add(plan.voice.timeline);
  }
  if (plan.cover?.file) names.add(plan.cover.file);
  if (!['none','auto'].includes(plan.music))
    names.add(typeof plan.music==='string'?plan.music:plan.music.file);
  const proofs=new Set(plan.beats.flatMap(b=>b.shots??[b.shot]).filter(s=>s.proof).map(s=>s.proof));
  return sourceKey([...names].map(n=>[n,fileDigest(local(root,n))]),[...proofs].map(key=>observation(root,key)),
    treeDigest(code),fileDigest(local(run,'cuts.json')),fileDigest(local(run,'studio.timing.json')));
}

function coverPath({root,plan,run},report,video,dir) {
  const cover=plan.cover;
  if (!cover) return report.poster;
  if (cover.file) return local(root,cover.file);
  const beat=readJson(local(run,'timeline.json')).beats.find(b=>b.id===cover.beat);
  const at=cover.progress??.5;
  if (!beat || !Number.isFinite(at) || at<0 || at>1) throw new Error('Invalid cover beat or progress');
  const frame=beat.from-1+Math.round((beat.to-beat.from)*at);
  const output=local(dir,'cover.png');
  execFileSync('ffmpeg',['-v','error','-ss',String(frame/30),'-i',video,'-frames:v','1',output],{windowsHide:true});
  return output;
}

export function assertPublication(root,receipt) {
  for (const [name,details] of Object.entries(receipt?.files??{})) {
    if (path.basename(name)!==name || fileDigest(local(root,name))!==details.sha256)
      throw new Error('Published file changed. Preserve the edit before rebuilding: '+name);
  }
}

export function publish(root,out,quality,reuseIdentical=false) {
  const file=local(root,'work/studio-quality.json');
  const old=fs.existsSync(file)?readJson(file):null;
  assertPublication(root,old);
  const names=Object.keys(quality.files);
  const previous=Object.keys(old?.files??{});
  const backup=local(path.dirname(out),'previous');
  for (const name of names) {
    if (path.basename(name)!==name || fileDigest(local(out,name))!==quality.files[name].sha256)
      throw new Error('Invalid delivery file: '+name);
    if (!previous.includes(name) && fs.existsSync(local(root,name)))
      throw new Error('Refusing to replace an existing project file: '+name);
  }
  if (reuseIdentical && previous.length===names.length && names.every(name=>
    previous.includes(name) && old.files[name].sha256===quality.files[name].sha256)) {
    assertPublication(root,quality);
    for (const name of names) fs.unlinkSync(local(out,name));
    writeJson(file,quality);
    return;
  }
  fs.mkdirSync(backup);
  const moved=[], created=[];
  try {
    for (const name of previous) {
      fs.renameSync(local(root,name),local(backup,name));
      moved.push(name);
    }
    for (const name of names) {
      fs.renameSync(local(out,name),local(root,name));
      created.push(name);
    }
    assertPublication(root,quality);
    writeJson(file,quality);
  } catch (error) {
    for (const name of created) fs.renameSync(local(root,name),local(out,name));
    for (const name of moved) fs.renameSync(local(backup,name),local(root,name));
    throw error;
  }
}

export async function deliver(ctx,meta,report,stamp) {
  const {root,run,plan}=ctx;
  const {slug,title}=plan;
  if (!report.passed || report.generation!==meta.generation || !meta.bilingualSrtPath)
    throw new Error('Missing validated bilingual render for this generation');
  const qualityFile=local(root,'work/studio-quality.json');
  const old=fs.existsSync(qualityFile)?readJson(qualityFile):null;
  assertPublication(root,old);
  const dir=fs.mkdtempSync(local(root,'work/inspection-'));
  const same=old?.generation===meta.generation && old?.inputs===stamp;
  const video=slug+'.mp4';
  const out=local(dir,'delivery');
  const chapters=plan.chapters===false?[]:plan.beats.filter(b=>b.chapter).map(b=>({beat:b.id,title:b.chapter}));
  const practice=plan.practice||[];
  let manifest=old;
  if (!same) {
    const ticket=local(dir,'package-spec.json');
    writeJson(ticket,{slug,title,mp4:meta.mp4Path,english:meta.srtPath,bilingual:meta.bilingualSrtPath,
      timeline:local(run,'timeline.json'),chapters,practice,cover:coverPath(ctx,report,meta.mp4Path,dir)});
    worker('template','package',['--project',root,'--spec',ticket,'--out',out],dir);
    manifest=readJson(local(out,'package.json'));
  }
  if (chapters.length!==manifest.chapters.length || practice.length!==(manifest.practice?.count??0))
    throw new Error('Missing chapter or exercise in delivery');
  const product=local(same?root:out,video);
  const measurements=await inspect(ctx,product,dir);
  if (stamp!==projectDigest(ctx)) throw new Error('Project changed while checking. Rebuild.');
  const quality={...manifest,...measurements,generation:meta.generation,inputs:stamp,
    evidence:path.relative(root,dir),targetSeconds:plan.targetSeconds,seconds:manifest.totalFrames/30,
    levels:report.audio,readability:report.readability,
    motion:report.motion.passed,determinism:report.determinism.passed,advisories:report.advisories};
  if (ctx.shelf && quality.motion && quality.readability.passed)
    quality.pickups=ctx.shelf.archive(meta.generation);
  writeJson(local(dir,'quality.json'),quality);
  if (same) {
    assertPublication(root,old);
    writeJson(qualityFile,quality);
  } else publish(root,out,quality,Boolean(ctx.cache));
  console.log('[studio] verified '+local(root,video)+'\n[studio] evidence '+qualityFile);
  return quality;
}
