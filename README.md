# anything2video v9

**用代码把一个故事、一篇文档或一段产品演示做成动画。** AI Agent 写脚本，用 Remotion 逐镜头编排画面和声音，导出 16:9（1920 × 1080）30 fps 的高清 MP4。

[本地试看](#开始体验) · [风格目录](#style-catalog) · [数字人教程](styles/studio-host/TUTORIAL.md) · [审分镜](#正式渲染前审分镜) · [Agent 用法](SKILL.md)

<p align="center">
  <a href="https://raw.githubusercontent.com/solplum/anything2video/main/samples/previews/particle-echo.mp4" title="下载 720p 有声预览 · 14 秒"><img src="samples/previews/particle-echo.webp" width="84%" alt="《深渊眨了一下眼》动画。鲸鸣照亮海底石笋，黑暗中睁开一只巨眼。"></a>
</p>
<p align="center">
  <a href="https://github.com/solplum/anything2video/releases/tag/films-particle-echo" title="查看原片和 SHA-256 校验清单">1080p 原片</a> · <a href="https://github.com/solplum/anything2video/releases/download/films-particle-echo/particle-echo.mp4" title="下载 1080p 原片 · 14 秒 · 1920 × 1080">深渊眨了一下眼</a><br>
  深渊眨了一下眼 C++ 版 · <a href="https://github.com/solplum/anything2video/releases/download/films-particle-echo/abyss-4k.mp4" title="下载独立渲染版 · 3840 × 2160">4K</a> · <a href="https://github.com/solplum/anything2video/releases/download/films-particle-echo/abyss.mp4" title="下载独立渲染版 · 1920 × 1080">1080p</a>
</p>

《深渊眨了一下眼》（14 秒）里，鲸鸣停下，海底的石笋开始合拢。短片用[粒子显影](styles/particle-echo/STYLE.md)逐帧绘制，鲸尾和光线的运动由代码控制。

## 开始体验

### 在本地试看内置示范片

安装 Git 和 Node.js。建议使用 Node.js 22.12 或更高版本，使用 20.x 时请选择 20.19 或更高的小版本。首次安装可运行以下命令，无需 API Key。已有依赖时，在源码目录执行最后一行即可。若要预览特定分支，请给下方的 `git clone` 增加 `--branch <分支名>`。

```bash
git clone --depth 1 https://github.com/solplum/anything2video.git
cd anything2video
npm ci --prefix template
npm --prefix template run studio
```

Windows 上若打包时出现 `EPERM realpath`，先检查 `template/public/hanzi`。它应当是指向 `../node_modules/hanzi-writer-data` 的目录符号链接。若 Git 在依赖安装前创建了文件链接，请在安装完成后按原目标重建目录链接，保留字库。

在 Remotion Studio 左侧选择风格 ID，播放或拖动时间轴。可以从这三部开始。

| 想看什么 | 在 Studio 选择 | 看哪一刻 |
| --- | --- | --- |
| [深海怪谈](styles/particle-echo/DEMO.md) | `particle-echo` | 鲸鸣停下，镜头后撤，刚才的石笋翻成了睫毛。 |
| [产品发布](styles/prism-sizzle/DEMO.md) | `prism-sizzle` | 机械光圈打开后，三栏画面跟着鼓点交替展开。 |
| [穿画漫游](template/src/demos/epoch-gallery/Film.tsx) | `epoch-gallery` | 主角跨过画框，身上的笔触也随之改变。 |

《深渊眨了一下眼》是内置示范片，[可按步骤重渲](styles/particle-echo/DEMO.md)。粒子显影需要支持浮点渲染目标的 WebGL 2。

### 制作自己的视频

准备好 FFmpeg、ffprobe 和 uv，在仓库根目录同步 Python 环境并运行自检。

```bash
uv sync --project template
node scripts/a2v.mjs doctor
```

将 [SKILL.md](SKILL.md) 加载到支持技能的 AI Agent 后，可以给它一句话，也可以附上网页、PDF、Markdown、GitHub 仓库或本地代码目录。例如，指定黑板风格解释一个原理，或让 Agent 为怪谈挑选画风。

```text
/anything2video 为什么天空是蓝色的 [chalkboard]
/anything2video 古井里的回声总比我先开口，做成一支没有旁白的短片
/anything2video 用 D 做一期照片取色教程，英文口播，中英双语字幕，配背景音乐
```

用 `studio-host` 制作横屏数字人教程。先运行 `node scripts/a2v.mjs studio guide` 查看[制作指南](styles/studio-host/TUTORIAL.md)，再用 `node scripts/a2v.mjs studio presenters` 核对本机讲师。D 是默认的本地讲师 ID，公开仓库不含人物素材或模型权重。还没配置讲师时，可以先在 Remotion Studio 中查看[离线双语字幕演示](styles/studio-host/DEMO.md)。

只想看推荐结果时，在命令行运行下面的命令。`cast` 会给出推荐理由，这个例子会选中 `particle-echo`。制作新片时，Agent 会按题材另写脚本和 `Film.tsx`。

```bash
node scripts/a2v.mjs cast --topic "古井里的回声总比我先开口"
```

<details>
<summary>画幅、配音、配乐和素材选项</summary>

- **画幅与时长**　标准画幅为 1920 × 1080（16:9，30 fps）。标准口播通常为 45 到 60 秒，长片可选 `--duration long`。4.5 到 20 秒的纯视觉短片使用 `--duration short --narration-mode visual-only`。
- **旁白与字幕**　支持多语言。口播可用联网的 Edge TTS、MiniMax、OpenAI、ElevenLabs 或在 `voice` 阶段用 `--tts audio --voice-file <wav>` 导入干声。已有配套时间轴时可加 `--timeline-file <path>`。自动选择配音时，配置了 `MINIMAX_API_KEY` 就优先使用 MiniMax，否则使用 Edge TTS。也可以用 `--tts none` 关闭配音，纯视觉片仍可保留音乐和拟音。
- **配乐与拟音**　可按情绪从随库曲目中选曲，用 `--music <segments.json>` 指定分段，或通过 `beat-segments` 和 `script.beats[*].score` 让配乐跟随段落。支持 `synth:<era>`、`bgm:<mood>` 和外部音轨。口播时可压低背景音乐。
- **自带素材**　截图、录屏等可用 `--allow-real-assets --assets-dir <dir>` 导入。[棱镜展映](styles/prism-sizzle/STYLE.md)支持视频片段和鼓点同步。水墨国风与史画视差可使用分层立绘，生成配图需显式开启 `--allow-ai-images`。

</details>

<details>
<summary>编写镜头与检查成片</summary>

- **镜头**　新片复用[风格组件](template/src/styles/)，按当前帧号计算动作。可直接参考[鲸的运动轨迹](template/src/demos/particle-echo/paths.ts)、[水母的伞盖和触须](template/src/styles/particle-echo/presets/medusa.ts)以及[示范片镜头代码](template/src/demos/particle-echo/Film.tsx)。
- **叙事**　[共用组件](template/src/core/narrative/)提供时地标记、剧情简报、分幕调色、遮挡转场和动作停顿。各风格的字幕、旁白及音乐默认值见 [StyleContract](template/src/core/styleContracts.ts)。
- **验收**　`node scripts/a2v.mjs check --film <runDir>` 对导出的文件做 9 项检查，覆盖音画同步、响度、字幕可读性、画面停滞和抽帧一致性等。报告会区分错误和提示，`--strict` 会将提示也作为失败处理。最后仍需观看成片，确认角色动作和镜头节奏。

更多入口见 [Agent 指令](AGENTS.md)、[风格目录](styles/catalog.json)、[检查逻辑](scripts/lib/check.mjs) 和 `node scripts/a2v.mjs schema`。也可在本地用浏览器打开 [samples/index.html](samples/index.html)，按视觉世界筛选海报。

</details>

<a id="style-catalog"></a>

<!-- style-catalog:start -->
## 8 个视觉世界 · 26 种风格

### 手造物理介质（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/chalkboard.jpg" width="260" alt="板书讲解 预览"> | **板书讲解** | 教室深绿哑光黑板与真实粉笔笔顺书写，粉笔尘爆、擦除重写与推拉板推进课堂推演 | `chalkboard` | [index.ts](template/src/styles/chalkboard/index.ts) |
| <img src="samples/posters/paper-collage.jpg" width="260" alt="纸艺拼贴 预览"> | **纸艺拼贴** | 多层视差撕边纸面、立体折页弹出与定格层叠，12fps 手工步进叠合 30fps 平滑镜头（内置版画套印皮肤） | `paper-collage` | [index.ts](template/src/styles/paper-collage/index.ts) |
| <img src="samples/posters/popup-book.jpg" width="260" alt="手工立体书 预览"> | **手工立体书** | Remotion + Three.js 实拍级折叠立体书舞台，哑光纤维卡纸、物理折痕弹起、十字插接树、折纸亭台与暖色柔影移轴微距 | `popup-book` | [index.ts](template/src/styles/popup-book/index.ts) |

### 东方美学与戏影（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/guofeng.jpg" width="260" alt="水墨国风 预览"> | **水墨国风** | 宣纸留白长卷横移，毛笔按笔顺含湿边晕染、水墨云团与朱砂印章定论 | `guofeng` | [index.ts](template/src/styles/guofeng/index.ts) |
| <img src="samples/posters/shadow-puppet.jpg" width="260" alt="皮影戏台 预览"> | **皮影戏台** | 暖黄油纸背光幕布与镂空彩绘关节剪影，点光源投影偏移、竹签操控配锣鼓梆子拟音 | `shadow-puppet` | [index.ts](template/src/styles/shadow-puppet/index.ts) |
| <img src="samples/posters/mineral-scroll.jpg" width="260" alt="青绿重彩绘卷 预览"> | **青绿重彩绘卷** | 石青石绿与朱砂构成的东方矿物重彩绘卷，立体层叠山海、急加速俯冲与冲击震颤、前景掠过转场及跨时代匹配剪辑 | `mineral-scroll` | [index.ts](template/src/styles/mineral-scroll/index.ts) |

### 漫画、动画与游戏世界（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/jojo.jpg" width="260" alt="硬派漫画 预览"> | **硬派漫画** | 倾斜分镜撕裂、高对比撞色、粗黑速度线网点、立体拟声词砸屏与瞬间反色冻结特写 | `jojo` | [index.ts](template/src/styles/jojo/index.ts) |
| <img src="samples/posters/pixel-rpg.jpg" width="260" alt="像素游戏 预览"> | **像素游戏** | 16-bit 整数近邻缩放点阵、RPG 对话框、血条装备栏、战术走格寻路与 Chiptune 音效 | `pixel-rpg` | [index.ts](template/src/styles/pixel-rpg/index.ts) |
| <img src="samples/posters/cel-cartoon.jpg" width="260" alt="赛璐璐科普 预览"> | **赛璐璐科普** | 手绘描边赛璐璐动画、十二法则挤压拉伸预备过冲、12fps 沸腾抖线与宏观微观缩放 | `cel-cartoon` | [index.ts](template/src/styles/cel-cartoon/index.ts) |

### 平面排版与精密制图（2 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/kinetic-type.jpg" width="260" alt="重音大字 预览"> | **重音大字** | 字就是演员：米白黑朱红三色硬切推页，静态节拍卡点砸入、穿字母内孔与色带推屏 | `kinetic-type` | [index.ts](template/src/styles/kinetic-type/index.ts) |
| <img src="samples/posters/sketch-plotter.jpg" width="260" alt="精密线稿 预览"> | **精密线稿** | 方格制图纸单线生长、机械绘图仪步进轨迹、荧光笔透明批注与精密引线尺寸标注 | `sketch-plotter` | [index.ts](template/src/styles/sketch-plotter/index.ts) |

### 精密工程、理科与 3D 实体（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/anatomy.jpg" width="260" alt="精密结构拆解 预览"> | **精密结构拆解** | Remotion + Three.js 精密 3D 剖视与轴向爆炸分解，游标卡尺读数、局部透视高光与工程引线 | `anatomy` | [index.ts](template/src/styles/anatomy/index.ts) |
| <img src="samples/posters/math-field.jpg" width="260" alt="深空数理 预览"> | **深空数理** | 极净深空画布上的坐标网格形变、公式项平滑迁移与向量场、波形和概率分布实时演化 | `math-field` | [index.ts](template/src/styles/math-field/index.ts) |
| <img src="samples/posters/diorama.jpg" width="260" alt="微缩沙盘 预览"> | **微缩沙盘** | Remotion + Three.js 移轴景深微缩模型世界，磨砂粘土与柔和顶光，可选 Blender 写实底片 | `diorama` | [index.ts](template/src/styles/diorama/index.ts) |

### 真实媒介与电影叙事（4 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/glass-product.jpg" width="260" alt="产品实演 预览"> | **产品实演** | 光学玻璃空间、悬浮窗口推拉、鼠标聚光灯、代码高亮与数据流联动，支持嵌入真实截图与 CRT 终端皮肤 | `glass-product` | [index.ts](template/src/styles/glass-product/index.ts) |
| <img src="samples/posters/noir-cinema.jpg" width="260" alt="胶片电影 预览"> | **胶片电影** | 高反差黑白光影、百叶窗光柱、老胶片颗粒划痕、默片插卡字幕、宽银幕遮幅与蒙太奇剪辑 | `noir-cinema` | [index.ts](template/src/styles/noir-cinema/index.ts) |
| <img src="samples/posters/prism-sizzle.jpg" width="260" alt="棱镜展映 预览"> | **棱镜展映** | 多格手风琴快剪、极性色散破屏、Bento 模块化信息网格与光学光圈扫光转场，融合潮流 Showreel 爆发力与商业发布会密度 | `prism-sizzle` | [index.ts](template/src/styles/prism-sizzle/index.ts) |
| <img src="samples/posters/studio-host.svg" width="260" alt="演播室数字人 预览"> | **演播室数字人** | 英文讲师出镜讲解科普与 AI 工具，双语浮层逐词点亮，实拍、概念镜头与终端操作按讲解切换。 | `studio-host` | [index.ts](template/src/styles/studio-host/index.ts) |

### 历史与地缘叙事（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/war-chronicle.jpg" width="260" alt="史图兵推 预览"> | **史图兵推** | 离线矢量分层晕渲历史地图、对数抛物线飞掠镜头、Minard 兵力流向箭、战线推移与兵棋碰撞推演 | `war-chronicle` | [index.ts](template/src/styles/war-chronicle/index.ts) |
| <img src="samples/posters/archival-parallax.jpg" width="260" alt="史画视差 预览"> | **史画视差** | 2.5D 多平面视差舞台、前景人物中景史料远景烟云推进、Ken Burns 慢推拉与红线证据墙场景 | `archival-parallax` | [index.ts](template/src/styles/archival-parallax/index.ts) |
| <img src="samples/posters/epoch-gallery.jpg" width="260" alt="策展展廊 预览"> | **策展展廊** | 博物馆连续展墙与跨时代门户长卷，主角过框实时变换媒介画风，位置触发环境互动与分时代配器变奏，终章总览墙拉远反转 | `epoch-gallery` | [index.ts](template/src/styles/epoch-gallery/index.ts) |

### 故事剧场与漫剧叙事（5 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/silhouette-cinema.jpg" width="260" alt="光影剪影剧场 预览"> | **光影剪影剧场** | 暮色低多边形山脊与高反差背光人物剪影，暖金轮廓逆光边、景深火星光斑、分幕调色与诗意衬线时地戳 | `silhouette-cinema` | [index.ts](template/src/styles/silhouette-cinema/index.ts) |
| <img src="samples/posters/sci-fi-chronicle.jpg" width="260" alt="星海文明推演 预览"> | **星海文明推演** | 舰队、行星、战术图与工程蓝图推演文明兴衰。天文观测可用机械光圈、动态日冕和双重遮掩演绎真实任务。 | `sci-fi-chronicle` | [index.ts](template/src/styles/sci-fi-chronicle/index.ts) |
| <img src="samples/posters/storybook-life.jpg" width="260" alt="现实绘本故事 预览"> | **现实绘本故事** | 冷夜柔焦背景对比暖钨丝台灯光池，无线条二阶赛璐璐人物、倾斜证书手机实物拼贴与金色高亮字幕 | `storybook-life` | [index.ts](template/src/styles/storybook-life/index.ts) |
| <img src="samples/posters/particle-echo.jpg" width="260" alt="粒子显影 预览"> | **粒子显影** | 银白微粒沿生物曲面游移，金色回声照出黑暗中的地貌，镜头拉远揭开巨物真身 | `particle-echo` | [index.ts](template/src/styles/particle-echo/index.ts) |
| <img src="samples/posters/epic-donghua.jpg" width="260" alt="国漫史诗 预览"> | **国漫史诗** | 从风雨中的见证者切入，借眨眼转场和瞳中倒影引出人物，再用冷暖交替的群像与动态题图收尾 | `epic-donghua` | [index.ts](template/src/styles/epic-donghua/index.ts) |

<!-- style-catalog:end -->

旧风格 ID `print`、`woodcut-print`、`archive-dossier`、`retro-crt`、`flat`、`sketch`、`dark-tech` 仍可作为别名使用。v9 已下架 `sand`（沙画）。

## 正式渲染前审分镜

`voice` 完成且影片代码就绪后，运行 `node scripts/a2v.mjs storyboard --film <runDir>`，查看 `storyboard_grid.jpg` 和 `storyboard/` 下的原图。确认后在同一命令末尾加 `--approve`。用 `init --storyboard` 创建的影片在脚本、时间轴或影片源码变化后需要重新审片。

每段默认取中间帧。如果一段有多个镜头，在 `buildManifest` 中用 `manifest.shotStarts(...plan.shots.map(shot => shot.fromFrame))` 登记每次切镜的首帧，也可直接写 `manifest.shotStarts(45, 96)`。工具会为每个已登记的镜头取中间帧。`getMatchCutBoundaries` 会自动登记快切，音效不会触发分镜取样。

- `storyboard.json` 中的 `shot.from` 和 `shot.to` 从 1 开始，含首尾两帧。`frame` 是从 0 开始的 Remotion 帧号。`--times 2,4.5,8` 可按指定秒数取帧。
- 纯视觉片使用 `durationSec` 指定段长。`short` 为 4.5 到 20 秒，至少三段，每段至少 1.5 秒。`standard` 为 20 到 120 秒，`long` 为 60 到 360 秒。

**只重渲改动的段落。** 例如，已完整渲染过的鲸片如果只改了第三段，运行 `node scripts/a2v.mjs render --film <runDir> --beats B03` 即可。若改动影响多段，列出全部相关 ID，如 `--beats B01,B02`。其他 ID 和帧数未变的段落可复用原视频流。旧片切点缺少独立关键帧时，首次复用需要重编码，具体段落记录在 `render.meta.json` 的 `incremental.reencodedBeats` 中。

## 输出文件与机器规范

通用制作流默认写入 `runs/<slug>/<style>/`，包括 MP4、同名 `.srt` 主字幕、`poster.jpg`、`contact.jpg`、`richness_strip.jpg` 和 `report.json`。时间轴含译文时另存 `.bilingual.srt`。`studio build --project <目录>` 的交付文件直接放在该工程顶层，渲染目录以初始化时的输出为准。Windows 新工程默认放在私有库 `render-cache` 下，原工程仍用 `work/film/`。新建数字人教程通过验收后默认精简渲染包，复验时自动重建并核对原始摘要。要保留完整展开的基准，建项时用 `--retention full`。旧工程可用 `studio compact --project <目录> --dry-run` 预览，详见[归档与恢复](styles/studio-host/TUTORIAL.md#验收后精简)。

**复验旧片时请保留完整制作目录，包括隐藏的 `.generations/`。** 更新依赖后运行 `npm ci --prefix template`，再执行 `node scripts/a2v.mjs check --film <runDir>`。从 Remotion 4.0.507 升至 4.0.540 后，可复验使用上一版锁文件且已通过验收的归档。复验会核对原始文件、合成设置和历史抽帧的 SHA-256。未验证过的锁文件组合、缺少原验收报告或抽帧不一致都会导致跨版本复验失败。

在渲染前运行 `node scripts/a2v.mjs lint --film <runDir>` 预检。运行 `node scripts/a2v.mjs --help` 查看命令列表，`node scripts/a2v.mjs schema` 查看契约。例如，`node scripts/a2v.mjs studio --help` 列出教程命令。`doctor`、`catalog`、`index` 直接执行，不接受参数。

## 许可

代码与文档采用 [MIT](LICENSE) 许可。第三方字库、汉字笔画与离线地理矢量数据许可见 [LICENSE-THIRDPARTY](LICENSE-THIRDPARTY/)，内置背景音乐版权清单见 [assets/audio/ATTRIBUTION.md](assets/audio/ATTRIBUTION.md)。
