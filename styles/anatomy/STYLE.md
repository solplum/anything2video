# 结构解剖（Anatomy）— 风格书

> 把原理放到一张精密检修台上。装配轴、锁止面和传力链在真实三维空间里展开，观众能追着一个零件看清它碰到了什么、带动了什么。
> 工艺参考来自机械剖视图、钟表拆解及实验室量具。沿用真实接触、明确尺度和克制照明的原则，按题材制作自己的器械。

## 1. 本质与非我边界（Essence, and what it is not）

- 物件是解释本身。开画前先列出运动件、约束件与安装件，逐一标出轴、支座、固定端。解释弹簧时交代它顶住哪里，解释传动时交代哪两个面啮合。
- 轮廓、厚度和接触应能从第一眼读出。细看能找到台阶、止口、加工槽与紧固件。细节的密度来自真实结构。
- 剖开后留下壁厚和切面。爆炸后仍能识别安装方向。场景里只有正在解释的部位亮起来，亮色拿来报告结构状态。
- 保持实体深度、遮挡和体积。纯线框、均匀发光和把轮廓贴作平面背景会隐去最重要的咬合关系。

## 2. 材质与渲染（Materials & rendering）

工作台由深色渐变和低对比校准网格限定尺度。零件材质用标准 PBR 网格，切削钢有稍硬的高光，阳极铝更哑，黄铜留给轴套或传动，陶瓷和宝石用较低金属度。暖主光照出大体积，冷轮廓光分开重叠结构，半球光让暗处仍有方向。开口壳背面和截面继续承受同一照明。重复圆件的车削槽沿真实圆周延伸，软件算出实体前后次序。

台面、壳体、齿、卡槽及诊断亮环在世界坐标中。分尺、标注文字和引线线段在屏幕坐标里，引线可取世界点的投影作为端点。每条线都从标牌边缘出发，在线头终点放可读的实心端点。灯光覆盖的截面应有连续高光，外壳开放区保留可观察的内部遮挡。

## 3. 色彩逻辑（Colour logic）

台面最暗，安装架居中，正在传递运动的零件最亮。钢、铝和黄铜应依材质区分，技术重点只用一个诊断色。冷青标当前观测点，暖琥珀标警戒或另一轮观察，一次只突出一个接触面。文字取浅冷白，网格与刻度次级线约束在深灰范围。示例色板使用台面从 #0c1118 至 #141d29，诊断亮色 #38bdf8 和 #f59e0b。

## 4. 字体与字幕（Type & subtitles）

分尺数值和工程牌用内置等宽栈及 Noto Sans SC，正文保持 HTML。1080p 可读主体标签 40–48px，关键结论或主要数值 52–66px。字幕沿深色底边放置，活动部件可用同色高亮。字幕阅读时长必需 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`。读数锁定后才开始计算可读停留，单位和数值一起登记。

## 5. 运动质感（Motion quality）

30fps 连续采样。爆炸图对每个部件用预先确定的安装轴和滑行距离，闭合时逆向走同一条线。旋转和受力演示共用同一个相位，长杆与端座保持同轴。留出滑行接触间隙，核查两次落稳和中途可能相碰的帧。只让相关区域有振动或慢放，其余保持安静。诊断光插值渐起渐落，脉冲有固定周期，停止观察后归零。

镜头、组变换、透明度、诊断亮度和可见性从同一帧函数恢复。运行时摄像机矩阵在布局提交时更新，Remotion 完成当前帧绘制之后才出图。浏览器内使用真实三维画布。Node 静态标记阶段只挂载台面结构。

## 6. 镜头语法（Camera grammar）

斜上方三分之四视角交代装配关系，正轴视角用于校验同心度，侧压近景用于看间隙或锁止，沿轴缓推用于进入壳体。开口方向在运镜前决定。选取两端和中途确认，验证关键接触在桌面和前件之间仍可见。主体至少占可见画面的三分之一。16:9 版屏幕读数、标签与要解释的接触点留在 y=910 以上。读数密集时锁镜，沿同轴切换景别以保留空间参照。

## 7. 声音与拟音（Sound palette）

滑轨和部件分离的起点登记 `servo_slide`，诊断照明登记简短 `xray_hum`，读数卡止用 `caliper_lock`，标注接触点用 `metal_click`。同一机制重复时可降低音量，机械背景利用空段保留短而干的底噪。目标 -16 LUFS（-17..-15），母带 WAV -2.0 dBTP，成片 AAC <= -1.5 dBTP。进出剖面时的伺服音为人声留出频带和包络空间。

## 8. 介质独有动作（Native moves）

- `AnatomyThreeStage` 三维校准台、主光与轮廓光共用一台可重建姿态的相机。可用于阀门对孔、接触器排布、关节运动。
- `ExplodedAssembly` 分装件沿各自工装轴真实离位或回装。可用于卡盘分瓣、蜂鸣器装配、轴承拆卸。
- `CutawayHousing` 环形通窗或箱形前窗带实体壁和厚切面。可用于液压泵、镜筒调焦、行星齿轮组。
- `XrayHighlightPart` 在实体位置渐亮的诊断标记，发光参数可交给同一组零件。可用于探测接点、评估局部形变、追踪热源。
- `VernierCaliperBar` 与 `VernierScaleOverlay` 屏幕刻尺移动副尺并锁定读数。可用于比较配合间隙、工件厚度、材料膨胀。
- `AnatomyLeaderCallout` 以端点和两段 HTML 实线把标牌接到部件。可用于标出密封唇、展示光学校准、说明定位销。
- `AnatomySubtitles` 与 `emitAnatomyTextEvents` 台面字幕和工程铭牌共享重点色，登记字幕带以外的可读正文与对应触点声。可用于工装规范、零件命名、误差读数。

## 9. 介质陷阱（Pitfalls of the medium）

- 透壳会叠出过多不可辨识的边。移除明确的一段实际壳体，留下切面与支撑，再选择能看进开口的镜头。
- 漫游镜头会让引线脱离触点。把锚点在每个帧重新投影，对活动部件使用更新后的世界坐标，核对标签边缘和引线的接合。
- 同平面双层网格会争抢深度。让垫片、刻纹与表面有确定的安装间隙。齿形示意只在讲结构时使用。讲摩擦、啮合效率或公差时需使用实测尺寸和对应齿形。
- 独立拖动与串行渲染都要验证。检查半途爆炸、锁止帧和末帧，镜头及灯光的状态由当前帧得出。

## 10. 引擎接口（Engine）

入口 `template/src/styles/anatomy/index.ts`。画布内放世界空间部件，画布后放读数、标注和字幕。相机以弧度填写方位、仰角与扫角。`ExplodedAssembly` 的 `axis` 使用单位向量，`travel` 使用场景单位。引线可以直接定位到 `anchor` 屏幕坐标，也能用 `worldAnchor` 与同一相机设置投影。事件通过 manifest 辅助函数登记。分离和诊断声使用动作起止时间。

示例时间轴为 180 帧

```tsx
import {useFilm, type BuildManifestContext} from '../../core';
import {
  AnatomyThreeStage, ExplodedAssembly, CutawayHousing, MachinedGear, XrayHighlightPart,
  AnatomyLeaderCallout, VernierCaliperBar, AnatomySubtitles, MACHINED,
  emitAssemblyEvents, emitXrayEvents, emitAnatomyTextEvents, type LeaderLabel,
} from '../../styles/anatomy';

