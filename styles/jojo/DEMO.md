# 硬派漫画（Jojo）— 示范片拆解

> 仅供理解引擎与导演法如何落地。严禁复用本片的剧情、结构、开场、道具摆位或镜头节奏。

示范片：《背叛才是必胜解？》（49.13s · `1474` 帧 · `30fps` · `1920×1080`）
源码：`template/src/demos/jojo/Film.tsx`（运行输出：`runs/demo-jojo/jojo/`）

## 故事与结构

全片将经典「囚徒困境与纳什均衡」拍成一场五幕硬派心理漫画对决，通过高饱和冲突换色（`clash` 皇家紫 / `electric` 钴蓝 / `vendetta` 绯红）与斜刃撕格层层推进：开场（B01）在集中线与漂浮「ゴ」气场中让两名审讯剪影隔着一盏孤灯与空金属椅对峙，在「分开审问」一拍由 `DiagonalPanelTear` 劈入厚黑墨墙与两张问号判决书，拟声字「背叛?!」震屏砸落；第二幕（B02）切入 `electric` 色板，左格用交叉胶带封住同伴剪影（假设对方闭嘴），右格由斜刃撕开将「各坐 1 年」斩成「0 年释放 / 他坐 5 年」；第三幕（B03）陡转绯红 `vendetta` 色板，左格同伴伸手控告（假设对方开口），右侧「5 年」判决被血红交叉斩划掉、「3 年」金卡压胜，拟声字「3年胜5年!」配「咚」压迫气场揭示隔壁同账；第四幕（B04）回到 `clash` 皇家紫，亮出四格粗墨博弈矩阵锁定右下「3年 / 3年」，在「三年变五年」单方改口瞬间触发招牌 **`ColorInvertFreeze`** 反色推近定格 14 帧，复色后集中线爆发砸出「纳什均衡!」；尾幕（B05）先在 `electric` 下对比「同沉默各 1 年」的遗憾与「只玩一次」的锁死，在「下回还要见面」瞬间色板再切 `vendetta`，中央重墨审讯铁门轰然推开，金色光束与后续多局牌面鱼贯而出，砸落「下一回!」收束重复博弈破局之道。

## 镜头表（Shots）

| Beat | 帧区间 | 景别与运镜 / 色板 | 独有动作与画面内容 |
|---|---|---|---|
| B01 | f1–304 | 对峙全景微推 → 斜刃撕格（`clash` 紫金桃红） | 双剪影 `MangaAssetFrame` + 审讯灯空椅；`DiagonalPanelTear` 切出墨墙与双判决书；`MenacingAura(ゴ)` + `OnomatopoeiaSlam("背叛?!")` |
| B02 | f305–565 | 左锁人物 / 右格斜撕（`electric` 蓝绿桃红） | 左格封口剪影标「假设：对方闭嘴」；右格 `DiagonalPanelTear` 将 1 年/1 年撕为 0 年/5 年；`SpeedlineBurst` + `OnomatopoeiaSlam("0年释放!")` |
| B03 | f566–853 | 全幅斜刃切入对撞（`vendetta` 红金青） | 左格同伴控告剪影；右格 5 年被红叉划掉、3 年金卡夺胜；`MenacingAura(咚)` + `OnomatopoeiaSlam("3年胜5年!")` + 「隔壁也在算同一本账」 |
| B04 | f854–1121 | 矩阵全景 → 负片推近定格 → 爆冲（`clash` + 反色） | 2×2 硬派博弈矩阵锁死「3年/3年」；偏离箭头触发 `ColorInvertFreeze(zoom 1.14)` 14 帧负片定格；解冻爆出 `SpeedlineBurst` + `OnomatopoeiaSlam("纳什均衡!")` |
| B05 | f1122–1474 | 斜刃切出 → 换色破门（`electric` → `vendetta`） | 左展「同时闭嘴 1 年」、右展「只玩一次 → 重复博弈 ∞ 局」；中央审讯铁门推开涌出后续多局与 `SpeedlineBurst`，砸落 `OnomatopoeiaSlam("下一回!")` |

## 声音与拟音

- 配音：MiniMax `Chinese (Mandarin)_Reliable_Executive`（`speech-2.6-hd`，语速 `1.15`），15 句共 302 字。
- Foley（共 19 条事件，全部由 `scripts/foley.py` 确定性合成）：5 次核心拟声字重落由 `emitJojoTextEvents` 自动绑定 `manga_slam`；斜刃撕格与开门切镜绑定 6 次 `speed_whoosh`；心理对峙气场绑定 4 次 `menacing_rumble`；B04 反色定格瞬间绑定 `freeze_sting`；判决翻牌与纳什锁死绑定 3 次 `click`。
- 配乐：`upbeat` 情绪（`tapis-615.mp3`，`117.45 BPM`），随旁白动态侧链闪避。

## 校验要点

- 停帧隔离：`ColorInvertFreeze` 仅包裹 `MangaPageStage`，所有画格内部动画严格使用 `useMangaFrame()` 随停帧冻结；`JojoSubtitles` 位于停帧层外保持实时字幕同步与稳定底色。
- 可读性与安全区：12 个文本块（5 组 `OnomatopoeiaSlam` + 7 组漫画斜框标语）字号 `48–134px`，全部落于 `[20, 20, 1900, 890]` 且读字停留时间远超门禁阈值。
- 源码卫生与确定性：`scanSourceHygiene` 零违例，无原始 SVG `<text>`，每幕起中末 15 帧服务端静态渲染全部通过。

## 实测指标与校验

`runs/demo-jojo/jojo/report.json` 记录了本片的 8 项门禁通过结果。

| 指标 | 实测值 |
|---|---|
| 成片 | H.264 · 1920×1080 · 30 fps · 49.195 秒（时间轴 49.133 秒） |
| 响度与真峰值 | AAC · -16.06 LUFS · -1.96 dBTP |
| 静音与黑屏 | 0 项静音违例 · 0 项黑屏违例 |
| 可读性 | 12 个文字块 · 0 项违例 |
| 画面丰富度 | meanDiff 31.907 · 20 张取样 · 最长近静止段 2.5 秒 |
| 冷暖帧一致性 | 物理帧 265、737、1208 · 0 处差异 |
| Foley | 清单 19 条 · 混音 19 条 |
| 渲染耗时 | 72.43 秒 · 49.14 ms/帧 |
