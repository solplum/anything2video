# 扁平图形（Flat Editorial Vector）— 风格书

> 舒展在暖白长卷里的现代几何信息电影：高对比纯色几何块依靠挤压回弹、形态变形、尺度钻入与分屏擦除完成因果叙述，禁止渐变发光、浮空暗卡和粗糙拟物阴影。
> 语法参考（仅限语法）：Kurzgesagt 与 Vox 的纯矢量动态信息段落；严禁抄袭现成吉祥物、特定频道色调搭配或背景音乐。

## 1. 本质与非我边界（Essence, and what it is not）

- **连续长卷平面**：画面是一张无限延展的干净暖白无纸纹矢量画板（`#f7f4ec`），因果关系靠横向滑移与尺度钻入串联，不用分屏格子强隔信息。
- **几何即演员**：圆形、三角形、多边形齿轮与矩形条直接化身物体与力学向量，借**挤压回弹（Squash & Stretch）**与**形状变形（Morph）**表达力、速度与因果转换。
- **高对比克制**：保留 `45%+` 干净亮色负空间，让饱和撞色主图形自然跳脱，绝不堆叠杂乱边框。
- **不是什么**：
  - 不是「暗色科技（`dark-tech`）」——严禁发光外晕、光学散景虚化、微尘颗粒与暗室背景。
  - 不是「纸艺拼贴（`paper-collage`）」——没有撕边毛刺、胶带投影、纤维纸纹或 12fps 逐帧卡顿；所有运动必须原生 `30fps` 丝滑且弹性利落。
  - 不是「标准 PPT 图表」——柱状图和圆环不可干瘪静立，必须带弹性生长、形态过渡与镜头穿行。

## 2. 材质与渲染（Materials & rendering）

- **纯平色块与硬边**：
  - 象牙色底上的两条几何背景带透明度为 0.55 和 0.14，沿长卷提供位置参照。
  - 一切几何图形使用零模糊纯色填充配均匀深藏青描边（或干净无描边撞色拼接），禁用高斯投影与柔光渐变。
- **空间与安全区**：
  - 世界坐标通常设定为宽阔长卷（例如 `6400×1200` 至 `8000×1400`），摄像机在 `cameraCssTransform` 上做无缝长距推滑与尺度缩放。
  - 汉字与混排文本统一使用 HTML `<div>`（`FONT_SANS` / `FONT_NUM`），避免在缩放 SVG 中使用 `<text fontWeight={900}>`。

## 3. 色彩逻辑（Colour logic）

- **明度与饱和秩序**：
  - **70% 净白底色**：暖象牙 `#f7f4ec` 与柔米灰 `#ede7d7` 承担大片透气留白。
  - **结构墨线与正文**：深石板藏青 `#162032`（比纯黑更有设计感且边缘极清），辅助坐标与弱注解用中灰 `#5b677d`。
  - **双主撞色轮值**：每幕从**珊瑚红 `#ef5350`**、**钴蓝 `#2563eb`**、**琥珀黄 `#f59e0b`**、**薄荷绿 `#10b981`** 中精选 `1–2` 种主色对照（例如红代表阻力/误差、蓝代表正向机制）。
- **严禁配色失控**：同屏活跃高饱和彩色严格不超过 `2–3` 种；禁止赛博紫、霓虹青与多层渐变叠加。
- **示例色板（仅作参考）**：暖白底 `#f7f4ec` / 石板墨 `#162032` / 珊瑚红 `#ef5350` / 钴蓝 `#2563eb` / 琥珀黄 `#f59e0b` / 薄荷绿 `#10b981`。

## 4. 字体与字幕（Type & subtitles）

- **字体栈（开源自托管）**：
  - 中文主标题与图解短标签：`Noto Sans SC`（`FONT_SANS`，`fontWeight: 700`），字形现代几何、横平竖直。
  - 关键量化数字与倍率：`Orbitron` / `Audiowide`（`FONT_NUM`）或粗体无衬线，保持干净可读。
