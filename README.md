# anything2video v8.1

给一个主题、网页、PDF 或代码仓库，再选一种视觉风格。AI Agent 会先查阅资料、撰写脚本，再用 Remotion 为这部片单独编写画面代码，导出带旁白、拟音、配乐和字幕的 30 fps MP4 视频。

全套包含 7 个视觉世界共 20 种风格，从黑板粉笔、沙画和皮影，到像素游戏、3D 剖视和微缩沙盘。新增的历史与地缘叙事（`history-geo`）包含史图兵推与史画视差，可用地图讲述战事，也可用分层镜头细看古画和档案。

[风格展廊](samples/index.html) · [上手指南](docs/getting-started.md) · [创作技能](SKILL.md) · [导演法](DIRECTOR.md) · [技术契约](TECHNIQUE.md)

## 你丢给它什么，它产出什么

你可以只给一句话直接出片，也可以把现成材料交进来做深入讲解。

- **输入内容。** 最简只需一个主题和一种风格。需要依据现成资料创作时，可显式导入网页 URL、PDF、Markdown、GitHub 仓库、本地代码目录、真实截图或自带配音干声。
- **视频规格。** 默认输出 1920×1080 的 16:9 横屏、45 到 60 秒中文成片。需要时可切换 1080×1920 的 9:16 竖屏、2 到 5 分钟长视频，以及英文或其他语言。
- **交付内容。** 成片包含原生分辨率 30 fps MP4、外挂 `.srt` 字幕、脚本、封面海报和抽帧预览图。音频部分同时混合旁白、贴合动作的拟音，以及在说话时自动压低音量的背景音乐。

## 为什么比普通 AI 视频更靠谱

幻灯片工具容易千篇一律，文生视频常出现文字乱码、图形变形和画面闪烁。anything2video 用定制代码和自动验收解决这些问题。

- **画面按脚本现写，字清图准。** 每部片都会单独编写 Remotion 场景代码，不为不同主题硬套同一套版式。板书、水墨等手写风格按真实笔顺逐笔书写，历史地图按离线矢量投影绘制，图表、多平面古画和 3D 模型按精确坐标运动，放大看也不糊不错字。
- **每一帧都稳定一致。** 画面只由当前帧号和固定参数计算。无论从头顺序渲染，还是拖动时间轴跳到任意一帧，像素结果都完全一致，不会闪屏或跑偏。
- **出片前自动过 9 项成品体检。** 渲染完成后运行 `node scripts/a2v.mjs check`，会自动核对实际导出的视频和音频，排查音画错位、音量爆音、黑屏静音、死帧停顿与空白闪帧，以及连续几秒一动不动的画面。它还会检查屏幕字号、停留可读时间、字幕区防遮挡、帧一致性、拟音落点和源码占位残留。具体阈值见 [技术契约](TECHNIQUE.md)。
- **能先审分镜，也能只改其中一段。** 开启分镜模式后，可在正式渲染前先看关键画面并确认。成片出来后若想改某一句旁白或某一段镜头，可以只修改并重渲改动段，不用整部片推倒重做。
- **不用先买 API Key 就能上手。** 试看全部示范片只需 Node.js。制作自己的视频时，默认走联网免费的 Edge TTS 配音，并搭配随库附带的 5 首按情绪匹配的 Mixkit 可商用背景音乐。需要 MiniMax、OpenAI、ElevenLabs 配音，或 AI 配图、自带干声对齐、Blender 写实底片时，再按需配置。

## 开始体验

### 1. 免 API Key，在 Remotion Studio 试看 20 套示范片

此步骤只需 Node.js 20 及以上版本。在仓库根目录运行下面两条命令，启动 Remotion Studio。在左侧列表按风格 ID 切换，即可播放和拖动全部 20 部自带音频的示范片。

```bash
npm ci --prefix template
npm --prefix template run studio
```

如果只想先浏览静态画面，用浏览器打开 [风格展廊](samples/index.html) 即可按 7 个视觉世界筛选海报。

### 2. 用免费配音做你的第一部片

先准备 Node.js 20 及以上版本、FFmpeg、ffprobe 和 uv。装好模板依赖后，同步 Python 环境并运行环境自检。

```bash
uv sync --project template
node scripts/a2v.mjs doctor
```

核心检查通过后，在已加载 `SKILL.md` 的 AI Agent 中输入主题和风格 ID。

```text
/anything2video 为什么天空是蓝色的 chalkboard
```

只提供主题和风格时，工具会按默认设置直接完成成片。未配置 `MINIMAX_API_KEY` 时，配音默认使用联网免费的 Edge TTS。配置了 `MINIMAX_API_KEY` 时，配音会自动切换到 MiniMax。

