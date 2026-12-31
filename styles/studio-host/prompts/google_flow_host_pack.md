# 演播室数字人 · 选角、底片与概念镜头

常规制作先按[数字人教程指南](../TUTORIAL.md)查本地讲师库。常驻讲师 D 的定妆照由库内 `presenter.json` 的 `portrait` 指定。下方四条提示用于新选角，序号与讲师 ID 无关。选角图仅保存到私有资产库。只有授权允许上传、确需新镜头且已确认预计积分时，才使用相应的 Flow 补拍提示。

选用云端口型方案时，推荐在本机用 [VoiceStudio](https://github.com/debpalash/VoiceStudio) 或任意已试音通过的 TTS 生成英文干声 `audio_narration.wav`。把它与双语 `script.json`、选定讲师的 Flow 底片一起送入 [Colab Notebook](../colab/studio_host_pipeline.ipynb)，完成口型和词级对齐。保留纯净的声音，不加混响、音乐或音效。

## 东亚讲师选角

四张 1920 × 1080 候选照对应四位不同的虚构成年讲师。先选一位，三段底片都使用这一张原图作为人物参考。下方是每张照片的独立英文生图提示词。只用获得授权的肖像和声音。

### 1 · 米白针织、长卷发与晨光

```text
Create ONE original ultra-photorealistic horizontal 16:9 camera still for casting a female presenter of a premium English-language AI and science tutorial channel. Single person, a fictional adult East Asian woman with unmistakably East Asian features. Captivatingly beautiful in a sophisticated, natural, contemporary East Asian screen style, warm eye contact, a relaxed real human presence and clear, intelligent eyes.

A 27-year-old Chinese technology educator with the gentle charisma of a leading actress in a modern Chinese drama. Graceful oval face, luminous warm ivory complexion, softly defined cheekbones, fine softly arched brows, warm dark almond-shaped eyes, a delicate natural nose and rose-petal lips. Long, glossy, dark espresso hair in loose, flowing S waves with a side part, tucked neatly over one ear, a small pearl stud and a fine gold hairpin. Pale oatmeal-ivory fine ribbed knit top with a tasteful shallow boat neckline. A welcoming light-filled home studio with pale oak shelves, cream walls, a few plants and a muted pale blue monitor glow. Warm, sunlit air and soft champagne light on the edges of the hair. Quietly radiant, approachable and refined.

Locked eye-level camera, natural 50mm perspective, straight on. Center her nose at exactly 50 percent width. A spacious seated waist-up medium shot at a desk, shoulders level, both upper arms in frame. Allow a clearly visible strip of empty background fully 11 to 13 percent of the picture height ABOVE the top of her hair. Crown around y=120 and chin near y=540 in a 1080-high frame. Her entire face is comfortably within the middle 40 percent horizontally. Both hands stay out of sight under the desk. A small, handsome matte-black podcast microphone on a short desk stand is clearly visible at far lower left, well off to the side, strictly below the shoulders. No boom arm crossing the presenter. Keep the upper right quiet and lower quarter simple for graphic overlays. Realistic shelves with a few books and a softly defocused computer monitor, all in one believable space. Soft large frontal diffusion lights eyes, cheeks, lips and teeth evenly. Natural catchlights, fine hair strands, subtle pores and fresh skin, delicate flattering makeup, true lens falloff and organic color. She is about to speak, lips gently parted in a soft smile, a narrow glimpse of natural upper teeth. Mouth completely clear. No face touching, glasses, headsets, hair across the mouth, exaggerated grin, plastic retouching, doll eyes, hard shadow, CGI, text, readable screen, logos, captions, borders or contact sheet.
```

### 2 · 深灰西装、齐颌短发与冷暖轮廓光

```text
Create ONE original ultra-photorealistic horizontal 16:9 camera still for casting a female presenter of a premium English-language AI and science tutorial channel. Single person, a fictional adult East Asian woman with unmistakably East Asian features. Captivatingly beautiful in a sophisticated, natural, contemporary East Asian screen style, warm eye contact, a relaxed real human presence and clear, intelligent eyes.

A strikingly beautiful 29-year-old Korean woman with the polished presence of a respected Seoul current-affairs anchor. Graceful long neck, sculpted softly angular face, defined jawline, elegant elongated dark eyes with subtly lifted outer corners, straight brows and soft muted-berry lips. A sleek black chin-length precision bob with side part and a clean curve under the chin, one side behind the ear, small silver sculptural studs. Tailored charcoal-gray blazer over a clean ivory crewneck silk shell. Calm, self-assured smile with a touch of wit in the eyes. A refined evening podcast room, ink-blue and deep teal defocused monitor, dark walnut shelving with one warm amber practical light, clean cinematic separation and a soft edge light on the bob. Bright flattering skin tones, elegant contemporary editorial photography.

Locked eye-level camera, natural 50mm perspective, straight on. Center her nose at exactly 50 percent width. A spacious seated waist-up medium shot at a desk, shoulders level, both upper arms in frame. Allow a clearly visible strip of empty background fully 11 to 13 percent of the picture height ABOVE the top of her hair. Crown around y=120 and chin near y=540 in a 1080-high frame. Her entire face is comfortably within the middle 40 percent horizontally. Both hands stay out of sight under the desk. A small, handsome matte-black podcast microphone on a short desk stand is clearly visible at far lower left, well off to the side, strictly below the shoulders. No boom arm crossing the presenter. Keep the upper right quiet and lower quarter simple for graphic overlays. Realistic shelves with a few books and a softly defocused computer monitor, all in one believable space. Soft large frontal diffusion lights eyes, cheeks, lips and teeth evenly. Natural catchlights, fine hair strands, subtle pores and fresh skin, delicate flattering makeup, true lens falloff and organic color. She is about to speak, lips gently parted in a soft smile, a narrow glimpse of natural upper teeth. Mouth completely clear. No face touching, glasses, headsets, hair across the mouth, exaggerated grin, plastic retouching, doll eyes, hard shadow, CGI, text, readable screen, logos, captions, borders or contact sheet.
```

### 3 · 浅蓝衬衫、高马尾与日光

```text
Create ONE original ultra-photorealistic horizontal 16:9 camera still for casting a female presenter of a premium English-language AI and science tutorial channel. Single person, a fictional adult East Asian woman with unmistakably East Asian features. Captivatingly beautiful in a sophisticated, natural, contemporary East Asian screen style, warm eye contact, a relaxed real human presence and clear, intelligent eyes.

A 26-year-old Chinese woman who teaches coding with an irresistible cheerful, intelligent smile. Lovely softly rounded heart-shaped face, gently full cheeks with one faint dimple, bright smiling dark brown eyes, soft straight brows and natural peach-pink lips. Silky black hair gathered into a tidy high ponytail visible behind one shoulder, with airy thin fringe skimming the forehead and very fine side wisps above the ears. Small pearl drop earrings, a finely tailored powder-blue cotton shirt with the top button open, clean folded collar. Bright, modern sunlit studio with off-white bookshelves, a soft sage-green plant, diffused pale lavender-blue display glow and cool daylight. Light, airy and friendly, a real moment of discovery shared with the viewer. Preserve generous headroom above the ponytail.

Locked eye-level camera, natural 50mm perspective, straight on. Center her nose at exactly 50 percent width. A spacious seated waist-up medium shot at a desk, shoulders level, both upper arms in frame. Allow a clearly visible strip of empty background fully 11 to 13 percent of the picture height ABOVE the top of her hair. Crown around y=120 and chin near y=540 in a 1080-high frame. Her entire face is comfortably within the middle 40 percent horizontally. Both hands stay out of sight under the desk. A small, handsome matte-black podcast microphone on a short desk stand is clearly visible at far lower left, well off to the side, strictly below the shoulders. No boom arm crossing the presenter. Keep the upper right quiet and lower quarter simple for graphic overlays. Realistic shelves with a few books and a softly defocused computer monitor, all in one believable space. Soft large frontal diffusion lights eyes, cheeks, lips and teeth evenly. Natural catchlights, fine hair strands, subtle pores and fresh skin, delicate flattering makeup, true lens falloff and organic color. She is about to speak, lips gently parted in a soft smile, a narrow glimpse of natural upper teeth. Mouth completely clear. No face touching, glasses, headsets, hair across the mouth, exaggerated grin, plastic retouching, doll eyes, hard shadow, CGI, text, readable screen, logos, captions, borders or contact sheet.
```

### 4 · 暖棕高领、低盘发与夜间书房

```text
Create ONE original ultra-photorealistic horizontal 16:9 camera still for casting a female presenter of a premium English-language AI and science tutorial channel. Single person, a fictional adult East Asian woman with unmistakably East Asian features. Captivatingly beautiful in a sophisticated, natural, contemporary East Asian screen style, warm eye contact, a relaxed real human presence and clear, intelligent eyes.

An exceptionally elegant 28-year-old Chinese woman with classic, cinematic East Asian beauty and a quietly magnetic, knowing expression. Balanced softly tapered face, expressive dark phoenix-shaped eyes, softly curved brows, prominent but graceful cheekbones, a tiny beauty mark on one cheek and refined muted-red lips. Chestnut-black hair swept into a low, softly voluminous chignon with a tortoiseshell hair clasp, relaxed off-center part, a neat curved strand at the temple and small thin gold hoop earrings. Luxurious warm cocoa-brown close-knit turtleneck. A tranquil dark wood study at dusk, blurred books and a shaded glowing lamp on the left, muted petrol-blue monitor balanced against warm bronze accents. Warm backlit hair edges with soft pearl-neutral frontal light, bright eyes and lips. Intimate cinematic portrait of a poised and thoughtful science storyteller.

Locked eye-level camera, natural 50mm perspective, straight on. Center her nose at exactly 50 percent width. A spacious seated waist-up medium shot at a desk, shoulders level, both upper arms in frame. Allow a clearly visible strip of empty background fully 11 to 13 percent of the picture height ABOVE the top of her hair. Crown around y=120 and chin near y=540 in a 1080-high frame. Her entire face is comfortably within the middle 40 percent horizontally. Both hands stay out of sight under the desk. A small, handsome matte-black podcast microphone on a short desk stand is clearly visible at far lower left, well off to the side, strictly below the shoulders. No boom arm crossing the presenter. Keep the upper right quiet and lower quarter simple for graphic overlays. Realistic shelves with a few books and a softly defocused computer monitor, all in one believable space. Soft large frontal diffusion lights eyes, cheeks, lips and teeth evenly. Natural catchlights, fine hair strands, subtle pores and fresh skin, delicate flattering makeup, true lens falloff and organic color. She is about to speak, lips gently parted in a soft smile, a narrow glimpse of natural upper teeth. Mouth completely clear. No face touching, glasses, headsets, hair across the mouth, exaggerated grin, plastic retouching, doll eyes, hard shadow, CGI, text, readable screen, logos, captions, borders or contact sheet.
```

放大到 1.08 倍时，02 和 03 的发顶余量较大。04 的构图更紧，底片需保留足够头顶空间，或将该段虚拟机位设为 1.0 倍。

## 三条连续讲解底片

在 [Google Flow](https://flow.google.com/) 新建横屏项目，选 16:9 和可用的参考图视频模式（Ingredients to Video）。把定妆照作为唯一人物素材拖入输入区。每次将下面的固定段与一段表演指令合并发送。每条都从同一张原图开始，以免下一条继承偏差。[参考图视频操作](https://support.google.com/flow/answer/16353334)

初段通过后，选中该片段，使用 Extend 加下方续拍指令，直到获得连续的 15–24 秒。若界面给出离散时长，例如 8 秒，可以先出 8 秒，再续至 16 秒或 24 秒。按成片实际时长检查，下载完整延长版。过长可在自然停顿处裁掉，口型交给后续管线。[延长片段操作](https://support.google.com/flow/answer/16935718?hl=en)

### 三段共用的固定段

```text
Use the single attached portrait as the identity and set reference. One uninterrupted 16:9 documentary studio take. Preserve this adult presenter’s face, hairline, eye spacing, teeth, jaw, outfit, earrings, chair, microphone and background exactly throughout. Locked level eye-height tripod, fixed lens, fixed manual focus and exposure. No dolly, pan, tilt, orbit, roll, rack focus, zoom, reframing, cuts or stabilization drift. Both shoulders stay forward. Eyes meet the lens. Center the head inside the middle 44 percent of the frame, keeping the crown below 11 percent from the top and the chin above the lower third. Keep the upper-right area empty and the bottom quarter free for captions. Even broad frontal key and fill, clear lip edges, visible teeth, stable skin tones and shadow direction. Subtle speaking mouth motion with a relaxed jaw, no exaggerated vowels. Keep both hands below the desk at all times. Never raise a hand, point near the face, touch the chin or cover the mouth. Hair stays tucked back. Keep the low tabletop microphone to camera left, outside the jaw silhouette. No second face or reflection, no visible words, overlays, logos, captions, music, product pitch or call to action. Begin and end with half a second of calm, lips at rest.
```

### A · 平静讲解 · `01_calm.mp4`

```text
Medium waist-up framing. Explain a familiar idea to a curious beginner. Relaxed, clear articulation, one soft blink and small pauses between phrases. Let subtle breathing move the shoulders. Keep the head nearly still and the expression attentive. Preserve the framing of the portrait.
```

### B · 热情强调 · `02_emphasis.mp4`

```text
Use the same medium framing. Give one important point a touch of enthusiasm with a small lift of the eyebrows and a friendly, restrained smile. One tiny nod, then settle. No leaning, head turn or hand gestures. The lips remain clearly separated from the background and teeth remain natural.
```

### C · 微近景 · `03_close.mp4`

```text
Start already framed about eight percent tighter than the reference, centered on the eyes. This is a separate fixed camera position. Keep that framing constant from the first frame to the last. Keep the entire hairline, chin and both shoulders visible. Speak thoughtfully as if clarifying one exception. Only eye and lip micro-movements, with natural blinks.
```

### Extend 续拍

```text
Continue directly from the last frame of this take. Preserve the person, wardrobe, camera position, lens, scale, pose, lighting, microphone and every background object. Continue explaining with the same expression and subtle mouth movements. Keep hands out of view and lips fully visible. No change of angle, no new objects, no cut, no text. End on a quiet breath with the head centered.
```

逐段检查首帧、接缝两侧、中帧和末帧。嘴唇被挡、牙齿变形、脸型改变或镜头漂移时，先检查已有素材和裁切。需要额外付费重拍时，先确认预算。主画幅 1920 × 1080 时，人脸保护区为 x 540–1380、y 120–740。微近景底片在引擎里用 1.0 倍，避免叠加推近。把底片放在 Drive 项目的 `input/host/`，按文件名顺序使用。底片现场声会丢弃。

## 概念 B-roll

每个镜头建议 6–8 秒，16:9，开头和结尾各留约半秒余量。将文件放入 `input/broll/`，送往 Notebook 转为 30 fps。文字、代码和字幕由引擎排版。以下为可直接使用的独立镜头。

### AI 常识 · 从词元到预测

```text
A clean, physical tabletop demonstration in a dark teal studio, 16:9. A short row of ivory tiles separates into groups of different lengths. A soft pulse travels along the row. Three translucent candidate tiles appear at the far end at different brightnesses. One amber tile settles into the next position. Finish with the completed row steady. A visual metaphor for choosing a next token, no literal claims about chip internals. Locked slightly elevated camera, elegant natural shadows, restrained warm edge light. Keep all motion in the upper two thirds. No letters, numbers, watermark, people, hands, advertising or subtitles.
```

### dsh · 浏览器与终端

```text
In a quiet navy studio, a single luminous request leaves a neutral central hub. It follows a fine mint line to a browser-shaped pane on the left. The left pane settles. A second pulse follows an amber line to a terminal-shaped pane with a small geometric cursor on the right. Show two alternative workspaces in sequence, never a data transfer between them. Medium-wide frontal view, precise locked camera, shallow beveled glass and clear silhouettes. Reserve an empty area under each pane for labels added in editing. Keep the lower quarter dark and clean. No generated text, real interface screenshots, brand marks, code, hands or audio.
```

在后期左侧排 `dsh web`，右侧排 `dsh tui`。按两句口播的起始词切换强调色。

### dsh · 一次性任务

```text
One continuous locked shot of a minimal acrylic message tray on a charcoal desk. A stack of slim request pieces is enclosed by a single pair of curved brackets. The pieces travel together through a translucent processor and return as one neat result card. A small activity light settles to idle. Natural optical reflections and warm rim light. Keep the action in the center above the caption area. No legible writing, no computer-generated shell commands, no endorsement, no logo, no hands and no camera drift.
```

切回程序化终端显示 `dsh headless "run the tests"`，保留英文半角引号。帮助示例分别用 `dsh --help` 与 `dsh web --help`。命令依据 [DeepSeek Harness 的启动器帮助示例](https://github.com/deepseek-ai/deepseek-harness/blob/master/apps/cli/tests/expected/launcher-help.txt)。
