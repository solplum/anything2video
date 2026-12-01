# anything2video 技术契约与门禁标准

本文档定义 `anything2video` 的唯一技术架构、共享核心 API、CLI 子命令及 8 项硬门禁阈值。所有画面均为纯程序化渲染（零 AI 生图），所有脚本遵循 **fail-fast** 原则，禁止静默降级。

---

## 1. 工程与运行目录布局

```
template/src/
  core/                  共享确定性引擎（types / rand / time / camera / strokes / text / manifest / film / Subtitles / post）
  styles/<id>/           10 套独立风格引擎包（每种介质一套专用绘制与动作原语）
  demos/<id>/            每个风格的 45–60s 示范片（纳入 Git 版本管理，仅供学习不可改作用户片）
  films/<slug>__<style>/ 用户片与验证片源码（已写入 .gitignore，每部片独立 entry.tsx 避免并发冲突）

runs/<slug>/
  research.json          主题事实来源（由代理传 --terms 检索，无 LLM 调用）
  <style>/
    film.json            单部片配置（topic / slug / style / music / 源码路径）
    treatment.md         导演构思、镜头表、与示范片对照
    script.json / .md    beats[{id, intent, narration[], sourceIds, visual}]
    timeline.json        帧级时间轴（30fps，含 sentences[].subs[].chars[] 与 beats[]）
    events.json          calculateMetadata 导出的音效事件表
    texts.json           calculateMetadata 导出的屏幕可读文字块表
    audio_*.wav          旁白、程序化 Foley、双遍响度归一混音（-16 LUFS）
    <slug>-<style>.mp4   原生 1920×1080、30fps、H.264 + AAC 成片
    <slug>-<style>.srt   字幕文件
    report.json          8 项硬门禁详细校验报告
    contact.jpg          5×4 成片接触表
    poster.jpg           海报静帧
    richness_strip.jpg   每 2.5 秒采样丰富度检查条带
    film-src/            渲染时源码快照
```

---

## 2. 确定性与 `defineFilm` 契约

1. **纯时间函数**：每一帧只由 `frame`（以及确定性 `props`）决定。**严禁**在源码中使用 `Math.random()`、`Date.now()`、CSS `transition`、CSS `animation`、`@keyframes` 或跨帧可变缓存状态。
2. **确定性随机数**：统一使用 `core/rand.ts` 的 `mulberry32(seed)`、`hashSeed(...)`、`jitter(seed, amp)`。
3. **`defineFilm` 与 `calculateMetadata`**：
   - 每部片通过 `defineFilm({ style, slug, defaultScript, defaultTimeline, collectHanziChars, buildManifest, Component })` 导出 `{ Root }`。
   - `calculateMetadata` 在服务端/浏览器预检阶段同步计算出完整 `FilmManifest`（含 `events[]` 与 `texts[]`）并按需预加载所有用到的 `hanzi-writer-data` 字形，通过 `selectComposition` 直接返回给 CLI。
   - 渲染器永远使用原生 `1920×1080`、`30fps`，**不再使用 `--scale`**。
   - 性能要求：笔画路径与网格纹理必须预计算并 memoize，**单帧渲染耗时不得超过 400 ms**。

---

## 3. 核心 API 速查（`template/src/core/`）

| 模块 | 主要导出 | 用途与硬约束 |
|---|---|---|
| `film.tsx` | `defineFilm`, `useFilm` | 提供 `{ frame, t, fps, width, height, script, timeline, time, manifest, hanziData, noSubtitles }` |
| `time.ts` | `createTimeHelper`, `seg`, `smooth`, `springClosed`, `stepFrame`, `ease*` | `time.beat(id)` 取段落起止；`time.mark(phrase)` 取字帧号（找不到直接抛错）；`time.charFrame`；`time.cueAt` |
| `camera.ts` | `cameraAt`, `zlerp`, `coverZoom`, `worldToScreen`, `screenToWorld`, `cameraCssTransform`, `applyCanvasCamera` | 对数缩放插值、关键帧运镜轨道、世界坐标到屏幕坐标统一映射 |
| `strokes.ts` | `loadHanziChars`, `prepareHanziGlyph`, `getHersheyGlyph`, `layoutStrokeLine` | 汉字使用 `hanzi-writer-data`（ARPHICPL）按笔顺轮廓裁切 + 中线 `strokeDashoffset` 生长（缺字抛错）；拉丁/数字/符号使用 `hersheytext`（MIT）单线字 |
| `manifest.ts` | `ManifestBuilder` | 在 `buildManifest` 中登记所有 `event({ frame, type, gain, pan, duration, pitch })` 与 `text({ id, text, fromFrame, toFrame, writeEndFrame, fontSize, box, pass })` |
| `Subtitles.tsx` | `Subtitles` | 底部固定 `170px`（`y = 910..1080`）字幕带，字号 `>= 56px`，相邻字幕无缝切换不闪烁 |
| `post.tsx` | `Vignette`, `LightFalloff` | 确定性光影与暗角叠层 |

