# Which dsh command do I need?

[目录样片入口](../../template/src/demos/studio-host/Film.tsx)使用[双语脚本](../../template/src/demos/studio-host/script.json)和[逐词时间轴](../../template/src/demos/studio-host/timeline.json)。片长 51 秒，共 1,530 帧。默认离线预览动画和字幕，无需讲师素材。可将与时间轴匹配的自有配音放到 `template/public/demo-audio/studio-host.mp3`，重启 Remotion Studio 后试听。该文件仅在本机使用。正式制作通过 `voice` 或 `studio` 导入音频。

| 帧号 | 内容 | 画面 |
| --- | --- | --- |
| 1–239 | 先想好在哪里使用助手 | 演播室全景与课程卡 |
| 240–521 | 读启动器帮助 | 1.08 倍近景与 `dsh --help` |
| 522–690 | 浏览器还是终端 | 依次展示 `dsh web` 和 `dsh tui` |
| 691–1029 | 发送单个请求 | 输入 `dsh headless "run the tests"`，解释引号 |
| 1030–1315 | 查看指定配置的参数 | 比较启动器帮助和 `dsh web --help` |
| 1316–1530 | 根据任务选择配置 | 回到全景，总结三个用法 |

目录 Demo 省略讲师资产 ID，使用程序化演播室与本地终端窗口。真实素材工作流见 [STYLE.md](STYLE.md)。其中第三个镜头切到 B-roll，其余讲师镜头与画中画共用一条连续底片。

[查看布局示意图](../../samples/posters/studio-host.svg) · [核对命令示例](https://github.com/deepseek-ai/deepseek-harness/blob/master/apps/cli/tests/expected/launcher-help.txt)
