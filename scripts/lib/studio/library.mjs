import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {checkedPath, disjoint, fileDigest, inside, readJson, writeJson} from '../files.mjs';
import {probeVideoAsset} from '../assets.mjs';
import {REPO_ROOT, VENV_PYTHON} from '../catalog.mjs';

const userData = process.platform === 'win32' ? path.join(os.homedir(),'AppData','Local') :
  process.env.XDG_DATA_HOME || path.join(os.homedir(),'.local','share');
export const home = checkedPath(process.env.A2V_STUDIO_HOME || path.join(userData,'anything2video'));
const engines = path.join(home, 'engines');
const library = path.join(home, 'presenters');

export function id(value, what = 'id') {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(value))
    throw new Error('Invalid studio ' + what);
  return value;
}

export function text(value, what) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Missing studio ' + what);
  return value.trim();
}

export function local(root, name) {
  if (!name || typeof name !== 'string' || path.isAbsolute(name) || /[:\0]|(^|[\\/])\.\.([\\/]|$)/.test(name))
    throw new Error('Expected a project-relative path: ' + name);
  const absolute = checkedPath(path.resolve(root, name));
  if (!inside(root, absolute)) throw new Error('Outside project: ' + name);
  return absolute;
}

export function cropBox(crop, width=1920, height=1080) {
  const [x,y,w,h] = crop??[];
  if (crop?.length!==4 || ![x,y,w,h].every(Number.isInteger) ||
      Math.min(x,y)<0 || Math.min(w,h)<1 || x+w>width || y+h>height)
    throw new Error('Invalid studio region: '+JSON.stringify(crop));
  return crop;
}

export function sourceKey(...items) {
  return createHash('sha256').update(JSON.stringify(items)).digest('hex');
}

export function renderCache(root,slot,token) {
  const cache=local(home,'render-cache/'+sourceKey(checkedPath(root),slot,token).slice(0,24));
  disjoint(root,cache);
  return cache;
}

export function projectFiles(root,slug) {
  const slot = id(slug,'slug')+'-'+sourceKey(checkedPath(root)).slice(0,12);
  const code = local(REPO_ROOT,'template/src/films/'+slot+'__studio-host');
  const file=local(root,'work/studio-owner.json');
  const run=local(root,'work/film');
  if (!fs.existsSync(file)) return {slug:slot,run,code};
  const owner=readJson(file);
  if (owner?.version!==1 || owner.slot!==slot)
    throw new Error('Studio workspace belongs to a different project');
  if ((owner.storage===undefined || owner.storage==='project') && owner.cache===undefined && owner.token===undefined)
    return {slug:slot,run,code};
  if (owner.storage!=='library' || typeof owner.token!=='string' || !/^[a-f0-9]{32}$/.test(owner.token))
    throw new Error('Invalid studio storage configuration');
  const cache=renderCache(root,slot,owner.token);
  if (cache!==owner.cache || fs.existsSync(run))
    throw new Error('Studio storage changed. Check A2V_STUDIO_HOME and work/film before continuing.');
  return {slug:slot,run:local(cache,'film'),code,cache};
}

export function studioWorker(name) {
  return path.join(REPO_ROOT, 'scripts/studio', name + '.py');
}

