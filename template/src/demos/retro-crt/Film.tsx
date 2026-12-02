import React from 'react';
import {
  FONT_MONO,
  FONT_SANS,
  cameraAt,
  defineFilm,
  useFilm,
  type CameraKeyframe,
  type ScriptJson,
  type Timeline,
} from '../../core';
import {
  AsciiArtPlot,
  CRT_COLORS,
  CommandTypewriter,
  CrtBootScreen,
  CrtMonitorStage,
  DegaussGlitchTransition,
  RetroCrtSubtitles,
  TerminalMenu,
  TerminalProgressBar,
  emitCrtTextEvents,
} from '../../styles/retro-crt';

const DEFAULT_SCRIPT: ScriptJson = {
  version: 3,
  topic: "为什么计算机只认识 0 和 1",
  title: "为什么计算机只认识 0 和 1",
  mood: "tech",
  sources: [],
  beats: [
    {
      id: "B01",
      intent: "CRT 开机自检引出底层芯片为何拒绝十进制",
      sourceIds: [],
      visual: "CRT 开机光束展屏自检并抛出「为何只认 0 和 1」终端命题",
      narration: ["屏幕上千变万化的视频和游戏，", "拆到底层芯片里其实只剩零和一。", "人类习惯十进制，电脑为啥偏不照搬？"],
    },
    {
      id: "B02",
      intent: "演示十档电压在发热和噪声下互相串联的灾难",
      sourceIds: [],
      visual: "命令行触发十进制电压干扰测试，ASCII 波形阶梯混串报错",
      narration: ["假如电线用十种电压代表零到九，", "导线发热和电流杂音瞬间就会把信号掺串。", "只要漂移零点三伏，数字三就认成四。"],
    },
    {
      id: "B03",
      intent: "消磁硬切进入二进制双阈值开关与抗噪声安全区",
      sourceIds: [],
      visual: "Degauss 消磁切换，进度条标定高低电平中间大片隔离安全区",
      narration: ["而开关只有彻底导通和彻底断开两种状态。", "低电平算零、高电平算一，中间划出巨大隔离带，", "即使电压轻微抖动，也绝不会认错信号。"],
    },
    {
      id: "B04",
      intent: "展示晶体管高速通断与与或非门组合出全部运算",
      sourceIds: [],
      visual: "反白 TerminalMenu 切换门电路与 ASCII 与或非门阵",
      narration: ["上百亿个微型晶体管只管极速通断，", "再用与或非门把零和一拼出加减与图像。", "规则越单一，电路反而跑得越稳越快。"],
    },
    {
      id: "B05",
      intent: "以极简可靠收束并用 CRT 关机亮线收尾",
      sourceIds: [],
      visual: "全项通过验证后触发高能电子束极短关机收线",
      narration: ["别嫌二进制笨拙，简单到极致才抗噪可靠。", "每秒上亿次的开关闪烁砌出数字世界，", "万千画面，全站在一开一合上。"],
    },
  ],
};

