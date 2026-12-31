import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {getAspectSpec} from './aspect.mjs';
import {argumentValue} from './init.mjs';
import {assertStoryboardApproved} from './storyboard.mjs';
import {ffmpegLog} from './ffmpeg.mjs';
import {TEMPLATE_DIR, getStyleMeta} from './catalog.mjs';
import {filmContractFromConfig} from './contract.mjs';
import {checkedPath, copyDirRecursive, disjoint, fileDigest, readJson, treeDigest, writeJson} from './files.mjs';
import {generationDir, renderDigests} from './provenance.mjs';
import {assertOwner, withRunStage} from './run-state.mjs';
import {runMusicStage} from './music.mjs';
import {
  bundleFilm,
  createTempPublicDir,
  pruneBundleHanzi,
  resolveFilmInputs,
  resolveFilmPropsInNode,
  remotionOptions,
  selectBundle,
  stageHanziChars,
  validateBeatRanges,
  scanSourceHygiene,
  selectionIdentity,
  verifySelection,
  withBrowser,
} from './remotion-host.mjs';

function fmtSrtTime(boundary, fps) {
  const ms = Math.round(boundary * 1000 / fps);
  const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
  const m = String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
  const rem = String(ms % 1000).padStart(3, '0');
  return `${h}:${m}:${s},${rem}`;
}

export function writeSrt(timeline, outPath, {bilingual = false} = {}) {
  if (timeline.fps !== 30) throw new Error('SRT requires a 30 fps timeline');
  const blocks = [];
  let n = 1;
  for (const s of timeline.sentences) {
    for (const sub of s.subs) {
      const text = bilingual && sub.secondaryText ? sub.text + '\n' + sub.secondaryText : sub.text;
      blocks.push(
        `${n++}\n${fmtSrtTime(sub.from - 1, timeline.fps)} --> ${fmtSrtTime(sub.to, timeline.fps)}\n${text}\n`
      );
    }
  }
  fs.writeFileSync(outPath, blocks.join('\n'));
}

function checkRenderSpeed(elapsedMs, frames) {
  const msPerFrame = elapsedMs / frames;
  if (!Number.isFinite(msPerFrame) || frames <= 0)
    throw new Error(`Invalid render speed measurement (${msPerFrame} ms/frame)`);
  const speedWarning =
    msPerFrame > 400
      ? `Render speed ${msPerFrame.toFixed(1)} ms/frame exceeded 400 ms/frame advisory budget`
      : null;
  return {msPerFrame, speedWarning};
}

export async function runRender(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--no-subtitles') args.noSubtitles = true;
    else if (k === '--approved') args.approved = true;
    else if (k === '--film') args.film = argumentValue(argv, i++);
    else if (k === '--beats') args.beats = argumentValue(argv, i++).split(',').map((id) => id.trim());
    else throw new Error(`Unknown flag for render: ${k}`);
  }
  return withRunStage(args.film, 'render', (ctx) => renderFilm(ctx, args));
}

export function incrementalPlan(runDir, base, timeline, beatIds) {
  const beats = validateBeatRanges(timeline);
  const requested = new Set(beatIds);
  const ids = new Set(beats.map(({id}) => id));
  for (const id of requested) if (!ids.has(id)) throw new Error(`Unknown --beats id: ${id || '(empty)'}`);
  const metaFile = path.join(runDir, 'render.meta.json');
  if (!fs.existsSync(metaFile)) throw new Error('--beats requires a previous render generation; run a2v render first');
  const meta = readJson(metaFile);
  if (!meta.generation || !meta.digests?.files) throw new Error('--beats requires a previous render generation');
  const archive = generationDir(runDir, meta.generation);
  const mp4 = path.join(archive, base + '.mp4');
  const timelinePath = path.join(archive, 'timeline.json');
  if (!isDeepStrictEqual(readJson(path.join(archive, 'render.meta.json')), meta))
    throw new Error('Incremental base metadata differs from the archived generation');
  for (const file of [mp4, timelinePath]) {
    if (fileDigest(file) !== meta.digests.files[path.basename(file)])
      throw new Error(`Incremental base digest mismatch: ${file}`);
  }
  const oldTimeline = readJson(timelinePath);
  const oldBeats = new Map(validateBeatRanges(oldTimeline).map((beat) => [beat.id, beat]));
  const segments = beats.map((beat) => {
    const old = oldBeats.get(beat.id);
    const frames = beat.to - beat.from + 1;
    const reuse = !requested.has(beat.id) && old && old.to - old.from + 1 === frames;
    return {id: beat.id, from: beat.from, to: beat.to, frames, reuse: reuse ? old : null};
  });
  return {baseGeneration: meta.generation, baseProps: meta.renderProps, mp4, segments};
}

