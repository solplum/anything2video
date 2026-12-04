# 精密线稿（Sketch Plotter）— 风格书

> 在建筑白方格纸上，让观众看见一根线是怎样被画出来的。滑架进给、线条累计、细斜刻定位，透明荧光笔在需要读清的位置留下一道颜色。
> 语法参考取自机械绘图仪、工程尺寸线和单线速记。借鉴坐标、笔序与纸面关系，图形按每个题材重新构造。

## 1. 本质与非我边界（Essence, and what it is not）

- 同一根笔走过的路径应可从头沿线找到终点，线段增长与滑架交点遵循同一组坐标。画面首先解释构造，细节编排服务于这一点。
- 用轻且稳定的方格和工程斜刻保留测量参照。采用白纸、冷墨和很少量的荧光色，装置露出时也用图纸的线阶。
- 对照其他手绘媒介时，这里强调连续精确进给、单线笔尖和可测量的比例。线宽分级保持克制，靠间距、接触点和轴向运动组织图面。
- 草图允许一条执行轨迹叠一条浅色参照轨迹。让观众能指出哪根线已经落墨，哪根线是未来或理想位置。

## 2. 材质与渲染（Materials & rendering）

- 基面是温暖绘图硫酸纸 `#f7f4ec` 与 `#d4dfec` 的 20 px 方格（五格重画 `#b2c4d9` 索引线），并叠以非重复世界坐标纸纹斑与细纤维丝（禁止小圆平铺图案）。格线、笔迹、坐标轴、尺寸线和导轨都基于世界坐标，随镜头一起缩放与呼吸飘移。
- 技术墨线 `#0f1f33`、石墨 `#3a4e66` 与轴蓝 `#17578a` 保持清晰墨水对比；主图轨线用 4.5–5.6 px 稳定落墨。
- 透明笔触叠在网格上、图形文字下。边缘可有薄的一道偏浓墨，把高亮画成一笔过纸的动作。交叠带太深时，缩短笔幅。
- 字幕作为屏幕固定纸条，另用细分隔线接上图纸，字幕内的加色保留墨字对比度。

## 3. 色彩逻辑（Colour logic）

- 深冷墨画真实轨迹，次一级石墨留给推导与测量，轴蓝用于正在定位的滑架或引线。真实量与参照量的颜色在跨镜头时保持稳定。
- 黄色指读公式或约束，薄荷标符合条件的量，粉珊瑚可标残差。每幅图可只留一组强调色，比较两个误差时给出成对的黄色与珊瑚高亮。
- 示例色板为纸白 `#fafaf7`、格蓝 `#dce4ee`、技术墨 `#192d44`、轴蓝 `#276a9e`、浅黄 `#fef08a`、薄荷 `#bbf7d0`、粉珊瑚 `#fbcfe8`。

## 4. 字体与字幕（Type & subtitles）

