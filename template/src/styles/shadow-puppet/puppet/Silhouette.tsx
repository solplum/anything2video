import React from 'react';
import {Armor, WarFlags} from './Armor';
import {BambooRods} from './Hardware';
import {Head} from './Head';
import {Arm, Leg} from './Limbs';
import type {Paint} from './materials';
import type {ResolvedPose} from './pose';

type Props = {
  pose: ResolvedPose;
  flags: boolean;
  rods: boolean;
  softness: number;
  paint: Paint;
};

export function Silhouette({pose, flags, rods, softness, paint}: Props) {
  return (
    <>
      {flags && <WarFlags paint={paint} flags={pose.flags} />}
      {rods && paint && <BambooRods rods={pose.rods} softness={softness} />}
      {pose.legs.map(leg => <Leg key={leg.side} paint={paint} leg={leg} />)}
      <Arm paint={paint} arm={pose.left} tone="accent" />
      <Head paint={paint} angle={pose.head} plume={pose.plume} />
      <Armor paint={paint} />
      <Arm paint={paint} arm={pose.right} tone="main" />
    </>
  );
}
