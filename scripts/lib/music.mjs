import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {BGM_DIR, MOOD_TO_BGM, REPO_ROOT, TEMPLATE_DIR, resolveFilmContext, sha256} from './catalog.mjs';

export function resolveMusicTrack(musicSpec, script, bgmDir = BGM_DIR) {
  if (!musicSpec || musicSpec.mode === 'none') {
    return {mode: 'none', path: null, key: 'none'};
  }
  if (musicSpec.mode === 'auto') {
    const mood = script?.mood || 'knowledge';
    const file = MOOD_TO_BGM[mood];
    if (!file) throw new Error(`Unknown mood for auto music: ${mood}`);
    if (file.startsWith('wx-')) throw new Error(`Unlicensed wx-* track blocked in auto mode: ${file}`);
    const abs = path.join(bgmDir, file);
    if (!fs.existsSync(abs)) throw new Error(`Auto BGM file missing: ${abs}`);
    return {mode: 'auto', mood, path: abs, key: `auto-${mood}`};
  }
  if (musicSpec.mode === 'file') {
    const abs = path.resolve(musicSpec.path);
    if (!fs.existsSync(abs)) throw new Error(`Music file not found: ${abs}`);
    return {mode: 'file', path: abs, key: `file-${sha256(abs).slice(0, 8)}`};
  }
  throw new Error(`Invalid music mode: ${musicSpec.mode}`);
}