export function probeVideoFrames(file) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames',
    '-show_entries', 'stream=nb_read_frames', '-of', 'json', file], {encoding: 'utf8'});
  const frames = Number(JSON.parse(out).streams?.[0]?.nb_read_frames);
  if (!Number.isInteger(frames) || frames <= 0) throw new Error(`Invalid video frame count: ${file}`);
  return frames;
}

export function videoPacketFramehash(file) {
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-map', '0:v:0', '-c:v', 'copy', '-f', 'framehash', '-hash', 'sha256', '-'],
    {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024}
  );
  const packets = raw.split('\n').filter((line) => line.trim() && !line.startsWith('#'));
  if (packets.length === 0) throw new Error(`No video packets found in framehash for ${file}`);
  return {raw, packetCount: packets.length};
}

export function probeVideoPackets(file) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'json', file],
    {encoding: 'utf8'}
  );
  const packets = Number(JSON.parse(out).streams?.[0]?.nb_read_packets);
  if (!Number.isInteger(packets) || packets <= 0) throw new Error(`Invalid video packet count: ${file}`);
  return packets;
}

export function muxScore(
  videoInput,
  mix,
  {outputLocation: file, colorSpace = 'bt709', applyBitstreamColorTags = true, countPacketsOnly = false},
  timeline
) {
  // Remotion's frame stitcher can leave H.264 VUI color fields unspecified unless tagged in the bitstream.
  const tags =
    colorSpace === 'bt709'
      ? [
          ...(applyBitstreamColorTags
            ? ['-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1']
            : []),
          '-color_primaries',
          'bt709',
          '-color_trc',
          'bt709',
          '-colorspace',
          'bt709',
        ]
      : [];
  ffmpegLog([
    '-y',
    ...videoInput,
    '-i',
    mix,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'copy',
    ...tags,
    '-video_track_timescale',
    '90000',
    '-movie_timescale',
    '90000',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    file,
  ]);
  const frames = countPacketsOnly ? probeVideoPackets(file) : probeVideoFrames(file);
  if (frames !== timeline.totalFrames) throw new Error(`Muxed frame count ${frames} != ${timeline.totalFrames}`);
  const {streams} = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'stream=codec_type,start_pts,duration_ts,time_base,color_space,color_primaries,color_transfer',
        '-of',
        'json',
        file,
      ],
      {encoding: 'utf8'}
    )
  );
  for (const kind of ['video', 'audio']) {
    const stream = streams.find((s) => s.codec_type === kind);
    const [n, d] = (stream?.time_base ?? '').split('/').map(Number);
    if (stream?.start_pts !== 0 || stream.duration_ts * n * timeline.fps !== frames * d)
      throw new Error(`Muxed ${kind} does not span exactly ${frames} frames from timestamp zero`);
    if (
      kind === 'video' &&
      colorSpace === 'bt709' &&
      [stream.color_space, stream.color_primaries, stream.color_transfer].some((value) => value !== colorSpace)
    )
      throw new Error('Missing BT.709 color information in muxed video');
  }
}

