import React from 'react';
import type {Scene} from '../plan';
import {CompareLayout} from './CompareLayout';
import {EndLayout} from './EndLayout';
import {ListLayout} from './ListLayout';
import {PointLayout} from './PointLayout';
import {QuoteLayout} from './QuoteLayout';
import {StatLayout} from './StatLayout';
import {StepsLayout} from './StepsLayout';
import {TimelineLayout} from './TimelineLayout';
import {TitleLayout} from './TitleLayout';
import type {LayoutCtx} from './types';

export const SceneView: React.FC<{scene: Scene; ctx: LayoutCtx}> = ({scene, ctx}) => {
  switch (scene.type) {
    case 'title':
      return <TitleLayout scene={scene} ctx={ctx} />;
    case 'point':
      return <PointLayout scene={scene} ctx={ctx} />;
    case 'list':
      return <ListLayout scene={scene} ctx={ctx} />;
    case 'compare':
      return <CompareLayout scene={scene} ctx={ctx} />;
    case 'steps':
      return <StepsLayout scene={scene} ctx={ctx} />;
    case 'stat':
      return <StatLayout scene={scene} ctx={ctx} />;
    case 'timeline':
      return <TimelineLayout scene={scene} ctx={ctx} />;
    case 'quote':
      return <QuoteLayout scene={scene} ctx={ctx} />;
    case 'end':
      return <EndLayout scene={scene} ctx={ctx} />;
  }
};
