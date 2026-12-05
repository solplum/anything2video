# 国风（Guofeng Ink Scroll）— 风格书

> 一幅温润泛暖的生宣长卷随镜头徐徐展动：墨迹按真实毛笔笔顺含湿边晕染渗入纸纤，朱砂印章落下定论；全片以大面积留白为呼吸节奏，绝不画定制山水或卡片框。
> 语法参考（仅限语法）：宋元文人手卷“观画展卷”叙事秩序、现代水墨动态字效与金石篆刻；只取宣纸笔墨、飞白、水晕与印章语法，严禁绘制定制山水或人物绘卷。

## 1. 本质与非我边界（Essence, and what it is not）

- **宣纸手卷一气贯通**：全片是一整卷连绵展开的生宣纸（宽幅世界如 `5400×1080`），配绫锦装裱包首与红木卷轴；靠镜头的水平“展卷横移”串联各段论证。
- **墨分五色与大片留白**：视觉重心由浓墨、重墨、淡墨层级与**不少于 40% 的宣纸留白**共同成立；无高饱和霓虹，高彩度几乎专属于朱砂红印。
- **抽象书画符号与图示**：纯代码默认模式只用书法文字（支持竖排与横排）、点苔、几何弧线、飞白连线与朱砂印阐明事理，**严禁纯代码硬画山水或写实人物**。仅在显式启用 `--allow-ai-images` 或提供用户分层立绘素材时，方可使用「水墨 2.5D 角色 PV」混合模式（`InkPortraitPVStage` + `InkPortraitLayer`）。
- **非我边界**：不是黑板换米白底，不是带阴影的 PPT 卡片，也不是拿一张古画当背景贴纸。

## 2. 材质与渲染（Materials & rendering）

- **宣纸长卷世界坐标（随展卷相机平移）**：
  - 生宣底呈象牙暖白（`#f2ead9`），由固定种子生成全卷不重复的世界空间云斑与纸纤曲线（禁用小尺寸平铺 `<pattern>`）配轻柔纸边晕影。
  - 典籍段落可辅以浅墨**乌丝栏**竖线（低对比，严禁围成独立浮空框）；卷首卷尾设米褐织锦包首（`#d8cbb4`）与红木轴头（`#593c24`）。
- **吸墨湿边扩散（Wet-edge Ink Bleed）**：落笔最初数帧外侧叠加淡墨水晕与吸墨边沿（120 ms/帧为调优目标）；纸边暗影随世界层移动，字幕带固定在屏幕底部。

## 3. 色彩逻辑（Colour logic）

- **基底与墨色秩序**：高明度生宣底占最大面积，墨色按“焦黑定论 → 浓墨正文 → 淡墨辅图 → 浅墨水晕”排列清晰秩序，辅助线绝不抢戏。
- **朱砂印章独占高亮**：朱砂红（`#b8291e`）原则上仅保留给**终局印章、误区朱批或极少破题核心词**。
- **克制矿物辅色**：仅在双轨对照或光学/物理机制必需时，允许少量低饱和石青灰（`#3d5960`）或淡赭石（`#8c6b43`），面积不超过 `12%`。
- **参考示例色板**：生宣 `#f2ead9` · 纸影 `#ded1b4` · 焦墨 `#171614` · 重墨 `#36332d` · 淡墨 `#6e685c` · 水晕 `#a79f8e` · 朱砂 `#b8291e` · 石青 `#3d5960` · 乌丝栏 `#c8bc9e`。

## 4. 字体与字幕（Type & subtitles）

- **汉字笔顺与双排版方向**：
  - 书法大字可取 72–150 px，按笔顺揭示，每笔在自己的区间内线性推进。
  - 竖排从右向左，用显式换行符分列，按画面高度安排每列字数。
  - **西文与数字（42–88px）**：用 `hersheytext` 骨架配毛笔微晕外描边或衬线数字，字号不低于 `40px` 硬门禁。
- **字幕带规范**：
  - 浅宣纸字幕带有 2 px 墨边，A/B 高亮分别用朱砂和石青。
- **阅读时间**。从字写完、数字稳定或遮挡解除起，制作时留足 `max(1.8, CJK/4.5 + 其他/15 + 1)` 秒。1.8 秒是风格要求，check 只核对登记区间与公式。运镜、裁切和字幕遮挡须看画面。

## 5. 运动质感（Motion quality）

