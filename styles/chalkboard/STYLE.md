# 板书讲解（Chalkboard）— 风格书

> 一块真实的教室深绿哑光黑板，粉笔按标准笔顺自行生长落粉，不见手也不见粉笔头；课堂推演靠「写下误解 → 一笔擦掉 → 原地重写正解」推进，全片板面逐步累积。
> 语法参考（仅限语法）：小学语文/数学在推拉双黑板上的课堂板书推演，老师用彩色粉笔圈出同一个偏旁或变量、擦去错算原地订正；只学课堂推进顺序与板面秩序，不复制任何字迹或教案。

## 1. 本质与非我边界（Essence, and what it is not）

- **干净现擦的深绿哑光黑板**：均匀墨绿石板带细微颗粒与极缓慢的明暗斑驳，**绝不保留**前课残影、旧圈涂抹、飘浮尘埃或虚化光斑。
- **按真实笔顺带压力的粉笔书写**：汉字由 `hanzi-writer-data` 轮廓裁切与中线生长按标准笔顺写出，拉丁字母与算符走 `hersheytext` 单线字，起笔/转折压重、撇提收尖、捺脚铺开；落笔与收笔处留极少散落粉尘，**禁止发光外晕（glow）**。
- **最多三种粉笔**：白色画结构、字词与引线；唯一强调色（橙色）只留给全片追踪的**那一个核心要素**；淡黄色代表第二个人（学生试算或错误假设）的笔迹。
- **真实教室里的实物**：木质边框、粉笔槽（摆着白粉笔与橙粉笔头）、淡淡的田字格/辅助格、可左右推拉的前面板，以及镜头拉远时露出的墙面、护墙板与挂钟。
- **板面简洁大字**：黑板只放核心关键词、算式与结构关系，完整推导靠旁白讲出；板面逐段累积，绝不每句话清屏重来。

**非我边界**：不是白板讲解（白板是亮白反光板配彩色马克笔、磁铁道具与跨区域大地图漫游），也不是 PPT 幻灯片（**没有任何文字或图形淡入（fade-in）**，没有任何圆角悬浮卡片或排版网格框）。

## 2. 材质与渲染（Materials & rendering）

- `ChalkboardStage` 始终绘制教室背景，由相机决定可见范围。需要淡格子时在世界层放置 `TianziGrid`。
- 墨绿石板用静态颗粒和柔和窗口侧光建立质感。
- 汉字由中线在笔画轮廓内推进，完成后填实轮廓，移动粉粒附着在汉字上。西文按 Hershey 路径描线。
- 板擦以矩形裁切移除错项，叠一层柔化的擦痕。

## 3. 色彩逻辑（Colour logic）

- **黑板基底**：深墨绿石板 `#14261c`（暗部 `#0e1b13`），暖木边框 `#6b472b`，教室暖白墙 `#e6dfd0` 与暗绿护墙板 `#263c30`。
- **结构白粉笔**：所有正文、公式骨架、引线、箭头与标注用柔白粉笔 `#edf1ec`（禁用刺眼纯白 `#ffffff`）。
- **唯一强调色（示例：橙粉笔 `#f08a38`）**：严格保留给全片持续追踪的那**一个**要素，严禁装饰普通箭头或无关标题。
- **第二手笔迹（示例：淡黄 `#e8dfa0`）**：专用于第二视角、学生提问或错误试算。
- **禁区**：窗口侧光使用渐变；粉笔禁用彩虹色、渐变、发光与灰影；底格线透明度 `<= 0.14`，确保粉笔字永远占视觉主导。

## 4. 字体与字幕（Type & subtitles）

- **板面写字**：中文全部走 `hanzi-writer-data` 笔顺生长，英文与算符走 `hersheytext` 粉笔着色器；小字号标注适当加粗，1080p 下笔画宽 `>= 3px`。
- **字号层级**：核心大字 `220–420px`；板书主句 `72–110px`；辅助标签 `44–64px`（严格 `>= 40px`）。
- 深绿字幕带的顶缘是粉笔虚线，追踪词用橙色。相接的 cue 硬切，句间停顿可见空字幕带。
- **阅读时间**。从字写完、数字稳定或遮挡解除起，制作时留足 `max(1.8, CJK/4.5 + 其他/15 + 1)` 秒。1.8 秒是风格要求，check 只核对登记区间与公式。运镜、裁切和字幕遮挡须看画面。

## 5. 运动质感（Motion quality）

