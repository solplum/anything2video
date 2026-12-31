import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {REPO_ROOT} from '../scripts/lib/catalog.mjs';
import {fileDigest,readJson,treeDigest,writeJson} from '../scripts/lib/files.mjs';
import {openCache,restoreGeneration,retainGeneration} from '../scripts/lib/studio/history.mjs';
import {projectFiles} from '../scripts/lib/studio/library.mjs';
import {publish} from '../scripts/lib/studio/delivery.mjs';
import {createTempPublicDir} from '../scripts/lib/remotion-host.mjs';

function fixture(t,mode='library') {
  const base=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'a2v-history-'));
  t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
  const root=path.join(base,'lesson'),home=path.join(base,'library');
  const invoke=(action,...args)=>execFileSync(process.execPath,[
    path.join(REPO_ROOT,'scripts/a2v.mjs'),'studio',action,'--project',root,...args
  ],{encoding:'utf8',windowsHide:true,stdio:'pipe',env:{...process.env,A2V_STUDIO_HOME:home}});
  const init=()=>invoke('init','--slug','waves','--topic','Read the waveform',...(mode?['--storage',mode]:[]));
  if (mode==='bad') return {root,init};
  const msg=init();
  const marker=path.join(root,'work/studio-owner.json');
  const owner=readJson(marker);
  const {cache,slot:slug}=owner;
  const run=cache?path.join(cache,'film'):path.join(root,'work/film');
  assert.ok(msg.includes(run));
  return {base,root,cache,run,slug,owner,marker,invoke,home};
}

function release(ctx,shared='reused visual bytes') {
  const id=randomUUID();
  const archive=path.join(ctx.run,'.generations',id);
  fs.mkdirSync(path.join(archive,'bundle/public'),{recursive:true});
  fs.mkdirSync(path.join(archive,'empty'));
  fs.writeFileSync(path.join(archive,'bundle/public/frame.png'),shared);
  fs.writeFileSync(path.join(archive,'render.mp4'),'independent render '+id);
  const meta={generation:id,slug:ctx.slug,style:'studio-host'};
  const header=path.join(archive,'render.meta.json');
  writeJson(header,meta);
  writeJson(path.join(ctx.run,'render.meta.json'),meta);
  const quality={...meta,passed:true,renderDigest:fileDigest(header)};
  writeJson(path.join(archive,'report.json'),quality);
  const sha=treeDigest(archive);
  retainGeneration(ctx,quality);
  return {archive,sha,id,quality};
}

test('studio init pins the selected library, fails closed on redirected workspaces and stays lazy',t=>{
  const ctx=fixture(t);
  const {owner,cache,marker,invoke,home}=ctx;
  assert.equal(path.dirname(cache),path.join(home,'render-cache'));
  assert.equal(fs.existsSync(cache),false);
  writeJson(marker,{...owner,cache:ctx.base});
  assert.throws(()=>invoke('prepare'),/Studio storage changed/);
  writeJson(marker,{...owner,storage:'project'});
  assert.throws(()=>invoke('prepare'),/storage configuration/);
  writeJson(marker,owner);
  fs.mkdirSync(cache,{recursive:true});
  assert.throws(()=>openCache(ctx,true),/unrelated/);
  writeJson(path.join(cache,'project.json'),{version:1,root:home,slug:ctx.slug});
  assert.throws(()=>openCache(ctx),/unrelated/);
  assert.throws(()=>fixture(t,'bad').init(),/--storage/);
});

test('platform choice, explicit project storage and original version 1 owners preserve local runs',t=>{
  assert.equal(fixture(t,'').owner.storage,process.platform==='win32'?'library':'project');
  const ctx=fixture(t,'project');
  const {root,marker,owner,run}=ctx;
  assert.equal(projectFiles(root,'waves').run,run);
  writeJson(marker,{version:1,slot:owner.slot});
  assert.equal(projectFiles(root,'waves').run,run);
  for(let i=0;i<4;i++) release(ctx);
  assert.equal(fs.readdirSync(path.join(run,'.generations')).length,4);
  assert.throws(()=>restoreGeneration(ctx,randomUUID()),/full history/);
  writeJson(marker,null);
  assert.throws(()=>projectFiles(root,'waves'),/different project/);
});

