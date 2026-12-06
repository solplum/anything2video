# anything2video 动效参考调研（v9）

> 目的：调研 GitHub 上成熟的程序化动效库、曲线标准与开源影片引擎，提炼可复用于 `template/src/core/` 共享动效内核（纯函数 `(frame, params)` 确定性求值）与 20 种物理媒介风格的技法。仅学习算法与设计思路，未拷贝非 MIT/Apache 代码。

## 1. 核心参考项目清单

### 1.1 Remotion 官方包（`remotion-dev/remotion`）
- **仓库**：https://github.com/remotion-dev/remotion
- **许可**：Remotion License（参见仓库 `LICENSE.md`；本仓已通过 `package.json` 依赖 `remotion`、`@remotion/motion-blur`、`@remotion/three`）
- **核心技法**：
  - `packages/transitions/src/presentations/`（`blur-slide.tsx`、`iris.tsx`、`slide.tsx`）：转场两端场景在时间窗内必须**重叠**（`epsilon` 防缝隙、圆孔 `iris` 裁切半径插值、方向性滑入+高斯/箱式模糊），绝不先淡出到空白再淡入。
  - `packages/noise/src/index.ts`：基于确定性种子的连续梯度/Simplex 噪声，避免帧间白噪声高频闪烁。
  - `packages/motion-blur/src/CameraMotionBlur.tsx`：多样本快门累积思路；在单帧预算 `<=400ms` 约束下，高速物体改用轻量级速度矢量 `feGaussianBlur`（方向性模糊）替代全屏多样本重绘。
- **落点**：`core/post.tsx`（`WhipPan`、`PushTransition`、`IrisTransition`、`transitionWindow`、`DirectionalBlur`）。

### 1.2 Motion Canvas（`motion-canvas/motion-canvas`）
- **仓库**：https://github.com/motion-canvas/motion-canvas
- **许可**：MIT License
- **核心技法**：
  - `packages/core/src/tweening/timingFunctions.ts`：完整缓动家族与参数化映射（`easeOutBack`、`easeOutExpo`、`easeInOutCubic` 等）。
  - `packages/core/src/tweening/spring.ts`：基于弹簧-阻尼-质量的物理 settle 判据（位移与速度双收敛），天然给出 `settleFrames` 概念。
  - 信号与连续时间轴理念：关键帧之间默认需要速度连续，不能每到一个锚点就把速度归零再重启。
- **落点**：`core/motion.ts`（`SPRING`、`settleFrames`）、`core/camera.ts`（`cameraPath` Hermite + Catmull-Rom 连续过点与 `hold` 停靠）。

### 1.3 Manim（`3b1b/manim` & `ManimCommunity/manim`）
- **仓库**：https://github.com/3b1b/manim / https://github.com/ManimCommunity/manim
- **许可**：MIT License
- **核心技法**：
  - `manim/utils/rate_functions.py`：
    - `running_start(t, pull_factor)`：正式起步前向反方向小幅回拉（**预备动作 Anticipation**）。
    - `rush_into` / `rush_from`：非对称极速加速/减速，适合强节奏切入与退场。
    - `there_and_back` / `wiggle`：纯周期与强调微摆，用于不破坏静态构图的“呼吸/停顿强调”。
  - `manim/animation/composition.py`（`LaggedStart`）：同组元素按固定 `lag_ratio` 逐个错峰启动，避免“整组齐刷刷同时出现”。
- **落点**：`core/motion.ts`（`EASE.anticipate`、`stagger`、`lagged`、`breathe`），服务 `math-field`、`chalkboard`、`sketch-plotter`、`kinetic-type`。

### 1.4 开源 Remotion 动效模板（`lifeprompt-team/remotion-scenes` & `reactvideoeditor/remotion-templates`）
- **仓库**：
  - https://github.com/lifeprompt-team/remotion-scenes （MIT License）
  - https://github.com/reactvideoeditor/remotion-templates （无显式 LICENSE 文件，仅参考动效构想）
- **核心技法**：
  - `remotion-scenes/src/common/easing.ts` & `TextKinetic.tsx`：非对称三次贝塞尔曲线（快进长收尾 `0.16, 1, 0.3, 1`）+ 逐字 `i * 3` 帧 stagger + 落定后带微幅正弦悬浮（Moving Hold）。
  - `remotion-scenes/src/scenes/TransitionAnimations/TransitionZoomBlur.tsx` & `remotion-templates/templates/whip-pan.tsx`：甩镜（Whip Pan）时沿运动方向做瞬间拉伸/模糊，并在中段交叉叠化新旧画面。
- **落点**：`core/motion.ts`（`EASE`、逐字错峰）、`core/post.tsx`（`WhipPan`、`PushTransition`），重点用于 `kinetic-type`、`jojo`、`noir-cinema`。

### 1.5 二阶动力学模型（t3ssel8r Second-Order Dynamics）
- **来源**：t3ssel8r（*Giving Personality to Procedural Animations using Math*）及其解析闭式推导
- **许可**：公共物理数学模型（二阶常微分方程 $k_2 y'' + k_1 y' + y = x + k_3 x'$）
- **核心技法**：用直觉参数 `(f, zeta, r)` 取代难调的 `stiffness/damping/mass`：
  - `f`（自然频率 Hz）：响应速度；
  - `zeta`（阻尼比）：`< 1` 产生弹性过冲，`= 1` 临界阻尼无过冲，`> 1` 厚重慢收；
  - `r`（初速度响应）：`r < 0` 在起步瞬间产生反向预备回拉（如蓄力砸印、落锤）。
  - **重要工程适配**：本仓禁止跨帧可变状态，因此不能用递推积分状态，必须直接求单位阶跃的**解析闭式解 `springStep(sec, {f, zeta, r})`**，保证跳帧与冷热渲染像素 100% 一致。
