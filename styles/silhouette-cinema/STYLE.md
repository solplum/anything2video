# 光影剪影剧场（Silhouette Cinema）— 风格书

> 低多边形暮色山脊与地平线逆光剪影之间，人物只以轮廓、风吹发尾衣摆和一抹高光内衬表达宿命感；全片靠氛围光、谷底流雾与余烬景深叙事，不做写实人脸，不套卡片框。
> 语法参考（仅限语法）：角色PV逆光剪影调度、现代剪纸剧场纵深构图与剧集片尾情绪调色；仅借鉴逆光轮廓与分幕色彩，严禁复用现成人物或文案。

## 1. 本质与非我边界（Essence, and what it is not）

- **逆光剪影加一抹点色**：前景主角与远景军阵全部压成深靛黑剪影，只在肩臂、衣襟或兵刃边缘勾出热金逆光边（rim light），全片仅允许一种核心点缀色（如青碧内衬或朱红丝带）。
- **五层纵深与地平线光缝**：画面由渐变天穹、远峰轮廓、羽化谷底行军雾带、中近景低多边形棱面山坡与前景城垛/岩台五层组成，光缝永远落在 `y≈0.60..0.76` 区间。
- **双景深余烬粒子**：前景散落高斯模糊的暖金大光斑（bokeh），中景穿插细锐上升火星，形成天然空间层次。
- **非我边界**：不是皮影戏台的暖黄油纸关节偶，也不是白底黑字幻灯片。

## 2. 材质与渲染（Materials & rendering）

- **全矢量程序化天穹与棱面山体**：用 SVG 多段垂直渐变加径向日光晕渲染暮色、噩梦绯红或破晓金光；山脊以成对亮面/暗面多边形体现几何切面，谷底雾带使用左右渐隐水平渐变消除硬边。
- **轮廓双层发光**：将角色与动态飘带路径向光源侧位移 `-3..-4px` 绘出 `#FFB85C` 逆光描边，主剪影路径覆盖其上，背后叠 `feGaussianBlur` 暖琥珀辉光。
- **城垛与长影**：前景地面石台用 `2px` 暖橙顶棱高光与地面投射斜影把人物牢牢钉在物理空间上。

## 3. 色彩逻辑（Colour logic）

- **明暗极化与分幕调色**：高饱和暖色只留在天际光缝、逆光边与余烬，天空天顶与前景岩石压至极深靛蓝/玄黑（`#0A1424` / `#0A101B`）。随剧情情绪切换 `dusk-amber` → `crisis-crimson` → `memory-warm` → `dawn-gold`。
- **点缀色克制原则**：冷色内衬或佩饰面积不超过剪影总面积 `18%`，保证轮廓第一眼可读。
- **参考示例色板**：天顶 `#0A1424` · 暮峰 `#1D293B` · 绯红过渡 `#B84C14` · 地平暖橙 `#F47A1E` · 轮廓金 `#FFB85C` · 青碧内衬 `#1D6B68` · 诗意金字 `#E5B567`。

## 4. 字体与字幕（Type & subtitles）

