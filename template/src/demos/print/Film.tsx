import React from 'react';
import {
  FONT_SERIF,
  ManifestBuilder,
  cameraAt,
  defineFilm,
  useFilm,
  type CameraKeyframe,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  BroadsheetStage,
  ClippingCutout,
  EditorialStamp,
  HalftoneGrow,
  PRINT_COLORS,
  PressHeadline,
  PressRollerPrint,
  PrintSubtitles,
  PullQuoteBox,
  RegistrationSnap,
  emitPrintTextEvents,
} from '../../styles/print';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: "为什么报纸照片放大后全是一颗颗小圆点",
  title: "为什么报纸照片放大后全是一颗颗小圆点",
  mood: "knowledge",
  sources: [{"id": "S1", "title": "彩色印刷", "url": "https://zh.wikipedia.org/wiki/%E5%BD%A9%E8%89%B2%E5%8D%B0%E5%88%B7"}, {"id": "S2", "title": "印刷", "url": "https://zh.wikipedia.org/wiki/%E5%8D%B0%E5%88%B7"}],
  beats: [
    {
      id: "B01",
      intent: "从报纸照片放大全是圆点出发，点破油墨根本调不出半透明灰度的机械铁律",
      sourceIds: ["S2"],
      visual: "多栏头版滚筒压印全衬线大标题「小圆点里的明暗」，双色印版错位对齐标明油墨非黑即白",
      narration: ["拿放大镜凑近报纸照片，人像全散成了黑圆点。", "难道是印刷机偷懒糊弄读者？恰恰相反！", "金属版滚上油墨压过纸面，", "印出来的非黑即白，半点过渡灰都调不出来。"],
    },
    {
      id: "B02",
      intent: "揭示半色调原理：用固定格距内圆点大小改变黑白比例模拟连续灰阶",
      sourceIds: ["S1", "S2"],
      visual: "镜头下潜左栏放大网点生长矩阵，左端细如针尖、右端饱如墨块拼出平滑渐暗",
      narration: ["为了在白纸上挤出明暗浓淡，", "人们把画面切碎成均匀的小网格：", "亮处只印细小针点，暗处把圆点放粗到几乎相连。"],
    },
    {
      id: "B03",
      intent: "借网点球体展示远看时人眼自动混色融合，并点出网点斜角与套印精准对位",
      sourceIds: ["S1"],
      visual: "跨栏跳入中栏网点立体球面光影，深绯红与墨黑两版自错位啪地咬合归零",
      narration: ["等你把报纸拿回正常阅读距离，", "超过人眼分辨极限的圆点就会自动融成光滑的阴影；", "彩色照片也不过是红黄蓝黑四套网点按角度错开套印的结果。"],
    },
    {
      id: "B04",
      intent: "锯齿剪报对比不同网线密度，点出粗糙新闻纸的网点粗大易见",
      sourceIds: ["S1", "S2"],
      visual: "剪报块带着锯齿裁切边滑入右栏，对比报纸粗网距与画册细网距",
      narration: ["因为新闻纸纤维粗糙容易吸墨扩散，网点不能太密，", "凑近一看，那一粒粒圆点才会如此分明。"],
    },
    {
      id: "B05",
      intent: "全版多栏拉远，红印盖章定论半色调网点奥秘",
      sourceIds: ["S2"],
      visual: "大拉远俯瞰整版报纸多栏全貌，跨栏横幅盖下深绯红「以点拟灰」定论章",
      narration: ["正是靠着大小点阵骗过眼睛的半色调技术，", "黑白单色的印刷机，才第一次印出了整本活生生的照片时代。"],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1436,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 129,
      text: "拿放大镜凑近报纸照片，人像全散成了黑圆点。",
      subs: [
        {from: 27, to: 129, text: "拿放大镜凑近报纸照片，人像全散成了黑圆点。", chars: [28, 33, 37, 40, 45, 53, 56, 61, 64, 67, 67, 84, 89, 95, 103, 108, 113, 115, 118, 123, 123]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 138,
      to: 214,
      text: "难道是印刷机偷懒糊弄读者？恰恰相反！",
      subs: [
        {from: 138, to: 214, text: "难道是印刷机偷懒糊弄读者？恰恰相反！", chars: [138, 143, 147, 150, 154, 159, 163, 169, 173, 179, 182, 186, 186, 195, 199, 203, 208, 208]},
      ],
    },
    {
      id: "S03",
      beatId: "B01",
      from: 236,
      to: 302,
      text: "金属版滚上油墨压过纸面，",
      subs: [
        {from: 236, to: 302, text: "金属版滚上油墨压过纸面，", chars: [237, 242, 247, 252, 259, 264, 269, 276, 288, 291, 296, 296]},
      ],
    },
    {
      id: "S04",
      beatId: "B01",
      from: 308,
      to: 385,
      text: "印出来的非黑即白，半点过渡灰都调不出来。",
      subs: [
        {from: 308, to: 385, text: "印出来的非黑即白，半点过渡灰都调不出来。", chars: [309, 314, 317, 321, 323, 327, 332, 336, 336, 344, 351, 356, 360, 364, 367, 370, 375, 377, 380, 380]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 410,
      to: 459,
      text: "为了在白纸上挤出明暗浓淡，",
      subs: [
        {from: 410, to: 459, text: "为了在白纸上挤出明暗浓淡，", chars: [411, 414, 416, 420, 424, 428, 432, 438, 441, 445, 449, 452, 452]},
      ],
    },
    {
      id: "S06",
      beatId: "B02",
      from: 465,
      to: 524,
      text: "人们把画面切碎成均匀的小网格：",
      subs: [
        {from: 465, to: 524, text: "人们把画面切碎成均匀的小网格：", chars: [465, 469, 473, 476, 481, 485, 490, 494, 497, 503, 505, 507, 512, 515, 515]},
      ],
    },
    {
      id: "S07",
      beatId: "B02",
      from: 530,
      to: 627,
      text: "亮处只印细小针点，暗处把圆点放粗到几乎相连。",
      subs: [
        {from: 530, to: 627, text: "亮处只印细小针点，暗处把圆点放粗到几乎相连。", chars: [531, 536, 542, 546, 551, 555, 559, 563, 563, 570, 577, 582, 585, 589, 596, 602, 606, 610, 613, 616, 620, 620]},
      ],
    },
    {
      id: "S08",
      beatId: "B03",
      from: 652,
      to: 704,
      text: "等你把报纸拿回正常阅读距离，",
      subs: [
        {from: 652, to: 704, text: "等你把报纸拿回正常阅读距离，", chars: [653, 657, 660, 663, 668, 671, 676, 679, 682, 686, 690, 692, 697, 697]},
      ],
    },
    {
      id: "S09",
      beatId: "B03",
      from: 710,
      to: 806,
      text: "超过人眼分辨极限的圆点就会自动融成光滑的阴影；",
      subs: [
        {from: 710, to: 806, text: "超过人眼分辨极限的圆点就会自动融成光滑的阴影；", chars: [711, 715, 719, 722, 727, 730, 734, 739, 742, 744, 748, 753, 767, 769, 773, 777, 781, 785, 790, 794, 797, 800, 800]},
      ],
    },
    {
      id: "S10",
      beatId: "B03",
      from: 812,
      to: 942,
      text: "彩色照片也不过是红黄蓝黑四套网点按角度错开套印的结果。",
      subs: [
        {from: 812, to: 942, text: "彩色照片也不过是红黄蓝黑四套网点按角度错开套印的结果。", chars: [813, 818, 821, 826, 830, 833, 837, 840, 847, 856, 860, 865, 871, 875, 878, 882, 888, 902, 907, 910, 916, 920, 925, 929, 931, 936, 936]},
      ],
    },
    {
      id: "S11",
      beatId: "B04",
      from: 967,
      to: 1072,
      text: "因为新闻纸纤维粗糙容易吸墨扩散，网点不能太密，",
      subs: [
        {from: 967, to: 1072, text: "因为新闻纸纤维粗糙容易吸墨扩散，网点不能太密，", chars: [968, 971, 974, 979, 982, 988, 991, 995, 1000, 1007, 1020, 1023, 1027, 1031, 1035, 1035, 1046, 1051, 1056, 1059, 1062, 1067, 1067]},
      ],
    },
    {
      id: "S12",
      beatId: "B04",
      from: 1078,
      to: 1162,
      text: "凑近一看，那一粒粒圆点才会如此分明。",
      subs: [
        {from: 1078, to: 1162, text: "凑近一看，那一粒粒圆点才会如此分明。", chars: [1079, 1084, 1089, 1092, 1092, 1109, 1112, 1117, 1120, 1125, 1129, 1135, 1140, 1143, 1148, 1151, 1156, 1156]},
      ],
    },
    {
      id: "S13",
      beatId: "B05",
      from: 1187,
      to: 1263,
      text: "正是靠着大小点阵骗过眼睛的半色调技术，",
      subs: [
        {from: 1187, to: 1263, text: "正是靠着大小点阵骗过眼睛的半色调技术，", chars: [1189, 1193, 1195, 1200, 1202, 1206, 1210, 1213, 1223, 1230, 1234, 1238, 1241, 1243, 1246, 1251, 1254, 1258, 1258]},
      ],
    },
    {
      id: "S14",
      beatId: "B05",
      from: 1269,
      to: 1382,
      text: "黑白单色的印刷机，才第一次印出了整本活生生的照片时代。",
      subs: [
        {from: 1269, to: 1382, text: "黑白单色的印刷机，才第一次印出了整本活生生的照片时代。", chars: [1269, 1276, 1279, 1284, 1287, 1289, 1293, 1297, 1297, 1307, 1312, 1316, 1318, 1321, 1326, 1329, 1331, 1336, 1340, 1355, 1358, 1363, 1365, 1369, 1374, 1377, 1377]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "从报纸照片放大全是圆点出发，点破油墨根本调不出半透明灰度的机械铁律", from: 1, to: 397, sentenceStartIdx: 0, sentenceCount: 4},
    {id: "B02", intent: "揭示半色调原理：用固定格距内圆点大小改变黑白比例模拟连续灰阶", from: 398, to: 639, sentenceStartIdx: 4, sentenceCount: 3},
    {id: "B03", intent: "借网点球体展示远看时人眼自动混色融合，并点出网点斜角与套印精准对位", from: 640, to: 954, sentenceStartIdx: 7, sentenceCount: 3},
    {id: "B04", intent: "锯齿剪报对比不同网线密度，点出粗糙新闻纸的网点粗大易见", from: 955, to: 1174, sentenceStartIdx: 10, sentenceCount: 2},
    {id: "B05", intent: "全版多栏拉远，红印盖章定论半色调网点奥秘", from: 1175, to: 1436, sentenceStartIdx: 12, sentenceCount: 2},
  ],
};

const WORLD_WIDTH = 3400;
const WORLD_HEIGHT = 2100;

const CAM_KEYS: CameraKeyframe[] = [
  {frame: 1, cx: 1120, cy: 460, zoom: 0.78},
  {frame: 95, cx: 680, cy: 480, zoom: 1.0, ease: 'inOutCubic'},
  {frame: 385, cx: 680, cy: 520, zoom: 1.04, ease: 'inOutCubic'},
  // Dive down Column 1
  {frame: 445, cx: 640, cy: 1110, zoom: 1.06, ease: 'inOutCubic'},
  {frame: 630, cx: 640, cy: 1125, zoom: 1.08, ease: 'inOutCubic'},
  // Jump across column divider into Column 2
  {frame: 690, cx: 1890, cy: 820, zoom: 1.21, ease: 'inOutCubic'},
  {frame: 940, cx: 1890, cy: 825, zoom: 1.23, ease: 'inOutCubic'},
  // Jump into Column 3 clipping
  {frame: 1000, cx: 2945, cy: 735, zoom: 1.28, ease: 'inOutCubic'},
  {frame: 1165, cx: 2945, cy: 735, zoom: 1.30, ease: 'inOutCubic'},
  // Pull back across full multi-column broadsheet + bottom banner
  {frame: 1255, cx: 1700, cy: 960, zoom: 0.56, ease: 'inOutCubic'},
  {frame: 1436, cx: 1700, cy: 980, zoom: 0.54, ease: 'linear'},
];

const PrintDemoScene: React.FC = () => {
  const cam = cameraAt(useFilm().frame, CAM_KEYS);

  return (
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <BroadsheetStage
        cam={cam}
        worldWidth={WORLD_WIDTH}
        worldHeight={WORLD_HEIGHT}
        columnRuleEndY={1320}
        masthead="印 刷 特 刊"
        issueLabel="第 108 期 · 半色调专版 · 铅字版"
      >
        {/* Top Masthead Banner inside Column 1 so B01 zoom stays unclipped */}
        <PressRollerPrint x={95} y={145} width={1035} height={155} startFrame={6} endFrame={46} direction="down">
          <PressHeadline
            text="照片放大为何全是小圆点"
            x={615}
            y={175}
            size={88}
            align="center"
            startFrame={6}
            endFrame={44}
            ruleBottom
            width={1010}
          />
        </PressRollerPrint>

        {/* Column 1 Upper (B01): Binary ink limitation */}
        <PressHeadline text="油墨只有" x={130} y={385} size={68} startFrame={120} endFrame={160} />
        <RegistrationSnap
          dx={16}
          dy={-10}
          startFrame={220}
          snapStart={282}
          snapEnd={304}
          renderPlate={(tone) => (
            <PressHeadline text="非黑即白" x={130} y={480} size={114} startFrame={220} endFrame={258} tone={tone} />
          )}
        />
        <EditorialStamp text="无灰度" x={735} y={465} width={255} height={102} frameStamp={320} tiltDeg={-5} />

        {/* Column 1 Lower (B02): Column dive onto halftone dot matrix */}
        <HalftoneGrow
          x={135}
          y={685}
          width={920}
          height={340}
          cols={18}
          rows={7}
          mode="gradient-lr"
          startFrame={425}
          endFrame={555}
          tone="ink"
        />
        <PullQuoteBox
          lines={['以点径大小', '模拟连续灰阶']}
          x={135}
          y={1075}
          width={920}
          size={58}
          startFrame={455}
          endFrame={505}
          tone="crimson"
        />

        {/* Column 2 (B03): Halftone sphere + four-plate registration */}
        <HalftoneGrow
          x={1240}
          y={405}
          width={930}
          height={440}
          cols={20}
          rows={10}
          mode="sphere"
          startFrame={660}
          endFrame={770}
          tone="ink"
        />
        <PressHeadline
          text="远看自动混色融灰"
          x={1705}
          y={885}
          size={68}
          align="center"
          startFrame={710}
          endFrame={760}
          tone="ink"
          ruleTop
          width={900}
        />
        <RegistrationSnap
          dx={-18}
          dy={12}
          startFrame={805}
          snapStart={852}
          snapEnd={872}
          renderPlate={(tone) => (
            <PressHeadline
              text="四色错角套印"
              x={1705}
              y={995}
              size={84}
              align="center"
              startFrame={805}
              endFrame={845}
              tone={tone}
            />
          )}
        />

        {/* Column 3 (B04): Newspaper coarse fiber clipping */}
        <ClippingCutout x={2335} y={370} width={960} height={630} tiltDeg={-1.1} startFrame={965} endFrame={1010}>
          <foreignObject x={40} y={24} width={880} height={82} style={{overflow: 'visible'}}>
            <div
              style={{
                fontFamily: FONT_SERIF,
                fontWeight: 700,
                fontSize: 62,
                lineHeight: 1.2,
                color: PRINT_COLORS.ink,
                textAlign: 'center',
                whiteSpace: 'nowrap',
              }}
            >
              新闻纸粗糙网距
            </div>
          </foreignObject>
          <HalftoneGrow
            x={75}
            y={120}
            width={810}
            height={265}
            cols={10}
            rows={4}
            mode="gradient-lr"
            startFrame={1000}
            endFrame={1085}
            tone="ink"
          />
          <foreignObject x={40} y={418} width={880} height={88} style={{overflow: 'visible'}}>
            <div
              style={{
                fontFamily: FONT_SERIF,
                fontWeight: 700,
                fontSize: 68,
                lineHeight: 1.2,
                color: PRINT_COLORS.crimson,
                textAlign: 'center',
                whiteSpace: 'nowrap',
              }}
            >
              网点不宜太密
            </div>
          </foreignObject>
          <line x1={80} y1={528} x2={880} y2={528} stroke={PRINT_COLORS.ink} strokeWidth={3} />
        </ClippingCutout>

        {/* Bottom Cross-Column Banner (B05 wide broadsheet reveal, safely above y=910 subtitle band) */}
        <PressRollerPrint x={120} y={1345} width={3160} height={260} startFrame={1190} endFrame={1260} direction="right">
          <PressHeadline
            text="半色调以点拟灰"
            x={1420}
            y={1375}
            size={144}
            align="center"
            startFrame={1195}
            endFrame={1255}
            tone="ink"
            ruleTop
            ruleBottom
            width={2200}
          />
        </PressRollerPrint>
        <EditorialStamp text="印证成立" x={2680} y={1365} width={460} height={175} frameStamp={1305} tiltDeg={-4} />
      </BroadsheetStage>

      <PrintSubtitles
        highlights={[
          {text: '半色调', role: 'A'},
          {text: '非黑即白', role: 'A'},
          {text: '网点', role: 'B'},
        ]}
        emphasis={['圆点', '分辨率', '套印']}
      />
    </div>
  );
};

function useFilmFrameHelper() {
  return 1;
}

// Keep TypeScript happy by referencing useFilm inside a thin wrapper
const PrintDemoWrapper: React.FC = () => {
  void useFilmFrameHelper;
  return <PrintDemoScene />;
};

export const {Root} = defineFilm({
  style: 'print',
  slug: 'demo-print',
  defaultAudioSrc: 'demo-audio/print.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  collectHanziChars: () => ['无灰度', '印证成立'],
  buildManifest: ({timeline, manifest}) => {
    const camAt = (f: number) => cameraAt(f, CAM_KEYS);

    // B01
    emitPrintTextEvents(manifest, {
      id: 'b1-banner',
      text: '照片放大为何全是小圆点',
      x: 615,
      y: 175,
      size: 88,
      startFrame: 6,
      endFrame: 46,
      toFrame: 410,
      align: 'center',
      sound: 'roll',
      cam: camAt(95),
    });
    emitPrintTextEvents(manifest, {
      id: 'b1-ink',
      text: '油墨只有',
      x: 130,
      y: 385,
      size: 68,
      startFrame: 120,
      endFrame: 160,
      toFrame: 410,
      pan: -0.3,
      cam: camAt(160),
    });
    manifest.event({frame: 282, type: 'click', gain: 0.85, pan: -0.25});
    emitPrintTextEvents(manifest, {
      id: 'b1-bw',
      text: '非黑即白',
      x: 130,
      y: 480,
      size: 114,
      startFrame: 258,
      endFrame: 304,
      toFrame: 410,
      pan: -0.25,
      sound: 'none',
      cam: camAt(305),
    });
    manifest.event({frame: 320, type: 'stamp', gain: 0.88, duration: 0.16, pan: 0.25});

    // B02
    emitPrintTextEvents(manifest, {
      id: 'b2-quote',
      text: '以点径大小 模拟连续灰阶',
      x: 595,
      y: 1100,
      size: 58,
      startFrame: 455,
      endFrame: 505,
      toFrame: 650,
      align: 'center',
      pan: -0.2,
      cam: camAt(520),
    });

    // B03
    emitPrintTextEvents(manifest, {
      id: 'b3-merge',
      text: '远看自动混色融灰',
      x: 1705,
      y: 885,
      size: 68,
      startFrame: 710,
      endFrame: 760,
      toFrame: 960,
      align: 'center',
      cam: camAt(760),
    });
    manifest.event({frame: 852, type: 'click', gain: 0.88, pan: 0});
    emitPrintTextEvents(manifest, {
      id: 'b3-cmyk',
      text: '四色错角套印',
      x: 1705,
      y: 995,
      size: 84,
      startFrame: 805,
      endFrame: 872,
      toFrame: 968,
      align: 'center',
      sound: 'none',
      cam: camAt(875),
    });

    // B04
    manifest.event({frame: 965, type: 'paper_tear', gain: 0.82, duration: 0.55, pan: 0.3});
    emitPrintTextEvents(manifest, {
      id: 'b4-coarse',
      text: '新闻纸粗糙网距',
      x: 2815,
      y: 390,
      size: 62,
      startFrame: 975,
      endFrame: 1015,
      toFrame: 1185,
      align: 'center',
      pan: 0.25,
      sound: 'none',
      cam: camAt(1015),
    });
    emitPrintTextEvents(manifest, {
      id: 'b4-dense',
      text: '网点不宜太密',
      x: 2815,
      y: 805,
      size: 68,
      startFrame: 1055,
      endFrame: 1095,
      toFrame: 1190,
      align: 'center',
      pan: 0.25,
      cam: camAt(1095),
    });

    // B05 wide banner
    emitPrintTextEvents(manifest, {
      id: 'b5-finale',
      text: '半色调以点拟灰',
      x: 1420,
      y: 1375,
      size: 144,
      startFrame: 1190,
      endFrame: 1260,
      toFrame: timeline.totalFrames,
      align: 'center',
      sound: 'roll',
      cam: camAt(1260),
    });
    manifest.event({frame: 1305, type: 'stamp', gain: 0.92, duration: 0.18, pan: 0.35});
  },
  Component: PrintDemoWrapper,
});
