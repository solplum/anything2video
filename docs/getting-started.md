# 上手指南

## 环境要求

- Node.js >= 20
- `ffmpeg` 与 `ffprobe`
- `uv`（Python 包管理）
- 环境变量 `MINIMAX_API_KEY`（仅用于 TTS 配音）

## 安装与自检

```bash
npm ci --prefix template
uv sync --project template
node scripts/a2v.mjs doctor
```

`doctor` 全部输出 `[OK]` 即表示环境就绪。

## 制作流程（由宿主代理全自动执行）

入口：`/anything2video 主题 风格 [内容] [音乐：auto|none|文件]`

详见 [SKILL.md](../SKILL.md)、[DIRECTOR.md](../DIRECTOR.md) 与 [TECHNIQUE.md](../TECHNIQUE.md)。核心 CLI 子命令为 `node scripts/a2v.mjs <doctor|init|research|check-script|voice|music|render|check|stills|index|catalog>`。

## 本地预览与回归测试

```bash
npm --prefix template run studio     # 在 Remotion Studio 预览 10 套风格示范片（含 demo-audio）
npm --prefix template run typecheck
node --test tests/*.test.mjs
./template/.venv/bin/python -m unittest discover -s tests -p "test_*.py"
```

## 许可说明

代码与文档采用 MIT 许可；汉字笔画数据来自 `hanzi-writer-data`（Arphic Public License），单线字体来自 `hersheytext`（MIT），详见 [LICENSE-THIRDPARTY](../LICENSE-THIRDPARTY/)；内置 5 首自动配乐及 1 首备用曲为 Mixkit Free License，详见 [assets/audio/ATTRIBUTION.md](../assets/audio/ATTRIBUTION.md)。
