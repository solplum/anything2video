# 皮影戏台（Shadow Puppet）— 风格书

> 隔着一张半透的戏幕观看皮偶。灯心、镂空花纹、竹签和能弯折的皮片都参与表演，光影将微小的操纵放大成可读的动作。

## 1. 本质与非我边界（Essence, and what it is not）

- 一盏灯照亮戏幕，木台口维持稳定的观看边界。纸纤维和灯色都在幕上，偶的边缘随它离幕的距离变化。
- 以雕刻的透色皮片组成剪影。人物有侧脸和片状衣装，花纹以真实孔洞漏出幕光。
- 肩、肘、膝有可辨的支点。竹签的另一端指向幕下，观众能沿着签找回手腕的动作。
- 概念、物件和人物都尽量用片状形体讲述。用剪影重叠表现层次，把空气透视、柔化留给背光投射。

## 2. 材质与渲染（Materials & rendering）

戏幕借鉴油润的桑皮纸质感。底层从灯心的浅蜜金渐变到屏缘琥珀褐，叠细而稀的交错纤维。幕边有两重深色木线与窄幅暗红布边。木框、布边和幕纹固定在台口，换镜时只在整体上或幕内调整景别，皮片和竹签仍沿自己的枢轴移动。字幕带固定在屏幕空间。

皮片参考薄刮的驴皮，以半透彩色填充与细墨边缘模拟染色。衣襟、冠帽和袖口写成带有丰富镂空孔洞的 SVG 轮廓，用偶奇填充（`evenodd`）让温暖幕光清晰穿透。移除生硬的黑灰阴影叠层，保留透光染皮本色与近灯放大投影；幕面灯色与投影共享有机闪烁与木框呼吸。

## 3. 色彩逻辑（Colour logic）

- 示例色板以油纸 `#f4d9a0`、褪光处的琥珀 `#b8722c`、木框 `#1e120a` 构成受光层次。
- 皮片用深朱红 `#b91c1c`、青绿 `#0f766e`、赭金 `#d97706` 与炭墨 `#1c1410`。红绿可辨两件皮偶，金只点在销钉和透光边缘，让观众先看见剪影，再看见精细刀口。
- 幕光在孔洞中延续，色相由染色皮片控制。提亮时优先照亮纸背，让画面的墨边保留明显的暗度。

## 4. 字体与字幕（Type & subtitles）

牌匾使用引擎自带的 Noto Serif SC。横匾适合紧凑的四到六字，竖匾需要给字高和纸边留出空间。横幅主匾常用 58–84 px，配角标签 40–52 px。使用 HTML 横排或竖排，便于把吃到背光的字面做得清楚。