- 创作主标题可取 62–92 px。内置柱图标签为 42 px，环图中心文字为 48 px。
- 深藏青字幕底配 4 px 钴蓝顶线。珊瑚、琥珀高亮分别使用白字与藏青字。
- **阅读时间**。从字写完、数字稳定或遮挡解除起，制作时留足 `max(1.8, CJK/4.5 + 其他/15 + 1)` 秒。1.8 秒是风格要求，check 只核对登记区间与公式。运镜、裁切和字幕遮挡须看画面。

## 5. 运动质感（Motion quality）

- **原生 30fps 弹性动效**：一切图形运动流畅饱满，拒绝死板匀速直线：
  - `SquashPop` 的弹簧入场默认 18 帧，宽高由作者指定。
  - 图形变换时让顶点顺序一致。需要圆环挖孔时单独绘制内孔。
- **持续微生命力**：主机械/力学图形可带稳定自转（例如车轮辐条、水流箭头），图表柱/环依节点按次弹长，确保任何 2.5 秒区间都有明确动感。

## 6. 镜头语法（Camera grammar）

- **核心运镜词汇**：
  - `Long-Scroll Gliding`（长卷横移）：顺着横向时间轴或因果链连续平移，一镜串联多组几何道具；
  - `Scale Dive`（尺度钻入）：镜头高速放大穿进某个圆环或结构中心，瞬间切换至更大尺度的微观结构；
  - `Split Whip Pan`（分屏快扫）：配颜色块擦屏快速横跨长距进入新论点；
  - `Overview Pull-Back`（长卷略收）：微拉全景展示双因素平衡全图。
- **构图铁律**：视觉主体高度占全画幅高度 `>= 1/3`；至少采用 4 种明确景别/机位运动；禁用水墨晕染、CRT 噪点与胶带手撕边。

## 7. 声音与拟音（Sound palette）

建议 `script.mood` 取 `upbeat`。`emitFlatTextEvents` 登记文字，`sound` 可选 `pop`、`click`、`swipe`、`tick`、`none`，默认 `pop`。独立图形的弹入、横移及 `whoosh` 直接调用 `manifest.event`。

| Foley 事件 | 合成与登记 |
|---|---|
| `pop`、`swipe` | pop 是快速衰减的下滑谐振音；swipe 在 300–1500 和 1800–6500 Hz 两段噪声间从低向高交叉渐变，频带随 pitch 缩放。文字入场可用助手，独立图形直接登记。 |
| `whoosh` | 220–1200 与 900–3400 Hz 两层气流；直接登记。 |
| `click`、`tick` | 分别为 1650、1100 × `pitch` Hz 短音叠高通噪声；可随文字或在图表落点登记。 |

自动配乐按稿件的 mood 选曲，−19 dB 是侧链压缩前的基础增益。Foley 合成按 type 选择算法，pan 默认居中；需要声像偏移时显式登记。

## 8. 介质独有动作（Native moves）

1. **挤压弹入（`SquashPop`）**：图形落地先横向撑宽压扁再向上弹出并阻尼定格，配合 `pop` 声。适用举例：前叉角与离心力块弹入；能量球碰撞弹跳；节点图标逐个冒出。
2. **几何变形**。`ShapeMorph` 按较短点列插值，少于三个点不绘制，输出一个实心多边形。
3. **尺度钻入**。`ScaleDiveLayer` 每次变换一个子层，宏观层与微观层分别编排。
4. **生长图表**。柱条依次长高；`GrowingRingChart` 单调扫向目标比例。
5. **色带擦除**。`SplitWipeTransition` 在 1920×910 内容区绘制倾斜色带，作者在遮挡时切换场景。

## 9. 介质陷阱（Pitfalls of the medium）

- **长卷排太挤导致上幕边框漏进下幕**：相邻场景横向间距小于 `2000px` 时容易在屏幕边缘露半截残影；**修法**：严格拉足长卷区块间距（`>= 2300px`）或做好 `SplitWipeTransition` 清晰分区边界。
- **过多细碎文字变平面海报**：字多图小就会失去矢量动画的灵动感；**修法**：每屏最多 1 句核心短结论 + 1–2 个简洁数字，让几何外形本身说话。
- 变形不连贯时先对齐顶点数量、顺序和起点，再看中间帧的轮廓。

## 10. 引擎接口（Engine）

