# 印刷质感（Swiss Print & Broadsheet）— 风格书

> 一张以衬线字为主的多栏大幅报纸版面：深绯红与浓墨黑印在微泛旧的米色新闻纸上，镜头沿着直栏深潜、横跳栏线、贴近粗细分割线；以网点矩阵替代表面照片，借双色套印错位对准和滚筒压印完成视觉聚焦。
> 语法参考（仅限语法）：瑞士国际版式（Swiss Typography）、百年胶印报刊头版与孔版（Risograph）双色套印工艺；以衬线字排版，新闻纸米底配墨黑与深绯红，禁用现代无衬线 UI 与悬浮卡片。

## 1. 本质与非我边界（Essence, and what it is not）

- **整版多栏报纸宇宙**：全片是一张严丝合缝的高密度报纸全版（如 `3400×2400`），设有报头双线、分栏竖线、栏题横杠、裁切十字靶标与边注编码；镜头不再一屏一张居中卡，而是**顺着栏位往下潜、横跃栏分隔线、俯冲放大引语框**。
- **报刊字阶**。正文、数字与主标题以衬线排版建立报纸层次；印章可使用汉字轮廓。
- **双色套印**。以错位后套准表现校对，用交错网点模拟连续灰阶。
- **非我边界**：不是暗色科技或扁平卡片，也不是大字排版（`kinetic-type`）的纯平切页，而是带着机械滚筒压痕、油墨套准和纸纤维的铅字印刷美学。

## 2. 材质与渲染（Materials & rendering）

- **新闻纸世界坐标（随跨栏镜头深度游走）**：
  - 基底呈温暖微旧新闻纸米黄（`#efe7d5`），叠加静态纸纤与轻微油墨斑点 `<pattern>`，版面四角点缀传统校对十字靶标（`RegistrationMark`）。
  - 栏线包含 5 px 与 1.8 px 线宽；BroadsheetStage.columnRuleEndY 指定竖栏线的世界坐标终点，默认 worldHeight − 64。
- **双板叠加逻辑**：黑色主版（`#171514`）承载正文、衬线标题、栏线与主体网点；深绯红专色版（`#9b1d20`）专职高潮数字、引语框粗横线、套印靶与编辑印章。
- 网点以小圆绘制。每组 180 点和平均 110 ms/帧均为作者的性能预算。
- **屏幕固定层**：底部 `170px` 字幕带以印刷边栏条贴底固定。

## 3. 色彩逻辑（Colour logic）

- **严格限色（Paper + Black + Crimson）**：
  - **基底纸色**：泛暖新闻纸（`#efe7d5`）及剪报略深纸色（`#e3d7bc`），占最大底面积。
  - **主油墨（墨黑与炭灰）**：主标题、栏线、正文与高密度网点一律用油墨黑（`#171514`）或炭灰（`#3d3834`）。
  - **专色强调（深绯红）**：深绯红（`#9b1d20`）只留给**套印对准重影版、重大结论标题词、引语粗横线或编辑盖章**。
  - **禁用清单**：严禁蓝绿霓虹、彩色阴影、圆角玻璃卡片与半透明光晕。
- **参考示例色板**：新闻纸 `#efe7d5` · 剪报纸 `#e3d7bc` · 油墨黑 `#171514` · 炭灰 `#3d3834` · 深绯红 `#9b1d20` · 栏线 `#24201d`。

## 4. 字体与字幕（Type & subtitles）

- **衬线字阶与印记**
  - 创作通栏标题可用 72–148 px，舞台装饰报头与期号分别为 38 和 22 px。
  - **引语与数字（44–108px）**：使用全衬线大号数字与上下粗横杠（`PullQuoteBox`），禁用无衬线几何字或圆角徽章。
  - **栏内摘要（40–56px）**：所有声明进屏上文字块的字号一律 `>= 40px`（不堆砌看不清的 18px 假小字）。
- **字幕带规范**：
  - 新闻纸字幕带配双线顶边，墨黑衬线字，A/B 高亮分别为深绯红和炭灰。
- **阅读时间**。从字写完、数字稳定或遮挡解除起，制作时留足 `max(1.8, CJK/4.5 + 其他/15 + 1)` 秒。1.8 秒是风格要求，check 只核对登记区间与公式。运镜、裁切和字幕遮挡须看画面。

