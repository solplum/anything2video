# 风格系统说明（10 种保留风格）

所有风格共享同一套结构化分镜协议（`template/src/plan.ts`）与 9 种通用布局（`template/src/layouts/`），不再为单个主题定制场景代码。

## 文件结构

- [catalog.json](catalog.json)：唯一风格元数据清单（ID、中文名、族群、别名、默认情绪、封面路径）
- `../template/src/theme.ts`：统一 `Theme` 接口与 `InsideCardCtx` 上下文
- `../template/src/themes/*.tsx`：10 套主题实现，全部接入 `../template/src/themes/index.ts`
- `../template/public/textures/*.png`：确定性纹理（由 `scripts/gen_textures.py` 生成）

## 契约约束

1. 每套主题必须包裹 `<InsideCardCtx.Provider value={true}>` 在 `Card` 内部，保证深浅底色自适配。
2. 浅底卡片主题（如 `sand`）需声明 `palette.onCard`，供 `StepsLayout` 编号与 `QuoteLayout` 引号使用。
3. 严禁使用 `Math.random` 或 `Date.now()`；所有动态位置与抖动须从帧号 `N` 或确定性 `seed` 计算。
4. 禁止在主题中引入图片生成逻辑。
