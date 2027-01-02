---
name: anything2video
description: Turn any topic, story, or source material into a bespoke 16:9 30fps MP4 with Remotion (scripts/a2v.mjs). Use for explainer films, stories, digital presenters, bilingual software walkthroughs, 数字人口播, or requests like 用 D 做一期教程.
metadata:
  version: "9.1.0"
  author: "solplum"
  category: video-generation
---

# anything2video

入口：`/anything2video <主题> [风格] [内容] [音乐: auto|beat-segments|none|<文件>]`

## 最高优先级原则（新风格拓展 & 老风格优化通用）

1. **最终成片效果第一**：视觉质感、光影材质、构图、镜头节奏、动效物理与听觉观感是唯一首要目标。禁止为了迎合阈值/门禁而阉割画面表现力，禁止用“门禁全绿”替代肉眼成片验收；若某条规则压制创意表现，优先调整规则或降级为非阻塞参考，绝不向低级指标妥协。
2. **性能优化第二**：仅在最终成片效果达标的前提下，再优化渲染速度、绘制开销与增量复用；性能优化不得降低成片质感，耗时超预算仅记录告警（`speedWarning`）、不丢弃已渲染成片。
3. **安全、契约与门禁第三**：门禁只守住“不坏片、不崩盘、音画同步、确定性不闪烁、契约可解析”的底线；丰富度、动效活跃度、静音/黑场、渲染耗时等启发式指标默认作为非阻塞参考（`advisories` / `warnings`），仅在显式加 `--strict` 时作为硬拦截。

## 权威来源（按需读取）

- 仓库不变量与校验命令：[AGENTS.md](AGENTS.md)
- 单风格零漫游 AST 契约卡（写 `Film.tsx` 前必调一次，直接获取 `contract` / `safeBottom`、导出组件与精简 Props 签名、色板常量、高频拟音与最小可编译示例，替代跨目录翻阅几千行引擎源码）：`node scripts/a2v.mjs schema style <id>`
- 机器可读契约、脚本 v3、拟音、风格契约与启发式参考阈值：`node scripts/a2v.mjs schema [script|contracts|foley|styles|aspect|readability|motion]`
- 风格目录与默认参数：[styles/catalog.json](styles/catalog.json)
- 深入自定义底层绘制或参考长片编排时再按需查看：`template/src/styles/<id>/index.ts`、`template/src/demos/<id>/Film.tsx`

## 镜头构图与观众视角创作铁律（写 `Film.tsx` 必守）

1. **单镜头唯一主角**：每个镜头（Shot）只允许一个视觉焦点主角，严禁多组同权重图文并列抢戏；切焦或换主角必须通过镜头运动或声明式 `SHOTS` 切镜完成。
2. **主角 / 辅件 / 底景三级反差权重**：严格拉开明度、饱和度、线宽或体量层级——主角占最高对比与清晰轮廓，标注/引线等辅件退居次级，底景仅提供材质与空间纵深，禁止底景纹理吞没前景字形或主体边缘。
3. **呼吸留白与有效运动幅度**：每帧在 `safeBottom` 安全区内保留至少 **25% 至 33%** 带介质肌理（黑板粉尘、宣纸纤维、胶片暗角、深空场域等，非死黑死白纯色块）的呼吸留白区；关键主体或镜头的有效运动位移不小于 **1% 画幅宽**（16:9 下 `>= 19.2px`），杜绝肉眼不可辨的伪微动与满屏堆砌。
4. **音画动作必须真演（严禁干摆静态图）**：旁白描述物理机制、几何形变或剧情动作时（如“方盖斜立沿 1.41 倍对角线坠井 vs 圆盖处处等宽稳卡唇边”“船身吃重调转船头再受一侧箭”“顺风顺水飞驰”“重力沿楔形拱石向两侧桥台传导受压”），画面必须真正把完整的旋转、位移、转向或受力传导过程演出来，严禁摆静态图形干停充数。
5. **普通观众零门槛可读与史实/空间/时间轴严丝合缝**：地图山脉/水系/城池、兵棋部队番号（如 `WargameCounter` `label`）、工程构件必须附带普通观众一眼可读的中文名称，且跨幕地理方位前后一致；编年时间轴必须与旁白口播年份严丝合缝（同年战役用 `startYear === endYear` + `progress` 里程碑推进），所有地图标记与铭牌在顶栏及 `safeBottom` 边界前必须完整遮罩渐隐，严禁顶栏上方漏半截残标、兵棋压地名或前后箭头首尾叠压。
6. **动用风格标志性媒介组件、人设扮相契合与跨幕景别变化**：必须动用目标风格的灵魂媒介组件且符合人物身份物理常识（如皮影戏必用带竹签操控的 `ArticulatedPuppet`，文士军师用 `headwear="scholar"` + `handProp="fan"` 而非武将盔翎；微缩沙盘必用梯形楔石 `ClayWedge`、可撤木拱架与紧贴拱顶的立柱桥面，严禁悬空假梁或穿模升起），多幕之间必须拉开远近景别推拉与全幅前景山石云雾遮罩转场，禁止三幕同机位原地换色。
7. **严禁卡片折行撞字、贴边裁切与晦涩内部缩写**：Bento / 三分屏 / 快切大字面向真实观众传达直观价值主张，严禁堆砌内部工程缩写或命令行术语（如 `AST`、`SHA-256`、`0.34s COPY`、`BT.709`、`极速换轨`）；数值+单位与标题必须单行自适应字号（含宽大写字母与符号宽度余量）并留足安全边距，杜绝折行压副标题或字尾贴边裁切。
8. **配乐能量匹配、节拍锁格与片尾自然落点**：商业快剪片必须配强律动高能节拍（使用 `score: {track: "synth:sizzle"}` 并执行 `a2v voice --beat-grid` 锁定 108 BPM 四四拍电子鼓点，禁用无鼓点舒缓电钢琴 `tapis-615`），且所有配乐与 `beat-segments` 合成尾段必须在片尾归于长延音主音终止式并自然混响衰减至落幕，严禁旋律半句硬断或尾段提前一秒死寂。

