# 暗色科技（Dark Tech Keynote）— 风格书

> 面向高精度科技概念与工程机制的黑曜石发布会舞台：一屏一个绝对焦点，依靠光束扫掠、粒子凝聚、线框实体化与光学变焦完成论证，拒绝拥挤排版与塑料卡片。
> 语法参考（仅限语法）：极简硬件工程拆解镜头、单色光束数据流短片、科学光学暗室可视化；严禁抄袭任何品牌图标、商业宣传语或配乐。

## 1. 本质与非我边界（Essence, and what it is not）

- **光学暗室舞台**：无边际黑曜石暗室（`#070a12`–`#0d1322`），一切结构凭自身发光边缘、扫描光束与景深虚化建立空间层次，不依赖任何纸张或矩形底框。
- **一屏一焦点**：单屏保留 `40%+` 暗色负空间，让主视觉体或单一光路曲线的投影高度达到画幅高度的三分之一。
- **数字与物理同频**：核心读数与物理单位在解说吐出该词的同一拍落定（`mark()` 同步），读数本身即视觉锚点。
- **不是什么**：
  - 不是「暗底 PPT 卡片盒」——严禁把各段结论塞进圆角毛玻璃卡片并排罗列。
  - 不是「霓虹故障终端」——禁止 CRT 扫描线、ASCII 框或像素色裂（那属于 `retro-crt`）。
  - 不是「手绘笔记 / 黑板」——没有纸纹、粉笔颗粒、橡皮擦或笔尖轨迹。

## 2. 材质与渲染（Materials & rendering）

- **世界层材质（World Space，随镜头运动）**：
  - 世界层以 1.2 px、13% 的正交微网格交代平移和推拉。
  - 主体仅用两种表现态：**精密线框态**（`1.5–2.5px` 冷光轮廓）与**金属暗蓝实体态**（`#101b30` 实心填充 + 高亮边缘线）。
  - 远处漂移的确定性尘粒每七粒取一粒琥珀色。
- 径向背景、暗角与字幕带固定于屏幕。

## 3. 色彩逻辑（Colour logic）

- **四层明度秩序**：黑曜基底 `5%` → 暗蓝构件体 `12%` → 辅助电网与说明 `55%` → 冷青/琥珀光子亮点与银白标题 `92%+`。
- **分工铁律**：
  - **中性基底**：深空黑曜石与午夜蓝承托发光元素，绝不使用暖米白。
  - **单一结构主光色**：冷青（Cyber Cyan）专门代表标准系统、信号光路、精密轨道与正常读数。
  - 琥珀用来标记误差、临界值和核心反例，在背景尘粒中少量呼应。
  - **严禁多色杂糅**：同屏发光色相严禁超过 2 种；90% 注解维持冷静银白或灰蓝。
- **示例色板（仅作参考）**：黑曜底 `#070a12` / 暗蓝体 `#101b30` / 银白字 `#eaf2ff` / 灰蓝字 `#88a0c6` / 冷青 `#2de2e6` / 琥珀 `#ff9f38`。

## 4. 字体与字幕（Type & subtitles）

- **字体栈**
  - 中文主标题与注解：`Noto Sans SC`（`FONT_SANS`，`fontWeight: 700`）。
  - 数字用 Orbitron / Audiowide，英文微标可用系统等宽栈（SF Mono、Menlo、Monaco）。
- **字号约束（1080p）**：核心大数字 `88–136px`；主标题 `56–84px`；引线注解 `>= 40px`（硬底线）。
- **渲染安全律**：在 CSS 缩放画布内，汉字与混排文本统一用 HTML `<div>`（`<foreignObject>` 或世界层绝对定位 `div`）渲染，严禁缩放 SVG `<text fontWeight={900}>`。
- 深黑曜字幕带配 1 px 青色顶线，高亮 A/B 分别指定深色字 #07111a、#1a0f04。

- **阅读时间**。从字写完、数字稳定或遮挡解除起，制作时留足 `max(1.8, CJK/4.5 + 其他/15 + 1)` 秒。1.8 秒是风格要求，check 只核对登记区间与公式。运镜、裁切和字幕遮挡须看画面。

## 5. 运动质感（Motion quality）

- **连续阻尼物理感**：原生 `30fps` 丝滑连续运动。核心进场与变焦统一采用高速起步、长尾平滑落位的 `easeOutExpo` 或 `easeOutCubic`，禁止卡通弹性过冲。
- 用传入的帧区间调节粒子聚合和线框填充，让其完成时刻呼应讲解。
- **静止节制**：远处微尘稳速低幅漂移，镜头停顿期绝无无因果的随机剧烈震动。

## 6. 镜头语法（Camera grammar）

- **运镜词汇**：
  - `Optical Push-In`：从 `zoom 0.92` 推近 `1.22`，切入微观部件或高光数字；
  - `Orbital Lateral Drift`：沿 `3200px+` 宽舞台横移追踪因果或信号链路；
  - `Blur Push`：Z 轴急速推进模糊与后层线框对焦接棒；
  - `Stage Pull-Back`：收束全场揭示多子系统拓扑全貌。
- **硬约束**：视觉主体高度占全画幅高度 `>= 1/3`；至少采用 4 种不同机位/景别调度；仅允许虚化推进、焦平面切换、光扫抹出与硬切，禁用纸张翻页或印章。

## 7. 声音与拟音（Sound palette）

建议 `script.mood` 取 `tech`。`emitDarkTechTextEvents` 登记文字，`sound` 可选 `data_pulse`、`hit`、`whoosh`、`click`、`none`，默认 `data_pulse`。有声时在 `startFrame` 发一次。独立动作和 `tick` 直接调用 `manifest.event`。

