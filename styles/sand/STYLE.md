# 沙画（Sand Animation）— 风格书

> 一张持续通电的背光暖琥珀沙盘贯穿全片：文字、几何关系与箭头不是“贴上去的色块”，而是指尖、掌缘和气流从铺满颗粒的暗沙层里抹开出来的透光负形。上一幕尚未彻底消退，下一把沙与下一记掌扫已把旧结构推移重组。
> 语法参考（仅限语法）：Ferenc Cakó 与 Ilana Yahav 的背光沙画演进逻辑、物理粒子流信息图；只借鉴“单灯箱介质内原位演替与透光负形减法造型”，严禁绘制具象人物、建筑或风景画。

## 1. 本质与非我边界（Essence, and what it is not）

- **单灯箱透光负形介质**：全片发生在一只装有磨砂背光玻璃的木框沙盘内。未抹处被沙粒遮光呈暖褐暗部，被指尖或掌缘划开的沟槽透出暖琥珀背光，构成一切笔画、线框与文字的唯一光源。
- **信息动画而非写实绘本**：只用点、线、比例区、圆环、箭头、刻度与汉字表达因果和数量关系，严禁画山川、剪影人物、故事插画或写实风景。
- **沙层推移代偿切镜**：旧画面不会凭空淡出，而是靠**掌扫抹平、倒沙掩埋、吹散离散**在原沙盘内实时改写；下一场的信息在旧沙痕与余脊之上继续生长。
- **非我边界**：不是黑色背景配金色发光字体，不是无纹理矢量负片，更不是把圆角矩形卡片悬浮在沙盘之上。

## 2. 材质与渲染（Materials & rendering）

- **世界坐标灯箱体系（随镜头缩放与漂移）**：
  - 灯箱玻璃 1920×1080，外部木框 2240×1360，世界 SVG 2400×1500。拉远机位可露出木框。
  - 以暖透底光和深色沙层体现厚度。黑段按成片的暗像素比例检测，连续超过 0.5 秒失败。
  - 静态颗粒图案锚定在世界层。沙脊用重叠描边绘成，汉字另带附着颗粒。
- 避免逐帧大滤镜，平均 120 ms/帧为风格调优目标。
- 灯箱渐变随世界层移动，字幕带固定在屏幕下方。

## 3. 色彩逻辑（Colour logic）

- **背光决定明度而非色相**：沙画只有一条单一物理明度链——**深褐沙脊 → 暖褐厚沙 → 琥珀薄沙 → 奶油金强透光**，禁用冷蓝、翠绿或霓虹色。
- **角色分工**：
  - **基底遮光层**：暖褐与焦糖暗调负责沉底，保持砂质纹理可辨，拒绝纯黑（`#000000`）。
  - **结构与文字（抹开亮槽）**：暖琥珀至金黄高透光（`#f6c46a`、`#ffe4a3`）刻画主信息与核心汉字。
  - **唯一高亮（彻底清沙强透光）**：高纯度炽亮奶金（`#fff5d6`）配略宽暗沙外脊，仅保留给核心追踪量或终局定论。
- 背光核心 #fff5d6，厚沙 #351f0e，沙脊 #241409，中间调 #4e3018。

## 4. 字体与字幕（Type & subtitles）

- **汉字与西文符号**：
  - **核心大字（72–140px）**：使用 `hanzi-writer-data` 按真实笔顺“刮开”沙粒，外侧先压暗沙推脊，内部透出高纯暖琥珀笔迹。
  - **西文与数字符号（44–96px）**：采用 `hersheytext` 单线字体，维持“单指刻沙”槽道质感。
  - **结构标注（40–60px）**：硬门禁下限 `40px`，保证缩略图清晰可辨。
- **字幕带规范**：
  - 深暗沙色字幕带使用衬线字，A/B 高亮分别为 #ffdf8e 和 #fff5d6。
