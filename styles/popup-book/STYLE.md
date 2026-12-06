# 手工立体书（Pop-Up Book）— 风格书

> 一册真实摊开在暖光桌面上的三维折叠立体书。每一座亭台、树冠、山脊与角色都由带真实厚度的哑光纤维卡纸裁切、印刷并沿底部折痕弹起，在展开的书页上投出柔和带色温的物理阴影，再以移轴微距长焦向下俯拍。
> 工艺参考实体手工立体书（Pop-up Book）、立体卡片剧院、微型纸雕摄影与 `xikhar/papercraft` 纸艺材质模型。靠裁剪、折痕、层叠与插接塑造空间，用纸纤维与柔影传递手作温度。

## 1. 本质与非我边界（Essence, and what it is not）

- **一切皆由有厚度的纸片构成**：所有物体均由平面卡纸裁切、折叠、层叠或十字插接而成，不采用圆润雕塑泥块或平滑矢量块。标准卡纸厚度约占角色身高的 2%–3%（太薄像贴纸，太厚像泡沫板），折痕边缘不做高光描边，仅在真实裁切边呈现深色刀口与受光侧浅米亮边。
- **彻底哑光、零塑料高光**：使用无高光漫反射纸面材质，搭配柔光终止面与轻微背光透纸暖意；禁止任何塑料油光、金属镜面反射或刺眼电子霓虹灯效。
- **有实体书页承托的完整世界**：地面必为带纹理印刷的展开书页与层叠台面（如 `PopUpTerrainSpread`），任何时候不允许出现悬浮在漆黑真空中的孤立剪纸块。
- **不是什么**：
  - 不是「平面纸艺拼贴（`paper-collage`）」——拼贴是俯视桌面上的二维手撕剪报与和纸胶带，而立体书是真正的 3D 透视折立结构，带真实相机旋转、阴影投射与前后遮挡关系。
  - 不是「微缩沙盘（`diorama`）」——沙盘是厚实圆润的彩色石膏/粘土城市工程模型，而立体书是纤维卡纸、折痕铰链、插接树冠与折叠纸屋构成的叙事剧场。

## 2. 材质与渲染（Materials & rendering）

- **纤维纸基与法线质感**：底层由确定性程序生成的纸浆斑驳纹理、弯曲短纤维与微粒杂质构成纸张表面和凹凸法线，纸页纹路在微距镜头下清晰可触，印刷图案通过多层纸艺贴花（含短暖阴影与向光亮边）压印到纸肌理中。
- **受光刀口与着色边条**：裁切轮廓内侧自动绘制细暗切线与受光侧浅米纸芯亮边；挤出侧边颜色取正面印色的深暗混合色，绝不用刺眼白边，避免出现贴纸白边光环。
- **带环境色温的柔和投影**：一盏低侧暖色主光投射 2048px 柔化硬边接触阴影，阴影区域通过纸张着色器混入世界环境漏色（如黄金时刻的暖琥珀褐、暮色的紫檀影），绝不发死黑或中性灰；辅以正面补光防止正对镜头的纸偶发灰。

## 3. 色彩逻辑（Colour logic）

- **温润手工卡纸色板**：大面积书页底衬采用羊皮纸米（`#f3ead9`）、牛皮纸（`#d8be96`）与浅砂岩（`#e7cfa8`），让投影与折立主体有充足反差。叙事主体使用靛青（`#2e476b`）、青瓷绿（`#4d705c`）、朱砂红（`#bd4f3b`）、绛紫（`#5a3656`）与赭黄（`#d69b3a`）分清阵营与景深层级。
- **四套光照预设**：`golden-hour`（暖金斜阳配微凉补光，默认戏剧氛围）、`day`（明亮暖白日光配暖棕阴影）、`dusk`（暖暮色主光配紫调补光与暖窗透光）、`night`（月蓝主光配深靛影）。
- **克制原则**：禁止纯黑底、纯白过曝和荧光发光色；字幕带取深咖布纹书脊色 `#241913` 配赭金顶线 `#d69b3a`，与实体书页装帧浑然一体。

## 4. 字体与字幕（Type & subtitles）

