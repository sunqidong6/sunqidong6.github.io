import type { QuizQuestion } from '../types/course';

export const QUIZZES: QuizQuestion[] = [
  {
    id: 'q1',
    chapterSlug: 'landscape',
    scenario: '用 /poteto-mode 干活时，你想把流程控制得更精细',
    question: '在向 /poteto-mode 发任务 Prompt 时，以下哪种写法最符合 pstack 官方指南（02-poteto-mode.md）？',
    options: [
      { id: 'A', text: '把技能顺序全部写死：“先跑 /architect，再 /arena，再 /tdd，再 /interrogate，最后 /unslop”' },
      { id: 'B', text: '写清目标、可判对错的完成标准、想看的证据形式、已知线索与硬约束（如 repro first），把技能排序交给 Playbook' },
      { id: 'C', text: '先附带一份 800 字你对 Bug 根因的猜测，再让它直接跳过复现开始修复' },
    ],
    correctId: 'B',
    explanation:
      '02-poteto-mode.md 明确指出手写技能串联是常见 Pitfall（容易打乱 Playbook 顺序或漏验证），同时建议起初别把个人根因猜测塞进 Prompt 以免锚定狭窄搜索范围。',
    sourceExcerptId: 'pstack-guide-prompt5',
  },
  {
    id: 'q2',
    chapterSlug: 'pstack-deep',
    scenario: '主会话已经挂了 /poteto-mode，但在派发后台子代理写代码后，子代理竟然弹窗问人并开了 Draft PR',
    question: '按照 pstack 的子代理委派协议，最根本的修复方式是什么？',
    options: [
      { id: 'A', text: '把整个 poteto-mode/SKILL.md 全文复制粘贴进每次子代理 Prompt' },
      { id: 'B', text: '让子代理 kickoff 首行强制写 `Read <abs-path>/worker.md before anything else.`，并使用 `subagent_type: "poteto-agent"` 与文件指针' },
      { id: 'C', text: '不断 resume 这个出错的子代理，并在对话里口头提醒它不要开 Draft PR' },
    ],
    correctId: 'B',
    explanation:
      'Slash command 规则不会自动继承到子代理。pstack 用 kickoff 首行注入 `worker.md` 锁死 PR 规范与“不向人提问”底线，并用 Fresh subagent 替代带错 resume。',
    sourceExcerptId: 'pstack-worker-md',
  },
  {
    id: 'q3',
    chapterSlug: 'matt-deep',
    scenario: '你刚和 Agent 完成了一轮深度 /grill-with-docs 拷问，当前上下文约 45k tokens，接下来要直接在这个小需求上写代码',
    question: '对照 mattpocock 的 `PHASE-BOUNDARIES.md` 五问决策树，此时第一步应该做什么？',
    options: [
      { id: 'A', text: '直接 Continue，在当前会话继续实现（保留一手推理上下文，且远低于 ~150k Smart Zone）' },
      { id: 'B', text: '立刻运行 /compact，把窗口腾干净再开始写代码' },
      { id: 'C', text: '先跑 /handoff 生成交接文档，再新开会话' },
    ],
    correctId: 'A',
    explanation:
      'Phase Boundaries 把 Continue 放在 Q1：Grilling → Implementation 高度依赖完整一手推理，除 Continue 外任何操作都会把一手源压成有损二手源；/compact 是排在第 5 位的最后兜底。',
    sourceExcerptId: 'matt-phase-boundaries',
  },
  {
    id: 'q4',
    chapterSlug: 'matt-deep',
    scenario: '你要把全仓库 400 个调用点从旧配置函数迁移到新类型签名，单改一处无法形成完整可演示功能',
    question: '按照 mattpocock 的 `to-tickets/SKILL.md`，此时该如何切分任务？',
    options: [
      { id: 'A', text: '强行切成垂直 Tracer Bullet，每张票改完都要求端到端新功能演示' },
      { id: 'B', text: '识别为 Wide Refactor 例外，采用 Expand（新旧并存）→ 按爆炸半径分批 Migrate → Contract（删旧接口）三段式保证 CI 常绿' },
      { id: 'C', text: '放进一个 10,000 行大 PR 一次性提交，减少拆票沟通成本' },
    ],
    correctId: 'B',
    explanation:
      'to-tickets 专门指出大范围机械重构是垂直切片的明确例外，必须走 Expand–Contract 并在批量迁移间保持每批 CI 变绿。',
    sourceExcerptId: 'matt-to-tickets',
  },
  {
    id: 'q5',
    chapterSlug: 'head-to-head',
    scenario: '团队的 Agent 已经第三次在某个目录里引入了被废弃的内部工具函数',
    question: '综合 pstack `/correct` 与 mattpocock `/retro`，优先级最高的处理方式是？',
    options: [
      { id: 'A', text: '在全局 AGENTS.md 顶部用加粗大写再强调两遍“NEVER import legacyUtil”' },
      { id: 'B', text: '优先从架构消除（删除旧函数或封死内部导出）；若暂不能删，加一条报错信息直接指明替代路径的 Lint/CI 规则，并验证它能拦住历史错误' },
      { id: 'C', text: '只在下一次 PR 评论里口头提醒 Agent 下次注意' },
    ],
    correctId: 'B',
    explanation:
      '两套体系完全一致：机械错误优先用架构消除或确定性 Lint/CI 拦截（报错直接指路替代品），文档规则永远排在最后，且仅留给无法机械判定的判断准则。',
    sourceExcerptId: 'pstack-correct',
  },
  {
    id: 'q6',
    chapterSlug: 'meta-skills',
    scenario: '你正在重写团队的 Code Review Skill，发现文件已经 600 行，模型经常漏看后半段关键步骤',
    question: '依据 `writing-for-agents/SKILL.md`，下列哪组改进最符合“信息层级与剪枝”原则？',
    options: [
      { id: 'A', text: '把所有细则继续留在主文件里，但在每条规则前面都加上“千万不要忘记”的禁令强调' },
      { id: 'B', text: '顶层只留主步骤与强完成条件，把按分支才用的细则藏进 Context Pointer 指向外部参考文件，用 Leading Words 压短句并删掉模型默认已做的 No-ops' },
      { id: 'C', text: '把仓库 `package.json` 的所有脚本和目录树完整复制进 Skill 顶部方便查询' },
    ],
    correctId: 'B',
    explanation:
      'writing-for-agents 指出：长文档会造成 Sprawl 稀释注意力；应通过渐进披露把分支参考推到指针后，删掉 No-ops 与易过期的环境缓存，并避免禁令（Negation）反向激活坏行为。',
    sourceExcerptId: 'matt-writing-agents',
  },
];
