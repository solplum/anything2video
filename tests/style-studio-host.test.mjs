import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR} from '../scripts/lib/catalog.mjs';
import {bundleAndSelect} from '../scripts/lib/remotion-host.mjs';
import {loadTemplate} from './fixtures/load-template.mjs';
import {h, styleFixture} from './fixtures/style-render.mjs';

const {resolveStudioShots, fitStudioLines, STUDIO_LAYOUT: L, defineStudioFilm} = loadTemplate('styles/studio-host/index.ts');
const video = {id: 'cam', kind: 'video', durationSec: 2, publicPath: 'user-assets/cam.mp4', fps: 30};
const media = {policy: 'real-assets', assets: [video]};
const host = {kind: 'host', from: 1, to: 30};
const clip = {kind: 'broll', from: 31, to: 60, assetId: 'cam', sourceFrame: 31, transitionFrames: 6};

test('studio preflights the last cut and rejects missing, locked, short, unstaged or nonvideo assets', async () => {
  const plan = {shots: [host, clip], avatarAssetId: 'cam'};
  const actual = resolveStudioShots(plan, 60, media);
  assert.equal(actual.avatar, video.publicPath);
  assert.equal(actual.clips.get(31), video.publicPath);
  assert.equal(resolveStudioShots({shots: [host]}, 30).avatar, undefined);
  for (const avatarAssetId of ['', 'absent', null]) {
    assert.throws(() => resolveStudioShots({shots:[host], avatarAssetId}, 30, media), /unlocked staged video/);
  }
  for (const invalid of [undefined, {...media, policy: 'ai-images'}, {...media, policy: 'procedural'},
    ...[{kind:'image'}, {publicPath:''}, {publicPath:'../x.mp4'}, {durationSec:1.95}, {fps:25}]
      .map(overrides => ({...media, assets:[{...video, ...overrides}]}))]) {
    assert.throws(() => resolveStudioShots({shots: plan.shots}, 60, invalid), /video|fps/);
  }
  const {resolveProps} = defineStudioFilm({slug: 'unit', defaultScript: {}, shots: () => [host, clip],
    defaultTimeline: {fps:30, totalFrames:60, sentences:[], beats:[]}});
  await assert.rejects(resolveProps(), /unlocked staged video: cam/);
  await assert.rejects(resolveProps({assetsManifest:media, aspect:'9:16'}), /Unsupported aspect ratio: 9:16/);
  const props = await resolveProps({assetsManifest:media});
  assert.deepEqual(props.manifest.shotStarts, [1,31]);
  for (const overrides of [{from:32}, {to:61}, {sourceFrame:32}, {sourceFrame:0}, {transitionFrames:16}])
    assert.throws(() => resolveStudioShots({shots:[host,{...clip,...overrides}]}, 60, media));
});

test('the offline demo, host inset and both subtitle tracks respect the declared rectangles', () => {
  const {film, render, components: {StudioStage}} = styleFixture('studio-host/index.ts', {
    width:1920, height:1080, time:{totalFrames:60, cueAt:()=>null}, frame:1, subtitleMode:'none',
  });
  const shots = [host,{from:31, to:60, kind:'procedural', render:({localFrame})=>h('b',null,localFrame), hostPip:true}];
  assert.match(render(h(StudioStage,{shots})), /data-studio-demo/);
  film.frame=31;
  const markup = render(h(StudioStage,{shots}));
  assert.match(markup, /<b>1<\/b>/);
  assert.match(markup, /data-studio-pip/);
  assert.doesNotMatch(markup, /data-studio-captions/);
  assert.deepEqual(L.overlay, {x:110, y:816, width:1700, height:220});
  assert.deepEqual(L.face, {x:540, y:120, width:840, height:620});
  assert.ok(L.pip.y+L.pip.height <= 770);
  assert.ok(L.card.x > L.face.x+L.face.width && L.pip.x > L.face.x+L.face.width);
  assert.ok(L.band.y > L.face.y+L.face.height && L.band.y+L.band.height <= 1080);
});

test('measured wrapping preserves code-point offsets and fails instead of clipping at either language limit', () => {
  const measure = (text,size) => Array.from(text).length * size;
  const short = 'a'.repeat(37);
  assert.equal(fitStudioLines(short,false,false,measure).size, 42);
  assert.equal(fitStudioLines('甲'.repeat(102),true,false,measure).size, 30);
  const text = '🌐 ' + 'a'.repeat(28) + ' ' + 'b'.repeat(28);
  const two = fitStudioLines(text,false,false,measure);
  assert.equal(two.size,46);
  assert.equal(two.lines.length,2);
  assert.equal(two.lines[1].start,31);
  assert.equal(two.lines.map(l=>l.text).join(' '),text);
  assert.equal(fitStudioLines('a'.repeat(45),false,true,measure).size,36);
  for (const [text,secondary] of [['W'.repeat(50),false],['中'.repeat(120),true]]) {
    assert.throws(() => fitStudioLines(text,secondary,false,measure), /overflow/);
  }
});

