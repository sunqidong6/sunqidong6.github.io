import { LESSON_TO_BOOK_MAP } from './bookManifest';

// Keep exact section titles in step order, separate from the generated chapter manifest.
const STEP_HEADINGS: Record<string, string[]> = {
  'agent-equation': [
    '观测空间与动作空间：模型与世界的接口',
    '现代 Agent = LLM + 上下文 + 工具',
    'ReAct 循环',
    '上下文：Agent 的当前决策视野',
    '编排模式：工作流与自主',
    '两种模式的选择与混合',
  ],
  'harness-engineering': [
    '从提示工程到 Graph 工程：工程关注范围的扩展',
    '如何选择模型',
    'Harness 工程：模型之外的竞争力',
    '护栏与安全性',
    '构建有效 Agent 的核心原则',
  ],
  'kv-cache-loop': [
    '示例中的四种消息角色',
    '从 API 消息到模型 Token：Chat Template',
    'KV Cache 的原理与约束',
    'KV Cache 与 Prompt Cache：两个层级的缓存',
    '缓存作为架构约束',
    'KV Cache 友好的上下文设计',
  ],
  'context-compression': [
    '用流程组织规则',
    'Skills：领域能力的可组合单元',
    'Agent 状态栏：通过元信息增强 Agent 轨迹管理',
    '生产级的分层压缩机制',
    '提示注入：上下文安全的核心威胁',
  ],
  'user-memory': [
    '用户记忆系统',
    '记忆的层次结构',
    '用户记忆的四种存储格式',
    '隐私保护：日志脱敏',
    '记忆压缩与整理机制',
  ],
  'agentic-rag': [
    'RAG 基础：构建 Agent 的知识获取管道',
    '混合检索：合并两路结果再重排',
    '上下文感知检索：为片段补充背景',
    '智能体化 RAG：由 Agent 控制检索过程',
    '知识的组织与检索',
  ],
  'tools-and-mcp': [
    '工具的分类',
    '能力的表达形式：专用工具、通用执行器与 Skill',
    '工具生态：MCP 与 Skill Hub',
    '模型原生的主动工具发现',
    '工具设计的通用原则',
  ],
  'coding-agent': [
    '代码：通用 Agent 的元能力',
    'Coding Agent 的整体流程',
    'Coding Agent 的实现技巧',
    'Coding Agent 的安全',
    'Harness 工程在 Coding Agent 中的实践',
  ],
  'multimodal-async': [
    '异步与事件驱动：当世界主动找上门',
    '范式三 · 全双工交互模型',
    'Computer Use：GUI 自动化 Agent',
    '机器人控制的基本结构',
    '模态与触发时机的扩展',
  ],
  'agent-eval': [
    '从一条任务理解评估：τ²-bench 的 telecom 领域',
    '验证器',
    '评估指标：成功的定义',
    'Agent 的可观测性',
    '评估结果的统计显著性',
  ],
  'post-training': [
    '从预训练到 RL：四阶段全景',
    '单轮强化学习：记忆与泛化的对照',
    'RL 算法：从 16 次 rollout 到一次参数更新',
    '从单轮到多轮：任务场景与信用分配',
    '何时选择 Mid-training、SFT 与 RL',
  ],
  'evolution-multi-agent': [
    'Agent 持续进化的四种方法',
    '多 Agent 何时优于单 Agent',
    '多 Agent 协作的分类框架',
    '多 Agent 协作的失败模式',
    '本章小结',
    '多 Agent 何时优于单 Agent',
  ],
};

export function bookForStep(slug: string, number: number) {
  const chapterId = slug === 'evolution-multi-agent' && number >= 2
    ? 'chapter10'
    : LESSON_TO_BOOK_MAP[slug].chapterId;
  return {
    chapterId,
    chapterNumber: Number(chapterId.slice('chapter'.length)),
    headingQuery: STEP_HEADINGS[slug]?.[number - 1] ?? LESSON_TO_BOOK_MAP[slug].headingQuery,
  };
}