`ShadowSubtitles` 用深木色纸带承托浅纸色字符。角色短语用浅琥珀或青绿区分，勿只凭颜色分辨主客。横幅通常用 58 px，竖幅由核心根据宽度折行。实际阅读时长 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`，匾额在完整坐定后开始计时。

## 5. 运动质感（Motion quality）

灯光与油焰按 `fbm1` 有机摇曳求值，`LampShiftTransition` 使用 `SPRING.gentle` 缓入缓收；肢体与袖摆带滞后跟随（follow-through），竹签按受力微弯随腕跟随，定格时保持 `fbm1` 呼吸感而非硬死正弦。

入场从幕边送进轮廓，或让已有形体从灯边移近幕布而显出刀工。转身可经过短暂的窄侧影，收势可让后臂稍迟半拍。木框保持静止。固定灯位时，偏影和半影随离幕距离增大；影偶贴幕时两层重合为锐利轮廓。

## 6. 镜头语法（Camera grammar）

- **台口全景**给出人物进出方向和边幕位置，适用于队列、走位或多个操纵点的协作。
- **盯轴特写**放大销钉、镂空或竹签连接处，动作应沿可辨的弧线发生。
- **横跟入幕**用平台一侧作为画外空间，引导观众追踪动作方向。**交灯换场**移动灯心和投影，利用阴影展开引出下一物件。
- 关键剪影或演示组合至少占短边三分之一。16:9 正文留在 y=0..910，9:16 留在 y=0..1600，并额外避开台口饰线和帘边的覆盖区域。竖幅把精细花纹移到中上部便于近观，留出手势和竹签的方向。

## 7. 声音与拟音（Sound palette）

鼓锣负责点位，竹木碰叩负责干脆的落座，纸幕摩擦负责慢转场。落牌可用 `wood_clack` 或 `gong_hit`，灯扫起音用 `screen_rustle`，扑、转、定的重拍可用 `gong_hit` 或 `drum_roll`。环纹描出部分可辨击点，别在每一个肢体关节各放一声。灯亮之前和片尾将暗时可以留少量静处，让一点响动有余音。

混音目标为 −16 LUFS，验收 −17..−15 LUFS，母带 WAV −2.0 dBTP，成片 AAC ≤ −1.5 dBTP。短锣声的尾部很长，跨旁白时用侧链闪避，保住字头。

## 8. 介质独有动作（Native moves）

- `PuppetScreenStage` 维持木台口、布边和纸幕，把灯位传给纸背的偶。闪烁由正弦与固定散列组成。可搭出手影辨形、两方对角行礼、幕内外的方向示意。
- `ArticulatedPuppet` 将透色皮片挂在肩、肘、膝和颈部的旋转轴上，两腕和躯干连接竹签；偏影按点光源投影重新定位、放大并柔化。可演转臂作揖、两步踏鼓、放大冠帽刀纹。
- `LampShiftTransition` 在两个灯位之间扫亮油纸，同时改变影偶的偏影方向和亮度。起势登记 `screen_rustle`。可做日影换面、暗场中找物、室内外的空间交接。
- `OperaBannerPlaque` 让描边的半透明纸牌沿短轨落定，支持横匾和竖签。用 `emitShadowTextEvents` 登记读字和落定时的 `wood_clack` 或 `gong_hit`。可做戏班题名、年月地名、选中同形物件的一端。
- `PercussionPulseRing` 把受击幕面上的明暗边画成扩散的双环。用 `gong_hit` 或 `drum_roll` 对应起点。可加强停步、两人同拍击掌、幕外声响传入。
- `ShadowSubtitles` 用木台下缘的暗色带承托旁白，可同步标出两个角色、前后两个步骤、一对相反方向。

## 9. 介质陷阱（Pitfalls of the medium）

剪影的轮廓要先在缩小画面上能辨认，随后才值得放大看刀花。花孔真实透出底层；如果画成亮白斑，换灯时会把孔固定成颜料。皮片边缘的墨线要细，别把彩色透光部分淹没。

悬空竹签像断线会破坏操纵关系，检查签和腕在最大弯角时仍碰在一起。双人叠影要保留两侧的不同侧脸或冠形。灯距变化时留出扩大后的边界。昏暗段节制灯光，但要能认出主要剪影。

## 10. 引擎接口（Engine）

入口为 `template/src/styles/shadow-puppet/index.ts`。`stage.tsx` 的 `lamp.x/y` 是安全幕面的宽高比例。`puppet.tsx` 的 `x/y` 是影偶躯干原点的像素坐标，`distance` 是偶到戏幕的投影距离，单位为像素，须小于灯到幕的深度（短边的 0.76 倍，以安全区为高）。`pose` 的角度用度表示，肘、腕和膝各自相对于父关节转动。偶需放进灯幕组件内。

`moves.tsx` 提供扫灯与扩散环，`typography.tsx` 负责牌匾。`emitShadowMoveEvent` 与后者的文字登记函数可在 `buildManifest` 直接调用。环纹的鼓点依引擎默认滚鼓时长取样，锣声与纸幕摩擦声在对应动作帧写入。

示例时间轴为 224 帧。牌匾、影偶与灯扫共用两种画幅的安全幕面。

```tsx
import React from 'react';
import {aspectFromDimensions, seg, useFilm, type BuildManifestContext} from '../../core';
import {
  ArticulatedPuppet, LampShiftTransition, OperaBannerPlaque, PercussionPulseRing, ShadowSubtitles,
  emitShadowMoveEvent, emitShadowTextEvents,
} from '../../styles/shadow-puppet';

const plaque = (width: number, safeBottom: number) => ({
  text: '灯下试影', x: Math.round(width * 0.14), y: Math.round(safeBottom * 0.13),
  size: 60, startFrame: 8, toFrame: 138,
});

export const Scene: React.FC = () => {
  const {frame, width, safeBottom} = useFilm();
  const tall = width < safeBottom;
  return (
    <>
      <LampShiftTransition startFrame={92} endFrame={147} to={{x: 0.32, y: 0.38, intensity: 0.83}}>
        <PercussionPulseRing startFrame={154} sound="drum_roll" x={width * 0.64} />
        <ArticulatedPuppet x={width * (tall ? 0.57 : 0.65)} y={safeBottom * (tall ? 0.44 : 0.36)}
          distance={21 + 106 * seg(frame, 99, 147)} pose={{rightArm: -62 + 26 * Math.sin(frame / 18)}} />
        <OperaBannerPlaque {...plaque(width, safeBottom)} />
      </LampShiftTransition>
      <ShadowSubtitles />
    </>
  );
};

export function buildManifest({manifest, width, height}: BuildManifestContext) {
  const {safeBottom} = aspectFromDimensions(width, height);
  emitShadowTextEvents(manifest, {id: 'lantern-plaque', ...plaque(width, safeBottom)});
  emitShadowMoveEvent(manifest, 'screen_rustle', 92);
  emitShadowMoveEvent(manifest, 'drum_roll', 154);
}
```

## 11. 变化空间（Variation space）

主戏可以由一只皮偶的局部动作撑住，也可以用偶的数量、帘的遮挡或灯的远近交替控制尺度。充分利用戏台横向出入和纸面纵向的光度变化。

- 结构三种：同一道具在不同灯位下受光；从外形拆到单个枢轴再组装；让两只皮偶轮流演同一个动作。
- 开场三种：先听小鼓再见剪影；最亮处留下一个透光小孔；两根签从幕下同时探进来。
- 结尾三种：偶退至帘后只余灯光；一只偶停在半侧影等待回响；暗影与皮片轮廓在贴幕时合一。
