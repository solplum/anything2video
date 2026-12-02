# 复古电子（Retro CRT Terminal）— 示范片拆解

> 仅供理解引擎与导演法如何落地。严禁复用本片的剧情、结构、开场、道具摆位或镜头节奏。

示范片：《为什么计算机只认识 0 和 1》（48.02s · `1439` 帧 · `30fps` · `1920×1080`）
源码：`template/src/demos/retro-crt/Film.tsx`（运行输出：`runs/demo-retro-crt/retro-crt/`）

## 故事与结构

全片把画面封装在真实 P1 绿磷与 P3 琥珀双色 CRT 终端显示器内，靠 4 次 `DegaussGlitchTransition` 消磁跳屏依次切换五块显存工作区：第一屏（B01）由 `CrtBootScreen` 展屏自检与 `CommandTypewriter` 抛出十进制为何不合芯片物理的疑问；第二屏（B02）执行 `stress --levels 10` 测试，通过逐行打印的 `AsciiArtPlot` 电压阶梯与仅 `15%` 的琥珀警报 `TerminalProgressBar` 演示十档电压在热噪声下的窜位灾难；第三屏（B03）消磁切进二进制双稳态对比，用上下双进度条与宽达 `2.5V` 的安全隔离带解释抗干扰本质；第四屏（B04）调用 `TerminalMenu` 逐行反白点选与/或/非三大逻辑门如何用极简开关组合出全部画面与运算；尾屏（B05）在 `[PASS]` 验证与 `100%` 满格进度之后，于片尾最后 `14` 帧内通过 `CrtPowerOff` 缩为一道荧光亮点利落收线。

## 镜头表（Shots）

| Beat | 帧区间 | 景别与运镜 | 独有动作与画面内容 |
|---|---|---|---|
| B01 | f1–257 | 开机轻推（`zoom 0.96→1.02`） | `CrtBootScreen` 垂直展开并完成 `640 KB [OK]` 自检，`CommandTypewriter` 敲入 `probe --radix 10` |
| B02 | f258–523 | 消磁跳屏微推（`zoom 1.0→1.04`） | `DegaussGlitchTransition` 进场；`AsciiArtPlot` 逐行绘十档压梯，`TerminalProgressBar` 仅 `15%` 亮琥珀警报 |
| B03 | f524–826 | 消磁切二进制面板（`zoom 1.0→1.03`） | 上下双 `TerminalProgressBar` 对照 `0/1` 电平，中间琥珀高亮「2.5V 抗干扰安全隔离带」 |
| B04 | f827–1127 | 诊断门区近景（`zoom 1.03→1.06`） | `TerminalMenu` 步进反白切过 `AND / OR / NOT` 三大逻辑门，底框定格「规则极简 · 越稳越快」 |
| B05 | f1128–1439 | 总览归零关机（`zoom 1.0→0.98`） | `AsciiArtPlot` `[PASS]` 总结方框配 `100%` 稳定性条；`f1425–1437` 触发 `CrtPowerOff` 坍缩收线（暗尾 `<0.1s`） |

## 声音与拟音

- 配音：MiniMax `Chinese (Mandarin)_Reliable_Executive`，语速约 `5.86 字/s`，15 句共 234 字。
- Foley（`events.json` 共 33 条事件）：开机与 4 次换屏触发 `degauss` + `glitch`；命令行打字连串触发 `tick`；菜单跳转触发 `click`；自检完成与结论回车触发 `beep`；最后 `14` 帧精确对齐 `power_off` 关机下行音。
- 配乐：`tech` 情绪，母带 WAV `-2.0 dBTP` 限幅，实测 `-16.15 LUFS`、真峰值 `-1.97 dBTP`。

## 实测指标与校验

- 渲染：`44.1 ms/frame`（原生 1080p 30fps，1439 帧）
- 丰富度：`meanDiff = 10.557`（阈值 `7.0`），最长连续低变化区间 `0s`
- 8 项硬门禁全过（冷/暖双模式 3 帧 SHA-256 一致、10 个文本块 readcheck 全过、无黑屏超时、无超窗）。
