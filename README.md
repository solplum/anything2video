# anything2video v9

给一个主题、小说桥段、网页、PDF 或代码仓库，可指定或由系统自动匹配一种物理视觉风格。AI Agent 会先查阅资料或梳理故事分幕，撰写脚本，再用 Remotion 为这部片单独编写画面代码，导出带旁白、拟音、配乐和字幕的 30 fps MP4 视频。

v9 正式升级为 **「科普解释 + 故事/小说漫剧双引擎」**：全套包含 8 个视觉世界共 23 种风格，覆盖手造介质、东方美学、漫游动画、排版制图、3D 精密工程、真实电影、历史兵推、策展展廊（`epoch-gallery`）、商业宣传片（`prism-sizzle`）与故事剧场。内置声明式 `StyleContract`（按风格原生媒介契约决定 `subtitleMode: 'band'|'none'` 全屏无字幕带、`narrationMode` 无旁白视觉节奏与 `scoreMode`）、共享叙事底座（时空编年章、成长/对抗数值 HUD、剧情简报条、分幕情绪调色板）、4 个纯代码故事漫剧风格、3 项既有风格叙事扩展、按选题自动选角（`a2v cast` 或省略 `--style`），以及物理动效内核与 9 项成品自动验收门禁。

[风格展廊](samples/index.html) · [Skill 入口](SKILL.md) · [风格元数据](styles/catalog.json) · [Agent 指令](AGENTS.md) · `node scripts/a2v.mjs schema`

## 你丢给它什么，它产出什么

你可以只给一句话直接出片，也可以把小说梗概、真实史料或技术文档交进来做深做透。

- **双引擎创作题材。** 既支持原理拆解、源码导读、历史兵推与产品演示，也支持人物传记、硬科幻推演、现实成长叙事与系统流网文漫剧。省略 `--style` 时由 `a2v cast` 自动识别题材选角并匹配画风。
- **输入内容。** 最简只需一个主题。需要依据现成资料创作时，可显式导入网页 URL、PDF、Markdown、GitHub 仓库、本地代码目录、真实截图、AI 分层立绘（`--allow-ai-images`）或自带配音干声。
- **视频规格与音频模式。** 默认输出 1920×1080 的 16:9 横屏、45 到 60 秒中文成片，也可切换 1080×1920 的 9:16 竖屏、2 到 5 分钟长片及多语言。配音支持免费 Edge TTS、云端配音、`--voice-file` 自带干声及 `--tts none`（静默字幕或按风格契约自动适配的无旁白全屏视觉叙事）；背景音乐支持整曲自动适配、`--music <segments.json>` 显式分段以及按节拍 `beat-segments`（`script.beats[*].score`，支持 `synth:<era>` 同动机分时代配乐、`bgm:<mood>` 与外部音轨）交叉淡化混音。
- **交付内容。** 成片包含原生分辨率 30 fps MP4、外挂 `.srt` 字幕、脚本、封面海报和抽帧预览图。音频部分同时混合旁白、贴合动作的拟音（含故事转场、雷达、雨滴等拟音族），以及在说话时自动压低音量的背景音乐。

## 为什么比普通 AI 视频更靠谱

幻灯片工具容易千篇一律，文生视频常出现文字乱码、图形变形和画面闪烁。anything2video 用定制代码、共享叙事原语和自动验收解决这些问题。

