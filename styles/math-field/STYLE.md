# 深空数理（Math Field）— 风格书

> 在深空观测幕上用坐标、轨迹和公式演示数学。观众可以凭原点、尺度和颜色认出同一个量，并跟着它穿过变换前后的两个状态。

## 1. 本质与非我边界（Essence, and what it is not）

- 深色空间提供建立坐标的余地。醒目的实线是正在研究的曲线，远处星点和刻度只用来维持空间感。
- 变换直接作用到图形。先给一个能认出来的原形，再让它旋转、平移、卷曲或叠加，保留能对齐的参照。
- 公式和图形用相同的颜色给同一个量定位。符号在换边、合并或替换时，要能凭位置与颜色追溯原来是哪一项。
- 取消指标卡、圆角边框和窗口阴影。需要比较两种条件时，让两张图共享轴或用同构图切换。

## 2. 材质与渲染（Materials & rendering）

观测幕以低饱和的径向明度铺底，星点用固定种子布置，微微变化的亮度只作为深度线索。几何用 SVG 路径、线段和圆绘制。最细的网格比坐标轴暗，参考线使用短虚线，数据线保持实线。积分面积只在需要说明的区间压一层半透明实色，轮廓仍须完整可见。

网格、星点、轨迹和跟踪标识都属于世界坐标。可用相机移动观察它们在画面中的投影。需要贴着轴的公式也放进世界层，此时检查推进的最大字号和拉远的最小字号。字幕属于屏幕空间，始终贴合当前画幅的底部安全带。标题与公式用 HTML 元素排版，几何 SVG 不承载文字。

图形的物理比例也参与叙述。演示旋转和角度时横纵单位长度相等。波形图允许横轴表示时间、纵轴表示位移，两轴应明确用不同单位。需要重标纵轴时，给出新刻度和留出切换间隔。

## 3. 色彩逻辑（Colour logic）

- 示例色板以深渊墨蓝 `#070a15` 为基底，配粉白字 `#f5f1e6`、天青蓝 `#52b8e8`、黄铜金 `#f5b82e`、胭脂玫 `#e66ca5` 与鼠尾草绿 `#48c78e`（明确区别于 `glass-product` 的冷钛冰青色板）。
- 角色色沿同一个量传播到圆的半径、轴上的截距和公式项。较早状态用同色低明度虚线留在原位置。
- 色彩无法单独说明正负或频率。使用位置、箭头、实虚线或短标签一起说明关系，缩小到480像素宽后仍能读图。

## 4. 字体与字幕（Type & subtitles）

正文和字幕用随引擎加载的 Noto Sans SC。公式优先使用可用的数学衬线字体，随引擎加载的 Noto Serif SC 负责汉字和衬线回退。1080p 下公式常用 64–88 px，坐标标注 40–52 px，画面核心数值 72–116 px。负号用数学减号，角标可用相同公式项的偏移定位并在清单登记实际字号。

