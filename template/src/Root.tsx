import React from 'react';
import catalog from '../../styles/catalog.json';
import {Root as ChalkboardDemoRoot} from './demos/chalkboard/Film';
import {Root as SandDemoRoot} from './demos/sand/Film';
import {Root as PaperCollageDemoRoot} from './demos/paper-collage/Film';
import {Root as GuofengDemoRoot} from './demos/guofeng/Film';
import {Root as ShadowPuppetDemoRoot} from './demos/shadow-puppet/Film';
import {Root as WoodcutPrintDemoRoot} from './demos/woodcut-print/Film';
import {Root as JojoDemoRoot} from './demos/jojo/Film';
import {Root as PixelRpgDemoRoot} from './demos/pixel-rpg/Film';
import {Root as CelCartoonDemoRoot} from './demos/cel-cartoon/Film';
import {Root as KineticTypeDemoRoot} from './demos/kinetic-type/Film';
import {Root as SketchPlotterDemoRoot} from './demos/sketch-plotter/Film';
import {Root as RetroCrtDemoRoot} from './demos/retro-crt/Film';
import {Root as AnatomyDemoRoot} from './demos/anatomy/Film';
import {Root as MathFieldDemoRoot} from './demos/math-field/Film';
import {Root as DioramaDemoRoot} from './demos/diorama/Film';
import {Root as ArchiveDossierDemoRoot} from './demos/archive-dossier/Film';
import {Root as GlassProductDemoRoot} from './demos/glass-product/Film';
import {Root as NoirCinemaDemoRoot} from './demos/noir-cinema/Film';
import {Root as WarChronicleDemoRoot} from './demos/war-chronicle/Film';
import {Root as ArchivalParallaxDemoRoot} from './demos/archival-parallax/Film';

const demos: Record<string, React.FC<{compositionId?: string}>> = {
  chalkboard: ChalkboardDemoRoot,
  sand: SandDemoRoot,
  'paper-collage': PaperCollageDemoRoot,
  guofeng: GuofengDemoRoot,
  'shadow-puppet': ShadowPuppetDemoRoot,
  'woodcut-print': WoodcutPrintDemoRoot,
  jojo: JojoDemoRoot,
  'pixel-rpg': PixelRpgDemoRoot,
  'cel-cartoon': CelCartoonDemoRoot,
  'kinetic-type': KineticTypeDemoRoot,
  'sketch-plotter': SketchPlotterDemoRoot,
  'retro-crt': RetroCrtDemoRoot,
  anatomy: AnatomyDemoRoot,
  'math-field': MathFieldDemoRoot,
  diorama: DioramaDemoRoot,
  'archive-dossier': ArchiveDossierDemoRoot,
  'glass-product': GlassProductDemoRoot,
  'noir-cinema': NoirCinemaDemoRoot,
  'war-chronicle': WarChronicleDemoRoot,
  'archival-parallax': ArchivalParallaxDemoRoot,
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
