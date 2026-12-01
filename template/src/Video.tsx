import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {Fonts} from './common/Fonts';
import {SceneView} from './layouts';
import type {RenderProps} from './plan';
import {THEMES} from './themes';

export const Video: React.FC<RenderProps> = ({plan, timeline, style}) => {
  const N = useCurrentFrame() + 1;
  const theme = THEMES[style];
  if (!theme) throw new Error(`Unknown style: ${style}`);

  let activeSub = '';
  for (const s of timeline.sentences) {
    if (N < s.from - 2 || N > s.to + 2) continue;
    for (const sub of s.subs) {
      if (N >= sub.from && N <= sub.to) {
        activeSub = sub.text;
        break;
      }
    }
    if (activeSub) break;
  }

  const activeIdx = timeline.sceneSpans.findIndex((sp) => N >= sp.from && N <= sp.to);
  const activeSpan = activeIdx >= 0 ? timeline.sceneSpans[activeIdx] : null;
  const inWipe =
    style === 'sand' &&
    activeSpan !== null &&
    activeIdx < plan.scenes.length - 1 &&
    activeSpan.to - activeSpan.from > 20 &&
    N >= activeSpan.to - 13;

  const renderScene = (idx: number, frameN: number) => {
    const scene = plan.scenes[idx];
    const span = timeline.sceneSpans[idx];
    if (!scene || !span) return null;
    const sentenceStarts = timeline.sentences
      .slice(span.sentenceStartIdx, span.sentenceStartIdx + span.sentenceCount)
      .map((s) => s.from);
    return (
      <theme.SceneTransition
        key={`${scene.id}-${idx === activeIdx ? 'top' : 'under'}`}
        N={frameN}
        from={span.from}
        to={span.to}
        isFirst={idx === 0}
        isLast={idx === plan.scenes.length - 1}
      >
        <SceneView scene={scene} ctx={{theme, N: frameN, f0: span.from, to: span.to, sentenceStarts, topic: plan.topic}} />
      </theme.SceneTransition>
    );
  };

  const nextSpan = activeIdx >= 0 ? timeline.sceneSpans[activeIdx + 1] : null;
  const underFrame = nextSpan ? Math.min(nextSpan.to, nextSpan.from + 18) : 1;

  return (
    <AbsoluteFill style={{backgroundColor: theme.palette.bg}}>
      <Fonts />
      <Audio src={staticFile('audio.wav')} />
      <theme.Background N={N} />
      {inWipe && nextSpan && renderScene(activeIdx + 1, underFrame)}
      {activeIdx >= 0 && renderScene(activeIdx, N)}
      <theme.PostOverlay N={N} />
      <theme.Subtitle text={activeSub} />
    </AbsoluteFill>
  );
};