function twoPassLoudnorm(inputWav, outputWav) {
  const pass1Cmd = `ffmpeg -hide_banner -y -i "${inputWav}" -af "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json" -f null - 2>&1`;
  const log = execFileSync('sh', ['-c', pass1Cmd], {encoding: 'utf8'});
  const jsonMatch = log.match(/\{[\s\S]*"input_i"[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(`loudnorm pass-1 failed to produce measurement JSON:\n${log.slice(-500)}`);
  }
  const m = JSON.parse(jsonMatch[0]);
  const lnFilter = [
    `loudnorm=I=-16:TP=-1.5:LRA=11`,
    `measured_I=${m.input_i}`,
    `measured_TP=${m.input_tp}`,
    `measured_LRA=${m.input_lra}`,
    `measured_thresh=${m.input_thresh}`,
    `offset=${m.target_offset}`,
    `linear=true`,
    `print_format=json`,
  ].join(':');

  const pass2Log = execFileSync(
    'sh',
    ['-c', `ffmpeg -hide_banner -y -i "${inputWav}" -af "${lnFilter}" -ar 48000 -ac 2 "${outputWav}" 2>&1`],
    {encoding: 'utf8'}
  );
  const pass2Match = pass2Log.match(/\{[\s\S]*"output_i"[\s\S]*\}/);
  const measuredOut = pass2Match ? JSON.parse(pass2Match[0]) : null;
  return {
    lufs: measuredOut ? Number(measuredOut.output_i) : null,
    truePeak: measuredOut ? Number(measuredOut.output_tp) : null,
  };
}

export function runMusicStage({film, runDir, eventsPath}) {
  const script = JSON.parse(fs.readFileSync(path.join(runDir, 'script.json'), 'utf8'));
  const timeline = JSON.parse(fs.readFileSync(path.join(runDir, 'timeline.json'), 'utf8'));
  const narWav = path.join(runDir, 'audio_narration.wav');
  if (!fs.existsSync(narWav)) throw new Error(`Missing narration audio: ${narWav}`);

  const durNum = timeline.totalFrames / (timeline.fps || 30);
  const dur = durNum.toFixed(3);
  const evFile = eventsPath || path.join(runDir, 'events.json');
  const events = fs.existsSync(evFile) ? JSON.parse(fs.readFileSync(evFile, 'utf8')) : [];
  if (!fs.existsSync(evFile)) {
    fs.writeFileSync(evFile, '[]\n');
  }

  const pyBin = path.join(TEMPLATE_DIR, '.venv/bin/python');
  if (!fs.existsSync(pyBin)) throw new Error(`Missing Python venv at ${pyBin}`);
  const foleyWav = path.join(runDir, 'audio_foley.wav');
  const foleyMetaPath = path.join(runDir, 'foley.meta.json');
  execFileSync(
    pyBin,
    [
      path.join(REPO_ROOT, 'scripts/foley.py'),
      '--events',
      evFile,
      '--duration',
      dur,
      '--style',
      film.style,
      '--out',
      foleyWav,
      '--meta',
      foleyMetaPath,
    ],
    {stdio: 'inherit'}
  );
  const foleyMeta = JSON.parse(fs.readFileSync(foleyMetaPath, 'utf8'));

  const musicSpec = resolveMusicTrack(film.music, script);
  const rawMixWav = path.join(runDir, 'audio_raw_mix.wav');
  const finalMixWav = path.join(runDir, 'audio_mix.wav');

  if (musicSpec.mode === 'none') {
    const filter = [
      `[0:a]aresample=48000,pan=stereo|c0=c0|c1=c1[nar]`,
      `[1:a]aresample=48000,volume=0.85[fol]`,
      `[nar][fol]amix=inputs=2:duration=first:normalize=0[out]`,
    ].join(';');
    execFileSync(
      'ffmpeg',
      ['-y', '-i', narWav, '-i', foleyWav, '-filter_complex', filter, '-map', '[out]', '-t', dur, '-ar', '48000', '-ac', '2', rawMixWav],
      {stdio: 'pipe'}
    );
  } else {
    const fadeOutStart = Math.max(0.5, durNum - 2.5).toFixed(3);
    const filter = [
      `[0:a]aresample=48000,pan=stereo|c0=c0|c1=c1[nar_raw]`,
      `[nar_raw]asplit=2[nar][nar_sc]`,
      `[1:a]aresample=48000,volume=0.85[fol]`,
      `[2:a]aresample=48000,atrim=0:${dur},asetpts=PTS-STARTPTS,volume=-19dB,afade=t=in:st=0:d=1.5,afade=t=out:st=${fadeOutStart}:d=2.5[bgm_base]`,
      `[bgm_base][nar_sc]sidechaincompress=threshold=0.015:ratio=3:attack=50:release=1400[bgm_duck]`,
      `[nar][fol][bgm_duck]amix=inputs=3:duration=first:normalize=0[out]`,
    ].join(';');
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        narWav,
        '-i',
        foleyWav,
        '-stream_loop',
        '-1',
        '-i',
        musicSpec.path,
        '-filter_complex',
        filter,
        '-map',
        '[out]',
        '-t',
        dur,
        '-ar',
        '48000',
        '-ac',
        '2',
        rawMixWav,
      ],
      {stdio: 'pipe'}
    );
  }

  const norm = twoPassLoudnorm(rawMixWav, finalMixWav);
  const mixMeta = {
    musicSpec,
    manifestEventCount: events.length,
    foleyEventCount: foleyMeta.renderedEvents,
    foleySha256: foleyMeta.sha256,
    lufs: norm.lufs,
    truePeak: norm.truePeak,
  };
  fs.writeFileSync(path.join(runDir, 'mix.meta.json'), JSON.stringify(mixMeta, null, 2) + '\n');
  console.log(
    `[music] mode=${musicSpec.mode} events=${foleyMeta.renderedEvents}/${events.length} lufs=${norm.lufs} tp=${norm.truePeak} -> ${finalMixWav}`
  );
  return {wavPath: finalMixWav, mixMeta};
}

export function runMusic(argv) {
  let filmArg;
  let eventsArg;
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--film') filmArg = argv[++i];
    else if (k === '--events') eventsArg = argv[++i];
    else throw new Error(`Unknown flag for music: ${k}`);
  }
  const {film, runDir} = resolveFilmContext(filmArg);
  return runMusicStage({film, runDir, eventsPath: eventsArg ? path.resolve(eventsArg) : undefined});
}
