# anything2video v8.0

给出主题和风格，宿主代理为这一部片研究、写稿，并用 Remotion 编写独立的构图、镜头和动作。18 种风格分布在 6 个视觉世界，覆盖粉笔、皮影、赛璐璐、机械绘图仪、Three.js 微缩沙盘和黑白电影等媒介。成片为 30 fps，包含旁白、动作拟音、配乐和字幕。

[打开风格展廊](samples/index.html) · [上手指南](docs/getting-started.md) · [创作技能](SKILL.md) · [导演法](DIRECTOR.md) · [技术契约](TECHNIQUE.md)

## 快速开始

### 零密钥 Remotion Studio 试看

在仓库根目录执行以下命令。按风格 ID 选择示范片，全部 18 部使用随库提供的 MP3，可以直接播放和拖动时间轴。此步骤只需 Node.js 与模板依赖。

```bash
npm ci --prefix template
npm --prefix template run studio
```

### 制作自己的第一部片

准备 Node.js ≥20、FFmpeg、ffprobe 和 uv。已安装模板依赖后，补齐轻量制作环境并运行分层自检。

```bash
uv sync --project template
node scripts/a2v.mjs doctor
```

在已加载技能的宿主输入 `/anything2video 为什么天空是蓝色的 chalkboard`。默认采用中文、原生 16:9、45–60 秒、程序化场景、自动配乐和直接渲染。配音 `auto` 在有 MiniMax 密钥时使用 MiniMax，否则使用联网的零密钥 Edge TTS。内置曲目的节拍网格随库提供。

显式指定时可导入 URL、PDF、GitHub、Markdown 或素材目录，制作 9:16 竖片和 2–5 分钟长片，切换语言、配音引擎或自带干声，启用真实素材、AI 图片、分镜确认或按 beat 增量重渲。旧风格 ID `print`、`flat`、`sketch`、`dark-tech` 仍可用作调用别名。

按需求安装额外能力。模板依赖已包含 Studio 所需的 Three.js，Blender 只在制作微缩沙盘底片时需要。

```bash
uv pip install --python template/.venv/bin/python pypdf      # PDF 提取，也可用 pdftotext
uv pip install --python template/.venv/bin/python whisperx  # 自带干声强制对齐
uv pip install --python template/.venv/bin/python librosa    # 自选配乐节拍分析
brew install --cask blender                                # macOS 上制作沙盘底片
```

云配音与 AI 图片使用对应服务的密钥，参数见[上手指南](docs/getting-started.md)。

<!-- style-catalog:start -->
## 6 个视觉世界 · 18 种风格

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

<!-- style-catalog:end -->

## 输出与硬门禁

默认运行目录是 `runs/<slug>/<style>/`，`init --out` 指定运行目录本身。同一 slug/style 共用影片源码。交付 `<slug>-<style>.mp4`、`.srt`、`treatment.md`、`script.md`、`contact.jpg`、`poster.jpg`、`richness_strip.jpg` 与 `report.json`。以本次 check 成功退出、同代报告通过且文件齐全为准。index 只列出 runs 下两级目录中同时有 film.json、report.json 的运行，并区分当前通过、失败、过期及历史基线。

## 许可

代码采用 [MIT](LICENSE)；第三方字库与笔画数据见 [LICENSE-THIRDPARTY](LICENSE-THIRDPARTY/)，内置自动配乐版权清单见 [assets/audio/ATTRIBUTION.md](assets/audio/ATTRIBUTION.md)。