- **画面按脚本现写，字清图准。** 每部片都会单独编写 Remotion 场景代码，不为不同主题硬套同一套版式。板书、水墨按真实笔顺书写，历史地图按离线矢量投影绘制，图表、3D 模型与绘本角色按精确坐标运动，放大看也不糊不错字。
- **科普与漫剧共用结构化叙事底座。** 内置时空编年章、实时成长/对抗数值 HUD、剧情简报条、里程碑卡与分幕情绪调色板；为 `silhouette-cinema`、`storybook-life`、`sci-fi-chronicle` 与 `popup-book` 提供共享视听张力原语（屏息 Ma、图形化正负反相冲击帧、前景遮挡与特写插镜）；除 `silhouette-cinema`、`sci-fi-chronicle`、`storybook-life` 和 `particle-echo` 四个纯代码叙事风格外，`epoch-gallery` 策展展廊默认以全屏无底部字幕带视觉叙事运行，支持跨画框门户实时变装 `PortalWindow`、坐标触发环境互动与分时代同动机配乐交叉淡化；`pixel-rpg` 新增人生模拟器/系统流模式，`popup-book` 独立呈现三维手工立体书剧场，`guofeng` 与 `archival-parallax` 支持水墨 2.5D 角色 PV 混合模式（仅在用户素材或 `--allow-ai-images` 授权下使用分层立绘）。
- **每一帧都稳定一致。** 画面只由当前帧号和固定参数计算。无论从头顺序渲染，还是拖动时间轴跳到任意一帧，像素结果都完全一致，不会闪屏或跑偏。
- **出片前自动过 9 项成品体检。** 渲染完成后运行 `node scripts/a2v.mjs check`，会自动核对实际导出的视频和音频，排查音画错位、音量爆音、黑屏静音、死帧停顿与空白闪帧，以及连续几秒一动不动的画面。它还会检查屏幕字号、停留可读时间、字幕区防遮挡、帧一致性、拟音落点和源码占位残留，并附带非阻断的视听张力诊断（`report.json.tension`）（阈值与口径见 `node scripts/a2v.mjs schema` 与 [scripts/lib/check.mjs](scripts/lib/check.mjs)）。
- **能先审分镜，也能只改其中一段。** 开启分镜模式后，可在正式渲染前先看关键画面并确认。改完镜头后，用 `node scripts/a2v.mjs render --film <runDir> --beats B01,B02` 指定所有受影响的段落。其余 ID 和帧数不变的段落直接复制原视频流，反复修改也不会累积压缩损失。旧片的切点若缺少独立关键帧，首次复用时仍需重编码，涉及的段落会列在 `render.meta.json` 的 `incremental.reencodedBeats` 中。
- **不用先买 API Key 就能上手。** 试看全部示范片只需 Node.js。制作自己的视频时，默认走联网免费的 Edge TTS 配音，并搭配随库附带的 5 首按情绪匹配的 Mixkit 可商用背景音乐。需要 MiniMax、OpenAI、ElevenLabs 配音，或 AI 配图、自带干声对齐、Blender 写实底片时，再按需配置。

## 开始体验

### 1. 免 API Key，在 Remotion Studio 试看 23 套示范片

此步骤只需 Node.js 20 及以上版本。在仓库根目录运行下面两条命令，启动 Remotion Studio。在左侧列表按风格 ID 切换，即可播放和拖动全部 23 部自带音频的示范片。

```bash
npm ci --prefix template
npm --prefix template run studio
```

选择 `particle-echo` 可观看 [粒子显影 · 深渊眨了一下眼](styles/particle-echo/DEMO.md)。鲸鸣点亮石笋，镜头拉远才看清它们是睫毛。这一风格适合怪谈、诡异自然现象和玄幻短片，默认使用全屏画面、拟音与配乐。参见 [创作方法与组件](styles/particle-echo/STYLE.md)。

如果只想先浏览静态画面，用浏览器打开 [风格展廊](samples/index.html) 即可按 8 个视觉世界筛选海报。

### 2. 用免费配音做你的第一部片

先准备 Node.js 20 及以上版本、FFmpeg、ffprobe 和 uv。装好模板依赖后，同步 Python 环境并运行环境自检。

```bash
uv sync --project template
node scripts/a2v.mjs doctor
```

核心检查通过后，在 AI Agent 中输入主题（可附带风格 ID，省略时自动选角），或使用 CLI `node scripts/a2v.mjs --help` 驱动制作流程。

```text
/anything2video 为什么天空是蓝色的 [chalkboard]
```

只提供主题和风格时，工具会按默认设置直接完成成片。未配置 `MINIMAX_API_KEY` 时，配音默认使用联网免费的 Edge TTS。配置了 `MINIMAX_API_KEY` 时，配音会自动切换到 MiniMax。

若需要命令行分步制作、输出 9:16 竖屏或长片、导入 PDF 与 GitHub 仓库或接入可选扩展，可运行 `node scripts/a2v.mjs doctor` 与 `node scripts/a2v.mjs <cmd> --help` 查看完整选项。

