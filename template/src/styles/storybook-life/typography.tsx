import React from 'react';
import {ChronicleStamp, type ChronicleStampSpec} from '../../core/narrative';

export const StorybookDateStamp: React.FC<{
  readonly id: string;
  readonly dateText: string;
  readonly subText: string;
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly accentColor?: string;
}> = ({id, dateText, subText, fromFrame, toFrame, accentColor = '#E4BA68'}) => {
  const spec: ChronicleStampSpec = {
    variant: 'date-countdown',
    id,
    dateText,
    subText,
    fromFrame,
    toFrame,
    accentColor,
  };
  return <ChronicleStamp spec={spec} />;
};
