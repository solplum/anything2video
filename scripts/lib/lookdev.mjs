import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {getLayoutSpec} from './aspect.mjs';
import {TEMPLATE_DIR, VENV_PYTHON, getStyleMeta, resolveFilmContext} from './catalog.mjs';
import {countTextChars} from './check.mjs';
import {filmContractFromConfig} from './contract.mjs';
import {checkedPath, inside, writeJson} from './files.mjs';
import {argumentValue} from './init.mjs';
import {
  bundleAndSelect,
  createTempPublicDir,
  openRemotionBrowser,
  remotionOptions,
  resolveFilmInputs,
  scanSourceHygiene,
  validateBeatRanges,
} from './remotion-host.mjs';

function clampFrame(frame, totalFrames) {
  return Math.max(1, Math.min(totalFrames, Math.round(frame)));
}

function validTextBlocks(texts, totalFrames) {
  if (!Array.isArray(texts)) return [];
  const all = texts.filter(
    (tb) =>
      tb &&
      typeof tb === 'object' &&
      typeof tb.id === 'string' &&
      Array.isArray(tb.box) &&
      tb.box.length === 4 &&
      tb.box.every(Number.isFinite) &&
      tb.box[0] < tb.box[2] &&
      tb.box[1] < tb.box[3] &&
      Number.isFinite(tb.fontSize) &&
      tb.fontSize > 0 &&
      Number.isInteger(tb.writeEndFrame)
  );
  const nonExempt = all.filter((tb) => tb.pass !== true && String(tb.text ?? '').trim().length > 0);
  const source = nonExempt.length > 0 ? nonExempt : all;
  return source.map((tb) => {
    const {cjk, other} = countTextChars(tb.text ?? '');
    const chars = Math.max(1, cjk * 2 + other);
    const area = Math.max(1, (tb.box[2] - tb.box[0]) * (tb.box[3] - tb.box[1]));
    return {
      ...tb,
      fromFrame: clampFrame(tb.fromFrame ?? 1, totalFrames),
      writeEndFrame: clampFrame(tb.writeEndFrame, totalFrames),
      toFrame: clampFrame(tb.toFrame ?? tb.writeEndFrame, totalFrames),
      charWeight: chars,
      areaDensity: chars / area,
    };
  });
}

