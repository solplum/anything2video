# 风格系统说明（7 个视觉世界 · 16 种独立风格）

每套风格都是一整种物理媒介，拥有独立的 `STYLE.md`（11 节规范）、`DEMO.md`（示范片拆解）、`template/src/styles/<id>/` 引擎包与 `template/src/demos/<id>/` 示范片。每部成片均由代理按稿件重新求解构图与镜头路线并现写场景代码，不再共享通用版式或换皮。

## 文件结构

- [catalog.json](catalog.json)：唯一风格元数据清单（ID、中文名、族群、别名、默认情绪、实现状态与文档/源码路径）
- [STYLE_TEMPLATE.md](STYLE_TEMPLATE.md)：11 节标准风格书模板
- `<id>/STYLE.md` 与 `<id>/DEMO.md`：各风格规范与示范片拆解
- `../template/src/core/`：确定性共享引擎（时间、相机、笔画、字幕、manifest）
- `../template/src/styles/<id>/`：各风格专属材质与独有动作原语
- `../template/src/demos/<id>/`：各风格示范片（纳入 Git 管理）
- `../template/src/films/<slug>__<style>/`：用户片与验证片（已忽略，不入库）
