import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {REPO_ROOT} from '../scripts/lib/catalog.mjs';
import {fileDigest,readJson,treeDigest,writeJson} from '../scripts/lib/files.mjs';
import {indexStatus,renderDigests,verifyProvenance} from '../scripts/lib/provenance.mjs';
import {compactProject} from '../scripts/lib/studio/compact.mjs';
import {projectDigest} from '../scripts/lib/studio/delivery.mjs';
import {stageStudioFrames} from '../scripts/lib/studio/frames.mjs';
import {generationDir,openCache,restoreGeneration,retainGeneration} from '../scripts/lib/studio/history.mjs';
import {compactReplay} from '../scripts/lib/studio/replay.mjs';

function folder(t) {
  const tmp=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'a2v-compact-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  return tmp;
}

function put(root,rel,value) {
  const file=path.join(root,rel);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  if (typeof value==='string' || Buffer.isBuffer(value)) fs.writeFileSync(file,value);
  else writeJson(file,value);
}

function fixture(t,library=false) {
  const dir=folder(t), root=path.join(dir,'project'), code=path.join(dir,'slot');
  const cache=library?path.join(dir,'library'):undefined;
  const run=cache?path.join(cache,'film'):path.join(root,'work/film');
  const plan={slug:'demo',beats:[],music:'none',voice:{kind:'local'}};
  const ctx={root,run,cache,code,plan,slug:'demo-01'};
  put(root,'scripts/studio.json',plan);
  put(code,'Film.tsx','film source');
  openCache(ctx,true);
  return ctx;
}

function release(ctx,withVideo=false) {
  const {root,run,plan,slug}=ctx;
  const generation=randomUUID(), dir=generationDir(ctx,generation);
  const bundle=path.join(dir,'bundle'), pub=path.join(bundle,'public');
  const film={slug,style:'studio-host'};
  const base=slug+'-studio-host';
  const assets=[];
  put(bundle,'app.js','console.log(1);\n'.repeat(1000));
  put(pub,'audio.wav',Buffer.alloc(6000));
  if (withVideo) {
    const publicPath='user-assets/host.mp4';
    const source=path.join(pub,publicPath);
    fs.mkdirSync(path.dirname(source));
    execFileSync('ffmpeg',['-v','error','-nostdin','-f','lavfi','-i','testsrc2=size=160x90:rate=30',
      '-frames:v','6','-c:v','libx264','-pix_fmt','yuv420p',source],{windowsHide:true});
    const asset={kind:'video',publicPath,id:'host',fps:30,durationSec:.2,sha256:fileDigest(source),studioFrames:[[1,2],[5,6]]};
    stageStudioFrames(pub,asset);
    assets.push(asset);
  }
  const images={};
  for (const dest of [dir,run]) {
    put(dest,'film.json',film);
    for (const file of ['script.json','timeline.json','events.json','texts.json','holds.json','mix.meta.json',
      'cuts.json','studio.timing.json']) put(dest,file,{});
    for (const ext of ['.mp4','.srt','.bilingual.srt']) put(dest,base+ext,'render '+generation);
    put(dest,'film-src/Film.tsx','film source');
    put(dest,'audio_mix.wav',Buffer.alloc(6000));
    put(dest,'audio_narration.wav','speech');
    for (const name of ['poster.jpg','contact.jpg','richness_strip.jpg']) {
      put(dest,name,name);
      images[name]=fileDigest(path.join(dest,name));
    }
  }
  put(run,'treatment.md','story');
  put(run,'script.md','script');
  put(dir,'source/template/package-lock.json',{});
  const digests=renderDigests(run,dir,film);
  const meta={...film,generation,renderProps:{assetsManifest:{assets}},digests};
  put(dir,'render.meta.json',meta);
  put(run,'render.meta.json',meta);
  const report={...film,passed:true,generation,images,digests,determinism:{passed:true},
    renderDigest:fileDigest(path.join(dir,'render.meta.json'))};
  for (const dest of [dir,run]) put(dest,'report.json',report);
  const inputs=projectDigest(ctx);
  put(run,'studio.generation.json',{generation,inputs});
  const files={};
  for (const file of ['demo.mp4','demo.en.srt','demo.bilingual.srt','cover.jpg']) {
    put(root,file,file+generation);
    files[file]={sha256:fileDigest(path.join(root,file))};
  }
  const evidence=path.join('work','inspection-'+generation);
  const quality={passed:true,slug:plan.slug,evidence,generation,inputs,files,determinism:true,
    pixels:{passed:true},mix:{passed:true},lips:{applicable:false}};
  put(root,evidence+'/quality.json',quality);
  put(root,'work/studio-quality.json',quality);
  return {dir,generation,film,bundle,quality,meta,report,digest:treeDigest(dir)};
}

test('new tutorials default to compact, with a full retention override and strict flags',t=>{
  const base=folder(t);
  const init=(name,...args)=>{
    const project=path.join(base,name);
    execFileSync(process.execPath,[path.join(REPO_ROOT,'scripts/a2v.mjs'),'studio','init','--project',project,
      '--slug','shadows','--topic','A shadow','--storage','project',...args],{stdio:'pipe',windowsHide:true});
    return readJson(path.join(project,'work/studio-owner.json')).retention;
  };
  assert.equal(init('new'),'compact');
  assert.equal(init('baseline','--retention','full'),'full');
  assert.throws(()=>init('bad','--retention','remove'),/retention/);
});

