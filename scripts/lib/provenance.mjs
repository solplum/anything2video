import fs from 'node:fs';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {checkedPath, component, fileDigest, readJson, treeDigest} from './files.mjs';

export function generationDir(runDir, generation) {
  return checkedPath(path.join(runDir, '.generations', component(generation, 'generation')));
}

export function renderDigests(runDir, archive, film) {
  const base = component(film.slug, 'slug') + '-' + component(film.style, 'style');
  const files = [
    'film.json',
    'script.json',
    'timeline.json',
    'audio_narration.wav',
    'audio_mix.wav',
    base + '.mp4',
    base + '.srt',
    'events.json',
    'texts.json',
    'holds.json',
    'mix.meta.json',
  ];
  return {
    files: Object.fromEntries(files.map((name) => [name, fileDigest(path.join(runDir, name))])),
    filmSource: treeDigest(path.join(runDir, 'film-src')),
    dependencyLock: fileDigest(path.join(archive, 'source/template/package-lock.json')),
    sources: treeDigest(path.join(archive, 'source')),
    bundle: treeDigest(path.join(archive, 'bundle')),
  };
}

export function verifyProvenance(runDir, film, report) {
  const meta = readJson(path.join(runDir, 'render.meta.json'));
  if (!meta.generation || !meta.digests || !meta.renderProps)
    throw new Error('Render generation required for certification');
  const archive = generationDir(runDir, meta.generation);
  if (!isDeepStrictEqual(meta, readJson(path.join(archive, 'render.meta.json'))))
    throw new Error('Render metadata differs from archived generation');
  const actual = renderDigests(runDir, archive, film);
  for (const key of Object.keys(actual.files)) {
    if (actual.files[key] !== meta.digests.files?.[key]) throw new Error(`Artifact digest mismatch: ${key}`);
  }
  if (fileDigest(path.join(archive, 'bundle/public/audio.wav')) !== actual.files['audio_mix.wav'])
    throw new Error('Replay audio differs from final mix');
  if (!isDeepStrictEqual(actual, meta.digests)) throw new Error('Render source or bundle digest mismatch');
  if (
    report &&
    (report.generation !== meta.generation ||
      !isDeepStrictEqual(report.digests, actual) ||
      report.renderDigest !== fileDigest(path.join(runDir, 'render.meta.json')))
  )
    throw new Error('Report provenance mismatch');
  if (report) {
    for (const name of ['poster.jpg', 'contact.jpg', 'richness_strip.jpg']) {
      if (fileDigest(path.join(runDir, name)) !== report.images?.[name])
        throw new Error(`QA image digest mismatch: ${name}`);
    }
  }
  return {meta, archive};
}

export function indexStatus(runDir, film, report) {
  if (report?.passed !== true) return 'FAIL';
  try {
    const base = component(film.slug, 'slug') + '-' + component(film.style, 'style');
    const deliverables = ['poster.jpg', 'contact.jpg', 'treatment.md', 'script.md', base + '.mp4', base + '.srt'];
    if (
      deliverables.some((name) => !fs.statSync(checkedPath(path.join(runDir, name)), {throwIfNoEntry: false})?.isFile())
    )
      return 'STALE';
    const metaFile = path.join(runDir, 'render.meta.json');
    const meta = fs.existsSync(metaFile) && readJson(metaFile);
    const fields = ['generation', 'digests', 'renderDigest', 'renderProps'];
    const modern = [report, report.render, meta].some((x) => x && fields.some((k) => Object.hasOwn(x, k)));
    if (!modern && !fs.existsSync(path.join(runDir, '.generations'))) return 'LEGACY BASELINE';
    const {archive} = verifyProvenance(runDir, film, report);
    if (!isDeepStrictEqual(report, readJson(path.join(archive, 'report.json')))) return 'STALE';
    return 'PASS';
  } catch {
    return 'STALE';
  }
}
