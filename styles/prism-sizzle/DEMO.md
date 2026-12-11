# `prism-sizzle` 示范片：`AETHER ONE · 光速引擎发布片`

- **片长与帧率**：24.0 秒（720 帧 @ 30 fps）
- **默认契约**：`subtitleMode: "none"`、`narrationMode: "visual-only"`、`defaultMusicMode: "beat-segments"`
- **源码入口**：`template/src/demos/prism-sizzle/Film.tsx`、`template/src/demos/prism-sizzle/entry.tsx`
- **示范配乐**：`template/public/demo-audio/prism-sizzle.mp3`

## 六段分幕节奏

| Beat | 帧区间 | 核心技法与画面 |
| :--- | :--- | :--- |
| `B01` | `1..110` | 8 叶机械光圈两段开启（`irisBladeTransforms` + `springImpulse`）+ 蓝宝石光丝 → `shutterSamples` 快门残影与 RGB 色散砸入 `AETHER ONE` |
| `B02` | `111..245` | 三栏动态手风琴分屏（`splitPaneRects`）：酸橙 `10.4×` 滚动 KPI、曜石多边形棱镜形变晶核（`morphRing`）、粉笔白 `0.4ms` 遥测开关 |
| `B03` | `246..385` | `bentoLayoutInterpolate` 平滑展开为 4 格产品规格矩阵，配合 `hitstopWarp` 顿帧与 `shockwaveRing` 冲击波 |
| `B04` | `386..495` | 居中圆环准星锁定四连极性快切（`VELOCITY` → `PRECISION` → `0.4ms` → `AETHER`）与 `velocityStretch` 速度拉伸 |
| `B05` | `496..605` | 新旧架构双栏对照（`1.0× LEGACY` vs `10.4× AETHER N1`） |
| `B06` | `606..720` | Ma 骤停切入纯净曜石黑舞台，棱镜香槟金地平线展开托出 `AETHER ONE` 与 `光速重构每一帧创作` |