---

## 4. 音频与程序化音效（`foley.py` + 混音）

- **TTS**：使用 MiniMax TTS（`scripts/tts_build.py` + `scripts/narration_lib.py`），保留 `pronunciation_dict` 多音字矫正与 `compress_internal_pauses` 气口压缩；`MINIMAX_API_KEY` 仅用于 TTS。
- **Foley**：`scripts/foley.py` 纯用 `numpy` + `scipy` 按 `events.json` 合成 48kHz 立体声按风格音效（同一输入文件与种子产出的 WAV SHA-256 逐字节一致；未识别事件类型立即报错）。
- **BGM 与混音**：
  - `--music auto` 仅允许从 `assets/audio/bgm/` 的 5 首已授权 Mixkit 曲目按情绪选用（显式拦截任何 `wx-*` 曲目）。
  - `--music none` 只去掉 BGM，仍保留旁白 + Foley 混音。
  - BGM 音量 `-19dB`，侧链闪避 `threshold=0.015:ratio=3:attack=50:release=1400`，随后执行 **two-pass `loudnorm`** 校准至 `-16 LUFS`、真峰值 `<= -1.5 dBTP`。

---

## 5. 8 项硬门禁与阈值（`node scripts/a2v.mjs check`）

任一项失败均退出非 0，详情写入 `report.json`：

| # | 门禁项 | 硬阈值 | 检查对象 |
|---|---|---|---|
| 1 | 码流与时长 | `1920×1080`、`30/1` fps、`h264` + `aac`；`\|actualDur - expectedDur\| <= 0.1s` | `ffprobe` |
| 2 | 响度与峰值 | 综合响度 `-16.0 ± 1.0 LUFS`（`[-17.0, -15.0]`）；真峰值 `<= -1.5 dBFS` | `ffmpeg ebur128` |
| 3 | 静音与黑屏 | 旁白区间内静音（`< -45dB`）不得超过 `2.5s`；全片黑屏不得超过 `0.5s` | `ffmpeg silencedetect` / `blackdetect` |
| 4 | 屏幕阅读时间（readcheck） | `texts.json` 非空；非 `pass` 块 `fontSize >= 40px`、`box` 严格位于 `[0,0,1920,910]` 内不压字幕带；完整可见时长 `>= 汉字数/4.5 + 其他字符/15 + 1.0s` | `texts.json` |
| 5 | 画面丰富度 | 每 `2.5s` 采样缩放到 `480×270` 并裁除底部 `170px` 字幕带，相邻帧平均像素差 `meanDiff >= 7.0`（校准基线：旧卡片片 `sky/flat=4.50`、`print/kinetic-type=4.71` 均判不过）；且不得出现连续 `>= 5.0s`（连续 `>= 2` 对相邻采样差 `< 2.5`）的静态区间 | 成片 `.mp4` |
| 6 | 渲染确定性 | 取 `~18%`、`~50%`、`~82%` 3 个时刻按不同顺序（`[f1,f2,f3]` 与 `[f3,f1,f2]`）各渲 PNG 两次，3 组 SHA-256 必须完全一致 | `renderStill` |
| 7 | 音效事件一致性 | `events.json` 事件数 `> 0` 且与 `mix.meta.json` 实际合成数完全相等 | `events.json` vs `mix.meta.json` |
| 8 | 源码卫生 | `film-src/` 不得包含 `A2V_SCAFFOLD_UNAUTHORED`、`Math.random(`、`Date.now(`、CSS `transition:`/`animation:`/`@keyframes` | `film-src/` |

---

## 6. CLI 命令速查（`scripts/a2v.mjs`）

- `doctor`：检查 Node、ffmpeg/ffprobe、Python `.venv`、Remotion 4.0.507、`MINIMAX_API_KEY`、5 首 Mixkit BGM、4 个本地字体、`hanzi-writer-data` + `hersheytext`、浏览器。
- `init --topic --style [--content] [--music] [--out] [--slug]`：初始化运行目录、预检音乐、脚手架 `Film.tsx`。
- `research --film [--terms "词1,词2"] [--force]`：抓取 `--content` 与中文维基百科（零 LLM）。
- `check-script --film`：校验 `script.json` 并生成 `script.md`。
- `voice --film [--force]`：MiniMax TTS 生成 `timeline.json` 与 `audio_narration.wav`。
- `music --film [--events events.json]`：合成 `foley.wav` 并混音至 `audio_mix.wav`。
- `render --film [--no-subtitles]`：校验源码卫生、`bundle` + `selectComposition` 导出 `manifest`、混音、原生 1080p 渲染、生成 `.srt` 与快照 `film-src/`。
- `stills --film --times t1,t2,t3 [--outdir] [--prefix]`：输出单帧 PNG 与 480 宽拼图。
- `check --film`：跑全套 8 项硬门禁并生成 `contact.jpg`、`poster.jpg`、`richness_strip.jpg`、`report.json`。
- `index`：扫描 `runs/*/*/report.json` 生成 `runs/index.html`。
