# 像素游戏（Pixel RPG）— 风格书

> 在十六位俯视地图上解释规则。格子承载空间和代价，角色用走位检验规则，界面像玩家用来做决定的工具。
> 工艺参考来自十六位主机的瓦片编排、掌机战棋的行动范围、街机节拍的短音包络。地图、角色、图标和音色按片重做。

## 1. 本质与非我边界（Essence, and what it is not）

- 远看先辨认场地、障碍与目标，再看到角色面向哪里。近看能分清叶片、石缝、水纹和鞋底，每一个细部都是逻辑像素的组合。
- 空间信息交给地形，行动信息交给角色，暂态计算交给战术格，结论交给对话框或背包。重要规则要经一次画面内的行动检验。
- 十六位质感来自硬边、有限色阶、重复瓦片和清楚的局部变化。噪点滤镜、全屏像素化和连续漂浮的状态卡会破坏这些结构。

## 2. 材质与渲染（Materials & rendering）

用 16×16 逻辑像素画一块完整瓦片，以 4 或 6 倍整数倍率渲染。草地用短叶纹和偏冷暗部，石墙把上沿、正面、石缝切成三段，土径用浅上沿和厚暗边确定上下。浅水保留深色岸线与分段亮纹，改变亮纹位置表达流动。地形拥挤时可用树和花分割草面，同一符号应一直代表同一种地形。

程序精灵用紧凑的字符位图和实心矩形。脚下投影占几枚逻辑像素，鞋与落点留在同一网格。瓦片层、角色层与搜索覆盖层使用同一个原点、格距和倍率。对话与背包的底板、四像素金边、深色内斜边及投影属于 HTML 屏幕层，字号保持可读。画成逻辑像素的图标只在整数倍率扩大，避免大小变化造成闪边。

## 3. 色彩逻辑（Colour logic）

底场采用深地牢蓝灰，能行走的地表有暖冷差异，障碍优先靠石纹、树冠、水岸等轮廓区别。青色用于待查格或魔力，暗紫虚线用于查过的格，金框与菱形用于已确认的路线。警示红只出现于体力或风险的状态信息，字幕可继承同一强调语义。高亮覆盖保持半透明，让观众始终能看到它下面是哪块地形。

示例色板使用地牢 #12182b、草 #2e7d52、木金 #f5c451、魔力青 #38d9f5、体力红 #e63946、羊皮纸 #f5f0dc。

## 4. 字体与字幕（Type & subtitles）

使用内置的 Noto Sans SC 与系统等宽字体栈，非拉丁字符由中文字体承担。正文使用 HTML。1080p 规则标签 40–48px，对话 48–60px，主要命令或结算 56–72px。字幕使用同款深底与金线，可把当前行动和终态标作不同色票，长句交给公共字幕组件换行。字幕阅读时长遵守 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`。逐字对话从最后一字亮起再算可读停留。

## 5. 运动质感（Motion quality）

成片使用 30fps 帧时钟。传统格子地图保持水纹、角色踩格与对话步进，而「人生模拟器 / 系统流模式」在此之上引入 `core/narrative` 故事运动学与离散像素量化渲染：在 240×135 逻辑画布先完成角色关节动画（卧室伏案写字眨眼翻页、雨夜跑者跨步踩水溅射水花、赛场举重五段式下蹲蓄力到锁定爆闪火花、巅峰登山挥巾抬头看日出），再对齐整逻辑像素视口进行 Bayer 4×4 有序抖动。

## 6. 镜头语法（Camera grammar）

俯视场图保持整格对位；人生模拟器模式允许使用 `evaluateShotTrack` 在远中特景别间推拉跟拍并映射到整数近邻逻辑像素，杜绝亚像素模糊；撞击与突破锁定时允许整像素阻尼震屏，文字与 HUD 始终居于 16:9 的 `y=910` 以上安全带。

## 7. 声音与拟音（Sound palette）

正文音与事件音按节奏落点：传统模式使用 `chip_blip`、`chip_step`、`chip_damage`、`chip_confirm`、`chip_levelup`；人生模拟器模式可叠加 `page_flip`、`puddle_step`、`footstep_gravel` 与锁定冲击音 `blade_clash`。目标混音 `-16 LUFS`（`-17..-15`），母带 WAV `-2.0 dBTP`，成片 AAC `<= -1.5 dBTP`。

## 8. 介质独有动作（Native moves）

- `PixelTileStage` 用整数倍率画出整张可复用瓦片图，流水由四相像素亮纹模拟。可用于迷雾导航、洪水绕行、农田轮作。
- `RpgDialogueBox` 双层像素框内逐字显示，用方形光标标记阅读位置。登记点阵式短音。可用于机关提示、补给问答、规则宣告。
- `PixelSpriteActor` 十六格人物板按路径结点换位，左右镜像并交替落脚。可用于机器人取件、护送巡逻、接力跑交接。
- `HpStatBar` 分槽表示离散预算，受损可闪白，升级可闪金。可用于耐久度比较、行动点消耗、补给回收。
- `TilePathfinderOverlay` 在瓦片上覆青实框、紫虚框与金线，随计算记录写入格子状态。可用于传送门遍历、仓储拣货、棋盘领地。
- `PixelInventoryCard` 按钮般的装具槽把单条规则和 8×8 图标绑定。可用于钥匙限制、药水次数、勘探方向。
- `PixelSubtitles` 与 `emitPixelTextEvents` 字幕借用地牢金边。框中文字登记实际开始、完成和停留。可用于物品提示、指令确认、技能演示。
- `PixelLifeMontageStage`、`SystemLifeHud`、`PixelScoreboardProp` 与 `PixelNewspaperProp` 为「人生模拟器 / 系统流模式」：支持用故事运镜与人物动作驱动 240×135 `BAYER_4X4` 像素蒙太奇（卧室写字翻页、都市夜跑踩水、赛场举重爆闪、巅峰日出登顶），上层叠合原生 1080p 成长数值条与号外报纸，配 `emitLifeSimEvents`（`stat_tick` / `stat_breakthrough` / `page_flip` / `puddle_step` / `blade_clash`）。可用于复利成长、属性面板、日常打卡人生流。

## 9. 介质陷阱（Pitfalls of the medium）

- 半像素移动或非近邻缩放会让像素边界变糊。相机坐标投回逻辑像素画布时须取整映射（`Math.round`），保持 `imageRendering: 'pixelated'` 锐利像素颗粒。
- 格阵上的大面积亮色容易淹没石缝与路边。青、紫、金框保留中央的底纹，用不同边型辅助色觉较弱的观众。
- 避免直接在像素画布叠加 SVG `<text>`（会触发冷热帧差异），高清晰数值与角标应使用 HTML `<div>` 排版。

## 10. 引擎接口（Engine）

入口 `template/src/styles/pixel-rpg/index.ts`。`stage.tsx` 接受由草地 `.`、石墙 `#`、水 `~`、土径 `=`、树 `T`、花 `*` 组成的矩形字符图。演员关键点按严格递增的帧填写。体力提示按帧排序。搜索按处理顺序追加状态记录。位置与显示窗口从 1 开始计帧。组件画面本身保持纯渲染，通过对应的 emit 助手把声音和文字显式写进清单。

