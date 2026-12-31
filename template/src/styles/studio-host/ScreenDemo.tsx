import React from 'react';
import {Img, staticFile} from 'remotion';
import {FONT_MONO, FONT_SANS, seg, smooth, useFilm} from '../../core';
import {CodeStreamWindow, type CodeStreamLine} from '../glass-product';

export type StudioTheme = {background: string; ink: string; accent: string; muted: string};
type Rect = [number,number,number,number];
type Point = [number,number];
export type ScreenFocus = {frame: number; view: Rect; box: Rect; travel: number};
export type ScreenShot = {kind: 'capture'; title: string; assetId: string; width: number; height: number;
  label: string; initial: Rect; focus: ScreenFocus[]};
type Result = {frame: number; lineIndex: number; value: string; swatch?: string};
export type TerminalShot = {kind: 'terminal'; title: string; label: string; lines: CodeStreamLine[]; result?: Result};
export const resultSize = (value: string) => Math.min(108,Math.floor(640/Array.from(value).length));
type PanelProps = {theme: StudioTheme; inset: boolean; from: number; to: number};
export const screenBox = (inset: boolean): Rect => [128,198,inset ? 1240 : 1664,558];

function fit(view: Rect, panel: Rect) {
  const zoom = Math.min(panel[2]/view[2],panel[3]/view[3]);
  const padX = Math.max(0,(panel[2]-view[2]*zoom)/2);
  const padY = Math.max(0,(panel[3]-view[3]*zoom)/2);
  return {zoom,padX,padY,x:padX-view[0]*zoom,y:padY-view[1]*zoom};
}

export function cameraAt(shot: ScreenShot, frame: number, panel: Rect) {
  const i = shot.focus.filter(f=>frame>=f.frame).length - 1;
  const current = shot.focus[i];
  const previous = shot.focus[i-1];
  const a = fit(previous?.view ?? shot.initial,panel);
  if (!current) return {...a,box:null,pointer:null,press:0,cursorOpacity:0};
  const b = fit(current.view,panel);
  const p = smooth(seg(frame,current.frame,current.frame+current.travel));
  const mix = (start: number, end: number) => start+(end-start)*p;
  const zoom = mix(a.zoom,b.zoom);
  const x = mix(a.x,b.x);
  const y = mix(a.y,b.y);
  const outline = (rect: Rect) => [rect[0]*zoom+x,rect[1]*zoom+y,rect[2]*zoom,rect[3]*zoom] as Rect;
  const box = outline(current.box);
  const tip = (r: Rect): Point => [r[0]+r[2]*.78,r[1]+r[3]+5];
  const [tx,ty] = tip(box);
  const [sx,sy] = previous ? tip(outline(previous.box)) : [panel[2]*.82,panel[3]*.82];
  const pointer: Point = [mix(sx,tx),mix(sy,ty)-Math.sin(p*Math.PI)*42];
  const press = seg(frame-current.frame-current.travel,0,13);
  const enter = seg(frame-current.frame,0,Math.min(4,current.travel));
  const cursorOpacity = smooth(enter)*(1-smooth(seg(press,.45,1)));
  return {zoom,x,y,padX:mix(a.padX,b.padX),padY:mix(a.padY,b.padY),box,pointer,press,cursorOpacity};
}

function Screen({shot,theme,panel}: {shot: ScreenShot; theme: StudioTheme; panel: Rect}) {
  const {frame, assetsManifest} = useFilm();
  const item = assetsManifest?.assets.find(a=>a.id===shot.assetId);
  if (item?.kind!=='image' || !item.publicPath || !['real-assets','hybrid'].includes(assetsManifest!.policy))
    throw new Error('Unregistered screen capture '+shot.assetId);
  const {x,y,zoom,padX,padY,box,pointer,press,cursorOpacity} = cameraAt(shot,frame,panel);
  return <div data-studio-capture={shot.assetId} style={{position:'absolute',left:panel[0],top:panel[1],
    width:panel[2],height:panel[3],borderRadius:20,overflow:'hidden',background:'#fff',
    boxShadow:'0 14px 34px #25160929,0 0 0 2px #39251a22'}}>
    <div style={{position:'absolute',inset:0,clipPath:'inset('+padY+'px '+padX+'px)'}}>
      <div style={{position:'absolute',left:0,top:0,transformOrigin:'0 0',
        transform:'translate('+x+'px,'+y+'px) scale('+zoom+')'}}>
        <Img src={staticFile(item.publicPath)} style={{width:shot.width,height:shot.height,display:'block'}} />
      </div>
    </div>
    {box && <div data-studio-focus="" style={{position:'absolute',left:box[0]-5,top:box[1]-3,width:box[2]+10,
      height:box[3]+6,borderRadius:8,boxShadow:'0 0 0 4px '+theme.accent,background:theme.accent+'12'}}/>}
    {pointer && cursorOpacity>0 && <div style={{position:'absolute',left:pointer[0],top:pointer[1],opacity:cursorOpacity}}>
      <div style={{position:'absolute',width:22,height:22,left:-11,top:-11,border:'3px solid '+theme.accent,
        boxSizing:'border-box',borderRadius:'50%',transform:'scale('+(1+press*2)+')',opacity:press?1-press:0}}/>
      <svg width={40} height={52} viewBox="0 0 40 52" style={{filter:'drop-shadow(0 3px 3px #0004)'}}>
        <path d="M3 3 L35 26 L22 28 L30 44 L21 48 L13 31 L3 40 Z" fill={theme.ink} stroke="white"
          strokeWidth="3" strokeLinejoin="round"/>
      </svg>
    </div>}
  </div>;
}