字幕随屏幕固定，背景延续星幕的暗蓝，强调色可指向当前观察的量。使用 `MathSubtitles` 渲染，横幅建议 58 px，竖幅由核心字幕按可用宽度排版。实际阅读时长 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`，从公式项到位、数字锁定或遮挡解除后的第一帧起算。

## 5. 运动质感（Motion quality）

几何以 30 fps 连续求值（本轮圆旋转角速度、流线与缠绕相图全程连续演变），舞台配以温和 `withHandheld` 呼吸漂移；主旋转圆及核心几何高度须占画高 ≥ 1/3。转场跨拍保留内容延展衔接，禁止任何拍首硬切进空白空幕。

公式入场先把仍然存在的项推到新位置，新增项带 `stagger` 横向裁切书写显影与 `SPRING.snappy` 弹入（禁止整块生硬弹出）。频谱柱、标签条借 `stagger` 与 `SPRING` 依次起落。

## 6. 镜头语法（Camera grammar）

- **锁轴对照**固定原点与比例尺，只改变一个变量。适用于参数比较、观察单点在网格中的对应关系。
- **沿轴横移**让图像按读图方向进入视野，跟随一个尖峰或端点。适用于分区间积分、寻找拐点或观察多个尺度。
- **局部钻入**对准原点、邻域或节点推进，留一条轴或刻度提示放大程度。**全景收束**拉出同一对象与其参照图，以建立整体关系。
- 关键动作主体占画面短边至少三分之一。16:9 的正文与坐标标签完整位于 y=0..910，9:16 位于 y=0..1600；竖幅优先把公式与图上下排。可以用坐标变换本身换镜，或在同一原点硬切。

## 7. 声音与拟音（Sound palette）

配乐给演算留空间，选薄的持续音或规整节拍。网格开始重排用 `grid_morph`，公式切换用 `harmonic_ping`，波或阴影面积显现用 `pulse_tone`。连续转动主要靠画面传达，可只给第一次整圈和最终对齐安排起音。起音按一基帧写入清单，保留短停顿听清旁白。

混音目标为 −16 LUFS，验收范围 −17..−15 LUFS，母带 WAV −2.0 dBTP，成片 AAC ≤ −1.5 dBTP。有音乐时用核心混音的旁白侧链闪避，连续图形运动期间少叠瞬态。

## 8. 介质独有动作（Native moves）

- `MathFieldStage` 把星幕和刻度放在相机坐标中，以固定星点和低幅闪烁支撑景深。可用于极限逼近、光束偏折、天体投影。
- `DeformingGrid` 对网格每条线取样，把采样点变换后在同一坐标平面重画。支持旋转、剪切、波浪扰动与展开成环形的极坐标变形。起点登记 `grid_morph`。可用于矩阵求基、材料剪切、比较直角网格和环形网格。
- `FormulaMorph` 用稳定的项 ID 连续插值位置、字号与颜色，新旧排版共享同一组世界坐标。用 `emitMathTextEvents` 登记每次变换的读字区间与 `harmonic_ping`。可用于欧拉形式、配方法、等式两边换元。
- `VectorFieldPlot` 从当前位置和绝对时间算速度，箭头方向跟随向量，长度随速度增长后逐渐压缩。流线沿当前时刻的场双向积分。可用于流体涡旋、梯度下降、平面相图。
- `WaveDistribution` 可沿一链旋转向量取纵向投影、描绘固定节点的驻波或绘制高斯密度形状。曲线与区间端点围出有色面积。显现时登记 `pulse_tone`。可用于琴弦共振、量子位置概率、测量误差集中度。
- `MathSubtitles` 以暗色轴线带固定旁白，在短语上保留两个角色色。可标相位与幅值、电势与电场、均值与方差。

## 9. 介质陷阱（Pitfalls of the medium）

同一个样本穿过变换时，参考线过亮会让原形与新形难以区分。检查新轮廓有独一份的实线和对比度，相交处可暂时保留坐标点。分解演示要保证圆端和图上最新的点高度一致，相关快照也要对齐同一帧。

流线表明指定时间截面上的方向，随时间变化的粒子轨迹需要沿时间重新积分。比较不同标准差时给高斯图设同一纵轴上限 `densityMax`。检查相机放大后关键读数仍可见，图形缩小后不依赖细微发光识别。

## 10. 引擎接口（Engine）

入口是 `template/src/styles/math-field/index.ts`。`stage.tsx` 接收可选 `cam`，把世界坐标中的拍摄焦点移至屏幕中央。`moves.tsx` 的绘图区接受像素级 `x/y/width/height`，缺省值随画幅调整。网格 `mode` 为 `rotation/shear/wave/polar`，`strength` 控制变形量。场函数 `field(x,y,seconds)` 以数学坐标取样，显示域为 [−1, 1]²。`WaveDistribution` 的 `area` 也以 [−1, 1] 给出。谐波的 `frequency` 用圈每秒表示，负值反向，`phase` 用弧度。环链旁的波形从左侧最新点向右回看一秒。驻波的 `nodes` 指内部节点数。

`typography.tsx` 接收按帧升序排列的公式状态。各项的 `x/y` 以公式基准字号为单位，`scale` 作用于单项。登记函数用传入的屏幕矩形覆盖公式读稳后的尺寸，计入最小的最终项字号。移动相机时先把框投影为屏幕坐标。网格和波形独立通过 `emitMathMoveEvent` 登记。渲染组件可多次挂载，声音只以清单为准。

示例时间轴为 240 帧。两种画幅共享镜头时刻，公式与图形按安全区宽高布局。

```tsx
import React from 'react';
import {aspectFromDimensions, useFilm, type BuildManifestContext} from '../../core';
import {
  DeformingGrid, FormulaMorph, MathFieldStage, MathSubtitles, WaveDistribution,
  emitMathMoveEvent, emitMathTextEvents, type FormulaStep,
} from '../../styles/math-field';

const steps: readonly FormulaStep[] = [
  {frame: 1, terms: [
    {id: 'z', text: 'z(t)', x: 0}, {id: 'equal', text: '=', x: 1.95},
    {id: 'real', text: 'cos t', x: 3.05, tone: 'cyan'},
    {id: 'imag', text: '+ i sin t', x: 5.4, tone: 'gold'},
  ]},
  {frame: 113, terms: [
    {id: 'z', text: 'z(t)', x: 0}, {id: 'equal', text: '=', x: 1.95},
    {id: 'real', text: 'exp(it)', x: 3.05, tone: 'magenta'},
  ]},
];
const layout = (width: number, safeBottom: number) => ({
  x: Math.round(width * 0.12), y: Math.round(safeBottom * 0.10), size: width > 1500 ? 78 : 64,
});
const toFrame = 240;

export const Scene: React.FC = () => {
  const {frame, width, safeBottom} = useFilm();
  return (
    <>
      <MathFieldStage>
        {frame < 113
          ? <DeformingGrid mode="rotation" startFrame={33} endFrame={107}
              y={safeBottom * 0.24} height={safeBottom * 0.60} />
          : <WaveDistribution startFrame={113} y={safeBottom * 0.28} height={safeBottom * 0.55}
              harmonics={[{amplitude: 1, frequency: 1}]} />}
        <FormulaMorph {...layout(width, safeBottom)} steps={steps} toFrame={toFrame} />
      </MathFieldStage>
      <MathSubtitles />
    </>
  );
};

export function buildManifest({manifest, width, height}: BuildManifestContext) {
  const {x, y, size} = layout(width, aspectFromDimensions(width, height).safeBottom);
  emitMathTextEvents(manifest, {
    id: 'complex-form', steps, toFrame, fontSize: size,
    box: [x, y, x + 10 * size, y + Math.ceil(1.25 * size)],
  });
  emitMathMoveEvent(manifest, 'grid_morph', 33);
  emitMathMoveEvent(manifest, 'pulse_tone', 113);
}
```

## 11. 变化空间（Variation space）

用现象决定选哪个数学对象和运镜方式。可以让一条曲线撑满一屏，也可以沿多图共享的变换轴从一侧读到另一侧。色相跟随概念，节奏跟随推导的短停，而每次出现的几何主角可以换形。

- 结构三种：从两个看似冲突的结果回找共因；沿坐标轴建立量纲再引入新维度；先给反例再改条件并验证。
- 开场三种：一个点忽然离开参考轨迹；两段曲线重合到同一根轴；矩形网格在边缘弯出反差。
- 结尾三种：停在两个不同条件的分岔点；沿最后一条流线退出视野；回到完整的原始尺度确认同一标记。
