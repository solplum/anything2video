import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import os from 'node:os';
import path from 'node:path';
import {getStyleMeta, loadCatalog, REPO_ROOT, resolveFilmContext, TEMPLATE_DIR} from './catalog.mjs';
import {
  NARRATION_MODES,
  SCORE_MODES,
  SUBTITLE_MODES,
  filmContractFromConfig,
  normalizeStyleContract,
} from './contract.mjs';
import {loadValidatedScript, VISUAL_DURATION_SECONDS} from './check-script.mjs';
import {actionDirections, auditActions} from './action-audit.mjs';
import {checkReadability, isStylisticReadabilityViolation, measureMotion, MOTION_ACTIVE_RATIO, MOTION_BLANK_STD, MOTION_BLOCK_EPS, MOTION_DEAD_RUN_FRAMES, MOTION_LAG_FRAMES, MOTION_MAX_HOLD_FRAMES, MOTION_MAX_HOLDS, validateEvents, validateHolds} from './check.mjs';
import {argumentValue} from './init.mjs';
import {loadAssetsManifest} from './assets.mjs';
import {bundleAndSelect, createTempPublicDir, loadTemplateModule, remotionOptions, resolveFilmPropsInNode, scanSourceHygiene, validateBeatRanges} from './remotion-host.mjs';
import {buildAllStyleSchemas, buildStyleSchema} from './style-schema.mjs';

const templateRequire = createRequire(path.join(TEMPLATE_DIR, 'package.json'));