const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 1439,
  sentences: [
    {
      id: "S01",
      beatId: "B01",
      from: 27,
      to: 88,
      text: "屏幕上千变万化的视频和游戏，",
      subs: [
        {from: 27, to: 88, text: "屏幕上千变万化的视频和游戏，", chars: [28, 32, 37, 41, 46, 51, 55, 59, 61, 66, 69, 72, 78, 78]},
      ],
    },
    {
      id: "S02",
      beatId: "B01",
      from: 94,
      to: 166,
      text: "拆到底层芯片里其实只剩零和一。",
      subs: [
        {from: 94, to: 166, text: "拆到底层芯片里其实只剩零和一。", chars: [95, 100, 104, 108, 113, 117, 122, 127, 138, 142, 146, 149, 154, 158, 158]},
      ],
    },
    {
      id: "S03",
      beatId: "B01",
      from: 175,
      to: 246,
      text: "人类习惯十进制，电脑为啥偏不照搬？",
      subs: [
        {from: 175, to: 246, text: "人类习惯十进制，电脑为啥偏不照搬？", chars: [175, 179, 182, 187, 191, 197, 200, 200, 211, 217, 220, 224, 227, 231, 235, 238, 238]},
      ],
    },
    {
      id: "S04",
      beatId: "B02",
      from: 271,
      to: 331,
      text: "假如电线用十种电压代表零到九，",
      subs: [
        {from: 271, to: 331, text: "假如电线用十种电压代表零到九，", chars: [272, 277, 280, 284, 288, 291, 296, 300, 304, 308, 311, 316, 319, 324, 324]},
      ],
    },
    {
      id: "S05",
      beatId: "B02",
      from: 337,
      to: 426,
      text: "导线发热和电流杂音瞬间就会把信号掺串。",
      subs: [
        {from: 337, to: 426, text: "导线发热和电流杂音瞬间就会把信号掺串。", chars: [337, 342, 347, 352, 358, 361, 365, 368, 373, 378, 391, 396, 400, 403, 407, 411, 415, 419, 419]},
      ],
    },
    {
      id: "S06",
      beatId: "B02",
      from: 435,
      to: 511,
      text: "只要漂移零点三伏，数字三就认成四。",
      subs: [
        {from: 435, to: 511, text: "只要漂移零点三伏，数字三就认成四。", chars: [436, 440, 443, 448, 452, 455, 460, 464, 464, 479, 483, 488, 492, 495, 499, 504, 504]},
      ],
    },
    {
      id: "S07",
      beatId: "B03",
      from: 536,
      to: 629,
      text: "而开关只有彻底导通和彻底断开两种状态。",
      subs: [
        {from: 536, to: 629, text: "而开关只有彻底导通和彻底断开两种状态。", chars: [537, 541, 547, 551, 556, 559, 567, 570, 575, 580, 592, 598, 601, 606, 610, 614, 619, 622, 622]},
      ],
    },
    {
      id: "S08",
      beatId: "B03",
      from: 638,
      to: 735,
      text: "低电平算零、高电平算一，中间划出巨大隔离带，",
      subs: [
        {from: 638, to: 735, text: "低电平算零、高电平算一，中间划出巨大隔离带，", chars: [638, 644, 647, 653, 657, 657, 670, 674, 678, 682, 686, 686, 694, 702, 706, 711, 714, 718, 722, 725, 728, 728]},
      ],
    },
    {
      id: "S09",
      beatId: "B03",
      from: 741,
      to: 814,
      text: "即使电压轻微抖动，也绝不会认错信号。",
      subs: [
        {from: 741, to: 814, text: "即使电压轻微抖动，也绝不会认错信号。", chars: [742, 747, 752, 755, 760, 764, 767, 772, 772, 778, 785, 789, 793, 796, 799, 804, 807, 807]},
      ],
    },
    {
      id: "S10",
      beatId: "B04",
      from: 839,
      to: 922,
      text: "上百亿个微型晶体管只管极速通断，",
      subs: [
        {from: 839, to: 922, text: "上百亿个微型晶体管只管极速通断，", chars: [841, 847, 854, 860, 862, 866, 871, 875, 880, 884, 895, 900, 906, 911, 915, 915]},
      ],
    },
    {
      id: "S11",
      beatId: "B04",
      from: 928,
      to: 1027,
      text: "再用与或非门把零和一拼出加减与图像。",
      subs: [
        {from: 928, to: 1027, text: "再用与或非门把零和一拼出加减与图像。", chars: [928, 933, 938, 945, 950, 955, 961, 972, 977, 982, 988, 999, 1003, 1008, 1012, 1016, 1020, 1020]},
      ],
    },
    {
      id: "S12",
      beatId: "B04",
      from: 1036,
      to: 1116,
      text: "规则越单一，电路反而跑得越稳越快。",
      subs: [
        {from: 1036, to: 1116, text: "规则越单一，电路反而跑得越稳越快。", chars: [1036, 1041, 1046, 1050, 1055, 1055, 1063, 1070, 1075, 1079, 1083, 1087, 1089, 1094, 1099, 1108, 1108]},
      ],
    },
    {
      id: "S13",
      beatId: "B05",
      from: 1141,
      to: 1235,
      text: "别嫌二进制笨拙，简单到极致才抗噪可靠。",
      subs: [
        {from: 1141, to: 1235, text: "别嫌二进制笨拙，简单到极致才抗噪可靠。", chars: [1142, 1147, 1151, 1156, 1159, 1162, 1166, 1166, 1184, 1188, 1192, 1196, 1200, 1209, 1215, 1219, 1224, 1228, 1228]},
      ],
    },
    {
      id: "S14",
      beatId: "B05",
      from: 1244,
      to: 1319,
      text: "每秒上亿次的开关闪烁砌出数字世界，",
      subs: [
        {from: 1244, to: 1319, text: "每秒上亿次的开关闪烁砌出数字世界，", chars: [1244, 1249, 1254, 1258, 1261, 1264, 1267, 1270, 1275, 1279, 1286, 1297, 1301, 1306, 1309, 1313, 1313]},
      ],
    },
    {
      id: "S15",
      beatId: "B05",
      from: 1325,
      to: 1385,
      text: "万千画面，全站在一开一合上。",
      subs: [
        {from: 1325, to: 1385, text: "万千画面，全站在一开一合上。", chars: [1325, 1330, 1334, 1339, 1339, 1353, 1358, 1362, 1365, 1369, 1373, 1375, 1380, 1380]},
      ],
    },
  ],
  beats: [
    {id: "B01", intent: "CRT 开机自检引出底层芯片为何拒绝十进制", from: 1, to: 258, sentenceStartIdx: 0, sentenceCount: 3},
    {id: "B02", intent: "演示十档电压在发热和噪声下互相串联的灾难", from: 259, to: 523, sentenceStartIdx: 3, sentenceCount: 3},
    {id: "B03", intent: "消磁硬切进入二进制双阈值开关与抗噪声安全区", from: 524, to: 826, sentenceStartIdx: 6, sentenceCount: 3},
    {id: "B04", intent: "展示晶体管高速通断与与或非门组合出全部运算", from: 827, to: 1128, sentenceStartIdx: 9, sentenceCount: 3},
    {id: "B05", intent: "以极简可靠收束并用 CRT 关机亮线收尾", from: 1129, to: 1439, sentenceStartIdx: 12, sentenceCount: 3},
  ],
};