- 表演中的汉字使用仓库 `core/strokes.ts` 提供的中心线按真实笔序绘制，数字和拉丁字符可用同一套接口的 Hershey 单线字。静态注框和字幕用 Noto Sans SC。
- 手写主字建议 64–105 px，静态量值或引线注记 40–60 px，按镜头投影后的字号核对。线宽细且字大时应留出等宽空地，避免有节奏的细笔画淹入方格。
- 字幕固定居中，横版在 y=910 以下，竖版在 y=1600 以下。最后一笔落完或数值稳定后，正文停留 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`。

## 5. 运动质感（Motion quality）

- 30 fps 连续解析。滑架沿轨迹以 `0.42*raw + 0.58*easeInOutCubic(raw)` 加减速进给，落笔前折角收稳；跨段移笔通过 `PlotterPenTravel` 抬笔并沿着导轨快速平移，避免笔尖凭空瞬移或切进空白画框。
- 注记与引线配合 `SPRING.snappy` 弹入。荧光笔按缓出笔锋掠过重点并短暂显示笔头接触阴影。坐标架与纸面配微幅 `withHandheld` 镜头呼吸保持生动纸感。

## 6. 镜头语法（Camera grammar）

- 俯视纸张适合展示两个坐标的相对位置。沿笔尖平移看进给方向，贴近局部看斜率、针距或台阶，再回到全图交代各处的联系。
- 主体高度至少占画面三分之一。把读数放在引线外侧，字幕以上才安排关键尺寸。竖屏构图优先上下分布主图和注记，纵向空间可容纳较长的轴向动作。
- 转场可用抬笔后切到同一网格原点，也可沿待画轨迹平移。镜头开始移动、墨线开始增长和字幕切句之间留有错落。

## 7. 声音与拟音（Sound palette）

- 进给起动登记 `plotter_servo`，用动作时长构造薄而连续的电机声。每个绘制字的起笔用 `pen_stroke`，调度复用笔顺时间。
- 荧光笔开始扫过时登记 `highlighter_sweep`，关键处做一次短纸响。滑架停在数据上时让机声停下，用片刻留白思考尺寸。
- 可从 `knowledge` 选曲。选稀疏配器并让出旁白中频。目标 −16 LUFS，范围 −17 至 −15 LUFS，WAV 母带 −2.0 dBTP，AAC 成片峰值不超过 −1.5 dBTP。

## 8. 介质独有动作（Native moves）

- `PlotterPaperStage` 将 20 px 方格、绘图坐标和相机绑定，按画幅生成纸面。适合管网图、天体观测纸、机械零件展平图。
- `PlotterPathDraw` 从一组连续 XY 点按累计路径长度长出单线，可从两根给定导轨画出交点与笔尖。起动登记 `plotter_servo`。适合梁的受力轮廓、信号脉冲、分段传送路径。
- `PlotterStrokeLine` 用真实笔画中心线书写汉字，用 Hershey 路径写数字或式子。同步发出 `pen_stroke`。适合代数约束、坐标名、样品刻度说明。
- `HighlighterSweep` 用荧光笔扫过局部并在透明笔带下保留格线，起点登记 `highlighter_sweep`。适合标出等量项、检测区间、相位交叠。
- `HairlineDimension` 沿一对世界坐标端点画平行尺寸线、垂直延伸和斜刻，两边都可偏置。适合公差距离、转轴间距、变化前后的行程。
- `PlotterCalloutPin` 从精确落点引出有折点的细指线，将读数放到空白处。适合电路的结点、光路临界点、装配定位孔。
- `PlotterSubtitles` 提供冷墨线和荧光底的字幕，适合强调单位、给两条变量分组、回指误差术语。笔画用 `emitPlotterLineEvents` 登记，其他文字用 `emitPlotterTextEvents`，独立拟音用 `emitPlotterMove`。

## 9. 介质陷阱（Pitfalls of the medium）

- 图线过密会让网格喧宾夺主。在宽景先留给主图足够黑白关系，再用一次局部推镜读细线与精确刻度。
- 按点序号等速播放会因采样点疏密不同让滑架忽快忽慢，应按累计长度计算位置。需要在同一位置停笔时，用多个分段动作给足停顿。
- 书写时间与阅读时间分别设计。给出完整汉字集并核对未支持的符号。长单线公式要避免换行后与旧坐标互相遮挡。
- 荧光条先画以留在字下。图线极细时选小面积透明条，避免大面积重叠影响读数。

## 10. 引擎接口（Engine）

入口见 [风格导出](../../template/src/styles/sketch-plotter/index.ts)。舞台子元素使用 SVG 坐标，静态标签由组件内的 HTML 绘制。路径坐标是一条连续单线，可为规定误差采样曲线再传入。文字声明使用可读区间的世界框和相机参数。

把 `Scene`、`buildManifest` 和 `collectHanziChars` 交给 `defineFilm`。示例时间轴为 188 帧。

```tsx
import {collectHanziFromStrings, useFilm, type BuildManifestContext} from '../../core';
import {
  PlotterPaperStage, PlotterPathDraw, PlotterStrokeLine, HighlighterSweep,
  HairlineDimension, PlotterCalloutPin, PlotterSubtitles,
  emitPlotterLineEvents, emitPlotterTextEvents, emitPlotterMove,
} from '../../styles/sketch-plotter';

const layout = (width: number, height: number) => {
  const x = (width - 740) / 2;
  const y = width < height ? 700 : 365;
  return {
    x, y,
    title: {text: '桥面受力 F', x, y: y - 220, size: 83, startFrame: 12, endFrame: 63},
    pin: {text: '支点', x: x + 560, y: y + 335, width: 180, height: 76, size: 46},
  };
};
const trace = {startFrame: 38, endFrame: 95};
const sweep = {startFrame: 4, endFrame: 28};

export const collectHanziChars = () => collectHanziFromStrings(['桥面受力 F']);

export function buildManifest({manifest, timeline, width, height}: BuildManifestContext) {
  const {title, pin} = layout(width, height);
  emitPlotterLineEvents(manifest, {...title, id: 'load', toFrame: timeline.totalFrames});
  emitPlotterMove(manifest, {...trace, type: 'plotter_servo'});
  emitPlotterMove(manifest, {...sweep, type: 'highlighter_sweep'});
  emitPlotterTextEvents(manifest, {...pin, id: 'support', startFrame: 1,
    toFrame: timeline.totalFrames, box: [pin.x, pin.y, pin.x + pin.width, pin.y + pin.height]});
}

export function Scene() {
  const {width, height} = useFilm();
  const {x, y, title, pin} = layout(width, height);
  const points: [number, number][] = [
    [x, y + 260], [x + 172, y], [x + 370, y + 260], [x + 554, y + 20],
    [x + 740, y + 260], [x, y + 260],
  ];
  return <>
    <PlotterPaperStage>
      <HighlighterSweep x={x - 10} y={title.y + 30} width={435} height={57} {...sweep} />
      <PlotterStrokeLine {...title} />
      <PlotterPathDraw points={points} strokeWidth={2} {...trace} carriage={{railX: x - 75, railY: y - 85}} />
      <HairlineDimension from={points[0]} to={points[4]} offset={52} />
      <PlotterCalloutPin {...pin} target={points[4]} tone="mint" />
    </PlotterPaperStage>
    <PlotterSubtitles highlights={[{text: '支点', role: 'A'}]} />
  </>;
}
```

## 11. 变化空间（Variation space）

- 3 种结构为从空网格逐步搭图、相同输入生成两张坐标图、先看完成图再沿线追到原点。
- 3 种开场为一支笔停在缺失的交点、同一位置出现两种读数、从一组相等的斜刻找出异动。
- 3 种结尾为停在最后一笔与起点相接、让一条荧光带串联早先出现的量、拉远看分散线段拼成工程件。进给速度、图纸比例和阅读路线按题材决定。
