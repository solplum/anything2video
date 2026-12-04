# 硬派漫画（Jojo）— 风格书

> 把心理冲突转成纸上的力量。墨线分开两个视角，网点压暗隐情，关键一拍用集中线、反色与凸版般的拟声字砸出结论。

## 1. 本质与非我边界（Essence, and what it is not）

- 斜切的重墨格线让视角互相挤压。斜线方向应能说明对抗、闯入或注意力分布。
- 用大块实墨塑造动作和人物。高光靠形状切出来，阴影靠粗网点压出厚度。
- 拟声字有可读的字面和厚重的侧边，在爆发的一拍进入场内；紧张处用更小的浮动字留气口。
- 用原创角色或符号来演示冲突。排版可汲取热血漫画的切线与强对比，造型、分镜和字样由当集重新设计。

## 2. 材质与渲染（Materials & rendering）

整页底板拉出斜向墨沟，面板用直边多边形裁切，内沿用约 6 px 的实体墨描边围合。集中线由尖锐的长楔子组成。从焦点到边缘的路上先留出一块安静区域，再沿外周汇聚密线。用不规则硬边切出成片的 Ben-Day 网点影，保持大面积的颜色块整洁。

面板内的插图、网点和冲击线属于该格，随面板裁切、抖动或拉近。纸面边界可在逐格转换时保持固定，叙述字幕贴屏幕安全区。所有拟声字用 HTML 字形和实体墨边；连续投下几层硬边字影做出侧厚，避免远距离模糊。默认场景用矢量形状程序化构成。

## 3. 色彩逻辑（Colour logic）

- 示例色板以皇家紫 `#4c1d95` 承托大面积留色，以酸金 `#facc15` 迎击桃红 `#ec4899`，以深墨 `#0c0a14` 锁住边框与暗部，米白负责眼神、纸面和文字亮部。
- 主格和对格可交换明暗面积，但同一幕先确立一方的强调色。硬切时整套色彩一起变化，墨线继续维持形体层级。
- 反色由叙事冲击触发，进入前把重要的轮廓摆清楚。大面积浅色画面仍需要留出显著暗块以免看丢裁切方向。

## 4. 字体与字幕（Type & subtitles）

拟声字和角色标记用引擎加载的 Noto Sans SC 重字重。拟声字可用汉字或片假名，字面常用 110–170 px 并保持宽阔笔画；线索或数值常用 46–70 px。标签描边宽度低于主笔画宽度，声音字夸张倾斜时要给投影留边。小型漂浮字属于场内的节奏点，可以用 `aria-hidden` 标为装饰。

