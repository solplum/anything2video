# 数字人教程制作

使用现有 `studio-host` 横屏风格。对用户明确的题目、讲师、时长和语言直接推进。英文口播配中英字幕，默认用 D。有外部录音则保留音色和台词。需要其他语言或画幅时先核对支持范围。命令在 anything2video 源仓库运行，`PROJECT` 代表本期新建的绝对目录。清单中的文件路径相对于工程根目录。原稿、素材和练习分别放在 `scripts/`、`media/` 和 `practice/`。`work/` 保存项目归属、验收证据和素材缓存。下文的 `FILM` 是初始化时打印的渲染工作目录。

## 从一句需求起步

1. 确定观众最后能自己完成的动作。查对应版本和权威来源，挑一个小而完整、能验证成功也可能犯错的案例。用一句悬念开场，在实操中揭示原理，复核结果，给一个能迁移的练习。不要套用前作的情节、构图、颜色、转场、配乐或出镜时长。旧片仅供质量比较。无引流广告。
2. 运行 `node scripts/a2v.mjs studio presenters` 获取可用表情和时长，再按需调用 `node scripts/a2v.mjs studio init --project PROJECT --slug my-lesson --topic "实际题目" --seconds 300 --presenter D`。初始化只创建工程骨架。按终端打印的路径填写 `scripts/studio.json`。讲师 ID 以私有库的 `presenter.json` 为准，选角图的序号不能代替 ID。缺少指定讲师时先查库路径和授权，避免误用其他角色。**禁用自动付费补片**。缺少不可替代的镜头时，先列出原因、数量和预计积分，再取得用户确认。命令本身不会访问 Flow。
3. 在隔离的练习目录实做。只执行理解并获授权的操作。软件用真实版本，界面用原始分辨率；交互式应用按宿主规则操作，记录命令回执、可重复的输入输出、实际观察和截图。隐藏身份、密钥、聊天和非本期信息。遇到权限或登录问题，不能把模拟界面说成实测。
4. 先生成英文口播，听完整条，尤其检查产品名、命令、数字和停顿。按声音重排镜头，先看静帧再看原速视频。成片检查通过后交付可播放文件、练习包、章节及证据。用户指定时长优先，根据实测秒数增减内容。build 以 targetSeconds 为目标，约数默认容差为 15%，有明确时长要求时填写 toleranceSeconds。

## 实操取证

每个观察用独立 ID。以下是命令形状，替换为本期真实操作与断言。

```sh
node scripts/a2v.mjs studio record --project PROJECT --id run --input practice/example.py --output practice/result.csv --expect "12 rows" -- uv run python practice/example.py
node scripts/a2v.mjs studio record --project PROJECT --id app --witness media/session.txt --screen media/view.png --output practice/result.csv --expect "12 rows"
```

第一种从项目根直接运行分隔符右侧的可信程序，不使用 shell。第二种读取实操观察文本。第二种的真实性依赖操作者，文件摘要只证明留证以后未变化。参数均相对于项目根目录。可重复指定 input、output、expect、screen。用 `--cwd practice` 切换实际命令的工作目录。只有先完成操作且断言成立才能引用证据。不得让下载的清单控制命令执行。命令回显和练习附带文件需逐一检查。

## 写好 scripts/studio.json

沿用初始化的数据。填 `title`、`story.question/task/success/exercise` 和 `sources`（含 id、title、url）。用六位色值选择本期 `theme.background/ink/accent/muted`，保证标题、光标和框线与实图对比明显。每个 beat 必须有唯一 id、intent、visual、sourceIds 和 lines。参考单个 beat 的写法：

```json
{
  "id": "check",
  "intent": "Verify the result",
  "visual": "Hold the actual row total while the value is read aloud.",
  "sourceIds": ["manual"],
  "chapter": "Check the output",
  "lines": [["How many rows survived?", "最后还剩几行？"], ["Count them again.", "再数一次。"]],
  "shot": {"kind": "terminal", "title": "Count the rows", "proof": "run", "command": "uv run python practice/example.py", "rows": [0]}
}
```

