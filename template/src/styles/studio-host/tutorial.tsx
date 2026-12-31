import React from 'react';
import {type BuildManifestContext, type ScriptJson, type Timeline} from '../../core';
import {defineStudioFilm, type ShotContext, type StudioShot, type StudioTake} from './stage';
import {ScreenDemo, resultSize, type ScreenShot, type StudioTheme, type TerminalShot} from './ScreenDemo';

type Range = {id: string; from: number; to: number};
type Illustration = {kind: 'scene'; scene: string; data?: unknown};
type Cut = Range & (
  | Exclude<StudioShot,{kind: 'procedural'}>
  | ((ScreenShot | TerminalShot | Illustration) & {hostPip?: StudioTake})
);
export type TutorialProps = {slug: string; script: ScriptJson; timeline: Timeline; theme: StudioTheme; cuts: Cut[]};
export type IllustrationProps = ShotContext & Range & {theme: StudioTheme; data?: unknown};
export type TutorialArt = {
  scenes: Record<string,React.ComponentType<IllustrationProps>>;
  manifest?: (ctx: BuildManifestContext) => void;
};

export function defineTutorial({slug,script,timeline,theme,cuts}: TutorialProps, art?: TutorialArt) {
  const shots = cuts.map((cut): StudioShot => {
    if (cut.kind==='host' || cut.kind==='broll') return cut;
    const {from,to,id,hostPip} = cut;
    if (cut.kind==='scene') {
      const Scene = art?.scenes[cut.scene];
      if (typeof Scene !== 'function') throw new Error('Missing tutorial illustration: '+cut.scene);
      return {kind:'procedural',from,to,hostPip,render:ctx=>
        <Scene {...ctx} {...{from,to,id,theme}} data={cut.data}/>};
    }
    return {kind:'procedural',from,to,hostPip,render:()=>(
      <ScreenDemo shot={cut} theme={theme} inset={!!hostPip} from={from} to={to}/>
    )};
  });
  return defineStudioFilm({
    slug,defaultScript:script,defaultTimeline:timeline,shots:()=>shots,
    buildManifest(ctx) {
      const {manifest} = ctx;
      for (const cut of cuts) {
        if (cut.kind!=='capture' && cut.kind!=='terminal') continue;
        const {from,to,id} = cut;
        manifest.text({id:id+'-heading',text:cut.title,fontSize:62,fromFrame:from,writeEndFrame:from,
          toFrame:to,box:[170,70,1450,164]});
        if (cut.kind==='capture') {
          for (const focus of cut.focus)
            manifest.event({frame:focus.frame+focus.travel,type:'glass_tap',gain:.095,pan:.08});
        } else {
          cut.lines.forEach(({text,startFrame,endFrame},i)=>{
            manifest.text({id:id+'-'+i,text,fontSize:42,fromFrame:startFrame,writeEndFrame:endFrame,
              toFrame:to,box:[242,277+i*58,cut.result?1220:cut.hostPip?1340:1750,335+i*58]});
          });
          manifest.event({frame:cut.lines[0].startFrame,type:'code_type',gain:.10,pan:-.08});
          if (cut.result) {
            const {frame,value}=cut.result;
            manifest.text({id:id+'-result',text:value,fontSize:resultSize(value),fromFrame:frame,
              writeEndFrame:frame+12,toFrame:to,box:[1304,220,1792,734]});
            manifest.event({frame:frame+9,type:'glass_tap',gain:.08,pan:.16});
          }
        }
      }
      art?.manifest?.(ctx);
    },
  });
}
