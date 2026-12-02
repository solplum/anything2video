# anything2video 技术契约

## 1. 文件与制作顺序

`styles/catalog.json` 中的 `styleDoc` 指向每种介质的风格书。先写 treatment 初稿，配音后再读示范片并完成六项对照，至少四项实质不同。示范入口位于 `template/src/demos/<id>/`，Studio 使用该入口的默认脚本和时间轴。用户片在 `template/src/films/<slug>__<style>/` 独立创作，CLI 以运行目录的脚本及时间轴为输入。init 的未创作桩仅有 90 帧，预览较长的场景示例时须提供对应时长。45–60 秒是制作目标。

| 运行目录中的文件 | 写入步骤与用途 |
|---|---|
| `film.json` | init 记录主题、风格、源码、研究路径及选曲方式 |
| `treatment.md`、`script.json`、`script.md` | 导演写前两份，check-script 生成 Markdown |
| `timeline.json`、`audio_narration.wav`、`voice.meta.json` | voice 发布的时间轴、旁白和缓存身份 |
| `events.json`、`texts.json` | render 从选定 composition 的 manifest 导出 |
| `audio_foley.wav`、`audio_mix.wav`、`mix.meta.json` | 混音生成的拟音、母带及合成计数 |
| `<slug>-<style>.mp4`、同名 `.srt`、`film-src/`、`render.meta.json` | 当前成片、外挂字幕、影片源码快照、渲染身份。重放材料位于 `.generations/<generation>/` |
| `report.json`、`contact.jpg`、`poster.jpg`、`richness_strip.jpg` | 验收报告、5×4 接触表、海报及丰富度采样 |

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

## 2. defineFilm 与 manifest

场景通过 `defineFilm({style, slug, defaultScript, defaultTimeline, buildManifest, Component})` 导出 `Root`。元数据解析先创建时间助手和 `ManifestBuilder`，调用 `buildManifest({script,timeline,time,fps,width,height,manifest})`，然后异步加载笔画并构建最终清单。普通标题、旁白及只用字体呈现的文字均无需笔顺数据。手写行助手声明所需字形，额外用笔画绘制的汉字通过 `collectHanziChars` 提供。缺失所请求的汉字、未收录的 Hershey 单线字（如 `①`、`é`）会报错。西文可用已收录的可打印 ASCII 与显式映射的符号。

- 用 `manifest.text({id,text,fromFrame,writeEndFrame,toFrame,fontSize,box})` 登记文字，从最后一笔、数字稳定或遮挡解除的帧开始计算完整阅读时间。纯装饰可用 `pass:true`。屏幕框按实际投影登记；相机变化、父层裁切和遮挡另看画面。
- `manifest.event({type,frame,gain,pan,duration,pitch})` 中只有 type 和 frame 必填，duration 单位为秒。独立动作显式登记。四种手写介质的行助手使用同一 `handwritingSchedule`，按汉字笔数、Hershey 路径数和空白权重分配时间，在每个可绘字形首次显墨的帧发声。粉笔另在整行结束时轻敲。最终事件按帧排序。挂载 JSX 不会写入清单。
- `cameraAt`、`zlerp` 和 `worldToScreen` 用于相机轨迹和坐标换算。`hashSeed`、`mulberry32` 支持确定性变化。带局部 SVG 裁切或蒙版的笔画和转场组件用 `React.useId()` 区分实例。图像只由当前帧及参数决定。

## 3. 时间轴、字幕与起音

设片长为 N 帧、fps = 30。时间轴区间两端包含。**frame = r + 1**，其中 r 是 Remotion 的物理帧索引。场景通过 `useFilm()` 取 frame；风格组件、相机关键帧、语音标记和清单可直接共用此值。

| 位置 | Remotion r | 创作 frame | useFilm().t / Foley 起音（秒） | 48 kHz 样本偏移 |
|---|---:|---:|---:|---:|
| 首帧 | 0 | 1 | 0 | 0 |
| 下一帧 | 1 | 2 | 1/30 | 1600 |
| 末帧 | N−1 | N | (N−1)/30 | (N−1) × 1600 |

SRT 将闭区间 `[from,to]` 写作半开区间 `[(from-1)/fps, to/fps)`，两端四舍五入至毫秒。第一帧单独成 cue 时为 `00:00:00,000 --> 00:00:00,033`。`Subtitles` 按创作帧调用 `time.cueAt(frame)`；相接 cue 硬切，空档仅留字幕带，`noSubtitles` 隐去整条带。字幕带位于 y=910..1080，内容宽 1752 px。按字体与高亮块测量后先尝试一行，再按字素选择两行的分界，优先保留整词。单行至少 56 px，两行以 56 px 绘制，无法容纳会报错。

