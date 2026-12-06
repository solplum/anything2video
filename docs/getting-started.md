# anything2video v9 上手指南

## 零密钥 Studio 试看

在仓库根目录执行以下命令。只需 Node.js ≥20 和模板依赖。Studio 左侧按风格 ID 选择成片，全部 20 部示范片均使用仓库中的配音与混音 MP3。

```bash
npm ci --prefix template
npm --prefix template run studio
```

也可以从 [风格展廊](../samples/index.html) 按 8 个视觉世界浏览海报与风格书。

## 用 Edge TTS 做第一部片

在 macOS 上可用 `brew install ffmpeg uv` 安装 FFmpeg、ffprobe 和 uv。模板依赖装好后执行：

```bash
uv sync --project template
node scripts/a2v.mjs doctor
```

`doctor` 的核心前置项须通过。`[OPT]` 表示对应能力按需安装或配置。Edge TTS 随基础 Python 环境安装，需要联网，无需 API 密钥。宿主技能默认用中文出稿、原生 16:9、45–60 秒、程序化画面、自动配乐并直接渲染；有 MiniMax 密钥时，自动配音会选 MiniMax。

在已加载技能的宿主输入 `/anything2video 为什么天空是蓝色的 [chalkboard]`（省略风格时自动选角）。在 CLI 流程中，可用 `cast` 先评估选角，再通过 `init` 初始化（省略 `--style` 同等触发自动选角），并把本片写入 `runs/sky-blue/chalkboard/`。

```bash
node scripts/a2v.mjs cast --topic "为什么天空是蓝色的"
node scripts/a2v.mjs init --topic "为什么天空是蓝色的" --style chalkboard --slug sky-blue --lang zh --tts edge
node scripts/a2v.mjs research --film runs/sky-blue/chalkboard
```

按导演法编写 `treatment.md` 和 v3 `script.json`，然后生成旁白与时间轴。

```bash
node scripts/a2v.mjs check-script --film runs/sky-blue/chalkboard
node scripts/a2v.mjs voice --film runs/sky-blue/chalkboard
```

接着编写 `template/src/films/sky-blue__chalkboard/Film.tsx`，用相同的 `--film` 路径执行 `render` 和 `check`。完整流程见 [SKILL.md](../SKILL.md)、[DIRECTOR.md](../DIRECTOR.md) 和 [TECHNIQUE.md](../TECHNIQUE.md)。

## 按需安装和显式选项

| 目标 | 安装或配置 |
|---|---|
| PDF 材料提取 | `brew install poppler` 或 `uv pip install --python template/.venv/bin/python pypdf` |
| 导入自带干声 | `uv pip install --python template/.venv/bin/python whisperx`，用 `--tts audio --voice-file <路径>`，首次对齐需准备语言对应的模型 |
| 自选配乐节拍分析 | `uv pip install --python template/.venv/bin/python librosa`，在 `voice` 时传 `--beat-align`。内置曲目随库提供静态节拍 |
| 云配音 | `--tts minimax\|openai\|elevenlabs`，分别配置 `MINIMAX_API_KEY`、`OPENAI_API_KEY` 或 `ELEVENLABS_API_KEY` |
| AI 图片 | 显式启用 `--allow-ai-images`，按所选供应商配置 `OPENAI_API_KEY` 或 `GEMINI_API_KEY` |
| Three.js 预览和渲染 | 模板依赖已包括 `@remotion/three`、`three` 与 React Three Fiber |
| 微缩沙盘 Blender 底片 | `brew install --cask blender`，把 Blender 二进制加入 PATH。底片合成步骤见 [技术契约](../TECHNIQUE.md) |

URL、Markdown 和 GitHub 可用 `ingest`，真实素材通过 `--assets-dir` 或 `--allow-real-assets` 解锁。画幅、时长和语言可用 `--aspect 9:16`、`--duration long` 和 `--lang en` 等选项。要在渲染前审分镜，初始化时加 `--storyboard`；修改已有成片可用 `patch-beat` 或 `render --beats`。

## 本地回归

```bash
npm --prefix template run typecheck
node --test tests/*.test.mjs
./template/.venv/bin/python -m unittest discover -s tests -p "test_*.py" -v
```

## 许可

代码与文档采用 MIT 许可。汉字笔画数据来自 `hanzi-writer-data`（Arphic Public License），单线字体来自 `hersheytext`（MIT）。史图兵推使用 `world-atlas`（ISC），其中的 Natural Earth 矢量数据属于公有领域（Public Domain）。手工立体书（`popup-book`）的卡纸着色与折纸质感设计参考了 `xikhar/papercraft`（MIT）。5 首自动配乐及 1 首备用曲采用 Mixkit Free License。 [第三方许可](../LICENSE-THIRDPARTY/) · [音频署名](../assets/audio/ATTRIBUTION.md)
