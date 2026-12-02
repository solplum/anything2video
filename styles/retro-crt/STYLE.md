# 复古电子（Retro CRT Terminal）— 风格书

> 将整张画幅放进带弧面玻光、扫描线栅格与磷光余辉的阴极射线管（CRT）终端之中：画面通过自检开机、命令敲入、ASCII 字符矩阵与电子束偏转实时写入显存。
> 语法参考（仅限语法）：早期 UNIX/VT100 绿磷字符控制台、模拟示波器矢量波形屏、BIOS 自检日志；严禁抄袭现有作品台词、版权图标或乱码堆砌。

## 1. 本质与非我边界（Essence, and what it is not）

- **真实硬件显像管**：观众直视一台通电老式 CRT 显示器屏幕（炭黑机壳内框 + 屏内微凸玻光与细密横扫线），一切字符与波形均靠单色磷光体受电子束激发点亮。
- **串行行序逻辑**：遵循严格的字节与扫描顺序——命令敲击完后吐输出、ASCII 图谱自上而下逐行刷出、进度条按整格离散跳变。
- **显存状态可视**：错误触发琥珀高反显警报，界面切换依靠消磁震颤（`DegaussGlitchTransition`）或清屏跳切，不平缓滑走桌面。
- **不是什么**：
  - 不是「暗色科技发布会（`dark-tech`）」——没有光滑金属质感、浅景深散景和阻尼柔滑推拉。
  - 不是「纯黑网页放绿字」——必须包含扫描线质感、磷光微晕、反白高亮终端条与真实命令行交互节拍。
  - 中文项目可用中文解释、英文命令；终端同样可以显示其他语言。

## 2. 材质与渲染（Materials & rendering）

- **显像管层与栅格纹理**：
  - 基底为深磷绿黑 `#041009`，外框包裹炭黑显示器壳缘 `#050907` 与弧面暗角。
  - 全屏覆盖轻度水平扫描线（间隔 `4px`、不透明度 `<= 0.14`，确保不糊字）与柔和周期垂直刷新亮带。
  - 高亮字块与波形附加克制的同色荧光余辉（适度 `text-shadow` / 双层低透明矢量描边）。
- **坐标与排版安全律**：
  - 主舞台在安全显像区（`[84, 56] .. [1836, 892]`）内排布，允许 `cameraCssTransform` 做诊断窗口局域推近或消磁颤动。
  - 文本与字符矩阵全部用 HTML `<div>`（`FONT_MONO` 与 `FONT_SANS`）及矢量 `<path>` 实现，严禁缩放 SVG `<text fontWeight={900}>`。

## 3. 色彩逻辑（Colour logic）

- **三色单磷秩序**：
  - **机壳与屏底（90%+ 低亮基底）**：管壳黑 `#050907`、磷底 `#041009`、暗辅助格线 `#276b3b`。
  - **P1 荧光绿（主信息通道）**：主荧光绿 `#7dff8a` 负责命令、正常数据、进度填充与核心图表；浅白绿 `#dcffe2` 负责大标题与字幕正文，保证通透锐利。
  - 常规 BIOS 标头与 WARN 可用琥珀色，严重报错可用 alert 色 #ff6b4a。
- **禁止杂色**：严禁蓝紫粉等赛博糖果色；反白选中条统一采用 `#7dff8a` 或 `#ffb347` 实底配 `#041009` 深黑字。

## 4. 字体与字幕（Type & subtitles）

- **字体栈**：等宽提示符、ASCII 框线与进度格严格采用 `FONT_MONO`；中文主标题与核心阐释采用 `FONT_SANS`（`fontWeight: 700`），保持紧凑像素感与高易读性。
- 核心标题可取 52–84 px，命令默认 48 px。ASCII 图表和菜单应在缩略图下保持清晰。
- **字幕带融合**：底部 `170px`（`y = 910..1080`）化为显像管底部状态解码条：深磷绿底配 `2px` 荧光顶边框，正文 `#dcffe2`（单行 58 px、两行 56 px），高亮词以高对比反白荧光块呈现。
- **阅读时间**。从字写完、数字稳定或遮挡解除起，制作时留足 `max(1.8, CJK/4.5 + 其他/15 + 1)` 秒。1.8 秒是风格要求，check 只核对登记区间与公式。运镜、裁切和字幕遮挡须看画面。