`JojoSubtitles` 用深墨色衬底与斜向色块呼应装订边。字号与布局按画幅交给核心字幕。正常旁白保持稳定，画面可以抖动或定格。关键字从落稳、变色或遮挡解除后达到实际阅读时长 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`。

## 5. 运动质感（Motion quality）

先在画格里留张力，爆发的一拍采用 `SPRING.bouncy` 弹性重落改姿势和色调，接着让高频震颤快速衰减。文字撞击时可短暂放大并用物理弹簧落稳，墨线借同一位移回到原位。持续段维持 30 fps 的 ±25% 大幅度集中线呼吸与半调网点流动，正反角色面板带独立微漂与呼吸动势。严肃结论后以 `ColorInvertFreeze` 弹簧推近并反色停格，随后利落弹回恢复运动。跨幕切换必须使用溢边斜刀切（`DiagonalPanelTear`）或满屏推镜遮蔽，待完全覆盖后再切换色板。

读数与判定卡使用倾斜切角漫格与重墨网点，进场带弹簧冲击并去除平面白框质感。紧张漂浮字从不同高度、以不同相位上升，在周期交界处退尽再出现。背景集中线主要沿径向推动，避免背景和文字在同一方向猛冲导致注意力散掉。

## 6. 镜头语法（Camera grammar）

- **对势分格**把两方选择放在斜线两边，重复剪影角色必须通过缩放、裁剪、镜像、倾角或反色区分焦距与景别（禁止全程同框同距重复）。
- **向焦点爆冲**让长线从边缘集中到一点，使视线越过留白；常用于揭示抉择或一条关键证据。
- **负片停脸**在冲击帧弹簧推近并反转色彩。停顿应能留一份清楚的形状与冲击白框，然后弹回恢复运动。**整页拉开**让上下两格重新建立先后关系，跨幕转场不得硬切空底。
- 主体在画格中至少占画面短边三分之一。16:9 正文落在 y=0..910，9:16 落在 y=0..1600。还要检查斜向裁片和拟声字描边的最大外沿，避免纵向裁切掉眼神、数值或读字下沿。

## 7. 声音与拟音（Sound palette）

对峙时让低频和静默交替。出刀切格用 `speed_whoosh`，拟声字重落用 `manga_slam`，反色近景用 `freeze_sting`，幕后压力可以用 `menacing_rumble`。叠加多个动作时先给叙事转折留一个主起音，把相邻动作放在前后几帧。低频保持轻，字头和单字拟声的前沿留清楚。

混音目标 −16 LUFS，验收 −17..−15 LUFS，母带 WAV −2.0 dBTP，成片 AAC ≤ −1.5 dBTP。旁白侧链只压音乐，必要时另把爆击音增益或时长往下调整。

## 8. 介质独有动作（Native moves）

- `MangaPageStage` 固定斜墨沟、硬边色层和网点，在指定帧一拍换色。可用于证词冲突、两种解法擂台、真假形势反转。
- `DiagonalPanelTear` 让两块互补的裁片共享一条刀口，刀线两侧轮流占满视野，起势配 `speed_whoosh`。可用于换说话方、公开反证、揭开隐藏的选项。
- `SpeedlineBurst` 从同一焦点画出有固定角度的深浅楔形线，内端随帧轻微压进。可用于拳势集中、目光交锋、时间耗尽。
- `OnomatopoeiaSlam` 以倾斜字面、实体描边和堆叠字影打出厚度，能同时抖动传入的画格。用 `emitJojoTextEvents` 登记 `manga_slam` 与完整读字区间。可用于宣判、零件卡榫、选项猛然锁定。
- `ColorInvertFreeze` 在当前标记帧截住子画层时间并拉近，瞬时反转综合色调，入点配 `freeze_sting`。可用于识破伪装、发现差一票、决定性失误。
- `MenacingAura` 让浮动的「ゴ」或「咚」在背景分批上升并淡出，初起配 `menacing_rumble`。可用于临门犹豫、假笑背后的张力、计时结束前的停顿。
- `MangaAssetFrame` 给原创程序化剪影或获准的图像加斜边墨框与网点阴影。可用于匿名证人、道具特写、对方眼中的同一事件。
- `JojoSubtitles` 在页底提供稳定的旁白，可双色突出对手、行动和反行动、并列的数字结果。

## 9. 介质陷阱（Pitfalls of the medium）

集中线打到字面上会产生假笔画。线尖要停在焦点外，字区可以用纯色实块留空。先缩小到分镜缩略尺寸检查视觉重心，再放大检查网点与笔画。反色前交代一次正常构图，定格只在关键拍使用。

画格应保持同一条清晰的裁切边，检查撕开期间斜边经过的视野。绘制人物时让眼睛、整体剪影和灯下暗区可辨。拟声字在稳定后读字，其瞬间放大与侧厚也要留裁切余量。

## 10. 引擎接口（Engine）

入口 `template/src/styles/jojo/index.ts`。`stage.tsx` 的 `paletteCuts` 按帧选用命名色板。`moves.tsx` 的切格、集中线、反色和 `typography.tsx` 的活动字均由 `useMangaFrame` 读取逻辑帧。反色层中的自定义运动也用此钩子，尺寸和字幕仍从核心上下文获取。把字幕留在停帧层外持续读时间轴。正文登记实际稳定后的外框，独立动作使用 `emitJojoMoveEvent`。

`MangaAssetFrame` 默认展示程序化剪影，允许用子节点绘制原创矢量。只有显式传入 `allowAsset` 和 `assetId`，且素材清单策略允许并提供已暂存的 `image` 或 `ai-image` 的 `publicPath`，才读入素材。开启前为运行登记已获使用许可的图像。

示例时间轴为 226 帧。子画格的大小跟随当前画幅，停帧不会暂停屏幕字幕。

```tsx
import React from 'react';
import {aspectFromDimensions, useFilm, type BuildManifestContext} from '../../core';
import {
  ColorInvertFreeze, DiagonalPanelTear, JojoSubtitles, MangaAssetFrame,
  MangaPageStage, MenacingAura, OnomatopoeiaSlam, SpeedlineBurst,
  emitJojoMoveEvent, emitJojoTextEvents,
} from '../../styles/jojo';

const slam = {text: '轰!', startFrame: 112, toFrame: 218, size: 136};
const label = (width: number, safeBottom: number) => ({
  x: Math.round(width * 0.27), y: Math.round(safeBottom * 0.64),
});

export const Scene: React.FC = () => {
  const {width, safeBottom} = useFilm();
  return (
    <>
      <ColorInvertFreeze startFrame={155} endFrame={165}>
        <MangaPageStage paletteCuts={[{frame: 112, palette: 'electric'}]}>
          <OnomatopoeiaSlam {...slam} {...label(width, safeBottom)}>
            <MenacingAura startFrame={25} toFrame={86} />
            <SpeedlineBurst y={safeBottom * 0.41} />
            <DiagonalPanelTear startFrame={86} endFrame={112}
              first={<MangaAssetFrame x={width * 0.17} width={width * 0.72} />}
              second={<MangaAssetFrame x={width * 0.06} width={width * 0.72} facing="left" />} />
          </OnomatopoeiaSlam>
        </MangaPageStage>
      </ColorInvertFreeze>
      <JojoSubtitles />
    </>
  );
};

export function buildManifest({manifest, width, height}: BuildManifestContext) {
  const {x, y} = label(width, aspectFromDimensions(width, height).safeBottom);
  emitJojoTextEvents(manifest, {
    ...slam, id: 'clash', fontSize: slam.size, box: [x - 26, y - 65, x + 300, y + 190],
  });
  emitJojoMoveEvent(manifest, 'menacing_rumble', 25);
  emitJojoMoveEvent(manifest, 'speed_whoosh', 86);
  emitJojoMoveEvent(manifest, 'freeze_sting', 155);
}
```

## 11. 变化空间（Variation space）

画格宽窄、轴线方向和换色频率都由冲突形状决定。外在动作可以几乎没有，让剪辑和大面积留墨给内在变化建立踪迹。也可以几次更换焦点，用很少的字显示外在连锁反应。

- 结构三种：同一证物被两方分别解释；交错的小格汇进一个全景；一个改口瞬间分出并行后果。
- 开场三种：先给空白格，再让线条涌进来；第一个声响割开墨块；手刚碰到纸缘就停格。
- 结尾三种：聚拢格线压向唯一选项；双方留白停在整页两端；还原原色露出最后一张图。