const CAM_KEYS: CameraKeyframe[] = [
  {frame: 1, cx: 960, cy: 495, zoom: 0.96},
  {frame: 120, cx: 960, cy: 495, zoom: 1.0, ease: 'outCubic'},
  {frame: 256, cx: 960, cy: 495, zoom: 1.02, ease: 'linear'},
  // Screen 2: focus voltage interference plot
  {frame: 262, cx: 960, cy: 490, zoom: 1.0, ease: 'cut'},
  {frame: 520, cx: 960, cy: 485, zoom: 1.04, ease: 'inOutCubic'},
  // Screen 3: binary threshold monitor
  {frame: 526, cx: 960, cy: 490, zoom: 1.0, ease: 'cut'},
  {frame: 822, cx: 960, cy: 490, zoom: 1.03, ease: 'inOutCubic'},
  // Screen 4: logic gate inspector zoom
  {frame: 828, cx: 960, cy: 485, zoom: 1.03, ease: 'cut'},
  {frame: 1122, cx: 960, cy: 485, zoom: 1.06, ease: 'inOutCubic'},
  // Screen 5: PASS summary before power-off collapse
  {frame: 1128, cx: 960, cy: 495, zoom: 1.0, ease: 'cut'},
  {frame: 1418, cx: 960, cy: 495, zoom: 0.98, ease: 'linear'},
];

const TEN_LEVEL_PLOT = [
  '  0.5V [0]  1.0V [1]  1.5V [2]  2.0V [3]  2.5V [4]',
  '  ====      ====      ====      ====      ====    ',
  '  +0.3V HEAT/NOISE -> [3: 2.0V] ===> ERR! READ [4]',
  '  ================================================',
  '  [WARN] 电压阶梯过密，热噪声极易认错！',
];

const BINARY_ISOLATION_PLOT = [
  '  0.0V ─ 0.5V  [ LOGIC 0 ]  ████ 低电平稳态',
  '  ------------------------------------------------',
  '  0.5V ─ 3.0V  <=== 2.5V 抗干扰安全隔离带 ===>',
  '  ------------------------------------------------',
  '  3.0V ─ 5.0V  [ LOGIC 1 ]  ████ 高电平稳态',
];

const VERIFY_END = 1360;
const summaryBox = (verified: boolean) => [
  '  +--------------------------------------------+',
  `  |   RULE_SIMPLE ===> NOISE_IMMUNE  ${verified ? '[PASS]' : '[RUN] '}    |`,
  '  |   BILLIONS OF GATES @ NANOSECOND CLOCK     |',
  `  |   BINARY_STABILITY: ${(verified ? '100% VERIFIED  [OK]' : 'VERIFYING').padEnd(23)}|`,
  '  +--------------------------------------------+',
];

