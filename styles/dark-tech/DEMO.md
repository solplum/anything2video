# 暗色科技（Dark Tech Keynote）— 示范片拆解

> 仅供理解引擎与导演法如何落地。严禁复用本片的剧情、结构、开场、道具摆位或镜头节奏。

示范片：《GPS 定位为什么必须算上相对论》（46.89s · `1405` 帧 · `30fps` · `1920×1080`）
源码：`template/src/demos/dark-tech/Film.tsx`（运行输出：`runs/demo-dark-tech/dark-tech/`）

## 故事与结构

全片部署在 `7200×3200` 的黑曜石虚拟光学舞台，分五大独立空间区以物理对冲解谜推进：开场（B01）于左区点亮 `+38 μs` 轨道环并随粒子聚拢给出「高空偏出十余公里」的紧迫悬念；随即以 `BlurPushTransition` 虚化推进穿过中区（B02），`WireframeToSolid` 将精密卫星骨架通电成型，按 `mark('七微秒')` 落定狭义相对论 `-7 μs/天`；第三幕（B03）镜头垂直下切并使用 `FocusRack` 切换景深平面，将轨道虚化退后、对焦高空重力梯度线与 `+45 μs/天`；第四幕（B04）跃入右区上演正负两条 `GlowDataLine` 合并成 `+38 μs → 11.4 km/天` 误差曲线；尾幕（B05）下切锁定四星靶心，以 `LightSweepReveal` 揭晓出厂晶体振荡器预调频（`10.229999995 MHz`）完成精准定位闭环。

## 镜头表（Shots）

| Beat | 帧区间 | 景别与运镜 | 独有动作与画面内容 |
|---|---|---|---|
| B01 | f1–269 | 左区环景微推（`cx 1000, zoom 0.96→1.05`） | `ParticleAssemble` 28 点收敛轨道环、`TelemetryCounter` 跳锁 `+38 μs`，`LightSweepReveal` 抹亮高空偏差主标题 |
| B02 | f270–517 | `BlurPushTransition` 推进切入中区（`cx 3600, zoom 1.0→1.07`） | `WireframeToSolid` 绘卫星骨架并通电成暗蓝实体，`CalloutTag`「3.87 km/s 绕地飞驰」，落定 `-7 μs/天` |
| B03 | f518–789 | 垂直纵移入引力井（`cx 3600, cy 2200, zoom 1.02→1.07`） | `FocusRack` 前后两层对称切换景深，琥珀 `GlowDataLine` 沿引力梯度攀升并锁定 `+45 μs/天` |
| B04 | f790–1076 | 跃至右区数据场（`cx 6200, cy 500, zoom 0.98→1.03`） | 青/琥珀正负双 `GlowDataLine` 对冲合并成净偏移面积线，读数按 `mark('十一公里')` 锁死 `11.4 km/天` |
| B05 | f1077–1405 | 下移靶心合焦微退（`cx 6200, cy 2200, zoom 1.0→0.94`） | 四星 `ParticleAssemble` + 六边形 `WireframeToSolid`、`LightSweepReveal` 亮出调频结语 |

## 声音与拟音

- 配音：MiniMax `Chinese (Mandarin)_Reliable_Executive`，语速约 `6.37 字/s`，15 句共 244 字。
- Foley（`events.json` 共 17 条事件）：光扫与主题词触发 `data_pulse`；大读数锁帧与实体成型触发 `hit`；`BlurPushTransition` 推进与跨区横移配 `whoosh`。
- 配乐：`tech` 情绪，母带 WAV `-2.0 dBTP` 限幅，实测成品 `-16.05 LUFS`、真峰值 `-1.97 dBTP`。

## 实测指标与校验

- 渲染：`35.4 ms/frame`（原生 1080p 30fps，1405 帧）
- 丰富度：`meanDiff = 7.543`（阈值 `7.0`），最长连续低变化区间 `2.5s`（`< 5.0s`）
- 8 项硬门禁全过（冷/暖双模式 3 帧 SHA-256 一致、12 个文本块 readcheck 全过、无黑屏、无超窗）。
