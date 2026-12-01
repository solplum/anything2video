import React from 'react';
import {Root as ChalkboardDemoRoot} from './demos/chalkboard/Film';
import {Root as DarkTechDemoRoot} from './demos/dark-tech/Film';
import {Root as FlatDemoRoot} from './demos/flat/Film';
import {Root as GuofengDemoRoot} from './demos/guofeng/Film';
import {Root as KineticDemoRoot} from './demos/kinetic-type/Film';
import {Root as PaperCollageDemoRoot} from './demos/paper-collage/Film';
import {Root as PrintDemoRoot} from './demos/print/Film';
import {Root as RetroCrtDemoRoot} from './demos/retro-crt/Film';
import {Root as SandDemoRoot} from './demos/sand/Film';
import {Root as SketchDemoRoot} from './demos/sketch/Film';

export const Root: React.FC = () => (
  <>
    <ChalkboardDemoRoot />
    <KineticDemoRoot />
    <SandDemoRoot />
    <GuofengDemoRoot />
    <SketchDemoRoot />
    <PrintDemoRoot />
    <DarkTechDemoRoot />
    <RetroCrtDemoRoot />
    <FlatDemoRoot />
    <PaperCollageDemoRoot />
  </>
);