export function planLookdevKeyframes({timeline, manifest, minFrames = 8, maxFrames = 12}) {
  const beats = validateBeatRanges(timeline);
  const totalFrames = timeline.totalFrames;
  const targetMin = Math.min(totalFrames, Math.max(1, minFrames));
  const targetMax = Math.max(targetMin, maxFrames);

  const cutStarts = new Set([1, ...beats.map((b) => b.from)]);
  for (const s of manifest?.shotStarts ?? []) {
    if (Number.isInteger(s) && s >= 1 && s <= totalFrames) cutStarts.add(s);
  }
  const orderedStarts = [...cutStarts].sort((a, b) => a - b);
  const beatByFrame = (f) => beats.find((b) => f >= b.from && f <= b.to)?.id ?? 'SHOT';
  const hasIntraBeatShots = orderedStarts.some((s) => !beats.some((b) => b.from === s));

  const shotCandidates = orderedStarts.map((from, idx) => {
    const to = (orderedStarts[idx + 1] ?? totalFrames + 1) - 1;
    const frame = Math.min(to, from + 2);
    const beatId = beatByFrame(from);
    const tag = hasIntraBeatShots
      ? `SHOT S${String(idx + 1).padStart(2, '0')} · ${beatId}+2`
      : `SHOT ${beatId}+2`;
    return {
      frame,
      kind: 'shot-entry',
      tag,
      detail: `shot#${idx + 1} [${from}..${to}]`,
    };
  });

  const texts = validTextBlocks(manifest?.texts, totalFrames);
  const textCandidates = [];
  const seenWriteEnds = new Set();
  for (const tb of texts) {
    if (seenWriteEnds.has(tb.writeEndFrame)) continue;
    seenWriteEnds.add(tb.writeEndFrame);
    const active = texts.filter((other) => other.fromFrame <= tb.writeEndFrame && tb.writeEndFrame <= other.toFrame);
    const activeChars = active.reduce((sum, item) => sum + item.charWeight, 0);
    const minFont = Math.min(...active.map((item) => item.fontSize));
    textCandidates.push({
      frame: tb.writeEndFrame,
      kind: 'text-peak',
      tag: `TEXT PEAK (${active.length} blk)`,
      detail: `${tb.id} ${minFont}px`,
      score: active.length * 1000 + activeChars * 10 + 1000 / Math.max(1, minFont),
    });
  }
  textCandidates.sort((a, b) => b.score - a.score || a.frame - b.frame);

  const events = Array.isArray(manifest?.events)
    ? manifest.events.filter((ev) => Number.isInteger(ev?.frame) && ev.frame >= 1 && ev.frame <= totalFrames)
    : [];
  const eventFrames = [...new Set(events.map((e) => e.frame))].sort((a, b) => a - b);
  const actionRaw = eventFrames.map((f) => {
    const windowEvents = events.filter((e) => Math.abs(e.frame - f) <= 4);
    const eventMag = (e) => (Number.isFinite(e?.gain) ? Math.abs(e.gain) : 0.35);
    const energy = windowEvents.reduce((sum, e) => sum + eventMag(e), 0);
    const primary = windowEvents.sort((a, b) => eventMag(b) - eventMag(a))[0];
    return {
      frame: f,
      kind: 'action-peak',
      tag: `EVENT ${primary?.type ?? 'peak'}`,
      detail: `${windowEvents.length} ev`,
      score: energy + windowEvents.length * 0.25,
    };
  });
  actionRaw.sort((a, b) => b.score - a.score || a.frame - b.frame);
  const minActionGap = Math.max(6, Math.floor(totalFrames / 18));

  const finaleFrame = totalFrames > 4 ? totalFrames - 2 : totalFrames;
  const finaleCandidate = {
    frame: finaleFrame,
    kind: 'finale',
    tag: 'FINALE',
    detail: `end-2/${totalFrames}`,
  };

  const chosen = new Map();
  const addPick = (cand) => {
    if (!cand || chosen.size >= targetMax) return false;
    if (chosen.has(cand.frame)) return false;
    chosen.set(cand.frame, {
      frame: cand.frame,
      remotionFrame: cand.frame - 1,
      sec: +((cand.frame - 1) / timeline.fps).toFixed(2),
      kind: cand.kind,
      tag: cand.tag,
      detail: cand.detail,
    });
    return true;
  };

  if (shotCandidates.length > 0) addPick(shotCandidates[0]);
  addPick(finaleCandidate);
  let textPicked = 0;
  for (const tc of textCandidates) {
    if (addPick(tc) && ++textPicked >= 2) break;
  }
  const nearShotEntry = (f) =>
    totalFrames >= 45 && shotCandidates.some((sc) => sc.frame !== f && Math.abs(sc.frame - f) < 4);
  const pickedActions = [];
  for (const avoidNearShots of [true, false]) {
    for (const cand of actionRaw) {
      if (pickedActions.length >= 2 || chosen.size >= targetMax) break;
      if (chosen.has(cand.frame)) continue;
      if (avoidNearShots && nearShotEntry(cand.frame)) continue;
      if (pickedActions.every((picked) => Math.abs(picked.frame - cand.frame) >= minActionGap)) {
        if (addPick(cand)) pickedActions.push(cand);
      }
    }
    if (pickedActions.length > 0) break;
  }

  const beatHasBodySample = (beat) => {
    const span = beat.to - beat.from;
    const lo = beat.from + Math.max(4, Math.round(span * 0.22));
    const hi = beat.to - Math.max(3, Math.round(span * 0.08));
    return [...chosen.keys()].some((f) => f >= lo && f <= hi);
  };
  const uncoveredBeatBodies = beats
    .filter((b) => b.to - b.from >= 24 && !beatHasBodySample(b))
    .map((b) => ({
      beat: b,
      frame: clampFrame(b.from + Math.round((b.to - b.from) * 0.58), totalFrames),
      kind: 'beat-mid',
      tag: `MID ${b.id}`,
      detail: `body [${b.from}..${b.to}]`,
    }));
  const reservedForBodies = Math.min(uncoveredBeatBodies.length, Math.max(0, targetMax - chosen.size > 4 ? 2 : 1));

  const remainingForShots = Math.max(0, targetMax - reservedForBodies - chosen.size);
  if (shotCandidates.length <= remainingForShots) {
    for (const sc of shotCandidates) addPick(sc);
  } else if (remainingForShots > 0) {
    for (let i = 0; i < remainingForShots; i++) {
      const idx =
        remainingForShots === 1
          ? 0
          : Math.round((i * (shotCandidates.length - 1)) / (remainingForShots - 1));
      addPick(shotCandidates[idx]);
    }
    for (const sc of shotCandidates) {
      if (chosen.size >= targetMax - reservedForBodies) break;
      addPick(sc);
    }
  }

  for (const body of uncoveredBeatBodies) {
    if (chosen.size >= targetMax) break;
    if (!beatHasBodySample(body.beat)) addPick(body);
  }
  for (const sc of shotCandidates) {
    if (chosen.size >= targetMax) break;
    addPick(sc);
  }

  if (chosen.size < targetMin) {
    for (const tc of textCandidates.slice(2)) {
      if (chosen.size >= targetMin) break;
      addPick(tc);
    }
  }
  if (chosen.size < targetMin) {
    for (const ac of actionRaw) {
      if (chosen.size >= targetMin) break;
      addPick(ac);
    }
  }
  if (chosen.size < targetMin) {
    for (const beat of beats) {
      if (chosen.size >= targetMin) break;
      const mid = Math.floor((beat.from + beat.to) / 2);
      addPick({frame: mid, kind: 'beat-mid', tag: `MID ${beat.id}`, detail: `mid [${beat.from}..${beat.to}]`});
    }
  }
  if (chosen.size < targetMin) {
    const anchors = targetMin + 2;
    for (let i = 1; i <= anchors && chosen.size < targetMin; i++) {
      const f = clampFrame(1 + Math.round(((totalFrames - 1) * i) / (anchors + 1)), totalFrames);
      addPick({frame: f, kind: 'timeline-span', tag: 'SPAN', detail: `${Math.round((f / totalFrames) * 100)}%`});
    }
    for (let f = 1; f <= totalFrames && chosen.size < targetMin; f++) {
      addPick({frame: f, kind: 'timeline-span', tag: 'SPAN', detail: `f${f}`});
    }
  }

  return [...chosen.values()].sort((a, b) => a.frame - b.frame);
}

