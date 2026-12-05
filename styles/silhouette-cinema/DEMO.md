# `silhouette-cinema` 示范片档案：《关山尽处的微光》

> 风格：`silhouette-cinema`（光影剪影剧场）｜ 主题：关山守望者：弯刀之役后的余烬 ｜ 时长：`1136` 帧（`37.91s` @ `30fps`）

## 1. 叙事结构与分幕调度

| 幕 | 节拍 | 分幕情绪调色 | 核心镜头与原语组合 |
| --- | --- | --- | --- |
| 序幕 | `B01` | `dusk-amber` | 五层暮色山脊 + `SilhouetteActor`（守望姿）+ `SilhouetteStamp`（「今州关 · 弯刀之役后」）+ 远军长矛剪影与上升余烬 |
| 闪回 | `B02` | `midnight-slate` | `ShutterWindowLight` 冷蓝窗光摇曳 + `SilhouetteActor`（行进姿）+ `SilhouetteQuote`（「十年前那道急令」） |
| 危机 | `B03` | `crisis-crimson` | 绯红山谷火光脉冲 + 58 粒高密度 `EmberField` + `SilhouetteQuote`（「长戟未曾离手」） |
| 交接 | `B04` | `memory-warm` | `MemoryGlowFigure` 暖金记忆故人显影 + 致敬姿态剪影 + `SilhouetteQuote`（「故人在光中回望」） |
| 破晓 | `B05` | `dawn-gold` | 机位全景推拉 + 金边长影收束 + `SilhouetteStamp`（「破晓 · 归途犹在」） |

## 2. 实测交付与 9 项门禁结果（`runs/demo-silhouette-cinema/report.json`）

- **画面规格**：`1920x1080` @ `30fps`，H.264 实测耗时 `40.37 ms/frame`
- **声画与响度**：LUFS `-16.05`，True Peak `-1.98 dBTP`，Foley 命中 `6/6`（`ember_whoosh` / `blade_unsheathe` / `heartbeat_pulse`）
- **可读性门禁**：`6` 个屏上文字块，`violations: []`
- **镜头动态度**：`richness.meanDiff = 13.580`（阈值 `7.0`），`maxConsecLowPairs = 0`
- **连续防死帧（Gate 9）**：`maxDeadRun = 1` 帧，`deadRuns = []`，`blankFlashes = []`
- **确定性核验**：冷/热重放 `3` 帧（`204 / 568 / 931`）全字节一致，`mismatches: []`

## 3. 关联资产

- 主源码：[Film.tsx](../../template/src/demos/silhouette-cinema/Film.tsx)
- 海报：[silhouette-cinema.jpg](../../samples/posters/silhouette-cinema.jpg)
- 示范音频：[silhouette-cinema.mp3](../../template/public/demo-audio/silhouette-cinema.mp3)
