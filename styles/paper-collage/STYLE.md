# 纸艺拼贴（Paper Craft Collage）— 风格书

> 铺展在手工裁切垫板上的三层物理视差剪纸世界：手撕毛边卡纸、半透美纹胶带、报刊网点剪报与真实纸层投影彼此叠合，**剪贴动作以 12fps 步进，相机以 30fps 游走**，形成独特的多平面手工定格质感。
> 语法参考（仅限语法）：Terry Gilliam 式手工剪纸定格短片、多平面立体书（Pop-up Book）纸艺演示；严禁抄袭具体角色、恶搞幽默路线或外部摄影照片。

## 1. 本质与非我边界（Essence, and what it is not）

- **真实手工桌面世界**：画面仿佛有人刚在牛皮纸工作台上用剪刀撕出卡纸零件，并用半透和纸胶带一片片贴合压实。
- **双速时间质感（12fps × 30fps）**：纸片元素的位移、微微抖动、折叠翻面严格按 **12fps 离散步进**（每 2.5 帧跳一拍），营造真定格摄影气息；但摄像机跨区平移、推近与三层纸景深视差则保持 **30fps 连续顺滑**！
- **物理层级与遮挡关系**：前层纸块投下明确硬软结合纸影，边缘必有微锯齿手撕纹或裁切折痕，物件连接依赖实体美纹胶带或回形折角。
- **不是什么**：
  - 不是「印刷报纸（`print`）」——没有整版三栏千字铅字、红黑套印错位或严谨新闻栏线；拼贴是斜角叠加、立体分层与多彩手工卡纸。
  - 不是「扁平图形（`flat`）」——绝不采用平滑无影的几何矢量与橡皮筋弹性回弹。
  - 不是「AI 拼贴摄影图」——严禁使用任何外部图片或 AI 生成纹理，全由程序生成确定性撕边多边形与纸纤维纹理。

## 2. 材质与渲染（Materials & rendering）

- **三层视差桌面（`LayeredParallaxStage`）**：
  - 底层桌面用 9% 的裁切网格提供尺度。farLayer 与背景共用世界原点，平移/缩放差量系数为 0.65。
  - 普通 children 位于中层，按 1 倍跟随相机，用于主要卡纸和剪报。
  - 前景装饰传入 nearLayer，以 1.15 倍产生差速。前景胶带可斜压纸角。
- **文字安全律**：剪贴纸条内的中文主标题全部用 HTML `<div>`（`FONT_SERIF` / `FONT_SANS` `fontWeight: 700`）渲染于纸条正中，绝不在缩放 SVG 中放置大字 `<text fontWeight={900}>`。

## 3. 色彩逻辑（Colour logic）

- **手工哑光卡纸秩序**：
  - **中性背景桌垫**：暖灰牛皮色 `#dfd2bc` 与手工米白卡纸 `#f7f1e3`，给足深浅对照而不刺眼。
  - 墨炭色用于纸件线条，字幕则用深咖底和米白字。
  - 陶土红与普鲁士蓝区分两条叙事线，芥末黄突出重点。默认胶带是半透明浅色。
- **克制原则**：禁止发光荧光色、玻璃拟态、纯黑电子底；网点剪报区（`HalftoneCollageBlock`）仅用作局部纹理饰片，不可铺成整张背景。
- **示例色板（仅作参考）**：牛皮垫 `#dfd2bc` / 卡纸白 `#f7f1e3` / 墨炭 `#261f1a` / 陶土红 `#d65745` / 普鲁士蓝 `#2f5d8c` / 芥末黄 `#e2a63b`。

## 4. 字体与字幕（Type & subtitles）

- **字体栈**：卡纸剪裁大标题首选温润有力的 `Noto Serif SC`（`FONT_SERIF`，有手作纸本温度）；步骤标签与数值可选 `Noto Sans SC`（`FONT_SANS`）配裁切字条框。
- **字号规范（1080p）**：剪报主标题 `60–86px`；纸条步骤标题 `48–62px`；图解注解 `>= 42px`（硬底线 `>= 40px`）。
- **字幕带融合**：底部 `170px`（`y = 910..1080`）化为一条压在桌面最前方的深咖色裁切卡纸底带（`#261f1a` 配暖牛皮金线顶边），米白 `FONT_SERIF` `58px` 字幕，陶土红与芥末黄高亮块分别用白字和深咖字；任何剪纸角与胶带底边严禁垂落进 `y >= 900`。
- **阅读时间**。从字写完、数字稳定或遮挡解除起，制作时留足 `max(1.8, CJK/4.5 + 其他/15 + 1)` 秒。1.8 秒是风格要求，check 只核对登记区间与公式。运镜、裁切和字幕遮挡须看画面。