## 5. 运动质感（Motion quality）

- 滚筒按三次缓动扫印；标题及引语的内置进场也会改变透明度。
- 红版默认错位 (16,−10)，黑版向反向移动该偏移的 35%。用 startFrame、snapStart、snapEnd 安排停顿与套准。
- **剪报与盖章**：剪报带锯齿纸边小角度滑入卡位（无果冻回弹），盖章干脆垂直压纸停顿。

## 6. 镜头语法（Camera grammar）

- **整版跨栏运动路线（Broadsheet Navigation）**：
  - **头版通栏建制**：高机位扫过报头、刊号与整版栏线立住报纸空间；
  - **下潜深读（Column Dive）**：垂直向下沿单栏推进（如 `cy 480 → 1450`）读取标题、网点图与引语；
  - **跨栏跳切（Column Jump）**：干脆横向跃过分栏竖线（`cx 820 → 1950`）转入邻栏对照；
  - **对焦推近与全版俯瞰**：推至 `zoom 1.25–1.35` 看网点细节或套印对齐，结尾拉远俯瞰多栏全版。
- **硬约束**：主体高度占全画幅高度 `>= 1/3`；禁用模糊推镜或粉笔擦除，只用跨栏横跳、纵向潜栏、滚筒压印与剪报贴合转场。

## 7. 声音与拟音（Sound palette）

建议 `script.mood` 取 `knowledge`。`emitPrintTextEvents` 登记文字，`sound` 可选 `roll`、`click`、`stamp`、`none`，默认在文字的 `startFrame` 发 `click`。若声音应在**完成套准**时响，标题取 `sound:'none'`，再在 `snapEnd` 对应位置直接登记。

| Foley 事件 | 合成与登记 |
|---|---|
| `roll` | 95–420 Hz 滚动噪声，末段叠 130 Hz 停靠声；可随滚筒标题登记。 |
| `click` | 1650 × `pitch` Hz 短音叠高频瞬态；在套准完成时直接登记。 |
| `paper_tear`、`page_turn` | 与 `paper_flip` 共用滤波纸响加裂响；剪报、翻页动作直接登记。这两个名称不属于文字助手的 `sound` 选项。 |
| `stamp` | 下坠低音叠 500–2400 Hz 纸响；用文字助手或在着纸帧直接登记一次。 |

自动配乐按稿件的 mood 选曲，−19 dB 是侧链压缩前的基础增益。Foley 合成按 type 选择算法，pan 默认居中；需要声像偏移时显式登记。

## 8. 介质独有动作（Native moves）

1. **套印聚焦**。`RegistrationSnap` 调用 renderPlate(tone) 绘两版，回调需用 tone 着色。示例从 96 到 112 帧完成套准，共 16 个帧间隔。
   - **适用举例**：① 把含糊直觉“啪”地校对成精准物理量；② 重点数据说出瞬间套准定格；③ 纠正谬误的视觉校正。
2. **逐行印出**。`PressRollerPrint` 让滚筒与裁切边同步推进，适合通栏标题。
   - **适用举例**：① 头版通栏巨型报头压印诞生；② 随旁白逐段“新印上版”；③ 对比栏逐行出字。
3. **网点显影**。`HalftoneGrow` 默认 16×10 个交错行列的圆点。数量由 cols、rows 控制，斜网角度需另行编排。
   - **适用举例**：① 演示报纸照片用网点大小模拟灰阶；② 上下网点对比散射强弱或人眼敏度；③ 绘出球体或弧面光影。
4. **剪报拼入**。`ClippingCutout` 将带锯齿边缘的剪报移入栏位。
   - **适用举例**：① 引入历史实验数据；② 把关键反例做成醒目剪报压在辅栏；③ 印刷风核心摘要区块。
5. **编辑印章（`EditorialStamp`）**。印文可用显式收集的汉字笔画轮廓，配合压印用于定论。
   - **适用举例**：① 给误区猜想盖「谬」章；② 给核心定律批「证」；③ 全版拉远后红印封版定论。

## 9. 介质陷阱（Pitfalls of the medium）