export function planLookdevTextCrops({texts, totalFrames, width, height, safeBottom, maxCrops = 2}) {
  const blocks = validTextBlocks(texts, totalFrames);
  if (blocks.length === 0 || maxCrops <= 0) return [];

  const bySmallestFont = [...blocks].sort(
    (a, b) => a.fontSize - b.fontSize || b.areaDensity - a.areaDensity || a.writeEndFrame - b.writeEndFrame
  );
  const byHighestDensity = [...blocks].sort(
    (a, b) => b.areaDensity - a.areaDensity || b.charWeight - a.charWeight || a.fontSize - b.fontSize
  );

  const picked = [];
  const pushCandidate = (tb, reason) => {
    if (!tb || picked.length >= maxCrops || picked.some((p) => p.id === tb.id)) return;
    const pad = 28;
    const [bx0, by0, bx1, by1] = tb.box.map((v) => Math.round(v));
    const cx0 = Math.max(0, Math.min(width - 2, bx0 - pad));
    const cy0 = Math.max(0, Math.min(height - 2, by0 - pad));
    const cx1 = Math.min(width, Math.max(cx0 + 2, bx1 + pad));
    const cy1 = Math.min(height, Math.max(cy0 + 2, by1 + pad));
    picked.push({
      id: tb.id,
      text: String(tb.text ?? '').slice(0, 48),
      fontSize: tb.fontSize,
      frame: tb.writeEndFrame,
      remotionFrame: tb.writeEndFrame - 1,
      reason,
      box: [bx0, by0, bx1, by1],
      cropBox: [cx0, cy0, cx1, cy1],
      overflowsSafeBottom: by1 > safeBottom,
    });
  };

  pushCandidate(bySmallestFont[0], 'min-fontSize');
  if (picked.length < maxCrops) {
    pushCandidate(byHighestDensity.find((b) => b.id !== picked[0]?.id) ?? bySmallestFont[1], 'max-density');
  }
  return picked;
}