`time.beat(id)` 返回闭区间。`time.mark(phrase,{beatId,nth})` 按句序查找，可跨同句内相邻 cue，每个起点计一次，nth 从 0 起，不存在则抛错。`markEnd` 取匹配末字的结束帧，`charFrame` 按句和码点索引查起音。提供方的词边界与按词内位置插值得出的字帧精度不同，缺词边界时也可估算。Python 原始时间轴有 `anchor_source`，CLI 发布投影时省略它并清理临时工程，精细卡点需听旁白复核。

## 4. 音频

`voice` 用 MiniMax。基本汉字占旁白码点至少 20% 时选 zh，否则选 en，生成配置写入检测结果。`MINIMAX_VOICE` 可指定音色。外层缓存身份包括 beat ID、意图、旁白、语音设置及生成代码摘要，并核对时间轴与 WAV 摘要。`--force` 重建运行目录输出；Python 仍可复用文本、模型、音色、语速、主机与发音词典匹配且通过完整性检查的语音块。必需字体加载失败会终止渲染；请求 `VOICE_FX=on` 时依赖失败会终止配音，显式 `off` 时按峰值归一到 0.89。

`scripts/foley.py` 按事件 type 选择算法，48 kHz 立体声，固定输入与种子可复现。pan 缺省为 0（居中）。`crt_hum` 是 60 × pitch Hz 基频与二、三次谐波，`pop` 是快速衰减的降调谐振，`swipe` 在低、高两个噪声频带间渐变。未知 type 报错。`--music auto` 按 `script.mood` 选择内置 Mixkit 曲目。`none` 保留旁白与 Foley。有 BGM 时先施加 −19 dB 基础增益，再由旁白触发侧链压缩（threshold=0.015，ratio=3，attack=50 ms，release=1400 ms）。双遍 loudnorm 的 WAV 目标是 **−16 LUFS、-2.0 dBTP**，AAC 编码后再验收。

## 5. 成片验收

`node scripts/a2v.mjs check --film <runDir-or-film.json>`

先验证当前交付物与归档代次、源码、依赖锁及 bundle 摘要，再逐条校验 SRT 的序号、文本、时间边界与顺序。成功以本次命令退出 0 且同代 `report.json` 的 `passed` 为 true 为准。