| Foley 事件 | 合成与登记 |
|---|---|
| `data_pulse` | 920 和 1840 Hz 双频衰减，均随 `pitch` 缩放；可随标题登记。 |
| `whoosh` | 220–1200 Hz 低频气流叠渐强的 900–3400 Hz 噪声；随文字或推进动作登记。 |
| `hit` | 与 `slam`、`thud` 共用下滑低音与 450–2800 Hz 瞬态；可随标题登记。 |
| `click`、`tick` | 分别为 1650、1100 × `pitch` Hz 短音，叠高通噪声。`tick` 直接登记。 |

自动配乐按稿件的 mood 选曲，−19 dB 是侧链压缩前的基础增益。Foley 合成按 type 选择算法，pan 默认居中；需要声像偏移时显式登记。

## 8. 介质独有动作（Native moves）

1. **光扫显影（`LightSweepReveal`）**：斜向高亮光束自左向右抹开隐藏文字或线框组件。适用举例：原子钟发射模块揭幕；芯片掩膜透光显影；光谱仪光栅揭示。
2. **焦点转移**。每个 `FocusRack` 控制单层，默认模糊量 6.5 px。分别安排两层可完成前后交焦。
3. **粒子凝聚（`ParticleAssemble`）**：`mulberry32` 确定性星点按 `easeOutExpo` 聚拢为精确几何靶标或节点环。适用举例：四星信号交汇锁定坐标；光子聚焦视网膜；晶体点阵排布。
4. **线框实体化**。`WireframeToSolid` 在指定填充区间内逐渐填实轮廓。
5. **数据曲线与读数**。`GlowDataLine` 默认绘开放折线和端点，指定 `areaBaselineY` 可填充下方区域。`TelemetryCounter` 的整数读数可能在锁定前舍入到目标值。
6. **虚化推进**。`BlurPushTransition` 每实例处理一个子层，默认模糊量 10 px。下一层的进场由场景安排。

## 9. 介质陷阱（Pitfalls of the medium）

- **圆角霓虹框变廉价模板**：严禁给每组文字画圆角矩形框；**修法**：只用细引导线或纯色地台投影建立对齐。
- 全屏模糊会增加渲染时间。把辉光画进背景，局部变焦再用模糊层。
- **单调纯黑低丰富度**：大块静止黑场容易连续低变化；**修法**：组合漂移微尘、生长曲线光标点与持续微推运镜，保持画面信息流动性。

## 10. 引擎接口（Engine）

[风格导出](../../template/src/styles/dark-tech/index.ts)。将示例保存为本片 `Film.tsx` 同目录的 `Scene.tsx`，在 `Film.tsx` 导入 Scene 与 buildManifest，传给 `defineFilm({style, slug, defaultScript, defaultTimeline, buildManifest, Component: Scene})` 并移除未创作桩。示例时间轴为 240 帧，预览时设置相应的 defaultTimeline。实片将示例帧替换为本片语音标记。

元数据阶段先调用 buildManifest 登记可读文字及独立拟音，再渲染 JSX。组件与清单共用 1 基创作帧（Remotion 物理帧加一）。

```tsx
import type {BuildManifestContext} from '../../core';
import {
  DarkTechStage, DarkTechSubtitles, GlowDataLine, LightSweepReveal,
  TechHeadline, emitDarkTechTextEvents,
} from '../../styles/dark-tech';

const cam = {cx: 960, cy: 540, zoom: 1};
const reveal = {startFrame: 8, endFrame: 44};
const lineEnd = 210;
const title = {text: '每日快 38 微秒', size: 74};
const pts: [number, number][] = [[240, 650], [660, 550], [1060, 420], [1480, 300]];

export function buildManifest({manifest, timeline}: BuildManifestContext) {
  emitDarkTechTextEvents(manifest, {
    ...title, ...reveal, id: 'clock', x: 180, y: 150,
    toFrame: timeline.totalFrames, cam, sound: 'data_pulse', pan: -0.5,
  });
  manifest.event({type: 'tick', frame: lineEnd, gain: 0.48, pan: 0.54});
}

export function Scene() {
  return <>
    <DarkTechStage cam={cam} worldWidth={3400} worldHeight={1800}>
      <LightSweepReveal x={180} y={140} width={960} height={150} {...reveal}>
        <TechHeadline {...title} x={0} y={10} tone="cyan" {...reveal} />
      </LightSweepReveal>
      <GlowDataLine points={pts} startFrame={110} endFrame={lineEnd} tone="amber"
        worldWidth={3400} worldHeight={1800} />
    </DarkTechStage>
    <DarkTechSubtitles />
  </>;
}
```

## 11. 变化空间（Variation space）

每次创作须结合题材重写场景结构与空间隐喻；以下远离示范片的路径仅供参考：
- **3 种结构**：1）宏观灾难误差倒推回微观物理量级；2）左右双光路（正常态青线 vs 异常态琥珀线）平行对照汇合；3）按数量级跨 4 层 `BlurPushTransition` 剥洋葱深入。
- **3 种开场**：1）单粒青光粒子分裂凝聚成核心悬念符号；2）超大 `TelemetryCounter` 随首句重音跳定数字后拉出背景模型；3）极近特写斜向 `LightSweepReveal` 滑扫金属切面。
- **3 种结尾**：1）大幅退回深空暗场只留一颗琥珀锚点孤亮；2）双焦层同时清晰合焦并排点亮终极结论；3）所有辅助线退去只余简洁公式与核心句静立中央。

---

示范片拆解：见 [DEMO.md](DEMO.md)（写好 treatment 初稿后再阅读）。