- 讲人话，先说明这一步解决什么，再说动作和结果。每对台词一英文句与一中文译句，按语义切短。一句内需要分屏时，中英文用相同段数的 `|`。整行英文连同空格和 `|` 最多 72 个 Unicode 码点。导入旧稿时，超过上限的行要按双语分段拆成多行。已有时间轴也要同步拆分句子、更新每拍的句子索引和数量，保留原词的时间。共用脚本校验要求标准篇幅至少 3 拍、450–1200 非空白字符，超过 1200 个非空白字符时自动按长片校验，至少 5 拍、最多 4800 个非空白字符。首个章节从第一拍开始，其余在主题转换处写 chapter。完整教程默认需要章节和练习，用户明确不要其中某项时可设 `chapters:false` 或 `practice:false`。
- 本地 `voice: {"kind":"local"}` 按 beat 独立生成和复用音频。一拍一般一两句话，用来出镜的拍要短于所选底片。选填 `seed` 单独重录、`lead` 和 `hold` 预留前后静音帧。语音与字幕共用一句话。用顶层 `lexicon` 标清单个专名、数字及缩写的读音，例如 `{"JupyterLab":"Jupiter Lab","RGB":{"speak":"R G B","align":"are gee bee"}}`。按 `work/narration.json` 找到 alignment 文件，把未提供台词的独立转写 `recognized` 和原稿对照，重点复听数字、否定词和程序名。自动相似度筛查只能拦截明显错稿，不能证明每个词的读音正确。
- 默认仅在本期复用语音和驱动片段。对确实需要复用、允许留存的本地讲师台词，可给对应 beat 标注 `reusable:true`。通过成片复核、运动与可读性检查后，才将该拍本地录音和口型片段放入私有库的 pickups/讲师ID。另一工程对同样的台词也显式标注，才会按指纹命中。换台词、音色、种子、实际音频或底片时按需重做。外部录音和敏感内容不要入库。
- 外部干声（如本地 VoiceStudio 导出的 WAV）放在 `media/audio_narration.wav`。初始化时该文件已存在则自动选用 `voice: {"kind":"wav"}`，否则默认为本地合成。稍后导入时手动切换 `voice.kind`，移除各拍的 `reusable:true`。`voice.file` 可改音频路径。仅提供 WAV 时先转写再由 WhisperX 强制对齐。另有匹配的时间轴时设置 `voice.timeline`，此时沿用其中的词时标，验收记录为 `supplied timeline`，没有独立的 WhisperX 误差测量。时间轴 30 fps、帧号从 1 开始且含两端，字符索引是 Unicode 码点左闭右开区间。
- `music` 接受 `auto`、`none` 或 `{"file":"media/score.wav","gainDb":-9,"fadeIn":0.6,"fadeOut":1.5}`。按风格选已有可用音乐或用宿主支持的服务创作原创配乐。整轨需覆盖全片。共用混音器按人声闪避，听清辅音、空拍和结尾，避免突然切断。
- `media` 写成 `[{"id":"screen","file":"media/view.png","license":"Captured in the local practice session"}]`。每个视频声明真实授权，必要时设 `normalize:true` 转成 30 fps。把观众可以独立运行的材料列进 `practice` 路径数组。不要打包人物、模型、私密观察或凭据。封面用 `cover: {"file":"media/cover.png"}`、`{"beat":"check","progress":0.6}` 或渲染出的海报。

## 以声音安排镜头

每拍填写单个 `shot` 对象或一个 `shots` 数组。第一镜从拍头开始，其余镜头用 `at` 指定本拍内的唯一口播短语或相对拍头的零基帧偏移。写屏幕标注也用同一时钟。画面优先给最能解释该句话的内容，可完全不出镜。