## 5. 运动质感（Motion quality）

- **离散电子节拍**：拒绝黏稠弹性与慢悠悠渐变——字符敲入严格按 `Math.floor` 整字递增、进度条一格一格刚性跳跃、菜单选择条整行瞬间反显跳转；少部分示波线平滑扫描推进。
- 光标每 15 帧切换，一轮明灭 30 帧；输出行接管时隐去。
- 用键入或逐行刷新开场，消磁覆盖期间由场景切换内容。

## 6. 镜头语法（Camera grammar）

- **运镜词汇**：
  - `CRT Warmup`（开机展开）：水平光束垂直撑开锁定屏幕工作区；
  - `Window Inspection`（诊断框推近）：快速变焦至双栏或多窗界面中 `>= 45%` 视窗的子诊断面板特写；
  - 消磁时可安排一次诊断窗口切换；组件本身偏移并改变同一组子项副本的色相。
  - `Power-Off Collapse`（尾声关机）：片尾压成一道荧光横线，再缩为亮点。
- **硬边界**：
  - 关机用 `CrtMonitorStage.powerOffStart` 设置启动帧，最后一帧光点变暗。
  - 视觉主体面积 `>= 1/3` 画幅，文字安全停留在 `y < 890`。

## 7. 声音与拟音（Sound palette）

建议 `script.mood` 取 `tech`。`emitCrtTextEvents` 登记文字，`sound` 可选 `tick`、`beep`、`click`、`none`。默认 `tick` 在写入区间按固定步长登记，默认每 5 帧一次，最小间隔 3 帧。`beep`、`click` 在开始帧各发一次。中文主内容是中文项目的创作默认，终端组件可显示其他语言。

| Foley 事件 | 合成与登记 |
|---|---|
| `beep` | 1046 × `pitch` Hz 衰减正弦音；用于自检或执行提示。 |
| `tick`、`click` | 分别为 1100、1650 × `pitch` Hz 短音叠高频瞬态；用于键入或指定落点。 |
| `degauss`、`glitch` | 前者是 60 Hz 线圈振荡与下滑衰减音，后者是被 45 Hz 周期切断的 600–6800 Hz 噪声。动作开始时直接登记。 |
| `crt_hum` | 60 × pitch Hz 电源嗡鸣叠二、三次谐波，在需要的区间直接登记。 |
| `power_off` | 下滑正弦哨声；在 `powerOffStart` 对应的清单帧直接登记。 |

自动配乐按稿件的 mood 选曲，−19 dB 是侧链压缩前的基础增益。Foley 合成按 type 选择算法，pan 默认居中；需要声像偏移时显式登记。

## 8. 介质独有动作（Native moves）

1. **开机自检（`CrtBootScreen`）**：水平绿线瞬时垂直展屏，逐行刷出 BIOS 页眉与内存计数 `[OK]`。适用举例：计算机高低电平冷启动；天体光谱终端初始化；通信协议栈加载。
2. **命令敲入（`CommandTypewriter`）**：提示符配闪烁光标 `█` 逐字打入指令并吐出结论行。适用举例：查询逻辑门真值表；运行散射波长扫描指令；读取传感器寄存器。
3. **ASCII 字符图（`AsciiArtPlot`）**：等宽 `█▓▒░` 块与 `╔═╗║╚╝` 线框逐行绘制原理图与阶梯波。适用举例：高低电平电路开关图；音频量化阶梯对比；能量衰减直方矩阵。
4. **步进进度条**。`TerminalProgressBar` 默认 16 段，用 `#` 和 `-` 绘制。curPct ≥ warnAbove 时告警，默认阈值 101。
5. **反白终端菜单（`TerminalMenu`）**：竖列选项配整行实心反白光标条逐项跳转点选。适用举例：排除三种伪因假说；切换物理观测边界条件；对比编解码模式。
6. **消磁**。`DegaussGlitchTransition` 接收 triggerFrame 和 children，默认持续 12 帧（0.4 秒），可自定时长。
7. **关机收线**。从 powerOffStart 起压缩屏幕，点亮后保持到创作帧 N−1，在 N 变暗。
8. **示波器波形（`OscilloscopeTrace`）**：绿色/琥珀磷光实时绘制李萨如与时域波形，用于频谱、时钟或调制演示。

## 9. 介质陷阱（Pitfalls of the medium）

