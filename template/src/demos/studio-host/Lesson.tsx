import React from 'react';
import {FONT_SANS, type BuildManifestContext, type ScriptJson, type TimeHelper} from '../../core';
import {CodeStreamWindow, GlassSpaceStage} from '../../styles/glass-product';
import {STUDIO_COLORS, type StudioShot} from '../../styles/studio-host';
import script from './script.json';
import timeline from './timeline.json';

export const defaults = {defaultScript: script as ScriptJson, defaultTimeline: timeline};

const steps = {
  choose: {title: 'Pick a workspace', commands: ['dsh web', 'dsh tui']},
  once: {title: 'Run a single request', commands: ['dsh headless "run the tests"']},
  verify: {title: 'Check the profile options', commands: ['dsh --help', 'dsh web --help']},
} as const;

type Step = keyof typeof steps;

function stream(time: TimeHelper, id: Step) {
  const {from} = time.beat(id);
  const secondLine = () => id === 'choose'
    ? time.mark('tui', {beatId: id})
    : time.mark('For example', {beatId: id}) - 12;
  return steps[id].commands.map((text, i) => {
    const startFrame = i ? secondLine() : from + 12;
    const endFrame = startFrame + (id === 'once' ? 78 : 21);
    return {text, startFrame, endFrame};
  });
}

export function terminalShot(time: TimeHelper, id: Step, hostPip = false): StudioShot {
  const {from, to} = time.beat(id);
  const lines = stream(time, id);
  return {
    kind: 'procedural', from, to, hostPip,
    render: () => <GlassSpaceStage stageSize={{width: 1920, height: 1080, safeBottom: 816}}>
      <div style={{position: 'absolute', left: 140, top: 132, fontFamily: FONT_SANS}}>
        <div style={{color: STUDIO_COLORS.mint, fontSize: 26, letterSpacing: 5, fontWeight: 650}}>DSH   /   COMMAND LINE</div>
        <div style={{color: STUDIO_COLORS.paper, fontSize: 68, fontWeight: 700, marginTop: 8}}>{steps[id].title}</div>
      </div>
      <CodeStreamWindow x={140} y={325} width={1240} height={340} size={48} title="Terminal"
        startFrame={from} endFrame={to} lines={lines} impactFrames={lines.map(line => line.endFrame)} />
    </GlassSpaceStage>,
  };
}

export function lessonManifest({manifest, time}: BuildManifestContext, includeChoice: boolean) {
  const ids: Step[] = includeChoice ? ['choose', 'once', 'verify'] : ['once', 'verify'];
  for (const id of ids) {
    const {from, to} = time.beat(id);
    manifest.text({id, text: steps[id].title, fontSize: 68, fromFrame: from, writeEndFrame: from, toFrame: to,
      box: [140, 175, 1380, 278]});
    stream(time, id).forEach(({text, startFrame, endFrame}, i) => {
      manifest.text({id: id + '-' + i, text, fontSize: 48, fromFrame: startFrame, writeEndFrame: endFrame,
        toFrame: to, box: [242, 404 + i * 68, 1360, 471 + i * 68]});
      manifest.event({type: 'code_type', frame: startFrame, gain: 0.16, pan: -0.13});
    });
  }
  manifest.event({type: 'glass_tap', frame: time.beat('help').from + 5, gain: 0.18, pan: 0.23});
}