- **阅读时间**。从字写完、数字稳定或遮挡解除起，制作时留足 `max(1.8, CJK/4.5 + 其他/15 + 1)` 秒。1.8 秒是风格要求，check 只核对登记区间与公式。运镜、裁切和字幕遮挡须看画面。

## 5. 运动质感（Motion quality）

- **帧率与曲线**：原生 `30fps` 连续流畅推演（指尖匀速刻槽、掌扫 `inOutCubic` 挥过灯箱、倒沙沉降），借飘散细沙表达颗粒感。
- **重力与阻尼**：
  - 掌扫用移动的沙脊与亮区覆盖前景；场景控制旧文字何时退场。
  - 倒沙沿 down 或 right 方向铺开沙幕。
  - 吹沙的速度与粒子半径独立，气流角度可用 directionDeg 指定。
- **静止锚点**：沙盘木框、灯箱底光场与未被新动作破坏的旧刻痕锚定在世界坐标里保持静止。

## 6. 镜头语法（Camera grammar）

- **正交俯拍为主、微推慢漂为辅**：保持垂直俯拍灯箱的物理关系，常用动作：
  - **开场俯看**：微露木质沙框与厚沙底光，迅速推进核心工作区；
  - **跟指漂移**：随刻线方向微幅平移并推近 `zoom 1.0 → 1.18` 放大机制节点；
  - **掌扫定格**：掌扫/倒沙前略微回中（`zoom ~ 0.96–1.0`），交代空间原位推平重组；
  - **全盘总览**：终局拉远露出木框与全局沙刻关系。
- **硬约束**：主体高度占全画幅高度 `>= 1/3`；禁用淡入淡出和几何切屏，**只用掌扫、倒沙、吹散或跟指横移转场**。

## 7. 声音与拟音（Sound palette）

建议 `script.mood` 取 `epic`。`emitSandLineEvents` 按非空白字符登记 `sand_trace`，默认同时登记可读文字。`registerText:false` 只关闭文字登记。掌扫、倒沙、筛沙、吹沙各自调用 `manifest.event`。

| Foley 事件 | 合成与登记 |
|---|---|
| `sand_trace` | 900–4800 Hz 带通摩擦声，随 `pitch` 缩放；文字用行助手，独立路径直接登记。 |
| `sand_sweep`、`sand_pour` | 共用 1100–6200 Hz 带通噪声；按各自动作的起点、时长和声像登记。 |
| `sand_sift` | 2600–7800 Hz 带通噪声叠周期性颗粒包络；筛沙起点登记。 |
| `sand_blow` | 450–2100 Hz 风声叠逐渐加强的 2800–7400 Hz 颗粒噪声；吹沙起点登记。 |

自动配乐按稿件的 mood 选曲，−19 dB 是侧链压缩前的基础增益。Foley 合成按 type 选择算法，pan 默认居中；需要声像偏移时显式登记。

## 8. 介质独有动作（Native moves）

1. **掌扫**。`PalmSweep` 绘制覆盖层；擦去旧结论时在遮挡下移除旧内容。
   - **适用举例**：① 抹掉误解公式重建真相；② 可视化大气/护盾扫过范围；③ 扫出开篇主标题窗口。
2. **指尖刻线**。`FingerTraceText` 刻出文字；独立路径 `FingerTrace` 需传 tipX/tipY 才有亮点。
   - **适用举例**：① 勾勒光学传播路径；② 在透光圆环内写出关键定式；③ 连接因果节点。
3. **倒沙掩埋**。`SandPour` 覆盖下层，沙幕结束时由作者隐藏旧信息。
   - **适用举例**：① 表现年代沉积或覆盖效应；② 结束上一轮错误假设；③ 分隔宏观与微观两幕。
4. **筛沙**。`SandSift` 逐步揭示固定种子生成的点阵，用密度表现数量差异。
   - **适用举例**：① 对比不同透光/散射概率；② 累积统计柱状或环形密度；③ 标示阻力区间。
5. **吹沙**。`SandBlow` 叠加定向飞沙，场景自行替换需要吹散的内容。
   - **适用举例**：① 演示无护盾粒子的快速逸散；② 表现风蚀或消散过程；③ 收尾前吹散辅注只留主字。