function beatKeyframes(timeline) {
  const starts = timeline.beats?.slice(1).map(({from}) => ((from - 1) / timeline.fps).toFixed(9));
  if (!starts?.length) return;
  return ({args}) => {
    // Remotion can encode in either pass. Only the encoder can close the GOP at each beat.
    if (!args.includes('libx264')) return args;
    return [...args.slice(0, -1), '-force_key_frames', starts.join(','), '-forced-idr', '1', args.at(-1)];
  };
}

function copyBoundaries(file, fps) {
  const {packets} = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'packet=pts_time,flags', '-of', 'json', file], {encoding: 'utf8', maxBuffer: 16 * 1024 * 1024}));
  const cuts = new Set([packets.length]);
  for (const packet of packets) {
    if (packet.flags.includes('K')) cuts.add(Math.round(Number(packet.pts_time) * fps));
  }
  return cuts;
}

async function renderIncremental(plan, selected, mediaOptions, stage, mix, timeline) {
  const segmentsDir = fs.mkdtempSync(path.join(stage, '.segments-'));
  const rerenderedBeats = [], reusedBeats = [];
  let renderedFrames = 0, reusedFrames = 0;
  const concat = [];
  const reencodedBeats = [];
  const micros = (frame) => Math.round(frame * 1e6 / timeline.fps);
  try {
    const cuts = plan.segments.some((s) => s.reuse) && copyBoundaries(plan.mp4, timeline.fps);
    for (const [i, segment] of plan.segments.entries()) {
      const name = `beat-${i}.mp4`;
      const output = path.join(segmentsDir, name);
      if (segment.reuse) {
        const {from, to} = segment.reuse;
        // Earlier renders can have inter-frame dependencies across either end of a beat.
        const copy = cuts.has(from - 1) && cuts.has(to);
        const codec = copy ? ['-c:v', 'copy'] : ['-c:v', 'libx264', '-crf', '16'];
        if (!copy) reencodedBeats.push(segment.id);
        ffmpegLog(['-y', '-ss', ((from - 1) / timeline.fps).toFixed(9), '-i', plan.mp4, '-map', '0:v:0',
          '-frames:v', String(segment.frames), ...codec, '-video_track_timescale', '90000', '-movie_timescale', '90000', output]);
        reusedFrames += segment.frames;
        reusedBeats.push(segment.id);
      } else {
        const rendered = path.join(segmentsDir, `render-${i}.mp4`);
        await selected.renderer.renderMedia({
          ...mediaOptions, frameRange: [segment.from - 1, segment.to - 1], muted: true, outputLocation: rendered,
        });
        // The concat demuxer requires matching stream time bases across input files.
        ffmpegLog(['-y', '-i', rendered, '-map', '0:v:0', '-c:v', 'copy', '-video_track_timescale', '90000', output]);
        renderedFrames += segment.frames;
        rerenderedBeats.push(segment.id);
      }
      // The concat demuxer counts microseconds. Round absolute boundaries so errors cannot accumulate.
      concat.push(`file '${name}'\nduration ${micros(segment.to) - micros(segment.from - 1)}us`);
    }
    const list = path.join(segmentsDir, 'concat.txt');
    fs.writeFileSync(list, concat.join('\n') + '\n');
    muxScore(['-f', 'concat', '-safe', '1', '-i', list], mix, mediaOptions, timeline);
    return {baseGeneration: plan.baseGeneration, rerenderedBeats, reusedBeats, renderedFrames, reusedFrames,
      totalFrames: timeline.totalFrames, ...(reencodedBeats.length && {reencodedBeats})};
  } finally {
    fs.rmSync(segmentsDir, {recursive: true, force: true});
  }
}

