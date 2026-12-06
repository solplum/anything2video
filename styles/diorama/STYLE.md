# 微缩沙盘（Diorama）— 风格书

> 像推近一件展台模型那样理解空间问题。街角、建筑与载具按同一比例嵌到底板，镜头略俯，观众能看见改动怎样影响整个场地。
> 工艺参考建筑事务所实体沙盘、彩色石膏模型、移轴摄影。让体量和距离解释关系，用材料和镜头表现比例。

## 1. 本质与非我边界（Essence, and what it is not）

- 首先读到一整块有边界的模型，然后读到屋顶高度、道路宽度和空间疏密。留一两处熟悉的比例线索，例如车辆、路灯、门或台阶。
- 同一实验的变量应该能拿起、放进底板或沿槽移动。模型是一件带厚度、接缝和承托的物件，场地选择须经一次尺度对照。
- 光源像温暖的工作室顶灯，低对比处仍有柔软材质和阴影。画面的吸引力来自模型精度与可辨识的布局，平均锐化、满屏玩具高光和任意漂浮文字会抵消比例。
- 维持约定比例与地面关系，屋立在地块上、树扎在地表、车轮接触车道。屏幕说明牌采用展签构图并避开观察点。

## 2. 材质与渲染（Materials & rendering）

底板有软圆角和压低的台脚，表层米白或浅砂。内疏外密的桌面接触阴影在世界坐标系里，供镜头转动时跟随透视。体块使用磨砂石膏、浅木、红陶或板岩，以软的顶光表现边和屋檐。墙上窗口稍微凹入或带清晰的窗框，木质展签可用边金与钉帽对应桌上的实件。

真实三维主路由暖色工作台及正交摄影机构成。实体模型在世界空间按帧换位，展签、滤镜和字幕在屏幕空间。显式选用 Blender 底片时，保留编号可查的预渲染图像或视频，在剪辑和构图上遵守相同层级。

## 3. 色彩逻辑（Colour logic）

暖米和砂作为面积最大的颜色。砖陶用于建筑或某一组可移动的部件，鼠尾草绿区分植物和公共地块，深板岩描屋顶或道路。金琥珀留给灯泡、测点和暖反光。改造前后沿用既有地块配色，发生变化的部分以材质与边缘标出，避免全画面同时改变主色。

示例色板使用工作室 #ebe4d6、陶土 #d97757、植被 #6b9080、暖砂 #e6ccb2、瓦顶 #4a5568、灯 #fbbf24。

## 4. 字体与字幕（Type & subtitles）

