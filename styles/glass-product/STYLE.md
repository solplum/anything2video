# 产品实演（Glass Product）— 风格书

> 让观众顺着手势、代码和可见结果走通一次产品操作。冰蓝高光标记活动窗口，一股光包把刚完成的指令送到可观察的下一站。
> 借鉴空间界面的光学层次和工程演示的连贯反馈。窗口、应用结构和代码样式由每部片独立设计。

## 1. 本质与非我边界（Essence, and what it is not）

- 玻璃窗口有共用的工作空间与明确的前后关系。边缘反射提示层次，内容区保持深色和高对比。
- 指针触发的每个反馈都有清楚的归属，焦点从输入移到处理，再移到输出。代码、管线和反馈窗口应指向同一项变化。
- 观众能看出系统进入了哪一步。真实截图和录屏用于展示可见操作；程序面板适于解释后台环节或制作清楚的对照。
- 营造空间感的首要条件是稳定的边缘、尺度与遮挡关系。长时间展示无任务的条纹、粒子和浮动模糊会使演示失去行动焦点。

## 2. 材质与渲染（Materials & rendering）

影棚以极夜冷钛灰 `#090e18` 打底，配合双层视差透视网格与低频光学扫光：远处冰青/钴蓝面光按相机偏移慢速飘移，中层网格按 `0.32x` 视差移动，近景玻璃窗自带斜向镜面扫光、高光顶边与环境柔影。界面主屏内禁用 24px 以下微缩文字；代码行等宽排版、行首敲键提示与实时波形图标共处同一世界坐标。

## 3. 色彩逻辑（Colour logic）

示例色板为影棚 `#090e18`、霜面 `rgba(220,236,255,0.075)`、字面 `#f1f6ff`、次字 `#9db4d4`、冰青高光 `#4ce4f6`、钴靛 `#8b9eff`、海沫绿 `#6ae3b4`（区别于 `math-field`）。流动数据和点击反馈优先用冰青，非活动管线降低明度。语法着色里海沫绿留给字串，暖杏橙 `#ffb870` 标数字。录屏和截图保留自身商定色彩，避免在其上再压抢眼的染色层。

## 4. 字体与字幕（Type & subtitles）

界面标题用 `FONT_SANS`，代码、终端输出和延迟数值用 `FONT_MONO`。随项目分发的思源中文字库服务于汉字，西文等宽按渲染主机的本地字体栈取字。界面显示内容宜为 40–54px，跨窗口的核心结论可用 58–76px。代码留足行高，在预渲染上实际核对列宽。字幕置于稳定的影棚色底，按任务路径以青与靛蓝标重点。完整持留 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`，开始计时前要等代码打完、入场窗停稳。

## 5. 运动质感（Motion quality）

窗口入场通过 `SPRING.snappy` 弹簧从低位推入并带轻微过冲回稳，稳态时按深度保有微幅呼吸悬浮与镜面扫光；整个空间配以温和 `withHandheld` 手持漂移与 `0.32x` 网格视差。光标沿微弧航线奔赴目标并在点击帧微缩触发双层涟漪；代码输入呈爆发式加减速推进，行末光标持续闪烁。光包采用 `0.24*raw + 0.76*easeInOutCubic` 起落变速并附彗星拖尾与端口脉冲。`ProceduralProduct` 与信号图须全程保持鲜活波形与柱状波动。

## 6. 镜头语法（Camera grammar）

先用广景交代输入和输出，再跟光标推进到一处控制，最后让管线上的动作把镜头带到结果。窗口堆叠的遮挡在关键帧前应让开，当前操作区占画宽至少三分之一。横版在 910px 前收束内容，竖版在 1600px 前结束，后者可把输入与输出上下堆叠，留侧边槽给包路径。转场可沿同一窗口边缘拉近或在点击落点切到放大状态。

## 7. 声音与拟音（Sound palette）

入场推近对应 `ui_whoosh`，落位对应较轻的 `glass_tap`。点击与圈波起点对齐，使用短促 `cursor_click`。代码行起写登记一次 `code_type`，再跟随包移动保留一小段空白让观众读结果。 `tech` 配乐可提供细密节奏，压低高频避免与点按冲突，旁白清晰时仍要留出瞬态余量。目标 `-16 LUFS`，接受 `-17..-15 LUFS`，母带 WAV `-2.0 dBTP`，成片 AAC `<= -1.5 dBTP`。

## 8. 介质独有动作（Native moves）

- `GlassSpaceStage` 用低对比透视网格定位地平，玻璃窗口随相机位移、俯仰和深度移动。适合切入接口配置、并行排查主从面板、拉远总览部署。
- `FloatingGlassWindow` 带三点窗控、霜面和高光边，由远到近减速落位，可登记 `ui_whoosh` 与 `glass_tap`。适合叠放输入校验、展示设计检查器、调出传输监控。
- `CursorSpotlight` 插值航点并在目标帧发出点击圈，共享航点可登记 `cursor_click`。适合选择搜索条件、定位日志菜单、点开权限对话框。
- `CodeStreamWindow` 用 HTML 等宽字符显现着色代码，并以 `code_type` 标行首。适合敲入查询、接收终端应答、展示解析规则。
- `DataflowBeam` 用横竖路径和发亮包头表现传播，直接接收编辑器的行以行完成帧发包。适合走一遍任务队列、把校验结果送到表格、推进一条事件总线。
- `ProductMediaFrame` 将程序面板、暂存截图、静音录屏和只读代码置于同一窗口结构。适合重现表单操作、审阅两版截图、解释仓库中的函数。
- `GlassSubtitles` 保持青与靛蓝标注在光学效果之外。适合提示当前动作、辨认起终两端、强调结果字段。配套的 `emitGlassTextEvents` 登记可读窗口文字和行首敲键声。

## 9. 介质陷阱（Pitfalls of the medium）

- 浅色录屏与高亮边容易争夺视线。先校验像素清晰度，用深衬底留出层级，特别亮的主体只出现一处。
- 窗口未落位时，透视和点击坐标若各算一套就会错位。用同一层坐标，或在窗口停稳后从屏幕坐标落针。每个中间航点使用递增且唯一的帧。
- 光包应从实际的输入或输出端口出发。检查窗体运动起终值和路径接点，动线需要绕过窗时指定折线的中转横坐标。
- 入框代码尽量短，最下方一行也应留出呼吸。真实代码以纯文本读取并上色，渲染前等待存取完成。长函数可按行截取并用旁白交代前后依赖。

## 10. 引擎接口（Engine）

从风格目录 `index.ts` 取用组件。舞台的 `cam` 支持位置、缩放、转角及 `depth`、`pitch`。代码行由 `text` 和首尾帧组成；`packets` 接受行对象或发包帧。传入 `assetId` 时要求已解锁的暂存图片、录像或代码，录像轨默认静音。可用 `codeStartLine`、`codeLineCount` 和 `codeSize` 指定可读的代码段。

将下例存为影片目录的 `Scene.tsx`，把 `Scene` 与 `buildManifest` 交给 `defineFilm`。示例时间轴为 174 帧。行完成后触发同一条光束上的数据包，表格窗口一直留在输入的下游。

```tsx
import {aspectFromDimensions, useFilm, type BuildManifestContext} from '../../core';
import {
  GlassSpaceStage, CodeStreamWindow, CursorSpotlight, DataflowBeam, ProductMediaFrame,
  GlassSubtitles, emitGlassMoveEvents, emitGlassTextEvents,
} from '../../styles/glass-product';

