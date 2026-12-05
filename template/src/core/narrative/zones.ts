import {aspectFromDimensions} from '../aspect';
import type {ManifestBuilder} from '../manifest';
import {requiredReadSeconds} from '../text';
import type {
  Box4,
  BriefingBarSpec,
  ChronicleStampSpec,
  LiveStatHudSpec,
  MilestoneCardSpec,
  NarrativeZones,
} from './types';
import {evalStatSeries, formatStatNumber} from './stats';

export function getNarrativeZones(width: number, height: number, safeBottom?: number): NarrativeZones {
  const spec = aspectFromDimensions(width, height);
  const sb = safeBottom ?? spec.safeBottom;

  if (spec.aspect === '9:16') {
    return {
      topLeft: [48, 56, 520, 290],
      topRight: [528, 56, 1032, 340],
      topCenter: [60, 352, 1020, 480],
      midLeft: [64, 488, 1016, 650],
      milestoneLeft: [56, 488, 680, 720],
      stage: [0, 0, width, sb],
      subtitle: [spec.subtitlePaddingX, spec.subtitleTop + 10, width - spec.subtitlePaddingX, height - 24],
    };
  }

  return {
    topLeft: [64, 56, 620, 290],
    topCenter: [640, 140, 1270, 275],
    topRight: [1290, 48, 1856, 360],
    midLeft: [140, 285, 1020, 440],
    milestoneLeft: [64, 152, 640, 376],
    stage: [0, 0, width, sb],
    subtitle: [spec.subtitlePaddingX, spec.subtitleTop + 8, width - spec.subtitlePaddingX, height - 18],
  };
}

export function getStampLayout(spec: ChronicleStampSpec, width: number) {
  const compact = width < 1200;
  const enterLag = 12;
  const exitLag = spec.toFrame - spec.fromFrame > 18 ? 8 : 0;
  const readableToFrame = Math.max(spec.fromFrame, spec.toFrame - exitLag);
  const writeEndFrame = Math.min(readableToFrame, spec.fromFrame + enterLag);

  if (spec.variant === 'location-dash') {
    const fontSize = 40;
    return {fontSize, minFontSize: fontSize, fullText: spec.text, writeEndFrame, readableToFrame};
  }
  if (spec.variant === 'date-countdown') {
    const dateSize = compact ? 62 : 76;
    const subSize = 44;
    return {
      dateSize,
      subSize,
      minFontSize: Math.min(dateSize, subSize),
      fullText: `${spec.dateText} ${spec.subText}`,
      writeEndFrame,
      readableToFrame,
    };
  }
  const chapterSize = compact ? 54 : 66;
  const eraSize = 40;
  const disclaimerSize = 24;
  return {
    chapterSize,
    eraSize,
    disclaimerSize,
    minFontSize: Math.min(chapterSize, eraSize),
    fullText: `${spec.chapterText} ${spec.eraText}`,
    writeEndFrame,
    readableToFrame,
  };
}

export function getBriefingLayout(spec: BriefingBarSpec, width: number) {
  const compact = width < 1200;
  const enterLag = 12;
  const exitLag = spec.toFrame - spec.fromFrame > 18 ? 8 : 0;
  const readableToFrame = Math.max(spec.fromFrame, spec.toFrame - exitLag);
  const writeEndFrame = Math.min(readableToFrame, spec.fromFrame + enterLag);

  const headlineSize = spec.variant === 'poetic-serif' ? (compact ? 52 : 64) : 42;
  const sublineSize = 40;
  const fullText = spec.subline ? `${spec.headline} ${spec.subline}` : spec.headline;
  return {
    headlineSize,
    sublineSize,
    minFontSize: spec.subline ? Math.min(headlineSize, sublineSize) : headlineSize,
    fullText,
    writeEndFrame,
    readableToFrame,
  };
}

