# 赛璐璐科普（Cel Cartoon）— 风格书

> 用有弹性的轮廓讲清重量、动作方向与相对尺度。大块纯色铺在深墨轮廓里，硬边阴影随着形状走，像逐格重描后压在同一张透明赛璐璐上。
> 语法参考取自手绘动画的预备、剪影、速度节奏、夸张与落地收势。角色轮廓、表演节拍和场景全部重新创作。

## 1. 本质与非我边界（Essence, and what it is not）

- 画面能一眼辨认动作方向。每个关键姿势先做黑色剪影测试，轮廓和接触点承担表情与因果。
- 形变表达材质。软物进入动作前会蓄力，短促拉伸后受撞击挤压再恢复，硬物可主要用位移和转角表现。
- 有底色和一块清楚的暗面。手描沸腾在边缘细微变化，位置、接触点和影子方向仍然稳定。
- 与平面信息图的差异在表演调度。解释关系时可以临时并排或使用量尺，主要叙事靠角色和道具走位。

## 2. 材质与渲染（Materials & rendering）

- 墨线在通常观看距离为 3–4 px，外轮廓略重，内部表情线尽量少。两色块决定体积，暗块在外轮廓内裁切，维持全场共同光向。
- 图形与地面都在世界坐标。沸腾的时间种子由 `stepFrame(frame, 12)` 与 `hashSeed` 确定性算出，用双层手描墨线微抖（禁用逐帧模糊滤镜）叠加微倾角实现锐利沸腾感。裁切标识按实例生成，重用角色时各自决定种子。
- 背景可用大块留空。构图先定地面和支点，确保前景移动时没有若隐若现的旧位置。字幕独立贴底，不跟着人物摇晃。

## 3. 色彩逻辑（Colour logic）

- 奶油色托住墨线，用蓝、珊瑚、薄荷、姜黄区分角色或过程。如果两个对象交换职责，保留各自轮廓色，另用辅助暗部体现职责变化。
- 亮面与阴影必须拉开明度。动作提示用单独一块亮色，高亮主角后弱化背景。成对数据柱用两种易区分的颜色和同一地台。
- 示例色板为奶油 `#fff6d9`、墨黑 `#211d30`、珊瑚 `#ff766e`、珊瑚暗面 `#ca435e`、薄荷 `#60dfbb`、姜黄 `#ffdd65`。

## 4. 字体与字幕（Type & subtitles）

- 使用随仓库分发的 Noto Sans SC。泡泡关键字 56–90 px，图表数字和标签 40–54 px。数字、字母与中文共用基线，避免文字参与沸腾滤镜。
- 字幕是墨线围出的奶油色胶片页脚，黄色、薄荷色标识两组词。横版 56 px，竖版 48 px，长句使用核心字幕的两行布局。
- 字的阅读时间从形变、滚动或裁切结束起计，保留 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`。横版 y=910、竖版 y=1600 以下作为字幕区。

## 5. 运动质感（Motion quality）

- 运动轨迹、物理弹簧（`springStep(..., SPRING.bouncy)`）与手持呼吸（`withHandheld`）以 30 fps 连续求值，描墨沸腾用 12 fps 量化。所有节拍衔接保持动态延续与丝巾/肢体惯性滞后（follow-through），禁止中途僵死定格。
- 拆开预备、发力、接触和余韵。先向反方向压缩或收回，运动峰值给连续的单帧或短姿态，接触触发明显压扁，再用阻尼回到原始剪影。
- 二维面积靠 `scaleX = 1 / scaleY` 保持。落地支点设在画片下缘，允许挤压带来的向外展宽。为关键形变准备左右余量。
- 轮廓形变的两端要有相同顺序的顶点。弹簧允许短促越过目标，然后收束到指定轮廓。

## 6. 镜头语法（Camera grammar）

- 拉远交代角色与支点的关系，平移追踪运动方向。在前后两帧的同一地点比较轮廓，适合读碰撞、杠杆或发力。
- 尺度潜入选一个明确的焦点，两张画片以这个焦点接续。微观画片应换新内容，例如组织剖面、齿轮接触或传感器内部图。
- 主体高度至少占画幅三分之一。唇边、手势末端和图表读数避开字幕带。可用新画片接旧画片的同向轮廓做匹配剪辑。

## 7. 声音与拟音（Sound palette）

- `pop_stretch` 在形变放开时登记，`boing` 在拉回结束转成发射时登记，`zip_pan` 对准尺度潜入起点。以停顿衬托台词关键词，连续弹跳只给一两个结构重音。
- 配乐可从 `upbeat` 起选，注意乐器短音和卡通拟音会竞争。混音目标 −16 LUFS，验收 −17 至 −15 LUFS，WAV 母带 −2.0 dBTP，AAC 峰值不超过 −1.5 dBTP。

## 8. 介质独有动作（Native moves）

- `CelStage` 承载画片和背景，世界尺寸可扩展并由相机进入。适合绕轨道平移、在两行装置间转场、跟踪跳出画外的对象。
- `CelSquashPop` 围绕底部支点，蓄力拉伸再落地挤压，靠解析弹簧收势并保持二维面积。释放点登记 `pop_stretch`。适合橡胶吸盘松开、幼苗破土、软包压缩阀。
- `CelBoilFrame` 用 12 fps 帧步进给同一轮廓确定性的细扰动。可描公交车轮廓、跑动方向标、云团边缘。
- `CelAnticipationSlide` 让对象沿运动向量先退再飞出，弹簧略过终点再收住。发射时登记 `boing`。可演齿条脱钩、压缩弹簧回位、快门叶片滑开。
- `CelMacroZoom` 围绕同一焦点放大旧画片并显影新层，开始登记 `zip_pan`。适合叶面到导管、镜片到感光像素、门闩到内部弹簧。
- `CelElasticMorph` 用等数顶点对应并做弹性插值，再套双色填色和墨线。适合图形符号化、伞面翻折、定位标记变成方向指针。
- `CelActionBubble` 把单组关键词放到有边缘暗面的带尾泡泡，尖端应靠近动作。可标方向提示、角色的短念头、反应阈值。
- `CelBarChart` 以固定底线和一致上限增长双色柱，数值随进度更新，再定格。适合做功比例、三次曝光量、不同材料的回弹高度。
- `CelSubtitles` 给翻页脚边两种高亮，适合对应双角色、标动作动词、突出一期术语。正文框和拟音分别由 `emitCelTextEvents` 与 `emitCelMove` 登记。

## 9. 介质陷阱（Pitfalls of the medium）

- 形变幅度越大，观众越需要稳定参照。预演关闭墨线沸腾看动作是否仍能懂，再启用细抖补手绘感。
- 每张画片都在动会分散节拍，主语发力时定住配角。轮廓连续插值时按顶点绕边的同方向配对，避免中途自交。
- 柱图先确认零基线与统一上限。数字稳定后再计入清单阅读时长，柱高、数字、标签的框都要留在安全区。

## 10. 引擎接口（Engine）

[风格导出](../../template/src/styles/cel-cartoon/index.ts)提供舞台、动作、字面和字幕。舞台用世界坐标排 HTML 元素，其中 SVG 图形专作墨线和暗面。尺度潜入两层共享焦点。泡泡和静止标签用对应可见框登记，有缩放或位移时按稳定后的实际框计算。

把 `Scene` 与 `buildManifest` 交给 `defineFilm`。示例时间轴为 174 帧。

```tsx
import {useFilm, type BuildManifestContext} from '../../core';
import {
  CelStage, CelBoilFrame, CelSquashPop, CelMacroZoom, CelActionBubble, CelSubtitles,
  CEL_COLORS as paint, emitCelMove, emitCelTextEvents,
} from '../../styles/cel-cartoon';

