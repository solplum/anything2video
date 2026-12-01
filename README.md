# anything2video

**只给「主题 + 风格」，一条命令生成有旁白、字幕、配乐和图形动画的 MP4 视频。**

- 只有一个零交互模式：不需要中途确认选题方向、文案全文、音色或选曲。
- 支持可选输入：通过 `--content` 传入自有文章或链接，通过 `--music` 选择自动配乐（内置 Mixkit 免费许可曲库）、无配乐（`none`）或自带音频文件。
- 全部画面由代码图形与 98 个矢量图标程序化生成，不依赖 AI 生图。

## 快速开始

```bash
npm ci --prefix template
uv sync --project template
node scripts/doctor.mjs

# 只需主题 + 风格
node scripts/make.mjs --topic "为什么天空是蓝色的" --style sand

# 附带资料与自定义音乐选项
node scripts/make.mjs --topic "Kindle 电子书阅读器" --style 暗色科技 --content notes.md --music none
```

更多说明见 [上手指南](docs/getting-started.md) 与 [技能入口](SKILL.md)。

<!-- style-catalog:start -->
## 10 种保留风格

### 笔迹与介质显影（4 个）

| 预览 | 风格 | 一句话质感 | 调用 ID |
|---|---|---|---|
| <img src="samples/posters/chalkboard.jpg" width="260" alt="板书讲解 预览"> | **板书讲解** | 深绿黑板配粉笔手写字与板擦换幕，带纸面课堂讲解节奏 | `chalkboard` |
| <img src="samples/posters/sand.jpg" width="260" alt="沙画 预览"> | **沙画** | 暖光沙盘推沙露出透光窗，深褐墨字与颗粒噪波边 | `sand` |
| <img src="samples/posters/guofeng.jpg" width="260" alt="国风 预览"> | **国风** | 宣纸墨晕开与朱砂印章盖下出场，宋刻衬线与青黛墨色 | `guofeng` |
| <img src="samples/posters/sketch.jpg" width="260" alt="线稿图解 预览"> | **线稿图解** | 制图纸网格配渐进手绘线框与钴蓝标注箭头 | `sketch` |

### 发光与载体卡片（4 个）

| 预览 | 风格 | 一句话质感 | 调用 ID |
|---|---|---|---|
| <img src="samples/posters/dark-tech.jpg" width="260" alt="暗色科技 预览"> | **暗色科技** | 深空藏蓝磨砂玻璃卡配青紫微光与数据脉冲 | `dark-tech` |
| <img src="samples/posters/flat.jpg" width="260" alt="扁平图形 预览"> | **扁平图形** | 高对比矢量色块卡片配硬边投影与弹性滑入 | `flat` |
| <img src="samples/posters/retro-crt.jpg" width="260" alt="复古电子 预览"> | **复古电子** | 纯黑 CRT 荧光绿线框、扫描线纹理与终端字符敲入 | `retro-crt` |
| <img src="samples/posters/paper-collage.jpg" width="260" alt="纸艺拼贴 预览"> | **纸艺拼贴** | 牛皮纸与彩色剪纸卡叠放配和纸胶带与立体纸影 | `paper-collage` |

### 版式与印刷主视（2 个）

| 预览 | 风格 | 一句话质感 | 调用 ID |
|---|---|---|---|
| <img src="samples/posters/kinetic-type.jpg" width="260" alt="大字排版 预览"> | **大字排版** | 奶油白与朱红强对比字槽升起排版，无渐变纯平硬切 | `kinetic-type` |
| <img src="samples/posters/print.jpg" width="260" alt="印刷质感 预览"> | **印刷质感** | 报刊油墨分栏细线、孔版错位套色影与压印网点 | `print` |

<!-- style-catalog:end -->

## 输出与质检

每次执行会在 `--out` 目录（默认 `runs/<slug>`）输出：

- `<style>.mp4`（1920x1080 30fps，音频响度自动校准至 `-16 LUFS` 附近）
- `<style>.srt`（字幕文件）
- `script.md`（完整分幕稿件与事实来源列表）
- `<style>-contact.jpg`（20 格接触表）与 `<style>-report.json`（声画合规报告）

## 许可

代码采用 [MIT](LICENSE)；第三方字库与图标说明见 [LICENSE-THIRDPARTY](LICENSE-THIRDPARTY/)，内置自动配乐版权清单见 [assets/audio/ATTRIBUTION.md](assets/audio/ATTRIBUTION.md)。
