import React from 'react';
import {TUNABLES} from '../tunables';
import {createRenderer, type SkyFrame} from './renderer';

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

export const AtmosphereCanvas: React.FC<SkyFrame> = (props) => {
  const browser = React.useSyncExternalStore(subscribe, client, server);
  return browser ? <Canvas {...props} /> : <StaticSky {...props} />;
};

const Canvas: React.FC<SkyFrame> = (props) => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const renderer = React.useRef<ReturnType<typeof createRenderer> | null>(null);
  const [lost, setLost] = React.useState(false);
  React.useLayoutEffect(() => {
    const canvas = ref.current!;
    const onLoss = () => setLost(true);
    renderer.current = createRenderer(canvas);
    canvas.addEventListener('webglcontextlost', onLoss);
    return () => {
      canvas.removeEventListener('webglcontextlost', onLoss);
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);
  // No async assets. Submit the complete frame in the same commit as the SVG.
  React.useLayoutEffect(() => renderer.current!.draw(props), [props]);
  if (lost) throw new Error('SilhouetteStage lost its WebGL2 context');
  return <canvas aria-hidden ref={ref} width={props.width} height={props.height}
    style={{position: 'absolute', inset: 0, display: 'block'}} />;
};

const StaticSky: React.FC<SkyFrame> = ({width, height, projection: p, mood, optics}) => {
  const id = React.useId().replace(/[^\w-]/g, '');
  const y = -Math.tan(optics.elevation * Math.PI / 180) * p.focal;
  const span = width + height;
  return (
    <svg aria-hidden width={width} height={height} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id={`sky-${id}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={-p.focal * 0.62} y2={0}>
          <stop stopColor={mood.bgTop} />
          <stop offset=".45" stopColor={mood.bgMid} />
          <stop offset="1" stopColor={mood.bgHorizon} />
        </linearGradient>
        <radialGradient id={`halo-${id}`}>
          <stop stopColor={mood.rimLight} />
          <stop offset="1" stopColor={mood.accentSoft} stopOpacity={0} />
        </radialGradient>
      </defs>
      <g transform={`translate(${p.x} ${p.y}) rotate(${p.angle * 180 / Math.PI})`}>
        <rect x={-span} y={-span} width={span * 2} height={span * 2} fill={`url(#sky-${id})`} />
        <circle cy={y} r={p.focal * 0.42} fill={`url(#halo-${id})`} />
        {y <= 0 && <circle cy={y} r={p.focal * TUNABLES.sky.sunRadius} fill={mood.rimLight} />}
      </g>
    </svg>
  );
};
