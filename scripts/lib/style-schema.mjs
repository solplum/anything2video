import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {getLayoutSpec} from './aspect.mjs';
import {REPO_ROOT, TEMPLATE_DIR, getStyleMeta, loadCatalog, resolveStyleId} from './catalog.mjs';
import {normalizeStyleContract} from './contract.mjs';
import {loadTemplateModule} from './remotion-host.mjs';

const templateRequire = createRequire(path.join(TEMPLATE_DIR, 'package.json'));

export const STYLE_SCAFFOLD_PROFILES = Object.freeze({
  chalkboard: {
    primaryStage: 'ChalkboardStage',
    primarySubtitles: 'ChalkSubtitles',
    paletteExport: 'CHALK_COLORS',
    stageKind: 'camera-children',
    primaryFoley: 'chalk_tick',
  },
  'paper-collage': {
    primaryStage: 'LayeredParallaxStage',
    primarySubtitles: 'PaperCollageSubtitles',
    paletteExport: 'COLLAGE_COLORS',
    stageKind: 'camera-html-children',
    primaryFoley: 'tape_pull',
  },
  'popup-book': {
    primaryStage: 'PopUpBookStage',
    primarySubtitles: 'PopUpBookSubtitles',
    paletteExport: 'POPUP_PALETTE',
    stageKind: 'three-children',
    primaryFoley: 'paper_pop',
  },
  guofeng: {
    primaryStage: 'XuanScrollStage',
    primarySubtitles: 'GuofengSubtitles',
    paletteExport: 'GUOFENG_COLORS',
    stageKind: 'camera-children',
    primaryFoley: 'ink_bloom',
  },
  'shadow-puppet': {
    primaryStage: 'PuppetScreenStage',
    primarySubtitles: 'ShadowSubtitles',
    paletteExport: 'SHADOW_COLORS',
    stageKind: 'children',
    primaryFoley: 'drum_roll',
  },
  'mineral-scroll': {
    primaryStage: 'MineralStage',
    primarySubtitles: null,
    builtInSubtitles: true,
    paletteExport: 'MINERAL_TOKENS',
    stageKind: 'mineral',
    extraStyleImports: ['mineralCuts', 'type MineralPhase', 'type MineralThemeId'],
    primaryFoley: 'impact',
  },
  jojo: {
    primaryStage: 'MangaPageStage',
    primarySubtitles: 'JojoSubtitles',
    paletteExport: 'MANGA_PALETTES',
    stageKind: 'children',
    primaryFoley: 'manga_slam',
  },
  'pixel-rpg': {
    primaryStage: 'PixelTileStage',
    primarySubtitles: 'PixelSubtitles',
    paletteExport: 'PIXEL',
    stageKind: 'pixel-tile',
    primaryFoley: 'chip_confirm',
  },
  'cel-cartoon': {
    primaryStage: 'CelStage',
    primarySubtitles: 'CelSubtitles',
    paletteExport: 'CEL_COLORS',
    stageKind: 'children',
    primaryFoley: 'pop_stretch',
  },
  'kinetic-type': {
    primaryStage: 'KineticScene',
    primarySubtitles: 'KineticSubtitles',
    paletteExport: 'KINETIC_COLORS',
    stageKind: 'kinetic',
    primaryFoley: 'slam',
  },
  'sketch-plotter': {
    primaryStage: 'PlotterPaperStage',
    primarySubtitles: 'PlotterSubtitles',
    paletteExport: 'PLOTTER_COLORS',
    stageKind: 'svg-children',
    primaryFoley: 'plotter_servo',
  },
  anatomy: {
    primaryStage: 'AnatomyThreeStage',
    primarySubtitles: 'AnatomySubtitles',
    paletteExport: 'ANATOMY',
    stageKind: 'three-children',
    primaryFoley: 'metal_click',
  },
  'math-field': {
    primaryStage: 'MathFieldStage',
    primarySubtitles: 'MathSubtitles',
    paletteExport: 'MATH_COLORS',
    stageKind: 'children',
    primaryFoley: 'grid_morph',
  },
  diorama: {
    primaryStage: 'DioramaThreeStage',
    primarySubtitles: 'DioramaSubtitles',
    paletteExport: 'DIORAMA',
    stageKind: 'three-children',
    primaryFoley: 'turntable_whir',
  },
  'glass-product': {
    primaryStage: 'GlassSpaceStage',
    primarySubtitles: 'GlassSubtitles',
    paletteExport: 'GLASS_COLORS',
    stageKind: 'children',
    primaryFoley: 'ui_whoosh',
  },
  'noir-cinema': {
    primaryStage: 'LetterboxStage',
    primarySubtitles: 'NoirSubtitles',
    paletteExport: 'NOIR_COLORS',
    stageKind: 'children',
    primaryFoley: 'noir_sting',
  },
  'prism-sizzle': {
    primaryStage: 'PrismStage',
    primarySubtitles: 'PrismSubtitles',
    paletteExport: 'PRISM_COLORS',
    stageKind: 'children',
    primaryFoley: 'camera_shutter',
  },
  'studio-host': {
    primaryStage: 'StudioStage',
    primarySubtitles: null,
    builtInSubtitles: true,
    paletteExport: 'STUDIO_COLORS',
    stageKind: 'studio-host',
    primaryFoley: 'ui_whoosh',
  },
  'war-chronicle': {
    primaryStage: 'ChronicleMapStage',
    primarySubtitles: 'ChronicleSubtitles',
    paletteExport: 'CHRONICLE_COLORS',
    stageKind: 'svg-children',
    primaryFoley: 'horn_call',
  },
  'archival-parallax': {
    primaryStage: 'MultiplaneStage',
    primarySubtitles: 'ArchivalSubtitles',
    paletteExport: 'ARCHIVAL_COLORS',
    stageKind: 'children',
    primaryFoley: 'parchment_turn',
  },
  'epoch-gallery': {
    primaryStage: 'GalleryWall',
    primarySubtitles: null,
    builtInSubtitles: false,
    paletteExport: 'GALLERY_PALETTE',
    coreSubtitleTheme: "{bandBg: '#100f0e', textColor: '#f7f2e7', accentColor: '#e8c56e'}",
    stageKind: 'self-closing',
    primaryFoley: 'page_turn',
  },
  'silhouette-cinema': {
    primaryStage: 'SilhouetteStage',
    primarySubtitles: 'SilhouetteSubtitles',
    paletteExport: 'SILHOUETTE_COLORS',
    stageKind: 'svg-children',
    primaryFoley: 'ember_whoosh',
  },
  'sci-fi-chronicle': {
    primaryStage: 'CosmicStage',
    primarySubtitles: 'SciFiSubtitles',
    paletteExport: 'SCIFI_COLORS',
    stageKind: 'svg-children',
    primaryFoley: 'radar_ping',
  },
  'storybook-life': {
    primaryStage: 'StorybookStage',
    primarySubtitles: 'StorybookSubtitles',
    paletteExport: 'STORYBOOK_COLORS',
    stageKind: 'svg-children',
    primaryFoley: 'lamp_click',
  },
  'particle-echo': {
    primaryStage: 'ParticleStage',
    primarySubtitles: 'EchoSubtitles',
    paletteExport: 'ECHO_COLORS',
    stageKind: 'particle',
    extraStyleImports: ['marineSnow'],
    primaryFoley: 'heartbeat_pulse',
  },
  'epic-donghua': {
    primaryStage: 'EpicStage',
    primarySubtitles: null,
    builtInSubtitles: true,
    paletteExport: 'EPIC_COLORS',
    stageKind: 'epic',
    extraStyleImports: ['epicCuts', 'type EpicPhase'],
    primaryFoley: 'ember_whoosh',
  },
});