export async function renderFilm({film, runDir, owner, setPhase}, args = {}) {
  assertOwner(owner, runDir);
  assertStoryboardApproved(film, runDir, {approved: args.approved});
  if (film.engine === 'blender') throw new Error('This render command requires a Blender render implementation for --engine blender');
  const {aspect, width, height} = getAspectSpec(film.aspect);
  const {entryPath, filmDir, script, timeline} = resolveFilmInputs(film, runDir);
  const contract = filmContractFromConfig(film, getStyleMeta(film.style));
  const base = `${film.slug}-${film.style}`;
  const plan = args.beats ? incrementalPlan(runDir, base, timeline, args.beats) : null;
  const subtitleMode = args.noSubtitles ? 'none' : (plan?.baseProps?.subtitleMode ?? contract.subtitleMode);
  const noSubtitles = subtitleMode === 'none';
  const baseSubtitleMode = plan?.baseProps?.subtitleMode ?? (plan?.baseProps?.noSubtitles ? 'none' : 'band');
  if (plan?.segments.some(({reuse}) => reuse) &&
      ((plan.baseProps?.aspect ?? '16:9') !== aspect || baseSubtitleMode !== subtitleMode))
    throw new Error('Cannot reuse beat video after changing aspect or subtitles; render all beats');
  const browserOptions = remotionOptions(film.style);

  const hygieneIssues = scanSourceHygiene(filmDir);
  if (hygieneIssues.length > 0) {
    throw new Error(
      `Render refused due to source hygiene violations in ${film.filmDir}:\n- ${hygieneIssues.join('\n- ')}`
    );
  }

  const generation = randomUUID();
  const archive = generationDir(runDir, generation);
  const snapshot = path.join(runDir, 'film-src');
  disjoint(filmDir, snapshot);
  const stage = fs.mkdtempSync(path.join(runDir, '.render-'));
  let pubDir;
  let finalBundle;
  try {
    copyDirRecursive(filmDir, path.join(stage, 'film-src'));
    for (const name of ['film.json', 'timeline.json', 'script.json', 'audio_narration.wav']) {
      fs.copyFileSync(checkedPath(path.join(runDir, name)), path.join(stage, name), fs.constants.COPYFILE_FICLONE);
    }
    const publicFiles = createTempPublicDir(runDir, 'render', timeline.totalFrames / timeline.fps + 1, {
      withAssets: true,
      hanziChars: [],
    });
    pubDir = publicFiles.pubDir;
    const renderProps = {
      style: film.style,
      slug: film.slug,
      script,
      timeline,
      audioSrc: 'audio.wav',
      noSubtitles,
      subtitleMode,
      contract: {...contract, subtitleMode},
      aspect,
      assetsManifest: publicFiles.assetsManifest,
    };
    if (plan && film.style === 'studio-host' && (!isDeepStrictEqual(plan.baseProps, renderProps) ||
        treeDigest(filmDir) !== treeDigest(path.join(generationDir(runDir, plan.baseGeneration), 'film-src')))) {
      for (const segment of plan.segments) segment.reuse = null;
    }
    const sourceArchive = path.join(stage, 'source');
    const nodeResolved = await resolveFilmPropsInNode({film, filmDir, inputProps: renderProps});
    if (nodeResolved?.missingResolver) {
      throw new Error(
        `Film ${nodeResolved.filmFileRel} must export resolveProps (from defineFilm) or Scene + buildManifest`
      );
    }

    let wavPath;
    if (nodeResolved) {
      stageHanziChars(pubDir, Object.keys(nodeResolved.props.hanziData ?? {}));
      const preSelection = selectionIdentity(nodeResolved);
      const {events, texts, holds = []} = preSelection.manifest;
      const eventsPath = path.join(stage, 'events.json');
      writeJson(eventsPath, events);
      writeJson(path.join(stage, 'texts.json'), texts);
      writeJson(path.join(stage, 'holds.json'), holds);
      ({wavPath} = runMusicStage({film, runDir, owner, workDir: stage, inputDir: stage, eventsPath}));
      fs.copyFileSync(wavPath, checkedPath(path.join(pubDir, 'audio.wav')), fs.constants.COPYFILE_FICLONE);
    } else {
      copyDirRecursive(path.join(TEMPLATE_DIR, 'node_modules/hanzi-writer-data'), path.join(pubDir, 'hanzi'));
    }

    const bundled = await bundleFilm({entryPath, pubDir, sourceArchive});
    finalBundle = bundled.serveUrl;
    const mp4 = base + '.mp4',
      srt = base + '.srt';

    const {selection, elapsed, incremental} = await withBrowser(
      bundled.renderer,
      bundled.browserExecutable,
      browserOptions.chromiumOptions,
      async (browser) => {
        let selIdentity;
        let selected;
        if (nodeResolved) {
          selected = await selectBundle(finalBundle, renderProps, browserOptions.chromiumOptions, {
            puppeteerInstance: browser,
            renderer: bundled.renderer,
            browserExecutable: bundled.browserExecutable,
          });
          setPhase('render-selection');
          verifySelection(
            selectionIdentity({
              ...selected.composition,
              durationInFrames: nodeResolved.durationInFrames,
              fps: nodeResolved.fps,
              width: nodeResolved.width,
              height: nodeResolved.height,
              props: nodeResolved.props,
            }),
            selected.composition
          );
          selIdentity = selectionIdentity(selected.composition);
        } else {
          const first = await selectBundle(finalBundle, renderProps, browserOptions.chromiumOptions, {
            puppeteerInstance: browser,
            renderer: bundled.renderer,
            browserExecutable: bundled.browserExecutable,
          });
          selIdentity = selectionIdentity(first.composition);
          const {events: evs, texts: txts, holds = []} = selIdentity.manifest;
          const eventsPath = path.join(stage, 'events.json');
          writeJson(eventsPath, evs);
          writeJson(path.join(stage, 'texts.json'), txts);
          writeJson(path.join(stage, 'holds.json'), holds);
          ({wavPath} = runMusicStage({film, runDir, owner, workDir: stage, inputDir: stage, eventsPath}));
          fs.copyFileSync(wavPath, checkedPath(path.join(pubDir, 'audio.wav')), fs.constants.COPYFILE_FICLONE);
          fs.copyFileSync(wavPath, checkedPath(path.join(finalBundle, 'public/audio.wav')), fs.constants.COPYFILE_FICLONE);
          if (first.composition.props?.hanziData && typeof first.composition.props.hanziData === 'object') {
            pruneBundleHanzi(finalBundle, first.composition.props.hanziData);
          }
          setPhase('render-selection');
          selected = await selectBundle(finalBundle, renderProps, browserOptions.chromiumOptions, {
            puppeteerInstance: browser,
            renderer: bundled.renderer,
            browserExecutable: bundled.browserExecutable,
          });
          verifySelection(selIdentity, selected.composition);
        }

        if (treeDigest(filmDir) !== treeDigest(path.join(stage, 'film-src')))
          throw new Error('Film source changed during render setup');
        if (selIdentity.durationInFrames !== timeline.totalFrames || selIdentity.fps !== timeline.fps)
          throw new Error('Composition disagrees with timeline');
        if (selIdentity.width !== width || selIdentity.height !== height)
          throw new Error(`Composition resolution ${selIdentity.width}x${selIdentity.height} disagrees with aspect ${aspect}`);

        setPhase('render-encode');
        const start = performance.now();
        const losslessFrames = film.style === 'particle-echo' || film.style === 'studio-host';
        const mediaOptions = {
          ...browserOptions,
          colorSpace: 'bt709',
          // Protect high-contrast particles, captions and captured UI from JPEG artifacts.
          ...(losslessFrames ? {imageFormat: 'png', crf: 14} : {}),
          composition: selected.composition,
          serveUrl: finalBundle,
          inputProps: renderProps,
          codec: 'h264',
          audioCodec: 'aac',
          outputLocation: path.join(stage, mp4),
          browserExecutable: selected.browserExecutable,
          ...(browser ? {puppeteerInstance: browser} : {}),
          logLevel: 'warn',
        };
        let inc;
        if (plan) {
          inc = await renderIncremental(plan, selected, mediaOptions, stage, wavPath, timeline);
        } else {
          // Remotion's intermediate AAC mux adds two silent priming packets.
          const video = path.join(stage, 'picture.mp4');
          await selected.renderer.renderMedia({
            ...mediaOptions,
            ffmpegOverride: beatKeyframes(timeline),
            muted: true,
            outputLocation: video,
          });
          muxScore(['-i', video], wavPath, mediaOptions, timeline);
          fs.unlinkSync(video);
        }
        return {selection: selIdentity, elapsed: performance.now() - start, incremental: inc};
      }
    );
    const {events, texts} = selection.manifest;
    setPhase('render-speed');
    const {msPerFrame, speedWarning} = checkRenderSpeed(elapsed, timeline.totalFrames);
    if (speedWarning) console.warn(`[render WARN] ${speedWarning}`);
    setPhase('render-publication');
    writeSrt(timeline, path.join(stage, srt));
    const bilingual = timeline.sentences.some(s => s.subs.some(sub => sub.secondaryText));
    const sidecar = base + '.bilingual.srt';
    if (bilingual) writeSrt(timeline, path.join(stage, sidecar), {bilingual: true});
    fs.renameSync(finalBundle, path.join(stage, 'bundle'));
    finalBundle = null;
    const deps = path.join(sourceArchive, 'template');
    fs.mkdirSync(deps, {recursive: true});
    fs.copyFileSync(path.join(TEMPLATE_DIR, 'package-lock.json'), path.join(deps, 'package-lock.json'));
    const meta = {
      generation,
      ...(incremental && {incremental}),
      ...(speedWarning && {speedWarning}),
      slug: film.slug,
      style: film.style,
      renderProps,
      selection,
      noSubtitles,
      frames: timeline.totalFrames,
      fps: timeline.fps,
      renderSec: elapsed / 1000,
      msPerFrame,
      mp4Path: path.join(runDir, mp4),
      srtPath: path.join(runDir, srt),
      ...(bilingual && {bilingualSrtPath: path.join(runDir, sidecar)}),
      eventCount: events.length,
      textBlockCount: texts.length,
      digests: renderDigests(stage, stage, film),
    };
    const outputs = [
      mp4,
      srt,
      ...(bilingual ? [sidecar] : []),
      'audio_mix.wav',
      'audio_raw_mix.wav',
      'audio_foley.wav',
      'foley.meta.json',
      'mix.meta.json',
      'events.json',
      'texts.json',
      'holds.json',
    ];
    for (const name of outputs) checkedPath(path.join(runDir, name));
    writeJson(path.join(stage, 'render.meta.json'), meta);
    fs.mkdirSync(path.dirname(archive), {recursive: true});
    fs.renameSync(stage, archive);
    // Archive bytes stay immutable even if an editor changes a current file in place.
    fs.mkdirSync(stage);
    for (const name of outputs) {
      fs.copyFileSync(path.join(archive, name), path.join(stage, name), fs.constants.COPYFILE_FICLONE);
      fs.renameSync(path.join(stage, name), path.join(runDir, name));
    }
    const previous = path.join(runDir, 'render.meta.json');
    const priorSidecar = path.join(runDir, sidecar);
    if (!bilingual && fs.existsSync(priorSidecar) && fs.existsSync(previous) &&
        readJson(previous).digests?.files?.[sidecar] === fileDigest(priorSidecar))
      fs.rmSync(checkedPath(priorSidecar));
    copyDirRecursive(path.join(archive, 'film-src'), snapshot);
    writeJson(path.join(runDir, 'render.meta.json'), meta);
    console.log(
      `[render] ${meta.mp4Path} generation=${generation} (${msPerFrame.toFixed(1)} ms/frame)${speedWarning ? ' [SLOW WARN]' : ''}`
    );
    return meta;
  } finally {
    for (const dir of [pubDir, finalBundle, stage])
      if (dir) fs.rmSync(dir, {recursive: true, force: true});
  }
}
