# 史图兵推（War Chronicle）— 风格书

> 从地图上的一枚筹片讲清一场战役。先看地形如何约束选择，再看队形如何经过它，最后让战线的变化回答这一回合发生了什么。
> 参考《历史调研室》与 Kings and Generals 用地图组织时间和地理的叙事手法，底图、筹片和图版使用本项目的原创编排。

## 1. 本质与非我边界（Essence, and what it is not）

- 一幅图里有三种可追踪的变化。兵力沿途增减、前线更换位置、地图范围随叙事抬高或压低。观众应当能循着同一处河湾或关隘看完因果。
- 开场用海岸或山口定向。每处落点回答一个问题，例如哪段山脊挡住视线。
- 同一股部队沿途保留颜色和筹片标记。需要同屏比较时，让带宽、走向和受控地的纹理承担不同信息。

## 2. 材质与渲染（Materials & rendering）

羊皮纸色海面加两道浅陆棚。海岸、国界取自离线 world-atlas 的 1:110m 矢量资料，经纬网每十度一格。纸框保持屏幕尺寸，罗盘长针随地图转向。

陆面以低地为底，山脊的浅面偏西北、深面偏东南。默认山带沿概略山系排布，供远景认地貌。近镜可用 `terrainPolygons` 指定归一化高程，按低地、丘陵、高地、高山四级调色，再用 `mountainRidges`、`rivers` 和 `cityMarkers` 补入区域信息。传入山脊集合会接管默认山带。河道和地形在陆地内裁切。近代之前的场景应关闭现代国界，并依研究素材绘制当时适用的控制区。

## 3. 色彩逻辑（Colour logic）

海面 `#c5c1af`、大陆架 `#d2ccb8`、低地 `#dfd5bc`、丘陵 `#cabd98`、高地 `#ae9973`、山体 `#826f50`，山脊以 `#594a37` 定形。地图边界为 `#3b3126`，正文为 `#261e17`。同一场景把朱红 `#a82c2a`、靛青 `#2c4f73` 分给两支队伍，控制区采用相应的 34% 透明色和斜线。铜金 `#b88635` 抬起年代针和档案夹角，橄榄绿 `#556847` 适合表示工事。去色预览还应看得出移动方向、前线齿向和筹片符号。

## 4. 字体与字幕（Type & subtitles）

