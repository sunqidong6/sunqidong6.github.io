# 《深入理解 AI Agent》交互式架构可视化教程

基于李博杰开源著作 [《深入理解 AI Agent：设计原理与工程实践》](https://github.com/bojieli/ai-agent-book)（**Apache License 2.0**）构建的纯前端步进式交互架构教程。

本目录是「个人专题学习馆 / Engineering Atlas」的 **02 号专题**，属于对原书内容的**二次可视化改造**：把原书 12 篇正文（引言 + 第 1–10 章 + 后记）、配套实验目录、自测题与配图，重组为步进式交互课程、实验台与一页式架构速查表。

## 内容覆盖

- **6 大模块 · 12 节精讲课 · 63 个动态步骤**（步数以 `src/data/chapters/mod0*.ts` 中 `stepNumber` 实数为准），完整贯通原书第 1–10 章核心工程脉络：
  1. **Agent 基础与 Harness 工程**（Ch 1）
  2. **上下文工程与 KV Cache**（Ch 2）
  3. **记忆、知识库与混合检索**（Ch 3）
  4. **工具设计、MCP 与 Coding Agent**（Ch 4–5）
  5. **交互扩展、评估与模型后训练**（Ch 6–8）
  6. **持续进化与多 Agent 协作**（Ch 9–10）
- **一页式 10 章架构速查表（Cheatsheet）**：支持一键跳转任意交互步骤。
- **原书阅读页（Read）**：内嵌原书 12 篇 Markdown 与 114 张被正文引用的 `images/revised/` 修订配图。
- **实验台（Lab）**：142 条配套实验目录、4 组真实 KV Cache 基准指标与 6 段精选 Python 源码预览。
- **场景自测**：按章整理的 94 道参考问答题。

## 许可与署名

- 原书作者：**李博杰（Bojie Li）**；原书仓库：<https://github.com/bojieli/ai-agent-book>。
- 原书文字、题目、实验元数据与配图均由原作者以 **Apache License 2.0** 发布；官方许可证全文见本目录 [`UPSTREAM-LICENSE`](./UPSTREAM-LICENSE)。
- 本工作台的交互课程编排、自研 SVG 舞台引擎、实验台 / 速查表界面与前端代码属于二次开发成果；其中嵌入的原书正文与资产仍归原作者所有，并依 Apache-2.0 保留署名与许可声明。
- 本专题用于个人学习与公开技术交流。

## 本地运行

```bash
npm ci
npm run dev
```

类型检查与生产构建：

```bash
npm run build
```

## 重新同步原书数据（可选）

`scripts/sync-book.mjs` 从本地克隆的上游仓库重新生成 `public/book-data/` 与 `src/data/bookManifest.ts`。原书仓库路径必须通过命令行参数或 `AGENT_BOOK_SRC` 环境变量显式传入，脚本不包含任何本机绝对路径或临时目录：

```bash
git clone --depth 1 https://github.com/bojieli/ai-agent-book /path/to/ai-agent-book
node scripts/sync-book.mjs /path/to/ai-agent-book
# 或
AGENT_BOOK_SRC=/path/to/ai-agent-book node scripts/sync-book.mjs
```

同步脚本会递归复制上游 `book/images/`（包含章节实际引用的 `revised/` 修订配图子目录），避免只复制根目录原图而导致 `images/revised/...` 断图。

## 技术特点

- **极简依赖**：仅使用 `React 19`、`TypeScript`、`Vite` 与 `lucide-react`，零重型图表或动画框架。
- **4 套自研内联 SVG 舞台引擎**：2.5D 立体流图（`IsoFlowSvg`）、Token/KV Cache 切片与折线图（`TokenSlicesSvg`）、时序泳道（`SwimlaneSvg`）、树形与日志终端（`TreeSvg`）。
- **工程草图纸双主题**：浅色暖纸 / 深色浓缩咖啡双主题 + View Transitions API 圆形扩散切换。
- **键盘优先与画布交互**：支持 `←`/`→` 切步、`Space` 播放/暂停、`R` 重放、`⌘K/Ctrl+K` 全局搜索、滚轮缩放与拖拽平移。

## 致谢

- 原书与实验参考：[bojieli/ai-agent-book](https://github.com/bojieli/ai-agent-book)（Apache-2.0）
- 交互式步进架构图解设计理念受 Designed to Scale 及 Pi Visualizer 等优秀开源可视化教程启发。
