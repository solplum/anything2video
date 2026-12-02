# 线稿图解（Sketch Drafting）— 风格书

> 在浅色制图纸上逐笔画出结构、尺寸线与引线标注。镜头沿图纸游走，翻页后继续推演。
> 参考研究手稿与工业设计拆解图的引线、排线与翻页顺序。

## 1. 本质与非我边界（Essence, and what it is not）

- **浅色制图纸研究笔记**：画面是一整张（或多页装订的）微暖工程绘图纸，基底布满精细毫米网格、图幅角标与比例尺，呈现冷静、克制、重秩序的技术推演质感。
- **不擦除、只追加与翻页**：技术笔记本上的错误猜测不是被板擦抹掉，而是保留淡淡石墨作废斜线或留在上一页，再靠**翻页（`NotebookPageTurn`）**揭示崭新一张空白图纸继续深挖。
- **笔尖指示**。重要标注可以显式开启笔尖，画面其余部分留给结构线与尺寸关系。
- **非我边界**：不是深绿粉笔黑板（`chalkboard`）的换白底变体，不是歪斜随意的草稿涂鸦，也不是现代 SaaS 白底扁平卡片 PPT。

## 2. 材质与渲染（Materials & rendering）

- **世界坐标图纸体系（随镜头沿着纸面游走与推近）**：
  - 基底为 `1920×1080` 或更宽广的绘图台纸面（如 `3800×2000`），铺设世界坐标锚定的双层正交毫米网格（`25px` 细栅 + `125px` 主栅）与页边距裁切线框、坐标刻度（`A–G` / `1–4`）。
  - 纸面带极微弱纤维质感 `<pattern>` 与轻柔折叠页边阴影，保证第 1 帧明度清晰明亮。
- **技术墨线与剖面（Ink & Hatching）**：
  - 路径用 dashoffset 描出，附加笔尖沿给定的直线 nibLine 移动。
  - 使用轻量裁切，平均 100 ms/帧为风格调优目标。
- **屏幕固定层**：底部 `170px` 字幕带以半透绘图硫酸纸缘条形式固定在屏幕底部。

## 3. 色彩逻辑（Colour logic）

- **纸白为天，墨蓝为骨，朱红一笔定关键**：
  - **基底与网格**：微暖米白绘图纸占 `>= 75%` 视觉面积，冷灰蓝毫米格退居背景，不抢线条风头。
  - **主结构（技术浓墨与石墨辅助线）**：主剖面与文字用深墨蓝黑（`#1b2432`）；构图辅助轴与未定草线用淡石墨灰（`#738091`）。
  - **功能辅色（工程钴蓝）**：钴蓝（`#1f5ea8`）用于机械运动矢量、流体/光线流向或带圈序号标注，全画面克制占比。
  - **唯一制图红（临界/矛盾高亮）**：朱红（`#c93b2b`）只留给公差瓶颈、核心变量或关键结论尺寸线，禁止大面积平涂。
- **参考示例色板**：制图纸 `#f6f2e8` · 细网格 `#dce4ed` · 主网格 `#c2d0df` · 墨黑 `#1b2432` · 石墨 `#738091` · 钴蓝 `#1f5ea8` · 制图红 `#c93b2b`。

## 4. 字体与字幕（Type & subtitles）

- **汉字与工程西文**：
  - 汉字按笔顺揭示，完成后填实轮廓。PenText 默认关闭笔尖，showNib 开启后在字形位置间移动。
  - **数字、尺寸标值与西文公式（40–84px）**：优先使用 `hersheytext` 单线字体（`futural` / `scripts`），天然还原工程制图仪（Leroy template）的单线机械字形；确保关键标注不低于 `40px` 硬门禁。
- **字幕带规范**：
  - 硫酸纸色字幕带配 2 px 石墨顶线，钴蓝和制图红分别用于两类高亮。
- **阅读时间**。从字写完、数字稳定或遮挡解除起，制作时留足 `max(1.8, CJK/4.5 + 其他/15 + 1)` 秒。1.8 秒是风格要求，check 只核对登记区间与公式。运镜、裁切和字幕遮挡须看画面。

## 5. 运动质感（Motion quality）