- **塞 18px 假报纸小字导致不可读**：`readcheck` 硬性要求文字 `>= 40px`；应把版面做成海报级大幅头版，正文提炼为 `42–56px` 粗衬线句，配 `>= 100px` 报头与大片网点图。
- **混入无衬线或圆角卡片**：一旦用 `FONT_SANS` 或阴影圆角框即刻退化成网页；标题用 `FONT_SERIF` 与直角栏线，印章可按笔画轮廓绘制。
- **单栏死盯不变（`richness < 7`）**：靠跨栏跳切、潜栏下移、滚筒压印和网点动态长大保持充沛画面变化。
- **错位长期不归零**：`RegistrationSnap` 错位态仅作短促悬念（`0.2–0.5s`），必须迅速归零锁死。

## 10. 引擎接口（Engine）

[风格导出](../../template/src/styles/print/index.ts)。将示例保存为本片 `Film.tsx` 同目录的 `Scene.tsx`，在 `Film.tsx` 导入 Scene 与 buildManifest，传给 `defineFilm({style, slug, defaultScript, defaultTimeline, buildManifest, Component: Scene})` 并移除未创作桩。示例时间轴为 181 帧，预览时设置相应的 defaultTimeline。实片将示例帧替换为本片语音标记。

元数据阶段先调用 buildManifest 登记可读文字及独立拟音，再渲染 JSX。组件与清单共用 1 基创作帧（Remotion 物理帧加一）。

```tsx
import type {BuildManifestContext} from '../../core';
import {
  BroadsheetStage, PressRollerPrint, PressHeadline, RegistrationSnap,
  HalftoneGrow, PrintSubtitles, emitPrintTextEvents,
} from '../../styles/print';

const cam = {cx: 960, cy: 540, zoom: 1};
const headline = {text: '小圆点里的大世界', x: 870, y: 185, size: 118, align: 'center'} as const;
const register = {text: '半色调网点', x: 620, y: 420, size: 86};
const roller = {startFrame: 12, endFrame: 46};
const snap = {startFrame: 90, snapStart: 96, snapEnd: 112};

export function buildManifest({manifest, timeline}: BuildManifestContext) {
  const toFrame = timeline.totalFrames;
  emitPrintTextEvents(manifest, {
    ...headline, id: 'headline', cam, toFrame, startFrame: roller.startFrame,
    endFrame: roller.endFrame, sound: 'roll', pan: -0.1,
  });
  emitPrintTextEvents(manifest, {
    ...register, id: 'register', cam, toFrame, startFrame: snap.startFrame,
    endFrame: snap.snapEnd, sound: 'none',
  });
  manifest.event({frame: snap.snapEnd, type: 'click', pan: -0.15});
}

export function Scene() {
  return <>
    <BroadsheetStage cam={cam} columnRuleEndY={1320} worldWidth={3400} worldHeight={2200}>
      <PressRollerPrint x={120} y={140} width={1500} height={240} {...roller}>
        <PressHeadline {...headline} {...roller} />
      </PressRollerPrint>
      <RegistrationSnap {...snap} renderPlate={tone => <PressHeadline {...register} tone={tone} />} />
      <HalftoneGrow x={180} y={560} width={560} height={300} cols={18} rows={10}
        mode="gradient-lr" startFrame={120} endFrame={180} />
    </BroadsheetStage>
    <PrintSubtitles highlights={[{text: '网点', role: 'A'}]} />
  </>;
}
```

## 11. 变化空间（Variation space）

- **3 种结构方向**：① “头版误区号外 → 次栏剖解 → 右栏实证剪报”；② “左中右三栏并进对比，镜头横跳再全景收敛”；③ “单长栏垂直一潜到底深度特刊”。
- **3 种开场方式**：① 特写套印重影错位 `啪` 对齐后拉出大标题；② 报头滚筒自上而下压印破题；③ 斜放旧新闻剪报直接亮出反常事实起手。
- **3 种结尾方式**：① 大拉远三栏整版在跨栏横幅落定红印；② 潜入右下尾栏定格红印与核心数字；③ 对称双栏最后齐齐套印咬合锁死结论。

---

示范片拆解（剧情、镜头表、声音、构建记录）：见 [DEMO.md](DEMO.md)（写好 treatment 初稿后再阅读）。
