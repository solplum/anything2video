import fs from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {randomBytes} from 'node:crypto';
import {REPO_ROOT} from '../catalog.mjs';
import {checkedPath, readJson, writeJson} from '../files.mjs';
import {lockDirectory} from '../lock.mjs';
import {enroll, id, listPresenters, local, projectFiles, renderCache, text} from './library.mjs';

function options(args, names) {
  return parseArgs({args, options:Object.fromEntries(names.map(name=>[name,{type:['use-project-art','dry-run','history'].includes(name)?'boolean':'string'}]))}).values;
}

function claimWorkspace(root,slug,storage='project',retention='compact') {
  const file=local(root,'work/studio-owner.json');
  if (fs.existsSync(file)) return projectFiles(root,slug);
  for (const name of ['film','film-sources.json','art-source.json','narration','narration.json','score.json','normalized','presenter','studio-quality.json']) {
    if (fs.existsSync(local(root,'work/'+name))) throw new Error('Existing work/'+name+' is not managed by this tutorial');
  }
  fs.mkdirSync(local(root,'work'),{recursive:true});
  const slot=projectFiles(root,slug).slug;
  const owner={version:1,slot,storage,retention};
  if (storage==='library') {
    owner.token=randomBytes(16).toString('hex');
    owner.cache=renderCache(root,slot,owner.token);
    if (fs.existsSync(owner.cache)) throw new Error('Studio cache already exists: '+owner.cache);
  }
  writeJson(file,owner);
  return projectFiles(root,slug);
}

function start(root, args) {
  const storage=args.storage??(process.platform==='win32'?'library':'project');
  if (!['project','library'].includes(storage)) throw new Error('Expected --storage project or library');
  const retention=args.retention??'compact';
  if (!['compact','full'].includes(retention)) throw new Error('Expected --retention compact or full');
  const topic = text(args.topic, 'topic');
  const slug = id(args.slug, 'slug');
  const seconds = Number(args.seconds ?? 300);
  if (!Number.isFinite(seconds) || seconds<=0) throw new Error('Invalid --seconds');
  for (const d of ['scripts','media','work','practice']) fs.mkdirSync(local(root,d),{recursive:true});
  const spec = local(root,'scripts/studio.json');
  if (fs.existsSync(spec)) throw new Error('Existing studio project: ' + spec);
  const plan = {
    version:1, topic, slug, targetSeconds:seconds, presenter:id(args.presenter ?? 'D'),
    story:{question:'',task:'',success:'',exercise:''}, title:topic, sources:[],
    voice:fs.existsSync(local(root,'media/audio_narration.wav')) ? {kind:'wav'} : {kind:'local'},
    music:'auto', beats:[], media:[], practice:[],
  };
  const {run}=claimWorkspace(root,plan.slug,storage,retention);
  writeJson(spec,plan);
  console.log('[studio] render workspace '+run);
  console.log('[studio] ' + spec + '\nDraft about ' + Math.round(seconds*2.25) +
    ' spoken English words. Run a2v studio guide for the production steps.\nOptional artwork: scripts/Art.tsx. Review before adding --use-project-art.');
  return plan;
}

export async function runStudio([action,...args]) {
  if (action === 'enroll') {
    const {from} = options(args,['from']);
    console.log('[studio] ' + enroll(text(from,'--from')));
    return;
  }
  if (action === 'presenters' || action === 'guide') {
    options(args,[]);
    console.log(action === 'presenters' ? JSON.stringify(listPresenters(),null,2)
      : fs.readFileSync(path.join(REPO_ROOT,'styles/studio-host/TUTORIAL.md'),'utf8'));
    return;
  }
  if (action === 'record') return (await import('./proof.mjs')).record(args);
  if (!['init','voice','prepare','preview','build','check','restore','compact'].includes(action)) throw new Error('See a2v studio --help');
  const names = action==='init'?['project','topic','seconds','slug','presenter','storage','retention']:['project'];
  if (action==='restore') names.push('generation');
  if (action==='compact') names.push('dry-run','history');
  if (['prepare','preview','build'].includes(action)) names.push('use-project-art');
  const config = options(args,names);
  const root = checkedPath(text(config.project,'--project'));
  if (action === 'init') fs.mkdirSync(root,{recursive:true});
  const unlock = lockDirectory(root);
  try {
    if (action === 'init') return start(root,config);
    const plan = readJson(local(root,'scripts/studio.json'));
    if (action==='compact' || action==='restore') {
      if (!fs.existsSync(local(root,'work/studio-owner.json'))) throw new Error('Missing studio owner');
      const ctx={root,plan,...projectFiles(root,plan.slug)};
      if (action==='compact') return (await import('./compact.mjs')).compactProject(ctx,{
        dryRun:config['dry-run'],history:config.history,
      });
      const release=lockDirectory(ctx.run);
      try {
        const dest=(await import('./history.mjs')).restoreGeneration(ctx,config.generation);
        console.log('[studio] restored '+dest);
        return dest;
      } finally {
        release();
      }
    }
    claimWorkspace(root,plan.slug);
    return await (await import('./workflow.mjs')).produce(action,root,plan,config['use-project-art']);
  } finally {
    unlock();
  }
}
