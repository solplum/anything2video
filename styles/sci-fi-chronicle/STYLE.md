# 星海文明推演（Sci-Fi Chronicle）— 风格书

> 深空星野之上的硬科幻文明编年史：以菲涅尔大气边光的矢量天体、三次贝塞尔三角舰队、战术海岸冲击图与工程蓝图四种视觉模态轮转，配合顶部三区 HUD 实时推演文明兴衰。
> 语法参考（仅限语法）：硬科幻天文纪录片与战略指挥台界面；只学轨道线条、等宽数值表与模态切换语法，不抄现成小说名或角色台词。

## 1. 本质与非我边界（Essence, and what it is not）

- **四模态轮转指挥台**：用行星视图（`CelestialOrb`）、舰队弧线（`FleetArcSwarm`）、战术海岸图（`TacticalShockMap`）与工程蓝图（`EngineeringBlueprint`）交替呈现，避免纯星空对话疲劳。
- **顶部三区严整 HUD**：左上 `chapter-era` 章回标签（可选架空声明徽章）、中上 `tactical-stripe` 红竖条简报条、右上 `versus-bars` 势力能量对比面板加子计数器，所有数据使用等宽制表数字。
- **取景框与雷达刻度**：四角细L取景线配合双层反向旋转靶环（`TargetingReticle`）锚定指挥室监视感。
- **非我边界**：不是深空数理场（`math-field`）的坐标网格推导，也不是泛泛暗黑科技卡片 PPT。

## 2. 材质与渲染（Materials & rendering）

- **矢量天体多层光影**：`CelestialOrb` 通过外辉光、多层渐变球体、裁剪大陆/岩浆裂缝网络与外圈菲涅尔大气边光构成立体球感；绝不使用模糊静态贴图。
- **轨迹与电弧流动**：舰队尾迹用线性透明渐隐电浆线，`TacticalShockMap` 通过持续移动 `strokeDashoffset` 的脉冲弧线与扩散同心冲击环表现能量虹吸。
- **蓝图扫描光束**：工程蓝图模态在 `#0C2342` 网格之上扫过青色校准线，呈现建造期图纸质感。

## 3. 色彩逻辑（Colour logic）

- **深空中性底盘**：太空基底严格保持极深蓝黑（`#05080F`–`#090F1A`），将星点透明度控制在 `0.22..0.87` 以免喧宾夺主。
- **阵营色域隔离**：人类与友军独占青光（`#6CE2FF`）与鎏金（`#E0B85A` / `#D8B665`）；外星威胁与危机警报独占熔岩红橙（`#FF3B1F` / `#D9362E`）。
- **参考示例色板**：深空 `#05080F` · 地球海蓝 `#123055` · 菲涅尔青 `#6CE2FF` · 金色舰队 `#E0B85A` · 吞噬红 `#FF3B1F` · 蓝图底 `#0C2342` · 章回金 `#D8B665`。

## 4. 字体与字幕（Type & subtitles）

