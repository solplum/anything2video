import React from 'react';

export interface PortalRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PortalWindowProps {
  readonly rect: PortalRect;
  readonly children: React.ReactNode;
}

/**
 * Spatial clipping portal for cross-frame morphing inside an SVG world stage.
 * Uses React.useId() so parallel or stacked portals never collide in Chromium.
 */
export const PortalWindow: React.FC<PortalWindowProps> = ({rect, children}) => {
  const clipId = React.useId();
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <rect x={rect.x} y={rect.y} width={rect.width} height={rect.height} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>{children}</g>
    </>
  );
};

export interface PortalPanel {
  readonly id: string;
  readonly rect: PortalRect;
  readonly renderBackdrop?: () => React.ReactNode;
  readonly renderSubject?: () => React.ReactNode;
}

export interface SplitPortalLayerProps {
  readonly panels: readonly PortalPanel[];
}

/**
 * Renders an ordered set of spatially clipped panels where a single moving subject
 * straddling adjacent panel seams appears in each panel's native visual medium simultaneously.
 */
export const SplitPortalLayer: React.FC<SplitPortalLayerProps> = ({panels}) => {
  return (
    <>
      {panels.map((panel) => (
        <PortalWindow key={panel.id} rect={panel.rect}>
          {panel.renderBackdrop?.()}
          {panel.renderSubject?.()}
        </PortalWindow>
      ))}
    </>
  );
};
