# 星海文明推演

读题后先分清观众正在看什么。文明推演沿用 `template/src/demos/sci-fi-chronicle/Film.tsx` 的行星、舰队、地图、工程蓝图和能量对比。真实天文任务从观察者的处境出发，按需要选用下列观测镜头。保留用户指定的画幅、音乐与讲述方式。

## 天文观测

- 用一个动作确定观察者想多看一眼的东西。可以让手停在曝光结束的底片上，再把圆形表盘对到下一代仪器的光轴。切换前后核对中心、转向、明暗和运动速度。把同一个圆留到结尾，换成普通人能拿起的东西。
- 把叙事时间与动作时长分开。先从真实音轨找到重拍，再排准备、锁止和回弹。镜头加长时把时间分给准备或观察。30 fps 下，关键动作的 0.1 至 0.4 秒约占 3 至 12 帧。飞行器的重量还要靠轮架卸载、近景掠过、光照扫过地面等反馈表现。
- 纯观测段落可以撤去战术标记。让最后一点直射光被挡住之后才显露冕流。声音先用金属和气流交代材料，锁止后给旋律或环境声留出空间。片头的色温可以在片尾回到人间时再出现。
- 先核实观测方向、年份和事件持续时间。画面允许压缩距离与时间。仪器里的遮光盘始终在前，远处的月球从其后掠过。日期先切换，再让第二道弧入画。两轮完全分离并出画后再退出目镜。外景中，只有离开遮挡轴线后才能重新看到直射光。观察太阳的日常场景用投影或摄影机借位。

## 在 Film.tsx 中使用

导入 `planObservation` 和 `SolarObservation`，用同一份计划驱动画面与拟音。示例时间轴为 180 帧，1 起算，首尾帧均计入。以下六秒例子只示范日冕仪的视野。实际创作时按分镜和音轨确定帧号。

```tsx
import {planObservation, SolarObservation, emitSciFiEvents} from '../../styles/sci-fi-chronicle';
import {useFilm, FONT_SERIF, type BuildManifestContext} from '../../core';

const optics = planObservation({
  from: 1, lock: 61, to: 180,
  transit: {enter: 88, exit: 147, angleDeg: -64},
});
const labels = [
  {id: 'sf-chap', text: '人造日食', fromFrame: 1, toFrame: 73},
  {id: 'sf-brief', text: '月球从后方掠过', fromFrame: 85, toFrame: 177},
];
export function buildManifest({manifest, width, safeBottom}: BuildManifestContext) {
  for (const event of optics.events) manifest.event(event);
  emitSciFiEvents(manifest, [{type: 'radar_ping', frame: 85, gain: .14}]);
  for (const l of labels) manifest.text({...l, writeEndFrame: l.fromFrame + 4, fontSize: 52,
    box: [70, safeBottom - 128, width - 70, safeBottom - 48]});
}
export function Scene() {
  const {frame, safeBottom} = useFilm();
  const l = labels.find(c => frame >= c.fromFrame && frame <= c.toFrame);
  return <>
    <SolarObservation plan={optics} />
    {l && <div style={{position: 'absolute', top: safeBottom - 128, left: 70, right: 70,
      fontFamily: FONT_SERIF, fontSize: 52, lineHeight: '80px', color: '#fff3dc', textAlign: 'center',
      opacity: Math.min(1, (frame-l.fromFrame+1)/5, (l.toFrame-frame+1)/5),
      textShadow: '0 2px 12px #000, 0 1px 3px #000'}}>{l.text}</div>}
  </>;
}
```

`lock` 是遮光盘对准太阳的帧。光圈提前 8 帧加速，镜头随后冲出镜筒。保留至少 12 帧前导和充足的锁定后停留。普通人工日食省略 `transit`，只有第二个天体过境才设置它。角度从画面右方顺时针计算，指定来向。自然日食单独画月轮，不叠加仪器遮光盘。该组件只用于镜内视野，其他画面可从 `optics.at(frame, width, safeBottom)` 取光轴和遮光盘位置做匹配，区间外返回 `null`。

本镜使用 WebGL 2 和浮点帧缓冲，Remotion 可用 ANGLE。无旁白、无固定字幕带的短镜用 `--narration-mode visual-only --subtitle-mode none`，音乐可用 `--music beat-segments` 或已授权音轨。原有旁白片不需要修改参数。交付前按正常速度看运动与声画，再逐帧核对最后一线光、遮掩顺序、两个边界和字幕安全区。
