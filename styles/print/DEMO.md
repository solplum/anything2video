# 印刷质感（Swiss Print & Broadsheet）— 示范片拆解

> 仅供理解引擎与导演法如何落地。严禁复用本片的剧情、结构、开场、道具摆位或镜头节奏。

示范片：《为什么报纸照片放大后全是一颗颗小圆点》（47.91s · `1436` 帧 · `30fps` · `1920×1080`）
源码：`template/src/demos/print/Film.tsx`（运行输出：`runs/demo-print/print/`）

## 故事与结构

在一张三栏整版新闻纸（`3400×2100`）上全程以 `FONT_SERIF` 与深绯红配墨黑推演：头版横幅由 `PressRollerPrint` 压印滚筒压出大标题「照片放大为何全是小圆点」，第一栏点破传统油墨「非黑即白」并借 `RegistrationSnap` 双版错位归零聚焦、加盖红印「无灰度」；第二幕镜头垂直潜入左栏，用 `HalftoneGrow` 从针点长大成左疏右密灰阶点阵与双线引语「以点径大小模拟连续灰阶」；第三幕横跨栏线跳入中栏，展示网点立体球面光影与「四色错角套印」咬合；第四幕跳入右栏滑入带锯齿切边的 `ClippingCutout` 剪报，点明新闻纸纤维粗大故网距疏宽；尾幕大幅拉远俯瞰三栏整版，下部跨栏滚筒压印「半色调以点拟灰」并盖下 `EditorialStamp`「印证成立」。

## 镜头表（Shots）

| Beat | 帧区间 | 景别与运镜 | 独有动作与画面内容 |
|---|---|---|---|
| B01 | f1–397 | 头版俯瞰→左栏聚焦（`cx 1120→680, zoom 0.78→1.04`） | `PressRollerPrint` 纵向滚印通栏大标题，左栏 `RegistrationSnap` 对齐「非黑即白」并加盖 `EditorialStamp`「无灰度」 |
| B02 | f398–639 | 左栏下潜（`cy 520→1220, zoom 1.04→1.08`） | `HalftoneGrow` 水平渐变点阵生长（`18×8`），配 `PullQuoteBox`「以点径大小 / 模拟连续灰阶」 |
| B03 | f640–954 | 跨栏跳入中栏（`cx 640→1705, cy 840→860`） | `HalftoneGrow` 立体球体网点与 `RegistrationSnap` 咬合定格「四色错角套印」 |
| B04 | f955–1174 | 跨栏跳入右栏（`cx 1705→2830, cy 760→780`） | `ClippingCutout` 锯齿剪报滑落呈现「新闻纸粗糙网距」粗大点阵与「网点不宜太密」 |
| B05 | f1175–1436 | 整版大拉远（`cx 1700, cy 960→980, zoom 0.56→0.54`） | 跨栏 `PressRollerPrint` 印出「半色调以点拟灰」，右落 `EditorialStamp`「印证成立」 |

## 声音与拟音

- 配音：MiniMax `Chinese (Mandarin)_Reliable_Executive`，语速约 `6.30 字/s`，14 句共 251 字。
- Foley（`events.json` 共 11 条事件）：`PressRollerPrint` 触发连续滚筒 `roll`；`RegistrationSnap` 归零瞬间与文字落地触发 `click`；B04 剪报滑入触发 `paper_tear`；B01 与 B05 印章触发 `stamp`。
- 配乐：`knowledge` 情绪，母带 WAV `-2.0 dBTP` 限幅，实测 `-16.11 LUFS`、真峰值 `-1.96 dBTP`。

## 实测指标与校验

- 渲染：`46.4 ms/frame`（原生 1080p 30fps，1436 帧）
- 丰富度：`meanDiff = 18.574`（阈值 `7.0`），最长连续低变化区间 `0s`
- 8 项硬门禁全过（冷/暖双模式 3 帧 SHA-256 一致、9 个文本块 readcheck 全过、无黑屏、无超窗）。