正面地名、史料引语用 `FONT_SERIF`，年份或简短代号用 `FONT_MONO`。地名以 44–60px 为宜，小地名保留 40px，字面要经过最远镜头和竖版取景检查。字牌放在屏幕坐标中，用地图上的锚点定位。即使地形旋转，地名也保持端正。画内字从完整显现开始持留 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`。地图边界落到字幕之前，横版至 910px，竖版至 1600px。字幕用暗褐纸带、铜线和暖纸白，红令签与铜金用于少数关键词。

## 5. 运动质感（Motion quality）

按 30fps 和一号帧写动作。行军带沿折线分段弧长推进，各折点段维持恒稳推力而不拖泥带水，展开后箭齿持续沿线缓缓流动；带宽以统一兵力比例沿全程递变，箭尖仍指向行进方向。筹片以 `SPRING.snappy` 利落弹入并带轻量桌面微漂，抵达交锋点可短促弹跳后坐，破阵时碎片沿来路散开。战线前推保留原有折点的地理对应，线齿随拍呼吸。地名纸牌与插页图版采用弹簧落位展开而非纯透明度淡入，确保叙事节拍清晰可感。

## 6. 镜头语法（Camera grammar）

先用全局镜头交代方位，推进至桥头时保留一个地形参照。跨战区时，van Wijk–Nuij 相机会抬高越过中间地带，再以 `outCubic` 缓冲落向新焦点并接续单调缓推。关键帧写世界中心、取景横宽和可选旋角，后一帧决定缓动、曲率或硬切。横竖版的光轴都在地图有效区中心，罗盘长针随旋转同步带微振。镜头落定后给城名和图版留出阅读时间。

## 7. 声音与拟音（Sound palette）

纸卷展开用 `map_unroll`，第一次看见调动用 `horn_call`，两线接触可落一次 `war_drum`，骑兵有足够近的叙事视角时可用 `hoof_beats`。同一画面中的重复移动可共享一次声音起点。拟音避开密集旁白，战线改线后让人声接回解释。混音沿用 `-16 LUFS` 目标，成片 AAC 为 `-17..-15 LUFS`、真峰值 `<= -1.5 dBTP`，母带 WAV 真峰值目标 `-2.0 dBTP`。

## 8. 介质独有动作（Native moves）

- `ChronicleMapStage` 把经纬格、陆棚、河网与筹片放在同一张可巡游地图上，海纸与罗盘贴住屏幕。适合读渡口、追粮道、比较补给半径。
- `TroopFlowRibbon` 沿弧长推进，带宽对应兵力，箭齿提示行进方向。可表现减员、增援或运力变化。并列比较时统一带宽比例，标明兵力估计的单位和范围。
- `FrontlineSweep` 让带斜线内缘的域面随战线推进，线齿明确朝向。起止轮廓按同一方向布点，首点对齐同一地形特征。对应顶点会逐个过渡，数量不同则按弧长重采样。
- `WargameCounter` 给步、骑、炮、舰与指挥部各自的兵棋符号，六颗点记录作者定义的等级。冲击和溃散从动作帧起算，单点路线可用于原地驻防。
- `ChronicleTimelineBar` 把连续游标、年号和当前里程碑留在地图顶栏。负年表示 BCE，正年表示 CE，越过纪年分界时直接从前 1 年进入公元 1 年。
- `ChronicleInsetCard` 用角钉与刻版战术小图作图例或插页。可换成获准原件，保留边缘和原始比例。需要标出处时在旁边排字牌。
- `ChronicleLabel` 以纸牌和朱漆牌区分地名与事件标识，使用固定字阶和逐帧剪裁或淡入。`ChronicleSubtitles` 为旁白提供独立的深底阅读区，关键词可用朱砂和铜金分组。

## 9. 介质陷阱（Pitfalls of the medium）

- atlas 岸线适用于概览。小渡口、古岸线与不确定边界需单独勾画或加注。史料有分歧时，图例写清所用口径。
- 跨投影接缝的长线应先按所用投影分段。动画带宽和筹片大小是地图单位，成片需检查放大后的遮挡。紧邻的两个位置尽量分开入镜。
- 运镜期间检查地名的最大外接框。图形用 SVG，文字留在屏幕 HTML 中。

## 10. 引擎接口（Engine）

从风格目录的 `index.ts` 导入。先建 `createChronicleProjection`，可选 Natural Earth、墨卡托、兰伯特正形圆锥。投影配置相同会复用只读地图路径。用 `geoToMap([经度, 纬度])` 投进世界坐标，兵棋与战线放在地图的子节点，字牌、时间尺和图版放进 `overlay`。用 `chronicleViewAt` 和 `projectChroniclePoint` 同步屏幕锚点，矩形的四角范围由 `projectChronicleBox` 给出。插页传入 `assetId` 时，素材策略需为 `real-assets`、`ai-images` 或 `hybrid`，清单条目需为已暂存且有 `publicPath` 的 `image` 或 `ai-image`。

把虚构兵推示例保存为影片目录的 `Scene.tsx`，用 `defineFilm` 接入。示例时间轴为 186 帧。

```tsx
import React from 'react';
import {useFilm, type BuildManifestContext} from '../../core';
import {
  ChronicleMapStage, ChronicleLabel, ChronicleTimelineBar, ChronicleInsetCard,
  ChronicleSubtitles, TroopFlowRibbon, WargameCounter, FrontlineSweep,
  createChronicleProjection, chronicleViewAt, projectChroniclePoint,
  emitChronicleMoveEvents, emitChronicleTextEvents, type ChronicleCameraKeyframe,
} from '../../styles/war-chronicle';