- **章回衬线 + 数字等宽**：章回主标题使用 `Noto Serif SC` 粗体（`54–66px`），年份、能量等级与切断计数统一用 `Orbitron`/`SF Mono` 且开启 `tabular-nums`，杜绝数字跳变抖动。
- **无底框太空字幕**：底部 `SciFiSubtitles` 使用 `Noto Sans SC` 纯白文字配鎏金关键词点亮（`#E0BE6B`）与暗晕描边。
- **阅读时长**：所有可读标题、简报与字幕必须满足 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`。

## 5. 运动质感（Motion quality）

- **取消行星正弦悬停，引入物理交锋动作**：天体、战术海岸线与工程蓝图不再无意义上下正弦晃动；星野与星云由真实摄影机 `parallaxOffset` 驱动纵深视差，虹吸管与星球防线在攻击阶段出现实体切断下坠与六边形碎片击退。
- **五段式星际蓄能与命中短顿帧**：戴森光束轰击通过 `evalStrikeAction` 演完“镜阵聚能 → 高能主束突刺 → 3 帧 `hitStopFrames` 短顿帧与火花冲击波”，并由 `evalClashReaction` 推动 `PlanetaryShieldBreak` 碎裂飞散与敌星后退。

## 6. 镜头语法（Camera grammar）

- **同一 Beat 多景别切镜与震撼跟拍**：利用 `evaluateShotTrack` 从双星宏观对峙切入雷达瞄准环特写，再过渡至战术图推镜、蓝图扫描平移、恒星光束破防冲击与震屏，最后以广角拉远收束蔚蓝地球。
- **空间分区纪律**：`y=56..296` 严格分配给左上章回、中上简报与右上能量表；主视觉星体与战线居 `y=300..900`；底部 `y > safeBottom` 仅留字幕；蓝图主标题在推镜期间须保持完整入画。

## 7. 声音与拟音（Sound palette）

推荐 `script.mood` 为 `tech` 或 `epic`。核心程序化拟音围绕深空雷达、跃迁低鸣、切断与护盾碎裂：
- `radar_ping`：1320 Hz 纯音叠高频谐波脉冲，落在目标锁定与靶环展开帧；
- `chain_snap`：用于战术图中拦截舰队切断大洋虹吸管网瞬间；
- `warp_hum`：双音程低频上扫合成引擎声，配合舰队弧线集结或蓝图切换；
- `blade_clash` / `shield_impact`：分别落在戴森聚能激光突刺与击碎行星护盾瞬间。
目标 `-16 LUFS`（`-17..-15`），母带 WAV `-2.0 dBTP`，成片 AAC `<= -1.5 dBTP`。

## 8. 介质独有动作（Native moves）

- `CosmicStage` 生成深空星野、视差星云、四角监视取景框以及基于相机坐标的 `svgCameraTransform` 缩放变换；可用于开篇宇宙尺度建立、双文明隔空对峙与推拉特写。
- `CelestialOrb` 渲染地球、火星改造、戴森日光体与岩浆裂纹威胁星四种球体及倾斜轨道环；可用于行星生态演变、引力危机警示、母星防御展示。
- `FleetArcSwarm` 沿三次贝塞尔弧线推进多列三角舰队与电浆尾迹；可用于远征舰队突防、多梯队拦截阵型、虫群压境对比。
- `TacticalShockMap` 与 `SeverableSiphonNetwork` 联合演绎暗色矢量海岸线虹吸管网与可物理切断下坠的脉冲管线；可用于轨道轰炸、补给线切断与防线反攻。
- `EngineeringBlueprint` 切入深蓝工程制图网格、扫描线与 `<foreignObject>` 抗漂移文字；可用于方舟战舰设计、行星发动机草图、超级武器参数揭示。
- `OrbitalBeamStrike` 与 `PlanetaryShieldBreak` 将五段式攻击状态与撞击震退映射为戴森光束蓄能劈斩与六边形护盾碎裂飞散；可用于恒星激光破防、护盾过载击穿与 Boss 战高潮。
- `TargetingReticle`、`SciFiChapterHeader`、`SciFiVersusHUD`、`SciFiBriefing` 与 `SciFiSubtitles` 协同提供旋转雷达环、章回戳、实时对比条与简报条（配 `emitSciFiEvents`）；可用于卡尔达肖夫指数跨越、年份编年推演、战术简报提示。

## 9. 介质陷阱（Pitfalls of the medium）

- **缩放 SVG 内直接使用 `<text>`**：一旦给 `CosmicStage` 传入 `camera`，SVG `<text>` 会在冷热帧触发 Chromium 确定性漂移；工程蓝图与标注文字必须使用 `<foreignObject><div>`。
- **蓝图或 HUD 被近景推镜裁出画外**：蓝图区文字的 readable window 内，镜头缩放与中心偏移不可将其推出可见边界。
- **数字宽度跳动**：非 `tabular-nums` 字体在年份与能量级连续递增时会引发整条 HUD 水平抖动，必须锁定等宽数字。

## 10. 引擎接口（Engine）

入口 [index.ts](../../template/src/styles/sci-fi-chronicle/index.ts)。示例时间轴为 240 帧：

```tsx
import type {BuildManifestContext} from '../../core';
import {getNarrativeZones, registerBriefingText, registerStampText} from '../../core/narrative';
import {
  CosmicStage, CelestialOrb, FleetArcSwarm, TargetingReticle,
  SciFiChapterHeader, SciFiVersusHUD, SciFiBriefing, SciFiSubtitles, emitSciFiEvents,
} from '../../styles/sci-fi-chronicle';

const stamp = {id: 'sf-chap', chapterText: '肆 轨道防线', eraText: '· 2040—2055', fromFrame: 1, toFrame: 240};
const brief = {id: 'sf-brief', headline: '全舰队脱离同步轨道', fromFrame: 1, toFrame: 240};
const hud = {
  variant: 'versus-bars' as const, id: 'sf-hud', fromFrame: 1, toFrame: 240,
  title: '能量等级', subtitle: 'KARDASHEV', maxScale: 2,
  yearKeys: [{frame: 1, value: 2040}, {frame: 240, value: 2055}],
  left: {label: '人类', keys: [{frame: 1, value: 0.78}, {frame: 240, value: 1.05}], colorFrom: '#A68438', colorTo: '#F2D27C'},
  right: {label: '威胁', keys: [{frame: 1, value: 1.4}, {frame: 240, value: 1.4}], colorFrom: '#B8252A', colorTo: '#FF4A4A'},
};

export function buildManifest({manifest, width, height}: BuildManifestContext) {
  const zones = getNarrativeZones(width, height);
  registerStampText(manifest, {variant: 'chapter-era', ...stamp}, zones);
  registerBriefingText(manifest, {...brief, placement: 'top-center', variant: 'tactical-stripe'}, zones);
  emitSciFiEvents(manifest, [{type: 'radar_ping', frame: 12}, {type: 'warp_hum', frame: 60}]);
}

export function Scene() {
  return <>
    <CosmicStage>
      <CelestialOrb kind="earth" cx={390} cy={690} r={210} />
      <FleetArcSwarm p0={[550, 720]} p1={[760, 640]} p2={[980, 550]} p3={[1260, 520]} />
      <CelestialOrb kind="devourer" cx={1660} cy={585} r={260} />
      <TargetingReticle cx={1660} cy={585} r={320} />
    </CosmicStage>
    <SciFiChapterHeader {...stamp} />
    <SciFiBriefing {...brief} />
    <SciFiVersusHUD spec={hud} />
    <SciFiSubtitles highlights={['人类']} />
  </>;
}
```

## 11. 变化空间（Variation space）

- **3 种结构**：① 危机降临→蓝图造舰→反攻逆转编年史；② 戴森环工程分阶段建设推演；③ 双文明科技树从落后到反超的百年对表。
- **3 种开场**：① 单颗平静地球遇红框锁定骤然警报；② 海岸战术图三条虹吸电弧同步亮起；③ 工程蓝图扫描线扫出方舟龙骨。
- **3 种结尾**：① 能源对比条突破反超、全舰队金光齐发；② 熄灭威胁星裂纹并拉远地球复绿全景；③ 停在星际航道起点引出下一个纪元坐标。
