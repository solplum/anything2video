# 大字排版（Kinetic Type）— 风格书

> 字就是演员：高对比纯平平面上，关键词踩着旁白重音直接砸入舞台，一屏只留一个绝对焦点；没有装饰卡片，也没有边框与渐变，只靠字形尺幅、留白张力与精准节奏演完整部短片。
> 语法参考（仅限语法）：现代动态排版短片、Swiss Editorial 平面海报与快节奏字效片头——只借鉴字号反差、留白构图与干脆切分，严禁复制既有文案、图形或音乐。

## 1. 本质与非我边界（Essence, and what it is not）

- **字就是演员**：关键词按逐字时间戳踩在重音或说出的那一帧砸入画面，文字本身承担起人物表演、冲突对比与情绪转折。
- **绝对单焦点与巨幅字号差**：一屏只允许存在一个核心焦点；主词与辅助说明字号比至少 **`3:1`**（例如 `280px` 主字配 `52px` 辅句）。
- **严苛三色纯平世界**：主舞台使用 **米白、墨黑、朱红** 三种纯平色值（底色与字色可在三者间高对比反转），**零渐变、零投影、零磨砂玻璃、零发光**。
- **硬切与推页**：页面切换依靠干净的硬切、朱红/墨黑实色带推屏、或穿过文字笔画内孔进入下一幕；**绝不用矩形框或圆角卡片把字包起来**。
- **迅疾节奏与留白呼吸**：入场紧凑利落（`0.3–0.4s`），退场干脆利落（`~0.18s`），落定后留出短促呼吸停顿让观众看清。

**非我边界**：不是卡片排版（禁止任何矩形底框、圆角胶囊卡、分隔阴影框），也不是手写笔记或粉笔板书（不做逐笔模拟手绘，所有文字为锐利印刷级几何字形），更不是多色霓虹故障屏。

## 2. 材质与渲染（Materials & rendering）

- **矢量锐利平面**：全部文字与色带在原生 `1920×1080` SVG / HTML 矢量层直接光栅化，任意放大下边缘保持刀切般锐利，禁止位图缩放。
- 主字靠负空间与字重对比突出。`ScaleLadder` 的辅助线宽为 4 px。
- 常规页面在 1920×1080 版心排字，需要运镜时给 KineticScene 传入相机。

## 3. 色彩逻辑（Colour logic）

- **唯一三色系统（示例色板）**：米白纸底 `#f5f0e6`、浓墨黑 `#141414`、朱红 `#d93829`。
- **极性反转法则**：每一幕任选一色铺满全屏，其余两色承担主词与强调标记（米白底配黑字朱红标、墨黑底配白字朱红数、或高潮短切朱红底白巨字）。
- 布景沿用三色；字幕高亮前景按对比度可另用深色或白色。

## 4. 字体与字幕（Type & subtitles）

- **字体栈（本地开源）**：主力大字与计量数字均使用 `Noto Sans SC`（Black/Bold 800–900，字距 `-0.03em`），数字统一开 `tabular-nums` 等宽对齐消除视觉风格冲突；少数引用可用 `Noto Serif SC`。
- **字号层级（主辅比 `>= 3:1`）**：演员主字与巨型数字 `200–480px`（穿孔可达 `> 1200px`）；辅句与标注 `48–68px`（严格 `>= 40px`）；装饰性节拍索引标 `pass: true`。
- 字幕底条随极性变化，朱红极性用米白顶线。相邻 cue 硬切，时间轴有空档时显示空带。
- **阅读时间**。从字写完、数字稳定或遮挡解除起，制作时留足 `max(1.8, CJK/4.5 + 其他/15 + 1)` 秒。1.8 秒是风格要求，check 只核对登记区间与公式。运镜、裁切和字幕遮挡须看画面。

## 5. 运动质感（Motion quality）