const map = createChronicleProjection({projection: 'mercator', center: [112, 35], scale: 840});
const west = map.geoToMap([107.4, 34.7]);
const east = map.geoToMap([117.6, 35.7]);
const route = [west, map.geoToMap([112.2, 35.5]), east];
const westView = {cx: west.x, cy: west.y, viewWidth: 200};
const keys: ChronicleCameraKeyframe[] = [
  {...westView, frame: 1}, {cx: west.x + 12, cy: west.y - 4, viewWidth: 224, frame: 74, ease: 'outCubic'},
  {cx: east.x, cy: east.y, frame: 112, viewWidth: 203, ease: 'smooth', rho: 1.65},
];
const notes = [
  {id: 'west-pass', text: '西岭关', point: west, startFrame: 10, endFrame: 23, toFrame: 73},
  {id: 'east-ford', text: '东河埠', point: east, startFrame: 115, endFrame: 128, toFrame: 186},
];
function labelAt(note: typeof notes[number], width: number, height: number) {
  const point = projectChroniclePoint(note.point, chronicleViewAt(note.startFrame, keys), width, height);
  return {x: point.x + 24, y: point.y - 74, fontSize: 48};
}

export function buildManifest({manifest, width, height}: BuildManifestContext) {
  emitChronicleMoveEvents(manifest, [
    {type: 'map_unroll', frame: 6}, {type: 'horn_call', frame: 53}, {type: 'war_drum', frame: 139},
  ]);
  for (const note of notes) {
    const {x, y, fontSize} = labelAt(note, width, height);
    emitChronicleTextEvents(manifest, {
      id: note.id, text: note.text, fontSize, fromFrame: note.startFrame,
      writeEndFrame: note.endFrame, toFrame: note.toFrame, box: [x, y, x + 202, y + 74],
    });
  }
}

export function Scene() {
  const {width, height} = useFilm();
  const at = (x: number, y: number) => ({x: east.x + x, y: east.y + y});
  return <>
    <ChronicleMapStage geography={map} keyframes={keys} showCountryBorders={false}
      cityMarkers={[{...west, kind: 'fort', radius: 1.6}, {...east, kind: 'port', radius: 1.6}]}
      rivers={[{points: [at(-8, -32), at(4, -13), at(0, 0), at(9, 18), at(26, 32)], width: 0.8}]}
      overlay={<>
        <ChronicleTimelineBar startYear={-2} endYear={2} startFrame={1} endFrame={180}
          milestones={[{year: -2, label: '西岭集结'}, {year: 1, label: '东岸对峙'}]} />
        <ChronicleInsetCard />
        {notes.map((note) => <ChronicleLabel key={note.id} text={note.text} {...labelAt(note, width, height)}
          startFrame={note.startFrame} endFrame={note.endFrame} toFrame={note.toFrame} />)}
      </>}>
      <FrontlineSweep path={[at(7, -26), at(11, -11), at(5, 8), at(14, 28)]}
        targetPath={[at(14, -26), at(18, -11), at(12, 8), at(21, 28)]}
        region={[at(7, -26), at(39, -22), at(45, 26), at(14, 28), at(5, 8), at(11, -11)]}
        targetRegion={[at(14, -26), at(39, -22), at(45, 26), at(21, 28), at(12, 8), at(18, -11)]}
        barbSpacing={5} startFrame={113} endFrame={172} />
      <TroopFlowRibbon waypoints={route} startStrength={36} endStrength={18}
        widthPerStrength={0.2} startFrame={53} endFrame={139} />
      <WargameCounter waypoints={route} size={15} unitType="infantry"
        strength={4} status="clash" startFrame={53} endFrame={139} />
    </ChronicleMapStage>
    <ChronicleSubtitles />
  </>;
}
```

## 11. 变化空间（Variation space）

- **三种开场**。从海岸飞向一处山口；在补给线中段亮出渡船；先展开一张小比例草图，再把同一面河湾放回全图。
- **三种结构**。逐段跟一支远征队的运力变化；以年代尺复盘两次控制区变化；从冲突后的阵线倒回会师前的地形选择。
- **三种结尾**。让年针停在议和当天；两条兵力带保留同一比例并列比较；让地图退回到最初的关口，只留下最后一次变线。
