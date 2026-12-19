import {cameraAt, clamp01, easeInOutCubic, easeOutCubic, resolveProximityTriggers, seg, type Timeline} from '../../../core';
import {GALLERY_ERAS} from '../eras/spec';
import {bridgeAxle, stairAxle, TUNABLES as T} from '../tunables';
import type {GalleryEraId} from '../pelican';
import {buildGalleryTriggers, frameLeftX, makePelicanTrajectory} from './timeline';

const {grid, FRAME_W: w, FRAME_H: h, FRAME_TOP_Y: y, rider} = T;
const tour = GALLERY_ERAS.slice(0, 7).map(({id: era}, i) => ({era, x: frameLeftX(i), y, w, h}));
const overview = GALLERY_ERAS.map(({id: era}, i) => ({
  era, x: grid.x + (i % 4) * (grid.w + grid.gapX), y: grid.y + Math.floor(i / 4) * (grid.h + grid.gapY),
  w: grid.w, h: grid.h,
}));
const podium = overview[7];
export const book = {era: 'prologue', x: T.PROLOGUE_X, y: y - 20, w: 1100, h: 780} as const;

// Keep both halves of a crossing on one axle even at the steep staircase.
export function trackY(era: GalleryEraId, x: number) {
  const local = Math.max(0, Math.min(w, x));
  switch (era) {
    case 'song-bridge': return bridgeAxle(local);
    case 'noir-stairs': return stairAxle(local);
    case 'pixel-quest': {
      const leap = clamp01((local / w - 0.34) / 0.32);
      return 492 - Math.sin(leap * Math.PI) * rider.jump;
    }
    default: return 492;
  }
}

function axle(x: number) {
  for (const panel of tour) {
    const dx = x - panel.x;
    if (dx < -20 || dx > w + 20) continue;
    const base = trackY(panel.era, dx);
    const edge = dx < w / 2 ? -20 : w + 20;
    const neighbor = tour.find(p => p.x === panel.x + Math.sign(edge) * T.FRAME_STEP);
    if (!neighbor) return base;
    const seam = (trackY(panel.era, edge) + trackY(neighbor.era, w - edge)) / 2;
    return base + (seam - base) * easeInOutCubic(clamp01(1 - Math.abs(dx - edge) / 118));
  }
  return 492;
}

export function galleryScene(frame: number, width: number, height: number, safeBottom: number, timeline: Timeline) {
  const {beats} = timeline;
  const first = beats[0];
  const song = beats[2];
  const last = beats[beats.length - 1];
  const exit = first.from + Math.round((first.to - first.from) * 0.56);
  const trajectory = makePelicanTrajectory(timeline);
  const x = trajectory(frame);
  const finale = frame >= last.from;
  const overviewEnd = last.from + Math.round(Math.max(60, last.to - last.from + 1) * T.finaleRatio);
  const fit = safeBottom < height ? 0.84 : 1;
  const focus = easeInOutCubic(seg(frame, overviewEnd - 10, overviewEnd + 46));
  const center = {cx: podium.x + podium.w / 2, cy: podium.y + podium.h / 2 + T.camera.podiumLift};
  const cam = finale ? cameraAt(frame, [
    {frame: last.from, cx: 960, cy: 510, zoom: 0.9},
    {frame: overviewEnd - 10, cx: 960, cy: 510, zoom: 1},
    {frame: Math.min(last.to, overviewEnd + 46), ...center, zoom: T.camera.podiumZoom - 0.1},
    {frame: last.to, ...center, zoom: T.camera.podiumZoom},
  ]) : cameraAt(frame, [
    {frame: first.from, cx: -590, cy: 500, zoom: 1.02},
    {frame: exit, cx: -425, cy: 500, zoom: 1},
    {frame: first.to, cx: 80, cy: 500, zoom: 1},
    {frame: song.from, cx: frameLeftX(1) + 80, cy: 500, zoom: 1},
    {frame: Math.round((song.from + song.to) / 2), cx: frameLeftX(1) + 540, cy: 515, zoom: T.camera.songZoom},
    {frame: song.to, cx: frameLeftX(2) + 80, cy: 500, zoom: 1},
    {frame: last.from - 1, cx: frameLeftX(7) + 80, cy: 500, zoom: 1.08},
  ]);
  const follow = !finale && frame > first.to && (frame < song.from || frame > song.to);
  // Match the precision of svgCameraTransform before sending the inverse to GL.
  const zoom = Number((cam.zoom * fit).toFixed(4));
  const camera = {
    cx: Number((follow ? x + 80 : cam.cx).toFixed(2)),
    cy: Number((cam.cy + (height - safeBottom) / (2 * zoom)).toFixed(2)),
    zoom,
  };
  const visible = (panel: {x: number; w: number}) =>
    Math.abs(panel.x + panel.w / 2 - camera.cx) < width / (2 * camera.zoom) + panel.w / 2 + 48;
  const jump = easeOutCubic(seg(frame, exit, exit + 30));
  const panels = (finale ? overview : tour).filter(visible);
  const exhibits = finale ? overview : [book, ...tour];
  return {
    frame, width, height, safeBottom, camera, finale, focus, overviewEnd, panels, exhibits,
    lamps: finale ? overview.slice(0, 4) : exhibits,
    showBook: !finale && visible(book), sketch: frame <= exit,
    intro: easeOutCubic(seg(frame, first.from, first.from + 34)),
    pelicanX: x - 26 * (1 - jump),
    pelicanY: y + axle(x) - 278 * (1 - jump) - 80 * Math.sin(Math.PI * jump),
    crankAngle: (frame - 1) * 0.28,
    triggers: resolveProximityTriggers(buildGalleryTriggers(timeline), trajectory, timeline.totalFrames, frame),
    overviewOpacity: easeOutCubic(seg(frame, last.from + 6, last.from + 22)) * (1 - seg(frame, overviewEnd, overviewEnd + 10)),
    twistOpacity: easeOutCubic(seg(frame, overviewEnd + 18, overviewEnd + 32)),
  };
}

export type GalleryScene = ReturnType<typeof galleryScene>;
