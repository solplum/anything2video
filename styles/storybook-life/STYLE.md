# 现实绘本故事（Storybook Life）— 风格书

> 冷暖强烈对比的现代生活绘本纪实舞台：以柔焦夜色图书馆、雨夜街道或晨曦校园承接现实人物成长，用无线条二阶赛璐璐角色搭配斜置实物证书、手机对话气泡与台历倒计时推进故事。
> 语法参考（仅限语法）：现代绘本插画分镜、暖冷双温光线调度与纪实实物拼贴；严禁套用任何真实人物姓名或网络新闻原图。

## 1. 本质与非我边界（Essence, and what it is not）

- **冷背景与暖灯池对比**：环境永远建立在冷青/深靛夜色柔焦底上（如模糊书架或雨夜街景），主角与桌面被台灯或晨光笼罩成高饱和暖琥珀光池，视觉重心天然聚焦。
- **无线条二阶赛璐璐人物**：角色去掉粗黑外描边，只用明暗二阶色块与柔和腮红刻画神情，保留可识别的日常姿态与手写微动。
- **实物证物漂浮拼贴**：以真实倾斜角度与投影的奖状证书、智能手机微信对话、台历倒计时和人群议论气泡代替干瘪文字列表。
- **非我边界**：不是粗墨描边搞笑风的 `cel-cartoon`，也不是剪纸撕边的 `paper-collage`。

## 2. 材质与渲染（Materials & rendering）

- **前景清晰 × 背景高斯柔焦**：图书馆书架或街景建筑套用 `feGaussianBlur(stdDeviation=7)` 制造景深，人物与桌面实物保持矢量化锐利边缘。
- **锥形光束与投影层级**：台灯灯罩投出渐变半透明三角光锥，倾斜证书与手机均附带偏移深色投影区分悬浮层级。
- **微粒呼吸层**：漂浮暖尘或斜向雨线持续穿过光束，令温情静景具备电影空气感。

## 3. 色彩逻辑（Colour logic）

- **色温叙事秩序**：冷夜深蓝（`#1C2A40`）象征孤寂、压力或雨夜困顿；暖钨丝金橙（`#F7B955` / `#D69148`）象征守护、努力与希望；克制朱红（`#B93B32`）仅用于证书边框、台历头与印章。
- **情绪变奏**：支持 `midnight-slate`（挑灯夜读）→ `crisis-crimson`（暴雨质疑/低谷）→ `memory-warm`（家人鼓励）→ `dawn-gold`（破晓上岸）。
- **参考示例色板**：夜书架 `#1C2A40` · 灯芯白 `#FFF4D2` · 暖木桌 `#D69148` · 皮肤 `#F5C6A5` · 连帽衫 `#7A7F8A` · 证书纸 `#F9F3E3` · 朱红边 `#B93B32` · 重点金 `#F2BE5C`。

## 4. 字体与字幕（Type & subtitles）

- **手账衬线时间印戳**：左上角 `StorybookDateStamp` 使用 `Noto Serif SC` 金色大日期（`62–76px`）配末端圆点细线与倒计时副标题（`>= 44px`）。
- **关键词鎏金点亮字幕**：底部 `StorybookSubtitles` 采用纯白无框高对比字体（16:9 `>= 56px`，9:16 `>= 48px`），情感转折核心词（如人名、时间节点、核心决心）用 `#F2BE5C` 点亮。
- **阅读时长**：登记时间戳与可读块均满足 `>= max(1.8s, 汉字数/4.5 + 其他字符/15 + 1.0s)`。

## 5. 运动质感（Motion quality）

- **弹簧物理小物出场**：证书叠放与手机弹出使用 `SPRING.snappy` / `SPRING.gentle` 依次错峰进入，停稳后保持轻微投影分离。
- **人物生活微动作**：书写笔尖随正弦律动轻摆，呼吸起伏 `2–3px`，灯锥光晕微幅呼吸，避免全屏呆滞。
- **雨滴与暖尘连续运动**：雨夜段落保持斜雨匀速下落，确保静态情绪独白段同样满足 Gate 9 活性要求。

## 6. 镜头语法（Camera grammar）

- **环境建立 → 实物特写 → 群体压迫 → 破晓全景**：开场由暖灯书桌立住人物，中段叠入倾斜证书与手机聊天逐条弹出，低谷切换黑影人群气泡围堵，结局拉回晨光桌面形成首尾呼应。
- **安全区边界**：左侧人物与桌面集中在 `x=60..1080`，右侧 `x=1180..1860` 专留给倾斜证据卡与手机，避免互遮；底部 `y > safeBottom` 只放字幕。

## 7. 声音与拟音（Sound palette）