function ResultCard({result,theme}: {result: Result; theme: StudioTheme}) {
  const {frame}=useFilm();
  const open=smooth(seg(frame,result.frame,result.frame+12));
  const ref=React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(()=>{
    const panel=ref.current!;
    if (panel.scrollWidth>panel.clientWidth+1 || panel.scrollHeight>panel.clientHeight+1)
      throw new Error('Choose a shorter result field');
  },[result.value]);
  return <div ref={ref} data-studio-result="" style={{position:'absolute',left:1304,top:220,width:488,height:514,
    borderTop:'3px solid '+theme.ink,borderBottom:'3px solid '+theme.ink,boxSizing:'border-box',
    display:'flex',justifyContent:'center',flexDirection:'column',gap:22,fontFamily:FONT_MONO,whiteSpace:'nowrap',
    color:theme.ink,opacity:open,transform:'translateY('+(1-open)*30+'px)'}}>
    <div style={{display:'flex',alignItems:'center',gap:24,fontSize:40,fontWeight:700}}>
      <div style={{background:result.swatch??theme.accent,width:result.swatch?120:56,height:result.swatch?88:6,
        border:'1px solid '+theme.ink+'35',transformOrigin:'left',transform:'scaleX('+open+')'}}/>
      {result.swatch??'RESULT'}
    </div>
    <div style={{fontSize:resultSize(result.value),fontWeight:750,letterSpacing:-3}}>{result.value}</div>
  </div>;
}

export function ScreenDemo({shot,theme,inset,from,to}: PanelProps & {shot: ScreenShot|TerminalShot}) {
  const {frame} = useFilm();
  const result=shot.kind==='terminal'?shot.result:undefined;
  const panel = screenBox(inset);
  if (result) panel[2]=1116;
  const age = frame-from;
  const header=React.useRef<HTMLDivElement>(null);
  const terminal=React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(()=>{
    const bar=header.current;
    if (bar && (bar.scrollWidth>bar.clientWidth+1 || bar.scrollHeight>110))
      throw new Error('Shorten the screen title or label: '+shot.title);
    const body=terminal.current?.querySelector<HTMLElement>('[style*="white-space: pre"]');
    if (body && (body.scrollWidth>body.clientWidth+1 || body.scrollHeight>body.clientHeight+1))
      throw new Error('Terminal text exceeds the window: '+shot.title);
  },[frame,shot.title]);
  return <div style={{position:'absolute',inset:0,background:theme.background,color:theme.ink,fontFamily:FONT_SANS}}>
    <div ref={header} style={{position:'absolute',top:76,left:128,width:1664,display:'flex',alignItems:'center',gap:30,whiteSpace:'nowrap'}}>
      <div style={{width:12,height:65,background:theme.accent,transformOrigin:'bottom',
        transform:'scaleY('+smooth(seg(age,0,10))+')'}} />
      <div style={{fontSize:62,fontWeight:720,letterSpacing:-2}}>{shot.title}</div>
      <div style={{flex:1,height:2,background:theme.muted,opacity:.3}} />
      <div style={{fontFamily:FONT_MONO,fontSize:26,color:theme.muted,letterSpacing:2}}>{shot.label}</div>
    </div>
    {shot.kind==='capture' ? <Screen shot={shot} theme={theme} panel={panel}/> : <div ref={terminal}>
      <div style={{position:'absolute',left:panel[0]+4,top:panel[1]+4,width:panel[2]-8,height:panel[3]-8,
        borderRadius:25,background:theme.ink}}/>
      <CodeStreamWindow x={panel[0]} y={panel[1]} width={panel[2]} height={panel[3]}
        size={42} title="Terminal" startFrame={from} endFrame={to} lines={shot.lines}
        selectedLine={result && frame >= result.frame ? result.lineIndex : undefined}
        impactFrames={shot.lines.map(line=>line.endFrame)}/>
      {result && <ResultCard result={result} theme={theme}/>}
    </div>}
  </div>;
}
