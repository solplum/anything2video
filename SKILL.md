---
name: anything2video
description: Turn any topic, story, or source material into a bespoke, medium-authentic 16:9 or 9:16 30fps MP4 via agent-authored Remotion code (`scripts/a2v.mjs`).
metadata:
  version: "9.1.0"
  author: "solplum"
  category: video-generation
---

# anything2video

入口：`/anything2video <主题> [风格] [内容] [音乐: auto|beat-segments|none|<文件>]`

## 最高优先级原则（新风格拓展 & 老风格优化通用）

1. **最终成片效果第一**：视觉质感、光影材质、构图、镜头节奏、动效物理与听觉观感是唯一首要目标。禁止为了迎合阈值/门禁而阉割画面表现力，禁止用“门禁全绿”替代肉眼成片验收；若某条规则压制创意表现，优先调整规则或降级为非阻塞参考，绝不向低级指标妥协。
2. **性能优化第二**：仅在最终成片效果达标的前提下，再优化渲染速度、绘制开销与增量复用；性能优化不得降低成片质感，耗时超预算仅记录告警（`speedWarning`）、不丢弃已渲染成片。
3. **安全、契约与门禁第三**：门禁只守住“不坏片、不崩盘、音画同步、确定性不闪烁、契约可解析”的底线；丰富度、动效活跃度、静音/黑场、渲染耗时等启发式指标默认作为非阻塞参考（`advisories` / `warnings`），仅在显式加 `--strict` 时作为硬拦截。

## 权威来源（按需读取）

- 仓库不变量与校验命令：[AGENTS.md](AGENTS.md)
- 机器可读契约、脚本 v3、拟音、风格契约与启发式参考阈值：`node scripts/a2v.mjs schema [script|contracts|foley|styles|aspect|readability|motion]`
- 风格目录与默认参数：[styles/catalog.json](styles/catalog.json)
- 各风格视觉原语与示范片源码：`template/src/styles/<id>/index.ts`、`template/src/demos/<id>/Film.tsx`

## 标准制作流

1. 选角与初始化（省略 `--style` 或传 `auto` 自动选角）：
   `node scripts/a2v.mjs cast --topic "<主题>"` → `node scripts/a2v.mjs init --topic "<主题>" [--style <id>] [--aspect 16:9|9:16] [--duration short|standard|long] [--tts auto|none|...] [--subtitle-mode band|none] [--music auto|beat-segments|none|<文件>]`
   诡异怪谈、玄幻异象或巨物尺度反转可选 [粒子显影](styles/particle-echo/STYLE.md)（`particle-echo`）。4.5 到 20 秒的纯视觉作品可显式指定 `--duration short`，仅支持 `visual-only`。默认 `standard` 保持原时长限制。
2. 收集素材（`ingest` / `research`），撰写 `treatment.md` 与 `script.json`，执行 `node scripts/a2v.mjs check-script --film <runDir>`。
3. 生成时间轴与音频（`voice`），按 `a2v schema` 与目标风格原语编写 `Film.tsx`，执行 `node scripts/a2v.mjs lint --film <runDir> [--motion] [--strict]` 预检，再运行 `render`（需先审分镜时先走 `storyboard`。有段内切镜时在 `buildManifest` 用 `manifest.shotStarts(...plan.shots.map(shot => shot.fromFrame))` 登记各镜头首帧，从 1 开始。这里调用 `getMatchCutBoundaries` 会自动登记快切），并用 `node scripts/a2v.mjs check --film <runDir> [--strict]` 完成底线校验后，**必须通过 `stills` / `contact.jpg` / `poster.jpg` 或实片播放做肉眼效果验收**（以最终成片观感为准）。

## 渲染性能与双画幅（16:9 / 9:16）准则

- **单次打包与按需汉字**：渲染与静帧流程复用单一 Webpack bundle 和共享浏览器实例，仅暂存脚本与清单实际绘制的汉字子集，避免无谓的资产复制与冷启动开销。
- **零画质损耗优化**：大画布 SVG 优先按视口尺寸裁剪折线/图元并使用独立 `<g opacity>`，避免超大 `<feGaussianBlur>`、非必要 `mixBlendMode` 与全屏 `willReadFrequently`；同时避免在旋转/斜切卡片上叠加 `overflow: 'hidden'` 包裹 `clipPath: polygon(...)` 与 `radial-gradient` 网点（会触发 ANGLE/`swangle` 下 Skia Ganesh 瓦片损坏）；3D/`swangle` 场景下全屏暗角优先使用 `inset box-shadow` 替代 CSS/SVG `radial-gradient`（避免顺序暖帧瓦片回绕），Three.js `<group>` 节点优先通过 `visible` / `scale={0}` 保持常驻挂载而非条件返回 `null`（确保透明子节点绘制顺序确定）；所有 WebGL/Canvas 纹理与路径按输入缓存并复用。
- **双画幅原生构图**：`Film.tsx` 根容器使用 `useFilm()` 返回的 `width` / `height`；`9:16` 竖屏需按 `safeBottom` 调整镜头缩放与垂直中心，并在 `buildManifest` 中传入真实视口尺寸（`screenWidth` / `screenHeight` 或等效舞台变换），确保文字可读性与构图居中不裁切。