- `host` 使用 `take:"explain"` 或 `take:{"id":"explain","offset":0.5}`，入点以秒计。默认驱动本拍完整语音。伪双机位给同一底片连续切换 `zoom`（1 至 1.12）。可加短 `concept:{"label":"RESULT","title":"12 rows"}`。已对口型的外部视频设 `take:{"assetId":"talk","crop":[720,180,480,480],"sourceFrame":1}`，人脸框基于 1920 × 1080。每段连续讲师讲话至少两秒，给独立同步检测足够信息。
- `capture` 写 title、assetId、proof。素材必须在该次实操的 screen 列表中。初始取景 `initial` 及 `focus:[{"at":8,"view":[200,80,900,300],"box":[380,160,200,35],"travel":14}]` 使用原图左上角和宽高。放大、指针与标注同步移动。让字大到观众能跟做，保持目标完整。
- `terminal` 需要命令执行回执，不能使用 `--witness` 观察记录。`rows` 按零基行选取原始输出。展示命令须与实际调用一致，省去可执行文件目录及 `.exe`。含敏感参数时省略 command，仅显示安全的结果行。不要改写结果。可加 `result:{"row":1,"field":2,"at":"the result"}` 在旁边放大原始输出。row 是原始输出行号，field 是按空白切分的字段号，均从 0 起。若有十六进制色号字段，可填写 swatchField。结果卡和画中画共用同一位置，二选一。命令及输出合计最多 7 行，每行最多 54 个码点（含命令前的 `$` 和空格），带结果卡或画中画时缩至 38 个。检查终端打字速度和最后一行停留时间。
- `broll` 写 assetId、sourceFrame 和 transitionFrames，使用 30 fps 视频。先用现有真实画面、程序化演示或本地镜头。
- `scene` 指定 scene 名称和可选 data。美术代码唯一原稿放 `scripts/Art.tsx`。首次使用或改动原稿后，先审核全部代码，再在本次 prepare、preview 或 build 显式加 `--use-project-art`，将核准版本绑定到隔离的渲染目录。不要从外部清单自动运行脚本。以影片目录为基准引用 `../../core` 和 `../../styles/studio-host`。导出 `art: TutorialArt`，含 scenes 和可选 manifest。接口见 [TutorialArt](../../template/src/styles/studio-host/tutorial.tsx)。按 `useFilm().frame` 驱动动画，复用现有程序化组件。登记实际关键文字、拟音及动作。
- capture、terminal、scene 可选 `hostPip`，格式同 take。画面留出右下角 400 × 225 的空间。字幕位于 x 110–1810、y 816–1036，讲师面部保护区为 x 540–1380、y 120–740。

## 执行与交付

```sh
node scripts/a2v.mjs studio voice --project PROJECT
node scripts/a2v.mjs studio preview --project PROJECT
node scripts/a2v.mjs studio build --project PROJECT
node scripts/a2v.mjs studio check --project PROJECT
```

voice 生成干声与对齐。prepare 只到素材登记、时间轴和 lint。preview 另出 `FILM/lookdev_sheet.jpg`。build 自动串起前置步骤、渲染、共用 check、章节封装、唇形、字幕、人脸及音轨核验，通过后才更新顶层文件。check 核对同代次的成片时不重新生成讲师或重渲 MP4。它会新建 `work/inspection-*` 并更新质量报告。若尚未封装该代次，通过复验后会发布到工程顶层。检查 `work/studio-quality.json`、`FILM/contact.jpg`、整片及练习。内置教程只把镜头实际引用的视频帧按顺序解码成无损 PNG，按原帧号合成，原始视频继续用于验收。制作及复验期间需临时展开帧序列，长片开工前检查工作盘余量。若出现取帧失败或人脸误差，先对照原片检查报错帧及相邻帧，核对素材帧率、时长和剪辑入点，再重新构建。不要把未通过的中间文件当成交付。插入错词、截断、嘴部抖动、泄露资料或误导性实操都要修正。模型分数不等同于人看过。失败时保留原成片，依据报错修正输入后重新构建。

### 渲染空间与版本恢复

Windows 上新建教程默认用 `--storage library`。成片、原稿、配乐、素材和验收证据留在工程内，渲染缓存用私有库的 `render-cache` 目录。可从 `work/studio-owner.json` 读取 `cache`，其下的 `film` 即 `FILM`。不要改写该记录，复验时使用同一份私有库。原工程和其他平台默认沿用 `work/film`，建项时用 `--storage project` 可明确选择工程内存储。

## 验收后精简

新建教程默认使用 `--retention compact`。新版本通过交付检查后，先把浏览器渲染包归档到 `FILM/.generations/UUID/studio-replay/`。在临时目录里从原始视频重新解码所需 PNG，从保留的混音恢复音轨，并核对整个渲染包的 SHA-256。只有重建结果与验收时逐字节相同，才移除展开副本。节省量按文件字节数记录在 `[studio] compact` 行。空间不足、文件改过或无法验证时，保留原件并提示原因。成片、字幕、原素材、讲师片段、练习、脚本、时间轴、声音和验收记录照常保存。

