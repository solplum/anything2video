# 大字排版（Kinetic Type）— 示范片拆解

> 仅供理解引擎与导演法如何落地。严禁复用本片的剧情、结构、开场、配色轮换或镜头节奏。

示范片：《一秒钟有多长》（45.76s · `1371` 帧 · `30fps` · `1920×1080`）
源码：`template/src/demos/kinetic-type/Film.tsx`（运行输出：`runs/demo-kinetic-type/kinetic-type/`）

## 故事与结构

全片围绕「一秒钟从地球自转变成原子振动」的尺度重建展开，严守米白 `#f5f0e6`、墨黑 `#141414`、朱红 `#d93829` 三色纯平与零边框卡片原则。开场米白底按音节砸出「一秒钟」对比「400 年」；B02 硬切至墨黑底，`BeatCounter` 在旁白说到「八万六千四百」时锁定 `86,400 份`，再堆叠「地球在减速」揭示误差；B03 用朱红实色带推屏，随后通过 `CounterAperture` 穿过巨型 `O` 字内孔无缝进入原子尺度；B04 在米白底以等宽巨字滚动并于旁白落定 `9,192,631,770`；B05 切回墨黑底把「一秒」拆开嵌入 `ms · µs · ns` 对比导航校准；B06 色带翻回米白底，以「1s」配「原子的心跳 · 分毫不差」收尾呼应。

## 镜头表（Shots）

| Beat | 帧区间 | 底色极性与转场 | 独有动作与画面内容 |
|---|---|---|---|
| B01 | f1–190 | 米白底 → 硬切 | `SyllableSlam`「一/秒/钟」（290px），退场后接 `ScaleLadder`「400 年」 |
| B02 | f191–485 | 墨黑底 → 色带推屏 | `BeatCounter` 滚动锁死 `86,400 份`，`WordSplitStack(stack)` 演出地球减速偏差 |
| B03 | f486–673 | 朱红底（`BandWipe`）→ 穿孔翻转 | `ScaleLadder`「钻进原子」，`CounterAperture` 穿过 `O` 内孔对数缩放进米白底 |
| B04 | f674–958 | 米白底 → 色带推屏 | `ScaleLadder`「Cs-133」，`BeatCounter` 在说出时定格 `9,192,631,770` |
| B05 | f959–1182 | 墨黑底（`BandWipe`）→ 色带推屏 | `WordSplitStack(split)`「一」与「秒」裂开露出 `ms · µs · ns`，接「每毫秒」 |
| B06 | f1183–1371 | 米白底（`BandWipe`）定格 | `SyllableSlam` 巨字「1s」（340px）与底行「原子的心跳 · 分毫不差」收束 |

## 声音与拟音

- 配音：MiniMax `Chinese (Mandarin)_Reliable_Executive`，语速 `1.15`，共 14 句、230 字。
- Foley（`events.json` 共 18 条事件）：每次主字入场与数字锁定配 `slam`，次要拆字与校准配 `click`/`tick`，三次整屏极性翻转配 `band_wipe`，`O` 穿孔缩放配长 `whoosh`。
- 配乐：`upbeat` 情绪（`tapis-615.mp3`），`-19dB` 侧链闪避，母带 WAV `-2.0 dBTP` 限幅，实测 `-16.07 LUFS`、真峰值 `-1.96 dBTP`。

## 实测指标与校验

- 渲染：`25.2 ms/frame`（原生 1080p 30fps，1371 帧）
- 丰富度：`meanDiff = 55.934`（阈值 `7.0`），最长低变化区间 `2.5s`（`< 5.0s`）
- 8 项硬门禁全过（冷/暖双模式 3 帧 SHA-256 一致、11 个文本块 readcheck 全过、零超窗）。
