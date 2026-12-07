---
name: anything2video
description: Turn any topic, story, or source material into a bespoke, medium-authentic 16:9 or 9:16 30fps MP4 via agent-authored Remotion code (`scripts/a2v.mjs`).
metadata:
  version: "9.1.0"
  author: "solplum"
  category: video-generation
---

# anything2video

入口：`/anything2video <主题> [风格] [内容] [音乐: auto|beat-segments|none|<文件>]`

## 权威来源（按需读取）

- 仓库不变量与校验命令：[AGENTS.md](AGENTS.md)
- 机器可读契约、脚本 v3、拟音、风格契约与 Gate 9 阈值：`node scripts/a2v.mjs schema [script|contracts|foley|styles|aspect|readability|motion]`
- 风格目录与默认参数：[styles/catalog.json](styles/catalog.json)
- 各风格视觉原语与示范片源码：`template/src/styles/<id>/index.ts`、`template/src/demos/<id>/Film.tsx`

## 标准制作流

1. 选角与初始化（省略 `--style` 或传 `auto` 自动选角）：
   `node scripts/a2v.mjs cast --topic "<主题>"` → `node scripts/a2v.mjs init --topic "<主题>" [--style <id>] [--aspect 16:9|9:16] [--tts auto|none|...] [--subtitle-mode band|none] [--music auto|beat-segments|none|<文件>]`
2. 收集素材（`ingest` / `research`），撰写 `treatment.md` 与 `script.json`，执行 `node scripts/a2v.mjs check-script --film <runDir>`。
3. 生成时间轴与音频（`voice`），按 `a2v schema` 与目标风格原语编写 `Film.tsx`，执行 `node scripts/a2v.mjs lint --film <runDir> [--motion]` 预检，再运行 `render`（需先审分镜时先走 `storyboard`）并用 `node scripts/a2v.mjs check --film <runDir>` 验收。