`studio check` 和 `check --film` 自动在临时目录重建渲染包，验完即清。继续使用相同的 FFmpeg 解码和 PNG 编码环境。更换版本后若哈希不同，保留归档，切回原工具版本再验。长期基准或要原样迁移的工程，在 `studio init` 时指定 `--retention full` 保留展开的帧目录。`--storage` 只选择渲染目录的位置。

```sh
node scripts/a2v.mjs studio compact --project PROJECT --dry-run
node scripts/a2v.mjs studio compact --project PROJECT
node scripts/a2v.mjs studio compact --project PROJECT --history --dry-run
node scripts/a2v.mjs studio restore --project PROJECT --generation UUID
```

旧工程可手动精简。默认只处理当前验收通过的渲染。加 `--history` 会纳入本工程有独立验收记录且仍在渲染目录中的历史版本。去掉 `--dry-run` 才会写入。`studio restore` 会将指定版本完整展开，既有顶层成片不变。UUID 见 `work/inspection-*/quality.json` 的 `generation` 字段。

私有库保留最近两个通过验收的渲染版本。更早的版本按文件内容去重，保留每版的恢复清单。未通过、未登记及已改动的版本不自动清理。归档仍包含唯一的文件内容，保存整个缓存目录，并为新素材、复验和重建预留临时空间。旧版没有 `retention` 设置的工程仍沿用原保存方式。

### 复验和归档

- 同一工程复验用 `node scripts/a2v.mjs studio check --project PROJECT`。`--project` 指向包含 `scripts/studio.json` 的根目录。通用 `check --film` 只检查内部影片，无法替代教程交付检查。
- 工程绝对路径参与渲染目录命名。保持原路径、工程及关联的完整渲染目录、全部输入和 `FILM/film.json` 中 `filmFile` 所在的 `template/src/films/` 子目录。该子目录由工具维护，Git 默认忽略。迁移前单独备份并在副本验证，不能只复制 MP4 或只克隆仓库。新增选题用新工程，避免覆盖已通过的成片。
- 只有获得发布授权后才能对外提供文件。可单独选择工程顶层的 `<slug>.mp4`、`cover.jpg`、`<slug>.en.srt`、`<slug>.bilingual.srt`、`chapters.txt` 和已启用的 `<slug>-practice.zip`。分享前检查练习包内的文件。原始音色锚点、肖像、模型和实操回执留在本地。

## 本地讲师与运行环境

Windows 库在用户目录的 `AppData/Local/anything2video`，其他平台默认取 XDG 数据目录下的 anything2video。用 `A2V_STUDIO_HOME` 切换整库。将已授权讲师的 `presenter.json`、肖像、干净的参考录音及底片放在独立目录。清单字段为 version 1、id、license、portrait、anchor、anchorText 及 takes（每项含 id、expression、video、可选 audio、crop）。运行 `node scripts/a2v.mjs studio enroll --from DIR`。导入记录 SHA-256，读取时复核。同名禁止覆盖，更新用新版本 ID。保留原始帧率和旧台词作参考，驱动时仅使用视频。

`node scripts/a2v.mjs doctor` 核对通用模板依赖。`studio presenters` 检查讲师库。换机器、音色或模型后先用实际台词验证语音、驱动和同步检测。即使用外部已驱动视频，讲师出镜和画中画仍要跑 SyncNet。无出镜时跳过口型检测。

工作流优先离线。渲染和封装用 template 的原有依赖。库内 `engines/speech` 维护独立 uv 环境、Qwen 目录下的 Qwen3-TTS 12Hz 1.7B Base。LatentSync 1.6 在 `engines/latent` 下使用 upstream、vae 和 checkpoints（含 whisper/tiny.pt）。SyncNet 使用 `engines/syncnet/SyncNetModel.py` 与 `syncnet_v2.model`。WhisperX 环境位于 `engines/align`，模型缓存位于 cache/torch/align、cache/asr 和 cache/nltk。驱动和同步检测默认复用本地 GPU 环境，仅读取各自的模型。可用 `A2V_STUDIO_SPEECH_PYTHON`、`A2V_STUDIO_DRIVE_PYTHON`、`A2V_STUDIO_ALIGN_PYTHON` 和 `A2V_STUDIO_SYNC_PYTHON` 分别替换解释器。缺模型、无 CUDA、无授权时明确指出缺口。可以提供外部 WAV、时间轴或已驱动视频；如需另用[云端 Notebook](colab/studio_host_pipeline.ipynb)请先核对授权和运行条件。
