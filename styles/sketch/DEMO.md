# 线稿图解（Sketch Drafting）— 示范片拆解

> 仅供理解引擎与导演法如何落地。严禁复用本片的剧情、结构、开场、道具摆位或镜头节奏。

示范片：《圆珠笔为什么既不漏墨也不堵墨》（45.95s · `1377` 帧 · `30fps` · `1920×1080`）
源码：`template/src/demos/sketch/Film.tsx`（运行输出：`runs/demo-sketch/sketch/`）

## 故事与结构

全片在双层毫米网格制图纸（`DWG-01` 与 `DWG-02`）上展开、全程不擦除任何已绘墨线：开场抛出「既密封不漏墨、又随时写出墨」的工程矛盾，绘出铜笔座交叉排线剖面（`CrossHatch`）、内部储墨腔与半毫米碳化钨圆珠，配两道 `CalloutLeader` 引线指出「不严就漏墨 / 焊死不出墨」；随后机位推近（`zoom 1.18–1.21`），两根红色 `DimensionLine` 标出 `0.5 mm` 球径与微米缝隙，解释静止时表面张力锁死出口；第三幕镜头微移追踪滚珠旋转十字线与纸面钴蓝出墨轨迹，用 `CircledIndex ①②` 标清「摩擦搓转 → 剪切变稀」两步；第四幕通过 `NotebookPageTurn` 翻入 `DWG-02` 新页展开笔芯尾端通气孔与红色大气压推墨箭头（`CircledIndex ③`）；结尾略微拉远展示坐标边框并用 `DimensionLine` 锁死「静封 · 动流 · 零漏墨」。

## 镜头表（Shots）

| Beat | 帧区间 | 景别与运镜 | 独有动作与画面内容 |
|---|---|---|---|
| B01 | f1–270 | 总览微推（`zoom 0.96 → 1.03`） | 笔尖剖面轮廓与 `CrossHatch` 铜座剖面、`PenText`（带 `PenNib` 随动）写「矛盾：密封 vs 出墨」，两道 `CalloutLeader` 引出问题 |
| B02 | f271–589 | 局部公差推近（`cx 880→900, zoom 1.18→1.21`） | 红色 `DimensionLine` 标出 `0.5 mm` 与「微米间隙」，右侧落笔「表面张力锁死」「高粘不滴漏」 |
| B03 | f590–911 | 横移跟线（`cx 1200→1260, zoom 1.0→0.98`） | 圆珠旋转坐标线配纸面钴蓝墨迹延伸，`CircledIndex ①②` 与 `PenNib` 写下「摩擦搓转滚珠」「剪切变稀涂墨」 |
| B04 | f912–1112 | 翻页切新页（`NotebookPageTurn f898–940`） | 翻至 `DWG-02` 绘出笔芯尾端通道与大气压箭头，`CircledIndex ③`「尾端通气微孔」+ `CalloutLeader`「大气压下推」 |
| B05 | f1113–1377 | 拉远全页收束（`zoom 0.96 → 0.91`） | 蓝色长 `DimensionLine` 统括整支笔管标定「静封 · 动流 · 零漏墨」，底标「七十年顺滑机制」 |

## 声音与拟音

- 配音：MiniMax `Chinese (Mandarin)_Reliable_Executive`，语速约 `6.03 字/s`，14 句共 232 字。
- Foley（`events.json` 共 84 条事件）：笔尖划纸触发密集 `pen_stroke`（按 X 轴声像平移）；尺寸线/编号触发 `click`；B04 翻页触发 `page_turn`。
- 配乐：`knowledge` 情绪，母带 WAV `-2.0 dBTP` 限幅，实测 `-16.04 LUFS`、真峰值 `-1.97 dBTP`。

## 实测指标与校验

- 渲染：`60.0 ms/frame`（原生 1080p 30fps，1377 帧）
- 丰富度：`meanDiff = 7.682`（阈值 `7.0`），最长连续低变化区间 `0s`
- 8 项硬门禁全过（冷/暖双模式 3 帧 SHA-256 一致、13 个文本块 readcheck 全过、无黑屏、无超窗）。