export function getMilestoneLayout(spec: MilestoneCardSpec, width: number) {
  const compact = width < 1200;
  const enterLag = 10;
  const exitLag = spec.toFrame - spec.fromFrame > 18 ? 8 : 0;
  const readableToFrame = Math.max(spec.fromFrame, spec.toFrame - exitLag);
  const writeEndFrame = Math.min(readableToFrame, spec.fromFrame + enterLag);

  const headlineSize = spec.variant === 'artifact-banner' ? 44 : compact ? 54 : 64;
  const badgeSize = 40;
  const rightSize = 40;
  const subtitleSize = 40;
  const takeawaySize = 40;

  const parts = [spec.headline];
  if (spec.badge) parts.push(spec.badge);
  if (spec.variant !== 'artifact-banner' && spec.rightValue) {
    parts.push(spec.rightLabel ? `${spec.rightValue} ${spec.rightLabel}` : spec.rightValue);
  }
  parts.push(spec.subtitle);
  if (spec.variant !== 'artifact-banner' && spec.takeaway) parts.push(spec.takeaway);

  return {
    headlineSize,
    badgeSize,
    rightSize,
    subtitleSize,
    takeawaySize,
    minFontSize: 40,
    fullText: parts.join(' '),
    writeEndFrame,
    readableToFrame,
  };
}

export interface RegisterNarrativeTextOpts {
  id: string;
  text: string;
  fromFrame: number;
  writeEndFrame?: number;
  toFrame: number;
  fontSize: number;
  box: Box4;
  pass?: boolean;
  width?: number;
  safeBottom?: number;
}

export function registerNarrativeText(manifest: ManifestBuilder, opts: RegisterNarrativeTextOpts): void {
  const {id, text, fromFrame, toFrame, fontSize, box, pass = false, width, safeBottom} = opts;
  const writeEndFrame = opts.writeEndFrame ?? fromFrame;
  if (!pass) {
    if (fontSize < 40) {
      throw new Error(`Narrative text "${id}" requires fontSize >= 40px (got ${fontSize})`);
    }
    if (box[0] < 0 || box[1] < 0) {
      throw new Error(`Narrative text "${id}" box [${box.join(',')}] has negative coordinates`);
    }
    if (width !== undefined && box[2] > width) {
      throw new Error(`Narrative text "${id}" box right ${box[2]} exceeds width ${width}`);
    }
    if (safeBottom !== undefined && box[3] > safeBottom) {
      throw new Error(`Narrative text "${id}" box bottom ${box[3]} exceeds safeBottom ${safeBottom}`);
    }
    const visibleSec = (toFrame - writeEndFrame + 1) / 30;
    const reqSec = requiredReadSeconds(text);
    if (visibleSec + 1e-6 < reqSec) {
      throw new Error(
        `Narrative text "${id}" ("${text}"): visible ${visibleSec.toFixed(2)}s < required ${reqSec.toFixed(2)}s`
      );
    }
  }
  manifest.text({
    id,
    text,
    fromFrame,
    writeEndFrame,
    toFrame,
    fontSize,
    box,
    ...(pass ? {pass: true} : {}),
  });
}

export function registerBriefingText(
  manifest: ManifestBuilder,
  spec: BriefingBarSpec,
  zones: NarrativeZones,
  opts: {fontSize?: number} = {}
): void {
  const width = zones.stage[2];
  const layout = getBriefingLayout(spec, width);
  const box =
    spec.placement === 'top-center'
      ? zones.topCenter
      : spec.placement === 'mid-left'
        ? zones.midLeft
        : zones.topLeft;
  const fontSize = Math.max(40, opts.fontSize !== undefined ? Math.min(opts.fontSize, layout.minFontSize) : layout.minFontSize);
  registerNarrativeText(manifest, {
    id: spec.id,
    text: layout.fullText,
    fromFrame: spec.fromFrame,
    writeEndFrame: layout.writeEndFrame,
    toFrame: layout.readableToFrame,
    fontSize,
    box,
    width,
    safeBottom: zones.stage[3],
  });
}

export function registerMilestoneText(
  manifest: ManifestBuilder,
  spec: MilestoneCardSpec,
  zones: NarrativeZones,
  opts: {fontSize?: number} = {}
): void {
  const width = zones.stage[2];
  const layout = getMilestoneLayout(spec, width);
  const fontSize = Math.max(40, opts.fontSize !== undefined ? Math.min(opts.fontSize, layout.minFontSize) : layout.minFontSize);
  registerNarrativeText(manifest, {
    id: spec.id,
    text: layout.fullText,
    fromFrame: spec.fromFrame,
    writeEndFrame: layout.writeEndFrame,
    toFrame: layout.readableToFrame,
    fontSize,
    box: zones.milestoneLeft,
    width,
    safeBottom: zones.stage[3],
  });
}