- **运动签名**：`30fps` 干脆入场（`EASE.emphasizedDecel` / `SPRING.snappy`）配合单字 `stagger`（`2–5` 帧级联出槽）与迅疾退场（`EASE.emphasizedAccel`，时长约 `~0.6×` 入场、`~6–7` 帧），相邻幕切换**重迭 `>= 4` 帧**或由整屏 `BandWipe` 覆盖，**严禁抽空露底闪屏**。
- **活态停顿**：落定大字与数字绝不死停——通过 `breathe`（`±2%` 微呼吸）、`drift`（缓漂移）、重拍脉冲（`timeline.beatGrid`）及主相机 `cameraPath` + `withHandheld` 慢推呼吸（`+3–5%` zoom creep）维持帧间活度。
- **拒绝全片匀速与无脑淡入**：文字必须从字槽遮罩升起、逐字砸入、拆字重组或色带推进中出现。

## 6. 镜头语法（Camera grammar）

| 镜头动作 | 视觉表达 | 适用叙事时刻 |
|---|---|---|
| 重音砸入固定画幅 | 震撼定调、立住核心词 | 开场抛矛盾、核心概念命名、金句落锤 |
| 穿过字母内孔 | 视觉尺度剧变与因果穿行 | 从宏观概念钻入微观机制、从现象进入内部原理 |
| 色带推屏横扫 | 整幕翻篇与极性反转 | 转折、正反立场切换、新章节开启 |
| 尺度阶梯推拉 | 从极小一步步拉开见全貌或逐级放大 | 数量级对比、层级递进、局部到整体 |
| 左右拆字分栏 | 一分为二或合并对撞 | 对比两种属性、因果拆解、条件合流 |
| 硬切节奏连击 | 短促有力的节拍推进 | 列举核心要点、连续短句冲击 |

**构图与转场规则**：
- 一屏一个主焦点，主体或核心字块视觉高度占安全区（`910px`）的 `1/3` 以上。
- **允许的转场**：硬切（`cut`）、全屏色带推屏（`BandWipe`）、穿过文字内孔（`CounterAperture`）、字组外推或拆散。**严禁**模糊溶解、卡片翻转、纸张撕裂或发光粒子。

## 7. 声音与拟音（Sound palette）

建议 `script.mood` 取 `upbeat` 或 `tech`。`registerKineticBlock` **只登记文字**。以下所有 Foley 均需调用 `manifest.event`。该助手保留估算框原始边界。

| Foley 事件 | 合成与登记 |
|---|---|
| `slam` | 下滑低频叠 450–2800 Hz 瞬态；按每个主词的入场起点或选定的冲击点登记。 |
| `whoosh`、`band_wipe` | 共用双层滤波气流；在推屏或长位移起点登记。 |
| `click`、`tick` | 分别为 1650、1100 × `pitch` Hz 短音叠高通噪声；在锁值或节拍位置登记。 |

自动配乐按稿件的 mood 选曲，−19 dB 是侧链压缩前的基础增益。Foley 合成按 type 选择算法，pan 默认居中；需要声像偏移时显式登记。

## 8. 介质独有动作（Native moves）

- **按音节重音砸入（`SyllableSlam`）**：根据 `time.mark()` 逐词将主词按旁白说话节奏依次砸入字槽或舞台中心，配合 `slam` 音效与克制回弹。*适用内容：* 三词递进定义；强对比反问句；核心原理的三个关键词拆解。
- `CounterAperture` 为 O/0 合成环形，其他字形用居中孔径。选择开口中心来组织尺度穿越。
- `WordSplitStack` 接收两个字符串及可选插词，适合从词义中拆出条件。
- `BandWipe` 覆盖一层实色带。场景在色带遮满时更换旧词和极性。
- `ScaleLadder` 以字号反差表现尺度。移动镜头另传 KineticScene.cam。
- `BeatCounter` 水平居中，settleFrame 启动 6 帧锁值强调；此前的滚动值可能已舍入到终值。
- `BeatAccentStamp` 读取 `timeline.beatGrid` 静态重拍，在鼓点帧触发缩放与朱红反相卡点。

## 9. 介质陷阱（Pitfalls of the medium）

