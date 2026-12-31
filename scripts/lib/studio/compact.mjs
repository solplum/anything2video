import fs from 'node:fs';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {fileDigest, readJson} from '../files.mjs';
import {lockDirectory} from '../lock.mjs';
import {renderDigests, verifyProvenance} from '../provenance.mjs';
import {assertPublication, projectDigest} from './delivery.mjs';
import {generationDir, openCache, trackGeneration} from './history.mjs';
import {local} from './library.mjs';
import {compactReplay} from './replay.mjs';

function passed(q, slug) {
  return q?.slug===slug && q.passed===true && q.determinism===true &&
    q.mix?.passed===true && q.pixels?.passed===true &&
    (q.lips?.passed===true || q.lips?.applicable===false);
}

function publication(ctx) {
  const {root,run,plan}=ctx;
  const q=readJson(local(root,'work/studio-quality.json'));
  const record=readJson(local(run,'studio.generation.json'));
  const files=[plan.slug+'.mp4',plan.slug+'.en.srt',plan.slug+'.bilingual.srt','cover.jpg'];
  if (!passed(q,plan.slug) || !files.every(name=>q.files?.[name]?.sha256) ||
      q.generation!==record.generation || q.inputs!==record.inputs || q.inputs!==projectDigest(ctx) ||
      !/^work[\\/]inspection-[\w-]+$/.test(q.evidence) ||
      !isDeepStrictEqual(q,readJson(local(root,q.evidence+'/quality.json'))))
    throw new Error('Compaction requires a verified publication and unchanged lesson');
  assertPublication(root,q);
  return q;
}

function candidates(ctx,current,history) {
  const ids=new Set([current]);
  if (history) {
    const work=local(ctx.root,'work');
    for (const item of fs.readdirSync(work,{withFileTypes:true})) {
      if (!item.isDirectory() || !/^inspection-[\w-]+$/.test(item.name)) continue;
      const file=local(work,item.name+'/quality.json');
      if (!fs.existsSync(file)) continue;
      const q=readJson(file);
      if (passed(q,ctx.plan.slug) && path.normalize(q.evidence)===path.join('work',item.name) &&
          fs.existsSync(generationDir(ctx,q.generation))) ids.add(q.generation);
    }
  }
  return ids;
}

function certificate(ctx,id,archive) {
  const meta=readJson(local(archive,'render.meta.json'));
  const report=readJson(local(archive,'report.json'));
  const film=readJson(local(archive,'film.json'));
  if (meta.slug!==ctx.slug || meta.style!=='studio-host' || meta.generation!==id ||
      film.slug!==ctx.slug || film.style!==meta.style || !report.passed || !report.determinism?.passed ||
      report.generation!==id || report.renderDigest!==fileDigest(local(archive,'render.meta.json')) ||
      !isDeepStrictEqual(report.digests,meta.digests))
    throw new Error('Uncertified or edited generation '+id);
  return {meta,report,film};
}

function compactOne(ctx,quality,id,dryRun) {
  const dir=generationDir(ctx,id);
  const seal=certificate(ctx,id,dir);
  const {meta,film,report}=seal;
  if (id===quality.generation) {
    const current=readJson(local(ctx.run,'report.json'));
    if (!isDeepStrictEqual(current,report)) throw new Error('Current report differs from the archive');
    verifyProvenance(ctx.run,film,current);
  }
  if (!isDeepStrictEqual(renderDigests(dir,dir,film),meta.digests))
    throw new Error('Preserving modified render '+id);
  const commit=trackGeneration(ctx,id);
  const result=compactReplay(dir,meta,dryRun,()=>{
    if (!isDeepStrictEqual(certificate(ctx,id,dir),seal) || !isDeepStrictEqual(quality,publication(ctx)))
      throw new Error('Project changed during compaction');
  });
  if (result.state==='compacted') commit();
  return {generation:id,...result};
}

export function compactProject(ctx,{dryRun=false,history=false}={}) {
  openCache(ctx);
  const unlock=lockDirectory(ctx.run);
  try {
    const quality=publication(ctx);
    const results=[];
    for (const id of candidates(ctx,quality.generation,history)) {
      try {
        results.push(compactOne(ctx,quality,id,dryRun));
      } catch (error) {
        if (id===quality.generation) throw error;
        results.push({generation:id,state:'preserved',reason:error.message});
      }
    }
    const savedBytes=results.reduce((n,result)=>n+(result.savedBytes??0),0);
    const summary={dryRun,savedBytes,results};
    console.log('[studio] compact '+JSON.stringify(summary));
    return summary;
  } finally {
    unlock();
  }
}
