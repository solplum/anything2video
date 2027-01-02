import React from 'react';
import {actionAt} from '../../../core/narrative/action';
import {clamp01, FONT_SERIF, PortalWindow, svgCameraTransform, useFilm} from '../../../core';
import {EraBackdrop} from '../eras';
import {GALLERY_PALETTE as P} from '../palette';
import {PelicanRider} from '../pelican';
import {TUNABLES as T} from '../tunables';
import {Catalogue, Rail} from './Architecture';
import {GalleryEnvironment} from './Environment';
import {book, galleryScene, trackY, type GalleryScene} from './scene';
import type {GalleryWallProps} from './timeline';

function Riders({scene}: {scene: GalleryScene}) {
  const {pelicanX: x, pelicanY: y, crankAngle, panels, showBook, sketch} = scene;
  if (sketch) return null;
  return <>
    {showBook && <PortalWindow rect={{x: book.x, y: book.y, width: book.w + 20, height: book.h}}>
      <PelicanRider era="prologue" x={x} y={y} crankAngle={crankAngle} scale={1.05}/>
    </PortalWindow>}
    {panels.map(panel => {
      const {era} = panel;
      if (x < panel.x - 112 || x > panel.x + panel.w + 112) return null;
      const contact = scene.triggers[era]?.hitFrame;
      const kick = contact == null ? null : actionAt(scene.frame, contact, 'gesture', {drive: 8, lag: 3, settle: 20});
      return <PortalWindow key={era} rect={{x: panel.x - 20, y: panel.y, width: panel.w + 40, height: panel.h}}>
        <PelicanRider era={era} x={x} y={y} crankAngle={crankAngle}
          scale={era === 'song-bridge' ? T.rider.songScale : T.rider.scale}
          tiltDeg={(era === 'noir-stairs' ? -13 : 0) + (kick ? -8 * kick.windup + 9 * kick.recoil : 0)}
          wingFlap={kick ? 5 * (kick.follow - kick.pose) : 0}/>
      </PortalWindow>;
    })}
  </>;
}

function Exhibits({scene}: {scene: GalleryScene}) {
  const {frame, finale, panels, triggers, focus, crankAngle, overviewEnd} = scene;
  return <>
    {panels.map(({era, x, y, w, h}) => {
      const podium = era === 'press-podium';
      const trigger = triggers[era];
      const riderX = T.FRAME_W * .52;
      const opacity = !finale ? 1 : podium ? .88 + .12 * focus : 1 - .94 * focus;
      return <g key={era} opacity={opacity}>
        <EraBackdrop era={era} x={x} y={y} width={w} height={h} frame={frame}
          triggered={finale || trigger.triggered}
          triggerProgress={finale ? (podium ? clamp01((frame - overviewEnd) / T.reactionFrames) : 1) : trigger.progress}
          lod={finale && !(podium && frame > overviewEnd) ? 'overview' : 'detail'}/>
        {finale && !podium && <PelicanRider era={era} crankAngle={crankAngle}
          x={x + w * .52} y={y + h * trackY(era, riderX) / T.FRAME_H}
          scale={.44} tiltDeg={era === 'noir-stairs' ? -13 : 0}/>}
      </g>;
    })}
    {!finale && <Riders scene={scene}/>}
  </>;
}

export const GalleryWall: React.FC<GalleryWallProps> = ({
  prologueQuote = '「人类自古以来就痴迷于画鹈鹕骑自行车。」',
  prologueCredit = '「——早在自行车被发明之前。」——《鹈鹕骑行艺术通史》，卷一',
  overviewCaption = '「截至目前，人类共提交了 7 份答卷。」',
  finaleCaption = '「鹈鹕本人对此尚未发表评论。」',
}) => {
  const {frame, width, height, safeBottom, timeline} = useFilm();
  const scene = galleryScene(frame, width, height, safeBottom, timeline);
  const opacity = scene.overviewOpacity || scene.twistOpacity;
  return <div style={{position: 'relative', isolation: 'isolate', width, height, backgroundColor: P.wallDark, overflow: 'hidden'}}>
    <GalleryEnvironment scene={scene}/>
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{position: 'absolute', inset: 0, zIndex: 1}}>
      <g transform={svgCameraTransform(scene.camera, width, height)}>
        <Rail lamps={scene.lamps}/>
        {scene.showBook && <Catalogue scene={scene} quote={prologueQuote} credit={prologueCredit}/>}
        <Exhibits scene={scene}/>
      </g>
    </svg>
    {opacity > 0 && <div style={{
      position: 'absolute', zIndex: 2, left: 0, right: 0, bottom: height - safeBottom + (safeBottom < height ? 20 : 72),
      display: 'flex', justifyContent: 'center', opacity, pointerEvents: 'none',
    }}>
      <div style={{
        background: 'linear-gradient(110deg, #161410f5, #29231af5, #15120ff5)',
        borderBlock: `1px solid ${P.brass}`, padding: '14px 36px',
        fontFamily: FONT_SERIF, fontSize: 44, fontWeight: 700, letterSpacing: '0.045em',
        color: scene.twistOpacity ? P.captionGold : P.captionLight,
      }}>
        {scene.twistOpacity ? finaleCaption : overviewCaption}
      </div>
    </div>}
  </div>;
};
