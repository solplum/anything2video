import type {Theme} from '../theme';

export type LayoutCtx = {
  theme: Theme;
  N: number;
  f0: number;
  to: number;
  sentenceStarts: number[];
  topic: string;
};

export const sceneF0For = (sentenceStarts: number[], f0: number, sentenceOffset: number): number => {
  if (sentenceOffset < 0 || sentenceOffset >= sentenceStarts.length) return f0;
  return sentenceStarts[sentenceOffset];
};