- **落点**：`core/motion.ts`（`springStep`、`SPRING` 六组预设：`gentle`/`snappy`/`bouncy`/`heavy`/`stamp`/`windup`、`springTo`）、`core/camera.ts`（`hold` 关键帧的 `settle` 阻尼回弹）。

### 1.6 Material Design 3 运动曲线规范 & Framer Motion / React Spring / Anime.js
- **来源**：
  - Material Design 3 Motion Tokens（Apache-2.0 文档规范）：`emphasizedDecelerate = cubic-bezier(0.05, 0.7, 0.1, 1)`、`emphasizedAccelerate = cubic-bezier(0.3, 0, 0.8, 0.15)`、`standard = (0.2, 0, 0, 1)`
  - https://github.com/motiondivision/motion （MIT License）：视觉时长 + 弹跳映射思维
  - https://github.com/pmndrs/react-spring （MIT License）：物理质量感预设分级
  - https://github.com/juliangarnier/anime （MIT License）：`stagger` 的 `start / center / end / edges` 多原点扩散队列
- **核心技法**：入场与出场必须**非对称**——入场快入长减速（`emphasizedDecel`），出场加速抽离且时长约为入场的 `0.6x`（`emphasizedAccel`）；群组排版按中心/边缘/随机种子扩散错峰。
- **落点**：`core/motion.ts`（`cubicBezier`、`EASE`、`stagger`）。

### 1.7 手绘抖动与压感笔触（`tomcreighton/boil` & `steveruizok/perfect-freehand`）
- **仓库**：
  - https://github.com/tomcreighton/boil （无显式 LICENSE 文件，仅借鉴原理）
  - https://github.com/steveruizok/perfect-freehand （MIT License，本仓已有依赖）
- **核心技法**：
  - `boil`：在 8–12fps 离散步进下切换 `feTurbulence` 随机种子驱动 `feDisplacementMap`，产生手绘赛璐璐线条“沸腾（Line Boil）”生命力，而相机本身仍保持 30fps 平滑。
  - `perfect-freehand`：基于速度与自定义压感曲线输出变宽墨迹多边形，模拟毛笔顿挫提按与飞白。
- **落点**：`core/motion.ts`（`boil`）与 `cel-cartoon`、`jojo`、`guofeng`、`chalkboard`。

---

## 2. 调研 → 内核原语 → 适用风格映射表

| 参考来源 | 提炼技法 | 内核原语（`core/`） | 主要应用风格 |
|---|---|---|---|
| t3ssel8r 二阶动力学 + Motion Canvas | 解析闭式过冲与负响应预备 | `springStep`, `SPRING`, `springTo`, `settleFrames` | 全部 20 风格（印章、落字、弹窗、机械回弹） |
| Material 3 + Remotion Scenes | 非对称减速入场 / 加速快退 | `cubicBezier`, `EASE.*`, `tween` | 全部 20 风格（取代裸 `seg()`） |
| Manim + Anime.js | 预备回拉与多原点队列错峰 | `EASE.anticipate`, `stagger`, `lagged` | `kinetic-type`, `math-field`, `jojo`, `paper-collage`, `war-chronicle` |
| Motion Canvas + Hermite 样条 | 过点不停顿连续运镜 + 停靠回弹 | `cameraPath`, `cameraPathVelocity`, `handheld` | 12+ 使用相机的风格（`chalkboard`, `archival-parallax`, `diorama`, `war-chronicle` 等） |
| Remotion Noise + boil | 时间连续梯度噪声 & 12fps 线沸 | `noise1`, `fbm1`, `drift`, `breathe`, `boil` | 全风格呼吸微动（消灭死帧）、`cel-cartoon`, `jojo`, `shadow-puppet` |
| 传统动画 Follow-through | 纯函数 FIR 阻尼滞后卷积 | `followThrough`, `velocity` | `shadow-puppet`（杆/袖滞后）、`cel-cartoon`、`paper-collage` |
| Remotion Transitions / Motion Blur | 速度矢量方向模糊 + 无空帧转场 | `blurFromVelocity`, `DirectionalBlur`, `WhipPan`, `PushTransition`, `IrisTransition`, `FilmGrain`, `CrtFilter` | `noir-cinema`, `jojo`, `kinetic-type`, `glass-product`（Terminal 皮肤） |
| perfect-freehand | 压感顿挫与变宽笔触 | 样式层集成 `getStroke` | `guofeng`、`chalkboard` |
| 漫剧运动学与多机位语法（Story Kinetics） | 关节步行/眨眼落笔翻页、五段式交手短顿帧与物理断链、远中特切镜与受击震屏 | `evaluateShotTrack`, `svgCameraTransform`, `evalWalkCycle`, `evalDramaPose`, `evalWritingMotion`, `evalPageFlip`, `evalStrikeAction`, `evalClashReaction`, `evalSeverableChain` | 6 种故事漫剧风格（`silhouette-cinema`, `storybook-life`, `diorama`, `popup-book`, `pixel-rpg`, `sci-fi-chronicle`） |
| `xikhar/papercraft`（MIT） | 程序化卡纸纤维、阴影漏色与折痕弹起结构 | `template/src/styles/popup-book/`（`PopUpBookStage`, `PopUpFoldedPavilion`, `PopUpSlottedCross` 等） | `popup-book` |