- 引线的圆点、折线与标签的生长区间有重叠。按讲解需要把标签写完的帧对齐关键词。
- 翻页沿移动的竖边揭开下页，新的内容与页码由场景提供。
- **零擦除零闪烁**：已落墨的正确部件永久留在对应页面世界坐标内，禁止渐隐消失，靠移镜与翻页换新页维持画面呼吸。

## 6. 镜头语法（Camera grammar）

- **沿纸面阅读与分部解剖（Read Along the Sheet）**：
  - **全图定场**：微角度平移扫过图框编号并停驻在主装置旁；
  - **局部解剖推近（Technical Zoom）**：从整机轮廓推至局部微观间隙（如 `zoom 1.0 → 1.45`）配尺寸线标出关键尺度；
  - **横移循线**：镜头紧跟带方向箭头的长导引线跨越纸面区域读懂因果；
  - **翻页切章**：前页推演饱和后触发 `NotebookPageTurn` 露出清晰下一页继续演进。
- **构图与转场限制**：主体高度占全画幅高度 `>= 1/3`；严禁黑板推拉和模糊光扫，**只允许纸面平移、局部缩放与翻页转场**。

## 7. 声音与拟音（Sound palette）

建议 `script.mood` 取 `knowledge`。`emitSketchLineEvents` 按非空白字符登记 `pen_stroke`，默认同时登记可读文字。`registerText:false` 保留拟音。尺规、独立路径和翻页声由作者调用 `manifest.event`。

| Foley 事件 | 合成与登记 |
|---|---|
| `pen_stroke` | 2200–7000 Hz 带通摩擦声，随 `pitch` 缩放；行助手按字符定时，独立曲线可直接登记。 |
| `tick`、`click` | 分别为 1100、1650 × `pitch` Hz 短音叠高频瞬态；在尺规接触或定位时直接登记。 |
| `page_turn` | 1200–5600 Hz 纸响叠裂响，与 `paper_tear`、`paper_flip` 共用算法；翻页起点登记。 |

自动配乐按稿件的 mood 选曲，−19 dB 是侧链压缩前的基础增益。Foley 合成按 type 选择算法，pan 默认居中；需要声像偏移时显式登记。

## 8. 介质独有动作（Native moves）

每部线稿图解片必须根据科学或原理结构调度核心制图动作，严禁简化成静态边框盒：

1. **引线圆点**。`CalloutLeader` 从 ax/ay 连到 ex/ey，折角取决于端点，随后沿水平线写标签。
   - **适用举例**：① 标注机器内部隐蔽微部件；② 指向物理模型中引发转折的核心界面；③ 从密集中枢向外分流说明各要素。
2. **双向尺寸线**。`DimensionLine` 的延长线沿量测线段的法向伸出。
   - **适用举例**：① 对比波长 `400nm` 与 `760nm` 的尺度差；② 标定微小机械间隙或公差极限；③ 用比例长度直观比较两段时间或距离。
3. **带圈编号**。给 `CircledIndex` 传 index={1}，以数字加外圈表达步骤。
   - **适用举例**：① 拆解三步连续物理传导过程；② 区分多种干扰因素的主次序列；③ 按顺序编排多阶段实验节点。
4. **剖面排线阴影（`CrossHatch`）**：在目标轮廓内部按确定性间距逐条生长 `45°` 或交叉 `135°` 平行细线，表达实体截面、厚重层或暗影区。
   - **适用举例**：① 区分实心金属外壳与中空导流通道；② 给致密大气层或暗区赋予技术阴影质感；③ 在柱状或弧形分布里用单向/交叉排线区隔密度级差。
5. **翻页**。`NotebookPageTurn` 在移动的竖边后露出 nextContent，新页图签随内容一同编排。
   - **适用举例**：① 从“宏观原理图页”翻至“微观机制放大页”；② 完成前置现象论证后翻入“核心公式求解页”；③ 收尾前翻回总装汇总页。

## 9. 介质陷阱（Pitfalls of the medium）

- **混淆成“白色版粉笔黑板”**：千万不要在浅米白纸上使用“抹掉改写”或粗糙噪点字——板书的魂是擦除和涂抹，制图纸的魂是**精确尺规、不擦除、引线圆点、尺寸线与翻页**。
- 缩略图下检查排线与主轮廓的对比。CrossHatch 的主、副排线宽分别为 2 和 1.8 px。
- 毫米网格用浅蓝灰线色降低对比，避免网格与排线淹没前景标注。
- **翻页转场滞后或静态停顿（`richness < 7`）**：确保相机沿着纸面连续缓慢读图移动或持续生长新标注，绝不在画完图后僵死超过 4 秒。

