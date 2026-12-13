# 深渊眨了一下眼

![粒子显影中的座头鲸和金色声弧](../../samples/posters/particle-echo.jpg)

14 秒，30 fps，共 420 帧。全屏无旁白，声源由程序合成，画面由 WebGL 2 逐帧绘制。打开 `npm --prefix template run studio`，选择 `particle-echo` 可预览带声音的示范片。

[镜头与清单](../../template/src/demos/particle-echo/Film.tsx) · [运动轨迹](../../template/src/demos/particle-echo/paths.ts) · [脚本](../../template/src/demos/particle-echo/script.json) · [声音](../../template/public/demo-audio/particle-echo.mp3) · [风格用法](STYLE.md)

| 帧号，含首尾 | 画面 | 声画关系 |
| --- | --- | --- |
| 1–90 | 镜头贴鲸背上方，胸鳍张开，脊柱带动尾片 | 先交代体量和呼吸 |
| 91–180 | 三重声弧从鲸吻推出，鱼群翻身，岩柱逐层发亮 | 不同深度的岩面依次收到回声 |
| 181–240 | 鲸收鳍，岩柱逆流靠近 | 回声停止，一根石柱保留暖光 |
| 241–330 | 急速后撤，两侧各 546 根岩柱翻成睫毛 | 金光从尖端移向睑缘 |
| 331–420 | 泪膜拉丝断裂，瞳孔先看向别处，再收缩对准鲸 | 声音抽走，尾片仍然摆动 |

## 在项目根目录复现

先按 [项目安装说明](../../README.md) 准备依赖。下面使用新的制作目录和片名，保留已有作品。演示使用五段调度，在分镜中额外登记了地貌翻转、扫视和锁定三个时刻。竖版将 `--aspect` 改为 `9:16`，也可只运行竖屏抽帧命令进行比较。

```bash
slug="abyss-$(date +%s)"
run="runs/$slug/particle-echo"
film="template/src/films/${slug}__particle-echo"
node scripts/a2v.mjs init --topic "深渊眨了一下眼" --style particle-echo --duration short --aspect 16:9 --slug "$slug" --out "$run"
cp template/src/demos/particle-echo/script.json "$run/script.json"
printf '%s\n' "export {Root, buildManifest, resolveProps} from '../../demos/particle-echo/Film';" > "$film/Film.tsx"
node scripts/a2v.mjs check-script --film "$run"
node scripts/a2v.mjs voice --film "$run"
node scripts/a2v.mjs lint --film "$run" --strict
node scripts/a2v.mjs storyboard --film "$run"
node scripts/a2v.mjs stills --film "$run" --aspect 9:16 --times 0.6,3.4,7.8,9.6,11.4,13.6
node scripts/a2v.mjs render --film "$run"
node scripts/a2v.mjs check --film "$run" --strict
```

新题材应另写脚本与镜头。示范的五段节奏会跟随时间轴重新分配，配乐内的鲸鸣与静默按原片时刻录制，改变段长后需要重新对齐音乐。命令行渲染会把清单中的四个轻拟音叠在合成声景上。Studio 预览直接播放随片声景。
