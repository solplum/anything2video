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
  DraftingSheetLabel,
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
  topic: "圆珠笔为什么既不漏墨也不堵墨",
  title: "圆珠笔为什么既不漏墨也不堵墨",
  mood: "knowledge",
  sources: [{"id": "S1", "title": "原子筆", "url": "https://zh.wikipedia.org/wiki/%E5%8E%9F%E5%AD%90%E7%AD%86"}, {"id": "S2", "title": "毛细现象", "url": "https://zh.wikipedia.org/wiki/%E6%AF%9B%E7%BB%86%E7%8E%B0%E8%B1%A1"}],
  beats: [
    {
      id: "B01",
      intent: "提出圆珠笔既必须留缝出墨、又不能直接漏光墨水的工程矛盾",
      sourceIds: ["S1"],
      visual: "Sheet 01 绘出放大钢笔线稿剖面与铜座交叉排线阴影，点明一对相互打架的需求",
      narration: ["这支笔其实每天都在解一道矛盾题：", "笔尖要是不严实，兜里的墨早就漏光了；", "可真要焊得死死的，写字时又怎么出墨？"],
    },
    {
      id: "B02",
      intent: "用微米公差尺寸线说明静止时球珠贴合与表面张力锁住缝隙不漏墨",
      sourceIds: ["S1", "S2"],
      visual: "镜头推近笔珠与座槽，红色双向尺寸线标出 0.5 mm 球珠与微米间隙，表面张力守住出口",
      narration: ["秘密就压在笔尖那颗半毫米小圆珠上。", "它嵌在铜座里，四周只留几微米缝隙；", "静止时，表面张力锁死出口，", "让高粘度油墨既不滴漏也不风干。"],
    },
    {
      id: "B03",
      intent: "拆解下笔滚动时摩擦力带动圆珠转动，剪切变稀把内侧粘墨涂到纸面",
      sourceIds: ["S1"],
      visual: "引线圆点分别标定滚珠转动矢量与内部沾墨层",
      narration: ["一旦笔尖抵住纸面划动，", "纸面摩擦立刻搓转圆珠，把沾满油墨的背面翻向外侧；", "同时高粘油墨一受搓揉立刻变稀，顺着滚动匀匀抹上纸面。"],
    },
    {
      id: "B04",
      intent: "翻页说明笔芯尾端通气微孔利用大气压稳稳下推墨柱不断墨",
      sourceIds: ["S1", "S2"],
      visual: "NotebookPageTurn 翻入 Sheet 02，带圈编号 1-2-3 演示尾端通气大气压补充与滚珠循环",
      narration: ["别忘了，透明笔芯尾端其实故意留着通气口，", "靠大气压推着墨柱，写到最后一毫米也不打滑。"],
    },
    {
      id: "B05",
      intent: "工程图总览定论静封动流机械精度",
      sourceIds: ["S1"],
      visual: "拉远审视 Sheet 02 全图，总尺寸框定「静封 · 动流 · 零漏墨」",
      narration: ["静时密封、动时滚动供墨，", "全靠这微米级公差和流体脾气，撑起了圆珠笔七十多年的顺滑。"],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1377,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 98,
      text: "这支笔其实每天都在解一道矛盾题：",
      subs: [
        {from: 27, to: 98, text: "这支笔其实每天都在解一道矛盾题：", chars: [29, 32, 36, 41, 56, 59, 62, 67, 70, 73, 78, 80, 83, 87, 90, 90]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 104,
      to: 174,
      text: "笔尖要是不严实，兜里的墨早就漏光了；",
      subs: [
        {from: 104, to: 174, text: "笔尖要是不严实，兜里的墨早就漏光了；", chars: [104, 109, 112, 116, 118, 121, 126, 126, 140, 146, 148, 150, 156, 159, 162, 166, 169, 169]},
      ],
    },
    {
      id: "S03",
      beatId: "B01",
      from: 180,
      to: 258,
      text: "可真要焊得死死的，写字时又怎么出墨？",
      subs: [
        {from: 180, to: 258, text: "可真要焊得死死的，写字时又怎么出墨？", chars: [182, 185, 188, 192, 195, 197, 202, 206, 206, 214, 221, 224, 230, 243, 245, 248, 252, 252]},
      ],
    },
    {
      id: "S04",
      beatId: "B02",
      from: 283,
      to: 354,
      text: "秘密就压在笔尖那颗半毫米小圆珠上。",
      subs: [
        {from: 283, to: 354, text: "秘密就压在笔尖那颗半毫米小圆珠上。", chars: [284, 289, 292, 295, 300, 303, 307, 312, 315, 321, 326, 332, 335, 340, 343, 349, 349]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 363,
      to: 435,
      text: "它嵌在铜座里，四周只留几微米缝隙；",
      subs: [
        {from: 363, to: 435, text: "它嵌在铜座里，四周只留几微米缝隙；", chars: [363, 368, 373, 376, 379, 384, 384, 391, 401, 404, 408, 412, 417, 420, 424, 428, 428]},
      ],
    },
    {
      id: "S06",
      beatId: "B02",
      from: 441,
      to: 501,
      text: "静止时，表面张力锁死出口，",
      subs: [
        {from: 441, to: 501, text: "静止时，表面张力锁死出口，", chars: [442, 447, 452, 452, 463, 470, 473, 479, 482, 486, 490, 494, 494]},
      ],
    },
    {
      id: "S07",
      beatId: "B02",
      from: 507,
      to: 577,
      text: "让高粘度油墨既不滴漏也不风干。",
      subs: [
        {from: 507, to: 577, text: "让高粘度油墨既不滴漏也不风干。", chars: [507, 512, 517, 521, 523, 528, 537, 549, 551, 556, 559, 562, 566, 570, 570]},
      ],
    },
    {
      id: "S08",
      beatId: "B03",
      from: 602,
      to: 658,
      text: "一旦笔尖抵住纸面划动，",
      subs: [
        {from: 602, to: 658, text: "一旦笔尖抵住纸面划动，", chars: [604, 607, 610, 616, 619, 625, 629, 643, 647, 652, 652]},
      ],
    },
    {
      id: "S09",
      beatId: "B03",
      from: 664,
      to: 766,
      text: "纸面摩擦立刻搓转圆珠，把沾满油墨的背面翻向外侧；",
      subs: [
        {from: 664, to: 766, text: "纸面摩擦立刻搓转圆珠，把沾满油墨的背面翻向外侧；", chars: [665, 669, 672, 676, 682, 685, 690, 694, 697, 702, 702, 711, 717, 722, 725, 729, 733, 735, 738, 745, 749, 754, 758, 758]},
      ],
    },
    {
      id: "S10",
      beatId: "B03",
      from: 772,
      to: 899,
      text: "同时高粘油墨一受搓揉立刻变稀，顺着滚动匀匀抹上纸面。",
      subs: [
        {from: 772, to: 899, text: "同时高粘油墨一受搓揉立刻变稀，顺着滚动匀匀抹上纸面。", chars: [773, 778, 782, 785, 789, 793, 798, 801, 804, 810, 815, 825, 829, 832, 832, 842, 850, 853, 858, 862, 875, 881, 886, 889, 893, 893]},
      ],
    },
    {
      id: "S11",
      beatId: "B04",
      from: 924,
      to: 1006,
      text: "别忘了，透明笔芯尾端其实故意留着通气口，",
      subs: [
        {from: 924, to: 1006, text: "别忘了，透明笔芯尾端其实故意留着通气口，", chars: [925, 929, 932, 932, 939, 948, 951, 957, 960, 964, 969, 974, 978, 981, 984, 988, 990, 994, 998, 998]},
      ],
    },
    {
      id: "S12",
      beatId: "B04",
      from: 1012,
      to: 1100,
      text: "靠大气压推着墨柱，写到最后一毫米也不打滑。",
      subs: [
        {from: 1012, to: 1100, text: "靠大气压推着墨柱，写到最后一毫米也不打滑。", chars: [1014, 1018, 1023, 1027, 1029, 1033, 1035, 1039, 1039, 1046, 1053, 1057, 1060, 1063, 1067, 1070, 1074, 1086, 1088, 1092, 1092]},
      ],
    },
    {
      id: "S13",
      beatId: "B05",
      from: 1125,
      to: 1195,
      text: "静时密封、动时滚动供墨，",
      subs: [
        {from: 1125, to: 1195, text: "静时密封、动时滚动供墨，", chars: [1126, 1131, 1134, 1140, 1140, 1154, 1158, 1163, 1167, 1174, 1187, 1187]},
      ],
    },
    {
      id: "S14",
      beatId: "B05",
      from: 1201,
      to: 1323,
      text: "全靠这微米级公差和流体脾气，撑起了圆珠笔七十多年的顺滑。",
      subs: [
        {from: 1201, to: 1323, text: "全靠这微米级公差和流体脾气，撑起了圆珠笔七十多年的顺滑。", chars: [1202, 1207, 1213, 1216, 1220, 1224, 1229, 1233, 1239, 1242, 1246, 1251, 1255, 1255, 1267, 1273, 1278, 1280, 1284, 1289, 1293, 1299, 1301, 1304, 1308, 1311, 1315, 1315]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "提出圆珠笔既必须留缝出墨、又不能直接漏光墨水的工程矛盾", from: 1, to: 270, sentenceStartIdx: 0, sentenceCount: 3},
    {id: "B02", intent: "用微米公差尺寸线说明静止时球珠贴合与表面张力锁住缝隙不漏墨", from: 271, to: 589, sentenceStartIdx: 3, sentenceCount: 4},
    {id: "B03", intent: "拆解下笔滚动时摩擦力带动圆珠转动，剪切变稀把内侧粘墨涂到纸面", from: 590, to: 911, sentenceStartIdx: 7, sentenceCount: 3},
    {id: "B04", intent: "翻页说明笔芯尾端通气微孔利用大气压稳稳下推墨柱不断墨", from: 912, to: 1112, sentenceStartIdx: 10, sentenceCount: 2},
    {id: "B05", intent: "工程图总览定论静封动流机械精度", from: 1113, to: 1377, sentenceStartIdx: 12, sentenceCount: 2},
  ],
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
  const travel = 220 * seg(frame, 640, 885);
  const rollingPhase = -(travel / 76) * 180 / Math.PI;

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
      {frame < 602 && (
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
      )}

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
      {frame >= 362 && (
        <g fill="none" stroke={SKETCH_COLORS.red} strokeWidth={3} strokeLinecap="round">
          <path d="M 820 542 L 836.1 553.9 M 839.85 515.13 L 855.9 527" />
          <path d="M 836.1 553.9 L 855.9 527 M 838 543 L 836.1 553.9 L 846 549 M 846 532 L 855.9 527 L 854 538" />
          <path d="M 846 540 L 925 705 H 1150" />
        </g>
      )}
      <PenText text="微米间隙" x={937} y={649} size={46} startFrame={392} endFrame={424} tone="red" />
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
      {frame >= 602 && (
        <line x1={865} y1={530} x2={865 + 250 * seg(frame, 602, 640)} y2={530}
          stroke={SKETCH_COLORS.graphite} strokeWidth={4} strokeDasharray="12 10" strokeDashoffset={-travel} />
      )}
      {frame >= 640 && (
        <line x1={885} y1={530} x2={885 + travel} y2={530}
          stroke={SKETCH_COLORS.cobalt} strokeWidth={8} strokeLinecap="round" />
      )}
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
      <DraftingSheetLabel x={1850} y={64} title fontFamily="monospace">
        DWG-02 · AIR VENT BALANCE
      </DraftingSheetLabel>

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
  defaultAudioSrc: 'demo-audio/sketch.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  collectHanziChars: ({manifest}) => manifest.texts.map((line) => line.text),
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
      toFrame: 601,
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
      x: 937,
      y: 649,
      size: 46,
      startFrame: 392,
      endFrame: 424,
      toFrame: 896,
      align: 'left',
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