- **运动签名**：`30fps` 粉笔韵律——单画匀顺（`EASE.standard`），画间无停顿，仅每字末笔留 `<=1.5` 帧微顿，笔尖散粉 `ChalkStrokePuff`，笔画与线段附颗粒与干擦边。
- **镜头呼吸**：禁用 `cameraAt`。主镜头走 `cameraPath`（读区渐推微移防死帧，配 `hold: true, settle: 0.02`）叠 `withHandheld(cam, seed, frame, {amp: 5, rotDeg: 0.35, freq: 0.42})`；光束浮尘用 `breathe`/`drift` 微动。
- **物理惯性**：推拉板用 `EASE.glide` + `SPRING.snappy` 微振；刻度用 `SPRING.stamp`；板擦与湿痕用 `EASE.glide`。
- **笔速与出入场**：大字单笔 `0.08–0.12s`，词句每字 `0.06–0.09s`；仅靠写出/揭开/湿痕显影与擦除/遮挡出入场，严禁淡入与长时死帧。

## 6. 镜头语法（Camera grammar）

相机正对黑板平面（无 3D 翻滚），由 `cameraPath` + `withHandheld` 驱动：

| 运镜动作 | 视觉表达 | 适用叙事时刻 |
|---|---|---|
| 近景特写书写 | 聚焦笔画质感与落粉（`zoom 1.25–1.65`） | 拆解公式、展示笔顺、写下关键定义 |
| 沿板面慢横移 | 丝滑跟随推演（非停帧关键帧） | 因果链条、步骤递进、案例对比 |
| 读字呼吸定格 | 稳停读区叠手持呼吸（`hold: true, settle: 0.02`） | 正误对峙、左右板对照、读字窗口 |
| 同构图稍后改写 | 回原位擦错重写并微推强调 | 擦除谬误原地订正、前后验证 |
| 锁机推拉板滑动 | 木轨 `SlidingPanel` 翻页带轻微止位弹振 | 切入隐藏推演、揭示矛盾、合板收尾 |
| 广角拉出见全墙 | 渐扩全景并微推（`zoom 0.34 -> 0.355`） | 总结全景、露木框、粉笔槽与挂钟 |

**构图与转场**：至少一次广角见全墙；近景主体高度 `>= 1/3`（忌散落 `TianziGrid`），读字期不裁切且不空板超 `0.5s`。转场限硬切、推拉揭开、跨缝连线、横移甩镜（`<= 0.45s`）；禁用溶解与白闪。

## 7. 声音与拟音（Sound palette）

建议 `script.mood` 取 `knowledge` 或 `calm`。`emitChalkLineEvents` 默认登记文字，为每个非空白字符发一个 `chalk_stroke`，并在**整行结束**发一个 `chalk_tap`。`registerText:false` 可单独关闭文字登记。

| Foley 事件 | 合成与登记 |
|---|---|
| `chalk_stroke` | 主摩擦频带 1400–5200 Hz 随 `pitch` 缩放，叠加粒噪和短促细响；行助手按字符登记。 |
| `chalk_tap` | 620 × `pitch` Hz 衰减音叠高频噪声；行助手在 `endFrame` 登记。 |
| `chalk_wipe` | 320–1700 Hz 擦拭噪声；在板擦动作起点调用 `manifest.event`。 |
| `panel_slide` | 95–420 Hz 滑轨噪声，末段叠 130 Hz 止位声；在滑板起点直接登记。 |
| `bell` | 880 × `pitch` Hz 基频叠衰减泛音；在课铃响起时直接登记。 |

自动配乐按稿件的 mood 选曲，−19 dB 是侧链压缩前的基础增益。Foley 合成按 type 选择算法，pan 默认居中；需要声像偏移时显式登记。

## 8. 介质独有动作（Native moves）

- **原地写-擦-重写（`WriteWipeRewrite`）**：误解用毛毡以 `EASE.glide` 擦过留粉雾，原位写正解。
- **强调色单线追踪（`TrackedAccentBox`）**：全片只把橙粉笔给核心要素，路径走 `EASE.standard`。
- **推拉双板（`SlidingPanel`）**：用 `EASE.glide` + `SPRING.snappy` 微振完成滑开，滑回可配递减 `slideDistance`。
- **跨缝连线（`SeamLine`）** / **湿痕显影（`WetStreak`）**：跨木缝引线或 `EASE.glide` 湿痕渐干亮字。
- **粉笔当量尺（`ChalkRuler`）** / **粉雾尘爆（`ChalkDustBurst`）**：量尺 `EASE.emphasizedDecel` + `SPRING.stamp` 刻度，收锋与敲击扬尘。

