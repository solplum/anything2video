# 胶片电影（Noir Cinema）— 风格书

> 用宽银幕、银盐明暗和剪接讲解一个可以在画面中辨认的变化。百叶投影给暗部揭开局部，仪式感来自构图与留白。
> 借鉴 35mm 黑白摄影、默片字卡与连续性剪接。人物、美术和关键场面的空间关系由作者独立设计。

## 1. 本质与非我边界（Essence, and what it is not）

- 2.39:1 片窗有可识别的画框，人物轮廓和高光让观众在黑位里找到空间。影片换景靠遮挡、对齐和切点建立逻辑。
- 银盐颗粒细而不断，刮痕是偶发事件。集中在一块银白亮面上的注意力，应能穿过纹理继续读出手势、门框和物距。
- 默片字卡可向画面提问或提供叙事判断。留给画内镜头的动作仍应能用主体的运动和远近层次来说明。
- 装饰成分来自光、纸框和片窗，黑色电影的氛围由阴影落点和明暗层次支撑。

## 2. 材质与渲染（Materials & rendering）

阴影由剪影、灰阶和真实的透视消失线组成。百叶投影（`VenetianBlindLight`）采用 `fbm1` 调速的非线性滑动与角度呼吸，且**仅限置于走廊或背景明暗层**，绝不遮盖信息图版与参数框。人物轮廓采用经典弧线剪影配醒目肩领侧逆光高光边，并带微幅呼吸摆动。颗粒按 1 基帧的散列生成，细纹落在片窗上，给背景和人像同样的银盐质感。人物和房间能轻微随放映门游移，黑色遮幅与字幕钉在屏幕上。真实照片进入银盐帧后统一去饱和并收紧明暗；默认可用纯程序剪影表现轮廓。

## 3. 色彩逻辑（Colour logic）

示例色板深黑 `#09090b`、银白 `#f1efe9`、中灰 `#9ca3af`。黑位维持暗部体积，少量中灰勾出分界，银白用于有叙事价值的亮边和字卡。可以给高光极轻的棕银或钴蓝反光，但仍按黑白片的明度安排主体。
可先关淡色查看直方图和局部轮廓。远景若沉进黑位，可抬一层中间调来给窗框和后墙留下分界。

## 4. 字体与字幕（Type & subtitles）

