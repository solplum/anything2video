import React from 'react';
import catalog from '../../styles/catalog.json';
import {Root as ChalkboardDemoRoot} from './demos/chalkboard/Film';
import {Root as PaperCollageDemoRoot} from './demos/paper-collage/Film';
import {Root as PopUpBookDemoRoot} from './demos/popup-book/Film';
import {Root as GuofengDemoRoot} from './demos/guofeng/Film';
import {Root as ShadowPuppetDemoRoot} from './demos/shadow-puppet/Film';
import {Root as MineralScrollDemoRoot} from './demos/mineral-scroll/Film';
import {Root as JojoDemoRoot} from './demos/jojo/Film';
import {Root as PixelRpgDemoRoot} from './demos/pixel-rpg/Film';
import {Root as CelCartoonDemoRoot} from './demos/cel-cartoon/Film';
import {Root as KineticTypeDemoRoot} from './demos/kinetic-type/Film';
import {Root as SketchPlotterDemoRoot} from './demos/sketch-plotter/Film';
import {Root as AnatomyDemoRoot} from './demos/anatomy/Film';
import {Root as MathFieldDemoRoot} from './demos/math-field/Film';
import {Root as DioramaDemoRoot} from './demos/diorama/Film';
import {Root as GlassProductDemoRoot} from './demos/glass-product/Film';
import {Root as NoirCinemaDemoRoot} from './demos/noir-cinema/Film';
import {Root as PrismSizzleDemoRoot} from './demos/prism-sizzle/Film';
import {Root as StudioHostDemoRoot} from './demos/studio-host/Film';
import {Root as WarChronicleDemoRoot} from './demos/war-chronicle/Film';
import {Root as ArchivalParallaxDemoRoot} from './demos/archival-parallax/Film';
import {Root as EpochGalleryDemoRoot} from './demos/epoch-gallery/Film';
import {Root as SilhouetteCinemaDemoRoot} from './demos/silhouette-cinema/Film';
import {Root as SciFiChronicleDemoRoot} from './demos/sci-fi-chronicle/Film';
import {Root as StorybookLifeDemoRoot} from './demos/storybook-life/Film';
import {Root as ParticleEchoDemoRoot} from './demos/particle-echo/Film';
import {Root as EpicDonghuaDemoRoot} from './demos/epic-donghua/Film';

const demos: Record<string, React.FC<{compositionId?: string}>> = {
  chalkboard: ChalkboardDemoRoot,
  'paper-collage': PaperCollageDemoRoot,
  'popup-book': PopUpBookDemoRoot,
  guofeng: GuofengDemoRoot,
  'shadow-puppet': ShadowPuppetDemoRoot,
  'mineral-scroll': MineralScrollDemoRoot,
  jojo: JojoDemoRoot,
  'pixel-rpg': PixelRpgDemoRoot,
  'cel-cartoon': CelCartoonDemoRoot,
  'kinetic-type': KineticTypeDemoRoot,
  'sketch-plotter': SketchPlotterDemoRoot,
  anatomy: AnatomyDemoRoot,
  'math-field': MathFieldDemoRoot,
  diorama: DioramaDemoRoot,
  'glass-product': GlassProductDemoRoot,
  'noir-cinema': NoirCinemaDemoRoot,
  'prism-sizzle': PrismSizzleDemoRoot,
  'studio-host': StudioHostDemoRoot,
  'war-chronicle': WarChronicleDemoRoot,
  'archival-parallax': ArchivalParallaxDemoRoot,
  'epoch-gallery': EpochGalleryDemoRoot,
  'silhouette-cinema': SilhouetteCinemaDemoRoot,
  'sci-fi-chronicle': SciFiChronicleDemoRoot,
  'storybook-life': StorybookLifeDemoRoot,
  'particle-echo': ParticleEchoDemoRoot,
  'epic-donghua': EpicDonghuaDemoRoot,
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