## 9. 介质陷阱（Pitfalls of the medium）

- **脏黑板陷阱**：满屏旧圈粉尘显脏乱——保持石板整洁，靠细微颗粒支撑质感。
- **等宽描线像 CAD**：无压力变化的细线像绘图仪——用轮廓裁切加笔顺宽窄变化。
- **粉笔加发光滤镜**：哪怕微弱光晕也会变成霓虹科技风——彻底禁用光晕。
- **湿抹痕硬边**：矩形硬边像贴胶布——必须使用宽羽化软边衰减。
- **小字在手机消失**：`< 44px` 细粉笔缩到 480 宽会断裂——标签加粗并保证 `>= 44px`。
- **写字中途移走镜头**：会缩短观众实际阅读时间。等最后一笔落定并留够停留再动镜头。

## 10. 引擎接口（Engine）

[风格导出](../../template/src/styles/chalkboard/index.ts)。将示例保存为本片 `Film.tsx` 同目录的 `Scene.tsx`，在 `Film.tsx` 导入 Scene 与 buildManifest，传给 `defineFilm({style, slug, defaultScript, defaultTimeline, buildManifest, Component: Scene})` 并移除未创作桩。示例时间轴为 150 帧，预览时设置相应的 defaultTimeline。实片将示例帧替换为本片语音标记。

元数据阶段先调用 buildManifest 登记可读文字及独立拟音，再渲染 JSX。组件与清单共用 1 基创作帧（Remotion 物理帧加一）。 手写行的显墨和逐字拟音共用 handwritingSchedule，按汉字笔数与西文路径数分配帧，空白占时无声。 用 measureChalkLineBox 量字，TrackedAccentBox 框出追踪要素。

```tsx
import {
  cameraPath, useFilm, withHandheld,
  type BuildManifestContext, type CameraPathKey,
} from '../../core';
import {
  ChalkboardStage, ChalkSubtitles, ChalkText, WetStreak, emitChalkLineEvents,
} from '../../styles/chalkboard';

const camKeys: CameraPathKey[] = [
  {frame: 1, cx: 880, cy: 480, zoom: 1.06},
  {frame: 65, cx: 920, cy: 500, zoom: 1.12, hold: true, settle: 0.02},
  {frame: 150, cx: 920, cy: 500, zoom: 1.12, hold: true, settle: 0.02},
];
const camAt = (f: number) => withHandheld(cameraPath(f, camKeys), 'chalk-ex', f);
const line = {text: '光线散射', x: 520, y: 390, size: 108, startFrame: 20, endFrame: 62};

export function buildManifest({manifest, timeline}: BuildManifestContext) {
  emitChalkLineEvents(manifest, {
    ...line, id: 'scatter',
    toFrame: timeline.totalFrames, cam: camAt(65), pan: -0.36,
  });
  manifest.event({type: 'bell', frame: 1, gain: 0.26, pan: 0});
}

export function Scene() {
  const {frame} = useFilm();
  return <>
    <ChalkboardStage cam={camAt(frame)}>
      <ChalkText {...line} color="white" />
      <WetStreak x={380} y={290} width={920} height={360} dryStart={10} dryEnd={55} />
    </ChalkboardStage>
    <ChalkSubtitles />
  </>;
}
```

## 11. 变化空间（Variation space）

每部片由代理依据主题重新求解：黑板分块与板面数量、追踪要素的唯一强调色归属、是否启用第二人粉笔、推拉板与擦除的触发时机、镜头景别路线与停顿呼吸节奏。

- **三种迥异结构**：单板从左到右逐行推演的课堂证明；前后两块板先列三个常见猜想依次擦除再亮出真相；左右双板分别代表微观与宏观并以跨缝橙线缝合因果。
- **三种不同开场**：特写湿抹痕缓缓干透露出角上的一个问号；课铃轻响后特写粉笔槽随即起笔写出反直觉数字；学生淡黄粉笔在左板留下一道错题等待订正。
- **三种不同结尾**：镜头拉出最广角看清整面墙、挂钟与完整板书地图；同构图回到开场问号处画下橙色对勾定论；前置推拉板缓缓合上只留右上角一行最终结论。

---

示范片拆解（剧情、镜头表、声音、构建记录）：见 [DEMO.md](DEMO.md)（写好 treatment 初稿后再阅读）。