## 数字人教程调度

“用 D 做一期……”、数字人讲解或讲师与软件实操穿插的横屏教程，直接运行 `node scripts/a2v.mjs studio guide`，按[制作指南](styles/studio-host/TUTORIAL.md)完成策划、实操取证、口播、镜头、混音、打包与验收。此分支使用现有 `studio-host`，跳过下面的通用选角。默认讲师 D，当前工作流按 16:9 英文口播配中英字幕编排。其他语言或画幅先核对支持范围。时长按用户要求，设计随选题变化。优先复用本地素材，新增 Flow 积分消耗前先说明原因、预计点数并取得确认。其他请求沿用标准制作流。

## 镜内动作节奏

所有现有风格按 [动作导演指南](styles/ACTION.md) 分开安排故事时长、主体发力、镜头跟随、环境响应。初始化时会给出当前风格的建议。编写 Film.tsx 时从实际轨迹登记关键动作，接触帧对齐拟音。先看原速样片，再逐帧查落点和跨镜连续性。安静镜头可保留静止，禁用整段变速、补帧、抖动或切碎镜头代替动作设计。

## 标准制作流

1. 选角与初始化（省略 `--style` 或传 `auto` 自动选角）：
   `node scripts/a2v.mjs cast --topic "<主题>"` → `node scripts/a2v.mjs init --topic "<主题>" [--style <id>] [--duration short|standard|long] [--tts auto|none|...] [--subtitle-mode band|overlay|none] [--music auto|beat-segments|none|<文件>]`
   字幕模式以各风格的 `schema styles` 为准。诡异怪谈、玄幻异象或巨物尺度反转可选 [粒子显影](styles/particle-echo/STYLE.md)（`particle-echo`）。4.5 到 20 秒的纯视觉作品可显式指定 `--duration short`，仅支持 `visual-only`。默认 `standard` 保持原时长限制。
2. 收集素材（`ingest` / `research`），撰写 `treatment.md` 与 `script.json`，执行 `node scripts/a2v.mjs check-script --film <runDir>`。
3. 生成时间轴与音频（`voice`），先运行一次 `node scripts/a2v.mjs schema style <id>` 读取目标风格 AST 契约卡，再基于 `a2v init` 预填的 `Stage` / `Subtitles`、声明式 `SHOTS` 分镜表与 `buildManifest` 骨架编写 `Film.tsx`（写完移除 `A2V_SCAFFOLD_UNAUTHORED`）。
4. **全片渲染前的一图流视觉预检**：先执行 `node scripts/a2v.mjs lint --film <runDir> [--motion] [--strict]` 与 `node scripts/a2v.mjs lookdev --film <runDir>`，打开生成的 `runDir/lookdev_sheet.jpg` 肉眼核验 8 至 12 张事件感知关键帧（各镜头入画 `from+2`、文字峰值 `writeEndFrame`、动作峰值帧与收尾帧）以及底部 1 至 2 张 1080p 原生 1:1 `TextBlock` 切片，确认构图层级、留白呼吸区与小字可读性无误后再进全片渲染（需先审分镜时先走 `storyboard`）。
5. 执行 `node scripts/a2v.mjs render --film <runDir>`（仅调混音/配乐或通过 `events.json` / `--events <path>` 调拟音且 `Film.tsx` 画面源码未变时，可用 `node scripts/a2v.mjs music --film <runDir> [--events <path>] --remux` 秒级无损换轨；有段内切镜时在 `buildManifest` 用 `manifest.shotStarts(...SHOTS.map(...))` 登记各镜头首帧，从 1 开始；调用 `getMatchCutBoundaries` 会自动登记快切），并用 `node scripts/a2v.mjs check --film <runDir> [--strict]` 完成底线校验后，**必须通过 `lookdev_sheet.jpg` / `stills` / `contact.jpg` / `poster.jpg` 或实片播放做肉眼效果验收**（以最终成片观感为准）。

## 渲染性能与确定性准则

- **单次打包与按需汉字**：渲染与静帧流程复用持久化缓存的单一 Webpack bundle 和共享浏览器实例，仅暂存脚本与清单实际绘制的汉字子集，避免无谓的资产复制与冷启动开销。
- **零画质损耗优化**：大画布 SVG 优先按视口尺寸裁剪折线/图元并使用独立 `<g opacity>`，避免超大 `<feGaussianBlur>`、非必要 `mixBlendMode` 与全屏 `willReadFrequently`；同时避免在旋转/斜切卡片上叠加 `overflow: 'hidden'` 包裹 `clipPath: polygon(...)` 与 `radial-gradient` 网点（会触发 ANGLE/`swangle` 下 Skia Ganesh 瓦片损坏）；3D/`swangle` 场景下全屏暗角优先使用 `inset box-shadow` 替代 CSS/SVG `radial-gradient`（避免顺序暖帧瓦片回绕），Three.js `<group>` 节点优先通过 `visible` / `scale={0}` 保持常驻挂载而非条件返回 `null`（确保透明子节点绘制顺序确定）；所有 WebGL/Canvas 纹理与路径按输入缓存并复用。