let cachedAstContext = null;

function getAstContext() {
  if (cachedAstContext) return cachedAstContext;
  const ts = templateRequire('typescript');
  const configPath = path.join(TEMPLATE_DIR, 'tsconfig.json');
  const readRes = ts.readConfigFile(configPath, ts.sys.readFile);
  if (readRes.error) {
    throw new Error(`Failed reading tsconfig.json: ${ts.flattenDiagnosticMessageText(readRes.error.messageText, '\n')}`);
  }
  const parsed = ts.parseJsonConfigFileContent(readRes.config, ts.sys, TEMPLATE_DIR);
  const styles = loadCatalog().styles;
  const rootNames = styles.flatMap((s) => [
    path.join(REPO_ROOT, s.engineDir, 'index.ts'),
    path.join(REPO_ROOT, s.demoDir, 'Film.tsx'),
  ]);
  const program = ts.createProgram({rootNames, options: parsed.options});
  const checker = program.getTypeChecker();
  const {VALID_FOLEY_TYPE_SET} = loadTemplateModule('core/foleyTypes.ts');
  cachedAstContext = {ts, program, checker, foleySet: VALID_FOLEY_TYPE_SET};
  return cachedAstContext;
}

function cleanTypeText(raw) {
  return String(raw)
    .replace(/import\("[^"]+"\)\./g, '')
    .replace(/\bReact\./g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractLiteralValue(ts, checker, node, depth = 0, seen = new Set()) {
  if (!node || depth > 6) return undefined;
  if (ts.isAsExpression(node) || ts.isTypeAssertionExpression?.(node) || ts.isSatisfiesExpression?.(node) || ts.isParenthesizedExpression(node)) {
    return extractLiteralValue(ts, checker, node.expression, depth, seen);
  }
  if (
    ts.isCallExpression(node) &&
    ts.isPropertyAccessExpression(node.expression) &&
    ts.isIdentifier(node.expression.expression) &&
    node.expression.expression.text === 'Object' &&
    node.expression.name.text === 'freeze' &&
    node.arguments.length > 0
  ) {
    return extractLiteralValue(ts, checker, node.arguments[0], depth, seen);
  }
  if (ts.isIdentifier(node) && checker) {
    let sym = checker.getSymbolAtLocation(node);
    if (sym && sym.flags & ts.SymbolFlags.Alias) sym = checker.getAliasedSymbol(sym);
    const decl = sym?.valueDeclaration ?? sym?.declarations?.[0];
    if (decl && !seen.has(decl) && ts.isVariableDeclaration(decl) && decl.initializer) {
      const nextSeen = new Set(seen);
      nextSeen.add(decl);
      return extractLiteralValue(ts, checker, decl.initializer, depth + 1, nextSeen);
    }
    return undefined;
  }
  if (ts.isPropertyAccessExpression(node) && checker) {
    const base = extractLiteralValue(ts, checker, node.expression, depth + 1, seen);
    if (base && typeof base === 'object' && Object.hasOwn(base, node.name.text)) {
      return base[node.name.text];
    }
    return undefined;
  }
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(node.operand)) {
    return -Number(node.operand.text);
  }
  if (ts.isArrayLiteralExpression(node)) {
    const items = [];
    for (const el of node.elements.slice(0, 12)) {
      const v = extractLiteralValue(ts, checker, el, depth + 1, seen);
      if (v !== undefined) items.push(v);
    }
    return items;
  }
  if (ts.isObjectLiteralExpression(node)) {
    const out = {};
    for (const prop of node.properties) {
      if (ts.isSpreadAssignment(prop)) {
        const spreadVal = extractLiteralValue(ts, checker, prop.expression, depth + 1, seen);
        if (spreadVal && typeof spreadVal === 'object' && !Array.isArray(spreadVal)) {
          Object.assign(out, spreadVal);
        }
        continue;
      }
      if (!ts.isPropertyAssignment(prop)) continue;
      const key = ts.isIdentifier(prop.name) || ts.isStringLiteralLike(prop.name) || ts.isNumericLiteral(prop.name)
        ? prop.name.text
        : null;
      if (!key) continue;
      const val = extractLiteralValue(ts, checker, prop.initializer, depth + 1, seen);
      if (val !== undefined) out[key] = val;
    }
    return Object.keys(out).length > 0 ? out : undefined;
  }
  return undefined;
}

function containsColorToken(val) {
  if (typeof val === 'string') {
    return /^(?:#[0-9a-fA-F]{3,8}|rgba?\s*\(|hsla?\s*\(|transparent$)/.test(val.trim());
  }
  if (!val || typeof val !== 'object') return false;
  if (Array.isArray(val)) return val.some(containsColorToken);
  return Object.values(val).some(containsColorToken);
}

function isReactReturnType(typeText) {
  return (
    typeText.includes('Element') ||
    typeText.includes('ReactNode') ||
    typeText.includes('ReactPortal') ||
    typeText === 'null'
  );
}

function extractPropsFromParam(ts, checker, paramSym, anchorNode) {
  const rawType = checker.getTypeOfSymbolAtLocation(paramSym, anchorNode);
  const nonNullType = checker.getNonNullableType(rawType);
  const props = checker.getPropertiesOfType(nonNullType);
  if (!props.length) {
    const fallback = cleanTypeText(checker.typeToString(nonNullType, undefined, ts.TypeFormatFlags.NoTruncation));
    return {
      props: [],
      requiredProps: [],
      propsSignature: fallback || '{}',
    };
  }
  const items = [];
  for (const prop of props) {
    const name = prop.getName();
    if (name.startsWith('__')) continue;
    const required = !(prop.flags & ts.SymbolFlags.Optional);
    const propDecl = prop.valueDeclaration ?? prop.declarations?.[0] ?? anchorNode;
    const propType = checker.getTypeOfSymbolAtLocation(prop, propDecl);
    let typeStr = cleanTypeText(checker.typeToString(propType, undefined, ts.TypeFormatFlags.NoTruncation));
    if (!required && typeStr.endsWith(' | undefined')) {
      typeStr = typeStr.slice(0, -' | undefined'.length).trim();
    }
    if (typeStr.length > 96) {
      typeStr = typeStr.slice(0, 93) + '...';
    }
    items.push({name, type: typeStr, required});
  }
  const requiredProps = items.filter((p) => p.required).map((p) => p.name);
  const propsSignature = items.length
    ? `{ ${items.map((p) => `${p.name}${p.required ? '' : '?'}: ${p.type}`).join('; ')} }`
    : '{}';
  return {props: items, requiredProps, propsSignature};
}

function collectFoleyCountsInTree(ts, dir, foleySet, counts) {
  if (!fs.existsSync(dir)) return;
  for (const ent of fs.readdirSync(dir, {withFileTypes: true}).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const fp = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      collectFoleyCountsInTree(ts, fp, foleySet, counts);
      continue;
    }
    if (!/\.(ts|tsx)$/.test(ent.name)) continue;
    const src = fs.readFileSync(fp, 'utf8');
    const sf = ts.createSourceFile(fp, src, ts.ScriptTarget.Latest, true, fp.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit = (node) => {
      if (ts.isStringLiteralLike(node) && foleySet.has(node.text)) {
        const parent = node.parent;
        const looksLikeFoley =
          (ts.isPropertyAssignment(parent) && ts.isIdentifier(parent.name) && /^(type|sound|event|foley|sfx)/i.test(parent.name.text)) ||
          ts.isCallExpression(parent) ||
          ts.isArrayLiteralExpression(parent) ||
          ts.isConditionalExpression(parent) ||
          node.text.includes('_');
        if (looksLikeFoley) {
          counts.set(node.text, (counts.get(node.text) ?? 0) + 1);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }
}

export function buildStyleFilmSource({
  style,
  slug,
  topic,
  mood,
  contract,
  scaffoldUnauthored = false,
}) {
  const styleMeta = getStyleMeta(style);
  const profile = STYLE_SCAFFOLD_PROFILES[style];
  if (!profile) throw new Error(`Missing style scaffold profile for "${style}"`);
  const effectiveContract = contract ?? normalizeStyleContract(styleMeta);
  const effectiveMood = mood ?? styleMeta.defaultMood ?? 'knowledge';
  const visualOnly = effectiveContract.narrationMode === 'visual-only';
  const useStyleSubtitles =
    Boolean(profile.primarySubtitles) && effectiveContract.subtitleMode !== 'none';
  const needsCoreSubtitles =
    !profile.builtInSubtitles &&
    !profile.primarySubtitles &&
    effectiveContract.subtitleMode !== 'none';

  const coreImports = [
    'defineFilm',
    'useFilm',
    ...(needsCoreSubtitles ? ['Subtitles'] : []),
    'type BuildManifestContext',
    'type ScriptJson',
    'type Timeline',
  ];
  const styleImports = [
    profile.primaryStage,
    ...(useStyleSubtitles ? [profile.primarySubtitles] : []),
    ...(profile.extraStyleImports ?? []),
  ];

  const shotExtraType =
    profile.stageKind === 'mineral'
      ? '\n  readonly phase: MineralPhase;\n  readonly theme: MineralThemeId;'
      : profile.stageKind === 'epic'
        ? '\n  readonly phase: EpicPhase;'
        : '';
  const shotRows =
    profile.stageKind === 'mineral'
      ? [
          `  {id: 'S01', beatIndex: 0, label: ${JSON.stringify(topic.slice(0, 12) || '破题')}, focus: '开场主视觉锚点', phase: 'tempest', theme: 'storm'},`,
          `  {id: 'S02', beatIndex: 1, label: '核心推进', focus: '动作峰值与反差', phase: 'skim', theme: 'jade'},`,
          `  {id: 'S03', beatIndex: 2, label: '余韵定格', focus: '呼吸留白收束', phase: 'harbor', theme: 'dusk'},`,
        ]
      : profile.stageKind === 'epic'
        ? [
            `  {id: 'S01', beatIndex: 0, label: ${JSON.stringify(topic.slice(0, 12) || '破题')}, focus: '开场主视觉锚点', phase: 'witness'},`,
            `  {id: 'S02', beatIndex: 1, label: '核心推进', focus: '动作峰值与反差', phase: 'vow'},`,
            `  {id: 'S03', beatIndex: 2, label: '余韵定格', focus: '呼吸留白收束', phase: 'tableau'},`,
          ]
        : [
            `  {id: 'S01', beatIndex: 0, label: ${JSON.stringify(topic.slice(0, 12) || '破题')}, focus: '开场主视觉锚点'},`,
            `  {id: 'S02', beatIndex: 1, label: '核心推进', focus: '动作峰值与反差'},`,
            `  {id: 'S03', beatIndex: 2, label: '余韵定格', focus: '呼吸留白收束'},`,
          ];

  const coreSubtitleTheme =
    profile.coreSubtitleTheme ?? "{bandBg: '#12151c', textColor: '#f5f7fa', accentColor: '#f5be6b'}";
  const subtitlesLine = profile.builtInSubtitles
    ? ''
    : useStyleSubtitles
      ? `\n      <${profile.primarySubtitles}${profile.stageKind === 'kinetic' ? ' polarity="cream"' : ''} />`
      : needsCoreSubtitles
        ? `\n      <Subtitles theme={${coreSubtitleTheme}} />`
        : '';

  let stageBlock;
  if (profile.stageKind === 'camera-children') {
    stageBlock = `  const {frame, width, height} = useFilm();
  const driftX = ((frame - 1) / 180) * width * 0.02;
  return (
    <>
      <${profile.primaryStage} cam={{cx: width / 2 + driftX, cy: height / 2, zoom: 1}}>
        <g data-shot={SHOTS[0].id} />
      </${profile.primaryStage}>${subtitlesLine}
    </>
  );`;
  } else if (profile.stageKind === 'camera-html-children') {
    stageBlock = `  const {frame, width, height} = useFilm();
  const driftX = ((frame - 1) / 180) * width * 0.02;
  return (
    <>
      <${profile.primaryStage} cam={{cx: width / 2 + driftX, cy: height / 2, zoom: 1}}>
        <div data-shot={SHOTS[0].id} />
      </${profile.primaryStage}>${subtitlesLine}
    </>
  );`;
  } else if (profile.stageKind === 'svg-children') {
    stageBlock = `  const {frame, width} = useFilm();
  const shiftX = ((frame - 1) / 180) * width * 0.02;
  return (
    <>
      <${profile.primaryStage}>
        <g data-shot={SHOTS[0].id} transform={\`translate(\${shiftX.toFixed(2)}, 0)\`} />
      </${profile.primaryStage}>${subtitlesLine}
    </>
  );`;
  } else if (profile.stageKind === 'three-children') {
    stageBlock = `  return (
    <>
      <${profile.primaryStage}>
        <group />
      </${profile.primaryStage}>${subtitlesLine}
    </>
  );`;
  } else if (profile.stageKind === 'kinetic') {
    stageBlock = `  const {frame, width} = useFilm();
  const shiftX = ((frame - 1) / 180) * width * 0.02;
  return (
    <>
      <${profile.primaryStage} polarity="cream">
        <div data-shot={SHOTS[0].id} style={{transform: \`translateX(\${shiftX.toFixed(2)}px)\`}} />
      </${profile.primaryStage}>${subtitlesLine}
    </>
  );`;
  } else if (profile.stageKind === 'pixel-tile') {
    stageBlock = `  return (
    <>
      <${profile.primaryStage}
        grid={{x: 96, y: 72, pixel: 6}}
        map={['################', '#..............#', '#......==......#', '################']}
      >
        <div data-shot={SHOTS[0].id} />
      </${profile.primaryStage}>${subtitlesLine}
    </>
  );`;
  } else if (profile.stageKind === 'studio-host') {
    stageBlock = `  const {time} = useFilm();
  const studioShots = [
    {...time.beat('B01'), kind: 'host' as const, concept: {label: 'Lesson 01', title: SHOTS[0].label}},
    {...time.beat('B02'), kind: 'host' as const, zoom: 1.08, concept: {label: 'Core idea', title: SHOTS[1].label}},
    {...time.beat('B03'), kind: 'host' as const, concept: {label: 'Recap', title: SHOTS[2].label}},
  ];
  return <${profile.primaryStage} shots={studioShots} />;`;
  } else if (profile.stageKind === 'mineral') {
    stageBlock = `  const {timeline} = useFilm();
  const shots = mineralCuts(
    SHOTS.map((shot, idx) => {
      const beat = timeline.beats[shot.beatIndex] ?? timeline.beats[idx] ?? {from: 1, to: timeline.totalFrames};
      return {id: shot.id, fromFrame: beat.from, toFrame: beat.to, phase: shot.phase, theme: shot.theme};
    }),
    timeline.totalFrames
  );
  return (
    <${profile.primaryStage}
      shots={shots}
      drawScene={({ctx, width, height, frame}) => {
        const x = width * (0.34 + ((frame - 1) / 180) * 0.04);
        ctx.fillStyle = '#d9a45b';
        ctx.fillRect(x, height * 0.42, 48, 48);
      }}
    />
  );`;
  } else if (profile.stageKind === 'epic') {
    stageBlock = `  const {timeline} = useFilm();
  const cuts = epicCuts(timeline, SHOTS.map((s) => s.phase));
  return (
    <${profile.primaryStage} cuts={cuts}>
      {(moment) => <circle cx={960 + moment.progress * 36} cy={520} r={28} fill="#ffda94" />}
    </${profile.primaryStage}>
  );`;
  } else if (profile.stageKind === 'particle') {
    stageBlock = `  return (
    <>
      <${profile.primaryStage}
        shot={(f) => ({
          camera: [(f - 1) * 0.002, 0, 1, 0],
          layers: [marineSnow(f / 30, 0, 0, 0)],
        })}
      />${subtitlesLine}
    </>
  );`;
  } else if (profile.stageKind === 'self-closing') {
    stageBlock = `  return (
    <>
      <${profile.primaryStage} />${subtitlesLine}
    </>
  );`;
  } else {
    stageBlock = `  const {frame, width} = useFilm();
  const shiftX = ((frame - 1) / 180) * width * 0.02;
  return (
    <>
      <${profile.primaryStage}>
        <div data-shot={SHOTS[0].id} style={{transform: \`translateX(\${shiftX.toFixed(2)}px)\`}} />
      </${profile.primaryStage}>${subtitlesLine}
    </>
  );`;
  }

  const textRegistration = visualOnly
    ? ''
    : `
  const firstBeat = beats[0] ?? {from: 1, to: timeline.totalFrames};
  const boxRight = Math.min(width - 80, 560);
  const boxBottom = Math.min(safeBottom - 40, 260);
  manifest.text({
    id: 'headline-01',
    text: SHOTS[0].label,
    fromFrame: firstBeat.from,
    writeEndFrame: Math.min(firstBeat.to, firstBeat.from + 12),
    toFrame: timeline.totalFrames,
    fontSize: 56,
    box: [80, 120, boxRight, boxBottom],
  });`;

  const unauthoredHeader = scaffoldUnauthored
    ? `// A2V_SCAFFOLD_UNAUTHORED: Run "node scripts/a2v.mjs schema style ${style}" and remove A2V_SCAFFOLD_UNAUTHORED once authored.\n`
    : '';
  const unauthoredExport = scaffoldUnauthored ? `\nexport const A2V_SCAFFOLD_UNAUTHORED = true;\n` : '';
  const unauthoredGuard = scaffoldUnauthored
    ? `  if (A2V_SCAFFOLD_UNAUTHORED) {
    throw new Error('A2V_SCAFFOLD_UNAUTHORED: author SHOTS, buildManifest, and Scene before rendering.');
  }\n`
    : '';

  const defaultBeats = visualOnly
    ? `[
    {id: 'B01', intent: '开场锚点', visual: '单主角入场', sourceIds: [], narration: [], durationSec: 2},
    {id: 'B02', intent: '核心推进', visual: '主动作展开', sourceIds: [], narration: [], durationSec: 2},
    {id: 'B03', intent: '收尾余韵', visual: '留白定格', sourceIds: [], narration: [], durationSec: 2},
  ]`
    : `[
    {id: 'B01', intent: '开场锚点', visual: '单主角入场', sourceIds: [], narration: ['开场提出核心悬念。']},
    {id: 'B02', intent: '核心推进', visual: '主动作展开', sourceIds: [], narration: ['用关键动作呈现机制变化。']},
    {id: 'B03', intent: '收尾余韵', visual: '留白定格', sourceIds: [], narration: ['收束结论并留出呼吸空间。']},
  ]`;

  return `${unauthoredHeader}import React from 'react';
import {${coreImports.join(', ')}} from '../../core';
import {${styleImports.join(', ')}} from '../../styles/${style}';
${unauthoredExport}
interface ShotSpec {
  readonly id: string;
  readonly beatIndex: number;
  readonly label: string;
  readonly focus: string;${shotExtraType}
}

const SHOTS: readonly ShotSpec[] = [
${shotRows.join('\n')}
];

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: ${JSON.stringify(topic)},
  title: ${JSON.stringify(topic)},
  mood: ${JSON.stringify(effectiveMood)},
  sources: [],
  beats: ${defaultBeats},
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 180,
  sentences: [],
  beats: [
    {id: 'B01', intent: '开场锚点', from: 1, to: 60, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B02', intent: '核心推进', from: 61, to: 120, sentenceStartIdx: 0, sentenceCount: 0},
    {id: 'B03', intent: '收尾余韵', from: 121, to: 180, sentenceStartIdx: 0, sentenceCount: 0},
  ],
};

export function buildManifest({timeline, width, safeBottom, manifest}: BuildManifestContext): void {
${unauthoredGuard}  const beats = timeline.beats;
  const shotFrames = SHOTS.map((shot) => beats[shot.beatIndex]?.from).filter(
    (f): f is number => typeof f === 'number' && f >= 1 && f <= timeline.totalFrames
  );
  if (shotFrames.length > 0) {
    manifest.shotStarts(...shotFrames);
  }${textRegistration}
  for (const frame of shotFrames.length > 0 ? shotFrames : [1]) {
    manifest.event({type: ${JSON.stringify(profile.primaryFoley)}, frame, gain: 0.28});
  }
}

export const Scene: React.FC = () => {
${unauthoredGuard}${stageBlock}
};

export const {Root, resolveProps} = defineFilm({
  style: ${JSON.stringify(style)},
  slug: ${JSON.stringify(slug)},
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: Scene,
});
`;
}

export function buildStyleSchema(styleInput) {
  const id = resolveStyleId(styleInput);
  const styleMeta = getStyleMeta(id);
  const profile = STYLE_SCAFFOLD_PROFILES[id];
  if (!profile) throw new Error(`Missing style scaffold profile for "${id}"`);

  const {ts, program, checker, foleySet} = getAstContext();
  const engineRel = `${styleMeta.engineDir}/index.ts`;
  const engineAbs = path.join(REPO_ROOT, engineRel);
  const sf = program.getSourceFile(engineAbs);
  if (!sf) throw new Error(`TypeScript program missing style barrel: ${engineRel}`);
  const moduleSym = checker.getSymbolAtLocation(sf);
  if (!moduleSym) throw new Error(`Unable to resolve module symbol for: ${engineRel}`);

  const contract = normalizeStyleContract(styleMeta);
  const layout16x9 = getLayoutSpec('16:9', contract.subtitleMode);

  const components = [];
  const helpers = [];
  const palettes = {};
  const types = {};
  const exportedValueNames = new Set();
  const exportedAllNames = new Set();

  for (const exp of checker.getExportsOfModule(moduleSym)) {
    const name = exp.getName();
    exportedAllNames.add(name);
    const target = exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp;
    const isValue = Boolean(
      target.flags & (ts.SymbolFlags.Value | ts.SymbolFlags.Variable | ts.SymbolFlags.Function | ts.SymbolFlags.Class)
    );
    const isTypeExport = Boolean(target.flags & (ts.SymbolFlags.TypeAlias | ts.SymbolFlags.Interface));
    if (!isValue && isTypeExport && !name.endsWith('Props')) {
      const tDecl = target.declarations?.[0] ?? sf;
      const declaredType = checker.getDeclaredTypeOfSymbol(target);
      const nonNull = checker.getNonNullableType(declaredType);
      const objProps = !nonNull.isUnionOrIntersection() ? checker.getPropertiesOfType(nonNull) : [];
      if (objProps.length > 0 && objProps.length <= 20) {
        const fields = objProps
          .filter((p) => !p.getName().startsWith('__'))
          .map((p) => {
            const opt = Boolean(p.flags & ts.SymbolFlags.Optional);
            const pDecl = p.valueDeclaration ?? p.declarations?.[0] ?? tDecl;
            let pType = cleanTypeText(
              checker.typeToString(checker.getTypeOfSymbolAtLocation(p, pDecl), undefined, ts.TypeFormatFlags.NoTruncation)
            );
            if (opt && pType.endsWith(' | undefined')) pType = pType.slice(0, -' | undefined'.length).trim();
            if (pType.length > 96) pType = pType.slice(0, 93) + '...';
            return `${p.getName()}${opt ? '?' : ''}: ${pType}`;
          });
        if (fields.length > 0) types[name] = `{ ${fields.join('; ')} }`;
      } else {
        let rawStr = cleanTypeText(
          checker.typeToString(
            declaredType,
            undefined,
            ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.InTypeAlias
          )
        );
        if (rawStr && rawStr !== name && rawStr !== 'any') {
          if (rawStr.length > 180) rawStr = rawStr.slice(0, 177) + '...';
          types[name] = rawStr;
        }
      }
      continue;
    }
    if (!isValue) continue;
    exportedValueNames.add(name);

    const decl = target.valueDeclaration ?? target.declarations?.[0] ?? sf;
    const type = checker.getTypeOfSymbolAtLocation(target, decl);
    const callSigs = type.getCallSignatures();
    const isUpper = /^[A-Z]/.test(name);
    const isPaletteName = /^[A-Z0-9_]+$/.test(name) || /(?:COLORS|PALETTE|TOKENS|THEMES|MOODS)$/.test(name);

    if (isPaletteName && callSigs.length === 0) {
      const val =
        ts.isVariableDeclaration(decl) && decl.initializer
          ? extractLiteralValue(ts, checker, decl.initializer)
          : undefined;
      const isStructuredPalette =
        val !== undefined && typeof val === 'object' && !Array.isArray(val) && containsColorToken(val);
      if (isStructuredPalette) {
        palettes[name] = val;
      } else if (name === profile.paletteExport) {
        palettes[name] = cleanTypeText(checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation));
      }
      continue;
    }

    if (isUpper && callSigs.length > 0) {
      const sig = callSigs[0];
      const retStr = cleanTypeText(checker.typeToString(sig.getReturnType(), undefined, ts.TypeFormatFlags.NoTruncation));
      if (isReactReturnType(retStr)) {
        const param = sig.parameters[0];
        const extracted = param
          ? extractPropsFromParam(ts, checker, param, decl)
          : {props: [], requiredProps: [], propsSignature: '{}'};
        components.push({
          name,
          propsSignature: extracted.propsSignature,
          requiredProps: extracted.requiredProps,
          props: extracted.props,
        });
        continue;
      }
    }

    if (callSigs.length > 0) {
      const sig = callSigs[0];
      const params = sig.parameters.map((p) => {
        const opt = Boolean(p.flags & ts.SymbolFlags.Optional);
        const pDecl = p.valueDeclaration ?? p.declarations?.[0] ?? decl;
        let pType = cleanTypeText(
          checker.typeToString(checker.getTypeOfSymbolAtLocation(p, pDecl), undefined, ts.TypeFormatFlags.NoTruncation)
        );
        if (opt && pType.endsWith(' | undefined')) pType = pType.slice(0, -' | undefined'.length).trim();
        if (pType.length > 220) pType = pType.slice(0, 217) + '...';
        return `${p.getName()}${opt ? '?' : ''}: ${pType}`;
      });
      let ret = cleanTypeText(checker.typeToString(sig.getReturnType(), undefined, ts.TypeFormatFlags.NoTruncation));
      if (ret.length > 120) ret = ret.slice(0, 117) + '...';
      helpers.push({name, signature: `(${params.join(', ')}) => ${ret}`});
    }
  }

  if (!exportedValueNames.has(profile.primaryStage)) {
    throw new Error(`Style "${id}" barrel does not export primaryStage "${profile.primaryStage}"`);
  }
  if (profile.primarySubtitles && !exportedValueNames.has(profile.primarySubtitles)) {
    throw new Error(`Style "${id}" barrel does not export primarySubtitles "${profile.primarySubtitles}"`);
  }
  if (profile.paletteExport && !exportedValueNames.has(profile.paletteExport)) {
    throw new Error(`Style "${id}" barrel does not export palette "${profile.paletteExport}"`);
  }
  for (const extra of profile.extraStyleImports ?? []) {
    const cleanName = extra.replace(/^type\s+/, '').trim();
    if (!exportedAllNames.has(cleanName)) {
      throw new Error(`Style "${id}" barrel does not export "${cleanName}"`);
    }
  }

  const foleyCounts = new Map();
  collectFoleyCountsInTree(ts, path.join(REPO_ROOT, styleMeta.demoDir), foleySet, foleyCounts);
  const engineCounts = new Map();
  collectFoleyCountsInTree(ts, path.join(REPO_ROOT, styleMeta.engineDir), foleySet, engineCounts);
  for (const [k, v] of engineCounts) {
    if (!foleyCounts.has(k)) foleyCounts.set(k, v);
  }
  if (!foleySet.has(profile.primaryFoley)) {
    throw new Error(`Style "${id}" primaryFoley "${profile.primaryFoley}" is not in VALID_FOLEY_TYPES`);
  }
  if (!foleyCounts.has(profile.primaryFoley)) {
    foleyCounts.set(profile.primaryFoley, 1);
  }
  const topFoleyEvents = [...foleyCounts.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, 8)
    .map(([type, count]) => ({type, count}));

  const minimalExample = buildStyleFilmSource({
    style: id,
    slug: `example-${id}`,
    topic: `${styleMeta.name}示例`,
    mood: styleMeta.defaultMood,
    contract,
    scaffoldUnauthored: false,
  });

  const authoringNotes = [
    'Audience-first iron laws: literally animate every mechanism/action described in narration (never park static diagrams), use signature style medium components with distinct wide/close shot-scale progression across acts, keep copy/labels zero-jargon for general viewers with zero line-wrap collisions, and resolve scores cleanly onto a natural cadential tail decay.',
  ];
  if (id === 'chalkboard') {
    authoringNotes.push(
      'ChalkboardStage world slate spans [0..4800, 0..1700] with a center wooden mullion at x=2388..2412 and chalk tray at y=1700; frame each shot inside left bay (x<2360) or right bay (x>2440) and finish camera pans before next beat start.',
      'ChalkText with Chinese characters requires registering lines via emitChalkLineEvents(manifest, ...) or manifest.handwriting(...) so hanziData is loaded; pass cam: evalCamera (or cam at endFrame) so manifest.text bounds match zoomed shots.',
      'Physically enact geometric proofs on the slate (e.g. side-by-side plan + cross-section views showing a tilted square dropping down the 1.41D shaft vs a rotating constant-width circle clamping onto load-bearing lip shoulders) rather than holding static outlines.'
    );
  } else if (id === 'guofeng' || id === 'sketch-plotter') {
    authoringNotes.push(
      'Stroke handwriting components with Chinese characters require registering lines via emit*LineEvents(manifest, ...) or manifest.handwriting(...) so hanziData is loaded.'
    );
  } else if (id === 'shadow-puppet') {
    authoringNotes.push(
      'PuppetLamp x/y use normalized 0..1 stage coordinates (DEFAULT_PUPPET_LAMP = {x: 0.46, y: 0.42, intensity: 1}); carved curtain valance occupies ~95px on sides and ~90px at top, so place OperaBannerPlaque at y>=112 and scale ArticulatedPuppet (~0.85-1.25) to match props/boats.',
      'Always cast ArticulatedPuppet characters with visible bamboo control rods (rods=true), match costume headwear/props to character identity (headwear="scholar" + handProp="fan"|"drumstick" for strategists/officials vs headwear="general" + flags=true for military commanders), keep river/battlefield bank geography consistent across acts, and literally stage narrated actions (e.g. smooth cos(pi*t) bow-turn pivot exposing the opposite side for a second volley, and full-stage downstream sailing).'
    );
  } else if (id === 'prism-sizzle') {
    authoringNotes.push(
      'Keep opening ApertureIntroOverlay punchy (<0.7s / 18-22 frames) before ChromaticSlamTitle (overlapping only final 3-5 fade frames) so the reel hooks immediately without a dead static pause or closed-iris occlusion.',
      'Pair fast commercial cuts with high-energy rhythmic scoring via score: {track: "synth:sizzle"} and run a2v voice --beat-grid so timeline.beatGrid locks slams/match-cuts/accordion shifts onto the 108 BPM 4-on-the-floor kick grid (avoid bgm:upbeat / tapis-615 ambient electric piano on sizzle reels), and write human-readable value propositions instead of cryptic internal abbreviations (no AST / SHA-256 / 0.34s COPY / BT.709).'
    );
  } else if (id === 'mineral-scroll') {
    authoringNotes.push(
      'drawMineralOcean {amp, speed, foam} and drawDriftingLeavesOrEmbers {size} are normalized multipliers around 1.0 (e.g. ocean amp: 0.7..1.7, speed: 0.9..2.2; leaf/ember size: 0.35..1.1 on a 40px base petal — NEVER pass pixel radii like 4.0!), whereas y0 is a pixel Y horizon (e.g. height * 0.68). Keep flying subjects clear of MineralEraMark side gutters (x<250 on left or x>width-250 on right).',
      'Contrast camera scale and altitude across acts (e.g. high cloud-sea diagonal plunge -> tight low-angle wave-skimming close-up with full-frame foreground cliff/cloud occlusion wipes covering 100% of width at the cut frame -> wide panoramic sunset pull-back) and render at most one scroll era/colophon plaque per shot.'
    );
  } else if (id === 'diorama' || id === 'anatomy' || id === 'popup-book') {
    authoringNotes.push(
      `${profile.primaryStage} mounts {children} inside a React-Three-Fiber <Canvas> (3D <group>/<mesh> namespace only); render 2D HTML/SVG callout or signpost overlays (e.g. DioramaSignpost, AnatomyCallout, PopUpTitlePlaque) as siblings outside <${profile.primaryStage}>.`
    );
    if (id === 'diorama') {
      authoringNotes.push(
        'Use ClayWedge for true trapezoidal arch voussoirs/keystones/ramps and explicit temporary timber centering trusses during construction; assemble bridge decks downward from above onto open-spandrel columns seated flush on the arch crown (never scale from y=0 water level or leave floating air gaps above the keystone), and place abutment thrust indicators on visible front faces unclipped by adjacent riverbanks.'
      );
    }
  } else if (id === 'war-chronicle') {
    authoringNotes.push(
      'ChronicleMapStage mounts {children} inside the map-space <svg><g> (automatically feathered & clipped below topClearance / ChronicleTimelineBar and above safeBottom), whereas 2D HTML components (ChronicleLabel, ChronicleTimelineBar, ChronicleInsetCard) MUST be passed via overlay={...} (render ChronicleTimelineBar after ChronicleLabel in overlay so labels never overlap the bar).',
      'Match ChronicleTimelineBar years strictly to spoken narration (use startYear === endYear with milestone.progress and yearFormat="zh" for single-year Chinese campaigns), pass readable Chinese unit names via WargameCounter label="...", keep unit trajectories in dedicated corridors clear of river/city/callout plaques, and offset sequential TroopFlowRibbon endpoints so arrowheads never stack.'
    );
  } else if (id === 'studio-host') {
    authoringNotes.push(
      'StudioStage is a 16:9-only host/b-roll/procedural compositor with built-in overlay subtitles; keep host face protection inside STUDIO_LAYOUT and use shots that cover the complete timeline contiguously.',
      'Pass avatarAssetId or a shot take/b-roll assetId only after the asset is staged in assetsManifest with real-assets or hybrid policy; missing or non-30fps video assets fail fast instead of falling back to a placeholder. Omitting avatarAssetId intentionally selects the deterministic procedural studio desk.'
    );
  }

  return {
    id,
    name: styleMeta.name,
    family: styleMeta.family,
    summary: styleMeta.summary,
    requires3D: Boolean(styleMeta.requires3D),
    defaultMood: styleMeta.defaultMood,
    engineIndex: engineRel,
    contract,
    safeBottom: {
      '16:9': layout16x9.safeBottom,
    },
    layout: {
      '16:9': {
        width: layout16x9.width,
        height: layout16x9.height,
        safeBottom: layout16x9.safeBottom,
        subtitleHeight: layout16x9.subtitleHeight,
      },
    },
    primaryStage: profile.primaryStage,
    primarySubtitles: profile.primarySubtitles,
    builtInSubtitles: Boolean(profile.builtInSubtitles),
    ...(authoringNotes.length > 0 ? {authoringNotes} : {}),
    palettes,
    types,
    components,
    helpers,
    topFoleyEvents,
    minimalExample,
  };
}

export function buildAllStyleSchemas() {
  return loadCatalog().styles.map((s) => buildStyleSchema(s.id));
}