## 5. 运动质感（Motion quality）

- **12fps 步进美学（`step12(frame)`）**：
  - `boilTilt` 默认幅度 0.8°，手撕纸块使用 0.55°，纸件微转与相机运动分开。
  - 胶带自行展开；需要纸面下压时另行编排。
- **30fps 平滑摄像机**：镜头推拉与三层视差保持原生 `30fps` 纵深巡游，与 `12fps` 零件步进形成迷人的「定格部件 × 流畅摄影机」张力，保证画面既有手感又不卡顿、丰富度充沛。

## 6. 镜头语法（Camera grammar）

- **运镜词汇**：
  - `Desk Hover Glide`（桌面游走）：镜头在摆满多幕拼贴卡纸的宽阔桌面（`5600×2400`）上平稳跨区巡游，产生自然三层视差错位；
  - `Macro Craft Push-In`（手作推近）：贴近某一翻开折叠机制内部，观察零件借胶带与纸矢咬合；
  - `Diagonal Pan Jump`（斜角跳移）：顺着纸上贴好的斜角指引线快移至下一对比纸页；
  - `Tabletop Pull-Back`（全桌俯瞰）：尾幕略收展露前后循环关系图。
- **硬约束**：视觉主体面积 `>= 1/3` 画幅；严禁出现电子扫描线、暗室发光、或把全部纸片整整齐齐排成 3 列网格。

## 7. 声音与拟音（Sound palette）

建议 `script.mood` 取 `calm`。`emitCollageTextEvents` 登记标题，`sound` 可选 `paper_tear`、`paper_flip`、`tape_pull`、`click`、`thud`、`none`，默认在 `startFrame` 发一次 `paper_tear`。独立贴胶带、翻页等动作直接调用 `manifest.event`，同一落点避免重复登记。

| Foley 事件 | 合成与登记 |
|---|---|
| `paper_tear`、`paper_flip` | 两者与 `page_turn` 共用 1200–5600 Hz 纸响与稀疏裂响算法；按撕纸或翻折节拍登记。 |
| `tape_pull` | 1800–6800 Hz 带通噪声，带 38 Hz 脉动；在贴胶带动作起点登记。 |
| `thud` | 与 `slam`、`hit` 共用下滑低音和瞬态；在纸件落桌时登记。 |
| `click` | 1650 × `pitch` Hz 衰减短音叠高通噪声；用于卡扣。 |

自动配乐按稿件的 mood 选曲，−19 dB 是侧链压缩前的基础增益。Foley 合成按 type 选择算法，pan 默认居中；需要声像偏移时显式登记。

## 8. 介质独有动作（Native moves）

1. **手撕毛边卡纸块（`TornPaperCutout`）**：由确定性 `hashSeed` 生成真实起伏锯齿纸缘配实体投影，以 `12fps` 轻跳拍落桌面并伴 `paper_tear`。适用举例：热端蒸发器纸片登场；散射分子剪纸圆阵；历史工具拆解零件卡。
2. **美纹纸胶带封角（`MaskingTapeStrip`）**：微半透和纸胶带自一端斜向抹平粘住两片剪纸交界处，锁固因果联系。适用举例：把「压缩升温」与「散热片」黏合串联；固定「观测窗口」相框；标封关键误差结论条。
3. **翻折纸件**。`PaperFoldFlip` 让子项绕左边或上边从 −86° 翻平。中缝、底页和合拢过程由作者安排。
4. **网点剪报拼贴片（`HalftoneCollageBlock`）**：带老式印刷圆点底纹的斜放小纸片作为材质衬托贴块，增加拼贴丰富层次。适用举例：阳光光谱色阶裁剪带；压力梯度密度切片；纹理质感垫底标签。
5. **三层视差（`LayeredParallaxStage`）**：底层、中景与前景按倍率随镜头错落流动。
6. **立体折页与深度堆叠（`PopUpFoldLayer` / `CutoutDepthStack`）**：12fps 定格折页立起配三层锯齿剪纸投影，叠合 30fps 平滑镜头。

## 9. 介质陷阱（Pitfalls of the medium）

