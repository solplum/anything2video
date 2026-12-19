import type {GalleryEraId} from '../pelican';

export interface EraFrameSpec {
  readonly id: GalleryEraId;
  readonly indexLabel: string;
  readonly title: string;
  readonly year: string;
  readonly scoreTrack: string;
  readonly foley: 'footstep_gravel' | 'scroll_unroll' | 'gong_hit' | 'speed_whoosh' | 'noir_sting' | 'chip_levelup' | 'harmonic_ping' | 'camera_shutter';
}

export const GALLERY_ERAS: readonly EraFrameSpec[] = [
  {id: 'ochre-petroglyph', indexLabel: '01', title: '洞穴岩画', year: '约前 4000', scoreTrack: 'synth:ancient', foley: 'footstep_gravel'},
  {id: 'song-bridge', indexLabel: '02', title: '宋代山水', year: '约 1000', scoreTrack: 'synth:ink', foley: 'scroll_unroll'},
  {id: 'shadow-stage', indexLabel: '03', title: '皮影戏台', year: '约 1800', scoreTrack: 'synth:shadow', foley: 'gong_hit'},
  {id: 'ukiyo-rain', indexLabel: '04', title: '浮世绘', year: '1830s', scoreTrack: 'synth:woodblock', foley: 'speed_whoosh'},
  {id: 'noir-stairs', indexLabel: '05', title: '表现主义默片', year: '1922', scoreTrack: 'synth:noir', foley: 'noir_sting'},
  {id: 'pixel-quest', indexLabel: '06', title: '8-BIT 像素游戏', year: '1980s', scoreTrack: 'synth:chiptune', foley: 'chip_levelup'},
  {id: 'vector-code', indexLabel: '07', title: '代码美学', year: '2020s', scoreTrack: 'synth:code', foley: 'harmonic_ping'},
  {id: 'press-podium', indexLabel: '08', title: '鹈鹕（本人）', year: '现场', scoreTrack: 'synth:finale', foley: 'camera_shutter'},
] as const;

export interface EraBackdropProps {
  readonly era: GalleryEraId;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly frame: number;
  readonly triggerProgress: number; // 0 before crossing, 0..1 after crossing
  readonly triggered: boolean;
  readonly lod?: 'detail' | 'overview';
}

