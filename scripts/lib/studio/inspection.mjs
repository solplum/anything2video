import fs from 'node:fs';
import path from 'node:path';
import {TEMPLATE_DIR} from '../catalog.mjs';
import {readJson, writeJson} from '../files.mjs';
import {bundleAndSelect, loadTemplateModule} from '../remotion-host.mjs';
import {home, local, worker} from './library.mjs';

const {STUDIO_LAYOUT:layout,STUDIO_COLORS:colors}=loadTemplateModule('styles/studio-host/palette.ts');

export function cueRanges(timeline) {
  const {resolveWordSpans, createTimeHelper} = loadTemplateModule('core/time.ts');
  createTimeHelper(timeline);
  const ranges = [];
  for (const {subs} of timeline.sentences) for (const sub of subs) {
    if (!sub.secondaryText?.trim()) throw new Error('Missing translation at frame '+sub.from);
    let cursor = sub.from, pause;
    const pushPause = to => {
      if (cursor<=to) {
        pause ??= cursor;
        ranges.push({from:cursor,to,reference:pause});
      }
    };
    const letters = Array.from(sub.text);
    const words = resolveWordSpans(sub);
    let offset = 0;
    for (const word of words) {
      const {from,to,startChar,endChar} = word;
      if (from<cursor || /[\p{L}\p{N}]/u.test(letters.slice(offset,startChar).join('')))
        throw new Error('Incomplete or overlapping word alignment at frame '+from);
      pushPause(from-1);
      ranges.push({from,to,word:letters.slice(startChar,endChar).join(''),reference:from});
      cursor = to+1;
      offset = endChar;
    }
    if (!words.length || /[\p{L}\p{N}]/u.test(letters.slice(offset).join('')))
      throw new Error('Missing words at frame '+sub.from);
    pushPause(sub.to);
  }
  if (!ranges.length) throw new Error('No bilingual cues');
  return ranges;
}

export function timingEvidence(timeline,alignment) {
  const words=cueRanges(timeline).filter(w=>w.word);
  if (!alignment) return {source:'supplied timeline',count:words.length};
  if (alignment.words.length!==words.length) throw new Error('Word count differs from WhisperX');
  let onset=0,end=0;
  for (const [i,cue] of words.entries()) {
    const ref=alignment.words[i];
    if (cue.word!==ref.word || !Number.isFinite(ref.start) || !Number.isFinite(ref.end))
      throw new Error('Aligned word differs at '+cue.from);
    onset=Math.max(onset,Math.abs(cue.from-1-ref.start*30));
    end=Math.max(end,Math.abs(cue.to-ref.end*30));
  }
  if (onset>.50001 || end>1.50001) throw new Error('Word highlight differs from aligned speech');
  return {source:'WhisperX',count:words.length,adjustedAttacks:alignment.words.filter(w=>w.modelStart!==undefined).length,
    maxOnsetMs:+(onset*1000/30).toFixed(3),maxEndMs:+(end*1000/30).toFixed(3)};
}

export function speakerViews(cuts,assets) {
  const views = [], windows = [];
  for (const cut of cuts) {
    const pip = Boolean(cut.hostPip);
    if (cut.kind!=='host' && !pip) continue;
    const {assetId,sourceFrame=1} = pip ? cut.hostPip : cut.take;
    const asset = assets.find(a=>a.id===assetId);
    if (!asset || asset.kind!=='video' || asset.width*9!==asset.height*16)
      throw new Error('Presenter media must be a registered 16:9 video: '+assetId);
    const {from,to,crop,id} = cut;
    const z = pip ? layout.pip.width/layout.width : cut.zoom??1;
    const x = pip ? layout.pip.x : (1-z)*layout.width*.5;
    const y = pip ? layout.pip.y : (1-z)*layout.height*.38;
    const region = [crop[0]*z+x,crop[1]*z+y,crop[2]*z,crop[3]*z].map(Math.round);
    const view = {id,from,to,sourceFrame,source:asset.path,transform:[x,y,z],pip};
    const previous = views.at(-1);
    const contiguous = previous && previous.to===from-1 && previous.source===view.source &&
      previous.sourceFrame+from-previous.from===sourceFrame && pip===previous.pip;
    if (contiguous) windows.at(-1).to=to;
    else windows.push({id,from,to,crop:region});
    views.push(view);
  }
  for (const item of windows) if (item.to-item.from+1<60)
    throw new Error('Use at least two continuous seconds of speech for the lip check: '+item.id);
  return {views,windows};
}

export async function referenceImages({timeline,script},ranges,folder) {
  const frames=[...new Set(ranges.map(r=>r.reference-1))];
  fs.mkdirSync(folder,{recursive:true});
  const entryPath=path.join(TEMPLATE_DIR,'src/styles/studio-host/matte.tsx');
  const pubDir=path.join(TEMPLATE_DIR,'public');
  const inputProps={timeline,script,subtitleMode:'overlay'};
  const selected=await bundleAndSelect({entryPath,pubDir,inputProps});
  const {renderer,serveUrl,composition,browserExecutable}=selected;
  try {
    await renderer.renderFrames({
      serveUrl, composition, browserExecutable, inputProps, outputDir:null, frames, concurrency:2,
      imageFormat:'png', logLevel:'error', onStart(){}, onFrameUpdate(){},
      onFrameBuffer(buffer,frame) {fs.writeFileSync(path.join(folder,(frame+1)+'.png'),buffer);},
    });
  } finally {
    fs.rmSync(serveUrl,{recursive:true,force:true});
  }
}

export async function inspect({run,script},video,work) {
  const timeline=readJson(local(run,'timeline.json'));
  const {assets}=readJson(local(run,'assets_manifest.json'));
  const cuts=readJson(local(run,'cuts.json'));
  const {views,windows}=speakerViews(cuts,assets);
  const ranges=cueRanges(timeline);
  const result={timing:readJson(local(run,'studio.timing.json'))};
  const measure=(engine,name,args)=>{
    const file=local(work,name+'.json');
    worker(engine,name,[...args,'--video',video,'--out',file],work);
    const output=readJson(file);
    if (!output.passed) throw new Error(name+' failed. See '+file);
    return output;
  };
  result.mix=measure('template','mix_meter',['--film',run]);
  if (windows.length) {
    const file=local(work,'windows.json');
    writeJson(file,windows);
    result.lips=measure('sync','lip_meter',['--model-dir',local(home,'engines/syncnet'),'--windows',file]);
  } else result.lips={applicable:false,windows:[]};
  const matte=local(work,'matte');
  try {
    await referenceImages({timeline,script},ranges,matte);
    const spec=local(work,'reference.json');
    writeJson(spec,{ranges,views,layout,colors,matte,total:timeline.totalFrames});
    result.pixels=measure('template','pixel_meter',['--spec',spec]);
  } finally {
    fs.rmSync(matte,{recursive:true,force:true});
  }
  return result;
}