- **字体栈**：书名铭牌与字幕统一采用人文典雅的 `Noto Serif SC`（`FONT_SERIF`，`fontWeight: 700`），契合手工绘本与纸艺戏剧气质。
- **字号与可读性（1080p）**：书页铭牌 `PopUpBookPlate` 字号 `48–56px`（硬底线 `>= 40px`），边框配双线虚线压痕与暖金包边，全部落于 `y <= 910` 安全区内；字幕字号 `58px`，朱砂红与赭金高亮块分别搭配白字与深咖字。
- **阅读时间**：每张铭牌保持可见 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`，并经 `emitPopUpBookTextEvents` 显式登记屏幕包围盒。

## 5. 运动质感（Motion quality）

- **折痕铰链弹簧弹起**：每一层书页立牌、折纸亭台、十字插接树与浮雕图腾柱均绕底部折线 `x` 轴平躺预置，到达 `enterFrame` 后经 `SPRING.bouncy` 弹性翻起至直立并带轻微过冲回稳，再叠合极轻柔的确定性微风摆动。
- **结构联动展开**：十字插接树的两片交叉卡纸在立起过程中同步展开至 90°；折叠亭台先展左右山墙、后扣双坡屋顶，确保纸片在运动全过程互不穿模。
- **叙事关节动作集成**：`PopUpFigure` 直接接入共享 `evalWalkCycle`、`evalStrikeAction`（含顿帧、纸切刀光弧与金纸碎屑）、`evalClashReaction` 与 `PopUpSealChain` 物理断链坠落，30fps 采样全程确定性可重现。

## 6. 镜头语法（Camera grammar）

- **长焦微距移轴俯拍**：采用 26° 窄视角长焦透视镜头（`PopUpBookStage`），以约 30°–38° 俯角向下望入立体书世界；上下边缘叠合柔和景深虚化带与暗角，将视觉焦点锁定在中央清晰区的主体表演上。
- **有动机机位调度**：结合 `evaluateShotTrack` 实现“开卷远景建置 → 侧推入折立建筑 → 中景巡游人物入场 → 断链与交锋特写（带冲击微震） → 起重机拉远收束全景”。竖片（`9:16`）自动收敛缩放倍数，保证核心立体书舞台不被两侧裁切。

## 7. 声音与拟音（Sound palette）

建议 `script.mood` 取 `epic` 或 `calm`。使用 `emitPopUpBookEvents` 登记纸艺动作声效：`paper_pop`（立牌/纸屋弹起）、`page_flip`（翻页/大幕转场）、`paper_tear`（层叠纸片切入）、`footstep_gravel`（纸偶踏步落脚）、`sword_chime`（抽剑起势）、`chain_snap`（断链破阵）、`blade_clash`（兵刃交锋）及 `camera_shutter`（定格收束）。自动配乐采用 −19 dB 基础增益并随旁白动态闪避，目标响度 −16 LUFS，真峰值 <= −1.5 dBTP。

## 8. 介质独有动作（Native moves）

- `PopUpBookStage`：长焦微距透视舞台、柔影斜阳灯光组与 `MacroTiltShiftLens` 移轴景深暗角层。
- `PopUpTerrainSpread`：带装订书脊、印刷石径、层叠台阶与接影纸面的完整展开书页底座。
- `PopUpCard`：带纤维贴花、接触暗影、刀口亮边与底部折痕弹簧铰链的单张裁切立牌。
- `PopUpSlottedCross` / `PopUpPineTree` / `PopUpLanternPost`：两片 90° 十字插接立起结构，从任意角度观看皆具立体轮廓。
- `PopUpFoldedPavilion`：真三维折叠纸亭（正面立面 + 折展双山墙 + 双坡瓦顶逐段展开）。
- `PopUpReliefStack` / `PopUpMountainRange` / `PopUpTotemPillar`：多片薄卡纸前后错层浮雕堆叠。
- `PopUpWaveBank`：带浪花贴花与柔和摇曳的多层波浪纸幕。
- `PopUpFigure`、`PopUpSealChain`、`PopUpSwordSwarm` 与 `PopUpAtmosphere`：分层防穿模纸偶（配 `evalPopUpWeaponWorld` 武器坐标同步）、可断纸链、飞剑矩阵与漂浮纸瓣微粒。
- `PopUpBookPlate` 与 `PopUpBookSubtitles`：仿手工缝线书页铭牌与深咖书脊字幕条。

## 9. 介质陷阱（Pitfalls of the medium）

- **纸片穿模与共面闪烁（z-fighting）**：若角色肢体或前后浮雕未拉开 Z 轴间距，转动镜头会出现纸片互相切割或闪烁。**修法**：人物前后肢体、躯干与武器在 Z 轴严格错开至少 `0.04` 以上，折叠屋顶与山墙按顺序分阶段展开。
- **地面过空或边缘穿帮**：若书页底板太小，大俯仰拉远时会露黑底穿帮。**修法**：始终使用足够宽阔的 `PopUpTerrainSpread` 铺满视野外缘，前景底部安排模糊的近景纸浪或松枝增加空间层次。
- **移轴模糊误伤核心人物与铭牌**：清晰带过窄会把重要动作糊掉。**修法**：主体活动带始终落在屏幕纵向 `0.25..0.75` 之间，`PopUpBookPlate` 与字幕放在景深虚化层之上。

## 10. 引擎接口（Engine）

入口 `template/src/styles/popup-book/index.ts`。地面上表面约在 `y = -1.35`，所有立体结构按 `y = -1.35` 落地摆放并在 `buildManifest` 中登记可读铭牌与 Foley。示例时间轴为 180 帧。

```tsx
import type {BuildManifestContext} from '../../core';
import {
  PopUpBookStage, PopUpTerrainSpread, PopUpMountainRange, PopUpWaveBank,
  PopUpFoldedPavilion, PopUpPineTree, PopUpBookPlate, PopUpBookSubtitles,
  emitPopUpBookEvents, emitPopUpBookTextEvents,
} from '../../styles/popup-book';

