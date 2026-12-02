# 档案调查（Archive Dossier）— 风格书

> 把推理摆在一张可巡游的证物桌上。观众能沿着地图、门牌、夹页和红线逐步复核，一次翻页就能改变一条线索的分量。
> 借鉴调查纪录片的证据排列、编辑部的纸本标注和现场勘验的时间码。片中卷宗使用原创版式、图形和动线。

## 1. 本质与非我边界（Essence, and what it is not）

- 桌面、夹页、地图和人物记录占据同一空间。红线的两端都有可指认的落点，图上开出的空白也可以成为证据。
- 牛皮卷宗有纸脊和索引耳，散页由回形针固定。纸张压桌时显出重量，展开后才让读者看到内页。
- 一条主线索配一项反例或一处缺口。报告中的推测与现场看见的痕迹应能分别追溯到桌上的具体物件。
- 这套媒介靠空间邻接和证据先后来组织推理，适合读图、交叉核对和检验因果链。装饰性公告板的照片数量和网线密度会弱化这些关系。

## 2. 材质与渲染（Materials & rendering）

桌底为暗棕软木，按固定散列排布细小孔隙和碎屑，纹理固定在世界坐标内。板上纸件用细纤维线、叠页投影、装订折痕区分高度。地图底板使用轮廓线、道路与地块三层矢量形状，允许独立平移放大。黄笔色块位于字面下方，保留原纸明暗。
世界坐标承载纸件、图钉、线和底板。屏幕坐标承载时间码、镜头暗角和底部字幕。计划飞越大幅图纸时，让远端出现可继续跟踪的地形或编号。证物位置、相机关键帧和时间码偏移均是可重放输入。

## 3. 色彩逻辑（Colour logic）

示例色板为暗软木 `#231d18`、马尼拉纸 `#e8dec7`、压深的墨 `#2d241d`、丝线 `#c92a2a`、铜钉 `#bc8c50` 和 42% 透明琥珀黄 `#facc15`。红负责被核对的空间关系，黄负责文字证词，铜色仅落在固定件和窄边。等高线与次级街巷用低饱和的褐绿分出层级。颜色使用应能经受去色预览，关键节点可以加形状或环线帮助辨认。

## 4. 字体与字幕（Type & subtitles）

纸上章名和引语调用 `FONT_SERIF`，现场时间码、坐标和简短笔记调用 `FONT_MONO`。两栈包括随项目分发的思源中文字库，西文等宽在渲染主机按本地字体栈取字。1080p 主标题约 58–86px，叙事证词及标签 40–58px。剧烈运镜后让字面恢复端正，再给读者停留。
字幕用暗软木条和细铜边，关键字标记以少量红黄对应纸面。完整文字持留 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`，从打字或扫色结束之后计。横版预留 170px，竖版预留 320px。

## 5. 运动质感（Motion quality）

相机在 30fps 下连续滑行。卷宗封页绕纸脊转动，接近单页立起时露出纸叠投影；落定后纸张和钉点保持原位。牵线起初有弧，末端接到第二枚图钉后收直。笔扫通过剪裁显露字面和颜料，打字逐个码点显现。揭晓前可以让手上的动作短暂停住，使观众先猜下一处落点。

## 6. 镜头语法（Camera grammar）

俯拍定位交代纸件彼此的距离，横移顺着街巷追踪，拉近区分两句字面相似的证词，退回全景对照反例。把主证物做到画面有效宽度的至少三分之一。板上文字的完整投影落在 `safeBottom` 以内，宽版至 910px，窄版至 1600px。竖版可沿同一卷宗上下巡读，较远的板区分开走。切镜允许在同一钉点、边缘或动作落点对齐。

## 7. 声音与拟音（Sound palette）

翻本、钉住、牵紧分别使用 `folder_open`、`pin_tack`、`yarn_pull`。笔扫与打字使用 `marker_sweep`、`typewriter_clack`，人声重点到来时把拟音移到词间停顿。 `epic` 允许用稀疏的低音维持持续调查的张力。留一小段只有纸页摩擦的空间，可以让反例先被听见再展开放大。混音目标 `-16 LUFS`，区间 `-17..-15 LUFS`，母带 WAV `-2.0 dBTP`，成片 AAC `<= -1.5 dBTP`。

## 8. 介质独有动作（Native moves）

- `DossierCorkStage` 用同一相机矩阵运送软木纹、证物与针脚，屏幕角落的 REC 时间码继续走。适合跨港口追踪货单、纵向复盘堤坝勘验、横查票据归档。
- `ManilaFolderOpen` 用双面纸板绕纸脊揭出带夹散页。适合打开标本鉴定、查阅施工更改、露出拍卖清单。开页在清单登记 `folder_open`。
- `RedYarnPinboard` 让曲线朝终点伸长并减小弧度，到达时放入第二枚铜钉。适合标出站间中转、连接抄表日期、追踪设备失效路径。起落节点可登记 `pin_tack` 与 `yarn_pull`。
- `QuoteHighlighter` 用剪裁带从左向右揭示琥珀色批记与 HTML 引语。适合标示访谈短句、检修手册的阈值、契约中的例外。笔尖启动时登记 `marker_sweep`。
- `TypewriterCaption` 按码点落印并固定基线。适合写入潮位数、车辆经过的时间、证物编号。起印时登记 `typewriter_clack`。
- `EvidencePlate` 纸边通过回形针或半透明胶带压住证物内框。适合比较湿地地形、并列新闻截图、陈列复印的手绘剖面。
- `EvidenceMap` 提供板内独立镜头、道路和点位。适合定位断站、观察坡线密集处、重放林道路径。
- `DossierSubtitles` 把独立字幕留在软木底带。可用黄字标示证词、红签标示事件、强调体标示反例。配套的 `emitDossierTextEvents` 把板面引语和打字动作登记到文字与拟音清单。

## 9. 介质陷阱（Pitfalls of the medium）

- 每条红线要留肉眼能辨认的终点。若接点盖住字面，把图钉移到证物边缘，并令线从空白处经过。
- 示意地图的点位需由作者解释所代表的对象。需要真实位置时，选已授权的原图或使用明确的已知坐标，标出示意图例。保留扫描原件的方向与边缘，避免裁掉证词的上下文。
- 高亮和深暗角都不能吃掉细笔画。检查完全显现帧以及镜头最远端。夹件的阴影贴纸，屏幕字幕停在板面效果之外。

## 10. 引擎接口（Engine）

从风格目录的 `index.ts` 导入。板面接收世界相机 `cam`，地图的 `mapCamera` 使用独立的 1000×600 图内坐标。省略 `assetId` 得到程序地图或作者指定的插图；传入 ID 时要求已暂存的、实际解锁的 `image`。字幕组件放在板面之后。文字和拟音通过 `emitDossierTextEvents`、`emitDossierMoveEvents` 登记，清单框使用屏幕坐标，并覆盖运镜期间的最大外接范围。

将示例存为影片目录的 `Scene.tsx`，把导出的 `Scene` 与 `buildManifest` 交给 `defineFilm`。示例时间轴为 182 帧。镜头沿地图纸内平移，固定在纸页上的两条字使用同一个布局计算。

```tsx
import {aspectFromDimensions, cameraAt, useFilm, type BuildManifestContext} from '../../core';
import {
  DossierCorkStage, ManilaFolderOpen, EvidencePlate, RedYarnPinboard,
  QuoteHighlighter, TypewriterCaption, DossierSubtitles, emitDossierMoveEvents, emitDossierTextEvents,
} from '../../styles/archive-dossier';