function compositeLookdevSheet({specPath, outPath}) {
  const pyCode = `
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

spec = json.loads(open(sys.argv[1], 'r', encoding='utf-8').read())
out_path = sys.argv[2]
font_path = spec['fontPath']

def load_font(size):
    try:
        return ImageFont.truetype(font_path, size)
    except Exception:
        return ImageFont.load_default()

f_title = load_font(26)
f_meta = load_font(18)
f_badge = load_font(18)
f_crop = load_font(19)

tiles = spec['tiles']
crops = spec['crops']
tile_w = spec['tileW']
tile_h = spec['tileH']
cols = spec['cols']
rows = (len(tiles) + cols - 1) // cols
gap = 12
pad = 20
header_h = 74

grid_w = pad * 2 + cols * tile_w + (cols - 1) * gap
grid_h = rows * tile_h + (rows - 1) * gap

crop_images = []
for c in crops:
    full_im = Image.open(c['fullPng']).convert('RGB')
    x0, y0, x1, y1 = c['cropBox']
    max_slice_w = grid_w - pad * 2 - 24
    if x1 - x0 > max_slice_w:
        x1 = x0 + max_slice_w
    sl = full_im.crop((x0, y0, x1, y1))
    draw_sl = ImageDraw.Draw(sl)
    bx0, by0, bx1, by1 = c['box']
    rx0 = max(0, bx0 - x0)
    ry0 = max(0, by0 - y0)
    rx1 = min(sl.width - 1, bx1 - x0)
    ry1 = min(sl.height - 1, by1 - y0)
    box_col = (255, 92, 92) if c.get('overflowsSafeBottom') else (76, 217, 255)
    if rx1 > rx0 and ry1 > ry0:
        draw_sl.rectangle([rx0, ry0, rx1, ry1], outline=box_col, width=2)
    safe_y = spec['safeBottom'] - y0
    if 0 <= safe_y < sl.height and spec['subtitleMode'] == 'band':
        for sx in range(0, sl.width, 14):
            draw_sl.line([(sx, safe_y), (min(sl.width - 1, sx + 8), safe_y)], fill=(255, 180, 72), width=2)
    crop_images.append((c, sl))

deck_header_h = 48
crop_block_h = 0
if crop_images:
    for _, sl in crop_images:
        crop_block_h += 38 + sl.height + 16
else:
    crop_block_h = 44

total_h = header_h + grid_h + pad + deck_header_h + crop_block_h + pad
canvas = Image.new('RGB', (grid_w, total_h), (15, 18, 24))
draw = ImageDraw.Draw(canvas)

draw.rectangle([0, 0, grid_w, header_h - 8], fill=(22, 27, 36))
title_txt = f"A2V LOOKDEV SHEET  ·  {spec['slug']} ({spec['style']})  ·  {spec['aspect']} {spec['width']}x{spec['height']}  ·  safeBottom={spec['safeBottom']}"
draw.text((pad, 14), title_txt, fill=(242, 245, 250), font=f_title)
sub_txt = f"frames={spec['totalFrames']} ({spec['durationSec']:.1f}s)  ·  keyframes={len(tiles)} @ 0.5x ({tile_w}x{tile_h})  ·  1:1 native text crops={len(crop_images)}"
draw.text((pad, 46), sub_txt, fill=(166, 178, 198), font=f_meta)

KIND_COLORS = {
    'shot-entry': (46, 196, 134),
    'text-peak': (245, 176, 65),
    'action-peak': (242, 104, 82),
    'finale': (92, 173, 255),
    'beat-mid': (168, 144, 240),
    'timeline-span': (148, 163, 184),
}

safe_half_y = int(round(spec['safeBottom'] * 0.5))
for idx, t in enumerate(tiles):
    r, col = divmod(idx, cols)
    ox = pad + col * (tile_w + gap)
    oy = header_h + r * (tile_h + gap)
    im = Image.open(t['png']).convert('RGB')
    if im.size != (tile_w, tile_h):
        im = im.resize((tile_w, tile_h), Image.Resampling.BICUBIC)
    td = ImageDraw.Draw(im, 'RGBA')
    if spec['subtitleMode'] == 'band' and 0 < safe_half_y < tile_h:
        for sx in range(0, tile_w, 16):
            td.line([(sx, safe_half_y), (min(tile_w - 1, sx + 9), safe_half_y)], fill=(255, 200, 96, 120), width=1)
    accent = KIND_COLORS.get(t['kind'], (180, 190, 205))
    label = f"f{t['frame']:04d} ({t['sec']:.2f}s) · {t['tag']}"
    bbox = td.textbbox((0, 0), label, font=f_badge)
    bw = bbox[2] - bbox[0] + 22
    bh = bbox[3] - bbox[1] + 12
    td.rectangle([8, 8, 8 + bw, 8 + bh], fill=(10, 14, 20, 214), outline=(*accent, 235), width=2)
    td.rectangle([8, 8, 14, 8 + bh], fill=(*accent, 255))
    td.text((20, 12), label, fill=(248, 250, 252, 255), font=f_badge)
    canvas.paste(im, (ox, oy))
    draw.rectangle([ox, oy, ox + tile_w - 1, oy + tile_h - 1], outline=(46, 56, 72), width=1)

deck_y = header_h + grid_h + pad
draw.rectangle([pad, deck_y, grid_w - pad, deck_y + 36], fill=(26, 33, 45))
draw.text((pad + 12, deck_y + 7), "1:1 NATIVE 1080p TEXT READABILITY SLICES (unscaled 1:1 glyph pixels @ writeEndFrame)", fill=(250, 204, 108), font=f_crop)

cy = deck_y + deck_header_h
if not crop_images:
    draw.text((pad + 12, cy + 6), f"No declared TextBlocks in manifest (narrationMode={spec['narrationMode']})", fill=(156, 168, 186), font=f_meta)
else:
    for c, sl in crop_images:
        warn = " [OVERFLOWS safeBottom]" if c.get('overflowsSafeBottom') else ""
        cap = f"1:1 CROP ({c['reason']})  ·  id=\\"{c['id']}\\"  ·  f{c['frame']:04d}  ·  fontSize={c['fontSize']}px  ·  box={c['box']}  ·  slice={sl.width}x{sl.height}px{warn}"
        draw.text((pad + 8, cy), cap, fill=(226, 232, 240), font=f_crop)
        cy += 30
        canvas.paste(sl, (pad + 8, cy))
        border_col = (255, 92, 92) if c.get('overflowsSafeBottom') else (76, 217, 255)
        draw.rectangle([pad + 7, cy - 1, pad + 8 + sl.width, cy + sl.height], outline=border_col, width=2)
        cy += sl.height + 24

canvas.save(out_path, format='JPEG', quality=92, subsampling=0)
print(json.dumps({'width': canvas.width, 'height': canvas.height}))
`;
  const raw = execFileSync(VENV_PYTHON, ['-c', pyCode, specPath, outPath], {encoding: 'utf8'}).trim();
  return JSON.parse(raw);
}

