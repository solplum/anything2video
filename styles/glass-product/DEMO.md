# 产品实演（Glass Product）— 示范片拆解

> 仅供理解引擎与导演法如何落地。严禁复用本片的剧情、结构、开场、道具摆位或镜头节奏。

示范片：《网址回车后的100毫秒》（54.00s · `1620` 帧 · `30fps` · `1920×1080`）
源码：`template/src/demos/glass-product/Film.tsx`（运行输出：`runs/demo-glass-product/glass-product/`）

## 故事与结构

全片在带透视地平网格与冰蓝/靛青空间背光的 `GlassSpaceStage` 中，沿浏览器输入网址后的 100 毫秒慢放主线，用悬浮磨砂窗口、着色代码流、指针聚光灯与正交光包贯通五段链路：

1. **B01（回车起跑与百毫秒慢放）**：顶部常驻五段式毫秒进度轨；左上 `Browser · Omnibox` 在「敲下回车」瞬间点亮冰蓝边框并启动 0–100 ms 四阶段慢放条，左下 `CodeStreamWindow` 逐行敲入导航与追踪指令，光包沿 `DataflowBeam` 飞入右侧骨架视口 `ProductMediaFrame`。
2. **B02（缓存命中探测与域名解析）**：左窗敲入域名与缓存查询代码，中上 `Browser Cache` 逐行扫描后亮出 `MISS`，光包转入中下 `DNS Resolver` 依次点亮 Root → `.dev` → Authoritative 三跳，最终在右窗锁定目标 IP `93.184.216.34`。
3. **B03（复用快车道 vs TCP/TLS 握手）**：上方横幅窗口先演练 `KEEP-ALIVE POOL` 0-RTT 直接发包；下方三窗展开新建连接慢路径——左窗敲入 `tcp.connect(443)` / `tls.handshake(1.3)` / `http.get("/app")`，中窗逐级走通 `SYN → SYN-ACK → TLS 1.3 KEY` 并锁上加密通道，右窗收到 `HTTP/2 200 OK` 与首批 `14 KB` 字节块。
4. **B04（流式解析、布局与延迟图片回填）**：左窗流式敲入 HTML/CSS 与合成指令，中窗 `Render Pipeline` 三层同步演进（DOM 树生长 → CSSOM/Layout 尺寸与预留图片槽 → GPU 图层合成），右窗 `Live Browser Paint` 先点亮首屏文字与指标像素，随后异步下载的 `HERO.WEBP` 顺着预留槽无偏移回填，底栏点亮「图片延迟回填」。
5. **B05（冷启动 vs 复用热启动对照）**：左右两座同构瀑布图窗口同步运行 0–100 ms 进度指针——左侧首次访问走满 DNS + TCP/TLS + 解析 + 绘制共 `100ms`；右侧二次访问通过 `CACHED 0ms` 与 `REUSED 0ms` 省下前两段等待，仅用 `38ms` 率先点亮「首屏先亮起」。

## 镜头表（Shots）

| Beat | 帧区间 | 景别与运镜（`GlassSpaceStage`） | 独有动作与画面内容 |
|---|---|---|---|
| B01 | f1–318 | 空间广景轻推 + 微俯仰（`zoom 0.96→1.01, pitch ±2.2°`） | `CursorSpotlight` 点击回车、100ms 四段进度条、`CodeStreamWindow` 敲入导航追踪、双 `DataflowBeam` 驱动骨架视口 |
| B02 | f319–550 | 三列解析拓扑推进（`zoom 0.96→1.01`） | 缓存行扫描 `MISS`、三跳 DNS 递归点亮、三条 `DataflowBeam` 汇聚右窗并锁出 `93.184.216.34` |
| B03 | f551–863 | 上快轨下三窗总览推入（`zoom 0.96→1.01`） | 顶部连接池绿青快包直通、底部 TCP/TLS 1.3 三阶段进度条与 `LOCKED` 状态、首批 `14 KB` 十六进制字节流 |
| B04 | f864–1284 | 四级渲染管线平移追踪（`cx 952→968→960`） | 流式 HTML/CSS 代码发包驱动 DOM 树、Layout 预留框与 GPU 图层合流，右窗首屏先亮后无抖动回填异步大图 |
| B05 | f1285–1620 | 双窗瀑布对称拉远收束（`zoom 1.01→0.97`） | 左右同构窗口同步推进对比「首次访问 100ms」与「复用访问 38ms」，右侧率先触发「首屏先亮起」 |

## 声音与拟音

- 配音：MiniMax 中文旁白，15 句共 `1620` 帧（54.00s）。
- 配乐：`tech` 情绪（`staring-at-the-night-sky-168.mp3`，117.45 BPM）。
- Foley（清单共 `34` 条事件，全部为空间界面拟音）：
  - `cursor_click`（14 条）：`CursorSpotlight` 关键点击落点与波纹起点同步；
  - `code_type`（10 条）：`CodeStreamWindow` 每行代码首字敲入触发；
  - `ui_whoosh`（5 条）：各幕玻璃工作区窗口由远到近推入；
  - `glass_tap`（5 条）：关键窗口落位、首批字节抵达与首屏点亮清脆敲击。

## 静态校验状态

- TypeScript 类型检查通过（`tsc --noEmit` 退出 0），全片纯 `frame` 确定性求值，无任何黑屏风险帧。
- 清单核验：`15` 组登记文字块全部通过 `checkReadability`（`fontSize >= 44`，框体全落在 `[20, 20, 1900, 890]`，可见持留均高于 `max(1.85s, CJK/4.5 + other/15 + 1.05s)`）；`34` 条事件通过 `validateEvents`；源码卫生扫描 `0` 违例；5 个 Beat 首/中/末共 15 帧服务端渲染校验全通过。

## 实测指标与校验

`runs/demo-glass-product/glass-product/report.json` 记录了本片的 8 项门禁通过结果。

| 指标 | 实测值 |
|---|---|
| 成片 | H.264 · 1920×1080 · 30 fps · 54.059 秒（时间轴 54.000 秒） |
| 响度与真峰值 | AAC · -16.03 LUFS · -1.95 dBTP |
| 静音与黑屏 | 0 项静音违例 · 0 项黑屏违例 |
| 可读性 | 15 个文字块 · 0 项违例 |
| 画面丰富度 | meanDiff 11.424 · 22 张取样 · 最长近静止段 0 秒 |
| 冷暖帧一致性 | 物理帧 291、810、1328 · 0 处差异 |
| Foley | 清单 34 条 · 混音 34 条 |
| 渲染耗时 | 92.39 秒 · 57.03 ms/帧 |