- 共用手写时间表（`whitespace=0.06`）按笔画分配字间时长；行笔按顿起、微提、沉按展现粗细提按，湿边在 24 帧内缓渗收干，西文路径带细飞白。
- 展卷与飞白连线采用 `0.75 * t + 0.25 * EASE.standard(t)` 平顺驱动；`InkDropTransition` 使用有机轮廓、浓墨核与 `SPRING.gentle` 扩散环。
- 朱砂印用 `SPRING.stamp` 弹印缩放并带短暂飞沫震荡环；宣纸保留大片留白，边缘淡墨雾韵（opacity `<= 0.12`）与渐进宣纸温润光泽协同推镜保持画面呼吸。

## 6. 镜头语法（Camera grammar）

- **连续 C¹ 展卷推镜（`cameraPath` + `withHandheld`）**：
  - 全程 `cameraPath` 叠加轻量手持漂移（`amp ~5.5px, rotDeg ~0.35°`），绝不设零速停靠；单段停驻保持单调缓推或横移（+6–9% 缩放或 100–200px 移位）。
  - **开卷入画**与**横移展卷**：`ScrollUnroll` 拉开手卷，长卷推进时前段结论留边呼应，主体高度 `>= 1/3`；时空转折用 `InkDropTransition` 浸润过渡。
- **禁止动作**：禁用高频快切、3D 翻滚、死停缓动或多块互不关联内容平铺。

## 7. 声音与拟音（Sound palette）

建议 `script.mood` 取 `epic`。`emitBrushLineEvents` 默认登记文字并为每个非空白字符发一个 `brush_stroke`。`registerText:false` 只关闭文字登记。卷轴、连线、墨滴和印章的独立声音直接调用 `manifest.event`。

| Foley 事件 | 合成与登记 |
|---|---|
| `brush_stroke` | 380–1900 Hz 带通噪声（随 `pitch` 缩放），由行助手或独立笔路登记。 |
| `ink_bloom` | 750 Hz 低通噪声；在墨滴扩散起点登记。 |
| `scroll_unroll` | 700–3200 Hz 绸纸噪声加 145 Hz 木轴声；在展开起点登记。 |
| `stamp` | 下滑低音叠 500–2400 Hz 纸响；在印章接触帧登记。 |

自动配乐按稿件的 mood 选曲，−19 dB 是侧链压缩前的基础增益。Foley 合成按 type 选择算法，pan 默认居中；需要声像偏移时显式登记。

## 8. 介质独有动作（Native moves）

1. **展开手卷**。`ScrollUnroll` 裁切传入的子树，默认宽 5400；自定义长卷时与舞台共用 worldWidth。
   - **适用举例**：① 开篇展开历史演化长卷；② 收束时微合手卷聚焦结尾定论印章；③ 分隔“古人误区”与“科学真相”双章。
2. **墨滴化入**。`InkDropTransition` 绘制多瓣墨晕，在其覆盖画面时安排新段。
   - **适用举例**：① 直观象征散射、扩散与混光过程；② 化解旧结论、切入新命题的墨韵转场；③ 烘托微观规律出场。
3. **朱砂定论**。`VermilionSeal` 在 frameStamp 启动压印缩放。本例通过 collectHanziChars 单独声明印字。
   - **适用举例**：① 给物理定律或历法结论定锤；② 给正误对照项加盖朱批；③ 末幕连署主题名章。
4. **枯笔飞白连线（`DryBrushConnector`）**：3–5 股并行断续丝毫横跨大片留白连接跨段节点。
   - **适用举例**：① 跨越卷面把现象连回根因；② 绘出轨道倾角或光程弧线；③ 串联多段演化节奏。
5. **吸墨扩散边**。以 `InkBleedRing` 呼应笔画外的淡墨湿边；`InkWashCloud` 用多瓣水墨云团承托背景留白与章节过渡。
   - **适用举例**：① 强化开篇破题大字的纸墨厚度；② 让重音数字落地时产生水墨张力；③ 区分实墨主论与淡墨旁证。
6. **水墨 2.5D 角色 PV 混合模式**（`InkPortraitPVStage`、`InkPortraitLayer`、`InkCalligraphyImpact`、`InkWashWipe`）：仅在 `--allow-ai-images` 或用户素材解锁时接入分层人物/器物立绘，搭配墨雾、青碧/朱红点色与书法砸屏（配 `blade_ink_slash`）。严禁纯代码画写实人物。

## 9. 介质陷阱（Pitfalls of the medium）