function layout(width: number, height: number) {
  const {safeBottom} = aspectFromDimensions(width, height);
  const tall = height > width;
  const folder = {x: width * (tall ? 0.36 : 0.51), y: 150,
    width: width * (tall ? 0.58 : 0.42), height: tall ? 500 : 540};
  const map = {x: width * 0.07, y: safeBottom * (tall ? 0.47 : 0.31),
    width: width * (tall ? 0.86 : 0.36), height: safeBottom * (tall ? 0.37 : 0.53)};
  return {folder, map, tx: folder.x + folder.width * 0.04, ty: folder.y + folder.height * 0.12};
}

const note = {text: '潮湿路段', x: 34, y: 70, size: 48, startFrame: 36, endFrame: 54};
const quote = {text: '盐粒沿路变粗', x: 34, y: 154, size: 58, startFrame: 60, endFrame: 76};

export function buildManifest({manifest, width, height, timeline}: BuildManifestContext) {
  const {tx, ty} = layout(width, height);
  emitDossierMoveEvents(manifest, [
    {type: 'folder_open', frame: 6}, {type: 'pin_tack', frame: 85},
    {type: 'yarn_pull', frame: 86}, {type: 'pin_tack', frame: 108},
  ]);
  for (const [id, val, sound] of [
    ['field-note', note, 'typewriter_clack'], ['finding', quote, 'marker_sweep'],
  ] as const) {
    emitDossierTextEvents(manifest, {
      id, text: val.text, fontSize: val.size, fromFrame: val.startFrame,
      writeEndFrame: val.endFrame, toFrame: timeline.totalFrames, sound,
      box: [tx + val.x, ty + val.y, tx + val.x + val.text.length * val.size, ty + val.y + val.size * 1.32],
    });
  }
}

export function Scene() {
  const {frame, width, height} = useFilm();
  const {folder, map} = layout(width, height);
  const mapCamera = cameraAt(frame, [
    {frame: 1, cx: 500, cy: 300, zoom: 1},
    {frame: 108, cx: 546, cy: 330, zoom: 1.38},
  ]);
  return <>
    <DossierCorkStage timecodeOffsetFrames={364}>
      <ManilaFolderOpen {...folder} startFrame={6} endFrame={33}>
        <TypewriterCaption {...note} />
        <QuoteHighlighter {...quote} />
      </ManilaFolderOpen>
      <EvidencePlate {...map} mapCamera={mapCamera} marks={[{x: 548, y: 340}, {x: 680, y: 406}]} />
      <RedYarnPinboard links={[{startFrame: 85, endFrame: 108,
        from: {x: map.x + 0.78 * map.width, y: map.y + 0.68 * map.height},
        to: {x: folder.x + 0.76 * folder.width, y: folder.y + 0.77 * folder.height},
      }]} />
    </DossierCorkStage>
    <DossierSubtitles />
  </>;
}
```

## 11. 变化空间（Variation space）

保持板上可复核的线索关系。可选俯视定镜或巡视大图，改变纸色明度、悬念停顿与取证范围。
- **三种结构**。双证人交叉核对；同一地点三次勘验；把已知结果沿线倒查至第一张收据。
- **三种开场**。空夹痕提示一页失踪；独立图钉等待第二处锚点；从一条有意留白的目录翻到附录。
- **三种结尾**。缩回到有编号的反例；合起卷宗只露出改判章；把最后一根线停在未证实的端点。
