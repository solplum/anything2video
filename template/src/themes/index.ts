import type {StyleId} from '../plan';
import type {Theme} from '../theme';
import {chalkboardTheme} from './chalkboard';
import {darkTechTheme} from './darkTech';
import {flatTheme} from './flat';
import {guofengTheme} from './guofeng';
import {kineticTypeTheme} from './kineticType';
import {paperCollageTheme} from './paperCollage';
import {printTheme} from './print';
import {retroCrtTheme} from './retroCrt';
import {sandTheme} from './sand';
import {sketchTheme} from './sketch';

export const THEMES: Record<StyleId, Theme> = {
  chalkboard: chalkboardTheme,
  sand: sandTheme,
  guofeng: guofengTheme,
  sketch: sketchTheme,
  'dark-tech': darkTechTheme,
  flat: flatTheme,
  'retro-crt': retroCrtTheme,
  'paper-collage': paperCollageTheme,
  'kinetic-type': kineticTypeTheme,
  print: printTheme,
};