- **勿纯代码硬画写实人物或假风景**：无分层素材时严守纯书画图示；角色 PV 须经 `--allow-ai-images` 或 `--assets-dir` 注入立绘并由 `resolveHybridPlate` 强校验。
- 用行助手估算指定 cam 下的竖排文字投影；运镜期间另查整段可见范围、卷轴裁切和字幕边界。
- **塞太满丢了留白**：留白低于 40% 会立刻像浅黄底 PPT；字距、行距与屏间呼应必须敢于留空。
- **长期静置导致 `richness < 7`**：要借持续缓速展卷、渐进墨晕收干与连续飞白引导保持画面活力。

## 10. 引擎接口（Engine）

[风格导出](../../template/src/styles/guofeng/index.ts)。将示例保存为本片 `Film.tsx` 同目录的 `Scene.tsx`，在 `Film.tsx` 导入 Scene、buildManifest 与 collectHanziChars，传给 `defineFilm({style, slug, defaultScript, defaultTimeline, collectHanziChars, buildManifest, Component: Scene})` 并移除未创作桩。示例时间轴为 280 帧，预览时设置相应的 defaultTimeline。实片将示例帧替换为本片语音标记。

元数据阶段先调用 buildManifest 登记可读文字及独立拟音，再渲染 JSX。组件与清单共用 1 基创作帧（Remotion 物理帧加一）。 手写行的显墨和逐字拟音共用 handwritingSchedule，按汉字笔数与西文路径数分配帧，空白占时无声。

```tsx
import type {BuildManifestContext} from '../../core';
import {
  XuanScrollStage, ScrollUnroll, InkBrushText, DryBrushConnector,
  VermilionSeal, GuofengSubtitles, emitBrushLineEvents,
} from '../../styles/guofeng';

const cam = {cx: 960, cy: 540, zoom: 1};
const scroll = {openStart: 1, openEnd: 38};
const connector = {startFrame: 104, endFrame: 138};
const title = {
  startFrame: 32, endFrame: 98,
  text: '顺时而行', orientation: 'vertical-rl' as const, x: 1520, y: 180, size: 112,
};
const seal = {text: '阳历定气', x: 460, y: 560, size: 160, frameStamp: 210};

export const collectHanziChars = () => seal.text;

export function buildManifest({manifest, timeline, fps}: BuildManifestContext) {
  emitBrushLineEvents(manifest, {
    ...title, id: 'title',
    toFrame: timeline.totalFrames, cam, pan: 0.4,
  });
  manifest.event({type: 'scroll_unroll', frame: scroll.openStart,
    duration: (scroll.openEnd - scroll.openStart) / fps, pan: 0.2});
  manifest.event({type: 'brush_stroke', frame: connector.startFrame,
    duration: (connector.endFrame - connector.startFrame) / fps});
  manifest.event({type: 'stamp', frame: seal.frameStamp, pan: -0.4});
  manifest.text({
    id: 'seal', text: seal.text, fromFrame: seal.frameStamp, writeEndFrame: seal.frameStamp + 8,
    toFrame: timeline.totalFrames, fontSize: 44, box: [430, 530, 650, 750],
  });
}

export function Scene() {
  return <>
    <XuanScrollStage cam={cam} worldWidth={5200}>
      <ScrollUnroll worldWidth={5200} {...scroll}>
        <InkBrushText {...title} />
        <DryBrushConnector d="M 1380 420 Q 1080 340 760 440" length={700}
          {...connector} />
        <VermilionSeal {...seal} kind="yang" />
      </ScrollUnroll>
    </XuanScrollStage>
    <GuofengSubtitles highlights={[{text: '阳历', role: 'A'}]} />
  </>;
}
```

## 11. 变化空间（Variation space）

- **3 种结构方向**：① 双卷轴正误对照；② 单字立骨后半程墨滴破字拆解机理；③ 时序六重演化长卷回望。
- **3 种开场方式**：① 卷未全开先落一记朱砂小引印；② 屏幕右缘浓墨散开破出首字；③ 乌丝栏竖排古今名问对峙起手。
- **3 种结尾方式**：① 大跨度拉远俯瞰全卷唯朱砂大印高亮；② 双飞白收束回首字后再徐徐合卷；③ 末字旁轻落重墨圆晕留白渐静。

---

示范片拆解（剧情、镜头表、声音、构建记录）：见 [DEMO.md](DEMO.md)（写好 treatment 初稿后再阅读）。
