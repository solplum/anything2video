# 史画视差（Archival Parallax）— 风格书

> 让画里的远山、城门和近处铜印在同一次横移中错开。观众先认出整幅图，再随镜头看清一处曾经漏读的门洞、题记或边界。
> 参考抖音与哔哩哔哩历史纪录片的老照片推镜、版画分层与展陈灯光。

## 1. 本质与非我边界（Essence, and what it is not）

- 让远景、中景与近景沿 Z 轴分层。主层移动时，远处云山稍慢，近处人物或器物掠过稍快；遮挡的变化让观众看清谁在谁前面。
- 主图可是一页铜版画、一张旧照或一幅古画。先给观众认方向，再拉近指向一处具体细节。人物立绘和铜印应从这张图的叙事里引出。
- 档案调查（archive-dossier）是在同一块二维软木板上查卷宗、看夹页、沿红线核对证据。史画视差则用剪影遮挡、画内推拉和局部聚光，请观众读画中空间与物件。

## 2. 材质与渲染（Materials & rendering）

底色像深漆展柜。展灯从上缘漫下，以椭圆径向渐变分出亮心和暗面。尘点在光域内略有明暗摆动，纸纤维与刀痕随画板一起走。铜框窄边留断续反光，纸框留较宽的压边，近景轮廓用短贴边影和较软的远影分出厚度。

所有层只做二维平移和均匀缩放。相机、焦圈、尘粒和灯晕由当前帧算出。古画裱边如果承载题款，需保留上下文。

## 3. 色彩逻辑（Colour logic）

展柜用 `#14110e`、`#1c1713`、`#2b221a` 逐级区分暗面、漆面和光下背景。题签用 `#ece0c6` 的纸色、`#d8c5a1` 的浅皮纸与 `#231a13` 的墨。`#c99b49` 留给铜边和次要注记，`#b83227` 留给入印或第一次指认；`#4f6258` 适合疏开远山和铜器暗部的褐色。一个镜头内先确定最亮的文字和最重要的画中对象，尘幕亮度低于两者。

## 4. 字体与字幕（Type & subtitles）

题名与短引采用 `FONT_SERIF`，日期和目录号采用 `FONT_MONO`。1080p 主牌建议 58–76px，释文从 40px 起，按镜头期间的最小投影字号登记。文字用 HTML 排印，节引保留断句和出处。

字幕独立占用屏幕底带，横版预留 170px，竖版预留 320px。底带是深漆、古金细边与浅纸色正文，短词可用金、朱两种标记。完整持留从最后一次扫入或盖印结束起计，至少 `max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`。

## 5. 运动质感（Motion quality）

远景可从 0.48、中景从 1、前景从 1.32 起试。长距离巡航优先用 `multiplanePathAt` 做 C1 连续穿行样条叠加 `withHandheld` 展灯悬吊呼吸，避免每个路标停顿清零速度。画卷展卷用真实青玉木轴物理卷开代替渐变光扫；近景立绘与印章用 `SPRING.gentle`/`SPRING.stamp` 落定并配 `fbm1` 微浮，题牌与释文用快速裁切展卷而非半透淡出。

## 6. 镜头语法（Camera grammar）

全景先给河谷或城墙，推进看瓦纹、斜襟或水位线，再回到两物相对的位置。主图最好过半幅。竖版沿立面或卷轴纵向走，重新安排裁切、题签与前景立绘。

相机中心以全画幅计算，舞台仅显示 `safeBottom` 以上区域。横版为 1920×1080，有效底线 910；竖版为 1080×1920，有效底线 1600。文字及阴影仍需留边。文字可放在深度 0 的画面层；随主图运动时用同一相机做投影，在文字可见的各帧取外接范围。

## 7. 声音与拟音（Sound palette）

换画用 `parchment_turn`，层次展开入 `archival_swell`，铜印落位用 `wax_seal`，细节受光用 `camera_focus`。每个镜头给一个主声响，其余落在旁白停顿。目标 `-16 LUFS`，区间 `-17..-15 LUFS`，母带 WAV `-2.0 dBTP`，成片 AAC `<= -1.5 dBTP`。

