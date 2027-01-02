import {test} from 'node:test';
import assert from 'node:assert/strict';
import {castStyle, observationDirection} from '../scripts/lib/cast.mjs';
import {parseInitArgs} from '../scripts/lib/init.mjs';
import {validateEvents} from '../scripts/lib/check.mjs';
import {loadTemplate} from './fixtures/load-template.mjs';

const {planObservation} = loadTemplate('styles/sci-fi-chronicle/index.ts');
const base = {from: 1, lock: 61, to: 180};
const transit = {enter: 88, exit: 147, angleDeg: -64};

test('cast recommends an optical view without replacing fleet, ink or mechanical breakdowns', () => {
  for (const topic of ['从天狗吞日到协和逐日，再到人造日食', '协和号追逐日食', 'Proba-3', '日全食观测与日冕仪']) {
    const {selected} = castStyle({topic});
    assert.equal(selected.id, 'sci-fi-chronicle');
    assert.match(selected.archetype, /天文观测/);
    assert.doesNotMatch(selected.motionSignature, /舰队|HUD/);
  }
  assert.equal(castStyle({topic:'月影',content:'日食追踪'}).selected.id, 'sci-fi-chronicle');
  assert.equal(castStyle({topic:'舰队利用日全食反击'}).selected.id, 'sci-fi-chronicle');
  assert.equal(observationDirection('星际战争中的日全食'), null);
  assert.equal(castStyle({topic:'日冕仪光学结构拆解'}).selected.id, 'anatomy');
  assert.equal(castStyle({topic:'水墨留白，王维山水诗'}).selected.id, 'guofeng');
  assert.equal(observationDirection('一枚硬币和月亮'), null);
  const init = (name,...args) => parseInitArgs(['--topic','观测', '--style',name, ...args]);
  assert.equal(init('天文观测').style, 'sci-fi-chronicle');
  assert.equal(init('日食追踪','--narration-mode','visual-only','--subtitle-mode','none').tts,'none');
  assert.equal(init('硬科幻').contract.narrationMode,'spoken');
  assert.equal(init('水墨国风').style, 'guofeng');
});

test('shot length does not stretch the lock or detach the sound', () => {
  const p = planObservation(base);
  assert.deepEqual(p.events.map(e=>e.frame), [1,53,61]);
  validateEvents(p.events, base.to);
  const at = f => p.at(f,1920,1080);
  assert.equal(at(0),null);
  assert.equal(at(181),null);
  assert.equal(at(59).moon,null);
  assert.ok(at(60).release-at(59).release > at(56).release-at(55).release);
  assert.equal(at(61).discX, at(61).cx);
  assert.ok(at(62).kick>0 && at(65).kick<0);
  assert.equal(at(79).kick,0);
  assert.ok(at(164).r>at(80).r);
  const extended = planObservation({...base,from:12,lock:190,to:480});
  for(let offset=-8;offset<=9;offset++){
    const a=at(61+offset), b=extended.at(190+offset,1920,1080);
    for(const key of ['release','travel','roll','kick','aperture']) assert.equal(a[key], b[key]);
  }
});

test('a second body travels behind the fixed instrument and clears the sensor on both sides', () => {
  for(const [width, height] of [[1920,910],[1920,1080],[1080,1600],[1080,1920]]) {
    for (const angleDeg of [-64, 0, 90, 180, 42]) {
      const obs = planObservation({...base,transit:{...transit,angleDeg}});
      validateEvents(obs.events,base.to);
      const at = f=>obs.at(f,width,height);
      assert.equal(at(87).moon,null);
      assert.equal(at(148).moon,null);
      for(const f of [88,147]){
        const {x,y,r}=at(f).moon;
        assert.ok(x+r<=0 || x-r>=width || y+r<=0 || y-r>=height);
      }
      const c=at(117.5);
      assert.equal(c.moon.x,c.cx);
      assert.equal(c.moon.y,c.cy);
      assert.equal(c.discX,c.cx);
      assert.equal(c.cy,height/2);
      assert.deepEqual(c,at(117.5));
      if(angleDeg===-64) assert.ok(at(90).moon.x>c.cx && at(90).moon.y<c.cy && at(143).moon.y>c.cy);
    }
  }
});

test('rejects mislabeled or truncated observation intervals',()=>{
  for(const s of [{from:0},{lock:8},{to:60},{lock:20.5},{transit:{...transit,enter:60}},
    {transit:{...transit,exit:180}},{transit:{...transit,angleDeg:NaN}},{transit:{...transit,exit:89}}]){
    assert.throws(()=>planObservation({...base,...s}),RangeError);
  }
});
