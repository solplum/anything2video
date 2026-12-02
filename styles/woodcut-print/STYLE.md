# 版画活字（Woodcut Print）— 风格书

> 把图像当成从木版上取下的一张实物。暖白纤维从炭墨刀口露出，朱红与普鲁士蓝沿轮廓错开，厚铅字最后压下。
> 语法参考取自水印木刻的留白、孔版分色的网点和活字印刷的机械压力。借鉴制版关系与观看距离，图案与字面重新设计。

## 1. 本质与非我边界（Essence, and what it is not）

- 先把主物抽象成大而明确的墨面。外轮廓有断续的手工刀口，内部可见尖起宽收的刀痕。观众在缩小画面时读形，放大才看见凿痕。
- 黑版承重，专色版分工。错版是两次物理印痕之间有可读宽度的位移，观众能指出哪一侧露了墨边。
- 活字在纸面垂直下压，字面的形状、铅深与阴影提供重量。让纸上的结果和印刷工具在构图里各有位置。
- 与多栏新闻纸版式的差异在主体比例。图版可以是整张图、双版比对或单个墨块特写，栏线只在解释对位时使用。

## 2. 材质与渲染（Materials & rendering）

- 以稻纸或破布浆纸的暖白为底。纸纤、图版和对位靶共享世界坐标，移动镜头时相对位置锁定。舞台之外可露少量压印台面。
- 阴刻用削掉的墨面表现。刀纹应顺着被刻物的受力或走向，保持长短参差。将深色图版、负形和几刀最宽的刻痕分别检查，再加入细纹。
- 孔版让圆点以错半格的两排相位排列。灰度变化表现为点面积改变，可画在另一版上，交叠区域用乘色保留油墨叠压的深度。
- 铅字下压时缩短落纸阴影，字沟的明亮下缘和暗色上缘形成浅凹的方向感。反向亮边可以表现凸字，统一全片的光向。

## 3. 色彩逻辑（Colour logic）

- 大面积给纸。深炭黑做骨架与关键字，朱红唤起第一眼注意，蓝版补第二信息层。比较两个印样时保留共同的黑版结构。
- 每个画面挑两种专色作主力，需要显示第三版或叠墨关系的局部才加赭色。墨色交叠遮住轮廓时，清出一条能辨认的纸白。
- 示例色板为纸色 `#f4ede0`、墨黑 `#161311`、朱红 `#c92a2a`、普鲁士蓝 `#1b4965`、赭黄 `#d97706`。压痕阴影沿用墨色并减淡。

## 4. 字体与字幕（Type & subtitles）

- 字面采用仓库随附的 Noto Serif SC，数字沿用同一字面。整版主标题 76–128 px，版号或关键注记 40–56 px。横竖版都以投影后的字号为准。长标题可拆成字组压印。
- 字幕是贴底的纸条，以墨黑双线与画面接缝分开。朱红与蓝色用于两组关键词，按旁白词义编排。
- 文字写完、套准或压实后，至少停 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`。画面阅读区横版止于 y=910，竖版止于 y=1600。横版底部留 170 px、竖版留 320 px。

## 5. 运动质感（Motion quality）

- 以 30 fps 连续计算滚筒、刀口和压印。铅块开始下降慢，接触纸时迅速压实，接触帧后静止。纤维、入墨后的网点和版面不随帧抖动。
- 套色先让观众看清方向和间隙，再安排一次短促归位。适合把偏移留给变化演示，其余时刻锁住。刻刀边缘推进时可间隔一两段停顿，给旁白留看刀口的时间。
- 以压印完成、纸张让出或墨面截断作为退出动作。若画面要补第三色，先完成前两版的因果说明。

## 6. 镜头语法（Camera grammar）

- 俯视全版适合建立纸、木版和压印工具的关系。沿刀沟横移用于看凿痕改变形状，垂直贴近适合比较两条只差很窄距离的轮廓。
- 留一组共用的对位点，拍两版前后时稳定它们，观众可以从同一位置判断错的是哪一版。
- 主体高度至少占画幅的三分之一。关键字落在字幕安全线以上，预演转角时用四个顶点核对。跨版可以沿纸边硬切或让滚筒真实擦过画框。

## 7. 声音与拟音（Sound palette）

- 刀锋切入时登记 `wood_carve`，滚筒开始接触纸面时登记 `ink_roll`。归版或字块着纸登记 `press_stamp`。用接触帧对齐声音，长响由动作跨度定长。
- 刀痕可用一至两处短响带过，停住后留纸面安静。机件靠中，成对版位比较时可给声像各一点偏移。
- 知识题材可从 `knowledge` 起选。目标为 −16 LUFS，验收范围 −17 至 −15 LUFS。母带 WAV 峰值 −2.0 dBTP，成片 AAC 峰值不超过 −1.5 dBTP。旁白入口避开印章重音。

## 8. 介质独有动作（Native moves）

- `WoodcutStage` 将纸纤和图版固定在相机世界里，未传相机时纸幅居中。可摆放植物剖印、并排城市版图、摊开的分色校样。
- `CarvedBlockReveal` 用参差的前缘逐步显出图版，遮罩从墨面剔出尖宽渐变的凿槽，开始雕刻登记 `wood_carve`。适合等高线、叶脉走向、岩石断层。
- `RisoMisregisterPlate` 让朱红和蓝版以不同幅度平移，再锁到同一坐标，可加一块赭色套版。套准帧登记 `press_stamp`。适合检测仪校零、河网分层、制作双色路标。
- `HalftonePlate` 按行错半格，从左侧逐点起墨，用圆点面积表现作者给定的灰度。适合卫星云层、光照下的曲面、粗细不同的砂粒区。
- `LetterpressSlug` 让带浅色字沟和铅深的块面落纸，支持旋转与凹凸两种字面，压实登记 `press_stamp`。适合年代刻度、版本校对词、单一反应产物。
- `InkBrayerWipe` 用滚筒沿纸面推进裁切边，刷过才留下图像，开动登记 `ink_roll`。适合同一张图的前后对照、新的一层等值线、逐步拓出标尺。
- `WoodcutSubtitles` 提供带纸纤与双划线的屏幕字幕。适合指称第一版颜色、对照两种材料、标出一句定论的术语。文字框可用 `emitWoodcutTextEvents`，拟音用 `emitWoodcutMove`。

## 9. 介质陷阱（Pitfalls of the medium）

- 刀槽一律做成相同宽度会像防伪线。调整刀长、尖角和负形密度，给大面积黑留一段没有纹路的轮廓。
- 两版覆盖后发灰时，从第二版挖走共用的黑位，留出能看清的重叠样本。网点先以最终观看尺寸调节间距，换镜头时避免让整屏高密纹理同时缩小。
- 镜头旋转时，压实后的字块和胶片边界都可能越出裁切范围。登记时按字块与相机两次变换算四角，并在保持阅读的关键帧看实际画面。

## 10. 引擎接口（Engine）

入口见 [风格导出](../../template/src/styles/woodcut-print/index.ts)。舞台容纳 SVG 图形，带字图形用 HTML 或 `foreignObject`。文字登记的尺寸、旋转中心与字块共用。移动镜头应取可读区间的投影边界，并复核极值帧。动作拟音由清单显式登记。

将示例保存为本片的 `Scene.tsx`，把 `Scene` 与 `buildManifest` 交给 `defineFilm`。示例时间轴为 180 帧，实片按语音重新对齐动作。

```tsx
import {useFilm, type BuildManifestContext} from '../../core';
import {
  WoodcutStage, CarvedBlockReveal, RisoMisregisterPlate, HalftonePlate,
  LetterpressSlug, InkBrayerWipe, WoodcutSubtitles, WOODCUT_COLORS as ink,
  emitWoodcutTextEvents, emitWoodcutMove,
} from '../../styles/woodcut-print';

