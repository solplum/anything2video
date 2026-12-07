import React from 'react';
import {defineFilm, type BuildManifestContext, type ScriptJson, type Timeline} from '../../core';
import {emitGalleryEvents, GalleryWall, registerGalleryTexts} from '../../styles/epoch-gallery';

export const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: '跨越6000年的鹈鹕骑车艺术展',
  title: '鹈鹕骑行艺术通史',
  mood: 'epic',
  sources: [],
  beats: [
    {
      id: 'B01',
      intent: '博物馆图录开卷并引出骑行锚点',
      visual: '米白学术图录页亮起引言与草图框，草图中的鹈鹕跃出纸面骑向展墙。',
      sourceIds: [],
      narration: [],
      durationSec: 7.0,
      era: {label: '序幕 · 图录', year: '卷一'},
      score: {track: 'synth:prologue', crossfadeSec: 0.6},
    },
    {
      id: 'B02',
      intent: '洞穴岩画跨框变装与狩猎壁画互动',
      visual: '鹈鹕跨缝进入赭石砂岩画框，全身转化为岩画笔触，路过时岩壁猎人举矛跃起。',
      sourceIds: [],
      narration: [],
      durationSec: 6.0,
      era: {label: '洞穴岩画', year: '约前 4000'},
      score: {track: 'synth:ancient', crossfadeSec: 0.6},
    },
    {
      id: 'B03',
      intent: '宋代山水长卷与拱桥局部推镜',
      visual: '跨入青绿水墨峡谷，镜头对数推进跟拍微缩水墨鹈鹕骑过木拱桥，飞鸟惊起。',
      sourceIds: [],
      narration: [],
      durationSec: 8.0,
      era: {label: '宋代山水', year: '约 1000'},
      score: {track: 'synth:ink', crossfadeSec: 0.6},
    },
    {
      id: 'B04',
      intent: '油纸背光皮影戏台与竹签联动',
      visual: '进入暖金油纸幕布，透雕皮影鹈鹕随竹签牵引骑行，油灯脉冲伴随锣声亮起。',
      sourceIds: [],
      narration: [],
      durationSec: 6.0,
      era: {label: '皮影戏台', year: '约 1800'},
      score: {track: 'synth:shadow', crossfadeSec: 0.6},
    },
    {
      id: 'B05',
      intent: '浮世绘海湾风雨与路人飞帽微互动',
      visual: '跨入富士山斜雨版画，鹈鹕疾驰掠过海岸，大风把路人斗笠掀飞旋转升空。',
      sourceIds: [],
      narration: [],
      durationSec: 6.0,
      era: {label: '浮世绘', year: '1830s'},
      score: {track: 'synth:woodblock', crossfadeSec: 0.6},
    },
    {
      id: 'B06',
      intent: '黑白表现主义默片斜坡阶梯追影',
      visual: '尖拱窗光柱斜切黑阶梯，高反差剪影鹈鹕逆阶而上，上方路人惊呼仰退。',
      sourceIds: [],
      narration: [],
      durationSec: 6.0,
      era: {label: '表现主义默片', year: '1922'},
      score: {track: 'synth:noir', crossfadeSec: 0.6},
    },
    {
      id: 'B07',
      intent: '8-bit像素平台跃瀑顶出加命方块',
      visual: '像素鹈鹕凌空跃过蓝色瀑布裂谷，顶撞金色问号砖块弹起+1UP与电子音效。',
      sourceIds: [],
      narration: [],
      durationSec: 6.0,
      era: {label: '8-BIT 像素游戏', year: '1980s'},
      score: {track: 'synth:chiptune', crossfadeSec: 0.6},
    },
    {
      id: 'B08',
      intent: '代码美学矢量网格与斐波那契螺旋',
      visual: '深蓝制图空间与实时代码窗口浮现，青金线框矢量鹈鹕沿基线定格。',
      sourceIds: [],
      narration: [],
      durationSec: 6.0,
      era: {label: '代码美学', year: '2020s'},
      score: {track: 'synth:code', crossfadeSec: 0.6},
    },
    {
      id: 'B09',
      intent: '终章全景总览墙拉远与发布会反转格',
      visual: '镜头拉远展现整面4×2人类答卷总览墙，随后推入第8格空发布会讲台闪光收束。',
      sourceIds: [],
      narration: [],
      durationSec: 11.0,
      era: {label: '鹈鹕（本人）', year: '现场'},
      score: {track: 'synth:finale', crossfadeSec: 0.8},
    },
  ],
};

export const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1860,
  sentences: [],
  beats: [
    {id: 'B01', intent: '博物馆图录开卷并引出骑行锚点', from: 1, to: 210, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B02', intent: '洞穴岩画跨框变装与狩猎壁画互动', from: 211, to: 390, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B03', intent: '宋代山水长卷与拱桥局部推镜', from: 391, to: 630, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B04', intent: '油纸背光皮影戏台与竹签联动', from: 631, to: 810, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B05', intent: '浮世绘海湾风雨与路人飞帽微互动', from: 811, to: 990, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B06', intent: '黑白表现主义默片斜坡阶梯追影', from: 991, to: 1170, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B07', intent: '8-bit像素平台跃瀑顶出加命方块', from: 1171, to: 1350, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B08', intent: '代码美学矢量网格与斐波那契螺旋', from: 1351, to: 1530, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B09', intent: '终章全景总览墙拉远与发布会反转格', from: 1531, to: 1860, sentenceStartIdx: 0, sentenceCount: 0},
  ],
};

export const buildManifest = ({timeline, safeBottom, manifest}: BuildManifestContext) => {
  registerGalleryTexts(manifest, timeline, safeBottom);
  emitGalleryEvents({manifest, timeline});
};

export const Scene: React.FC = () => <GalleryWall />;

export const {Root, FilmView, resolveProps, defaultProps} = defineFilm({
  style: 'epoch-gallery',
  slug: 'demo-epoch-gallery',
  defaultAudioSrc: 'demo-audio/epoch-gallery.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: Scene,
});