## 8. 介质独有动作（Native moves）

- `MultiplaneStage` 裁住字幕以上的展柜，`DepthPlane` 依绘制顺序叠放。先放远景，再放主图和剪影；镜头同移即可在边缘看出相对位移。
- `ArchivalKenBurns` 在框内缓推、回拉并追踪归一化焦点。可从帆船拉到河口，从人像拉到衣饰，也可切入窗格或版画分栏。
- `ParallaxCutout` 给透明人物、印钮或器物加纸缘与双层阴影。可让完整铜印从画面暗部进来，和画中待辨认的印痕隔层对照。
- `ArchivalFocusRing` 用断笔椭圆圈出画中细节，内侧暖光轻抬暗部。落笔前先让该细节进入框内，读完后在切换焦点时撤圈。
- `ArchivalDustCurtain` 把低处的薄雾和琥珀尘插进主图与剪影之间。适合层间分隔，避免把高对比字牌和关键纹样盖成一片。
- `ArchivalPlaque` 显示标题、日期与可选朱印，`ArchivalQuoteStrip` 用印泥色竖线固定一条释文。`ArchivalSubtitles` 给旁白留底带，引用词与正文分清。
- `InkPortraitPVStage`、`InkPortraitLayer`、`InkCalligraphyImpact` 与 `InkWashWipe` 共享「水墨 2.5D 角色 PV」混合模式：仅在 `--allow-ai-images` 或用户素材下接入分层立绘（经 `resolveHybridPlate` 强校验），严禁纯代码硬画写实人物，可叠加水墨烟云、书法冲击字与墨扫转场（配 `blade_ink_slash`）。

## 9. 介质陷阱（Pitfalls of the medium）

- 剪影与主图中的人物轮廓重合时，先交代新旧图层的关系。实物照要有素材出处，程序化画版、AI 补绘和重构标明为示意，缺失的史实留白。
- 框内取景也会移动焦点。把圈画在细节的最终位置，或让焦圈和原图共用框内变换。检查入点、推镜端点与焦圈停留帧。
- 灯晕保持柔和，原照高光和细线仍要分得开。两种画幅都检查最暗帧和最小字面，避免竖构图裁掉版心或前景阴影把字压住。

## 10. 引擎接口（Engine）

从风格入口导入。镜头的 `dollyZ` 是对数倍率增量，正值向前。`tilt` 以度为单位，正值向上看，只产生纵向位移。`ease` 写在到达的关键帧上。`projectPlaneBox` 返回向外取整的屏幕框，和 `planeTransform` 使用同一变换。画内焦点相对于裁切后的画面，坐标 0 到 1；倍率低于 1 时居中留边。

省略 `assetId` 可以自行传画面子节点，或选 `scroll`、`architecture`、`portrait`、`battle-etching`、`manuscript` 五种程序图版。带 ID 的素材必须在解锁清单中暂存为 `image` 或 `ai-image`，取景框用覆盖裁切，立绘保持原比例。文字与动作由两个 manifest 助手登记，时间从第 1 帧开始。

把场景和清单导出交给 `defineFilm`。先由版画建立方位，再追踪门洞；题牌和释文固定在画面层。示例时间轴为 186 帧。