[风格导出](../../template/src/styles/flat/index.ts)。将示例保存为本片 `Film.tsx` 同目录的 `Scene.tsx`，在 `Film.tsx` 导入 Scene 与 buildManifest，传给 `defineFilm({style, slug, defaultScript, defaultTimeline, buildManifest, Component: Scene})` 并移除未创作桩。示例时间轴为 480 帧，预览时设置相应的 defaultTimeline。实片将示例帧替换为本片语音标记。

元数据阶段先调用 buildManifest 登记可读文字及独立拟音，再渲染 JSX。组件与清单共用 1 基创作帧（Remotion 物理帧加一）。

```tsx
import {cameraAt, useFilm, type BuildManifestContext} from '../../core';
import {
  FLAT_COLORS, FlatScrollStage, FlatSubtitles, GrowingBarChart, SquashPop, emitFlatTextEvents,
} from '../../styles/flat';

const popStart = 12;
const chart = {startFrame: 320, endFrame: 390};
const bars = [
  {label: '基准', value: 100, tone: 'cobalt'},
  {label: '对照', value: 50, tone: 'coral'},
];
const keys = [
  {frame: 276, cx: 960, cy: 540, zoom: 1},
  {frame: 318, cx: 3120, cy: 540, zoom: 1},
];

export function buildManifest({manifest, timeline}: BuildManifestContext) {
  manifest.event({type: 'pop', frame: popStart, gain: 0.65, pan: -0.25});
  manifest.event({type: 'whoosh', frame: keys[0].frame, duration: 0.45, gain: 0.55, pan: 0.3});
  const textAt = (id: string, text: string, x: number, y: number, frame: number) =>
    emitFlatTextEvents(manifest, {
      id, text, x, y, size: 42, align: 'center', sound: 'none',
      cam: cameraAt(frame, keys), startFrame: frame, endFrame: frame, toFrame: timeline.totalFrames,
    });
  textAt('base-label', bars[0].label, 2960, 576, chart.startFrame);
  textAt('compare-label', bars[1].label, 3280, 576, chart.startFrame);
  textAt('base-value', String(bars[0].value), 2960, 268, chart.endFrame);
  textAt('compare-value', String(bars[1].value), 3280, 386, chart.endFrame);
}

export function Scene() {
  const {frame} = useFilm();
  return <>
    <FlatScrollStage cam={cameraAt(frame, keys)} worldWidth={7200} worldHeight={1200}>
      <SquashPop x={600} y={240} width={240} height={240} startFrame={popStart} durationFrames={16}>
        <svg width={240} height={240}>
          <circle cx={120} cy={120} r={90} fill={FLAT_COLORS.coral} />
        </svg>
      </SquashPop>
      <GrowingBarChart bars={bars} x={2800} y={260} width={640} height={300}
        maxValue={100} {...chart} />
    </FlatScrollStage>
    <FlatSubtitles />
  </>;
}
```

## 11. 变化空间（Variation space）

每次创作都应根据题材独立设计横向滚动与尺度跃迁；以下远离示范片的路径仅供参考：
- **3 种结构**：1）双色并行赛跑结构（上下两条几何跑道同步推进两种假说直到错误跑道撞墙）；2）连环尺度钻入结构（从宏观城市尺一路 3 次 `ScaleDiveLayer` 潜进微观分子）；3）对称反转结构（前半片建立常见直觉几何模型，中点 `SplitWipeTransition` 翻转整屏色极性推翻重写）。
- **3 种开场**：1）一颗珊瑚红几何球从屏顶跌落 `SquashPop` 砸出全片首句标题；2）整屏竖直双柱图瞬间扫屏对比悬殊数值；3）空白暖白长卷中一条蓝色矢量线高速拉穿画面切出主角形状。
- **3 种结尾**：1）多元素聚拢合并成一枚 `GrowingRingChart` 闭环圆徽定格；2）分屏对半亮出红蓝两组最终公式并伴几何弹跳收尾；3）镜头沿着最初的主轨道平滑倒滑略收展现完整长卷里程碑。

---

示范片拆解：见 [DEMO.md](DEMO.md)（写好 treatment 初稿后再阅读）。
