import React from 'react';
import type {StyleId} from './plan';

export const InsideCardCtx = React.createContext<boolean>(false);

export type ThemePalette = {
  bg: string;
  ink: string;
  muted: string;
  accent: string;
  accent2: string;
  accent3: string;
  onCard?: string;
  cardBg?: string;
};

export type HeadingProps = {
  text: string;
  N: number;
  f0: number;
  x: number;
  y: number;
  maxW: number;
  size?: number;
  align?: 'left' | 'center';
  color?: string;
  delay?: number;
  seed?: number;
};

export type BodyProps = {
  text: string;
  N: number;
  f0: number;
  x: number;
  y: number;
  maxW: number;
  size?: number;
  align?: 'left' | 'center';
  color?: string;
  delay?: number;
  lineHeight?: number;
  singleLine?: boolean;
};

export type CardProps = {
  N: number;
  f0: number;
  x: number;
  y: number;
  w: number;
  h: number;
  delay?: number;
  accentColor?: string;
  highlight?: boolean;
  seed?: number;
  children?: React.ReactNode;
};

export type ConnectorProps = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  N: number;
  f0: number;
  delay?: number;
  dur?: number;
  color?: string;
  arrow?: boolean;
};

export type IconProps = {
  name?: string;
  size?: number;
  N: number;
  f0: number;
  delay?: number;
  color?: string;
};

export type StatNumberProps = {
  value: number;
  decimals?: number;
  prefix?: string;
  unit?: string;
  N: number;
  f0: number;
  x: number;
  y: number;
  maxW: number;
  size?: number;
  seed?: number;
};

export type BadgeProps = {
  text: string;
  N: number;
  f0: number;
  x: number;
  y: number;
  color?: string;
  delay?: number;
};

export type Theme = {
  id: StyleId;
  palette: ThemePalette;
  fonts: {
    heading: string;
    body: string;
    num: string;
  };
  Background: React.FC<{N: number}>;
  PostOverlay: React.FC<{N: number}>;
  Heading: React.FC<HeadingProps>;
  Body: React.FC<BodyProps>;
  Card: React.FC<CardProps>;
  Connector: React.FC<ConnectorProps>;
  Icon: React.FC<IconProps>;
  SceneTransition: React.FC<{
    N: number;
    from: number;
    to: number;
    isFirst: boolean;
    isLast: boolean;
    children: React.ReactNode;
  }>;
  Subtitle: React.FC<{text: string}>;
  StatNumber: React.FC<StatNumberProps>;
  Badge: React.FC<BadgeProps>;
};