| # | 门禁 | 通过条件与测量范围 |
|---|---|---|
| 1 | 码流与时长 | H.264、1920×1080、30/1 fps 与 AAC。容器时长和 N/30 相差 ≤0.1 秒；AAC 呈现区间及数据包须连续覆盖视频（允许一个音频样本误差）。 |
| 2 | 响度与真峰值 | 解码成片第一条 AAC 流，按未舍入的综合响度 **[−17, −15] LUFS** 与线性真峰值 **≤ 10^(-1.5/20)** 判定（**-1.5 dBTP**）。报告保留 integrated 和 truePeakLinear；−1.4811 dBTP 即使显示成一位小数 −1.5 仍失败。 |
| 3 | 静音与黑屏 | 对最终混音在 −45 dB 检测静音，与首句开始至末句结束的交集超过 2.5 秒才失败（按样本取整）。voice 生成时另验各句旁白的 20 ms 窗口能量（至少一窗达到 −70 dBFS RMS）；音乐能遮住最终混音中的停顿。按暗像素比例做 blackdetect（pix_th=0.10），黑段超过 0.5 秒失败。30 fps 下 15 帧通过，16 帧失败。 |
| 4 | 屏上文字 | 所有块结构有效，至少一个非豁免块。整数帧满足 1 ≤ fromFrame ≤ writeEndFrame ≤ toFrame ≤ N。非豁免块字号 ≥40 px，有面积的框完整落在 [0,0,1920,910] 内，允许贴边。可读秒数 (toFrame−writeEndFrame+1)/30 至少为 CJK/4.5 + 其他/15 + 1（容差 1e−6 秒）。略过空白，Unicode Han、U+3000–303F、U+FF00–FFEF 计入 CJK。一个汉字 36 帧不足、37 帧过门禁；风格书另要求至少 1.8 秒即 54 帧。门禁核对登记值，遮挡与实际字形仍需看图。 |
| 5 | 画面丰富度 | 每 2.5 秒取样至 480×270 RGB，取顶部 228 行。相邻样本绝对差的全片均值 ≥7.0（未舍入），且不能有连续两对差值均 <2.5。采样可能错过网格之间的静止区间。`--richness-threshold` 接受非负有限数，低于 7 的诊断值无法取得生产 PASS。 |
| 6 | 确定性 | 用归档 bundle、混音、渲染 props（含 noSubtitles）重选 composition，核对依赖锁和 selection。目标物理索引为 round((N−1)×p)，p 取 0.18、0.50、0.82 并去重。分别冷渲目标帧，再用单并发从帧 0 及各目标前两帧、目标帧组成的有序序列渲染，比较同一目标 PNG 的 SHA-256。这只覆盖抽样帧。 |
| 7 | Foley | 事件按帧非降序，起点为 [1,N] 内整数，数值参数有限，条数 >0 且等于 mix.meta.json 的 foleyEventCount。零增益仍计数，越过片尾的尾音截短；试听检查响度、动作落点及完整尾音。 |
| 8 | 源码卫生 | 递归扫描 film-src/ 的 .ts、.tsx、.css，拒绝未创作标记 A2V_SCAFFOLD_UNAUTHORED、Math.random(、Date.now(、CSS transition:、animation:、@keyframes 六类文本。此扫描不覆盖 .js/.jsx 和目录外依赖，也无法穷尽跨帧状态；空目录也可能匹配不到任何违例。快照身份和渲染抽样各自独立检查。 |

## 6. CLI 速查

从仓库根目录执行 `node scripts/a2v.mjs` 加以下子命令。顶层 `-h` / `--help` 退出 0，无子命令及普通错误退出 1。`doctor`、`index`、`catalog` 拒绝尾随参数。

- `doctor` 汇总 Node ≥20、FFmpeg/ffprobe、Python 虚拟环境、TTS 密钥、字体、字库、BGM、Remotion CLI 与浏览器的探测结果。template 锁定 Remotion 4.0.507；doctor 调用 versions 报告结果。
- `init --topic "<主题>" --style <id> [--slug <slug>] [--out <runDir>] [--content <材料>] [--music auto|none|<文件>]`。默认目录 `runs/<slug>/<style>/`，`--out` 为运行目录本身。源码按 slug/style 共用；重跑保留 Film.tsx，重写 entry.tsx 与 film.json。自选音乐预检只检查存在性。
- `research --film <runDir> [--terms "词1,词2"] [--force]`。读取 init 记录的 HTTP(S) URL、现有文件或内联材料（trim 后长度 ≥20、无路径分隔符和文件式后缀）。缓存未命中时搜索主题和每个补充词，即使已有用户材料。可传零个或多个词；缺材料时建议 1–2 个。相同路径/URL 的内容变更后用 --force。结果可能为 grounded:false。末级目录名等于风格 ID 时 research.json 在父目录，否则在运行目录内。
- `check-script --film <runDir>` 校验稿件和研究引用并写 script.md。`voice --film <runDir> [--force]` 同样校验，生成旁白与时间轴。
- `music --film <runDir> [--events <path>]` 默认取运行目录的 events.json，缺失时以空数组混音，可产出静音 Foley。显式路径相对当前工作目录解析，文件缺失报错。
- `stills --film <runDir> [--times 2,12,24] [--outdir <dir>] [--prefix <name>]` 默认取 2、12、24 秒。只保留非负有限秒数，超出片长取最后一帧。默认预审图 stills/still_480w.jpg 每格 480×270，三格共 1440×270。
- `render --film <runDir> [--no-subtitles]` 取 manifest、混音、核对再次选择的 composition，输出 MP4、SRT、源码与归档。renderMedia 的墙钟总耗时除以帧数，未舍入均值超过 400 ms 时停止发布；各风格的平均耗时目标另计。
- `check --film <runDir>` 生成报告、接触表、海报与取样条带。核对本次退出状态，另审 treatment.md、script.md 及交付文件是否齐全。
- `index` 写 runs/index.html，只收录 runs 下两级目录内同时存在 film.json 与 report.json 的运行。可显示 PASS、FAIL、STALE、LEGACY BASELINE；通过报告缺少交付文件时标为 STALE。目录外的 --out 不会收录。
- `catalog` 是写操作，按 styles/catalog.json 更新 README 的风格区块、samples/manifest.json 和 samples/index.html。