## 10. 引擎接口（Engine）

[风格导出](../../template/src/styles/sketch/index.ts)。将示例保存为本片 `Film.tsx` 同目录的 `Scene.tsx`，在 `Film.tsx` 导入 Scene 与 buildManifest，传给 `defineFilm({style, slug, defaultScript, defaultTimeline, buildManifest, Component: Scene})` 并移除未创作桩。示例时间轴为 277 帧，预览时设置相应的 defaultTimeline。实片将示例帧替换为本片语音标记。

元数据阶段先调用 buildManifest 登记可读文字及独立拟音，再渲染 JSX。组件与清单共用 1 基创作帧（Remotion 物理帧加一）。 手写行的显墨和逐字拟音共用 handwritingSchedule，按汉字笔数与西文路径数分配帧，空白占时无声。

```tsx
import type {BuildManifestContext} from '../../core';
import {
  DraftingSheetStage, CrossHatch, PenText, DimensionLine, CalloutLeader,
  SketchSubtitles, emitSketchLineEvents,
} from '../../styles/sketch';

const cam = {cx: 960, cy: 540, zoom: 1};
const title = {text: '毛细供墨', x: 620, y: 165, size: 96, startFrame: 45, endFrame: 105};
const dim = {
  x1: 320, y1: 630, x2: 740, y2: 630, label: '0.5 mm',
  labelSize: 46, startFrame: 110, endFrame: 165,
};
const call = {
  ax: 500, ay: 420, ex: 860, ey: 330, label: '滚珠密封',
  labelSize: 48, startFrame: 170, endFrame: 220,
};

export function buildManifest({manifest, timeline}: BuildManifestContext) {
  const labels = [
    {...title, id: 'title', pan: 0},
    {
      id: 'dimension', text: dim.label, x: 530, y: 572, size: dim.labelSize,
      align: 'center' as const, startFrame: 136, endFrame: dim.endFrame, pan: -0.4,
    },
    {
      id: 'callout', text: call.label, x: 872, y: 272, size: call.labelSize,
      startFrame: 193, endFrame: call.endFrame, pan: 0.1,
    },
  ];
  for (const line of labels) {
    emitSketchLineEvents(manifest, {
      ...line, cam, toFrame: timeline.totalFrames,
    });
  }
  manifest.event({type: 'click', frame: call.startFrame, pan: -0.45});
}

export function Scene() {
  return <>
    <DraftingSheetStage cam={cam} worldWidth={3800} worldHeight={1800}>
      <CrossHatch id="wall" x={300} y={240} width={180} height={340}
        startFrame={24} endFrame={64} cross />
      <PenText {...title} showNib />
      <DimensionLine {...dim} />
      <CalloutLeader {...call} />
    </DraftingSheetStage>
    <SketchSubtitles highlights={[{text: '毛细', role: 'A'}]} />
  </>;
}
```

## 11. 变化空间（Variation space）

代理可依据题材结构自由设计纸面空间组织、分页时机与剖析视角：

- **3 种结构方向**：① “整机三视图 → 局部公差特写 → 翻页动态原理”；② “单张大折页四象限沿编号 `①②③④` 顺时针游走”；③ “上页旧假设（用石墨细斜线批注不擦除）翻入下页正统图谱”。
- **3 种开场方式**：① 先写页码与核心尺寸数字，再从数字向两边展开装置总图；② 由一个微距特写圆心启动，`CircledIndex index={1}` 落定后拉远露出全纸网格；③ 先在页面右侧立起斜向引线圆点发问，镜头左移铺陈对照模型。
- **3 种结尾方式**：① 翻回 `Sheet 01` 概览全图并在右下角图签区落成主定论；② 镜头大幅拉远将双页并排全纸面与圆规刻度一并收入画面；③ 最终用 `DimensionLine` 把首末核心数量直接锁成一条终极比例关系。

---

示范片拆解（剧情、镜头表、声音、构建记录）：见 [DEMO.md](DEMO.md)（写好 treatment 初稿后再阅读）。
