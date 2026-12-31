# 演播室数字人 `studio-host`

用于 1920 × 1080、30 fps 的英文科普和 AI 工具教程。默认口播、浮层字幕、自动配音和自动配乐。讲师负责解释，概念镜头展示过程，命令行文字由程序绘制。内容不含引流、推广口令或虚构的测试结果。

## 教程制作

常规数字人教程执行 `node scripts/a2v.mjs studio guide`，使用[内部工作流](TUTORIAL.md)。工作流使用 `scripts/studio.json`，按拍生成口播或导入整轨 WAV，再结合实操记录、底片与自定场景编排镜头。下文以通用 `--film` 命令展示手动接入。

## 手动接入外部素材

1. 先看讲师库，优先复用已授权的肖像、声音和底片。确需补拍时先确认新增积分预算，再参考[选角和 Flow 提示词](prompts/google_flow_host_pack.md)。
2. 写好 `script.json`。每个 beat 的 `narration` 与 `translation` 行数相同。每行按 `|` 一一分段，英文文本保持与实际录音一致。命令 `dsh`、`tui` 在脚本与字幕中保持紧凑写法。试音时逐字母念，Notebook 会对齐每个字母，画面整词高亮。
3. 用本地 VoiceStudio 或任意已试音通过的 TTS 导出纯英文 `audio_narration.wav`。如需云端驱动且已获授权，将干声、底片与脚本放进 [Notebook](colab/studio_host_pipeline.ipynb) 的输入目录。也可直接使用本地管线的同规格产物。准备好 `audio_narration.wav`、`timeline.json`、`presenter.mp4` 与需要的 B-roll。
4. 在仓库根目录初始化，并将同一份脚本复制到生成的影片目录。以下示例假设产物在 `media/` 下，脚本为[示范片脚本](../../template/src/demos/studio-host/script.json)，概念素材名为 `concepts.mp4`。

```sh
node scripts/a2v.mjs init --style studio-host --allow-real-assets --slug dsh-lesson --topic "Choosing a dsh profile for an AI task" --lang en --music none
node -e "require('node:fs').copyFileSync('media/script.json','runs/dsh-lesson/studio-host/script.json')"
node scripts/a2v.mjs assets --film runs/dsh-lesson/studio-host --add media/presenter.mp4 --id presenter --license generated
node scripts/a2v.mjs assets --film runs/dsh-lesson/studio-host --add media/broll/concepts.mp4 --id concepts --license generated
node scripts/a2v.mjs check-script --film runs/dsh-lesson/studio-host
node scripts/a2v.mjs voice --film runs/dsh-lesson/studio-host --tts audio --voice-file media/audio_narration.wav --timeline-file media/timeline.json
```

`--timeline-file` 只用于上述音频导入组合。音频与总帧数折算的时长允许相差 0.1 秒。导入保留原 WAV，并在写入新一组配音文件前检查 beat 范围、台词、字幕和词级时间。旁白、时间轴或翻译发生变化后应重新导入。

## 编排镜头

把下列示例放入生成的 `template/src/films/dsh-lesson__studio-host/Film.tsx`。时间轴中的 beat ID 必须与选用的脚本对应。示例时间轴为 1530 帧。示例的终端来自 `glass-product` 的 `CodeStreamWindow`。

```tsx
import {defineStudioFilm} from '../../styles/studio-host';
import {defaults, lessonManifest, terminalShot} from '../../demos/studio-host/Lesson';

export const {Root, resolveProps} = defineStudioFilm({
  ...defaults,
  slug: 'dsh-lesson',
  avatarAssetId: 'presenter',
  shots: time => [
    {...time.beat('intro'), kind: 'host', zoom: 1, concept: {label: 'Lesson 01', title: 'Pick a profile'}},
    {...time.beat('help'), kind: 'host', zoom: 1.08, concept: {label: 'Start here', title: 'dsh --help'}},
    {...time.beat('choose'), kind: 'broll', assetId: 'concepts', sourceFrame: 1, transitionFrames: 4},
    terminalShot(time, 'once', true),
    terminalShot(time, 'verify', true),
    {...time.beat('recap'), kind: 'host', concept: {label: 'One task', title: 'headless'}},
  ],
  buildManifest: ctx => lessonManifest(ctx, false),
});
```

- `host` 使用整段、连续、静音的讲师视频。镜头切换不会从头播放。双机位使用外层裁切和内层 1.0 或 1.08 倍缩放。右上卡片从 x 1420 开始，标题宜短。
- `broll` 的 `assetId` 必填。默认从源视频第 1 帧开始，`sourceFrame` 可调整。入场与离场各使用 `transitionFrames` 帧过渡。
- `procedural` 通过 `render({frame, localFrame, time})` 绘制科普组件。可启用 `hostPip`，画中画范围为 x 1420–1820、y 516–741。给终端留出右边空位。
- 每个镜头覆盖一段连续的 1 基闭区间。全部镜头从 1 开始无缝覆盖至 `totalFrames`。传入资产 ID 时，在选择合成前检查整个计划。缺失、锁定、时长不足或帧率不符的素材会报错。只有省略 `avatarAssetId` 才可使用离线演播室。

## 字幕与验收

浮层保留 x 110–1810、y 816–1036，脸部保护区为 x 540–1380、y 120–740。主行用 46 或 42 px，副行用 34 或 30 px，各最多两行。过长时用 `|` 同步拆分两种语言。每个 `words` 元素的 `startChar`、`endChar` 是相对于本条英文字幕的 Unicode 码点半开区间。帧号 `from`、`to` 是整片的 1 基闭区间。未提供词表时由 `chars` 推导。金色词和底线保持原有字宽，停顿时不强行延长显式词标记。

支持 `overlay`、`band` 和 `none` 字幕模式，以及 `spoken`、`silent-cards` 和 `visual-only` 叙事模式。英文主字幕始终在 `<slug>-studio-host.srt`，有翻译时另存 `<slug>-studio-host.bilingual.srt`。关闭画面字幕不会删除外挂字幕。

```sh
node scripts/a2v.mjs lint --film runs/dsh-lesson/studio-host
node scripts/a2v.mjs lookdev --film runs/dsh-lesson/studio-host
node scripts/a2v.mjs render --film runs/dsh-lesson/studio-host
node scripts/a2v.mjs check --film runs/dsh-lesson/studio-host
```

检查 `lookdev_sheet.jpg` 和 `contact.jpg`，再播放声画核对开头、切回讲师处和最后一句的口型。静帧只能判断构图与该帧的字幕。