字卡使用项目的 `FONT_SERIF` 与开源思源宋体，1080p 字卡常在 60–90px。必要的画内标记用同一套衬线至少 40px。手绘边线和角饰离字面保留足够宽度。中文字幕用实黑底、银白字，关键术语以银灰对比。完整文字持留 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`，从转场完全露出文字后计。

## 5. 运动质感（Motion quality）

放映机细微游移是连续帧函数，幅度约一个像素。室内光带随 `fbm1` 缓速漂移，只扫过暗房与走廊衬底。剪接全部通过真实过渡完成：`shutter` 推进银灰片门扫光切换、`iris` 沿银边圆形孔径连续揭示，避免中点突切；`ViewfinderBadge` 采用 `SPRING.snappy` 微升稳落。变焦与移机或镜头剖面演示时，光学镜片、收敛光线与清晰焦点面同步运动，让后墙与光路产生连续清晰变化。

## 6. 镜头语法（Camera grammar）

剪影特写适于让观众先辨识动作，全景利用中轴和不同距离的柱列交代空间。选择能扩展到画面至少三分之一的主景组，同一画面只留一处高光中心。2.39:1 片窗在两种画幅都居于有效区中央，片窗外有连续黑位，竖版中须尤其注意近景主体的屏幕尺寸。横版叙事区截止 910px，竖版截止 1600px。用切镜、虹膜或一次快门扫光切换关键时刻。

## 7. 声音与拟音（Sound palette）

短片门和亮度闪变对齐 `shutter_snap`。字卡落定可登记 `projector_reel`，反转切点可登记 `noir_sting`。室内百叶配少量 `rain_ambience` 作为可见空间的环境音，字卡进出前留一拍给演员和旁白。低脉冲的 `epic` 或克制的 `calm` 都能服务画面。混音目标 `-16 LUFS`，区间 `-17..-15 LUFS`，母带 WAV `-2.0 dBTP`，成片 AAC `<= -1.5 dBTP`。

## 8. 介质独有动作（Native moves）

- `LetterboxStage` 用 2.39:1 片窗裁切，放映门游移只作用于窗内画面。适合拍暗房操作、描绘静音市街、对照前后两道门。
- `FilmGrainOverlay` 用帧散列驱动胶片纹理与偶发乳剂刮痕。适合显影定格、灰阶照片冲印和均一的窄光墙面。
- `VenetianBlindLight` 滑动有倾角的暗房百叶投影，环境音可登记 `rain_ambience`。适合让光线扫过天平、露出剪影手势、标出空间里的前后柱。
- `SilentIntertitleCard` 把 HTML 字面置于装饰艺术双线边框内。适合提出反常现象、显示证人的一句答复、留下将被验证的推断。入卡可登记 `projector_reel`。
- `MontageCutTransition` 连接前画与后画。快门模式扫过一次短闪，虹膜模式沿圆口显影，硬切直接换露。适合切换实验状态、揭开物件剖面、跳到第二位观察者。拟音登记 `shutter_snap` 或 `noir_sting`。
- `VertigoLensRig` 调整相机距离并用焦长守住主体层比例，后墙和柱列随相对深度收放。适合对照长短焦、展示透视压缩、解释运动感的不一致。
- `NoirStillFrame` 把轮廓或暂存照片整理成银盐近景。适合历史街区、门口的目击视角、剪影棚拍。
- `NoirSubtitles` 在片窗之外提供稳定底带。可在银灰里区分说话者、标记线索、强调动作。配套的 `emitNoirTextEvents` 登记字卡及其放映机拟音。

## 9. 介质陷阱（Pitfalls of the medium）

- 画面四周的黑位需要保留，画内暗部需要边缘。剪影和背景都接近黑时，沿人物与背景交界补一段中灰轮廓。
- 颗粒、条纹和露光切换最容易掩盖字号较小的字面。缩略预览时应能一眼认出主体，连续切换的亮度先压到让眼睛能稳定追踪。
- 焦距和移机同时增加会改变主体尺度。想示范希区柯克变焦，固定主体平面相对画宽比例，并在前后帧寻找同一可比较的肩线或轮廓。
- 黑边使用画幅高宽计算，禁止把字幕放入会游移的片窗。单独检查竖版的相对比例、横版接近边沿的字面以及切点前后的真实显现。

## 10. 引擎接口（Engine）

从风格目录的 `index.ts` 取用。用 `noirAperture(width, height)` 得到片窗大小和画面落点，子组件使用窗内坐标。字幕留在舞台之外。默认片窗包裹颗粒，可以调低 `grain` 或更换 `tone`。传 `assetId` 时要求对应策略已解锁并暂存的 `image` 或 `ai-image`。 `NoirStillFrame` 默认保留原照比例，允许显式设为覆满。

示例时间轴为 180 帧。作为影片目录的 `Scene.tsx` 使用时，把它的两个导出交给 `defineFilm`。投影模块和台词清单共用片窗几何，字幕不随片门抖动。片中虹膜开启后揭出完整字卡，清单从全露帧起算读时。

```tsx
import {useFilm, type BuildManifestContext} from '../../core';
import {
  LetterboxStage, VenetianBlindLight, MontageCutTransition, VertigoLensRig, SilentIntertitleCard,
  NoirSubtitles, noirAperture, emitNoirMoveEvents, emitNoirTextEvents,
} from '../../styles/noir-cinema';

const line = '谁移动了后墙？';
const cut = {startFrame: 65, endFrame: 78};
const size = 66;

function geometry(width: number, height: number) {
  const aperture = noirAperture(width, height);
  const card = {x: width * 0.14, y: aperture.height * 0.14,
    width: width * 0.72, height: aperture.height * 0.72};
  return {aperture, card};
}

export function buildManifest({manifest, width, height, timeline}: BuildManifestContext) {
  const {aperture, card} = geometry(width, height);
  emitNoirMoveEvents(manifest, [{frame: 1, type: 'rain_ambience'},
    {frame: cut.startFrame, type: 'noir_sting'}]);
  emitNoirTextEvents(manifest, {
    id: 'intertitle', text: line, fontSize: size, fromFrame: cut.startFrame,
    writeEndFrame: cut.endFrame, toFrame: timeline.totalFrames, sound: 'projector_reel',
    box: [card.x - 2, aperture.top + card.y - 2,
      card.x + card.width + 2, aperture.top + card.y + card.height + 2],
  });
}

export function Scene() {
  const {width, height} = useFilm();
  const {aperture, card} = geometry(width, height);
  const corridor = <>
    <VertigoLensRig x={0} y={0} width={width} height={aperture.height}
      startFrame={10} endFrame={56} />
    <VenetianBlindLight startFrame={1} endFrame={48} />
  </>;
  return <>
    <LetterboxStage>
      <MontageCutTransition mode="iris" {...cut} outgoing={corridor}>
        <SilentIntertitleCard {...card} size={size} text={line} startFrame={cut.startFrame} />
      </MontageCutTransition>
    </LetterboxStage>
    <NoirSubtitles />
  </>;
}
```

## 11. 变化空间（Variation space）

随故事选择镜头走向、相对深度、色温、字卡用量和留白。在没有字卡的镜头里，亮面和空间可接手叙事。
- **三种结构**。沿门窗追查光线；并列两次冲洗的差异；从结果倒看不同距离的视错觉。
- **三种开场**。窄光照进暗房；先切出一张空窗框再让人影进入；让两张对齐的局部照片迅速交替。
- **三种结尾**。收虹膜到远处的消失点；同一人物轮廓在光带离开后退回黑场；硬切回开场的全景以定位变化。
