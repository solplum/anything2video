---
name: anything2video
description: Turn any topic and visual style into a bespoke, medium-authentic, subtitled 16:9 or 9:16 30fps MP4 via agent-authored Remotion code.
metadata:
  version: "9.0.0"
  author: "solplum"
  category: video-generation
---

# anything2video

入口为 `/anything2video 主题 [风格] [内容] [音乐：auto|none|文件]`。从 8 个视觉世界的 19 种风格中选择；**省略风格或传 `auto` 时，先用 `cast` 按题材物理隐喻与视觉契合度自动选角并抑制通用黑板/大字偷懒画风**。每部片按稿件重新求解构图、镜头与动作，现写场景代码。

## 交互与默认值

只给主题与风格时全程零中断，按中文、16:9（1920×1080）、30 fps、45–60 秒、纯程序化画面、自动配乐和直接渲染制作。仅在用户明确选择分镜确认时等待批准。命令行语言留空等同 `--lang auto`，此时按稿件检测语言。制作中文稿时可显式传 `--lang zh`。

- 用户提供多份材料时，使用 `ingest --film <runDir> --content <材料>`，可重复传 `--content`，支持 URL、PDF、GitHub、Markdown、本地文本和仓库。显式传 `--assets-dir <目录>` 可抽取材料并登记素材。
- `init --aspect 9:16` 制作 1080×1920 竖片。 `--duration long` 以 2–5 分钟为目标。 `--lang en` 或其他 BCP 47 标签选择交付语种。多语交付为每个语种单独出稿和配音，逐个审阅字幕与卡点。
- `--tts auto` 在有 `MINIMAX_API_KEY` 时选择 `minimax`，否则选择零密钥的联网 `edge`。可显式选择 `minimax`、`edge`、`openai`、`elevenlabs`。 `--tts audio --voice-file <干声>` 使用 WhisperX 对齐用户录音与稿件。自带录音会选用 `audio`。
- `--allow-real-assets` 或 `--assets-dir` 解锁真实素材。 `--allow-ai-images` 或 `--image-provider openai|gemini` 解锁 AI 图片。仅在用户选择后登记素材、核对授权，并在镜头中按资产 ID 引用。
- `--storyboard` 让制作在分镜初审处暂停。用户确认后运行 `storyboard --film <runDir> --approve` 再渲染。已出片后可按 beat 定向返工。

## 制作流程

开拍前读本文件、[导演法](DIRECTOR.md)、[技术契约](TECHNIQUE.md)，并从[风格目录](styles/catalog.json) 的 `styleDoc` 打开目标风格书。

1. 若未指定风格，先跑 `node scripts/a2v.mjs cast --topic "<主题>" [--content <材料>] [--aspect 16:9|9:16]` 对比主选与跨世界备选；随后运行 `node scripts/a2v.mjs init --topic "<主题>" [--style "<风格>" | --style auto]`（省略 `--style` 时自动选角并写入 `film.json`）。按需加上述选项，也可传 `--content`、`--music auto|none|<文件>`、`--slug`、`--out`。默认运行目录是 `runs/<slug>/<style>/`，`--out` 指定运行目录本身。相同 slug/style 共用影片源码，重跑会保留已有 `Film.tsx` 并重写 `entry.tsx`、`film.json`。
2. 多源材料用 `node scripts/a2v.mjs ingest --film <runDir> --content <材料>`。普通题材用 `node scripts/a2v.mjs research --film <runDir>`，可传补充词 `--terms "词1,词2"`。复用路径或 URL 变更内容后使用 `research --force`。核对 `grounded` 与原始证据。
3. 在运行目录写 `treatment.md` 初稿与下节规定的 `script.json`。执行 `node scripts/a2v.mjs check-script --film <runDir>`，校验导演稿与引用并生成 `script.md`。
4. `node scripts/a2v.mjs voice --film <runDir>` 生成 `timeline.json` 和 `audio_narration.wav`。自动配乐用随库的静态 `assets/audio/bgm/beat_grid.json`，合成旁白可按可靠节拍对齐。自选曲目启用节拍对齐时需 librosa。字帧可能经过插值或估算，关键落点须试听。
5. 读 `DEMO.md`，在 treatment 补齐结构、开场、招牌镜头、镜头路线、结尾和声音的对照，至少四项应有实质差异。
6. 用 `defineFilm` 接入场景与 `buildManifest`，移除未创作桩。视觉、文字清单和 Foley 共享从 1 开始的帧。场景从当前帧和确定性参数作画，并用风格助手或 `manifest.text`、`manifest.event` 显式登记。
7. `node scripts/a2v.mjs stills --film <runDir>` 可抽取静帧检查字形、构图与字幕安全区，也可用 `--times` 指定时间。若已选择 `--storyboard`，执行 `node scripts/a2v.mjs storyboard --film <runDir>` 并送审生成的分镜网格。
8. `node scripts/a2v.mjs render --film <runDir>` 混音并输出原生画幅的 MP4、SRT 和渲染快照。仅复查混音可用 `music --film <runDir>`。已有完整渲染时用 `render --film <runDir> --beats B01,B03` 指定改动段，或用 `patch-beat --film <runDir> --beat B01 --narration <文本>` 修改单个 beat 并执行配音与增量渲染。
9. `node scripts/a2v.mjs check --film <runDir>`。本次退出 0 且同代报告通过后，核对交付物并试听拟音与动作的落点和音量。