<!-- style-catalog:start -->
## 8 个视觉世界 · 23 种风格

### 手造物理介质（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/chalkboard.jpg" width="260" alt="板书讲解 预览"> | **板书讲解** | 教室深绿哑光黑板与真实粉笔笔顺书写，粉笔尘爆、擦除重写与推拉板推进课堂推演 | `chalkboard` | [index.ts](template/src/styles/chalkboard/index.ts) |
| <img src="samples/posters/paper-collage.jpg" width="260" alt="纸艺拼贴 预览"> | **纸艺拼贴** | 多层视差撕边纸面、立体折页弹出与定格层叠，12fps 手工步进叠合 30fps 平滑镜头（内置版画套印皮肤） | `paper-collage` | [index.ts](template/src/styles/paper-collage/index.ts) |
| <img src="samples/posters/popup-book.jpg" width="260" alt="手工立体书 预览"> | **手工立体书** | Remotion + Three.js 实拍级折叠立体书舞台，哑光纤维卡纸、物理折痕弹起、十字插接树、折纸亭台与暖色柔影移轴微距 | `popup-book` | [index.ts](template/src/styles/popup-book/index.ts) |

### 东方美学与戏影（2 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/guofeng.jpg" width="260" alt="水墨国风 预览"> | **水墨国风** | 宣纸留白长卷横移，毛笔按笔顺含湿边晕染、水墨云团与朱砂印章定论 | `guofeng` | [index.ts](template/src/styles/guofeng/index.ts) |
| <img src="samples/posters/shadow-puppet.jpg" width="260" alt="皮影戏台 预览"> | **皮影戏台** | 暖黄油纸背光幕布与镂空彩绘关节剪影，点光源投影偏移、竹签操控配锣鼓梆子拟音 | `shadow-puppet` | [index.ts](template/src/styles/shadow-puppet/index.ts) |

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

### 真实媒介与电影叙事（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/glass-product.jpg" width="260" alt="产品实演 预览"> | **产品实演** | 光学玻璃空间、悬浮窗口推拉、鼠标聚光灯、代码高亮与数据流联动，支持嵌入真实截图与 CRT 终端皮肤 | `glass-product` | [index.ts](template/src/styles/glass-product/index.ts) |
| <img src="samples/posters/noir-cinema.jpg" width="260" alt="胶片电影 预览"> | **胶片电影** | 高反差黑白光影、百叶窗光柱、老胶片颗粒划痕、默片插卡字幕、宽银幕遮幅与蒙太奇剪辑 | `noir-cinema` | [index.ts](template/src/styles/noir-cinema/index.ts) |
| <img src="samples/posters/prism-sizzle.jpg" width="260" alt="棱镜展映 预览"> | **棱镜展映** | 多格手风琴快剪、极性色散破屏、Bento 模块化信息网格与光学光圈扫光转场，融合潮流 Showreel 爆发力与商业发布会密度 | `prism-sizzle` | [index.ts](template/src/styles/prism-sizzle/index.ts) |

### 历史与地缘叙事（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/war-chronicle.jpg" width="260" alt="史图兵推 预览"> | **史图兵推** | 离线矢量分层晕渲历史地图、对数抛物线飞掠镜头、Minard 兵力流向箭、战线推移与兵棋碰撞推演 | `war-chronicle` | [index.ts](template/src/styles/war-chronicle/index.ts) |
| <img src="samples/posters/archival-parallax.jpg" width="260" alt="史画视差 预览"> | **史画视差** | 2.5D 多平面视差舞台、前景人物中景史料远景烟云推进、Ken Burns 慢推拉与红线证据墙场景 | `archival-parallax` | [index.ts](template/src/styles/archival-parallax/index.ts) |
| <img src="samples/posters/epoch-gallery.jpg" width="260" alt="策展展廊 预览"> | **策展展廊** | 博物馆连续展墙与跨时代门户长卷，主角过框实时变换媒介画风，位置触发环境互动与分时代配器变奏，终章总览墙拉远反转 | `epoch-gallery` | [index.ts](template/src/styles/epoch-gallery/index.ts) |

