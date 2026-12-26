import React from 'react';
import {Armor, WarFlags} from './Armor';
import {BambooRods} from './Hardware';
import {Head, type PuppetHeadwear} from './Head';
import {Arm, Leg, type PuppetHandProp} from './Limbs';
import type {Paint} from './materials';
import type {ResolvedPose} from './pose';

type Props = {
  pose: ResolvedPose;
  flags: boolean;
  rods: boolean;
  headwear?: PuppetHeadwear;
  handProp?: PuppetHandProp;
  softness: number;
  paint: Paint;
};

export function Silhouette({pose, flags, rods, headwear = 'general', handProp = 'none', softness, paint}: Props) {
  return (
    <>
      {flags && <WarFlags paint={paint} flags={pose.flags} />}
      {rods && paint && <BambooRods rods={pose.rods} softness={softness} />}
      {pose.legs.map(leg => <Leg key={leg.side} paint={paint} leg={leg} />)}
      <Arm paint={paint} arm={pose.left} tone="accent" />
      <Head paint={paint} angle={pose.head} plume={pose.plume} headwear={headwear} />
      <Armor paint={paint} />
      <Arm paint={paint} arm={pose.right} tone="main" handProp={handProp} />
    </>
  );
}