export function registerStampText(
  manifest: ManifestBuilder,
  spec: ChronicleStampSpec,
  zones: NarrativeZones,
  opts: {fontSize?: number} = {}
): void {
  const width = zones.stage[2];
  const layout = getStampLayout(spec, width);
  const box = spec.variant === 'location-dash' ? zones.topRight : zones.topLeft;
  const fontSize = Math.max(40, opts.fontSize !== undefined ? Math.min(opts.fontSize, layout.minFontSize) : layout.minFontSize);
  registerNarrativeText(manifest, {
    id: spec.id,
    text: layout.fullText,
    fromFrame: spec.fromFrame,
    writeEndFrame: layout.writeEndFrame,
    toFrame: layout.readableToFrame,
    fontSize,
    box,
    width,
    safeBottom: zones.stage[3],
  });
  if (spec.variant === 'chapter-era' && spec.disclaimerTag) {
    registerNarrativeText(manifest, {
      id: `${spec.id}-disclaimer`,
      text: spec.disclaimerTag,
      fromFrame: spec.fromFrame,
      writeEndFrame: layout.writeEndFrame,
      toFrame: layout.readableToFrame,
      fontSize: layout.disclaimerSize ?? 24,
      box: zones.topLeft,
      pass: true,
    });
  }
}

export function registerStatHudText(
  manifest: ManifestBuilder,
  spec: LiveStatHudSpec,
  zones: NarrativeZones
): void {
  const width = zones.stage[2];
  const exitLag = spec.toFrame - spec.fromFrame > 18 ? 8 : 0;
  const readableToFrame = Math.max(spec.fromFrame, spec.toFrame - exitLag);
  const writeEndFrame = Math.min(readableToFrame, spec.fromFrame + 10);

  if (spec.variant === 'single-ticker') {
    const [x0, y0] = zones.topLeft;
    const text = spec.entries
      .map((entry) => {
        const sample = evalStatSeries(readableToFrame, entry.keys, entry.mode);
        const formatted =
          sample.displayOverride ??
          formatStatNumber(sample.value, {
            prefix: entry.prefix,
            suffix: entry.suffix,
            decimals: entry.decimals ?? 0,
            groupThousands: entry.groupThousands ?? false,
          });
        return `${entry.label} ${formatted}`;
      })
      .join(' ');
    registerNarrativeText(manifest, {
      id: spec.id,
      text,
      fromFrame: spec.fromFrame,
      writeEndFrame,
      toFrame: readableToFrame,
      fontSize: 40,
      box: [x0, Math.max(24, y0 - 24), Math.min(width, x0 + 580), Math.max(24, y0 - 24) + 100],
      width,
      safeBottom: zones.stage[3],
    });
    return;
  }

  const leftSample = evalStatSeries(readableToFrame, spec.left.keys, 'linear');
  const rightSample = evalStatSeries(readableToFrame, spec.right.keys, 'linear');
  const parts = [
    spec.title,
    `${spec.left.label} ${leftSample.displayOverride ?? formatStatNumber(leftSample.value, {decimals: spec.left.decimals ?? 2})}`,
    `${spec.right.label} ${rightSample.displayOverride ?? formatStatNumber(rightSample.value, {decimals: spec.right.decimals ?? 2})}`,
  ];
  if (spec.yearKeys) {
    const ySample = evalStatSeries(readableToFrame, spec.yearKeys, 'linear');
    parts.push(ySample.displayOverride ?? formatStatNumber(Math.round(ySample.value)));
  }
  if (spec.subCounter) {
    const subSample = evalStatSeries(readableToFrame, spec.subCounter.keys, 'linear');
    parts.push(
      spec.subCounter.label,
      subSample.displayOverride ??
        formatStatNumber(Math.round(subSample.value), {
          suffix: spec.subCounter.unit ? ` ${spec.subCounter.unit}` : '',
          groupThousands: true,
        })
    );
  }
  registerNarrativeText(manifest, {
    id: spec.id,
    text: parts.join(' '),
    fromFrame: spec.fromFrame,
    writeEndFrame,
    toFrame: readableToFrame,
    fontSize: 40,
    box: zones.topRight,
    width,
    safeBottom: zones.stage[3],
  });
}