### 故事剧场与漫剧叙事（4 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 引擎源码 |
|---|---|---|---|---|
| <img src="samples/posters/silhouette-cinema.jpg" width="260" alt="光影剪影剧场 预览"> | **光影剪影剧场** | 暮色低多边形山脊与高反差背光人物剪影，暖金轮廓逆光边、景深火星光斑、分幕调色与诗意衬线时地戳 | `silhouette-cinema` | [index.ts](template/src/styles/silhouette-cinema/index.ts) |
| <img src="samples/posters/sci-fi-chronicle.jpg" width="260" alt="星海文明推演 预览"> | **星海文明推演** | 深空菲涅尔行星、贝塞尔三角舰队、战术海岸冲击图、工程蓝图四模态轮转与卡尔达肖夫实时对比 HUD | `sci-fi-chronicle` | [index.ts](template/src/styles/sci-fi-chronicle/index.ts) |
| <img src="samples/posters/storybook-life.jpg" width="260" alt="现实绘本故事 预览"> | **现实绘本故事** | 冷夜柔焦背景对比暖钨丝台灯光池，无线条二阶赛璐璐人物、倾斜证书手机实物拼贴与金色高亮字幕 | `storybook-life` | [index.ts](template/src/styles/storybook-life/index.ts) |
| <img src="samples/posters/particle-echo.jpg" width="260" alt="粒子显影 预览"> | **粒子显影** | 银白微粒沿生物曲面游移，金色回声照出黑暗中的地貌，镜头拉远揭开巨物真身 | `particle-echo` | [index.ts](template/src/styles/particle-echo/index.ts) |

<!-- style-catalog:end -->

旧版或合并后的风格 ID `print`、`woodcut-print`、`archive-dossier`、`retro-crt`、`flat`、`sketch`、`dark-tech` 仍可作为调用别名使用；`sand`（沙画）已在 v9 下架。

## 正式渲染前审分镜

在 `voice` 完成且影片代码就绪后运行 `node scripts/a2v.mjs storyboard --film <runDir>`，查看 `storyboard_grid.jpg` 和 `storyboard/` 下的原图。确认后加 `--approve`。开启 `init --storyboard` 的项目在脚本、时间轴或影片源码目录变化后要重新审片。

默认在每个段落和段内登记的每个镜头取中间帧。纯视觉片按 `durationSec` 校验时间轴。`init --duration short` 用于 4.5 到 20 秒的 `visual-only` 短片，至少三段，每段至少 1.5 秒。默认 `standard` 仍为 20 到 120 秒，`long` 为 60 到 360 秒。编写 `buildManifest` 时，用 `manifest.shotStarts(...plan.shots.map(shot => shot.fromFrame))` 登记机位表，也可以直接传入切换后的首帧，如 `manifest.shotStarts(45, 96)`。在此阶段调用 `getMatchCutBoundaries` 会自动登记快切。未登记段内切点的段落只取一张，不会从音效猜测切换位置。

`storyboard.json` 中默认预览的 `shot.from` 和 `shot.to` 从 1 开始，含首尾两帧，`frame` 为从 0 开始的 Remotion 帧号。手动传 `--times 2,4.5,8` 时只按指定秒数取帧。

## 输出文件与机器规范

默认输出目录为 `runs/<slug>/<style>/`，内含 `<slug>-<style>.mp4`、同名 `.srt` 字幕、`treatment.md`、`script.md`、`poster.jpg`、`contact.jpg`、`richness_strip.jpg` 和 `report.json`。

可通过 `node scripts/a2v.mjs schema`、`node scripts/a2v.mjs lint --film <runDir>` 与 `node scripts/a2v.mjs --help` 直接获取最新机器可读规范与预检。

## 许可

代码与文档采用 [MIT](LICENSE) 许可。第三方字库、汉字笔画与离线地理矢量数据许可见 [LICENSE-THIRDPARTY](LICENSE-THIRDPARTY/)，内置背景音乐版权清单见 [assets/audio/ATTRIBUTION.md](assets/audio/ATTRIBUTION.md)。