const plate = {
  id: 'stage-plate',
  text: '第一折 · 纸山起浪',
  x: 1260,
  y: 770,
  width: 540,
  startFrame: 24,
  endFrame: 180,
};

export function buildManifest({manifest}: BuildManifestContext) {
  emitPopUpBookTextEvents(manifest, plate);
  emitPopUpBookEvents(manifest, [
    {type: 'paper_pop', frame: 18, gain: 0.65, pan: -0.15},
    {type: 'page_flip', frame: 48, gain: 0.6, pan: 0.1},
  ]);
}

export function Scene() {
  return (
    <>
      <PopUpBookStage lightPreset="golden-hour">
        <PopUpTerrainSpread baseY={-1.35} lightPreset="golden-hour" />
        <PopUpMountainRange z={-4.1} enterFrame={12} lightPreset="golden-hour" />
        <PopUpWaveBank z={-1.8} phase={0.4} enterFrame={18} lightPreset="golden-hour" />
        <PopUpFoldedPavilion position={[-3.2, -1.35, -1.4]} yaw={0.28} enterFrame={34} />
        <PopUpPineTree position={[3.4, -1.35, -1.1]} scale={0.95} enterFrame={42} seed="pine-1" />
      </PopUpBookStage>
      <PopUpBookPlate {...plate} />
      <PopUpBookSubtitles emphasis={['纸山', '折立']} />
    </>
  );
}
```

## 11. 变化空间（Variation space）

- **结构变化**：1）双页对称开合式（书脊中央裂谷，左右两座折叠城堡对峙）；2）螺旋盘山登顶式（台阶层叠盘旋向上，角色逐层走入山顶纸亭）；3）长卷横移剧场式（相机横向平推，波浪与山脊按节拍逐幕翻起）。
- **开场变化**：1）空白书页由近到远逐层弹起山峦与松林；2）镜头贴近折纸亭台檐角微距起摇；3）一页翻落声后纸链与门柱同时竖立。
- **结尾变化**：1）全景缓拉俯瞰整本立体书余晖；2）十剑环绕中心收束定格留白；3）前景色块与远景同时柔和虚化收幕。