const headline = (width: number, height: number) => ({
  text: '叶片上的水珠', x: (width - 620) / 2, y: width < height ? 240 : 90,
  width: 620, height: 114, size: 69,
});
const hop = {startFrame: 10, endFrame: 57};
const dive = {startFrame: 72, endFrame: 101};

export function buildManifest({manifest, timeline, width, height}: BuildManifestContext) {
  emitCelTextEvents(manifest, {...headline(width, height), id: 'leaf', startFrame: 1,
    toFrame: timeline.totalFrames});
  emitCelMove(manifest, {...hop, type: 'pop_stretch'});
  emitCelMove(manifest, {...dive, type: 'zip_pan'});
}

export function Scene() {
  const {width, height} = useFilm();
  const cx = width / 2;
  const cy = width < height ? 975 : 570;
  return <>
    <CelStage>
      <CelMacroZoom cx={cx} cy={cy} {...dive} macro={<>
        <div style={{position: 'absolute', left: cx - 430, top: cy - 50}}>
          <CelBoilFrame width={860} height={250} tone="teal" seed={4}
            d="M20 102Q358 -86 840 95Q568 270 20 102Z"
            shadowPath="M0 113Q422 125 860 64V250H0Z" />
        </div>
        <CelSquashPop x={cx - 104} y={cy - 236} jump={135} {...hop}>
          <CelBoilFrame width={208} height={251} tone="blue" seed={2}
            d="M104 5C145 75 204 125 202 178C202 271 4 271 5 178C5 116 51 78 104 5Z"
            shadowPath="M150 29Q215 206 31 242L215 272V20Z" />
        </CelSquashPop>
      </>} micro={
        <div style={{position: 'absolute', left: cx - 468, top: cy - 280}}>
          <svg width={936} height={535}>
            <path d="M22 421Q365 58 914 76L910 150Q474 201 31 484Z"
              fill={paint.teal} stroke={paint.ink} strokeWidth={4} />
            <path d="M162 385Q410 169 714 142" stroke={paint.tealShade} strokeWidth={38} fill="none" />
            <path d="M312 301L358 110 M483 217L611 310 M689 149L788 252"
              stroke={paint.ink} strokeWidth={4} fill="none" strokeLinecap="round" />
          </svg>
        </div>
      } />
      <CelActionBubble {...headline(width, height)} />
    </CelStage>
    <CelSubtitles highlights={[{text: '叶脉', role: 'B'}]} />
  </>;
}
```

## 11. 变化空间（Variation space）

- 3 种结构为追同一条运动轨迹、两位角色交替示范一个机制、穿透三个尺度看同一种动作。
- 3 种开场为让角色憋住动作等待观众猜、把接触帧停成剪影、从微观退出来揭开道具轮廓。
- 3 种结尾为角色学会掌控旧动作、两次弹性强弱成对定格、用一条归位轨迹收住三个线索。配色、节拍、动作词与景别由题材决定。