export function extractFoleyTypesFromPy() {
  const src = fs.readFileSync(path.join(REPO_ROOT, 'scripts/foley.py'), 'utf8');
  const durBlock = src.split('_STYLE_DURATIONS')[1]?.split('}')[0] ?? '';
  const styleDurs = [...durBlock.matchAll(/'([a-z0-9_]+)'\s*:\s*[\d.]+/g)].map((m) => m[1]);
  const start = src.indexOf('def _synth_event');
  const end = src.indexOf('def synthesize_foley');
  const body = start >= 0 && end > start ? src.slice(start, end) : '';
  const aliases = [...body.matchAll(/\{([^}]+)\}\.get/g)].flatMap((m) =>
    [...m[1].matchAll(/'([a-z0-9_]+)'/g)].map((x) => x[1])
  );
  const eqs = [...body.matchAll(/etype\s*==\s*["']([a-z0-9_]+)["']/g)].map((m) => m[1]);
  const ins = [...body.matchAll(/etype\s+in\s+\(([^)]+)\)/g)].flatMap((m) =>
    [...m[1].matchAll(/["']([a-z0-9_]+)["']/g)].map((x) => x[1])
  );
  return [...new Set([...styleDurs, ...aliases, ...eqs, ...ins])].sort();
}

function runTypecheck() {
  execFileSync(
    process.execPath,
    [templateRequire.resolve('typescript/bin/tsc'), '--noEmit', '-p', path.join(TEMPLATE_DIR, 'tsconfig.json')],
    {cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}
  );
}

export function lintRepo() {
  const violations = [];
  for (const rel of ['template/src/styles', 'template/src/demos']) {
    const dir = path.join(REPO_ROOT, rel);
    for (const issue of scanSourceHygiene(dir)) {
      violations.push(`${rel}/${issue}`);
    }
  }
  const {VALID_FOLEY_TYPES} = loadTemplateModule('core/foleyTypes.ts');
  const pyTypes = extractFoleyTypesFromPy();
  const tsTypes = [...VALID_FOLEY_TYPES].sort();
  if (JSON.stringify(pyTypes) !== JSON.stringify(tsTypes)) {
    const pySet = new Set(pyTypes);
    const tsSet = new Set(tsTypes);
    const missingInTs = pyTypes.filter((t) => !tsSet.has(t));
    const extraInTs = tsTypes.filter((t) => !pySet.has(t));
    violations.push(`foleyTypes.ts drift vs foley.py: missing=[${missingInTs}] extra=[${extraInTs}]`);
  }
  const {VALID_STYLE_IDS} = loadTemplateModule('core/styleIds.ts');
  const catalogStyles = loadCatalog().styles;
  const catalogIds = catalogStyles.map((s) => s.id).sort();
  const tsIds = [...VALID_STYLE_IDS].sort();
  if (JSON.stringify(catalogIds) !== JSON.stringify(tsIds)) {
    violations.push(`styleIds.ts drift vs styles/catalog.json`);
  }
  const {STYLE_CONTRACTS} = loadTemplateModule('core/styleContracts.ts');
  for (const s of catalogStyles) {
    try {
      const normalized = normalizeStyleContract(s);
      const tsContract = STYLE_CONTRACTS[s.id];
      if (!tsContract) {
        violations.push(`styleContracts.ts missing entry for "${s.id}"`);
      } else if (JSON.stringify(normalized) !== JSON.stringify(tsContract)) {
        violations.push(`styleContracts.ts drift vs styles/catalog.json for "${s.id}"`);
      }
    } catch (err) {
      violations.push(`catalog contract error (${s.id}): ${err.message}`);
    }
    for (const docField of ['styleDoc', 'demoDoc']) {
      if (s[docField] !== undefined) {
        const docAbs = path.join(REPO_ROOT, String(s[docField]));
        if (!fs.existsSync(docAbs) || !fs.statSync(docAbs).isFile() || fs.statSync(docAbs).size === 0) {
          violations.push(`catalog dangling or empty ${docField} for "${s.id}": ${s[docField]}`);
        }
      }
    }
  }
  try {
    const cards = buildAllStyleSchemas();
    if (cards.length !== catalogStyles.length) {
      violations.push(`style schema count ${cards.length} != catalog count ${catalogStyles.length}`);
    }
    for (const card of cards) {
      if (!card.primaryStage || !Array.isArray(card.components) || card.components.length === 0) {
        violations.push(`style schema (${card.id}): missing primaryStage or exported components`);
      }
      if (!card.palettes || typeof card.palettes !== 'object' || Object.keys(card.palettes).length === 0) {
        violations.push(`style schema (${card.id}): missing extracted palette constants`);
      }
      if (!Array.isArray(card.topFoleyEvents) || card.topFoleyEvents.length === 0) {
        violations.push(`style schema (${card.id}): missing topFoleyEvents`);
      }
      if (typeof card.minimalExample !== 'string' || !card.minimalExample.includes(`from '../../styles/${card.id}'`)) {
        violations.push(`style schema (${card.id}): invalid minimalExample`);
      }
    }
  } catch (err) {
    violations.push(`style schema error: ${err.message}`);
  }
  return {passed: violations.length === 0, violations};
}

export async function lintFilm(filmArg, {typecheck = true, motion = false, strict = false} = {}) {
  const {film, runDir} = resolveFilmContext(filmArg);
  const violations = [];
  const warnings = [];
  const addHeuristic = (msg) => {
    if (strict) violations.push(msg);
    else warnings.push(msg);
  };

  const filmDir = path.resolve(REPO_ROOT, film.filmDir ?? `template/src/films/${film.slug}__${film.style}`);
  for (const issue of scanSourceHygiene(filmDir)) {
    violations.push(`hygiene: ${issue}`);
  }

  let script;
  try {
    ({script} = loadValidatedScript(film, runDir));
  } catch (err) {
    violations.push(`script: ${err.message}`);
  }

  if (typecheck) {
    try {
      runTypecheck();
    } catch (err) {
      const msg = (err.stdout || err.stderr || err.message || '').trim();
      violations.push(`typecheck: ${msg}`);
    }
  }

  const timelinePath = path.join(runDir, 'timeline.json');
  let timeline = null;
  if (fs.existsSync(timelinePath)) {
    try {
      timeline = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
      validateBeatRanges(timeline);
    } catch (err) {
      violations.push(`timeline: ${err.message}`);
      timeline = null;
    }
  }

  const filmFileAbs = path.resolve(REPO_ROOT, film.filmFile ?? path.join(filmDir, 'Film.tsx'));
  if (script && timeline && fs.existsSync(filmFileAbs)) {
    try {
      const contract = filmContractFromConfig(film, getStyleMeta(film.style));
      const rawAssetsManifest = loadAssetsManifest(runDir);
      const lintAssetsManifest = rawAssetsManifest.assets.length
        ? {
            ...rawAssetsManifest,
            assets: rawAssetsManifest.assets.map((asset) => ({
              ...asset,
              publicPath: asset.publicPath ?? `user-assets/${path.basename(asset.path)}`,
            })),
          }
        : rawAssetsManifest;
      const nodeRes = await resolveFilmPropsInNode({
        film,
        filmDir,
        inputProps: {
          style: film.style,
          slug: film.slug,
          script,
          timeline,
          subtitleMode: contract.subtitleMode,
          contract,
          aspect: film.aspect ?? '16:9',
          assetsManifest: lintAssetsManifest,
        },
      });
      const {VALID_FOLEY_TYPE_SET} = loadTemplateModule('core/foleyTypes.ts');
      if (!nodeRes || nodeRes.missingResolver) {
        const rel = nodeRes?.filmFileRel ?? path.relative(path.join(TEMPLATE_DIR, 'src'), filmFileAbs);
        violations.push(`film: ${rel} must export resolveProps (from defineFilm) or Scene + buildManifest`);
      } else {
        const {manifest} = nodeRes.props;
        const readRes = checkReadability(manifest.texts, 30, timeline.totalFrames, film.aspect ?? '16:9', {
          subtitleMode: contract.subtitleMode,
          narrationMode: contract.narrationMode,
        });
        if (!readRes.passed) {
          for (const v of readRes.violations) {
            if (isStylisticReadabilityViolation(v)) addHeuristic(`readability: ${v}`);
            else violations.push(`readability: ${v}`);
          }
        }
        try {
          const actions = auditActions(manifest.actions, manifest.events, timeline.totalFrames);
          for (const msg of actions.advisories) addHeuristic(msg);
          validateEvents(manifest.events, timeline.totalFrames);
          if (manifest.events.length === 0) addHeuristic('events: manifest.events must not be empty');
          for (const ev of manifest.events) {
            if (!VALID_FOLEY_TYPE_SET.has(ev.type)) {
              violations.push(`events: unsupported foley type "${ev.type}" at frame ${ev.frame}`);
            }
          }
        } catch (err) {
          violations.push(`events: ${err.message}`);
        }
        try {
          for (const w of validateHolds(manifest.holds ?? [], timeline.totalFrames, {strictLimits: strict})) {
            addHeuristic(`holds: ${w}`);
          }
        } catch (err) {
          violations.push(`holds: ${err.message}`);
        }
        if (motion) {
          const renderedMp4 = path.join(runDir, `${film.slug}-${film.style}.mp4`);
          if (fs.existsSync(renderedMp4)) {
            const mRes = measureMotion(renderedMp4, manifest.holds ?? [], film.aspect ?? '16:9', {
              subtitleMode: contract.subtitleMode,
            });
            if (!mRes.passed) {
              for (const v of mRes.violations) addHeuristic(`motion: ${v}`);
            }
          } else {
            const entryPath = path.resolve(REPO_ROOT, film.entryFile ?? path.join(filmDir, 'entry.tsx'));
            const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-lint-motion-'));
            const {pubDir, assetsManifest} = createTempPublicDir(runDir, 'lint', Math.ceil(timeline.totalFrames / 30), {withAssets: true});
            let bundled;
            try {
              const inputProps = {
                style: film.style,
                slug: film.slug,
                script,
                timeline,
                aspect: film.aspect ?? '16:9',
                subtitleMode: contract.subtitleMode,
                contract,
                audioSrc: 'audio.wav',
                assetsManifest,
              };
              bundled = await bundleAndSelect({entryPath, pubDir, inputProps, ...remotionOptions(film.style)});
              const tmpMp4 = path.join(tmpOut, 'preview.mp4');
              await bundled.renderer.renderMedia({
                composition: bundled.composition,
                serveUrl: bundled.serveUrl,
                codec: 'h264',
                scale: 0.25,
                outputLocation: tmpMp4,
                inputProps,
                browserExecutable: bundled.browserExecutable,
                chromiumOptions: bundled.chromiumOptions,
                logLevel: 'error',
              });
              const mRes = measureMotion(tmpMp4, manifest.holds ?? [], film.aspect ?? '16:9', {
                subtitleMode: contract.subtitleMode,
              });
              if (!mRes.passed) {
                for (const v of mRes.violations) addHeuristic(`motion: ${v}`);
              }
            } finally {
              if (bundled?.serveUrl) fs.rmSync(bundled.serveUrl, {recursive: true, force: true});
              fs.rmSync(pubDir, {recursive: true, force: true});
              fs.rmSync(tmpOut, {recursive: true, force: true});
            }
          }
        }
      }
    } catch (err) {
      violations.push(`manifest: ${err.message}`);
    }
  }

  return {passed: violations.length === 0, film: film.slug, style: film.style, violations, warnings};
}

export async function runLint(argv) {
  let filmArg = null;
  let repoMode = false;
  let typecheck = true;
  let motion = false;
  let strict = false;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--film') filmArg = argumentValue(argv, i++);
    else if (k === '--repo') repoMode = true;
    else if (k === '--no-typecheck') typecheck = false;
    else if (k === '--motion') motion = true;
    else if (k === '--strict') strict = true;
    else if (k === '--json') json = true;
    else throw new Error(`Unknown flag for lint: ${k}`);
  }
  if (!filmArg && !repoMode) {
    throw new Error('lint requires either --film <runDir> or --repo');
  }
  const results = [];
  if (repoMode) results.push({scope: 'repo', ...lintRepo()});
  if (filmArg) results.push({scope: 'film', ...(await lintFilm(filmArg, {typecheck, motion, strict}))});

  const violations = results.flatMap((r) => r.violations);
  const warnings = results.flatMap((r) => r.warnings ?? []);
  const passed = violations.length === 0;
  if (json) {
    console.log(JSON.stringify({passed, results, violations, warnings}, null, 2));
  } else if (passed) {
    if (warnings.length > 0) {
      console.warn(`[lint WARN] (${warnings.length} advisory):\n- ${warnings.join('\n- ')}`);
    }
    console.log(`[lint] PASS (${results.map((r) => r.scope).join('+')})`);
  } else {
    if (warnings.length > 0) {
      console.warn(`[lint WARN] (${warnings.length} advisory):\n- ${warnings.join('\n- ')}`);
    }
    console.error(`[lint] FAIL (${violations.length} violation(s)):\n- ${violations.join('\n- ')}`);
  }
  if (!passed) process.exit(1);
  return {passed, results, violations, warnings};
}

export function runSchema(argv) {
  const target = argv[0] ?? 'all';
  if (target === 'style') {
    const styleArg = argv[1];
    if (!styleArg || styleArg.startsWith('--')) {
      throw new Error('Usage: node scripts/a2v.mjs schema style <id>');
    }
    if (argv.length > 2) {
      throw new Error(`Unexpected extra argument for schema style: ${argv[2]}`);
    }
    const card = buildStyleSchema(styleArg);
    console.log(JSON.stringify(card, null, 2));
    return card;
  }
  if (argv.length > 1) {
    throw new Error(`Unexpected extra argument for schema ${target}: ${argv[1]}`);
  }
  const {VALID_FOLEY_TYPES} = loadTemplateModule('core/foleyTypes.ts');
  const catalog = loadCatalog();
  const schemas = {
    script: {
      version: 3,
      requiredRootKeys: ['version', 'topic', 'title', 'mood', 'sources', 'beats'],
      moods: ['tech', 'upbeat', 'knowledge', 'epic', 'calm'],
      forbiddenFields: ['type', 'layout', 'scenes', 'style', 'card'],
      forbiddenMetaWords: ['资料', '来源', '文献', '维基'],
      forbiddenOpeningPrefixes: ['大家好', '今天我们来聊', '欢迎来到', '在这一期', '本期视频'],
      anchorRegex: '^[a-z][a-z0-9_-]{0,39}$',
      limits: {
        visualOnlySeconds: VISUAL_DURATION_SECONDS,
        zh: {standard: {minBeats: 3, maxLine: 28, minChars: 200, maxChars: 420}, long: {minBeats: 5, maxLine: 28, minChars: 550, maxChars: 2000}},
        en: {standard: {minBeats: 3, maxLine: 72, minChars: 450, maxChars: 1200}, long: {minBeats: 5, maxLine: 72, minChars: 1200, maxChars: 4800}},
      },
      sourceRecord: {requiredStrings: ['id', 'title', 'url'], uniqueId: true, validUrl: 'URL.canParse'},
      beatRecord: {
        requiredStrings: ['id', 'intent', 'visual'],
        requiredArrays: ['sourceIds', 'narration'],
        optionalFields: ['durationSec', 'score', 'era', 'translation'],
      },
    },
    contracts: {
      subtitleModes: SUBTITLE_MODES,
      narrationModes: NARRATION_MODES,
      scoreModes: SCORE_MODES,
    },
    foley: VALID_FOLEY_TYPES,
    styles: catalog.styles.map((s) => ({
      id: s.id,
      name: s.name,
      family: s.family,
      requires3D: Boolean(s.requires3D),
      defaultMood: s.defaultMood,
      aliases: s.aliases,
      contract: normalizeStyleContract(s),
    })),
    aspect: {
      '16:9': {width: 1920, height: 1080, safeBottom: 910, subtitleHeight: 170, fullBleedSafeBottom: 1080},
    },
    readability: {
      fps: 30,
      minFontSize: 40,
      visibleSecFormula: 'cjk/4.5 + other/15 + 1.0',
      frameBase: '1-based',
      allowEmptyInNarrationModes: ['visual-only'],
    },
    motion: {
      action: {frameBase:1, fps:30, guide:'styles/ACTION.md', directions:actionDirections},
      lagFrames: MOTION_LAG_FRAMES,
      blockSize: 12,
      blockEps: MOTION_BLOCK_EPS,
      minActiveRatio: MOTION_ACTIVE_RATIO,
      maxDeadRunFrames: MOTION_DEAD_RUN_FRAMES,
      blankStd: MOTION_BLANK_STD,
      maxHolds: MOTION_MAX_HOLDS,
      maxHoldFrames: MOTION_MAX_HOLD_FRAMES,
    },
  };
  if (target === 'all') {
    console.log(JSON.stringify(schemas, null, 2));
    return schemas;
  }
  if (!Object.hasOwn(schemas, target)) {
    throw new Error(`Unknown schema "${target}". Available: all, ${Object.keys(schemas).join(', ')}, style <id>`);
  }
  console.log(JSON.stringify(schemas[target], null, 2));
  return schemas[target];
}
