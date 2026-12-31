import fs from 'node:fs';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {withReplay} from './studio/replay.mjs';
import {checkedPath, component, fileDigest, readJson, treeDigest} from './files.mjs';

export function generationDir(runDir, generation) {
  return checkedPath(path.join(runDir, '.generations', component(generation, 'generation')));
}

export function renderDigests(runDir, archive, film) {
  return withReplay(archive, film, null, (bundle) => digestsForBundle(runDir, archive, film, bundle));
}

function digestsForBundle(runDir, archive, film, bundle) {
  const base = component(film.slug, 'slug') + '-' + component(film.style, 'style');
  const files = [
    'film.json',
    'script.json',
    'timeline.json',
    'audio_narration.wav',
    'audio_mix.wav',
    base + '.mp4',
    base + '.srt',
    ...(fs.existsSync(path.join(archive, base + '.bilingual.srt')) ? [base + '.bilingual.srt'] : []),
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
    bundle: treeDigest(bundle),
  };
}

function verifyReportIdentity(dir, meta, report) {
  if (
    report.generation !== meta.generation ||
    !isDeepStrictEqual(report.digests, meta.digests) ||
    report.renderDigest !== fileDigest(path.join(dir, 'render.meta.json'))
  )
    throw new Error('Report provenance mismatch');
}

// Both releases speak Remotion bundle protocol 11. A lock change still requires
// a previously certified generation and an exact replay of its original PNGs.
const ORIGINAL_LOCK = 'c814471bd6fb5f9a0f91c6c258d89b68ff034cf5c3d5f74a8d1b15f57faea9aa';
const PATCHED_LOCK = 'cf57424d1c0a7611e0fd8c70c62f12e03821251efb221cf46f208027c5224074';

export function replayReference(archive, meta, runtimeLock) {
  if (runtimeLock === meta.digests.dependencyLock) return null;
  if (meta.digests.dependencyLock !== ORIGINAL_LOCK || runtimeLock !== PATCHED_LOCK)
    throw new Error('Replay dependency lock differs from the render generation');

  const reportFile = path.join(archive, 'report.json');
  if (!fs.existsSync(reportFile)) throw new Error('Cross-lock replay requires a previously certified generation (missing report.json)');
  const report = readJson(reportFile);
  verifyReportIdentity(archive, meta, report);
  if (report.passed !== true || report.determinism?.passed !== true || !report.determinism.hashes)
    throw new Error('Cross-lock replay requires a previously certified generation');
  return report.determinism;
}

export function verifyReplayFrames(reference, replay) {
  if (!isDeepStrictEqual(reference.frames, replay.frames) || !isDeepStrictEqual(reference.hashes, replay.hashes))
    throw new Error('Replay frame hashes differ from the certified generation');
}

export function verifyProvenance(runDir, film, report, workspace) {
  const meta = readJson(path.join(runDir, 'render.meta.json'));
  if (!meta.generation || !meta.digests || !meta.renderProps)
    throw new Error('Render generation required for certification');
  const archive = generationDir(runDir, meta.generation);
  if (!isDeepStrictEqual(meta, readJson(path.join(archive, 'render.meta.json'))))
    throw new Error('Render metadata differs from archived generation');
  return withReplay(archive, film, workspace, (bundle) => {
    verifyArtifacts(runDir, archive, film, report, meta, bundle);
    return workspace ? {meta, archive, bundle} : {meta, archive};
  });
}

function verifyArtifacts(runDir, archive, film, report, meta, bundle) {
  const actual = digestsForBundle(runDir, archive, film, bundle);
  for (const key of Object.keys(actual.files)) {
    if (actual.files[key] !== meta.digests.files?.[key]) throw new Error(`Artifact digest mismatch: ${key}`);
  }
  if (fileDigest(path.join(bundle, 'public/audio.wav')) !== actual.files['audio_mix.wav'])
    throw new Error('Replay audio differs from final mix');
  if (!isDeepStrictEqual(actual, meta.digests)) throw new Error('Render source or bundle digest mismatch');
  if (report) {
    verifyReportIdentity(runDir, meta, report);
    for (const name of ['poster.jpg', 'contact.jpg', 'richness_strip.jpg']) {
      if (fileDigest(path.join(runDir, name)) !== report.images?.[name])
        throw new Error(`QA image digest mismatch: ${name}`);
    }
  }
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
