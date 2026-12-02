import React from 'react';
import catalog from '../../styles/catalog.json';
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

const demos: Record<string, React.FC<{compositionId?: string}>> = {
  chalkboard: ChalkboardDemoRoot,
  'dark-tech': DarkTechDemoRoot,
  flat: FlatDemoRoot,
  guofeng: GuofengDemoRoot,
  'kinetic-type': KineticDemoRoot,
  'paper-collage': PaperCollageDemoRoot,
  print: PrintDemoRoot,
  'retro-crt': RetroCrtDemoRoot,
  sand: SandDemoRoot,
  sketch: SketchDemoRoot,
};

export const Root: React.FC = () => (
  <>
    {catalog.styles
      .filter((style) => style.implemented)
      .map(({id}) => {
        const Demo = demos[id];
        if (!Demo) throw new Error(`Missing Studio demo for ${id}`);
        return <Demo key={id} compositionId={id} />;
      })}
  </>
);
