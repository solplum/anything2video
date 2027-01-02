import assert from 'node:assert/strict';
import {test} from 'node:test';
import {loadTemplate} from './fixtures/load-template.mjs';
import {actionDirections, auditActions} from '../scripts/lib/action-audit.mjs';

const {actionAt, ACTION_PROFILES} = loadTemplate('core/narrative/action.ts');
const {directAction} = loadTemplate('core/narrative/direction.ts');
const {VALID_STYLE_IDS} = loadTemplate('core/styleIds.ts');
const {ManifestBuilder} = loadTemplate('core/manifest.ts');
const meta = {style:'epic-donghua',slug:'test',durationInFrames:150};

test('every style has a working contact clock, delayed tracking and causal propagation', () => {
  assert.deepEqual(Object.keys(actionDirections).sort(),[...VALID_STYLE_IDS].sort());
  for(const id of VALID_STYLE_IDS) {
    const d = actionDirections[id];
    const at = f => directAction(f,100,id);
    assert.equal(at(100).progress,1,id);
    assert.ok(at(99.5).progress < 1);
    assert.equal(at(99).responseAt(0).energy,0);
    assert.equal(at(100).responseAt(0).energy,1);
    assert.equal(at(100+d.spread-1).responseAt(1).energy,0);
    assert.equal(at(100+d.spread).responseAt(1).energy,1);
    if (d.cameraLag) assert.ok(at(100).camera < 1);
    assert.equal(at(170).camera,1);
    assert.equal(at(170).follow,1);
    assert.equal(at(100).follow,at(100-d.lag).pose);
    assert.equal(at(95).pose,directAction(195,200,id).pose);
    assert.throws(()=>at(99).responseAt(-.1));
  }
});

test('all action materials are finite at subframes and handle hard constraints',()=>{
  for(const k of Object.keys(ACTION_PROFILES)) {
    let previous=0;
    for(let f=30; f<=150; f+=.25) {
      const a=actionAt(f,80,k);
      assert.ok(a.progress>=previous && a.progress<=1 && Number.isFinite(a.pose));
      previous=a.progress;
      if(f<80) assert.equal(a.impulse,0);
    }
    assert.equal(actionAt(81,80,k,{settle:0}).recoil,0);
    assert.equal(actionAt(80,80,k).pose,1);
  }
  for(const options of [{lag:-1},{drive:0},{prep:1.1},{settle:NaN},{anticipation:Infinity}])
    assert.throws(()=>actionAt(1,10,'strike',options));
  assert.throws(()=>directAction(2,3,'bogus'));
  assert.throws(()=>directAction(2,3,'anatomy',{spread:-2}));
});

test('optional trace stays serializable, rejects invalid boundaries and survives re-selection',()=>{
  const m = new ManifestBuilder();
  assert.ok(!('actions' in m.build(meta)));
  const cfg={id:'lift',from:40,contact:60,to:80,sample:f=>directAction(f,60,'epic-donghua').pose};
  for (const patch of [{from:0},{contact:90},{from:60},{to:10000},{sample:()=>Infinity},{matchCut:39}])
    assert.throws(()=>m.action({...cfg,...patch}));
  m.action(cfg);
  assert.throws(()=>m.action(cfg));
  assert.throws(()=>m.build({...meta,durationInFrames:79}));
  assert.deepEqual(m.declaredManifest(meta).actions,JSON.parse(JSON.stringify(m.build(meta))).actions);
  assert.deepEqual(auditActions(undefined,[],10).traces,[]);
});

test('action review flags uniformity, frozen or late actors, bad cuts and sound offsets separately',()=>{
  const run = (samples,extra={})=>auditActions([{id:'a',from:1,contact:6,samples,...extra}],[],10).advisories.join(',');
  const linear=[0,.2,.4,.6,.8,1];
  assert.match(run(linear),/uniform/);
  assert.equal(run(linear,{constantSpeed:true}),'');
  assert.match(run([0,0,0,0,0,0]),/no subject travel.*missed/);
  assert.match(run([0,0,1,1,1,1],{matchCut:3}),/one frame.*early.*match cut/);
  assert.match(run(linear,{follow:linear,sound:'bell',soundOffset:-1}),/no lag.*bell at frame 5/);
  assert.throws(()=>run([0,0,0,0,NaN,1]));
});

test('eight authored actions arrive on the same cues for default and explicit landscape settings', async () => {
  for(const id of ["mineral-scroll","war-chronicle","sci-fi-chronicle","particle-echo","anatomy","diorama","epic-donghua","silhouette-cinema"]){
    const {resolveProps} = loadTemplate('demos/'+id+'/Film.tsx');
    await assert.rejects(resolveProps({aspect:'9:16'}), /Unsupported aspect ratio/);
    for(const props of [{}, {aspect:'16:9'}]) {
      const {manifest:m} = await resolveProps(props);
      assert.equal(m.width,1920);
      assert.equal(m.height,1080);
      const r = auditActions(m.actions,m.events,m.durationInFrames);
      assert.equal(r.measured,1,id);
      assert.deepEqual(r.advisories,[],id+' '+r.advisories);
      const a=r.traces[0];
      assert.equal(a.contact,a.arrival,id);
      if (id==='epic-donghua') assert.equal(a.followLag,4);
      if (id==='particle-echo') assert.equal(a.followLag,5);
    }
  }
});
