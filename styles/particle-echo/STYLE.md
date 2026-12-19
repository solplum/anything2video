# 粒子显影

让一个可辨认的动作在黑暗里引起回声。等回声回来，观众才发现刚刚认错了什么。

示范片里，鲸鸣先照出石笋。金色余光留在同一根石笋上，镜头后撤时，石笋连着山脉一起翻成睫毛。眼睛先望向鲸的右上方，迟疑半拍，才突然看向它。关掉声音，观众也要能跟上这串因果。

适合怪谈、志怪、玄幻想象、不可思议的自然现象与尺度反转。讲科学原理、操作步骤、产品功能时，优先考虑能清楚交代文字与结构的其他风格。

## 用法

- 风格 ID 为 `particle-echo`，可用中文名 `粒子显影` 或 `回声显影`。默认全屏、纯视觉、无口播，按段落配乐。横版 1920 × 1080，竖版 1080 × 1920，30 fps。
- 在项目根目录运行 `node scripts/a2v.mjs init --topic "借月" --style 粒子显影 --aspect 9:16`。这一步建立制作目录和待编写的 `Film.tsx`。创作时按新题材设计动作、光路、取景和揭示时机。
- 纯视觉片使用 `narration: []` 与逐段 `durationSec`。标准片为 20 到 120 秒。4.5 到 20 秒的纯视觉片显式加 `--duration short`，至少三段，每段至少 1.5 秒。如果需要口播，使用标准或长片档并显式传入 `--narration-mode spoken --tts edge --subtitle-mode band`。无声字卡可选 `--narration-mode silent-cards`，字卡由新片自行撰写和登记。
- 运行时需要支持浮点渲染目标的 WebGL 2。使用项目自带的 Remotion 渲染入口。默认使用 ANGLE，Linux 渲染环境由项目选择 SwiftShader。缺少所需能力会直接报错。

## 如何搭一个新镜头

[组件入口](../../template/src/styles/particle-echo/index.ts) 只导出可复用的风格引擎原语（舞台、曲线、切平面、回声/雪雾/泥沙）及轻示例水母预设（`presets/medusa.ts`）。深渊[完整范例](../../template/src/demos/particle-echo/Film.tsx)中的专属角色与地貌位于 `template/src/demos/particle-echo/subjects/`，作为自定义粒子主体参考实现。下面的独立镜头演示水母收伞、浮起，触须在水流中滞后。示例时间轴为 120 帧。

```tsx
import {useFilm, type BuildManifestContext} from '../../core';
import {ParticleStage, EchoSubtitles, marineSnow, medusa} from '../../styles/particle-echo';

export function buildManifest({manifest}: BuildManifestContext) {
  manifest.shotStarts(1);
  for (const frame of [9, 87]) {
    manifest.event({type: 'heartbeat_pulse', frame, gain: .13});
  }
}

export function Scene() {
  const {fps, width, safeBottom, subtitleMode} = useFilm();
  return <>
    <ParticleStage samples={3} shot={(frame) => {
      const t = (frame - 1) / fps;
      const beat = t * 2.4;
      const actor = medusa({
        center: [540 + 90 * Math.sin(t), 690 - 42 * Math.sin(beat - .83)],
        radius: 304, tilt: .16, lean: .11 * Math.sin(t), spin: .21 * t,
        beat, time: t, current: .12 * Math.sin(.7 * t), glow: .3, brightness: 1, seed: 71,
      });
      return {
        camera: [540, 960, Math.min(width / 1080, safeBottom / 1920), 0],
        layers: [marineSnow(t, 0, .1, 0), ...actor],
      };
    }}/>
    {subtitleMode === 'band' && <EchoSubtitles/>}
  </>;
}
```

| 原语 | 创作要点 |
| --- | --- |
| `ParticleStage` | `shot(frame)` 接受从 1 开始的连续帧号。相机为 `[中心 x, 中心 y, 缩放, 旋转弧度]`。世界坐标向右、向下为正，深度越小越靠近镜头。用 `safeBottom` 留出可选字幕区。 |
| `curve`、`ease` | 用时间严格递增的关键帧控制角度、距离和身体姿态。每次求值都从帧号计算，允许跳播、倒放和多次采样。 |
| `humpback`、`whaleMouth`（`demos/particle-echo/subjects/`） | 深渊示范片专属主体参考：以肩部为支点，单独编排转向、尾拍、制动、胸鳍展开与咽喉膨胀。声源沿相同脊柱求值。 |
| `medusa`（风格预设） | 伞盖、放射管、裙缘、口腕与触须共享推进相位。通过 `beat` 调节收伞节奏，`current` 决定横流，`glow` 控制体内暖光。 |
| `pointSource`、`echoPulse` | 声源可固定或绑定在运动物体上。用发射后的秒数、速度、朝向、能量与种子生成一束三维波前。 |
| `risingSilt`、`mineralRidge`、`shoal` | 共用地表坐标。`risingSilt` 由风格引擎导出；`mineralRidge`、`shoal` 位于 `demos/particle-echo/subjects/`，分别驱动岩柱弯折与鱼群掉头。同一石柱在翻转过程中保留编号及表面纹理。 |
| `onSurface`、`abyssEye`、`wetRim` | 在同一个切平面上计算眼睑和球面虹膜。用引擎导出的 `onSurface(relief, 目标位置)` 求出眼睛注视的坐标；`abyssEye`、`wetRim` 位于 `demos/particle-echo/subjects/`，湿润高光置于岩柱上层。 |
| `particleCloud`、`ParticleLayer` | 自定义粒子轨迹可在 GLSL 中以固定种子和 `gl_VertexID` 生成位置，再调用 `emitGrain(vec3(x,y,z), radius, linearRGB)`。自定义网格使用 `grid` 和 `instances`。 |

## 看成片时重点检查

1. 先把声音关掉，看主体，游动、收伞、转身或凝视必须可以辨认。拿掉发光层后，动作的意图仍应清楚。
2. 让少量金光指向原因或结果。留出黑场，把发光最密的区域给关键动作。前景与远处物体要有不同的速度、颗粒和视差。
3. 从横版改竖版时，重新安排主体的运动方向及视线落点。分别检查入画、最宽的身体姿态、后撤、对视与终帧。
4. 快速转向和收瞳时，根据速度提高 `samples`，用 `shutter` 控制曝光窗口。检查连续帧中的细丝、亮点、深度交错和运动拖尾。
5. 默认入口采用程序生成的几何与粒子。概念图可作美术对照，不充当动作帧。用最终导出的 MP4 核对声画同步、运动和暗部细节。