### 导演稿 `script.json`

在 `<runDir>/script.json` 写入 UTF-8 JSON。根对象包含 `version`、`topic`、`title`、`mood`、`sources`、`beats`。`version` 是数字 `3`。`topic`、`title` 是非空字符串。`mood` 从 `tech`、`upbeat`、`knowledge`、`epic`、`calm` 选一项。

下面是一份可以直接通过 `check-script` 的完整示例。假设用户通过 `init --content` 提供了“三行八列的方格纸，沿第五列右侧剪开，比较两边格数”的演示材料。实际制作时使用本片的主题、材料和引用。

```json
{
  "version": 3,
  "topic": "用纸片演示乘法分配律",
  "title": "那条剪开的缝改变了什么",
  "mood": "knowledge",
  "sources": [
    {
      "id": "S1",
      "title": "用户提供的方格纸演示",
      "url": "inline://user-content"
    }
  ],
  "beats": [
    {
      "id": "B1",
      "intent": "从一次剪纸提出问题",
      "visual": "一张三行八列的方格纸，剪刀停在第五列与第六列之间。",
      "sourceIds": [],
      "narration": [
        "这一刀剪下去，桌上的方格会变多吗？",
        "先用手指沿着纸边数一遍，横着八格，竖着三格。",
        "把这张纸摆平，每个小方格都能找到自己的位置。",
        "现在我们只剪一刀，把整张纸剪成左右两块。"
      ]
    },
    {
      "id": "B2",
      "intent": "用两种计数方式解释同一个总数",
      "visual": "沿线分开两块纸，依次圈出十五格和九格，再把两块推拢。",
      "sourceIds": ["S1"],
      "narration": [
        "左边每行五格，一共三行，数出来是十五格。",
        "右边每行三格，也有三行，数出来正好是九格。",
        "把两边加起来是二十四，和整张纸的格数一样。"
      ]
    },
    {
      "id": "B3",
      "intent": "用移动剪线检验这个规则",
      "visual": "换一张同样的纸，把剪线移到第六列与第七列之间。",
      "sourceIds": [],
      "narration": [
        "如果沿着另一条线剪开，左边六列，右边两列。",
        "两块纸各有多少格？把你的答案再拼回原图。",
        "剪线换了位置，两边共用的行数始终没有改变。",
        "这就是为什么先算整行，或是分块相加，都能数对。"
      ]
    }
  ]
}
```

- `sources` 是数组，可为空。每项的 `id`、`title`、`url` 均为非空字符串，ID 唯一，URL 必须能由 `URL.canParse` 解析。引用用户材料时沿用研究记录里的原始 URL。
- `beats` 至少三项。每项含唯一非空字符串 `id`、非空字符串 `intent` 和 `visual`、引用数组 `sourceIds`、非空字符串行数组 `narration`。所有引用均须出自本稿的 `sources`。研究记录非空时，每个被引 ID 及其 URL 必须与研究记录一致，每个中间 beat 至少有一项引用。首尾可写 `[]`。导演逐条核对材料是否支持论断。
- 中文标准片每行最多 28 个 Unicode 码点，全稿去空白后为 200–420 个码点。中文长片至少 5 个 beat、550–2000 个码点。其他语种每行最多 72 个码点，标准片 450–1200 个码点，长片至少 5 个 beat、1200–4800 个码点。行长计算去首尾空白，内部空格和标点计入。按原始行计数，包括分块符 `|` 和锚点。行内可在朗读内容前用 `{#id}` 标记锚点，ID 全稿唯一且匹配 `^[a-z][a-z0-9_-]{0,39}$`。每行须有可朗读内容，禁止内嵌换行及以 `#`、`@` 开头的指令。
- 根和 beat 禁止字段 `type`、`layout`、`scenes`、`style`、`card`。`narration` 和 `visual` 禁用“资料、来源、文献、维基”。首行禁止以“大家好、今天我们来聊、欢迎来到、在这一期、本期视频”开头。钩子是否吸引人、分镜和实际画面由导演审阅。

## 画面与交付

默认采用程序化作画。自动配乐按稿件情绪从五首已授权 Mixkit 曲目选取。所请求的笔画字形、必需字体或开启的语音 FX 依赖缺失会中止对应步骤。避免跨帧累加状态、Math.random()、Date.now() 和 CSS transition、animation、@keyframes。源码扫描、响度、静帧抽样与交付物检查的具体范围见 [TECHNIQUE.md](TECHNIQUE.md)。
