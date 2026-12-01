# anything2video

**只给「主题 + 风格」，宿主代理全程零提问交付一部介质原生的 1920×1080 30fps 成片。**

- 每套风格都是一整种物理媒介与独立引擎，不再共用版式换皮；每部片由代理按稿件重新求解构图、镜头与动作并现写场景代码。
- 全部画面由代码图形、真实汉字笔顺（`hanzi-writer-data`）与单线英文（`hersheytext`）程序化生成，零 AI 生图。
- 声音含 MiniMax 旁白、基于 `numpy`/`scipy` 的程序化 Foley 拟音，以及已确权 Mixkit 自动配乐（`-16 LUFS` / `<= -1.5 dBTP`）。

## 快速开始

```bash
npm ci --prefix template
uv sync --project template
node scripts/a2v.mjs doctor
```

对话中直接输入：`/anything2video 主题 风格 [内容] [音乐：auto|none|文件]`，详见 [SKILL.md](SKILL.md)、[DIRECTOR.md](DIRECTOR.md)、[TECHNIQUE.md](TECHNIQUE.md) 与 [上手指南](docs/getting-started.md)。

<!-- style-catalog:start -->
## 10 种风格（纯程序图形 · 独立介质引擎）

### 笔迹与介质显影（4 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 风格文档 |
|---|---|---|---|---|
| <img src="samples/posters/chalkboard.jpg" width="260" alt="板书讲解 预览"> | **板书讲解** | 教室深绿哑光黑板与真实粉笔笔顺书写，擦除重写、推拉板与跨缝线推进课堂推演 | `chalkboard` | [STYLE.md](styles/chalkboard/STYLE.md) |
| <img src="samples/posters/sand.jpg" width="260" alt="沙画 预览"> | **沙画** | 背光暖沙盘贯穿全片，从沙里抹出透光负形与颗粒边缘并被掌扫或倒沙改写 | `sand` | [STYLE.md](styles/sand/STYLE.md) |
| <img src="samples/posters/guofeng.jpg" width="260" alt="国风 预览"> | **国风** | 宣纸留白长卷横移，毛笔按笔顺含湿边晕开书写配朱砂印章定论 | `guofeng` | [STYLE.md](styles/guofeng/STYLE.md) |
| <img src="samples/posters/sketch.jpg" width="260" alt="线稿图解 预览"> | **线稿图解** | 浅色制图纸研究笔记，钢笔笔尖跟随按长度描出，配引线圆点、尺寸线与排线阴影 | `sketch` | [STYLE.md](styles/sketch/STYLE.md) |

### 发光与载体卡片（4 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 风格文档 |
|---|---|---|---|---|
| <img src="samples/posters/dark-tech.jpg" width="260" alt="暗色科技 预览"> | **暗色科技** | 发布会深色舞台一屏一焦点，光扫显影、线框变实体、数值随词落定与模糊推进 | `dark-tech` | [STYLE.md](styles/dark-tech/STYLE.md) |
| <img src="samples/posters/flat.jpg" width="260" alt="扁平图形 预览"> | **扁平图形** | 横向长卷流式结构，高对比几何变形、挤压回弹、钻入尺度镜头与生长图表 | `flat` | [STYLE.md](styles/flat/STYLE.md) |
| <img src="samples/posters/retro-crt.jpg" width="260" alt="复古电子 预览"> | **复古电子** | CRT 自检开机与光标命令敲入、ASCII 逐行绘制、扫描线荧光余辉与消磁故障转场 | `retro-crt` | [STYLE.md](styles/retro-crt/STYLE.md) |
| <img src="samples/posters/paper-collage.jpg" width="260" alt="纸艺拼贴 预览"> | **纸艺拼贴** | 3 层视差撕边纸面、网点剪报与胶带，元素 12fps 步进叠合平滑镜头与折起翻面 | `paper-collage` | [STYLE.md](styles/paper-collage/STYLE.md) |

### 版式与印刷主视（2 个）

| 预览 | 风格 | 一句话质感 | 调用 ID | 风格文档 |
|---|---|---|---|---|
| <img src="samples/posters/kinetic-type.jpg" width="260" alt="大字排版 预览"> | **大字排版** | 字就是演员：米白黑朱红三色硬切推页，重音砸入、穿字母内孔与色带推屏 | `kinetic-type` | [STYLE.md](styles/kinetic-type/STYLE.md) |
| <img src="samples/posters/print.jpg" width="260" alt="印刷质感 预览"> | **印刷质感** | 整版多栏报纸深绯红加墨黑全衬线排版，套印错位对准、滚筒逐行印出与网点插图 | `print` | [STYLE.md](styles/print/STYLE.md) |

<!-- style-catalog:end -->

## 输出与硬门禁

每次成片在 `runs/<slug>/<style>/` 下交付 `<slug>-<style>.mp4`、`.srt`、`treatment.md`、`script.md`、`contact.jpg`、`poster.jpg`、`richness_strip.jpg` 与 `report.json`（通过 8 项硬门禁校验）。

## 许可

代码采用 [MIT](LICENSE)；第三方字库与笔画数据见 [LICENSE-THIRDPARTY](LICENSE-THIRDPARTY/)，内置自动配乐版权清单见 [assets/audio/ATTRIBUTION.md](assets/audio/ATTRIBUTION.md)。
