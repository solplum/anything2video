import React from 'react';
import {Img, staticFile} from 'remotion';
import type {AssetRecord, AssetsManifest} from '../types';

export type HybridPlateKind = 'image' | 'ai-image';

export type ResolvedHybridPlate = AssetRecord & {
  readonly kind: HybridPlateKind;
  readonly publicPath: string;
};

export function resolveHybridPlate(
  assetsManifest: AssetsManifest | undefined,
  assetId: string,
  opts: {allowedKinds?: readonly HybridPlateKind[]} = {}
): ResolvedHybridPlate {
  const trimmed = assetId.trim();
  if (!trimmed) {
    throw new Error('resolveHybridPlate() requires a non-empty assetId');
  }
  if (!assetsManifest || assetsManifest.policy === 'procedural') {
    throw new Error(
      `Hybrid plate "${trimmed}" requires staged assets (--allow-ai-images or --assets-dir); procedural policy cannot render character plates`
    );
  }
  const asset = assetsManifest.assets.find((entry) => entry.id === trimmed);
  if (!asset) {
    throw new Error(`Hybrid plate "${trimmed}" not found in assetsManifest`);
  }
  const allowedKinds = opts.allowedKinds ?? (['image', 'ai-image'] as const);
  if (asset.kind !== 'image' && asset.kind !== 'ai-image') {
    throw new Error(`Hybrid plate "${trimmed}" must be image or ai-image, received "${asset.kind}"`);
  }
  if (!allowedKinds.includes(asset.kind)) {
    throw new Error(`Hybrid plate "${trimmed}" kind "${asset.kind}" is not allowed here`);
  }
  if (asset.kind === 'ai-image' && assetsManifest.policy !== 'ai-images' && assetsManifest.policy !== 'hybrid') {
    throw new Error(
      `AI hybrid plate "${trimmed}" requires policy "ai-images" or "hybrid" (got "${assetsManifest.policy}")`
    );
  }
  if (asset.kind === 'image' && assetsManifest.policy !== 'real-assets' && assetsManifest.policy !== 'hybrid') {
    throw new Error(
      `User asset plate "${trimmed}" requires policy "real-assets" or "hybrid" (got "${assetsManifest.policy}")`
    );
  }
  if (!asset.publicPath) {
    throw new Error(`Hybrid plate "${trimmed}" is missing staged publicPath`);
  }
  return {
    ...asset,
    kind: asset.kind,
    publicPath: asset.publicPath,
  };
}

export interface DeterministicStagedPlateProps {
  readonly publicPath: string;
  readonly width: number;
  readonly height: number;
  readonly preserveAspectRatio?: string;
  readonly opacity?: number;
  readonly filter?: string;
  readonly mixBlendMode?: React.CSSProperties['mixBlendMode'];
  readonly style?: React.CSSProperties;
}

/**
 * Combines a 1x1 hidden Remotion <Img> (to participate in delayRender decoding)
 * with a stateless <svg><image> element so Chromium ImageQualityController
 * never produces cold/warm pixel drift under camera or parallax transforms.
 */
export const DeterministicStagedPlate: React.FC<DeterministicStagedPlateProps> = ({
  publicPath,
  width,
  height,
  preserveAspectRatio = 'xMidYMid meet',
  opacity = 1,
  filter,
  mixBlendMode,
  style,
}) => {
  const src = staticFile(publicPath);
  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        opacity,
        filter,
        mixBlendMode,
        ...style,
      }}
    >
      <Img
        src={src}
        alt=""
        aria-hidden
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1,
          height: 1,
          opacity: 0.01,
          pointerEvents: 'none',
        }}
      />
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{display: 'block', overflow: 'visible'}}
      >
        <image href={src} x={0} y={0} width={width} height={height} preserveAspectRatio={preserveAspectRatio} />
      </svg>
    </div>
  );
};
