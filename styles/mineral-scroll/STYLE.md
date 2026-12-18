# 青绿重彩绘卷（`mineral-scroll`）

> 所属视觉世界：`eastern`（东方美学与戏影）  
> 默认情绪：`epic`｜ 默认契约：`CLASSIC`（同时完整支持 `visual-only` + `none` 纯视觉电影模式）  
> 适用题材：中国古代神话传说、山海奇观、超级工程跨时代接力、丝路/敦煌/大运河等具高张力动作与大跨度时空转换的史诗叙事。

## 1. 不可替代的签名视觉

- **重彩矿彩绘景（`pigment.ts`）**：以石青 `#158893`、深靛 `#071320`、螺青 `#102B3D` 为骨，辅以焦金 `#EBB969` 勾勒山脊线与干笔皴法岩面，朱砂 `#F2401D` 作为焦点锚点贯穿全片，宣纸珠白 `#FFF0CE` 定稿字幕与题签。
- **动态四层矿彩海浪与 64 阶水面倒影（`water.ts`）**：四层错速多谐波涌浪、珠白卷沫，以及夜景/桥梁镜头下的分条波纹水面倒影。
- **3D 投影三关节振翅飞行与朱砂焦距物（`flight.ts`）**：肩-肘-腕相位滞后振翅、独立羽片与飞舞尾带，配以 `getMythicBirdSockets` 对齐的多面棱切朱砂石作跨切镜视觉锚点。
- **2.05:1 / 2.39:1 宽银幕构图（`aperture.ts`）**：横屏保留电影遮幅张力且不侵占 `safeBottom=910` 字幕安全区；竖屏自动切换全幅纵深俯冲/仰冲轴，绝不压扁画幅。

## 2. 高张力运动与剪辑语言

依托核心层 `core/narrative/dynamics.ts`、`core/narrative/occlusion.ts` 与 `core/perspective.ts`：

- **Beat → Shot → Action 三层编排**：单个旁白段落内允许拆成 2–4 个高密度快速分镜，消除全段匀速交叉淡入带来的"发飘/拖拉"。
- **非对称急加速与冲击脉冲**：使用 `rushCurve` / `snapOutCurve` 聚拢动作能量；撞击首帧以 `evalImpactImpulse` 触发 1.05x 缩放冲击与 3 帧半衰期高频震颤，并配以 1–2 帧 `MineralImpactFrame` 高反差 Notan 闪切。
- **前景掠过与动势擦除**：使用 `evalFlyby` 与 `evalSweepWipe`（浪墙、桥柱擦除）在 1–3 帧峰值遮挡期完成无痕跨时空切镜。
- **高速透视纵深走廊**：`evalDepthTrack` + `projectDepth` + `clipSegmentToDepth` 驱动桥面/通道极速穿行与中心保护边缘径向速度模糊（`applyRadialSpeedBlur`）。