export async function runLookdev(argv) {
  let filmArg;
  let outArg;
  let jsonMode = false;
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--film') filmArg = argumentValue(argv, i++);
    else if (k === '--out') outArg = argumentValue(argv, i++);
    else if (k === '--json') jsonMode = true;
    else throw new Error(`Unknown flag for lookdev: ${k}`);
  }

  const {film, runDir} = resolveFilmContext(filmArg);
  const {entryPath, filmDir, script, timeline} = resolveFilmInputs(film, runDir);
  validateBeatRanges(timeline);

  const hygieneIssues = scanSourceHygiene(filmDir);
  if (hygieneIssues.length > 0) {
    throw new Error(`Lookdev refused due to source hygiene violations:\n- ${hygieneIssues.join('\n- ')}`);
  }

  const contract = filmContractFromConfig(film, getStyleMeta(film.style));
  const layout = getLayoutSpec(film.aspect, contract.subtitleMode);
  const {aspect, width, height, safeBottom} = layout;
  const {chromiumOptions} = remotionOptions(film.style);

  const outPath = checkedPath(outArg ? path.resolve(outArg) : path.join(runDir, 'lookdev_sheet.jpg'));
  if (outPath === filmDir || inside(filmDir, outPath)) {
    throw new Error(`Lookdev output cannot be inside film source directory: ${outPath}`);
  }
  fs.mkdirSync(path.dirname(outPath), {recursive: true});

  const stage = fs.mkdtempSync(path.join(runDir, '.lookdev-'));
  const {pubDir, assetsManifest} = createTempPublicDir(runDir, 'lookdev', 2, {withAssets: true});
  let serveUrl;
  let browser;
  let stagedSheet;

  try {
    const session = await openRemotionBrowser(chromiumOptions);
    browser = session.browser;
    const sel = await bundleAndSelect({
      entryPath,
      pubDir,
      chromiumOptions,
      puppeteerInstance: browser,
      inputProps: {
        style: film.style,
        slug: film.slug,
        script,
        timeline,
        audioSrc: 'audio.wav',
        aspect,
        subtitleMode: contract.subtitleMode,
        contract,
        assetsManifest,
      },
    });
    serveUrl = sel.serveUrl;
    const {composition, renderer, browserExecutable} = sel;
    if (composition.durationInFrames !== timeline.totalFrames || composition.fps !== timeline.fps) {
      throw new Error('Lookdev composition disagrees with timeline');
    }
    if (composition.width !== width || composition.height !== height) {
      throw new Error(`Lookdev composition resolution ${composition.width}x${composition.height} disagrees with aspect ${aspect}`);
    }
    const manifest = composition.props.manifest;

    const keyframes = planLookdevKeyframes({timeline, manifest, minFrames: 8, maxFrames: 12});
    const textCrops = planLookdevTextCrops({
      texts: manifest.texts,
      totalFrames: timeline.totalFrames,
      width,
      height,
      safeBottom,
      maxCrops: 2,
    });

    const tiles = [];
    for (const kf of keyframes) {
      const png = path.join(stage, `kf_f${String(kf.frame).padStart(4, '0')}.png`);
      await renderer.renderStill({
        composition,
        serveUrl,
        output: png,
        frame: kf.remotionFrame,
        imageFormat: 'png',
        inputProps: composition.props,
        browserExecutable,
        chromiumOptions,
        puppeteerInstance: browser,
        scale: 0.5,
        overwrite: true,
        logLevel: 'error',
        timeoutInMilliseconds: 90000,
      });
      tiles.push({...kf, png});
    }

    const fullFramePngs = new Map();
    const cropsWithPng = [];
    for (const crop of textCrops) {
      let fullPng = fullFramePngs.get(crop.frame);
      if (!fullPng) {
        fullPng = path.join(stage, `full_f${String(crop.frame).padStart(4, '0')}.png`);
        await renderer.renderStill({
          composition,
          serveUrl,
          output: fullPng,
          frame: crop.remotionFrame,
          imageFormat: 'png',
          inputProps: composition.props,
          browserExecutable,
          chromiumOptions,
          puppeteerInstance: browser,
          overwrite: true,
          logLevel: 'error',
          timeoutInMilliseconds: 90000,
        });
        fullFramePngs.set(crop.frame, fullPng);
      }
      cropsWithPng.push({...crop, fullPng});
    }

    const tileW = Math.round(width * 0.5);
    const tileH = Math.round(height * 0.5);
    const cols = 3;
    const specPath = path.join(stage, 'lookdev_spec.json');
    stagedSheet = path.join(path.dirname(outPath), `.lookdev-${randomUUID()}.jpg`);
    writeJson(specPath, {
      slug: film.slug,
      style: film.style,
      aspect,
      width,
      height,
      safeBottom,
      subtitleMode: contract.subtitleMode,
      narrationMode: contract.narrationMode,
      totalFrames: timeline.totalFrames,
      durationSec: timeline.totalFrames / timeline.fps,
      tileW,
      tileH,
      cols,
      fontPath: path.join(TEMPLATE_DIR, 'public/fonts/NotoSansSC.ttf'),
      tiles,
      crops: cropsWithPng,
    });
    const sheetDims = compositeLookdevSheet({specPath, outPath: stagedSheet});
    fs.renameSync(stagedSheet, outPath);
    stagedSheet = null;

    const summary = {
      sheetPath: outPath,
      width: sheetDims.width,
      height: sheetDims.height,
      aspect,
      safeBottom,
      tileResolution: {width: tileW, height: tileH, scale: 0.5},
      keyframes: keyframes.map(({frame, sec, kind, tag, detail}) => ({frame, sec, kind, tag, detail})),
      textCrops: textCrops.map(({id, text, fontSize, frame, reason, box, cropBox, overflowsSafeBottom}) => ({
        id,
        text,
        fontSize,
        frame,
        reason,
        box,
        cropBox,
        overflowsSafeBottom,
      })),
    };
    const metaOut = checkedPath(path.join(runDir, 'lookdev.json'));
    writeJson(metaOut, summary);

    if (jsonMode) {
      console.log(JSON.stringify(summary, null, 2));
    } else {
      console.log(
        `[lookdev] ${keyframes.length} keyframe(s) @ 0.5x + ${textCrops.length} native 1:1 text crop(s) -> ${outPath} (${sheetDims.width}x${sheetDims.height})`
      );
    }
    return summary;
  } finally {
    if (browser) await browser.close({silent: true});
    if (stagedSheet) fs.rmSync(stagedSheet, {force: true});
    if (serveUrl) fs.rmSync(serveUrl, {recursive: true, force: true});
    fs.rmSync(pubDir, {recursive: true, force: true});
    fs.rmSync(stage, {recursive: true, force: true});
  }
}
