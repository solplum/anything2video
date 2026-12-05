# `sci-fi-chronicle` 示范片档案：《这一箭人类等了五十五年》

> 风格：`sci-fi-chronicle`（星海文明推演）｜ 主题：星海反击战：地球文明百年推演 ｜ 时长：`1220` 帧（`40.73s` @ `30fps`）

## 1. 叙事结构与分幕调度

| 幕 | 节拍 | 分幕情绪调色 | 核心镜头与原语组合 |
| --- | --- | --- | --- |
| 遭遇 | `B01` | `deep-space` | 地球与吞食者母舰双球体对峙 + `TargetingReticle` 锁定环 + `SciFiVersusHUD`（`0.74 vs 1.60`）+ `SciFiChapterHeader` |
| 危机 | `B02` | `crisis-crimson` | `TacticalShockMap` 156 根海岸虹吸管态势图与红色扫描带 + `SciFiBriefing` 顶部战术条 |
| 蓝图 | `B03` | `blueprint-navy` | `EngineeringBlueprint` 深蓝戴森反射镜矩阵图纸 + 扫描光束 + 全息星环旋转推演 |
| 反击 | `B04` | `deep-space` | `CelestialOrb('dyson-sun')` 日冕激光直击 + `FleetArcSwarm` 20 艘金色 S 形三角舰队 + `SciFiVersusHUD` 反超至 `1.72` + `MilestoneCard` |
| 新纪元 | `B05` | `dawn-gold` | 重归蔚蓝的地球球体与护卫舰队环绕，收束「这一箭准备了五十五年」 |

## 2. 实测交付与 9 项门禁结果（`runs/demo-sci-fi-chronicle/report.json`）

- **画面规格**：`1920x1080` @ `30fps`，H.264 实测耗时 `33.58 ms/frame`
- **声画与响度**：LUFS `-16.06`，True Peak `-1.95 dBTP`，Foley 命中 `7/7`（`radar_ping` / `warp_hum` / `shield_impact`）
- **可读性门禁**：`11` 个屏上文字块，`violations: []`
- **镜头动态度**：`richness.meanDiff = 15.179`（阈值 `7.0`），`maxConsecLowPairs = 0`
- **连续防死帧（Gate 9）**：`maxDeadRun = 25` 帧（`< 36`），`deadRuns = []`，`blankFlashes = []`
- **确定性核验**：冷/热重放 `3` 帧（`219 / 610 / 1000`）全字节一致，`mismatches: []`

## 3. 关联资产

- 主源码：[Film.tsx](../../template/src/demos/sci-fi-chronicle/Film.tsx)
- 海报：[sci-fi-chronicle.jpg](../../samples/posters/sci-fi-chronicle.jpg)
- 示范音频：[sci-fi-chronicle.mp3](../../template/public/demo-audio/sci-fi-chronicle.mp3)
