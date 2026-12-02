# 扁平图形（Flat Editorial Vector）— 示范片拆解

> 仅供理解引擎与导演法如何落地。严禁复用本片的剧情、结构、开场、道具摆位或镜头节奏。

示范片：《自行车为什么骑起来不会倒》（49.09s · `1471` 帧 · `30fps` · `1920×1080`）
源码：`template/src/demos/flat/Film.tsx`（运行输出：`runs/demo-flat/flat/`）

## 故事与结构

全片在 `12800×1400` 暖象牙长卷里沿 5 座独立空间展台水平行进：开场（B01）两侧同时以 `SquashPop` 弹入珊瑚红静态正面倾倒单车与钴蓝滚行单车，推翻「陀螺效应硬撑」直觉；随即由钴蓝/琥珀斜块 `SplitWipeTransition` 扫切进入第二幕（B02），左展逆向抵消角动量的飞轮实验车，右立 `GrowingBarChart` 以同等「可自扶正」满格对比静止无轮与抵消飞轮实验；第三幕（B03）以 `ScaleDiveLayer` 放大钻入前叉几何，`ShapeMorph` 把垂直转轴柱体变形为前倾倾角并由地面对齐刻度亮出「拖曳距」读数；第四幕（B04）再经珊瑚斜块擦屏引入扫帚倒立摆比喻与 `GrowingRingChart`「瞬时回正」圆环；尾幕（B05）滑向终点以 `ShapeMorph` 把支点三角形变形为平滑滚动圆环，揭示前轮总追着倾倒方向自稳。

## 镜头表（Shots）

| Beat | 帧区间 | 景别与运镜 | 独有动作与画面内容 |
|---|---|---|---|
| B01 | f1–361 | 首幕推入微收（`cx 1000, zoom 0.96→1.02`） | 正视倾倒与前行对照：`SquashPop` 对比「松手就拍倒」与「跑起来笔直不倒」，底条亮出「非陀螺死撑」 |
| B02 | f362–639 | `SplitWipeTransition` 擦切中区（`cx 3600`） | 飞轮抵消试验单车配 `GrowingBarChart`（双柱均标「可自扶正」） |
| B03 | f640–953 | `ScaleDiveLayer` 尺度钻入车头（`cx 6200, zoom 0.98→1.05`） | `ShapeMorph` 垂直叉柱变前倾角，地面线对齐标定「拖曳距 · 接地点落在转轴后方」 |
| B04 | f954–1155 | `SplitWipeTransition` 擦切第四区（`cx 8800`） | 倒立摆手掌滑移回正示范配薄荷绿 `GrowingRingChart`「瞬时回正」 |
| B05 | f1156–1471 | 长卷终点滑行微拉（`cx 11400, zoom 1.0→0.93`） | `ShapeMorph` 支点三角形融成平衡轮环，定格「前轮总在追着你倒的方向跑」 |

## 声音与拟音

- 配音：MiniMax `Chinese (Mandarin)_Reliable_Executive`，语速约 `6.18 字/s`，14 句共 253 字。
- Foley（`events.json` 共 16 条事件）：几何体弹入绑定清脆 `pop`；`SplitWipeTransition` 绑定 `swipe`；`ScaleDiveLayer` 尺度切换绑定 `whoosh`；数据柱与文字锁位绑定 `click` / `tick`。
- 配乐：`upbeat` 情绪，母带 WAV `-2.0 dBTP` 限幅，实测成品 `-16.02 LUFS`、真峰值 `-1.95 dBTP`。

## 实测指标与校验

- 渲染：`26.7 ms/frame`（原生 1080p 30fps，1471 帧）
- 丰富度：`meanDiff = 7.533`（阈值 `7.0`），最长连续低变化区间 `2.5s`（`<= 5s` 阈值）
- 8 项硬门禁全过（冷/暖双模式 3 帧 SHA-256 一致、12 个文本块 readcheck 全过、无黑屏、无超窗）。