export function worker(engine, name, args, cwd) {
  const runtime=['drive','sync'].includes(engine)?'speech':engine;
  const python = engine === 'template' ? VENV_PYTHON : checkedPath(
    process.env['A2V_STUDIO_'+engine.toUpperCase()+'_PYTHON'] ||
    path.join(engines,runtime,'.venv',process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python'));
  if (!fs.existsSync(python)) throw new Error('Missing local ' + engine + ' runtime at ' + python);
  const entry = name === 'speech' && process.platform === 'win32' ? 'speech_windows' : name;
  execFileSync(python, ['-B', studioWorker(entry), ...args], {
    cwd, stdio: 'inherit', windowsHide: true, env: {
      ...process.env, PYTHONUTF8: '1', PYTHONNOUSERSITE: '1', HF_HUB_OFFLINE: '1', TRANSFORMERS_OFFLINE: '1',
      HF_HOME: path.join(engines, 'hf'), NLTK_DATA: path.join(engines, 'align/cache/nltk'),
      TORCH_HOME: path.join(engines, 'align/cache/torch'), A2V_STUDIO_HOME: home,
      OMP_NUM_THREADS: '4', MKL_NUM_THREADS: '4', TOKENIZERS_PARALLELISM: 'false',
    },
  });
}

function membership(entry) {
  if (entry.version !== 1) throw new Error('Expected presenter version 1');
  id(entry.id, 'presenter');
  text(entry.license, 'presenter usage rights');
  text(entry.anchorText, 'voice transcript');
  const files = [entry.portrait, entry.anchor];
  if (!Array.isArray(entry.takes)) throw new Error('Expected presenter takes');
  const seen = new Set();
  for (const take of entry.takes) {
    if (seen.has(id(take.id, 'take'))) throw new Error('Duplicate take ' + take.id);
    seen.add(take.id);
    text(take.expression, 'expression');
    cropBox(take.crop);
    files.push(take.video);
    if (take.audio) files.push(take.audio);
  }
  return new Set(files);
}

function inspectMedia(file,kind) {
  const selected=kind==='portrait'?'v:0':'a:0';
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams',selected,
    '-show_entries','stream=width,height,sample_rate,duration:format=duration','-of','json',file],
    {windowsHide:true,encoding:'utf8',stdio:'pipe'}));
  const stream=info.streams?.[0];
  const valid=kind==='portrait' ? stream?.width>0 && stream.height>0 :
    stream?.sample_rate>0 && Number(stream.duration??info.format?.duration)>0;
  if (!valid) throw new Error('No usable '+kind+' in '+file);
  execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-map','0:'+selected,'-f','null','-'],
    {windowsHide:true,stdio:'pipe'});
}

export function enroll(directory) {
  const folder = checkedPath(directory);
  const entry = readJson(local(folder,'presenter.json'));
  const files = membership(entry);
  const dest = local(library,entry.id);
  if (fs.existsSync(dest)) throw new Error('Presenter already enrolled. Use a new version ID for ' + entry.id);
  inspectMedia(local(folder,entry.portrait),'portrait');
  inspectMedia(local(folder,entry.anchor),'voice');
  const hashes = {};
  for (const name of files) hashes[name] = fileDigest(local(folder,name));
  for (const take of entry.takes) {
    const {width,height,durationSec,fps} = probeVideoAsset(local(folder,take.video), true);
    if (width*9 !== height*16 || !(fps>0)) throw new Error('Expected a 16:9 take: ' + take.id);
    if (take.audio) inspectMedia(local(folder,take.audio),'voice');
    Object.assign(take,{width,height,durationSec,fps});
  }
  fs.mkdirSync(checkedPath(library), {recursive:true});
  const tmp = fs.mkdtempSync(path.join(library,'.enroll-'));
  try {
    for (const name of files) {
      const to = local(tmp,name);
      fs.mkdirSync(path.dirname(to),{recursive:true});
      fs.copyFileSync(local(folder,name),to,fs.constants.COPYFILE_EXCL);
      if (fileDigest(to)!==hashes[name]) throw new Error('Presenter changed during import: ' + name);
    }
    writeJson(path.join(tmp,'presenter.json'), {...entry,hashes});
    fs.renameSync(tmp,dest);
  } finally {
    fs.rmSync(tmp,{recursive:true,force:true});
  }
  return dest;
}

export function presenter(who = 'D') {
  const dir = local(library,id(who,'presenter'));
  const entry = readJson(local(dir,'presenter.json'));
  if (entry.id !== who) throw new Error('Presenter id mismatch');
  for (const name of membership(entry)) {
    if (entry.hashes?.[name] !== fileDigest(local(dir,name))) throw new Error('Presenter digest mismatch: ' + name);
  }
  return {...entry,dir};
}

export function listPresenters() {
  if (!fs.existsSync(library)) return [];
  return fs.readdirSync(library,{withFileTypes:true}).filter(d=>d.isDirectory()&&!d.name.startsWith('.')).map(d => {
    const {id,license,takes} = presenter(d.name);
    return {id,license,takes:takes.map(({id,expression,durationSec})=>({id,expression,durationSec}))};
  });
}
