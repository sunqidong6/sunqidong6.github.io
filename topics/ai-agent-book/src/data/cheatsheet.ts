import type { CheatsheetSection } from '../types/lesson';

export const CHEATSHEET_SECTIONS: CheatsheetSection[] = [
  {
    id: 'master-map',
    index: 'SECTION 01 · 全书总览',
    title: '核心公式与全书十章三幕地图',
    subtitle: 'Agent = LLM（大脑） + 上下文（眼睛） + 工具（手脚），围绕 Harness 工程层层递进',
    color: 'sage',
    links: [
      { label: 'Ch 1 交互精讲', lessonSlug: 'agent-equation', stepNumber: 2 },
      { label: 'Harness 五要素', lessonSlug: 'harness-engineering', stepNumber: 3 },
    ],
    scene: {
      kind: 'iso-flow',
      title: '《深入理解 AI Agent》10 章全景架构流',
      nodes: [
        { id: 'c1', x: 165, y: 155, label: 'Ch1 基础与 Harness', sublabel: 'ReAct / 编排 / 护栏', icon: 'loop', tone: 'green' },
        { id: 'c2', x: 480, y: 155, label: 'Ch2 上下文与缓存', sublabel: 'KV Cache / Skills / 压缩', icon: 'layers', tone: 'blue', active: true },
        { id: 'c3', x: 805, y: 155, label: 'Ch3 记忆与 RAG', sublabel: '混合检索 / Agentic RAG', icon: 'database', tone: 'violet' },
        { id: 'c4', x: 165, y: 385, label: 'Ch4–5 工具与 Coding', sublabel: 'MCP 主动发现 / 代码自修复', icon: 'terminal', tone: 'orange' },
        { id: 'c5', x: 480, y: 385, label: 'Ch6 & 10 交互与多体', sublabel: '异步 / 语音 / GUI / 多 Agent', icon: 'user', tone: 'blue' },
        { id: 'c6', x: 805, y: 385, label: 'Ch7–9 评估与进化', sublabel: 'τ²-bench / SFT&RL / 持续进化', icon: 'sparkles', tone: 'rose' },
      ],
      edges: [
        { from: 'c1', to: 'c2', packetColor: 'green', status: 'active' },
        { from: 'c2', to: 'c3', packetColor: 'blue', status: 'active' },
        { from: 'c3', to: 'c4', packetColor: 'violet', via: [[805, 270], [165, 270]] },
        { from: 'c4', to: 'c5', packetColor: 'orange', status: 'active' },
        { from: 'c5', to: 'c6', packetColor: 'rose', status: 'active' },
      ],
    },
    table: {
      headers: ['章节', '主题', '核心机制', '交互精讲入口'],
      rows: [
        ['**Ch 1**', 'AI Agent 入门', '功能公式 `LLM+上下文+工具` vs 工程实现 `Model+Harness`、Pine 账单验收、5 种 Workflow', '`agent-equation` / `harness-engineering`'],
        ['**Ch 2**', '上下文工程', 'Responses 状态接续、KV Cache 静态前缀铁律、Skills 按需加载、`dsh` 摘要+对象 ID 压缩', '`kv-cache-loop` / `context-compression`'],
        ['**Ch 3**', '用户记忆与知识库', '时效性与 Jev 类判断模型筛选记忆、日志脱敏、Dense+BM25+RRF+Rerank、Agentic RAG', '`user-memory` / `agentic-rag`'],
        ['**Ch 4–5**', '工具 & Coding Agent', '工具五分类、MCP + Code Mode 主动发现、沙盒调度隔离、区分“代码跑通”与“交付物正确”', '`tools-and-mcp` / `coding-agent`'],
        ['**Ch 6**', '交互扩展', '200ms 全双工语音时间片、前后台快慢委派、语义 VAD 与视频 AOI 唤醒、GUI & 机器人', '`multimodal-async`'],
        ['**Ch 7–8**', '评估 & 模型后训练', 'Jev 批量 Rubric、逐题配对回归、`pass^k`、Skills 蒸馏、GRPO Score Centering 与 MOPD', '`agent-eval` / `post-training`'],
        ['**Ch 9–10**', '持续进化 & 多 Agent', '四层进化归因发布回退、线程/待办/工作区协作与竞速分支（Racing Branches）', '`evolution-multi-agent`'],
      ],
    },
  },
  {
    id: 'kv-cache-rules',
    index: 'SECTION 02 · 上下文与缓存',
    title: 'KV Cache 铁律与上下文压缩红线',
    subtitle: '“左静右动，仅追加写”——保住 90%+ 缓存命中率，同时抵御长任务 Context Rot',
    color: 'blue',
    links: [
      { label: 'KV Cache 演示', lessonSlug: 'kv-cache-loop', stepNumber: 3 },
      { label: '上下文压缩演示', lessonSlug: 'context-compression', stepNumber: 4 },
    ],
    cards: [
      {
        title: '1. 冻结前缀四不原则',
        badge: 'KV CACHE',
        tone: 'green',
        points: [
          '绝不在 `System Prompt` 头部放秒级实时时间戳或随机 Request ID',
          '保持 `tools[]` 列表与 JSON 字段顺序确定不变',
          '禁止原地修改历史消息；状态提醒以尾部 Delta 追加',
          '持续观测响应中的 `usage.cached_tokens` 命中比例',
        ],
        link: { label: '查看缓存失效对比', lessonSlug: 'kv-cache-loop', stepNumber: 3 },
      },
      {
        title: '2. 渐进式披露 (Skills)',
        badge: 'LOW BLOAT',
        tone: 'blue',
        points: [
          '启动时只放 Skill 名称与一句话触发条件（极小目录）',
          '命中特定领域再按需读取完整 `SKILL.md` 到上下文尾部',
          '不修改头部 `tools[]`，天然兼容 KV Cache 前缀',
        ],
        link: { label: '查看 Skills 机制', lessonSlug: 'context-compression', stepNumber: 2 },
      },
      {
        title: '3. 压缩截断点原子铁律',
        badge: 'SAFETY',
        tone: 'orange',
        points: [
          '到达窗口 65–75% 即主动压缩，防止 Context Rot',
          '超长工具输出先落盘，上下文仅保留头尾摘要与路径',
          '逆向扫描截断点：绝不拆散 `tool_call` 与 `tool_result` 配对',
        ],
        link: { label: '查看压缩截断演示', lessonSlug: 'context-compression', stepNumber: 4 },
      },
    ],
  },
  {
    id: 'memory-rag-tools',
    index: 'SECTION 03 · 记忆、检索与工具',
    title: '混合检索管道与 MCP 工具防膨胀',
    subtitle: '消除纯向量盲区，同时让 Agent 面对 100+ 外部工具也能精准选择',
    color: 'violet',
    links: [
      { label: '混合检索管道', lessonSlug: 'agentic-rag', stepNumber: 2 },
      { label: 'MCP 主动发现', lessonSlug: 'tools-and-mcp', stepNumber: 4 },
    ],
    cards: [
      {
        title: '混合检索工业基线',
        badge: 'CH 3',
        tone: 'violet',
        points: [
          '**Dense（语义）+ BM25（精确错误码/符号）**双路召回',
          '使用 **RRF (`1/(60+rank)`)** 消除两路打分尺度差异',
          'Cross-Encoder Reranker 精排 Top-5 送入模型',
          '升级 **Agentic RAG**：允许 Agent 自主换词多轮查与读目录',
        ],
      },
      {
        title: '用户记忆治理',
        badge: 'PRIVACY',
        tone: 'rose',
        points: [
          '区分工作、情景（带时间日志）与语义（稳定偏好）三层',
          '写入前强制 **正则 + NER 双层脱敏**，截断密钥与 PII',
          '支持 `ADD / UPDATE / DELETE` 整理，消除新旧偏好矛盾',
        ],
      },
      {
        title: '工具 & MCP 瘦身',
        badge: 'CH 4–5',
        tone: 'orange',
        points: [
          '按 **感知（只读）/ 执行（改状态）/ 协作** 分层授权',
          '超 20 个工具时切 **主动工具发现 (`search_tools`)** 避免 40k Schema 膨胀',
          'Coding Agent 用 **唯一上下文锚点编辑 + 沙箱测试自修复**',
        ],
      },
    ],
  },
  {
    id: 'eval-rl-multi',
    index: 'SECTION 04 · 评估、后训练与多 Agent',
    title: '科学迭代：从评估门禁到后训练与多体协同',
    subtitle: '先用回归集建立真相标尺，再决定优化 Harness、SFT/RL 还是拆分多 Agent',
    color: 'coral',
    links: [
      { label: '评估与 pass^k', lessonSlug: 'agent-eval', stepNumber: 3 },
      { label: 'GRPO RL 流程', lessonSlug: 'post-training', stepNumber: 3 },
      { label: '多 Agent 拓扑', lessonSlug: 'evolution-multi-agent', stepNumber: 3 },
    ],
    table: {
      headers: ['工程维度', '核心原则', '关键防线 / 指标'],
      rows: [
        ['**Agent 评估 (Ch 7)**', '检验**环境最终状态** + **执行轨迹合规**，而非只看最终文本', '硬断言 + Rubric 一票否决 + `pass^k` 稳定性与置信区间'],
        ['**SFT vs RL (Ch 8)**', 'SFT 适合格式冷启动与强→弱蒸馏；RL 突破 OOD 自主纠错泛化上限', '多轮 RL 必须对 Tool Observation 设 `Loss Mask = 0`；防 Reward Hacking'],
        ['**持续进化 (Ch 9)**', '由轻到重四层：知识记忆 → 指令 Skill → 程序工具 → 模型参数', '任何自动进化产物必须先过内部回归评估门禁'],
        ['**多 Agent (Ch 10)**', '仅在需要**上下文隔离 / 并行提速 / 独立审查**时才拆分多体', '独立 Git Worktree 防写冲突 + 结构化 Brief + 全局预算上限'],
      ],
    },
  },
];
