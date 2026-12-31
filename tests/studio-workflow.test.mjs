import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {REPO_ROOT} from '../scripts/lib/catalog.mjs';
import {fileDigest,readJson,writeJson} from '../scripts/lib/files.mjs';
import {local,projectFiles,cropBox} from '../scripts/lib/studio/library.mjs';
import {bindArtwork,compileCuts,entrySource,studioFrameRanges} from '../scripts/lib/studio/shots.mjs';
import {cueRanges,speakerViews,timingEvidence} from '../scripts/lib/studio/inspection.mjs';
import {observation,record} from '../scripts/lib/studio/proof.mjs';
import {assertPublication,publish} from '../scripts/lib/studio/delivery.mjs';
import {loadTemplateModule} from '../scripts/lib/remotion-host.mjs';
import {createTempPublicDir} from '../scripts/lib/remotion-host.mjs';
import {assetRecord,saveAssetsManifest} from '../scripts/lib/assets.mjs';
import {pickups,cached,approvedPickups,seal} from '../scripts/lib/studio/cache.mjs';
import {verifyScope} from '../scripts/lib/studio/workflow.mjs';
import {narration,compileLesson,pronunciation} from '../scripts/lib/studio/narration.mjs';

const app=path.join(REPO_ROOT,'scripts/a2v.mjs');
const invoke=(...args)=>execFileSync(process.execPath,[app,'studio',...args],{encoding:'utf8',stdio:'pipe',windowsHide:true});
function scratch(t,parent=os.tmpdir()) {
  const root=fs.mkdtempSync(path.join(fs.realpathSync(parent),'studio-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  for (const name of ['work','media','scripts','practice']) fs.mkdirSync(path.join(root,name));
  return root;
}
function demo() {
  const text='Open café';
  const sub={text,from:3,to:100,chars:Array.from(text,(_,i)=>i<5?3:61),secondaryText:'走进咖啡店',
    words:[{startChar:0,endChar:4,from:3,to:52},{startChar:5,endChar:9,from:61,to:100}]};
  const timeline={fps:30,totalFrames:120,beats:[{id:'hello',from:1,to:120,sentenceStartIdx:0,sentenceCount:1}],
    sentences:[{id:'s',beatId:'hello',from:3,to:100,text,subs:[sub]}]};
  const theme={background:'#ffddcc',ink:'#121212',accent:'#177722',muted:'#285a4a'};
  return {sub,timeline,theme};
}

test('generated entries expose both composition and lint resolution with or without custom scenes',async t=>{
  const root=scratch(t,path.join(REPO_ROOT,'tests')), dir=path.join(root,'films','rehearsal');
  const src=path.join(REPO_ROOT,'template','src');
  const styles=path.join(root,'styles');
  fs.mkdirSync(styles);
  fs.mkdirSync(dir,{recursive:true});
  const module=path.join(src,'styles','studio-host','index.ts').replaceAll('\\','/');
  fs.writeFileSync(path.join(styles,'studio-host.ts'),'export * from '+JSON.stringify(module));
  fs.writeFileSync(path.join(dir,'Art.tsx'),'export const art={scenes:{plot:()=>null}}');
  const {timeline,theme}=demo();
  for (const illustrated of [false,true]) {
    const entry=path.join(dir,'Film.tsx');
    fs.writeFileSync(entry,entrySource(illustrated));
    const cut=illustrated?{kind:'scene',scene:'plot'}:{kind:'terminal',title:'Terminal',
      lines:[{text:'2',startFrame:7,endFrame:19}]};
    writeJson(path.join(dir,'lesson.json'),{slug:'lesson',theme,timeline,script:{beats:[]},
      cuts:[{id:'a',from:1,to:120,...cut}]});
    const film=loadTemplateModule(path.relative(src,entry));
    assert.equal(typeof film.Root,'function');
    const {manifest}=await film.resolveProps();
    assert.equal(manifest.durationInFrames,120);
    assert.equal(manifest.style,'studio-host');
  }
});

test('artwork changes need explicit review and cannot overwrite an independent edit',t=>{
  const root=scratch(t);
  const code=local(root,'work/sandbox');
  const ctx={root,code,plan:{beats:[{shots:[{kind:'scene',scene:'plot'}]}]}};
  const input=local(root,'scripts/Art.tsx'), target=local(code,'Art.tsx');
  fs.writeFileSync(input,'export const art={};');
  assert.throws(()=>bindArtwork(ctx),/Review/);
  assert.ok(!fs.existsSync(target));
  bindArtwork(ctx,true);
  bindArtwork(ctx);
  assert.equal(fileDigest(input),fileDigest(target));
  fs.writeFileSync(input,'export const art={scenes:{}};');
  assert.throws(()=>bindArtwork(ctx),/Review/);
  bindArtwork(ctx,true);
  fs.writeFileSync(target,'outside changes');
  assert.throws(()=>bindArtwork(ctx,true),/independent artwork/);
  assert.equal(fs.readFileSync(target,'utf8'),'outside changes');
});

test('the installed CLI dispatches the guide and creates an isolated lesson without changing an existing one',t=>{
  const dir=scratch(t);
  assert.match(invoke('guide'),/studio build/);
  const start=['init','--project',dir,'--slug','clinic','--topic','Plot a waveform','--seconds','300'];
  const lesson=path.join(dir,'scripts/studio.json');
  invoke(...start);
  assert.deepEqual([readJson(lesson).presenter,readJson(lesson).targetSeconds,readJson(lesson).voice.kind],['D',300,'local']);
  assert.throws(()=>invoke(...start),/Existing studio project/);
  assert.notEqual(projectFiles(dir,'clinic').code,projectFiles(scratch(t),'clinic').code);
  assert.throws(()=>local(dir,'../outside.txt'),/project-relative/);
  assert.throws(()=>local(dir,'C:relative'),/project-relative/);
  assert.throws(()=>projectFiles(dir,'x/y'),/slug/);
  assert.throws(()=>cropBox([0,0,1921,100]),/region/);
});

test('external WAV and aligned timeline bypass speech and GPU adapters',t=>{
  const dir=scratch(t);
  const audio=local(dir,'media/audio_narration.wav');
  fs.writeFileSync(audio,'not opened by routing');
  invoke('init','--project',dir,'--slug','lecture','--topic','One measured wave');
  const plan=readJson(local(dir,'scripts/studio.json'));
  assert.equal(plan.voice.kind,'wav');
  plan.voice.timeline='media/words.json';
  assert.deepEqual(narration(dir,plan,{}),{audio,timeline:local(dir,plan.voice.timeline)});
  assert.throws(()=>compileLesson({...plan,beats:[{id:'example',lines:[['English only']]}]}),/translation/);
});

test('a new presenter is enrolled once, reusable and protected against stale assets',async t=>{
  const root=scratch(t);
  const library=pathToFileURL(path.join(REPO_ROOT,'scripts/lib/studio/library.mjs'));
  const before=process.env.A2V_STUDIO_HOME;
  process.env.A2V_STUDIO_HOME=local(root,'library');
  let mod;
  try {mod=await import(library.href+'?isolated');}
  finally {
    if (before===undefined) delete process.env.A2V_STUDIO_HOME;
    else process.env.A2V_STUDIO_HOME=before;
  }
  const dir=local(root,'media');
  const entry={version:1,id:'Lin',license:'Test only',anchor:'anchor.wav',anchorText:'Hello.',
    portrait:'photo.png',takes:[]};
  writeJson(local(dir,'presenter.json'),entry);
  execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=420:duration=1',local(dir,entry.anchor)]);
  execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=blue:size=160x90','-frames:v','1',local(dir,entry.portrait)]);
  writeJson(local(dir,'presenter.json'),{...entry,anchor:entry.portrait});
  assert.throws(()=>mod.enroll(dir),/No usable voice/);
  writeJson(local(dir,'presenter.json'),entry);
  const dest=mod.enroll(dir);
  assert.equal(mod.presenter('Lin').anchorText,'Hello.');
  assert.throws(()=>mod.enroll(dir),/already enrolled/);
  fs.writeFileSync(local(dest,entry.anchor),'edited');
  assert.throws(()=>mod.presenter('Lin'),/digest mismatch/);
});

test('a terminal result selects its displayed row after command insertion and row filtering',t=>{
  const root=scratch(t);
  fs.writeFileSync(local(root,'practice/facts.cjs'),"console.log('header\\nCopper 32%\\nOther 16%\\nSKIP\\nPaper 21%')");
  record(['--project',root,'--id','rows','--input','practice/facts.cjs','--expect','Copper 32%','--',
    process.execPath,'practice/facts.cjs']);
  const {timeline,theme}=demo();
  const shot={kind:'terminal',title:'Colors',proof:'rows',command:'node practice/facts.cjs',rows:[4,1,2],
    result:{row:1,field:1,at:'café'}};
  const project=()=>compileCuts(root,{theme,beats:[{id:'hello',shot}]},timeline,new Map()).cuts[0];
  const visible=project();
  assert.equal(visible.result.lineIndex,2);
  assert.equal(visible.lines[visible.result.lineIndex].text,'Copper 32%');
  assert.equal(visible.result.value,'32%');
  assert.notEqual(visible.result.lineIndex,visible.lines.length-1);
  delete shot.command;
  assert.equal(project().result.lineIndex,1);
  shot.rows=[1,2];
  assert.equal(project().result.lineIndex,0);
});

test('real command receipts require exact observations and identify later edits',t=>{
  const root=scratch(t);
  const dest='practice/table.txt',input='practice/input.txt';
  fs.writeFileSync(local(root,input),'3');
  const args=['--project',root,'--id','count','--input',input,'--output',dest,'--expect','3 rows','--',
    process.execPath,'-e',"require('fs').writeFileSync('practice/table.txt','rows');console.log('3 rows')"];
  record(args);
  assert.equal(observation(root,'count').stdout,'3 rows');
  assert.throws(()=>record(args.map(s=>s==='3 rows'?'7 rows':s)),/expected/);
  const {timeline,theme}=demo();
  const shot={kind:'terminal',title:'Count rows',proof:'count'};
  const plan={theme,beats:[{id:'hello',shot}]};
  const {cuts}=compileCuts(root,plan,timeline,new Map());
  assert.equal(cuts[0].lines[0].text,'3 rows');
  shot.result={row:0,field:0,at:'café'};
  const project=()=>compileCuts(root,plan,timeline,new Map());
  assert.deepEqual(project().cuts[0].result,{frame:61,lineIndex:0,value:'3',swatch:undefined});
  shot.result.at=0;
  assert.throws(project,/Reveal the result/);
  Object.assign(shot.result,{at:65,swatchField:1});
  assert.throws(project,/Invalid terminal/);
  shot.result={row:1,field:0};
  assert.throws(project,/result row/);
  delete shot.result;
  shot.command='python not-actually-run.py';
  assert.throws(()=>compileCuts(root,plan,timeline,new Map()),/differs from the actual/);
  delete shot.command;
  const witness='media/witness.txt';
  fs.writeFileSync(local(root,witness),'3 rows');
  record(['--project',root,'--id','manual','--witness',witness,'--expect','3 rows']);
  shot.proof='manual';
  assert.throws(()=>compileCuts(root,plan,timeline,new Map()),/recorded command/);
  shot.proof='count';
  shot.rows=[1];
  assert.throws(()=>compileCuts(root,plan,timeline,new Map()),/output rows/);
  fs.writeFileSync(local(root,dest),'replacement');
  assert.throws(()=>observation(root,'count'),/Stale/);
});

test('init refuses an unmanaged work folder but allows existing input materials',t=>{
  const root=scratch(t);
  fs.mkdirSync(local(root,'work/narration'));
  const original=local(root,'work/narration/script.json');
  fs.writeFileSync(original,'outside edit');
  assert.throws(()=>invoke('init','--project',root,'--slug','prep','--topic','Example'),/not managed/);
  assert.equal(fs.readFileSync(original,'utf8'),'outside edit');
  assert.equal(fs.existsSync(local(root,'scripts/studio.json')),false);
});

test('a foreign artwork receipt survives initialization',t=>{
  const root=scratch(t);
  const receipt=local(root,'work/art-source.json');
  fs.writeFileSync(receipt,'{"owned":false}');
  assert.throws(()=>invoke('init','--project',root,'--slug','demo','--topic','Example'),/not managed/);
  assert.equal(readJson(receipt).owned,false);
});

test('only explicit terms change pronunciation, never a different sentence',()=>{
  const plan={version:1,slug:'sample',beats:[{id:'intro',lines:[['fifteen','十五']],say:'fifty'}]};
  assert.throws(()=>compileLesson(plan),/lexicon/);
  const dict=pronunciation({JupyterLab:'Jupiter Lab',RGB:{speak:'R G B',align:'are gee bee'},'café':{align:'cafe'}});
  assert.equal(dict.speak(['In JupyterLab,|read RGB.','Use RGBX at a café.']),
    'In Jupiter Lab, read R G B. Use RGBX at a café.');
  assert.equal(dict.align.RGB,'are gee bee');
  assert.equal(dict.align.JupyterLab,'jupiter lab');
  assert.equal(dict.align['café'],'cafe');
  assert.throws(()=>pronunciation({'open path':'open now'}),/single/);
  assert.throws(()=>pronunciation({ID:{align:'123'}}),/English/);
});

test('duration, chapter and exercise commitments are checked before rendering',t=>{
  const root=scratch(t);
  const plan={targetSeconds:300,beats:[{}],practice:[]};
  assert.throws(()=>verifyScope(root,plan,63),/vs planned/);
  assert.throws(()=>verifyScope(root,plan,300),/first beat/);
  plan.beats[0].chapter='Explore';
  assert.throws(()=>verifyScope(root,plan,300),/exercise/);
  plan.practice=['practice/lab.txt'];
  fs.writeFileSync(local(root,plan.practice[0]),'Exercise');
  verifyScope(root,plan,293);
  plan.toleranceSeconds=3;
  assert.throws(()=>verifyScope(root,plan,295),/vs planned/);
  verifyScope(root,{...plan,chapters:false,practice:false},299);
});

test('source frame ranges include picture-in-picture, trim and reverse-order camera cuts',()=>{
  const take={assetId:'shared',sourceFrame:6};
  const cuts=[
    {kind:'host',take,from:1,to:4},
    {kind:'scene',hostPip:{assetId:'shared',sourceFrame:2},from:5,to:8},
    {kind:'broll',assetId:'shared',sourceFrame:8,from:9,to:12},
    {kind:'broll',assetId:'shared',sourceFrame:23,from:13,to:16},
    {kind:'scene',from:17,to:24},
  ];
  assert.deepEqual([...studioFrameRanges(cuts)],[['shared',[[2,11],[23,26]]]]);
  assert.deepEqual([...studioFrameRanges([{kind:'host',take:{assetId:'d'},from:3,to:5}])],[['d',[[1,3]]]]);
});

test('staged tutorial frames preserve exact decoded RGB and source numbers across disjoint cuts',t=>{
  const root=scratch(t);
  const video=local(root,'media/camera.mp4');
  const run=(...args)=>execFileSync('ffmpeg',['-v','error','-nostdin',...args],{windowsHide:true});
  run('-f','lavfi','-i','testsrc2=size=128x72:rate=30:duration=1','-c:v','libx264','-g','12','-bf','3',video);
  const take=assetRecord(video,{id:'d',includeFps:true,studioFrames:[[4,7],[13,14],[30,30]]});
  const manifest={version:1,assets:[take]};
  writeJson(local(root,'film.json'),{style:'studio-host',allowRealAssets:true});
  saveAssetsManifest(root,manifest);
  const stage=()=>createTempPublicDir(root,'stills',1,{withAssets:true});
  const {pubDir,assetsManifest}=stage();
  const dir=path.join(pubDir,assetsManifest.assets[0].publicPath+'.frames');
  const reference=run('-i',video,'-pix_fmt','rgb24','-f','rawvideo','-');
  const bytes=128*72*3;
  const wanted=[4,5,6,7,13,14,30];
  assert.deepEqual(fs.readdirSync(dir).sort(),wanted.map(n=>n+'.png').sort());
  for (const frame of wanted) {
    const rgb=run('-i',path.join(dir,frame+'.png'),'-pix_fmt','rgb24','-f','rawvideo','-');
    assert.ok(rgb.equals(reference.subarray((frame-1)*bytes,frame*bytes)), 'frame '+frame);
  }
  take.studioFrames=[[29,31]];
  saveAssetsManifest(root,manifest);
  assert.throws(stage,/Invalid studio source frame range/);
  delete take.studioFrames;
  saveAssetsManifest(root,manifest);
  assert.equal(fs.existsSync(path.join(stage().pubDir,'user-assets/camera.mp4.frames')),false);
});

test('a narrow capture panel cannot expose pixels above or below the chosen area',()=>{
  const {cameraAt}=loadTemplateModule('styles/studio-host/ScreenDemo.tsx');
  const shot={initial:[100,70,1000,400],focus:[
    {frame:10,travel:6,view:[200,80,400,400],box:[220,90,180,42]},
  ]};
  const panel=[128,198,1000,500];
  const initial=cameraAt(shot,1,panel);
  const during=cameraAt(shot,13,panel);
  const settled=cameraAt(shot,16,panel);
  assert.deepEqual([initial.padX,initial.padY],[0,50]);
  assert.deepEqual([during.padX,during.padY],[125,25]);
  assert.deepEqual([settled.padX,settled.padY],[250,0]);
  assert.equal(initial.y+70*initial.zoom,initial.padY);
  assert.equal(settled.x+200*settled.zoom,settled.padX);
});

test('focus boxes and pointer destinations track the source-space camera',()=>{
  const {cameraAt}=loadTemplateModule('styles/studio-host/ScreenDemo.tsx');
  const shot={initial:[0,0,2000,1000],focus:[{frame:10,travel:6,view:[500,300,500,250],box:[550,320,200,80]}]};
  const panel=[0,0,1000,500];
  assert.equal(cameraAt(shot,9,panel).pointer,null);
  const end=cameraAt(shot,16,panel);
  assert.deepEqual(end.box,[100,40,400,160]);
  assert.deepEqual(end.pointer,[412,205]);
  assert.ok(cameraAt(shot,13,panel).zoom>0.5);
  assert.equal(end.cursorOpacity,1);
  assert.ok(cameraAt(shot,26,panel).cursorOpacity<1);
  const settled=cameraAt(shot,29,panel);
  assert.equal(settled.cursorOpacity,0);
  assert.deepEqual(settled.box,end.box);
  shot.focus.push({frame:40,travel:0,view:[500,300,500,250],box:[550,410,200,80]});
  assert.equal(cameraAt(shot,40,panel).cursorOpacity,1);
  assert.equal(cameraAt(shot,53,panel).cursorOpacity,0);
});

test('same-take zoom edits stay contiguous, PIP is below the card and above subtitles',t=>{
  const {timeline,theme}=demo();
  const shots=[{kind:'host',take:'hello'},{at:'café',kind:'host',take:'hello',zoom:1.08}];
  const {cuts}=compileCuts(scratch(t),{theme,beats:[{id:'hello',shots}]},timeline,new Map());
  assert.deepEqual(cuts.map(c=>[c.from,c.to]),[[1,60],[61,120]]);
  const crop=[730,155,470,470];
  const hosts=cuts.map(c=>({...c,crop,take:{assetId:'take',sourceFrame:c.from}}));
  const asset={id:'take',path:'presenter.mp4',kind:'video',width:1280,height:720};
  const result=speakerViews(hosts,[asset]);
  assert.equal(result.windows.length,1);
  assert.equal(result.windows[0].to,120);
  assert.equal(result.views[1].transform[2],1.08);
  const pip=speakerViews([{kind:'scene',id:'pip',from:1,to:120,crop,hostPip:{assetId:'take'}}],[asset]);
  assert.ok(pip.windows[0].crop[1]+pip.windows[0].crop[3] < 770);
  assert.throws(()=>speakerViews([{...hosts[0],to:59}],[asset]),/two continuous/);
  assert.throws(()=>speakerViews(hosts,[]),/16:9/);
});

test('a contraction uses narrow quotes at the same Unicode offsets and leaves translations intact',()=>{
  const {fitStudioLines}=loadTemplateModule('styles/studio-host/StudioSubtitles.tsx');
  const lines=(word,zh)=>fitStudioLines(word,zh,false,s=>Array.from(s).length*25).lines;
  const text='We’ll use “RGB”';
  assert.deepEqual(lines(text,false),[{text:"We'll use \"RGB\"",start:0}]);
  assert.equal(lines('点击“示例”。',true)[0].text,'点击“示例”。');
});

test('caption reference changes exactly at inclusive word and pause boundaries',()=>{
  const {timeline,sub}=demo();
  assert.deepEqual(cueRanges(timeline).map(r=>[r.from,r.to,r.word]),[[3,52,'Open'],[53,60,undefined],[61,100,'café']]);
  const alignment={words:[{word:'Open',start:2/30,end:52/30},{word:'café',start:2,end:100/30}]};
  assert.equal(timingEvidence(timeline,alignment).maxOnsetMs,0);
  alignment.words[1].start+=.07;
  assert.throws(()=>timingEvidence(timeline,alignment),/differs/);
  sub.words.pop();
  assert.throws(()=>cueRanges(timeline),/Missing words/);
  delete sub.words;
  assert.equal(cueRanges(timeline).filter(r=>r.word).length,2);
  delete sub.secondaryText;
  assert.throws(()=>cueRanges(timeline),/translation/);
});

test('an interrupted batch keeps completed pickups and regenerates only missing or damaged clips',t=>{
  const root=scratch(t);
  const requests=['a','a','b'].map(name=>({output:local(root,name+'.wav')}));
  assert.throws(()=>pickups(root,requests,jobs=>{
    assert.equal(jobs.length,2);
    fs.writeFileSync(jobs[0].output,'completed');
    fs.writeFileSync(jobs[1].output+'.part','incomplete');
    throw new Error('interrupted');
  }),/interrupted/);
  assert.ok(cached(requests[0].output));
  assert.equal(cached(requests[2].output),false);
  const writeOne=jobs=>{
    assert.equal(jobs.length,1);
    fs.writeFileSync(jobs[0].output,'completed');
  };
  pickups(root,requests,writeOne);
  fs.writeFileSync(requests[0].output+'.sha256','incomplete');
  pickups(root,requests,writeOne);
  pickups(root,requests,()=>assert.fail('unexpected inference'));
});

test('sharing requires two explicit selections, a released take and the correct presenter',t=>{
  const vault=scratch(t), project=scratch(t), next=scratch(t);
  const plan={presenter:'D',voice:{kind:'local'},beats:[{id:'intro',reusable:true},{id:'secret'}]};
  const speech=local(project,'intro.wav'), privateAudio=local(project,'secret.wav');
  const outside=local(next,'intro.wav');
  const original=approvedPickups(plan,vault);
  for (const [key,file] of [['intro',speech],['secret',privateAudio]]) {
    original.request(key,file);
    fs.writeFileSync(file,key);
    seal(file);
  }
  const reuse=()=>approvedPickups(plan,vault);
  reuse().request('intro',outside);
  assert.ok(!fs.existsSync(outside));
  assert.deepEqual(original.archive('audited').stored,['intro.wav']);
  assert.deepEqual(original.archive('audited').stored,[]);
  approvedPickups({...plan,presenter:'Lin'},vault).request('intro',outside);
  reuse().request('secret',outside);
  assert.ok(!fs.existsSync(outside));
  const production=reuse();
  production.request('intro',outside);
  assert.ok(cached(outside));
  assert.deepEqual(production.archive('next').hits,['intro.wav']);
  assert.equal(fileDigest(outside),fileDigest(speech));
  fs.writeFileSync(local(vault,'pickups/D/intro.wav/intro.wav'),'tampered');
  assert.throws(()=>reuse().request('intro',local(scratch(t),'intro.wav')),/Unverified/);
  assert.throws(()=>approvedPickups({...plan,voice:{kind:'wav'}},vault),/Only local/);
  assert.equal(approvedPickups({beats:[{id:'plain'}]},vault),undefined);
});

test('handoff preserves user edits and refuses an unrelated output name',t=>{
  const root=scratch(t);
  const out=local(root,'work/export');
  fs.mkdirSync(out);
  const file=local(out,'case.mp4'),dest=local(root,'case.mp4');
  fs.writeFileSync(file,'first');
  fs.writeFileSync(dest,'not ours');
  const quality={files:{'case.mp4':{sha256:fileDigest(file)}}};
  assert.throws(()=>publish(root,out,quality),/existing/);
  assert.equal(fs.readFileSync(dest,'utf8'),'not ours');
  fs.unlinkSync(dest);
  publish(root,out,quality);
  assertPublication(root,quality);
  fs.writeFileSync(dest,'edited');
  assert.throws(()=>assertPublication(root,quality),/Preserve/);
});