```tsx
import {aspectFromDimensions, useFilm, type BuildManifestContext} from '../../core';
import {
  MultiplaneStage, DepthPlane, ArchivalKenBurns, ParallaxCutout, ArchivalFocusRing,
  ArchivalDustCurtain, ArchivalPlaque, ArchivalQuoteStrip, ArchivalSubtitles,
  multiplaneCameraAt, projectPlaneBox, emitArchivalMoveEvents, emitArchivalTextEvents,
  type MultiplaneKeyframe,
} from '../../styles/archival-parallax';

function layout(width: number, height: number) {
  const {safeBottom: bottom} = aspectFromDimensions(width, height);
  const tall = height > width;
  const plate = {x: width * (tall ? 0.075 : 0.23), y: bottom * (tall ? 0.18 : 0.12),
    width: width * (tall ? 0.85 : 0.64), height: bottom * (tall ? 0.48 : 0.72)};
  const title = {title: '驿道入关', x: width * 0.065, y: bottom * 0.085,
    width: 454, fontSize: 64, startFrame: 34, endFrame: 48};
  const quote = {text: '门洞正对驿道', x: width * (tall ? 0.10 : 0.15), y: bottom * (tall ? 0.825 : 0.79),
    width: 625, fontSize: 52, startFrame: 104, endFrame: 114};
  const keys: MultiplaneKeyframe[] = [
    {frame: 1, cx: width / 2, cy: height / 2, zoom: 1},
    {frame: 96, cx: width * 0.527, cy: height * 0.51, zoom: 1.06, dollyZ: 0.025, tilt: 0.45, ease: 'smooth'},
  ];
  return {bottom, tall, plate, title, quote, keys};
}

export function buildManifest({manifest, width, height, timeline}: BuildManifestContext) {
  const {title, quote, keys} = layout(width, height);
  emitArchivalMoveEvents(manifest, [
    {type: 'parchment_turn', frame: 15}, {type: 'archival_swell', frame: 25},
    {type: 'wax_seal', frame: 45}, {type: 'camera_focus', frame: 100},
  ]);
  for (const [id, text, block, lineHeight] of [
    ['gate-title', title.title, title, 118], ['gate-detail', quote.text, quote, 90],
  ] as const) {
    const {x, y, width: blockWidth, fontSize, startFrame, endFrame} = block;
    emitArchivalTextEvents(manifest, {
      id, text, fontSize, fromFrame: startFrame, writeEndFrame: endFrame, toFrame: timeline.totalFrames,
      box: projectPlaneBox([x, y, x + blockWidth, y + lineHeight], multiplaneCameraAt(endFrame, keys), 0, width, height),
    });
  }
}

export function Scene() {
  const {frame, width, height} = useFilm();
  const {bottom, tall, plate, title, quote, keys} = layout(width, height);
  return <>
    <MultiplaneStage cam={multiplaneCameraAt(frame, keys)}>
      <DepthPlane depth={0.48} opacity={0.28} warmth={0.35}>
        <ArchivalKenBurns x={-width * 0.15} y={-bottom * 0.18} width={width * 1.3} height={bottom * 1.4}
          variant="scroll" frameStyle="borderless" startScale={1} endScale={1} startFrame={1} endFrame={1} />
      </DepthPlane>
      <DepthPlane>
        <ArchivalKenBurns {...plate} variant="architecture" startScale={1} endScale={1.12}
          endFocus={[0.5, 0.62]} startFrame={15} endFrame={96} />
        <ArchivalFocusRing x={plate.x + plate.width * 0.37} y={plate.y + plate.height * 0.58}
          width={plate.width * 0.26} height={plate.height * 0.27} startFrame={100} endFrame={119} />
      </DepthPlane>
      <DepthPlane depth={1.16}><ArchivalDustCurtain /></DepthPlane>
      <DepthPlane depth={1.32}>
        <ParallaxCutout x={width * (tall ? 0.66 : 0.76)} y={bottom * 0.52}
          width={width * (tall ? 0.24 : 0.16)} height={bottom * 0.34} startFrame={24} endFrame={45} rim="brass" />
      </DepthPlane>
      <DepthPlane depth={0}>
        <ArchivalPlaque {...title} seal="horizontal" />
        <ArchivalQuoteStrip {...quote} />
      </DepthPlane>
    </MultiplaneStage>
    <ArchivalSubtitles />
  </>;
}
```

## 11. 变化空间（Variation space）

保持可读的层次和一次有理由的细节指认。光源可随题材偏向纸面或器物；远背景可从完整画卷换为同主题的版心与装裱。

- **三种结构**。同一机位比较两代照片；沿一条驿道穿过不同地貌；从印痕推到印钮再回到题款。
- **三种开场**。空画框先显出一道边光；器物轮廓掠开露出旧照；暗处只留半枚章印等旁白点明位置。
- **三种结尾**。退回全景读清地点；止在题款与位置的对照；留在局部未释的缺口，让展灯暗下来。
