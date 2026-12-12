# 棱镜展映 (`prism-sizzle`)

**世界分类**：`real-cinema`（真实媒介与电影叙事）  
**核心定位**：品牌宣传片 / 产品发布片 / 商业 Showreel / Trailer  
**契约默认值**：`subtitleMode: "none"`、`narrationMode: "visual-only"`、`defaultTts: "none"`、`defaultMusicMode: "beat-segments"`（同时支持 `band` 字幕带与 `spoken` 口播）。

## 1. 视觉与节奏设计法则

1. **B 主干（棱镜快剪与极性碰撞）**：曜石黑 `#07070b` 与粉笔白 `#f5f4ef` 强极性切换，配酸橙 `#c8ff00`、群青 `#2b59ff`、晶红 `#ff2a85` 三色色散，通过手风琴多栏挤压、居中准星快切与骤停留白（Ma）建立节奏爆发力。
2. **A 信息密度（模块化 Bento 卖点格）**：在高速节拍中通过 `bentoLayoutInterpolate`、`slotRollValue` 与 `wavefrontCascade` 承载真实 KPI 数字、规格胶囊与对比面板，做到「既燃又言之有物」。
3. **C 光学点睛（光圈与扫光质感）**：开场采用 8 叶机械光圈（`irisBladeTransforms`）与香槟金扫光（`specularSweepX`），关键爆发与终章叠加克制的横向光学光丝（`anamorphicFlareLayers`），提升商业大片质感而不牺牲竖屏可用面积。

## 2. 16:9 与 9:16 响应式适配

- `AccordionSplitStage` 与 `ArchitectureCompareSplit` 依据 `aspect === '9:16'` 自动切换 `splitPaneRects(..., 'horizontal' | 'vertical')`。
- `BentoPrismGrid` 在横屏下呈现 2×2+1 非对称矩阵，在竖屏下自动重排为顶部主卡 + 中部双列指标 + 底部 2×2 能力网格，所有坐标均以 `getLayoutSpec(aspect, subtitleMode).safeBottom` 为底边界。

## 8. 核心动作原语

- `PrismMediaPlate`：基于 `assets_manifest.json` 的确定性真实媒体板（支持 `image` / `ai-image` 与 `kind="video"` `.mp4`/`.mov` 本地视频/录屏嵌入、`bleed` / `browser` / `device` / `logo-plate` 外框、`trimStartSec`、默认静音与受控 `volume`、`playbackRate`、`objectPosition`、16:9/9:16 自适应裁剪、无 CSS transform `<img>` 预解码 + `<svg><image>` 渲染与鼓点脉冲缩放）。
- `ApertureIntroOverlay`：8 叶机械光圈两段开启（支持卡鼓点节奏与 `logoMedia` 品牌标识揭示）与香槟金边缘扫光。
- `ChromaticSlamTitle`：快门残影与 RGB 色散砸屏标题（支持 `backdropMedia` 与鼓点对齐）。
- `AccordionSplitStage`：三栏手风琴分屏（支持真实画面嵌入与 `evalAccordionWeights` 强拍权重跳变）。
- `BentoPrismGrid`：胶囊到 4 格 Bento 模块化产品网格平滑重排（支持 `heroMedia` / `tile1Media` / `tile2Media` 与 `resolveBentoHitFrame` 强拍顿帧）。
- `MatchCutApertureBurst`：居中圆环准星极性快切连击（支持 `beat.media` 与 `getMatchCutBoundaries` 鼓点切分）。
- `ArchitectureCompareSplit`：新旧架构双栏数据对比（支持 `leftMedia` / `rightMedia` 对比图嵌框）。
- `PrismLockupCard`：骤停留白与棱镜地平线品牌定格（支持 `logoMedia` 徽标定格）。

> **真实素材与音乐卡点**：使用 `--allow-real-assets --assets-dir <dir>` 与 `a2v assets` 注册图片或本地 `.mp4`/`.mov` 视频/录屏素材生成 `assets_manifest.json`（`kind="video"` 默认静音，支持 `trimStartSec`、受控 `volume` 及 16:9/9:16 自适应裁剪），并通过 `a2v voice --film <runDir> --beat-grid` 将 BGM 节拍网格写入 `timeline.beatGrid`，即可在无旁白商业快剪中全自动锁拍驱动切镜、权重跳变与顿帧。

## 9. 最小可编译示例

示例时间轴为 120 帧（30 fps，4.0 秒）：

```tsx
import React from 'react';
import {type BuildManifestContext} from '../../core';
import {
  ApertureIntroOverlay,
  ChromaticSlamTitle,
  PrismLockupCard,
  PrismStage,
} from '../../styles/prism-sizzle';

export const buildManifest = ({manifest, width, safeBottom}: BuildManifestContext) => {
  manifest.event({type: 'camera_shutter', frame: 18});
  manifest.text({
    id: 'prism-title',
    text: 'AETHER ONE',
    fromFrame: 40,
    writeEndFrame: 50,
    toFrame: 120,
    fontSize: 88,
    box: [80, Math.round(safeBottom * 0.3), width - 80, Math.round(safeBottom * 0.7)],
  });
};

export const Scene: React.FC = () => (
  <PrismStage polarity="obsidian" flareIntensity={0.35} flareTint="sapphire">
    <ApertureIntroOverlay startFrame={1} endFrame={42} teaserLabel="BEYOND LIGHT" />
    <ChromaticSlamTitle startFrame={40} endFrame={85} title="AETHER ONE" />
    <PrismLockupCard startFrame={86} endFrame={120} brandTitle="AETHER ONE" />
  </PrismStage>
);
```