若需要用命令行分步制作、输出 9:16 竖屏或长片、导入 PDF 与 GitHub 仓库、接入云端配音，或按需安装 `pypdf`、`whisperx`、`librosa` 和 Blender，请阅读 [上手指南](docs/getting-started.md)。

<!-- style-catalog:start -->
## 7 个视觉世界 · 20 种风格

### 手造物理介质（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 风格文档 |
|---|---|---|---|---|
| <img src="samples/posters/chalkboard.jpg" width="260" alt="板书讲解 预览"> | **板书讲解** | 教室深绿哑光黑板与真实粉笔笔顺书写，粉笔尘爆、擦除重写与推拉板推进课堂推演 | `chalkboard` | [STYLE.md](styles/chalkboard/STYLE.md) |
| <img src="samples/posters/sand.jpg" width="260" alt="沙画 预览"> | **沙画** | 背光暖沙盘贯穿全片，从沙里抹出透光负形、沙纹涟漪与颗粒边缘并被掌扫或倒沙改写 | `sand` | [STYLE.md](styles/sand/STYLE.md) |
| <img src="samples/posters/paper-collage.jpg" width="260" alt="纸艺拼贴 预览"> | **纸艺拼贴** | 多层视差撕边纸面、立体折页弹出与定格层叠，12fps 手工步进叠合 30fps 平滑镜头 | `paper-collage` | [STYLE.md](styles/paper-collage/STYLE.md) |

### 东方美学与戏影（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 风格文档 |
|---|---|---|---|---|
| <img src="samples/posters/guofeng.jpg" width="260" alt="水墨国风 预览"> | **水墨国风** | 宣纸留白长卷横移，毛笔按笔顺含湿边晕染、水墨云团与朱砂印章定论 | `guofeng` | [STYLE.md](styles/guofeng/STYLE.md) |
| <img src="samples/posters/shadow-puppet.jpg" width="260" alt="皮影戏台 预览"> | **皮影戏台** | 暖黄油纸背光幕布与镂空彩绘关节剪影，点光源投影偏移、竹签操控配锣鼓梆子拟音 | `shadow-puppet` | [STYLE.md](styles/shadow-puppet/STYLE.md) |
| <img src="samples/posters/woodcut-print.jpg" width="260" alt="版画活字 预览"> | **版画活字** | 高反差木刻雕版、Risograph 错版套印、粗网点插画与重压铅字活字块滚筒印制 | `woodcut-print` | [STYLE.md](styles/woodcut-print/STYLE.md) |

### 漫画、动画与游戏世界（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 风格文档 |
|---|---|---|---|---|
| <img src="samples/posters/jojo.jpg" width="260" alt="硬派漫画 预览"> | **硬派漫画** | 倾斜分镜撕裂、高对比撞色、粗黑速度线网点、立体拟声词砸屏与瞬间反色冻结特写 | `jojo` | [STYLE.md](styles/jojo/STYLE.md) |
| <img src="samples/posters/pixel-rpg.jpg" width="260" alt="像素游戏 预览"> | **像素游戏** | 16-bit 整数近邻缩放点阵、RPG 对话框、血条装备栏、战术走格寻路与 Chiptune 音效 | `pixel-rpg` | [STYLE.md](styles/pixel-rpg/STYLE.md) |
| <img src="samples/posters/cel-cartoon.jpg" width="260" alt="赛璐璐科普 预览"> | **赛璐璐科普** | 手绘描边赛璐璐动画、十二法则挤压拉伸预备过冲、12fps 沸腾抖线与宏观微观缩放 | `cel-cartoon` | [STYLE.md](styles/cel-cartoon/STYLE.md) |

### 平面排版与复古电子（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 风格文档 |
|---|---|---|---|---|
| <img src="samples/posters/kinetic-type.jpg" width="260" alt="重音大字 预览"> | **重音大字** | 字就是演员：米白黑朱红三色硬切推页，静态节拍卡点砸入、穿字母内孔与色带推屏 | `kinetic-type` | [STYLE.md](styles/kinetic-type/STYLE.md) |
| <img src="samples/posters/sketch-plotter.jpg" width="260" alt="精密线稿 预览"> | **精密线稿** | 方格制图纸单线生长、机械绘图仪步进轨迹、荧光笔透明批注与精密引线尺寸标注 | `sketch-plotter` | [STYLE.md](styles/sketch-plotter/STYLE.md) |
| <img src="samples/posters/retro-crt.jpg" width="260" alt="复古终端 预览"> | **复古终端** | CRT 自检开机、光标敲入、示波器余辉波形、扫描线磷光与消磁故障转场 | `retro-crt` | [STYLE.md](styles/retro-crt/STYLE.md) |