- 关机后逐帧检查成片的暗像素比例。连续黑段超过 0.5 秒才失败，单个亮点无法保证通过。
- **真机小字号与重扫线糊掉**：字号 `< 40px` 或黑扫线过浓会导致远看一片糊绿；**修法**：关键字号一律 `>= 42–80px`，扫线透明度 `<= 0.14`。
- **中英文混排致使 ASCII 框歪斜**：混用比例字体破坏等宽对齐；**修法**：框线与图表主格严格用 `FONT_MONO`，中文解释放在独立固定宽网格格点或独行标题。

## 10. 引擎接口（Engine）

[风格导出](../../template/src/styles/retro-crt/index.ts)。将示例保存为本片 `Film.tsx` 同目录的 `Scene.tsx`，在 `Film.tsx` 导入 Scene 与 buildManifest，传给 `defineFilm({style, slug, defaultScript, defaultTimeline, buildManifest, Component: Scene})` 并移除未创作桩。示例时间轴为 240 帧，预览时设置相应的 defaultTimeline。实片将示例帧替换为本片语音标记。

元数据阶段先调用 buildManifest 登记可读文字及独立拟音，再渲染 JSX。组件与清单共用 1 基创作帧（Remotion 物理帧加一）。

```tsx
import {useFilm, type BuildManifestContext} from '../../core';
import {
  CrtMonitorStage, CommandTypewriter, TerminalProgressBar, DegaussGlitchTransition,
  RetroCrtSubtitles, emitCrtTextEvents,
} from '../../styles/retro-crt';

const cmd = {
  command: 'scan --binary', prompt: '', x: 120, y: 140,
  size: 56, startFrame: 20, typeEndFrame: 58,
};
const meter = {
  label: 'VCC_MARGIN', percent: 88, x: 120, y: 320, size: 44,
  startFrame: 80, endFrame: 126,
};
const degauss = 80;

export function buildManifest({manifest, timeline}: BuildManifestContext) {
  const off = timeline.totalFrames - 12;
  // 空提示符与命令之间仍有 14 px 间距。
  emitCrtTextEvents(manifest, {
    id: 'command', text: cmd.command, x: cmd.x + 14, y: cmd.y,
    size: cmd.size, startFrame: cmd.startFrame, endFrame: cmd.typeEndFrame,
    toFrame: off - 1, sound: 'tick', pan: -0.4,
  });
  emitCrtTextEvents(manifest, {
    id: 'meter', text: 'VCC_MARGIN [##############--]  88%', x: meter.x, y: meter.y,
    size: meter.size, startFrame: meter.startFrame, endFrame: meter.endFrame,
    toFrame: off - 1, sound: 'none',
  });
  manifest.event({type: 'degauss', frame: degauss, pan: 0});
  manifest.event({type: 'power_off', frame: off, pan: 0});
}

export function Scene() {
  const {timeline} = useFilm();
  return <>
    <CrtMonitorStage powerOffStart={timeline.totalFrames - 12}>
      <CommandTypewriter {...cmd} />
      <DegaussGlitchTransition triggerFrame={degauss}>
        <TerminalProgressBar {...meter} />
      </DegaussGlitchTransition>
    </CrtMonitorStage>
    <RetroCrtSubtitles />
  </>;
}
```

## 11. 变化空间（Variation space）

每部片应独立定义终端角色（内核终端 / 示波器 / 档案检索机）与交互顺序；以下远离示范片的路径仅供参考：
- **3 种结构**：1）报错日志逆推（开场直接红橙报错 `[ERR]`，逐条排除三项伪因）；2）采样量化推演（先现连续示波曲线，再步进离散量化成离散表）；3）双机对比终端（上下分屏同步跑通两套参数基准）。
- **3 种开场**：1）跳过 BIOS，由琥珀告警条横切破屏；2）由用户敲下第一条查询命令直接刷出大框图；3）左半屏先亮出跳动波形再拉出右侧控制台。
- **3 种结尾**：1）全项 `[PASS]` 后 `CrtMonitorStage.powerOffStart` 缩点利落断电；2）不做关机收线，在最后参数对比表上触发轻量 `DegaussGlitchTransition` 留闪烁光标稳态定格；3）退回多窗口总控概览亮起全局绿色状态灯。

---

示范片拆解：见 [DEMO.md](DEMO.md)（写好 treatment 初稿后再阅读）。
