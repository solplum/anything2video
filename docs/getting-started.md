# 上手指南

## 环境要求

- Node.js >= 20
- `ffmpeg` 与 `ffprobe`
- `uv`（Python 包管理）
- 环境变量 `MINIMAX_API_KEY`（或 `A2V_LLM_KEY`）

## 安装依赖

```bash
npm ci --prefix template
uv sync --project template
node scripts/doctor.mjs
```

`doctor.mjs` 全部 `[OK]` 即表示环境就绪。

## 命令参数

```bash
node scripts/make.mjs --topic "<主题>" --style <风格> [可选项]
```

- `--topic`（必填）：视频主题，如 `"为什么天空是蓝色的"`
- `--style`（必填）：支持 10 个风格 ID 或中文别名（见 [styles/catalog.json](../styles/catalog.json)）
- `--content`（可选）：本地文章/文档路径、`http(s)://` URL 或直接传入正文
- `--music`（可选，默认 `auto`）：
  - `auto`：按主题情绪从内置已确权 Mixkit 曲库自动配乐并做人声闪避
  - `none`：纯人声无配乐（`loudnorm -16 LUFS`）
  - `<文件路径>`：混入自定义背景音乐
- `--out`（可选）：输出目录，默认 `runs/<topic-slug>`
- `--rewrite` / `--rerender`（可选）：强制重新调研写稿 / 仅重渲染视频

## 输出产物

运行完成后在目标目录生成：

- `<outName>.mp4`：1920x1080 30fps 成片
- `<outName>.srt`：句级时间轴字幕
- `script.md`：分幕旁白稿件与来源索引
- `<outName>-contact.jpg` 与 `<outName>-report.json`：接触表与声画质检报告

## 许可说明

代码与文档采用 MIT 许可；内置 5 首自动配乐及 1 首备用曲为 Mixkit Free License，详见 [assets/audio/ATTRIBUTION.md](../assets/audio/ATTRIBUTION.md)。
