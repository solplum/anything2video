import React from 'react';
import {Root as ChalkboardDemoRoot} from './demos/chalkboard/Film';
import {Root as KineticDemoRoot} from './demos/kinetic-type/Film';

export const Root: React.FC = () => (
  <>
    <ChalkboardDemoRoot />
    <KineticDemoRoot />
  </>
);