test('studio compaction replays sparse frames exactly, preserves publication and restores a full local generation',t=>{
  const ctx=fixture(t);
  const g=release(ctx,true);
  const delivered=fileDigest(path.join(ctx.root,'demo.mp4'));
  const snapshot=treeDigest(ctx.root);
  assert.equal(compactProject(ctx,{dryRun:true}).results[0].state,'eligible');
  assert.equal(treeDigest(ctx.root),snapshot);
  const result=compactProject(ctx);
  assert(result.savedBytes>0);
  assert.equal(fs.existsSync(g.bundle),false);
  assert.equal(fileDigest(path.join(ctx.root,'demo.mp4')),delivered);
  assert.equal(indexStatus(ctx.run,g.film,g.report),'PASS');
  const checked=verifyProvenance(ctx.run,g.film,g.report,folder(t));
  assert.equal(treeDigest(checked.bundle),g.meta.digests.bundle);
  assert.deepEqual(fs.readdirSync(path.join(checked.bundle,'public/user-assets/host.mp4.frames')).sort(),['1.png','2.png','5.png','6.png']);
  assert.equal(compactProject(ctx).savedBytes,0);
  assert.equal(restoreGeneration(ctx,g.generation),g.dir);
  assert.equal(treeDigest(g.dir),g.digest);
});

test('only published generations are eligible and the older ones require explicit history selection',t=>{
  const ctx=fixture(t);
  const unapproved=release(ctx);
  put(ctx.root,unapproved.quality.evidence+'/quality.json',{...unapproved.quality,passed:false});
  const previous=release(ctx);
  const edited=release(ctx);
  put(edited.bundle,'notes.txt','retain this');
  const last=release(ctx);
  assert.equal(compactProject(ctx).results.length,1);
  assert.ok(fs.existsSync(previous.bundle));
  const {results}=compactProject(ctx,{history:true});
  assert.equal(results.find(x=>x.generation===edited.generation).state,'preserved');
  assert.equal(treeDigest(unapproved.dir),unapproved.digest);
  assert.ok(fs.existsSync(path.join(edited.bundle,'notes.txt')));
  assert.ok(!fs.existsSync(previous.bundle) && !fs.existsSync(last.bundle));
  restoreGeneration(ctx,previous.generation);
  assert.equal(treeDigest(previous.dir),previous.digest);
});

test('an altered publication, failed meter, edited source or changed archive never authorizes removal',t=>{
  const ctx=fixture(t);
  const g=release(ctx);
  const check=(root,name,replacement)=>{
    const file=path.join(root,name),original=fs.readFileSync(file);
    put(root,name,replacement);
    assert.throws(()=>compactProject(ctx));
    assert(fs.existsSync(g.bundle));
    fs.writeFileSync(file,original);
  };
  check(ctx.root,'demo.mp4','replacement');
  check(ctx.root,'work/studio-quality.json',{...g.quality,mix:{passed:false}});
  check(ctx.code,'Film.tsx','changed');
  check(ctx.run,'report.json',{...g.report,passed:false});
  check(g.bundle,'app.js','edit');
  assert.equal(treeDigest(g.dir),g.digest);
});

test('changes during packing and damaged packets cannot be mistaken for verified replay',t=>{
  const ctx=fixture(t);
  let g=release(ctx);
  assert.throws(()=>compactReplay(g.dir,g.meta,false,()=>put(g.bundle,'edited.txt','new edit')),/changed/);
  assert.equal(fs.readFileSync(path.join(g.bundle,'edited.txt'),'utf8'),'new edit');
  assert.equal(fs.existsSync(path.join(g.dir,'studio-replay')),false);
  g=release(ctx);
  compactProject(ctx);
  const pack=path.join(g.dir,'studio-replay/bundle.zip');
  fs.appendFileSync(pack,'corrupt');
  assert.equal(indexStatus(ctx.run,g.film,g.report),'STALE');
  assert.throws(()=>restoreGeneration(ctx,g.generation),/checksum/);
  assert.equal(fs.existsSync(g.bundle),false);
  assert.ok(fs.existsSync(pack));
});

test('compact versions survive automatic deduplication and restore without altering the current film',t=>{
  const ctx=fixture(t,true);
  const first=release(ctx);
  compactProject(ctx);
  retainGeneration(ctx,first.quality);
  const second=release(ctx);
  retainGeneration(ctx,second.quality);
  compactProject(ctx);
  const third=release(ctx);
  retainGeneration(ctx,third.quality);
  assert.equal(fs.existsSync(first.dir),false);
  assert.equal(restoreGeneration(ctx,first.generation),first.dir);
  assert.equal(treeDigest(first.dir),first.digest);
  assert.equal(treeDigest(third.dir),third.digest);
  assert.equal(readJson(path.join(ctx.run,'render.meta.json')).generation,third.generation);
});