- **退化成居中文字卡片**：给文字背后加圆角矩形底框就不再是大字排版——**绝对禁止卡片与边框**，只靠文字自身尺度、对齐轴线与色带分割建立秩序。
- **字号比例拉不开**：主词 `100px` 配辅句 `60px` 会显得平庸像 PPT——主辅字号比必须拉开到 **`>= 3:1`**，该大就敢放大到 `240–400px`。
- **换幕文字残留叠影**：退场超过 `0.22s` 会和下一幕入场字撞在一起——退场保持 `~0.18s` 利落出槽或被色带干净裁掉。
- 将 settleFrame 对准数字的重音；若要观众看到锁定瞬间，借助锁值强调和对应的 click。
- 登记原始锚点与对齐方式；助手保留未裁切的估算框。缩放时重新核查完整字形与底部字幕带。

## 10. 引擎接口（Engine）

[风格导出](../../template/src/styles/kinetic-type/index.ts)。将示例保存为本片 `Film.tsx` 同目录的 `Scene.tsx`，在 `Film.tsx` 导入 Scene 与 buildManifest，传给 `defineFilm({style, slug, defaultScript, defaultTimeline, buildManifest, Component: Scene})` 并移除未创作桩。示例时间轴为 160 帧，预览时设置相应的 defaultTimeline。实片将示例帧替换为本片语音标记。

元数据阶段先调用 buildManifest 登记可读文字及独立拟音，再渲染 JSX。组件与清单共用 1 基创作帧（Remotion 物理帧加一）。

```tsx
import type {BuildManifestContext} from '../../core';
import {
  KineticScene, SyllableSlam, BeatCounter, KineticSubtitles, registerKineticBlock,
} from '../../styles/kinetic-type';

const words = [{text: '光', frame: 12}, {text: '散', frame: 22}, {text: '了', frame: 34}];
const counter = {targetValue: 400, suffix: ' nm', label: '波长', startFrame: 65, settleFrame: 95};

export function buildManifest({manifest, timeline}: BuildManifestContext) {
  const center = {x: 960, toFrame: timeline.totalFrames};
  registerKineticBlock(manifest, {
    ...center, id: 'phrase', text: '光 散 了', y: 360, fontSize: 260,
    fromFrame: words[0].frame, writeEndFrame: 55,
  });
  registerKineticBlock(manifest, {
    ...center, id: 'label', text: counter.label, y: 550, fontSize: 54,
    fromFrame: counter.startFrame, writeEndFrame: counter.startFrame,
  });
  registerKineticBlock(manifest, {
    ...center, id: 'value', text: '400 nm', y: 660, fontSize: 120,
    fromFrame: counter.startFrame, writeEndFrame: counter.settleFrame + 6,
  });
  for (const word of words) manifest.event({type: 'slam', frame: word.frame});
  manifest.event({type: 'click', frame: counter.settleFrame});
}

export function Scene() {
  return <>
    <KineticScene polarity="cream">
      <SyllableSlam words={words} y={360} fontSize={260} polarity="cream" />
      <BeatCounter {...counter} y={620} fontSize={120} polarity="cream" />
    </KineticScene>
    <KineticSubtitles polarity="cream" />
  </>;
}
```

## 11. 变化空间（Variation space）

每部片由代理依据主题重新求解：三色极性轮换顺序、开场打头阵的字效形式、穿过哪一个具体汉字或字母内孔、横排竖排与对齐轴线、硬切与色带推屏的节奏配比。

- **三种迥异结构**：单句拆词逐层剖开概念；数字阶梯从小到大连续冲击再一口气翻转结论；正反两极黑底白底高频对切辩论。
- **三种不同开场**：一个朱红巨型问号或反常数字在第 1 帧直接砸满屏幕；三个短词按 12 帧节奏依次顶出屏幕再聚成一句话；镜头从「0」或「口」字的巨大内孔中拉出揭示全词。
- **三种不同结尾**：整句关键结论以超大粗黑字钉在米白底上留白 `1.5s` 收束；朱红全屏铺底白字定格并硬切黑屏静音落幕；多个散落词块高速叠压合为最终一个单字落锤。

---

示范片拆解（剧情、镜头表、声音、构建记录）：见 [DEMO.md](DEMO.md)（写好 treatment 初稿后再阅读）。