- **文学衬线主标题与时地章**：诗意金句用 `Noto Serif SC`（`52–64px`）左中偏上排布；右上角固定 `—— 时代 · 地点` 编年地名戳（`40px`），紧随 `registerStampText` 与 `registerBriefingText` 共同约束。
- **无底框高对比字幕**：底部使用 `NarrativeSubtitles` 衬线体（16:9 `>= 56px`，9:16 `>= 48px`），纯白配关键情感词金色高亮加紧致暗影，不加不透明黑条。
- **阅读时长**：所有可读文字块遵循 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`，并扣除入退场透明过渡帧。

## 5. 运动质感（Motion quality）

- **关节运动学与步行接地**：人物不再静止左右摆动；通过 `evalWalkCycle` 驱动跨步腿部曲伸、摆臂、重心起伏与位移，并通过 `collectFootstepFrames` 在足底落地点触发碎石尘土与 `footstep_gravel`。
- **五段式交手与短顿帧（Hit-stop）**：劈斩与对撞通过 `evalStrikeAction` 分阶段演绎“迈步逼近 → 举兵蓄力（由 `approach` 末端角度连续过渡） → 弧形刀光劈斩 → `hitStopFrames` 短顿帧与火花冲击波 → 收招”，配合 `evalClashReaction` 震退、足跟扬尘及 `evalSeverableChain` 物理断链坠落。
- **武器 FK 接触同步**：利用 `evalSilhouetteWeaponWorld` 求取世界空间戟刃/刀锋坐标，确保斩断铁索、双兵对撞迸火与武器轮廓严格重合。

## 6. 镜头语法（Camera grammar）

- **同一 Beat 多景别切镜与震屏**：通过 `evaluateShotTrack` 在远景、中景与武器特写之间切镜或有动机推拉跟拍，并在断链与对撞瞬间叠加阻尼 `CameraShakeSpec`，背景山脊通过 `parallaxOffset` 产生真实纵深视差。
- **构图与文字避让**：剪影主体留足安全底边，诗意引言 `SilhouetteQuote` 在存在左翼对手或高举兵器的镜头应选用 `upper-left` 避让主体；动态缩放 `<g>` 内禁放 SVG `<text>` 与 `<feGaussianBlur>`。

## 7. 声音与拟音（Sound palette）

推荐 `script.mood` 为 `epic`。主声源围绕热风余烬、冷兵器出鞘、金属对撞与物理动作：
- `ember_whoosh`：低中频热流风声叠高频火星曳尾，配合开场破晓或雾气推镜；
- `blade_unsheathe`：金属高频共鸣刮擦声，落在举戟蓄力帧；
- `footstep_gravel`、`chain_snap`、`blade_clash`：分别精准落在步态接地帧、铁索崩断帧与双兵火花交叉帧；
- `heartbeat_pulse`：双拍低频心跳鼓点，落在悬念停顿或回忆切入。
目标响度 `-16 LUFS`（`-17..-15`），母带 WAV `-2.0 dBTP`，成片 AAC `<= -1.5 dBTP`。

## 8. 介质独有动作（Native moves）

- `SilhouetteStage` 驱动五层视差山脊、羽化谷雾、地平线光缝、分幕情绪渐变天穹以及动态镜头变换；可用于历史雄关立势、近景交锋运镜与孤影远眺。
- `SilhouetteActor`（配合 `evalSilhouetteWeaponWorld`）绘制带逆光金边、关节双腿双臂、长戟/战刀与风动披风的剪影武者，支持步行、五段式挥砍、文戏神态与受击震退；可用于潜行踱步、一击断链、双人对峙交锋。
- `EmberField` 生成锐利火星与大光斑景深前景粒子的双层上升流；可用于战火余烬记忆、篝火夜谈氛围、情感爆发升温。
- `MemoryGlowFigure` 呈现暖金半透明发光记忆人影并随呼吸微烁；可用于追忆亡友或故人、信念传承幻影、跨时空呼应。
- `ShutterWindowLight` 构造圆形或百叶逆光窗束与倾斜投影空间；可用于审讯/密室独白、室内觉悟时刻、孤灯长夜独思。
- `SilhouetteStamp`、`SilhouetteQuote` 与 `SilhouetteSubtitles` 统一接入共享文字与诗意字幕，配合 `emitSilhouetteEvents` 登记音效；可用于章回时空锚点、人物台词定论、片尾诗眼收束。

## 9. 介质陷阱（Pitfalls of the medium）

- **隔空砍空气或对不上刃**：不可手填固定火花坐标，必须由 `evalSilhouetteWeaponWorld` 反求铁链端点与对手 `guardArmDeg` 格挡位置。
- **短时间线镜头区间倒挂**：多镜头切镜偏移量必须按节拍实际跨度比例计算，不可写死大帧数偏移。
- **动态缩放组内文字闪烁**：缩放或震屏 `<g>` 内若出现 SVG `<text>` 或 `<feGaussianBlur>` 会触发 Chromium 冷热帧渲染差异；文字须使用 `<foreignObject><div>`。

## 10. 引擎接口（Engine）

入口 [index.ts](../../template/src/styles/silhouette-cinema/index.ts)。示例时间轴为 240 帧：

```tsx
import type {BuildManifestContext} from '../../core';
import {getNarrativeZones, registerBriefingText, registerStampText} from '../../core/narrative';
import {
  SilhouetteStage, SilhouetteActor, EmberField, SilhouetteStamp,
  SilhouetteQuote, SilhouetteSubtitles, emitSilhouetteEvents,
} from '../../styles/silhouette-cinema';

const stamp = {id: 'sc-stamp', text: '北落野 · 关外', fromFrame: 1, toFrame: 240};
const quote = {id: 'sc-quote', headline: '守住这一道微光', fromFrame: 12, toFrame: 240};

export function buildManifest({manifest, width, height}: BuildManifestContext) {
  const zones = getNarrativeZones(width, height);
  registerStampText(manifest, {variant: 'location-dash', ...stamp}, zones);
  registerBriefingText(manifest, {...quote, placement: 'mid-left', variant: 'poetic-serif'}, zones);
  emitSilhouetteEvents(manifest, [
    {type: 'ember_whoosh', frame: 8, pan: -0.2},
    {type: 'blade_unsheathe', frame: 64, pan: 0.3},
  ]);
}

export function Scene() {
  return <>
    <SilhouetteStage acts={[{frame: 1, mood: 'dusk-amber'}, {frame: 140, mood: 'dawn-gold', transitionFrames: 30}]}>
      <SilhouetteActor x={1440} y={848} enterFrame={1} />
      <EmberField count={32} />
    </SilhouetteStage>
    <SilhouetteStamp {...stamp} />
    <SilhouetteQuote {...quote} />
    <SilhouetteSubtitles highlights={['微光']} />
  </>;
}
```

## 11. 变化空间（Variation space）

- **3 种结构**：① 战后残阳回溯生平三幕；② 噩梦绯红压境到破晓守城；③ 无声记忆光影与现实独白双线交织。
- **3 种开场**：① 仅见火星飘过纯黑天幕再亮出地平光缝；② 圆窗逆光室内独白切出城墙全景；③ 谷底大军剪影先行推进再切上高台背影。
- **3 种结尾**：① 破晓金光漫过城垛只留空戟与飘带；② 记忆发光人影与主角剪影同框渐变消融；③ 拉远成孤峰细影呼应开场题眼。
