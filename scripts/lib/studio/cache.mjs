import fs from 'node:fs';
import path from 'node:path';
import {atomicWrite, fileDigest, readJson, writeJson} from '../files.mjs';
import {home, id, local} from './library.mjs';

export function approvedPickups(plan,root=home) {
  const selected=new Set(plan.beats.filter(b=>b.reusable===true).map(b=>b.id));
  if (!selected.size) return;
  if (plan.voice.kind!=='local') throw new Error('Only local presenter lines can be marked reusable');
  const shelf=local(root,'pickups/'+id(plan.presenter??'D'));
  const pending=new Map();
  const hits=new Set();
  return {
    request(beat,output) {
      if (!selected.has(beat)) return;
      const key=path.basename(output);
      if (pending.has(key)) return;
      pending.set(key,output);
      if (cached(output)) return;
      const dir=local(shelf,key);
      if (!fs.existsSync(dir)) return;
      const entry=readJson(local(dir,'receipt.json'));
      const source=local(dir,key);
      if (entry.key!==key || !entry.generation || fileDigest(source)!==entry.sha256)
        throw new Error('Unverified shared pickup: '+key);
      atomicWrite(output,fs.readFileSync(source));
      if (fileDigest(output)!==entry.sha256) throw new Error('Incomplete pickup copy: '+key);
      seal(output);
      hits.add(key);
      console.log('[studio] local library hit: '+key);
    },
    archive(generation) {
      fs.mkdirSync(shelf,{recursive:true});
      const stored=[];
      for (const [key,file] of pending) {
        const dest=local(shelf,key);
        if (fs.existsSync(dest)) continue;
        if (!cached(file)) throw new Error('Unsealed pickup: '+key);
        const tmp=fs.mkdtempSync(local(shelf,'.pending-'));
        try {
          const copy=local(tmp,key);
          fs.copyFileSync(file,copy);
          const sha256=fileDigest(copy);
          if (sha256!==fileDigest(file)) throw new Error('Changed during archive: '+key);
          writeJson(local(tmp,'receipt.json'),{key,generation,sha256});
          fs.renameSync(tmp,dest);
          stored.push(key);
        } finally {
          fs.rmSync(tmp,{force:true,recursive:true});
        }
      }
      return {stored,hits:[...hits]};
    },
  };
}

export function cached(file) {
  return fs.existsSync(file) && fs.existsSync(file+'.sha256') && fs.readFileSync(file+'.sha256','utf8').trim()===JSON.stringify(fileDigest(file));
}

export function seal(file) {
  writeJson(file+'.sha256',fileDigest(file));
}

export function pickups(folder,requests,execute) {
  const outputs=[...new Map(requests.map(task=>[task.output,task])).values()].filter(task=>!cached(task.output));
  if (!outputs.length) return;
  const batch=fs.mkdtempSync(local(folder,'pending-'));
  const jobs=outputs.map(task=>({...task,output:local(batch,path.basename(task.output))}));
  try {
    execute(jobs,local(batch,'job.json'));
  } finally {
    for (const [i,job] of jobs.entries()) if (fs.existsSync(job.output)) {
      const target=outputs[i].output;
      fs.renameSync(job.output,target);
      seal(target);
    }
    fs.rmSync(batch,{recursive:true,force:true});
  }
  for (const {output} of outputs)
    if (!cached(output)) throw new Error('No completed output for '+output);
}