const travel = {startFrame: 23, endFrame: 83};
const inspect = {startFrame: 54, endFrame: 172};
const label: LeaderLabel = {id: 'seal', text: '输出轴套', x: 1400, y: 376, width: 340,
  worldAnchor: [0, 0.37, 0], startFrame: 12, endFrame: 180};
const reading = {id: 'clearance', x: 145, y: 682, width: 400, value: 2.4, lockFrame: 97, startFrame: 55, endFrame: 180};

export function Scene() {
  const {frame} = useFilm();
  return <>
    <AnatomyThreeStage>
      <mesh position={[0, -0.44, 0]}><cylinderGeometry args={[2.36, 2.45, 0.33, 80]} />
        <meshStandardMaterial {...MACHINED.steel} /></mesh>
      <CutawayHousing position={[0, 0.03, 0]} radius={2.28} height={0.52} />
      <mesh position={[0, -0.265, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.95, 0.013, 6, 96]} /><meshStandardMaterial {...MACHINED.aluminum} />
      </mesh>
      <mesh position={[0, -0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.37, 0.07, 12, 64]} /><meshStandardMaterial {...MACHINED.brass} />
      </mesh>
      {Array.from({length: 9}, (_, i) => {
        const a = i * Math.PI * 2 / 9;
        return <mesh key={i} position={[2 * Math.cos(a), -0.23, 2 * Math.sin(a)]}>
          <cylinderGeometry args={[0.09, 0.1, 0.09, 6]} /><meshStandardMaterial {...MACHINED.steel} />
        </mesh>;
      })}
      <XrayHighlightPart {...inspect} position={[0, 0.36, 0]} radius={0.51}>
        {(diagnostic) => <mesh position={[0, -0.25, 0]}>
          <cylinderGeometry args={[0.27, 0.34, 0.97, 40]} />
          <meshStandardMaterial {...MACHINED.steel} {...diagnostic} />
        </mesh>}
      </XrayHighlightPart>
      <ExplodedAssembly {...travel} parts={[
        {id: 'driver', base: [-1.19, 0.2, -0.22], axis: [0, 1, 0], travel: 0.21,
          children: <MachinedGear radius={0.56} bore={0.08} teeth={12} angle={-frame * 0.024} />},
        {id: 'driven', base: [0, 0.23, 0], axis: [0, 1, 0], travel: 0.81,
          children: <MachinedGear radius={0.79} bore={0.36} teeth={17} angle={frame * 0.024 * 12 / 17} />},
        {id: 'upper', base: [0, 0.56, 0], axis: [0, 1, 0], travel: 1.15,
          children: <MachinedGear radius={1.04} bore={0.44} teeth={24} material="aluminum" />},
      ]} />
    </AnatomyThreeStage>
    <AnatomyLeaderCallout {...label} />
    <VernierCaliperBar {...reading} />
    <AnatomySubtitles emphasis={['轴套']} />
  </>;
}

export function buildManifest({manifest}: BuildManifestContext) {
  emitAssemblyEvents(manifest, travel);
  emitXrayEvents(manifest, inspect);
  emitAnatomyTextEvents(manifest, label);
  emitAnatomyTextEvents(manifest, reading);
}
```

## 11. 变化空间（Variation space）

- 结构一  从操作手柄沿传力链追到末端。
- 结构二  两套机构先输出同一动作，再拆开比较。
- 结构三  先看损坏位置，再倒放正常装配流程。
- 开场一  两根轴对齐时只有一个凸台高亮。
- 开场二  扭矩到达一片断裂的弹垫后停住。
- 开场三  透明观察孔中一对导轮先后出现。
- 结尾一  把零件压回定位面，测量值定格。
- 结尾二  以完整周期的最后一次接触收束。
- 结尾三  保留拆开后的结构，关掉诊断光。