### 精密工程、理科与 3D 实体（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 风格文档 |
|---|---|---|---|---|
| <img src="samples/posters/anatomy.jpg" width="260" alt="结构解剖 预览"> | **结构解剖** | Remotion + Three.js 精密 3D 剖视与轴向爆炸分解，游标卡尺读数、局部透视高光与工程引线 | `anatomy` | [STYLE.md](styles/anatomy/STYLE.md) |
| <img src="samples/posters/math-field.jpg" width="260" alt="深空数理 预览"> | **深空数理** | 极净深空画布上的坐标网格形变、公式项平滑迁移与向量场、波形和概率分布实时演化 | `math-field` | [STYLE.md](styles/math-field/STYLE.md) |
| <img src="samples/posters/diorama.jpg" width="260" alt="微缩沙盘 预览"> | **微缩沙盘** | Remotion + Three.js 移轴景深微缩模型世界，磨砂粘土与柔和顶光，可选 Blender 写实底片 | `diorama` | [STYLE.md](styles/diorama/STYLE.md) |

### 真实媒介、档案与电影叙事（3 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 风格文档 |
|---|---|---|---|---|
| <img src="samples/posters/archive-dossier.jpg" width="260" alt="档案调查 预览"> | **档案调查** | 档案袋掀开、地图推拉、红线证据软木板、荧光条扫过引文与时间码，支持嵌入真实论文与截图 | `archive-dossier` | [STYLE.md](styles/archive-dossier/STYLE.md) |
| <img src="samples/posters/glass-product.jpg" width="260" alt="产品实演 预览"> | **产品实演** | 光学玻璃空间、悬浮窗口推拉、鼠标聚光灯、代码高亮与数据流联动，支持嵌入真实截图与仓库代码 | `glass-product` | [STYLE.md](styles/glass-product/STYLE.md) |
| <img src="samples/posters/noir-cinema.jpg" width="260" alt="胶片电影 预览"> | **胶片电影** | 高反差黑白光影、百叶窗光柱、老胶片颗粒划痕、默片插卡字幕、宽银幕遮幅与蒙太奇剪辑 | `noir-cinema` | [STYLE.md](styles/noir-cinema/STYLE.md) |

### 历史与地缘叙事（2 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 风格文档 |
|---|---|---|---|---|
| <img src="samples/posters/war-chronicle.jpg" width="260" alt="史图兵推 预览"> | **史图兵推** | 离线矢量分层晕渲历史地图、对数抛物线飞掠镜头、Minard 兵力流向箭、战线推移与兵棋碰撞推演 | `war-chronicle` | [STYLE.md](styles/war-chronicle/STYLE.md) |
| <img src="samples/posters/archival-parallax.jpg" width="260" alt="史画视差 预览"> | **史画视差** | 2.5D 多平面视差舞台、前景人物中景史料远景烟云推进、Ken Burns 慢推拉、局部聚光批注与真实古画承接 | `archival-parallax` | [STYLE.md](styles/archival-parallax/STYLE.md) |

<!-- style-catalog:end -->

旧版风格 ID `print`、`flat`、`sketch`、`dark-tech` 仍可作为调用别名使用。

## 输出文件与进阶文档

默认输出目录为 `runs/<slug>/<style>/`，内含 `<slug>-<style>.mp4`、同名 `.srt` 字幕、`treatment.md`、`script.md`、`poster.jpg`、`contact.jpg`、`richness_strip.jpg` 和 `report.json`。

下表列出各份进阶文档的用途。

| 文档 | 内容 |
|---|---|
| [上手指南](docs/getting-started.md) | 完整安装步骤、命令行分步流程、API Key 配置与可选扩展 |
| [创作技能](SKILL.md) | AI Agent 调用方式、默认参数与导演稿 `script.json` 规范 |
| [导演法](DIRECTOR.md) | 叙事结构、镜头语言、画面规范与屏幕读字时间要求 |
| [技术契约](TECHNIQUE.md) | 帧时间轴、音频混音参数、9 项验收阈值、增量重渲与 Three.js 和 Blender 说明 |

## 许可

代码与文档采用 [MIT](LICENSE) 许可。第三方字库、汉字笔画与离线地理矢量数据许可见 [LICENSE-THIRDPARTY](LICENSE-THIRDPARTY/)，内置背景音乐版权清单见 [assets/audio/ATTRIBUTION.md](assets/audio/ATTRIBUTION.md)。