6. **沙纹涟漪**。`SandRippleWave` 围绕聚光点向外推出确定性沙脊波纹，标示能量或冲击传播。

## 9. 介质陷阱（Pitfalls of the medium）

- **陷进“黑底金字”**：底沙太暗会触发 `blackdetect`；务必保留暖褐底光透射（`#4e3018–#7a4b24`）与中心背光辉度。
- 长镜头可重用颗粒图案与沙脊描边，降低每帧开销。
- **滑成故事连环画**：严禁拼画人物、山水，只做信息图与汉字。
- **静态停滞（`richness < 7`）**：必须靠掌扫、倒沙、筛沙、跟指微推保持每 2.5 秒画面变化充足。

## 10. 引擎接口（Engine）

[风格导出](../../template/src/styles/sand/index.ts)。将示例保存为本片 `Film.tsx` 同目录的 `Scene.tsx`，在 `Film.tsx` 导入 Scene 与 buildManifest，传给 `defineFilm({style, slug, defaultScript, defaultTimeline, buildManifest, Component: Scene})` 并移除未创作桩。示例时间轴为 353 帧，预览时设置相应的 defaultTimeline。实片将示例帧替换为本片语音标记。

元数据阶段先调用 buildManifest 登记可读文字及独立拟音，再渲染 JSX。组件与清单共用 1 基创作帧（Remotion 物理帧加一）。 手写行的显墨和逐字拟音共用 handwritingSchedule，按汉字笔数与西文路径数分配帧，空白占时无声。

```tsx
import {useFilm, type BuildManifestContext} from '../../core';
import {
  SandLightboxStage, PalmSweep, FingerTraceText, SandPour, SandSubtitles, emitSandLineEvents,
} from '../../styles/sand';

const cam = {cx: 960, cy: 540, zoom: 1};
const sweep = {startFrame: 12, endFrame: 46};
const writing = {
  text: '均匀漏落', x: 960, y: 360, size: 118, align: 'center',
  startFrame: 42, endFrame: 108, tone: 'bright',
} as const;
const pour = {startFrame: 310, endFrame: 352};

export function buildManifest({manifest, fps}: BuildManifestContext) {
  emitSandLineEvents(manifest, {
    ...writing, id: 'sand-title', cam, pan: 0, toFrame: pour.startFrame - 1,
  });
  manifest.event({
    type: 'sand_sweep', frame: sweep.startFrame,
    duration: (sweep.endFrame - sweep.startFrame) / fps, pan: -0.3,
  });
  manifest.event({
    type: 'sand_pour', frame: pour.startFrame,
    duration: (pour.endFrame - pour.startFrame) / fps, pan: 0,
  });
}

export function Scene() {
  const {frame} = useFilm();
  return <>
    <SandLightboxStage cam={cam}>
      <PalmSweep x={180} y={240} width={1560} height={320} {...sweep} />
      {frame < pour.endFrame && <FingerTraceText {...writing} />}
      <SandPour {...pour} direction="down" />
    </SandLightboxStage>
    <SandSubtitles highlights={[{text: '均匀', role: 'A'}]} />
  </>;
}
```

## 11. 变化空间（Variation space）

- **3 种结构方向**：① 误解倒沙覆灭 → 原地重刻正解；② 全盘缩影 → 局部放大拆解；③ 细沙渐积触发临界点 → 掌扫清盘。
- **3 种开场方式**：① 斜掌快扫破出大问号；② 筛沙点阵先聚形后指尖刻定义；③ 吹散遮沙层显出早已藏好的核心算式。
- **3 种结尾方式**：① 倒沙覆盖四周仅留中心强透光定论字；② 吹散辅助标尺后拉高看完整木框；③ 双手交叉掌扫出大圆窗留白定格。

---

示范片拆解（剧情、镜头表、声音、构建记录）：见 [DEMO.md](DEMO.md)（写好 treatment 初稿后再阅读）。
