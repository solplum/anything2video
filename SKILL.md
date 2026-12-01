---
name: anything2video
description: Turn any topic and visual style into a bespoke, medium-authentic, subtitled 1920x1080 30fps MP4 via agent-authored Remotion code.
metadata:
  version: "7.0.0"
  author: "solplum"
  category: video-generation
---

# anything2video

入口：`/anything2video 主题 风格 [内容] [音乐：auto|none|文件]`。
全程**零提问跑完**，单条成片预计 **30–60 分钟**。每部片由你按稿件重新求解构图、镜头与动作并现写场景代码；起步模板或示范片都不得当成片改。

## 默认只读 4 份文档（写完 treatment.md 后再读 DEMO.md）

1. 本文件 [SKILL.md](SKILL.md)
2. 导演法 [DIRECTOR.md](DIRECTOR.md)
3. 技术契约与门禁 [TECHNIQUE.md](TECHNIQUE.md)
4. 目标风格书 [styles/<style>/STYLE.md](styles/catalog.json)（写完 `treatment.md` 后再读 `styles/<style>/DEMO.md` 与对应引擎源码）

## 零提问制作流程

1. `node scripts/a2v.mjs init --topic "<主题>" --style "<风格>" [--content "<内容>"] [--music auto|none|<文件>] [--slug <slug>]`
   生成 `runs/<slug>/<style>/film.json` 与带 `A2V_SCAFFOLD_UNAUTHORED` 桩的 `template/src/films/<slug>__<style>/Film.tsx`。
2. `node scripts/a2v.mjs research --film <runDir> --terms "<百科词1>,<百科词2>"`（无 `--content` 时必传 1–2 个补充百科关键词，写入 `runs/<slug>/research.json`）。
3. 以导演身份写出 `runs/<slug>/<style>/treatment.md` 与 `runs/<slug>/<style>/script.json`（含 `beats[{id,intent,narration[],sourceIds,visual}]`，严禁任何版式字段；总字数 200–420，每行 ≤28 字，首段为钩子，不出现「资料/来源/文献/维基」）。
4. `node scripts/a2v.mjs check-script --film <runDir>`（校验并生成 `script.md`）。
5. `node scripts/a2v.mjs voice --film <runDir>`（MiniMax TTS 生成 `timeline.json` 与 `audio_narration.wav`）。
6. 现在才读 `styles/<style>/DEMO.md`，确认你的 `treatment.md` 在「结构 / 开场 / 招牌镜头 / 镜头路线 / 结尾 / 声音」6 项中至少 4 项不同于示范片。
7. 删掉 `A2V_SCAFFOLD_UNAUTHORED` 桩，用 `template/src/core/` 与 `template/src/styles/<style>/` 现写 `Film.tsx`（含 `defineFilm`、`buildManifest`、`events`、`texts`）；所有画面只由帧号决定，严禁 `Math.random`、`Date.now`、CSS `transition`/`animation`。
8. `node scripts/a2v.mjs stills --film <runDir> --times <t1>,<t2>,<t3>` 出 3 张静帧与 `_480w.jpg` 自查构图、字号、笔画完整性与字幕安全区。
9. `node scripts/a2v.mjs render --film <runDir>`（原生 1920×1080 30fps，先取 `manifest` 混音再渲片与写 `.srt`）。
10. `node scripts/a2v.mjs check --film <runDir>`（8 项硬门禁全过；若不通过，集中修一轮后重渲重检）。

## 红线

- 零 AI 生图，全程序化图形；自动配乐只用 `assets/audio/bgm/` 的 5 首已授权 Mixkit 曲目。
- 全部工具链 **fail-fast**，缺字、缺音、超窗、静态或门禁不通过一律中止修复，绝不静默降级。