test('only two recent renders are live, old generations share bytes and the CLI restores exact files',t=>{
  const ctx=fixture(t);
  openCache(ctx,true);
  const [a,b,c,d]=Array.from({length:4},()=>release(ctx));
  assert.deepEqual(fs.readdirSync(path.join(ctx.run,'.generations')).sort(),[c.id,d.id].sort());
  const manifest=g=>readJson(path.join(ctx.cache,'archives',g.id+'.json'));
  const sha=manifest(a).entries.find(([name])=>name.endsWith('frame.png'))[1];
  assert.equal(sha,manifest(b).entries.find(([name])=>name.endsWith('frame.png'))[1]);
  assert.equal(fs.readdirSync(path.join(ctx.cache,'objects')).length,7);
  retainGeneration(ctx,d.quality);
  assert.equal(readJson(path.join(ctx.cache,'recent.json')).length,2);
  ctx.invoke('restore','--generation',a.id);
  assert.equal(treeDigest(a.archive),a.sha);
  assert.ok(fs.existsSync(path.join(a.archive,'empty')));
  assert.equal(readJson(path.join(ctx.run,'render.meta.json')).generation,d.id);
  assert.throws(()=>ctx.invoke('restore','--generation',a.id),/already exists/);
  assert.throws(()=>ctx.invoke('restore','--generation','../other'),/UUID/);
  fs.writeFileSync(path.join(a.archive,'bundle/public/frame.png'),'editor change');
  assert.equal(fileDigest(path.join(ctx.cache,'objects',sha)),sha);
  fs.writeFileSync(path.join(ctx.cache,'objects',sha),'bad bytes');
  assert.throws(()=>restoreGeneration(ctx,b.id),/differ/);
  assert.equal(fs.existsSync(b.archive),false);
  assert.equal(treeDigest(d.archive),d.sha);
});

test('edits, failed certification, untracked folders and damaged objects never authorize pruning',t=>{
  const ctx=fixture(t);
  openCache(ctx,true);
  const custom=path.join(ctx.run,'.generations','manual');
  fs.mkdirSync(custom,{recursive:true});
  const first=release(ctx);
  const edit=path.join(first.archive,'editor.txt');
  fs.writeFileSync(edit,'mine');
  retainGeneration(ctx,first.quality);
  const second=release(ctx);
  const original=readJson(path.join(ctx.cache,'recent.json'));
  assert.throws(()=>retainGeneration(ctx,{...second.quality,passed:false}),/verified/);
  assert.deepEqual(readJson(path.join(ctx.cache,'recent.json')),original);
  release(ctx);
  assert.equal(fs.readFileSync(edit,'utf8'),'mine');
  const sha=fileDigest(path.join(second.archive,'bundle/public/frame.png'));
  fs.mkdirSync(path.join(ctx.cache,'objects'),{recursive:true});
  fs.writeFileSync(path.join(ctx.cache,'objects',sha),'altered');
  release(ctx);
  assert.equal(treeDigest(second.archive),second.sha);
  assert.ok(fs.existsSync(custom));
});

test('junctions cannot redirect the object store or a restore operation',t=>{
  const ctx=fixture(t);
  openCache(ctx,true);
  const first=release(ctx);
  release(ctx);
  const external=path.join(ctx.base,'elsewhere');
  fs.mkdirSync(external);
  fs.symlinkSync(external,path.join(ctx.cache,'objects'),process.platform==='win32'?'junction':'dir');
  release(ctx);
  assert.deepEqual(fs.readdirSync(external),[]);
  assert.equal(treeDigest(first.archive),first.sha);
  fs.symlinkSync(external,path.join(ctx.cache,'archives'),process.platform==='win32'?'junction':'dir');
  assert.throws(()=>restoreGeneration(ctx,randomUUID()),/Symlink/);
});

test('a typeset tutorial can omit stroke data without losing fonts or other public assets',t=>{
  const {root}=fixture(t);
  const legacy=createTempPublicDir(root,'stills',1);
  assert.ok(fs.lstatSync(path.join(legacy,'hanzi')).isSymbolicLink());
  const tutorial=createTempPublicDir(root,'render',1,{hanziChars:[]});
  assert.deepEqual(fs.readdirSync(path.join(tutorial,'hanzi')),[]);
  for (const name of ['fonts','textures','audio.wav']) assert.ok(fs.existsSync(path.join(tutorial,name)));
});

test('managed delivery avoids a complete duplicate package and still refuses an edited public file',t=>{
  const {root}=fixture(t);
  const name='waves.mp4';
  const dest=path.join(root,name);
  fs.writeFileSync(dest,'same');
  const files={[name]:{sha256:fileDigest(dest)}};
  const record=path.join(root,'work/studio-quality.json');
  writeJson(record,{files,generation:'first'});
  const out=path.join(root,'work/inspection-1/delivery');
  fs.mkdirSync(out,{recursive:true});
  fs.copyFileSync(dest,path.join(out,name));
  publish(root,out,{files,generation:'second'},true);
  assert.equal(readJson(record).generation,'second');
  assert.equal(fs.existsSync(path.join(out,name)),false);
  assert.equal(fs.existsSync(path.join(root,'work/inspection-1/previous')),false);
  fs.writeFileSync(dest,'user edit');
  assert.throws(()=>publish(root,out,{files,generation:'third'},true),/Published file changed/);
  assert.equal(fs.readFileSync(dest,'utf8'),'user edit');
});