function rows(rgb, a, b) {
  return rgb.subarray(1920 * 3 * a, 1920 * 3 * b);
}

function inspect(rgb, mode) {
  let invasion = 0, gold = 0, left = 1920, right = -1, longest = 0;
  const ink = [], goldRows = [];
  const box = L[mode];
  for (let y = 0; y < 1080; y++) {
    let pixels = 0, run = 0, span = 0;
    for (let x = 0, p = y * 1920 * 3; x < 1920; x++, p += 3) {
      const r = rgb[p], g = rgb[p+1], b = rgb[p+2];
      if (x >= 540 && x < 1380 && y >= 120 && y < 740 &&
          (r !== 18 || g !== 52 || b !== 86)) invasion++;
      if (y < 750) continue;
      if (r > 125 && g > 110) {
        if (!(box.x <= x && x < box.x+box.width && box.y <= y && y < box.y+box.height))
          assert.fail('Paint outside the ' + mode + ' caption box at ' + x + ',' + y);
        pixels++;
      }
      if (r === 251 && g === 191 && b === 36) {
        gold++;
        left = Math.min(x,left);
        right = Math.max(x,right);
        span = Math.max(span, ++run);
        longest = Math.max(longest, span);
      } else run = 0;
    }
    if (span > 50) goldRows.push(y);
    else if (pixels) ink.push(y);
  }
  assert.equal(invasion,0,'all 520800 face pixels must keep the flat background');
  const lines = ink.filter((y,i) => !i || y-ink[i-1]>3).length;
  const gap = goldRows.length ? goldRows[0] - ink.filter(y => y < goldRows[0]).at(-1) - 1 : 0;
  return {gold,left,right,longest,lines,gap};
}

test('Chromium paints two bilingual rows, moving gold underlines, clear pauses and zero face pixels', async t => {
  const entryPath = path.join(REPO_ROOT, 'tests/fixtures/studio-caption.mjs');
  const pubDir = path.join(TEMPLATE_DIR, 'public');
  const {renderer,serveUrl,composition,browserExecutable} = await bundleAndSelect({entryPath,pubDir,inputProps:{}});
  const browser = await renderer.openBrowser('chrome',{browserExecutable});
  t.after(async () => {
    await browser.close({silent:true});
    fs.rmSync(serveUrl,{recursive:true,force:true});
  });
  const paint = async (mode, frames) => {
    const images = new Map();
    const inputProps = {...composition.props,subtitleMode:mode};
    await renderer.renderFrames({
      serveUrl, composition: {...composition,props:inputProps}, browserExecutable, puppeteerInstance:browser,
      inputProps, outputDir:null, frames, concurrency:1, imageFormat:'png', logLevel:'error',
      onStart(){}, onFrameUpdate(){},
      onFrameBuffer(input, frame) {
        const rgb = execFileSync('ffmpeg',['-v','error','-i','pipe:0','-pix_fmt','rgb24','-f','rawvideo','-'],
          {input,maxBuffer:1920*1080*4});
        images.set(frame+1,rgb);
      },
    });
    return images;
  };
  const frames = await paint('overlay',[0,1,3,4,5,8,9,14,19]);
  const info = frame => inspect(frames.get(frame),'overlay');
  for (const frame of [1,5,10,20]) assert.equal(info(frame).gold,0,'pause ' + frame);
  assert.equal(info(20).lines,0);
  const first = info(2), last = info(6);
  t.diagnostic(JSON.stringify({first,last,double:info(15)}));
  assert.equal(first.lines,2);
  assert.ok(first.gap >= 6 && last.gap >= 6, 'descender touches underline');
  assert.ok(first.right<960 && last.left>960);
  assert.ok(first.longest >= 115 && Math.abs(last.longest-first.longest)<=1);
  assert.ok(frames.get(2).equals(frames.get(4)) && frames.get(6).equals(frames.get(9)));
  assert.ok(rows(frames.get(2),939,1036).equals(rows(frames.get(6),939,1036)), 'translation moved');
  assert.equal(info(15).lines,4);
  const band = await paint('band',[14]);
  assert.equal(inspect(band.get(15),'band').lines,4);
  const off = await paint('none',[1]);
  assert.equal(inspect(off.get(2),'overlay').lines,0);
});
