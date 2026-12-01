import React from 'react';
import {
  ManifestBuilder,
  cameraAt,
  defineFilm,
  seg,
  useFilm,
  type CameraKeyframe,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  CalloutLeader,
  CircledIndex,
  CrossHatch,
  DimensionLine,
  DraftingSheetStage,
  NotebookPageTurn,
  PenPath,
  PenText,
  SKETCH_COLORS,
  SketchSubtitles,
  emitSketchLineEvents,
} from '../../styles/sketch';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: '圆珠笔为什么既不漏墨也不堵墨',
  title: '圆珠笔为什么既不漏墨也不堵墨',
  mood: 'knowledge',
  sources: [],
  beats: [
    {
      id: 'B01',
      intent: '提出圆珠笔既必须留缝出墨、又不能直接漏光墨水的工程矛盾',
      sourceIds: [],
      visual: 'Sheet 01 绘出放大笔尖剖面与铜座交叉排线阴影',
      narration: ['这支笔其实每天都在解一道矛盾题：'],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 90,
  sentences: [
    {
      id: 'S01',
      beatId: 'B01',
      from: 10,
      to: 80,
      text: '这支笔其实每天都在解一道矛盾题：',
      subs: [{from: 10, to: 80, text: '这支笔其实每天都在解一道矛盾题：', chars: [10]}],
    },
  ],
  beats: [{id: 'B01', intent: '开场', from: 1, to: 90, sentenceStartIdx: 0, sentenceCount: 1}],
};

const CAM_KEYS: CameraKeyframe[] = [
  {frame: 1, cx: 960, cy: 480, zoom: 0.96},
  {frame: 95, cx: 960, cy: 475, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 265, cx: 950, cy: 480, zoom: 1.03, ease: 'inOutCubic'},
  {frame: 330, cx: 880, cy: 485, zoom: 1.18, ease: 'inOutCubic'},
  {frame: 575, cx: 900, cy: 485, zoom: 1.21, ease: 'inOutCubic'},
  {frame: 640, cx: 1200, cy: 480, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 885, cx: 1260, cy: 480, zoom: 0.98, ease: 'inOutCubic'},
  {frame: 955, cx: 960, cy: 480, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 1115, cx: 960, cy: 475, zoom: 1.05, ease: 'inOutCubic'},
  {frame: 1185, cx: 960, cy: 475, zoom: 0.96, ease: 'inOutCubic'},
  {frame: 1377, cx: 960, cy: 480, zoom: 0.91, ease: 'linear'},
];

const SketchDemoScene: React.FC = () => {
  const {frame} = useFilm();
  const cam = cameraAt(frame, CAM_KEYS);
  const rollingPhase = frame >= 600 ? ((frame - 600) * 9) % 360 : 0;
  const ballTurnInkX = 480 + Math.min(1340, Math.max(0, (frame - 640) * 5.6));

  const sheet1 = (
    <g>
      <PenText
        text="矛盾：密封 vs 出墨"
        x={960}
        y={112}
        size={64}
        align="center"
        startFrame={18}
        endFrame={82}
        tone="ink"
        showNib
      />

      {/* Brass socket wall cross-sections (upper + lower cone) */}
      <CrossHatch
        id="brass-top"
        x={440}
        y={245}
        width={370}
        height={115}
        spacing={22}
        cross
        startFrame={28}
        endFrame={74}
        tone="graphite"
        clipPathD="M 440 245 L 820 338 L 820 368 L 440 325 Z"
      />
      <CrossHatch
        id="brass-bot"
        x={440}
        y={540}
        width={370}
        height={115}
        spacing={22}
        cross
        startFrame={36}
        endFrame={82}
        tone="graphite"
        clipPathD="M 440 585 L 820 542 L 820 572 L 440 665 Z"
      />

      {/* Brass socket outer contour + ink channel */}
      <PenPath
        d="M 440 245 L 820 338 L 820 368 L 440 325 Z M 440 585 L 820 542 L 820 572 L 440 665 Z"
        length={1820}
        startFrame={24}
        endFrame={88}
        tone="ink"
        strokeWidth={4.5}
      />

      {/* Ink supply chamber behind ball */}
      <CrossHatch
        id="ink-chamber"
        x={445}
        y={332}
        width={335}
        height={246}
        spacing={26}
        startFrame={60}
        endFrame={110}
        tone="cobalt"
      />

      {/* 0.5 mm Tungsten Ball */}
      <PenPath
        d="M 885 378 A 76 76 0 1 1 884.9 378 Z"
        length={485}
        startFrame={66}
        endFrame={106}
        tone="ink"
        strokeWidth={5.5}
      />
      <g transform={`translate(885, 454) rotate(${rollingPhase})`}>
        <line x1={-46} y1={0} x2={46} y2={0} stroke={SKETCH_COLORS.cobalt} strokeWidth={3.5} opacity={0.75} />
        <line x1={0} y1={-46} x2={0} y2={46} stroke={SKETCH_COLORS.cobalt} strokeWidth={3.5} opacity={0.75} />
      </g>

      {/* B01 Callouts */}
      <CalloutLeader
        ax={815}
        ay={368}
        ex={1120}
        ey={350}
        shelfWidth={250}
        label="不严就漏墨"
        labelSize={48}
        startFrame={104}
        endFrame={164}
        tone="ink"
      />
      <CalloutLeader
        ax={885}
        ay={530}
        ex={1120}
        ey={615}
        shelfWidth={250}
        label="焊死不出墨"
        labelSize={48}
        startFrame={178}
        endFrame={238}
        tone="ink"
      />

      {/* B02 (f271..589): 0.5 mm ball + micron gap + surface tension seal */}
      <DimensionLine
        x1={809}
        y1={285}
        x2={961}
        y2={285}
        label="0.5 mm"
        labelSize={46}
        startFrame={284}
        endFrame={346}
        tone="red"
      />
      <DimensionLine
        x1={792}
        y1={705}
        x2={834}
        y2={705}
        label="微米间隙"
        labelSize={46}
        startFrame={362}
        endFrame={424}
        tone="red"
      />
      <PenText
        text="表面张力锁死"
        x={1130}
        y={425}
        size={50}
        startFrame={442}
        endFrame={494}
        tone="cobalt"
      />
      <PenText
        text="高粘不滴漏"
        x={1130}
        y={505}
        size={48}
        startFrame={508}
        endFrame={560}
        tone="ink"
      />

      {/* B03 (f590..911): Rolling transfer onto paper + shear-thinning */}
      <PenPath
        d="M 420 760 L 1880 760"
        length={1460}
        startFrame={602}
        endFrame={645}
        tone="graphite"
        strokeWidth={4}
        dashed
      />
      {frame >= 640 ? (
        <line
          x1={480}
          y1={756}
          x2={ballTurnInkX}
          y2={756}
          stroke={SKETCH_COLORS.cobalt}
          strokeWidth={8}
          strokeLinecap="round"
        />
      ) : null}
      <CircledIndex index={1} cx={1500} cy={228} r={34} startFrame={654} endFrame={690} tone="cobalt" />
      <PenText
        text="摩擦搓转滚珠"
        x={1555}
        y={202}
        size={50}
        startFrame={672}
        endFrame={732}
        tone="ink"
        showNib
      />
      <CircledIndex index={2} cx={1500} cy={318} r={34} startFrame={744} endFrame={780} tone="cobalt" />
      <PenText
        text="剪切变稀涂墨"
        x={1555}
        y={292}
        size={50}
        startFrame={758}
        endFrame={814}
        tone="red"
      />
    </g>
  );

  const sheet2 = (
    <g>
      <text
        x={1850}
        y={64}
        textAnchor="end"
        fontFamily="monospace"
        fontWeight={700}
        fontSize={22}
        fill={SKETCH_COLORS.graphite}
      >
        DWG-02 · AIR VENT BALANCE
      </text>

      <CircledIndex index={3} cx={350} cy={195} r={36} startFrame={902} endFrame={938} tone="cobalt" />
      <PenText
        text="尾端通气微孔"
        x={415}
        y={166}
        size={60}
        startFrame={922}
        endFrame={980}
        tone="ink"
        showNib
      />

      {/* Pen refill tube horizontal section with ink column + rear open vent */}
      <PenPath
        d="M 1460 320 L 420 320 L 340 380 L 420 440 L 1460 440"
        length={2240}
        startFrame={906}
        endFrame={965}
        tone="ink"
        strokeWidth={5}
      />
      <CrossHatch
        id="refill-ink"
        x={435}
        y={332}
        width={680}
        height={96}
        spacing={20}
        startFrame={918}
        endFrame={972}
        tone="cobalt"
      />
      {/* Air pressure arrows entering rear vent */}
      {[350, 380, 410].map((ay, idx) => {
        const ax = 1580 - Math.round(seg(frame, 1010 + idx * 5, 1055 + idx * 5) * 145);
        return (
          <line
            key={ay}
            x1={1595}
            y1={ay}
            x2={ax}
            y2={ay}
            stroke={SKETCH_COLORS.red}
            strokeWidth={4.5}
            strokeLinecap="round"
          />
        );
      })}
      <CalloutLeader
        ax={1460}
        ay={380}
        ex={1240}
        ey={525}
        shelfWidth={250}
        label="大气压下推"
        labelSize={48}
        startFrame={1015}
        endFrame={1075}
        tone="red"
      />

      {/* B05 Final summary engineering dimension lock */}
      <DimensionLine
        x1={420}
        y1={640}
        x2={1460}
        y2={640}
        label="静封 · 动流 · 零漏墨"
        labelSize={66}
        startFrame={1130}
        endFrame={1215}
        tone="cobalt"
      />
      <PenText
        text="七十年顺滑机制"
        x={940}
        y={725}
        size={54}
        align="center"
        startFrame={1225}
        endFrame={1285}
        tone="ink"
      />
    </g>
  );

  return (
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <DraftingSheetStage cam={cam} worldWidth={3800} worldHeight={2000} sheetLabel="DWG-01 · BALLPOINT CUTAWAY">
        {sheet1}
        <NotebookPageTurn
          x={0}
          y={0}
          width={1920}
          height={1200}
          turnStart={898}
          turnEnd={940}
          nextContent={sheet2}
        />
      </DraftingSheetStage>

      <SketchSubtitles
        highlights={[
          {text: '表面张力', role: 'A'},
          {text: '剪切', role: 'B'},
          {text: '大气压', role: 'A'},
        ]}
        emphasis={['圆珠', '静时密封', '动时滚动']}
      />
    </div>
  );
};

export const {Root} = defineFilm({
  style: 'sketch',
  slug: 'demo-sketch',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  collectHanziChars: () => [
    ...'矛盾密封出墨不严就漏焊死微米间隙表面张力锁高粘滴摩擦搓转滚珠剪切变稀涂尾端通气孔大气压下推静动零七十年顺滑机制',
  ],
  buildManifest: ({timeline, manifest}) => {
    const camAt = (f: number) => cameraAt(f, CAM_KEYS);

    // B01
    emitSketchLineEvents(manifest, {
      id: 'b1-title',
      text: '矛盾：密封 vs 出墨',
      x: 960,
      y: 112,
      size: 64,
      startFrame: 18,
      endFrame: 82,
      toFrame: 896,
      align: 'center',
      cam: camAt(75),
    });
    emitSketchLineEvents(manifest, {
      id: 'b1-leak',
      text: '不严就漏墨',
      x: 1132,
      y: 292,
      size: 48,
      startFrame: 131,
      endFrame: 164,
      toFrame: 896,
      pan: 0.25,
      cam: camAt(160),
    });
    emitSketchLineEvents(manifest, {
      id: 'b1-clog',
      text: '焊死不出墨',
      x: 1132,
      y: 557,
      size: 48,
      startFrame: 205,
      endFrame: 238,
      toFrame: 896,
      pan: 0.25,
      cam: camAt(235),
    });

    // B02
    manifest.event({frame: 284, type: 'click', gain: 0.58, pan: 0});
    emitSketchLineEvents(manifest, {
      id: 'b2-dim1',
      text: '0.5 mm',
      x: 885,
      y: 227,
      size: 46,
      startFrame: 314,
      endFrame: 346,
      toFrame: 896,
      align: 'center',
      cam: camAt(340),
    });
    manifest.event({frame: 362, type: 'click', gain: 0.58, pan: -0.1});
    emitSketchLineEvents(manifest, {
      id: 'b2-dim2',
      text: '微米间隙',
      x: 813,
      y: 647,
      size: 46,
      startFrame: 392,
      endFrame: 424,
      toFrame: 896,
      align: 'center',
      cam: camAt(420),
    });
    emitSketchLineEvents(manifest, {
      id: 'b2-surf',
      text: '表面张力锁死',
      x: 1130,
      y: 425,
      size: 50,
      startFrame: 442,
      endFrame: 494,
      toFrame: 896,
      pan: 0.25,
      cam: camAt(490),
    });
    emitSketchLineEvents(manifest, {
      id: 'b2-visc',
      text: '高粘不滴漏',
      x: 1130,
      y: 505,
      size: 48,
      startFrame: 508,
      endFrame: 560,
      toFrame: 896,
      pan: 0.25,
      cam: camAt(555),
    });

    // B03
    manifest.event({frame: 654, type: 'click', gain: 0.62, pan: 0.2});
    emitSketchLineEvents(manifest, {
      id: 'b3-step1',
      text: '摩擦搓转滚珠',
      x: 1555,
      y: 202,
      size: 50,
      startFrame: 672,
      endFrame: 732,
      toFrame: 896,
      pan: 0.25,
      cam: camAt(730),
    });
    manifest.event({frame: 744, type: 'click', gain: 0.62, pan: 0.2});
    emitSketchLineEvents(manifest, {
      id: 'b3-step2',
      text: '剪切变稀涂墨',
      x: 1555,
      y: 292,
      size: 50,
      startFrame: 758,
      endFrame: 814,
      toFrame: 896,
      pan: 0.25,
      cam: camAt(812),
    });

    // B04 page turn
    manifest.event({frame: 898, type: 'page_turn', gain: 0.85, duration: 0.9, pan: 0});
    emitSketchLineEvents(manifest, {
      id: 'b4-vent',
      text: '尾端通气微孔',
      x: 415,
      y: 166,
      size: 60,
      startFrame: 922,
      endFrame: 980,
      toFrame: timeline.totalFrames,
      pan: -0.25,
      cam: camAt(980),
    });
    emitSketchLineEvents(manifest, {
      id: 'b4-air',
      text: '大气压下推',
      x: 990,
      y: 467,
      size: 48,
      startFrame: 1042,
      endFrame: 1075,
      toFrame: timeline.totalFrames,
      pan: 0.25,
      cam: camAt(1070),
    });

    // B05 summary
    manifest.event({frame: 1130, type: 'click', gain: 0.65, pan: 0});
    emitSketchLineEvents(manifest, {
      id: 'b5-lock',
      text: '静封 · 动流 · 零漏墨',
      x: 940,
      y: 562,
      size: 66,
      startFrame: 1172,
      endFrame: 1215,
      toFrame: timeline.totalFrames,
      align: 'center',
      cam: camAt(1210),
    });
    emitSketchLineEvents(manifest, {
      id: 'b5-sub',
      text: '七十年顺滑机制',
      x: 940,
      y: 725,
      size: 54,
      startFrame: 1225,
      endFrame: 1285,
      toFrame: timeline.totalFrames,
      align: 'center',
      cam: camAt(1280),
    });
  },
  Component: SketchDemoScene,
});