const RetroCrtDemoScene: React.FC = () => {
  const {frame, timeline} = useFilm();
  const cam = cameraAt(frame, CAM_KEYS);

  const screenIndex =
    frame < 258 ? 1 : frame < 524 ? 2 : frame < 827 ? 3 : frame < 1128 ? 4 : 5;
  const activeDegauss =
    screenIndex === 2 ? 258 : screenIndex === 3 ? 524 : screenIndex === 4 ? 827 : screenIndex === 5 ? 1128 : -999;

  return (
    <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden'}}>
      <CrtMonitorStage
        cam={cam}
        headerLeft={`VT-CRT // TERMINAL_0${screenIndex}`}
        headerRight={screenIndex === 2 ? 'WARN: NOISE_OVERFLOW' : 'SYNC LOCK // 60Hz'}
        powerOffStart={timeline.totalFrames - 14}
      >
        <DegaussGlitchTransition triggerFrame={activeDegauss} durationFrames={12}>
          {/* Screen 1 (f1..257): BIOS boot + core question */}
          {frame < 258 ? (
            <>
              <CrtBootScreen
                x={92}
                y={96}
                width={1720}
                rows={[
                  'BOOT: CPU_CORE_LOGIC ... [LOADED]',
                  'RADIX: BINARY (0 / 1) ... [VERIFIED]',
                  '疑问：电脑为何只认零和一？',
                ]}
                startFrame={1}
                endFrame={76}
                size={46}
              />
              <CommandTypewriter
                prompt="sys@cpu:~#"
                command="probe --radix 10"
                outputLines={[
                  {text: '视频与游戏拆到底层芯片，只剩零和一。', tone: 'bright'},
                  {text: '直接用十档电压行不行？', tone: 'amber'},
                ]}
                x={92}
                y={485}
                width={1720}
                size={48}
                startFrame={82}
                typeEndFrame={115}
                outputStartFrame={118}
                outputStepFrames={14}
              />
            </>
          ) : null}

          {/* Screen 2 (f258..523): 10-level voltage crosstalk test */}
          {frame >= 258 && frame < 524 ? (
            <>
              <CommandTypewriter
                prompt="lab@volt:~#"
                command="stress --levels 10 --noise 0.3V"
                outputLines={[{text: '[ERR] 十档间隔太窄，噪声立刻窜位！', tone: 'alert'}]}
                x={92}
                y={108}
                width={1720}
                size={46}
                startFrame={262}
                typeEndFrame={296}
                outputStartFrame={300}
              />
              <AsciiArtPlot
                rows={TEN_LEVEL_PLOT}
                x={92}
                y={308}
                width={1740}
                size={40}
                startFrame={310}
                rowStepFrames={6}
                rowTones={{2: 'amber', 4: 'amber'}}
              />
              <TerminalProgressBar
                label="抗噪容限 MARGIN"
                percent={15}
                x={92}
                y={695}
                width={1680}
                segments={18}
                size={44}
                startFrame={425}
                endFrame={475}
                warnAbove={10}
              />
            </>
          ) : null}

          {/* Screen 3 (f524..826): Binary two-state isolation */}
          {frame >= 524 && frame < 827 ? (
            <>
              <CommandTypewriter
                prompt="lab@volt:~#"
                command="switch --mode BINARY"
                outputLines={[{text: '[OK] 开关只有彻底断开与彻底导通两态', tone: 'green'}]}
                x={92}
                y={108}
                width={1720}
                size={46}
                startFrame={530}
                typeEndFrame={576}
                outputStartFrame={584}
              />
              <TerminalProgressBar
                label="低电平 0"
                percent={12}
                x={92}
                y={290}
                width={1580}
                segments={18}
                size={42}
                startFrame={605}
                endFrame={645}
                tone="green"
              />
              <TerminalProgressBar
                label="高电平 1"
                percent={94}
                x={92}
                y={360}
                width={1580}
                segments={18}
                size={42}
                startFrame={628}
                endFrame={668}
                tone="bright"
              />
              <AsciiArtPlot
                rows={BINARY_ISOLATION_PLOT}
                x={92}
                y={465}
                width={1740}
                size={40}
                startFrame={675}
                rowStepFrames={12}
                rowTones={{2: 'amber', 4: 'bright'}}
              />
            </>
          ) : null}

          {/* Screen 4 (f827..1127): Transistors + Logic Gate Menu */}
          {frame >= 827 && frame < 1128 ? (
            <>
              <CommandTypewriter
                prompt="core@alu:~#"
                command="exec --gates AND OR NOT"
                outputLines={[{text: '上百亿晶体管极速通断，拼出算术与画面', tone: 'bright'}]}
                x={92}
                y={104}
                width={1720}
                size={46}
                startFrame={827}
                typeEndFrame={872}
                outputStartFrame={880}
              />
              <TerminalMenu
                items={[
                  {label: '与门 AND : 两路全亮才输出 1', tag: '[1 & 1 = 1]', tone: 'green'},
                  {label: '或门 OR  : 任一路亮即输出 1', tag: '[1 | 0 = 1]', tone: 'green'},
                  {label: '非门 NOT : 输入零一瞬间反转', tag: '[ !0 = 1 ]', tone: 'amber'},
                ]}
                activeIndex={2}
                stepFrames={28}
                x={92}
                y={310}
                width={1660}
                size={46}
                startFrame={885}
              />
              <div
                style={{
                  position: 'absolute',
                  left: 92,
                  top: 668,
                  padding: '12px 24px',
                  border: `2px solid ${CRT_COLORS.phosphor}`,
                  fontFamily: FONT_SANS,
                  fontWeight: 700,
                  fontSize: 48,
                  color: CRT_COLORS.phosphorBright,
                  opacity: frame >= 985 ? 1 : 0,
                }}
              >
                规则极简 · 越稳越快
              </div>
            </>
          ) : null}

          {/* Screen 5 (f1128..1439): Final PASS box + CRT PowerOff at last 14f */}
          {frame >= 1128 ? (
            <>
              <CommandTypewriter
                prompt="sys@verify:~#"
                command="commit --reliability MAX"
                x={92}
                y={96}
                width={1720}
                size={48}
                startFrame={1128}
                typeEndFrame={1172}
              />
              <AsciiArtPlot
                rows={summaryBox(frame >= VERIFY_END)}
                x={92}
                y={200}
                width={1740}
                size={42}
                startFrame={1176}
                rowStepFrames={12}
                rowTones={{1: 'green', 3: 'amber'}}
              />
              <div
                style={{
                  position: 'absolute',
                  left: 92,
                  top: 500,
                  padding: '14px 28px',
                  border: `2px solid ${CRT_COLORS.amber}`,
                  fontFamily: FONT_SANS,
                  fontWeight: 700,
                  fontSize: 50,
                  color: CRT_COLORS.phosphorBright,
                  opacity: frame >= 1218 ? 1 : 0,
                }}
              >
                万千数字画面 · 站在一开一合上
              </div>
              <TerminalProgressBar
                label="抗噪稳定性"
                percent={100}
                x={92}
                y={640}
                width={1680}
                segments={20}
                size={46}
                startFrame={1260}
                endFrame={VERIFY_END}
                tone="green"
              />
            </>
          ) : null}
        </DegaussGlitchTransition>
      </CrtMonitorStage>

      <RetroCrtSubtitles
        highlights={[
          {text: '零和一', role: 'A'},
          {text: '十种电压', role: 'B'},
          {text: '高电平', role: 'A'},
          {text: '与或非门', role: 'A'},
          {text: '一开一合', role: 'B'},
        ]}
        emphasis={['十进制', '隔离带', '晶体管', '二进制']}
      />
    </div>
  );
};

