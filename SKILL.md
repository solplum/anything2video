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

## 制作流程

开拍前读本文件、[导演法](DIRECTOR.md)、[技术契约](TECHNIQUE.md)，并从[风格目录](styles/catalog.json) 的 `styleDoc` 打开目标风格书。

1. `node scripts/a2v.mjs init --topic "<主题>" --style "<风格>"`。可加 `--content`、`--music auto|none|<文件>`、`--slug`、`--out`。默认运行目录是 `runs/<slug>/<style>/`，`--out` 指定运行目录本身。自选音乐只预检路径存在。相同 slug/style 共用 `template/src/films/<slug>__<style>/`。重跑保留已有 `Film.tsx` 并重写 `entry.tsx`、`film.json`；独立创作使用不同 slug。
2. `node scripts/a2v.mjs research --film <runDir>`。从配置读取 HTTP(S)、现有文件或内联材料（去首尾空白后长度至少 20，无路径分隔符或文件式后缀）。缓存未命中时搜索中文维基的主题及全部补充词。可传 `--terms "词1,词2"`，缺材料时建议 1–2 个。相同路径或 URL 的内容变化后加 `--force`。检查 `grounded` 和实际来源。目录末级等于风格 ID 时，`research.json` 位于上一级，否则在运行目录内。
3. 在运行目录写 `treatment.md` 初稿，并按下节写 `script.json`。
4. `node scripts/a2v.mjs check-script --film <runDir>` 校验导演稿和引用，生成 `script.md`。
5. `node scripts/a2v.mjs voice --film <runDir>` 同样校验稿件，生成 `timeline.json` 和 `audio_narration.wav`。缓存区分 beat ID、意图、旁白、语音设置和生成代码，核对输出摘要。`--force` 重建时间轴，可复用经过验证的 Python 配音块。字帧含估算值，关键落点须试听。
6. 现在读对应的 `DEMO.md`，在 treatment 补齐结构、开场、招牌镜头、镜头路线、结尾和声音的对照，至少四项有实质差异。这是导演审阅项。
7. 用 `defineFilm` 接入场景及 `buildManifest`，移除未创作桩和 `A2V_SCAFFOLD_UNAUTHORED` 标记。场景、文字清单和 Foley 共享从 1 开始的帧。根据帧和确定性参数作画，用风格助手或 `manifest.text`、`manifest.event` 显式登记；JSX 挂载本身没有登记副作用。
8. `node scripts/a2v.mjs stills --film <runDir>` 默认取 2、12、24 秒，可用 `--times` 指定。检查 `stills/still_480w.jpg`（默认三格，每格宽 480）的构图、笔画与字幕安全区。
9. `node scripts/a2v.mjs render --film <runDir>` 从 manifest 取事件、文字并混音，再输出原生 1080p 30fps MP4、SRT 和渲染快照。仅复查混音可用 `music --film <runDir>`，输出 `audio_foley.wav`、`audio_mix.wav`。
10. `node scripts/a2v.mjs check --film <runDir>`。本次退出 0、报告通过且属于当前渲染代次后，核对交付物。试听检查拟音与动作的落点和音量。失败时按报告修复并重新验证。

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
- 每行去首尾空白后最多 28 个 Unicode 码点，内部空格、标点计入。全稿去全部空白后为 200–420 个码点，标点计入。按原始行计数，包括分块符 `|` 和锚点。行内可在朗读内容前用 `{#id}` 标记锚点，ID 全稿唯一且匹配 `^[a-z][a-z0-9_-]{0,39}$`。每行须有可朗读内容，禁止内嵌换行及以 `#`、`@` 开头的指令。
- 根和 beat 禁止字段 `type`、`layout`、`scenes`、`style`、`card`。`narration` 和 `visual` 禁用“资料、来源、文献、维基”。首行禁止以“大家好、今天我们来聊、欢迎来到、在这一期、本期视频”开头。钩子是否吸引人、分镜和实际画面由导演审阅。

## 画面与交付

全程序化作画，自动配乐按稿件情绪从五首已授权 Mixkit 曲目选取。所请求的笔画字形、必需字体或开启的语音 FX 依赖缺失会中止对应步骤。避免跨帧累加状态、Math.random()、Date.now() 和 CSS transition、animation、@keyframes。源码扫描、响度、静帧抽样与交付物检查的具体范围见 [TECHNIQUE.md](TECHNIQUE.md)。
