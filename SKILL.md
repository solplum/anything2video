---
name: anything2video
description: Turn any topic and visual style into a grounded, subtitled MP4 video with one zero-prompt command, optional content and music.
metadata:
  version: "6.0.0"
  author: "solplum"
  category: video-generation
---

# anything2video

用户只提供「主题 + 风格」（可选附带「具体内容」和「音乐：自动 / 无 / 自带文件」），一条命令全自动生成 MP4 成片、SRT 字幕与 `script.md` 稿件，中途**不向用户确认任何事**。

## 运行命令

```bash
node <skill>/scripts/make.mjs \
  --topic "<主题>" \
  --style <风格ID或中文名> \
  [--content <文件|URL|文本>] \
  [--music auto|none|<音频文件>] \
  [--out <输出目录>]
```

- 首次配置或排障见 [上手指南](docs/getting-started.md)；完整样式字段见 [风格目录](styles/catalog.json)。

## 10 种风格（纯程序图形 + 矢量图标）

| 族群 | ID | 中文名 | 视觉特征 |
|---|---|---|---|
| 笔迹与介质 | `chalkboard` | 板书讲解 | 深绿黑板配粉笔手写与板擦换幕 |
| 笔迹与介质 | `sand` | 沙画 | 暖光沙盘掌扫露出透光窗与颗粒边 |
| 笔迹与介质 | `guofeng` | 国风 | 宣纸墨晕开与朱砂印章盖下出场 |
| 笔迹与介质 | `sketch` | 线稿图解 | 制图纸网格配渐进线框与标注箭头 |
| 发光与卡片 | `dark-tech` | 暗色科技 | 深空藏蓝磨砂卡配青紫微光 |
| 发光与卡片 | `flat` | 扁平图形 | 纯色矢量卡片配硬边投影与弹性滑入 |
| 发光与卡片 | `retro-crt` | 复古电子 | CRT 荧光绿线框与扫描线终端字符 |
| 发光与卡片 | `paper-collage` | 纸艺拼贴 | 牛皮纸卡叠放配和纸胶带与纸影 |
| 版式主视 | `kinetic-type` | 大字排版 | 奶油底黑红强对比字槽升起排版 |
| 版式主视 | `print` | 印刷质感 | 报刊油墨分栏线与错位套色网点 |

## 硬规则

1. **零人工决策**：不询问工作目录、文案方向、音色或选曲；未知风格立即报错退出。
2. **遇错即停（Fail-Fast）**：调研、LLM 写稿、TTS 配音、混音、渲染或 QC 任一环节失败直接报错退出，严禁静默降级为无声片或占位画面。
3. **自动事实核查**：未传 `--content` 时自动检索百科并内部登记 `sources[]` 与 `grounded` 标记。
4. **纯程序化画面与已确权音乐**：仅使用代码图形与矢量图标；`--music auto` 仅从 `assets/audio/bgm/` 内 5 首已验证 Mixkit Free License 曲目按情绪选取。
5. **固定交付物**：每次运行均在 `--out` 输出 `<style>.mp4`（含 `--music` 非自动时的后缀）、`.srt` 与 `script.md`，并附带接触表与 QC 报告。
