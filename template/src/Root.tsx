import React from 'react';
import {Root as ChalkboardDemoRoot} from './demos/chalkboard/Film';
import {Root as GuofengDemoRoot} from './demos/guofeng/Film';
import {Root as KineticDemoRoot} from './demos/kinetic-type/Film';
import {Root as SandDemoRoot} from './demos/sand/Film';

export const Root: React.FC = () => (
  <>
    <ChalkboardDemoRoot />
    <KineticDemoRoot />
    <SandDemoRoot />
    <GuofengDemoRoot />
  </>
);