const entrance = {startFrame: 5, endFrame: 24};
const lines = [
  {text: "const route = '/ping'", startFrame: 54, endFrame: 78},
  {text: 'await probe(route)', startFrame: 87, endFrame: 109},
];

function layout(width: number, height: number) {
  const {safeBottom} = aspectFromDimensions(width, height);
  const tall = height > width;
  const editor = {x: 0.07 * width, y: 0.23 * safeBottom, width: (tall ? 0.78 : 0.46) * width, height: 345};
  const output = {x: (tall ? 0.12 : 0.64) * width, y: (tall ? 0.57 : 0.37) * safeBottom,
    width: (tall ? 0.64 : 0.30) * width, height: 350};
  const from = {x: editor.x + editor.width, y: editor.y + editor.height * 0.55};
  const to = {x: output.x + (tall ? output.width : 0), y: output.y + output.height * 0.58};
  const viaX = (tall ? 0.93 : 0.58) * width;
  const cursor = [
    {frame: 28, x: editor.x + 70, y: editor.y + 43},
    {frame: 53, x: editor.x + 95, y: editor.y + 110, click: true},
    {frame: 132, x: output.x + output.width * 0.56, y: to.y},
  ];
  return {editor, output, from, to, viaX, cursor};
}

export function buildManifest({manifest, width, height, timeline}: BuildManifestContext) {
  const {editor, cursor} = layout(width, height);
  emitGlassMoveEvents(manifest, {cursor, windows: [
    {type: 'ui_whoosh', frame: entrance.startFrame}, {type: 'glass_tap', frame: entrance.endFrame},
  ]});
  lines.forEach(({text, startFrame, endFrame}, i) => {
    const x = editor.x + 95;
    const y = editor.y + 87 + 42 * 1.38 * i;
    emitGlassTextEvents(manifest, {id: 'code-' + i, text, fromFrame: startFrame,
      writeEndFrame: endFrame, toFrame: timeline.totalFrames, fontSize: 42,
      box: [x, y, x + text.length * 28, y + 60], sound: 'code_type'});
  });
}

export function Scene() {
  const {width, height} = useFilm();
  const {editor, output, from, to, viaX, cursor} = layout(width, height);
  return <>
    <GlassSpaceStage overlay={<CursorSpotlight targets={cursor} />}>
      <CodeStreamWindow {...editor} {...entrance} lines={lines} />
      <ProductMediaFrame {...output} startFrame={13} endFrame={36} />
      <DataflowBeam from={from} to={to} viaX={viaX} packets={lines} travelFrames={30} />
    </GlassSpaceStage>
    <GlassSubtitles />
  </>;
}
```

## 11. 变化空间（Variation space）

随主题安排虚拟面板与实物录像的比例，可调光色、窗口深度和光标速度。每次保留一条能从开始跟到结束的操作。
- **三种结构**。同一请求对比串行与并行；以一次失败倒查配置；从三种输入汇流到同一个结果。
- **三种开场**。指针先停在异常值旁；终端内一行输出被选中；界面正面退远，显露被折叠的子窗口。
- **三种结尾**。令两个结果同框对照；保留最后一次动作可重放的画面；把长管线收进单个活动节点。