示例时间轴为 180 帧

```tsx
import type {BuildManifestContext} from '../../core';
import {
  PixelTileStage, PixelSpriteActor, TilePathfinderOverlay, RpgDialogueBox,
  PixelInventoryCard, HpStatBar, PixelSubtitles, emitPixelTextEvents,
  emitPathfinderEvents, emitPixelWalkEvents, emitHpStatEvents,
  type TileGrid, type SpriteWaypoint, type PathfinderCue, type HpCue,
} from '../../styles/pixel-rpg';

const grid: TileGrid = {x: 240, y: 72, pixel: 6};
const map = [
  'TT...*..~~....T',
  'T.*.....~~.T..T',
  '........~~.....',
  '========~~=====',
  '...##..........',
  '.*.##..*....T..',
  'TT...T.....T..T',
];
const walk: SpriteWaypoint[] = [
  {frame: 1, cell: [3, 3]}, {frame: 62, cell: [3, 3]}, {frame: 78, cell: [5, 3]},
  {frame: 94, cell: [5, 4]}, {frame: 110, cell: [6, 4]}, {frame: 126, cell: [8, 4]},
  {frame: 142, cell: [10, 4]}, {frame: 158, cell: [10, 3]},
];
const cues: PathfinderCue[] = [
  {frame: 18, cell: [4, 3], state: 'open'}, {frame: 27, cell: [2, 3], state: 'open'},
  {frame: 34, cell: [4, 3], state: 'closed'}, {frame: 41, cell: [5, 3], state: 'open'},
  ...([ [5, 3], [5, 4], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [10, 3] ] as const)
    .map((cell, i): PathfinderCue => ({frame: 55 + i * 4, cell, state: 'path'})),
];
const hp: HpCue[] = [{frame: 1, value: 0.8}, {frame: 42, value: 0.5, effect: 'damage'},
  {frame: 159, value: 1, effect: 'levelup'}];
const dialogue = {id: 'bank', text: '从浅滩过河', x: 240, y: 774, width: 590, startFrame: 1, typeEndFrame: 20, endFrame: 180};
const item = {id: 'compass', text: '渡口罗盘', icon: 'compass' as const, x: 1260, y: 756, width: 420, startFrame: 1, endFrame: 180};

export function Scene() {
  return <>
    <PixelTileStage grid={grid} map={map}>
      <TilePathfinderOverlay grid={grid} cues={cues} />
      <PixelSpriteActor grid={grid} waypoints={walk} />
      <HpStatBar x={276} y={102} cues={hp} />
      <RpgDialogueBox {...dialogue} />
      <PixelInventoryCard {...item} />
    </PixelTileStage>
    <PixelSubtitles emphasis={['浅滩']} />
  </>;
}

export function buildManifest({manifest}: BuildManifestContext) {
  emitPixelTextEvents(manifest, dialogue);
  emitPixelTextEvents(manifest, item);
  emitPixelWalkEvents(manifest, walk);
  emitHpStatEvents(manifest, hp);
  emitPathfinderEvents(manifest, cues);
}
```

## 11. 变化空间（Variation space）

- 结构一  对照两套装备在同一张山路图的选择。
- 结构二  让一次失败显露资源限制，再按节点验证修正。
- 结构三  追踪接力员交手顺序，最后拼出完整图。
- 开场一  背包里只剩一支药。
- 开场二  封门倒计时只剩三格。
- 开场三  两个同色渡口分别亮起不同的通行记号。
- 结尾一  把正确路线留作静态存档。
- 结尾二  让最后一格预算归零时正好抵达。
- 结尾三  回到起点，从角色另一面给出下一段目的地。