推荐 `script.mood` 为 `calm` 或 `knowledge`。程序化 Foley 紧扣日常学习与生活物品触感：
- `lamp_click`：台灯开关金属清脆弹响，落在开灯或转场切入桌面；
- `page_flip`：纸页翻动带通沙沙声，落在证书弹出或翻开书页帧；
- `phone_chime`：双音手机消息提示音，落在聊天气泡弹出帧。
目标 `-16 LUFS`（`-17..-15`），母带 WAV `-2.0 dBTP`，成片 AAC `<= -1.5 dBTP`。

## 8. 介质独有动作（Native moves）

- `StorybookStage` 在 `library`、`rainy-street`、`campus-dawn`、`quiet-room` 四种生活场景间按 `resolveActMood` 切换冷暖光色与漂浮微粒；可用于挑灯夜读、暴雨独行、清晨返校。
- `WarmLampCone` 绘制可调臂台灯、微烁灯丝光晕与桌面扇形暖光池；可用于深夜陪伴感、点亮希望瞬间、定格伏案背影。
- `StorybookFigure` 渲染无线条二阶赛璐璐人物并支持 `study`、`walk`、`resolve` 三态姿势与呼吸写字动作；可用于人物成长线主角演出、独处思考、坚定转身。
- `ArtifactFanStack` 将多张斜置 `荣誉证书` 或纸质奖状按弹簧阶梯弹落成扇形拼贴；可用于展示履历积累、过往荣耀、多份关键证明。
- `PhoneChatProp` 渲染斜置智能手机屏幕并按帧依次弹出对白气泡；可用于深夜短信关怀、关键转折消息、家人朋友对话。
- `SpeechBubbleCrowd`、`FlipCalendarProp`、`StorybookDateStamp` 与 `StorybookSubtitles` 提供议论黑影群像气泡、台历倒计时、左上日期戳与关键词点亮字幕（配 `emitStorybookEvents`）；可用于外部压力围堵、时间节点倒数、金句旁白点题。

## 9. 介质陷阱（Pitfalls of the medium）

- **右侧手机与证书互相遮挡裁字**：倾斜角度加上投影占地比矩形本身更宽，左证右机需留足横向间距（如中心 `x=1320` 与 `x=1720`）。
- **聊天气泡溢出手机黑框**：长句必须先控短或自动折行，保证文字边缘距屏幕内框至少 `12px`。
- **人物额头穿帮**：发冠路径必须完全包裹颅顶上方，避免出现脱发际线既视感。

## 10. 引擎接口（Engine）

入口 [index.ts](../../template/src/styles/storybook-life/index.ts)。示例时间轴为 240 帧：

```tsx
import type {BuildManifestContext} from '../../core';
import {getNarrativeZones, registerStampText} from '../../core/narrative';
import {
  StorybookStage, WarmLampCone, StorybookFigure, ArtifactFanStack,
  PhoneChatProp, FlipCalendarProp, StorybookDateStamp, StorybookSubtitles, emitStorybookEvents,
} from '../../styles/storybook-life';

const stamp = {id: 'sb-date', dateText: '2026年11月', subText: '距离上岸，还有25天', fromFrame: 1, toFrame: 240};

export function buildManifest({manifest, width, height}: BuildManifestContext) {
  const zones = getNarrativeZones(width, height);
  registerStampText(manifest, {variant: 'date-countdown', ...stamp}, zones);
  emitStorybookEvents(manifest, [
    {type: 'lamp_click', frame: 6},
    {type: 'page_flip', frame: 36},
    {type: 'phone_chime', frame: 90},
  ]);
}

export function Scene() {
  return <>
    <StorybookStage setting="library" acts={[{frame: 1, mood: 'midnight-slate'}]}>
      <WarmLampCone />
      <FlipCalendarProp x={315} y={650} tag="倒计时" value="25天" />
      <StorybookFigure x={650} y={415} pose="study" />
      <ArtifactFanStack cards={[{title: '荣誉证书', subtitle: '奖学金获得者', x: 1320, y: 310, angle: -9, enterFrame: 36}]} />
      <PhoneChatProp x={1720} y={535} enterFrame={60} messages={[
        {text: '今晚几点回去？', atFrame: 66},
        {text: '写完这页就走', outgoing: true, atFrame: 90},
      ]} />
    </StorybookStage>
    <StorybookDateStamp {...stamp} />
    <StorybookSubtitles highlights={['最后']} />
  </>;
}
```

## 11. 变化空间（Variation space）

- **3 种结构**：① 寒夜孤读→舆论雨夜→破晓同构图回望；② 三通手机消息串联跨城亲情与奋斗；③ 一叠奖状反衬背后不为人知的病床坚守。
- **3 种开场**：① 黑暗桌面随 `lamp_click` 啪一声亮起暖光池；② 暴雨夜黑影议论气泡先砸满屏再切出孤身背影；③ 台历撕页直落倒计时第 100 天。
- **3 种结尾**：① 晨光照进同张空桌，只留合上的笔记与热茶；② 手机屏幕弹出录取通知，冷蓝夜色化作暖金破晓；③ 拉远成教学楼一整排亮灯的窗口。