void FONT_MONO;

export const {Root} = defineFilm({
  style: 'retro-crt',
  slug: 'demo-retro-crt',
  defaultAudioSrc: 'demo-audio/retro-crt.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest: ({timeline, manifest}) => {
    const camAt = (f: number) => cameraAt(f, CAM_KEYS);

    // Screen 1
    manifest.event({frame: 2, type: 'degauss', gain: 0.72, duration: 0.45, pan: 0});
    manifest.event({frame: 76, type: 'beep', gain: 0.65, duration: 0.14, pan: 0});
    emitCrtTextEvents(manifest, {
      id: 's1-boot-q',
      text: '疑问：电脑为何只认零和一？',
      x: 92,
      y: 255,
      size: 46,
      startFrame: 46,
      endFrame: 76,
      toFrame: 257,
      sound: 'tick',
      cam: camAt(80),
    });
    emitCrtTextEvents(manifest, {
      id: 's1-radix10',
      text: '直接用十档电压行不行？',
      x: 112,
      y: 630,
      size: 44,
      startFrame: 132,
      endFrame: 145,
      toFrame: 257,
      sound: 'beep',
      cam: camAt(160),
    });

    // Screen 2
    manifest.event({frame: 258, type: 'degauss', gain: 0.78, duration: 0.35, pan: 0});
    manifest.event({frame: 262, type: 'glitch', gain: 0.58, duration: 0.25, pan: 0});
    emitCrtTextEvents(manifest, {
      id: 's2-err',
      text: '[ERR] 十档间隔太窄，噪声立刻窜位！',
      x: 112,
      y: 185,
      size: 42,
      startFrame: 300,
      endFrame: 312,
      toFrame: 523,
      sound: 'beep',
      cam: camAt(320),
    });
    emitCrtTextEvents(manifest, {
      id: 's2-warn',
      text: '电压阶梯过密，热噪声极易认错！',
      x: 92,
      y: 505,
      size: 40,
      startFrame: 334,
      endFrame: 350,
      toFrame: 523,
      sound: 'tick',
      cam: camAt(365),
    });

    // Screen 3
    manifest.event({frame: 524, type: 'degauss', gain: 0.78, duration: 0.35, pan: 0});
    manifest.event({frame: 528, type: 'glitch', gain: 0.55, duration: 0.22, pan: 0});
    emitCrtTextEvents(manifest, {
      id: 's3-ok',
      text: '[OK] 开关只有彻底断开与彻底导通两态',
      x: 112,
      y: 185,
      size: 42,
      startFrame: 584,
      endFrame: 602,
      toFrame: 826,
      sound: 'beep',
      cam: camAt(610),
    });
    emitCrtTextEvents(manifest, {
      id: 's3-guard',
      text: '0.5V ─ 3.0V 抗干扰安全隔离带',
      x: 92,
      y: 565,
      size: 40,
      startFrame: 699,
      endFrame: 725,
      toFrame: 826,
      sound: 'click',
      cam: camAt(735),
    });

    // Screen 4
    manifest.event({frame: 827, type: 'degauss', gain: 0.78, duration: 0.35, pan: 0});
    manifest.event({frame: 913, type: 'click', gain: 0.65, pan: 0});
    manifest.event({frame: 941, type: 'click', gain: 0.65, pan: 0});
    emitCrtTextEvents(manifest, {
      id: 's4-gates',
      text: '上百亿晶体管极速通断，拼出算术与画面',
      x: 112,
      y: 185,
      size: 42,
      startFrame: 885,
      endFrame: 905,
      toFrame: 1127,
      sound: 'tick',
      cam: camAt(910),
    });
    emitCrtTextEvents(manifest, {
      id: 's4-fast',
      text: '规则极简 · 越稳越快',
      x: 92,
      y: 668,
      size: 48,
      startFrame: 985,
      endFrame: 1002,
      toFrame: 1127,
      sound: 'beep',
      cam: camAt(1015),
    });

    // Screen 5
    manifest.event({frame: 1128, type: 'degauss', gain: 0.78, duration: 0.35, pan: 0});
    emitCrtTextEvents(manifest, {
      id: 's5-pass',
      text: '万千数字画面 · 站在一开一合上',
      x: 92,
      y: 500,
      size: 50,
      startFrame: 1218,
      endFrame: 1236,
      toFrame: timeline.totalFrames,
      sound: 'none',
      cam: camAt(1250),
    });
    manifest.event({frame: VERIFY_END, type: 'beep', gain: 0.65, duration: 0.14, pan: 0});
    manifest.text({
      id: 's5-verified', text: '100% VERIFIED [OK]',
      fromFrame: VERIFY_END, writeEndFrame: VERIFY_END, toFrame: timeline.totalFrames - 15,
      fontSize: 41, box: [120, 420, 1855, 486],
    });
    manifest.event({frame: timeline.totalFrames - 14, type: 'power_off', gain: 0.78, duration: 0.38, pan: 0});
  },
  Component: RetroCrtDemoScene,
});