展签使用 Noto Serif SC 与系统宋体栈，正文用 Noto Sans SC。1080p 地块或实验名 40–54px，主要铭牌 52–68px。字幕区为浅石膏色，深木褐色正文和陶、绿强调色仍应满足对比。字幕阅读时长要求 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`。关键名词可与场上的材质色对应，字幕和测量标牌都放在景深模糊层之后。

## 5. 运动质感（Motion quality）

30fps 帧采样。建筑与植物入场使用 `SPRING.bouncy` 二阶物理弹簧落下到位后安定；载具沿分段路径行驶，仅在真实停车起点/终点做柔和加减速，经过拐点保持连续速度并与前瞻航向（lookahead）同步微倾过弯，停车期间保留怠速微振与刹车灯呼吸；行人停步时保有微幅重心摆动。

- **3D 剪纸关节演出与物理断链**：除经典沙盘慢转外，「3D 立体剪纸戏台」支持 `evalWalkCycle` 驱动多层纸偶跨步走上戏台、`evalStrikeAction` 五段式挥剑（配 `hitStopFrames` 短顿帧、3D 弧光斩击波与星芒火花）、`PaperCutSealChain` 物理断链坠落，以及 `evalClashReaction` 驱动敌方持械纸偶受击震退。
- **有动机机位分镜（无正弦晃动）**：通过 `evaluateShotTrack` 将全片拆分为远景开台、图腾入场、步行中景、断链与对撞特写及片尾拉远，并由冲击 `CameraShakeSpec` 触发正交相机滚转与震颤。

## 6. 镜头语法（Camera grammar）

斜上全景让观众读出整体比例（保持适度高俯角与建筑退让，避免前景建筑遮挡车道与行人）。段落之间使用连续滑移过镜，转台连续转动展示前后因果关系；主要沙盘至少占可见画面三分之一，台脚投影与外角留空间，16:9 的展签和观测值位于 y=910 以上，斑马线清晰连接两侧路缘与斜坡。边缘模糊仅覆盖画面外缘，观察区内的最小路标仍应分辨。

## 7. 声音与拟音（Sound palette）

用轻微机轴声 `turntable_whir` 暗示转台起动，陶土块入场发出 `mini_pop`，接触底板时用 `clay_settle`。只有镜头或观察动作确实在记录时才登记 `camera_shutter`。安静的拨弦和木片质感可承接模型停留，让旁白与真实场景声各有位置。目标 -16 LUFS（-17..-15），母带 WAV -2.0 dBTP，成片 AAC <= -1.5 dBTP。响亮卡点收在短包络。

## 8. 介质独有动作（Native moves）

- `DioramaThreeStage` 暖桌面、正交缩尺和逐帧观察角度形成工作室场景。可用于比较断面标高、建筑日照布置、工地运输组织。
- `MiniaturePlinth` 分层倒圆展座整组旋转，所承载的部件跟着移动。可用于模型展览、岛屿分区、仓库工位。
- `ClayBlockPop` 在指定点弹入建筑或植被，载具可接帧路径。触台后迅速安定。可用于分期建设、站点取舍、补给车调度。
- `TiltShiftFocusBand` 画面纵向渐弱的模糊衬出中央清晰区，并可做一次拍摄提示。可用于桥面定位、街角观测、堤坝标高。
- `DioramaSignpost` 木褐牌体、浅金包边和钉帽呈现可阅读的展签。可用于工区名称、模型比例、路线对照。
- `BlenderPlateLayer` 显式选定的成像层按资产 ID 读取实际暂存底片。可用于复杂地形反射、展厅摄影、固定机位的沙盘延时。
- `DioramaSubtitles` 与 `emitDioramaTextEvents` 展签与字幕共用材质颜色，显式登记正文的屏幕位置和时间。可用于步行距离、土地面积、站台容量。
- `PaperCutTheaterStage`、`PaperCutWaveLayer`、`PaperCutTotem`、`PaperCutStandee`、`PaperCutSealChain`、`PaperCutSwordSwarm` 与 `StageSpotlightCone` 构成「3D 立体剪纸戏台」模式：支持以 `camera` 状态驱动多景别机位切换与震屏、带牛皮纸纹理与关节肢体的剪纸角色步行/挥剑交锋（配 `evalPaperCutWeaponWorld` 3D 武器坐标同步）、可崩断下坠的封印铁链，以及配合 `emitPaperCutEvents` 的 `paper_pop`、`sword_chime`、`footstep_gravel`、`chain_snap` 与 `blade_clash` 拟音。可用于修仙/志怪剧场、折叠立体书与武侠戏台。

## 9. 介质陷阱（Pitfalls of the medium）

- 边缘模糊太宽会让观众看不清路线。先校准清晰带位置与宽度，再贴展签。贴在实体上的细字从正常观看距离检查一遍。
- 乱加立面密度会遮住实验路径，高建筑向后排，主要交通或流向置中，必要时抬高镜头阅读连接。
- 模型进场抖动通常来自逐帧累积、非确定性扰动或停机时尚未归位。使用明确的结点、弹性函数和稳定终态。
- 底片时长、方向、裁剪和输出画幅需事先匹配。选择 Blender 底片时需可用的暂存资源。制作人对延时视频与旁白的同步负责。

## 10. 引擎接口（Engine）

入口 `template/src/styles/diorama/index.ts`。底板上表面是 y=0，角度以弧度填写。三维舞台默认叠加景深，可用 `focus` 调整清晰带，展签放在舞台之后。路径使用递增的 `frame` 与模型位置。`DioramaThreeStage` 传入 `engine="blender"` 和 `assetId` 时从清单读取带 `publicPath` 的图片或视频，视频静音。底片可通过 `focus` 显式加上屏幕景深。

示例时间轴为 180 帧

```tsx
import type {BuildManifestContext} from '../../core';
import {
  DioramaThreeStage, MiniaturePlinth, ClayBlockPop, ClaySlab, MiniatureLamp,
  PlasterHouse, DioramaSignpost, DioramaSubtitles, DIORAMA,
  emitTurntableEvents, emitClayPopEvents, emitFocusEvents, emitDioramaTextEvents, type VehicleWaypoint,
} from '../../styles/diorama';

