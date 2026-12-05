# `storybook-life` 示范片档案：《最后一个离开自习室的人》

> 风格：`storybook-life`（现实绘本故事）｜ 主题：凌晨一点的台灯：考研倒计时二十五天 ｜ 时长：`1177` 帧（`39.30s` @ `30fps`）

## 1. 叙事结构与分幕调度

| 幕 | 节拍 | 分幕情绪调色 | 核心镜头与原语组合 |
| --- | --- | --- | --- |
| 深夜孤灯 | `B01` | `midnight-slate` | `StorybookStage('library')` 模糊冷蓝书架 + `WarmLampCone` 暖黄灯锥 + `StorybookFigure('study')` + 倒计时台历与 `StorybookDateStamp` |
| 荣誉与牵挂 | `B02` | `midnight-slate` | `ArtifactFanStack` 倾斜荣誉证书依次弹落 + `PhoneChatProp` 母亲关切对话气泡 + `MilestoneCard` 纸页横幅 |
| 雨夜低谷 | `B03` | `crisis-crimson` | 切入 `rainy-street` 雨街场景 + `SpeechBubbleCrowd` 四周质疑气泡 + 雨夜日期戳 |
| 整理重燃 | `B04` | `memory-warm` | 切回 `quiet-room` 暖橙色调 + 错题本归档 + 坚定回复对话 + `StoryBriefingBar` 金句收心 |
| 破晓启程 | `B05` | `dawn-gold` | 转入 `campus-dawn` 金色朝阳穿透窗台，原桌面被晨光点亮，台历翻至终章 |

## 2. 实测交付与 9 项门禁结果（`runs/demo-storybook-life/report.json`）

- **画面规格**：`1920x1080` @ `30fps`，H.264 实测耗时 `33.16 ms/frame`
- **声画与响度**：LUFS `-16.13`，True Peak `-1.97 dBTP`，Foley 命中 `6/6`（`lamp_click` / `page_flip` / `phone_chime`）
- **可读性门禁**：`12` 个屏上文字块，`violations: []`
- **镜头动态度**：`richness.meanDiff = 19.304`（阈值 `7.0`），`maxConsecLowPairs = 0`
- **连续防死帧（Gate 9）**：`maxDeadRun = 24` 帧（`< 36`），`deadRuns = []`，`blankFlashes = []`
- **确定性核验**：冷/热重放 `3` 帧（`212 / 588 / 964`）全字节一致，`mismatches: []`

## 3. 关联资产

- 主源码：[Film.tsx](../../template/src/demos/storybook-life/Film.tsx)
- 海报：[storybook-life.jpg](../../samples/posters/storybook-life.jpg)
- 示范音频：[storybook-life.mp3](../../template/public/demo-audio/storybook-life.mp3)