const slugAt = (width: number, height: number) => ({
  text: '纸上的山雨', x: (width - 630) / 2, y: width < height ? 245 : 112,
  width: 630, size: 82, rotation: -2.5, startFrame: 2, endFrame: 17,
});
const carve = {startFrame: 22, endFrame: 65};
const brayer = {startFrame: 62, endFrame: 105};
const riso = {startFrame: 70, snapStart: 108, endFrame: 121};

export function buildManifest({manifest, timeline, width, height}: BuildManifestContext) {
  const slug = slugAt(width, height);
  emitWoodcutTextEvents(manifest, {...slug, id: 'ridge', toFrame: timeline.totalFrames});
  emitWoodcutMove(manifest, {...slug, type: 'press_stamp'});
  emitWoodcutMove(manifest, {...carve, type: 'wood_carve'});
  emitWoodcutMove(manifest, {...brayer, type: 'ink_roll'});
  emitWoodcutMove(manifest, {...riso, type: 'press_stamp'});
}

export function Scene() {
  const {width, height} = useFilm();
  const tall = width < height;
  const bx = tall ? 160 : 251;
  const by = tall ? 468 : 320;
  const px = tall ? 276 : 1050;
  const py = tall ? 916 : 375;
  return <>
    <WoodcutStage>
      <CarvedBlockReveal x={bx} y={by} width={730} height={420} {...carve} cuts={30}
        d="M1 400L116 273 193 282 366 14 436 121 502 98 729 394 620 420 376 417 247 410 105 420Z" />
      <InkBrayerWipe x={px - 50} y={py - 45} width={554} height={428} {...brayer}>
        <HalftonePlate x={px} y={py} width={420} height={250} {...brayer} ink={ink.ochre} />
        <g transform={`translate(${px} ${py})`}>
          <RisoMisregisterPlate {...riso} renderPlate={tone => (
            <path d="M0 293L121 149 162 168 263 36 297 106 327 95 420 293 274 318 149 301Z"
              fill={ink[tone]} fillOpacity={0.81} />
          )} />
        </g>
      </InkBrayerWipe>
      <LetterpressSlug {...slugAt(width, height)} />
    </WoodcutStage>
    <WoodcutSubtitles highlights={[{text: '刻痕', role: 'A'}]} />
  </>;
}
```

## 11. 变化空间（Variation space）

- 3 种结构为黑版与色版轮流递交线索、单张巨幅从粗刀切到细刀、三份校样保持同一坐标比对。
- 3 种开场为木屑从沟里拔起、空白纸被压出有深度的轮廓、两种专色各露出半个答案。
- 3 种结尾为拉远发现数张拼成一图、留在墨点与纸纤重叠的地方、最后一块字把已见过的图串起来。图版方向、色组、机件节奏和镜头距离按题材决定。