const turn = {startFrame: 12, endFrame: 174};
const house = {startFrame: 21, settleFrame: 48};
const van = {startFrame: 42, settleFrame: 68};
const focus = {center: 0.46, halfWidth: 0.23, shutterFrame: 106};
const sign = {id: 'library', text: '山坡阅览室', x: 1290, y: 744, width: 420, startFrame: 30, endFrame: 180};
const route: VehicleWaypoint[] = [
  {frame: 42, position: [-2.95, 0.042, 0.28]}, {frame: 68, position: [-2.95, 0.042, 0.28]},
  {frame: 146, position: [2.97, 0.042, 0.28]},
];

export function Scene() {
  return <>
    <DioramaThreeStage focus={focus}>
      <MiniaturePlinth {...turn}>
        <ClaySlab size={[7.42, 0.04, 1.28]} position={[0, 0.02, 0]} color={DIORAMA.road} bevel={0.01} />
        <ClaySlab size={[7.42, 0.1, 1.94]} position={[0, 0.05, -1.69]} color="#d5debf" />
        <ClaySlab size={[7.42, 0.1, 1.94]} position={[0, 0.05, 1.69]} color="#dfd3bb" />
        {Array.from({length: 13}, (_, i) => <ClaySlab key={i}
          size={[0.29, 0.007, 0.045]} position={[-3.36 + i * 0.56, 0.045, 0]} color={DIORAMA.cream} bevel={0} />)}
        <group position={[1.42, 0.1, 1.8]} rotation={[0, Math.PI, 0]}>
          <PlasterHouse color={DIORAMA.sage} />
        </group>
        {Array.from({length: 5}, (_, i) => <ClaySlab key={i} size={[0.34, 0.008, 0.09]}
          position={[-0.84, 0.047, -0.48 + i * 0.24]} color={DIORAMA.cream} bevel={0} />)}
        <ClayBlockPop {...house} position={[-2.18, 0.1, -1.7]} />
        <ClayBlockPop {...house} position={[1.76, 0.1, -1.76]} yaw={0.12}>
          <PlasterHouse color="#c29067" />
        </ClayBlockPop>
        <ClayBlockPop {...van} kind="vehicle" path={route} />
        {[-3, -1.6, 0.75, 2.8].map((x, i) =>
          <ClayBlockPop key={x} startFrame={8 + i * 4} settleFrame={30 + i * 4}
            kind="tree" position={[x, 0.1, i % 2 ? 1.82 : -2.28]} />)}
        <MiniatureLamp position={[-0.98, 0.1, 0.78]} />
        <MiniatureLamp position={[2.75, 0.1, -0.81]} />
      </MiniaturePlinth>
    </DioramaThreeStage>
    <DioramaSignpost {...sign} />
    <DioramaSubtitles emphasis={['阅览室']} />
  </>;
}

export function buildManifest({manifest}: BuildManifestContext) {
  emitTurntableEvents(manifest, turn);
  emitClayPopEvents(manifest, house);
  emitClayPopEvents(manifest, van);
  emitFocusEvents(manifest, focus);
  emitDioramaTextEvents(manifest, sign);
}
```

## 11. 变化空间（Variation space）

- 结构一  沿模型上方游览一条完整街区。
- 结构二  固定镜头对照两种桥下通行设计。
- 结构三  逐块拼接公园的三段施工。
- 开场一  从台脚接触桌面的瞬间切入。
- 开场二  用一个邮筒校准整片模型的尺度。
- 开场三  两辆车在坡脚同时向远处行驶。
- 结尾一  收回排队的小车，保留改造后的空街。
- 结尾二  只拍一盏亮着的路灯。
- 结尾三  从抬升的角度一次读清各条支路。
