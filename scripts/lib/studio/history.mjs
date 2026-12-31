import fs from 'node:fs';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {fileDigest, readJson, writeJson} from '../files.mjs';
import {local, sourceKey} from './library.mjs';
import {expandReplay} from './replay.mjs';

export function generationDir({run},id) {
  if (typeof id!=='string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))
    throw new Error('Expected a studio generation UUID');
  return local(run,'.generations/'+id);
}

export function openCache({root,slug,cache},create=false) {
  if (!cache) return;
  const marker=local(cache,'project.json');
  const owner={version:1,root,slug};
  if (create && !fs.existsSync(cache)) {
    fs.mkdirSync(path.dirname(cache),{recursive:true});
    fs.mkdirSync(cache);
    writeJson(marker,owner);
  }
  if (!fs.existsSync(marker) || !isDeepStrictEqual(readJson(marker),owner))
    throw new Error('Missing or unrelated studio cache: '+cache);
}

// Only successful builds are enrolled. Never select directories by name, age or mtime.
function inventory(dir) {
  const entries=[];
  function visit(folder) {
    for (const name of fs.readdirSync(folder).sort()) {
      const file=path.join(folder,name);
      const stat=fs.lstatSync(file);
      const rel=path.relative(dir,file);
      if (stat.isDirectory()) {
        entries.push([rel,null]);
        visit(file);
      } else if (stat.isFile() && stat.nlink===1) entries.push([rel,fileDigest(file)]);
      else throw new Error('Linked or special cache entry: '+file);
    }
  }
  visit(dir);
  return entries;
}

function objectFile(cache,sha) {
  if (typeof sha!=='string' || !/^[a-f0-9]{64}$/.test(sha)) throw new Error('Invalid cache digest');
  return local(cache,'objects/'+sha);
}

function fold(ctx,{id,digest}) {
  const {cache,run}=ctx;
  const dir=generationDir(ctx,id);
  if (readJson(local(run,'render.meta.json')).generation===id) throw new Error('Cannot archive the current render');
  const entries=inventory(dir);
  if (sourceKey(id,entries)!==digest) throw new Error('Preserving edited render '+id);
  const index=local(cache,'archives/'+id+'.json');
  const manifest={id,digest,entries};
  if (fs.existsSync(index) && !isDeepStrictEqual(readJson(index),manifest))
    throw new Error('Conflicting render archive '+id);
  fs.mkdirSync(local(cache,'objects'),{recursive:true});
  const verified=new Set();
  let sharedBytes=0;
  for (const [name,sha] of entries) {
    if (sha===null) continue;
    const file=objectFile(cache,sha);
    const src=local(dir,name);
    if (fs.existsSync(file)) sharedBytes+=fs.statSync(src).size;
    else fs.copyFileSync(src,file,fs.constants.COPYFILE_EXCL);
    if (verified.has(sha)) continue;
    if (fileDigest(file)!==sha) throw new Error('Damaged archive object: '+sha);
    verified.add(sha);
  }
  fs.mkdirSync(path.dirname(index),{recursive:true});
  writeJson(index,manifest);
  if (!isDeepStrictEqual(readJson(index),manifest)) throw new Error('Archive readback failed');
  const retired=local(cache,'retiring-'+id);
  if (fs.existsSync(retired)) throw new Error('Unfinished archive: '+retired);
  fs.renameSync(dir,retired);
  try {
    if (!isDeepStrictEqual(inventory(retired),entries)) throw new Error('Render changed while archiving');
  } catch (error) {
    fs.renameSync(retired,dir);
    throw error;
  }
  // Each entry now has an independently verified copy in the object store.
  for (const [name,sha] of entries.toReversed()) {
    const file=local(retired,name);
    if (sha===null) fs.rmdirSync(file);
    else fs.unlinkSync(file);
  }
  fs.rmdirSync(retired);
  console.log('[studio] archived '+id+' · shared '+Math.round(sharedBytes/1048576)+' MiB');
}

export function retainGeneration(ctx,quality) {
  const {run,cache}=ctx;
  if (!cache) return;
  openCache(ctx);
  const id=quality.generation;
  const dir=generationDir(ctx,id);
  const meta=readJson(local(run,'render.meta.json'));
  const report=readJson(local(dir,'report.json'));
  if (quality.passed!==true || id!==meta.generation || report.passed!==true || report.generation!==id ||
      meta.slug!==ctx.slug || meta.style!=='studio-host' ||
      report.renderDigest!==fileDigest(local(dir,'render.meta.json')) ||
      !isDeepStrictEqual(meta,readJson(local(dir,'render.meta.json'))))
    throw new Error('Only verified studio generations can enter history');
  const file=local(cache,'recent.json');
  const recent=fs.existsSync(file)?readJson(file):[];
  if (recent.some(item=>item.id===id)) return;
  recent.push({id,digest:sourceKey(id,inventory(dir))});
  writeJson(file,recent);
  while (recent.length>2) {
    const oldest=recent.shift();
    // An independently edited generation stays in place and leaves automatic management.
    try { fold(ctx,oldest); }
    catch (error) { console.warn('[studio] history: '+error.message); }
    writeJson(file,recent);
  }
}

// Never silently re-enrol a modified directory as a trusted render.
export function trackGeneration(ctx,id) {
  if (!ctx.cache) return () => {};
  const file=local(ctx.cache,'recent.json');
  const recent=fs.existsSync(file)?readJson(file):[];
  const item=recent.find(row=>row.id===id);
  if (!item) return () => {};
  const digest=()=>sourceKey(id,inventory(generationDir(ctx,id)));
  if (item.digest!==digest()) throw new Error('Preserving edited render '+id);
  return () => {
    if (!isDeepStrictEqual(recent,readJson(file))) throw new Error('Render history changed');
    item.digest=digest();
    writeJson(file,recent);
  };
}

function expand(dir,id) {
  const meta=readJson(local(dir,'render.meta.json'));
  if (meta.generation!==id) throw new Error('Render generation mismatch');
  return expandReplay(dir,meta);
}

export function restoreGeneration(ctx,id) {
  openCache(ctx);
  const dest=generationDir(ctx,id);
  if (fs.existsSync(local(dest,'studio-replay'))) {
    const commit=trackGeneration(ctx,id);
    expand(dest,id);
    commit();
    return dest;
  }
  if (!ctx.cache) throw new Error('Project-local renders already use full history');
  if (fs.existsSync(dest)) throw new Error('Generation already exists: '+dest);
  const manifest=readJson(local(ctx.cache,'archives/'+id+'.json'));
  const {digest,entries}=manifest;
  if (manifest.id!==id || sourceKey(id,entries)!==digest) throw new Error('Invalid render archive '+id);
  const temp=fs.mkdtempSync(local(ctx.cache,'.restore-'));
  try {
    for (const [name,sha] of entries) {
      const file=local(temp,name);
      if (sha===null) fs.mkdirSync(file);
      else fs.copyFileSync(objectFile(ctx.cache,sha),file,fs.constants.COPYFILE_EXCL);
    }
    if (sourceKey(id,inventory(temp))!==digest) throw new Error('Restored bytes differ from the archive');
    if (fs.existsSync(local(temp,'studio-replay'))) expand(temp,id);
    fs.renameSync(temp,dest);
    return dest;
  } finally {
    fs.rmSync(temp,{recursive:true,force:true});
  }
}