- **纸片叠太多层导致文字看糊或被投影挡住**：斜压胶带或相邻撕边卡片边缘若盖住文字起笔就会触发阅读障碍；**修法**：胶带仅贴在纸片外四角且远离文字安全框（留足 `>= 40px` 内边距）。
- **全片都斜 15° 变得杂乱难读**：过多乱斜角度会让人眼晕；**修法**：单块纸片微倾斜控制在 `±1°..±3.5°` 之间，把较大倾角留给胶带和角饰。
- **12fps 步进与静态持留造成局部丰富度不足**：若单幕停顿过久无翻页或新纸条拍落，像素差会跌落；**修法**：合理编排手撕零件依次贴合、折页展开与 30fps 镜头平滑视差，确保每 2.5s 皆有鲜活手工变化。

## 10. 引擎接口（Engine）

[风格导出](../../template/src/styles/paper-collage/index.ts)。将示例保存为本片 `Film.tsx` 同目录的 `Scene.tsx`，在 `Film.tsx` 导入 Scene 与 buildManifest，传给 `defineFilm({style, slug, defaultScript, defaultTimeline, buildManifest, Component: Scene})` 并移除未创作桩。示例时间轴为 145 帧，预览时设置相应的 defaultTimeline。实片将示例帧替换为本片语音标记。

元数据阶段先调用 buildManifest 登记可读文字及独立拟音，再渲染 JSX。组件与清单共用 1 基创作帧（Remotion 物理帧加一）。

```tsx
import type {BuildManifestContext} from '../../core';
import {
  LayeredParallaxStage, TornPaperCutout, CutoutHeadline, MaskingTapeStrip,
  PaperCollageSubtitles, emitCollageTextEvents,
} from '../../styles/paper-collage';

const cam = {cx: 960, cy: 540, zoom: 1};
const entrance = {startFrame: 12, endFrame: 26};
const title = {text: '热量只能从高温流向低温？', x: 40, y: 36, size: 62};

export function buildManifest({manifest, timeline}: BuildManifestContext) {
  emitCollageTextEvents(manifest, {
    ...title, id: 'question', x: 420 + title.x + 32, y: 240 + title.y + 14,
    startFrame: entrance.startFrame, endFrame: 28, toFrame: timeline.totalFrames,
    cam, sound: 'paper_tear', pan: -0.4,
  });
  manifest.event({type: 'tape_pull', frame: 28, pan: -0.5});
}

export function Scene() {
  const tape = <MaskingTapeStrip x={410} y={228} length={160} angleDeg={-32}
    startFrame={28} endFrame={38} />;
  return <>
    <LayeredParallaxStage cam={cam} worldWidth={5400} worldHeight={2200} nearLayer={tape}>
      <TornPaperCutout x={420} y={240} width={860} height={520} tiltDeg={-1.8}
        {...entrance} paper="cream">
        <CutoutHeadline {...title} {...entrance} />
      </TornPaperCutout>
    </LayeredParallaxStage>
    <PaperCollageSubtitles />
  </>;
}
```

## 11. 变化空间（Variation space）

每次创作须结合主题规划纸桌地图、折页层次与红蓝/双彩配色分工；以下远离示范片的路径仅供参考：
- **3 种结构**：1）正反翻页拆解结构（一张巨大主图居中，三次 `PaperFoldFlip` 逐层剥开表皮看到底层机制）；2）手撕清单排雷结构（桌左侧列满剪报误区并逐个撕边划去，右侧用胶带拼出正确链路）；3）双桌对比拼贴（上半桌蓝纸页 vs 下半桌红纸页平行展开最终由长胶带桥接合并）。
- **3 种开场**：1）空白牛皮桌面上大片标题卡纸「啪」一声由远及近 `12fps` 落定并被两条斜胶带黏牢；2）一只折叠信封式的 `PaperFoldFlip` 缓缓打开吐出全片首张问题卡片；3）先贴近某个局部网点剪报，随即拉远揭晓整个桌面全景。
- **3 种结尾**：1）所有手工零件用一条横贯全幅的美纹胶带闭环锁定并略收桌面全景；2）另编合页动作收起末页，只余封面上干净印着一句话结论；3）镜头滑到桌面最右端空白处，贴上一枚小型手撕总结便签微晃定格。

---

示范片拆解：见 [DEMO.md](DEMO.md)（写好 treatment 初稿后再阅读）。
