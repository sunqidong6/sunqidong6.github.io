import type { Chapter } from '../../types/lesson';

const P = {
  green: '#cfe3b2',
  blue: '#d6e4f7',
  violet: '#e7ddf5',
  orange: '#fcdcbd',
  rose: '#f6d5d5',
} as const;

const GH = 'https://github.com/bojieli/ai-agent-book/blob/main';

export const CHAPTERS_03_04: Chapter[] = [
  // ==========================================================================
  // 模块 03 · 记忆、知识库与混合检索 (原书第 3 章)
  // ==========================================================================
  {
    id: 'mod-03',
    number: 3,
    title: '记忆、知识库与混合检索',
    bookSpan: '原书第 3 章',
    color: 'violet',
    lessons: [
      {
        id: 'lesson-05-memory',
        slug: 'user-memory',
        chapterId: 'mod-03',
        chapterNumber: 3,
        chapterTitle: '记忆、知识库与混合检索',
        bookRef: 'Ch 3 · 3.1',
        lessonIndexInChapter: 1,
        totalInChapter: 2,
        title: '用户记忆分层与日志脱敏',
        subtitle: '如何让 Agent 跨会话记住用户偏好、自动合并矛盾记忆，并守住隐私脱敏底线？',
        durationMin: 6,
        level: '核心',
        objectives: [
          { id: 'm-1', text: '区分工作记忆、情景记忆与语义记忆的存储周期与用途', completedAtStep: 2 },
          { id: 'm-2', text: '了解 KV / 自然语言笔记 / 图谱 / 可执行代码 4 种记忆存储形态', completedAtStep: 3 },
          { id: 'm-3', text: '掌握记忆合并整理（Consolidation）与日志脱敏流水线', completedAtStep: 5 },
        ],
        steps: [
          {
            stepNumber: 1,
            shortLabel: '跨会话失忆',
            badge: 'PROBLEM',
            title: '为什么换个会话就忘了用户偏好？',
            takeaway: '新会话需要主动读取已保存且适用于当前用户的记忆。',
            paragraphs: [
              '单次对话内的上下文是**短期工作记忆**，窗口一关便烟消云散。但真实个人助手或企业 Agent 需要跨周、跨月记住用户的技术栈、汇报偏好、历史决策和已否决方案。',
              '原书第 3 章（v3.0）用订票偏好变化、旅行日期与证件有效期说明用户记忆的三个核心判断：**该记什么、何时更新、取回后是否仍然适用**；除了向量召回与结构化查询，还可用 **Jev 类判断模型** 筛选当前任务真正用得上的记忆，防止过期偏好干扰决策。',
            ],
            kpis: [
              { label: '核心挑战', value: '跨会话持久化', status: 'warn' },
              { label: '评估维度 1', value: '准确提取事实', status: 'good' },
              { label: '评估维度 2', value: '精准按需召回', status: 'good' },
              { label: '评估维度 3', value: '冲突更新/遗忘', status: 'warn' },
            ],
            legend: [
              { color: P.blue, label: '短期会话窗口' },
              { color: P.violet, label: '持久化长期记忆' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '跨会话记忆断层 vs 持久化用户记忆闭环',
              nodes: [
                { id: 's1', x: 170, y: 170, label: 'Session #1 (周一)', sublabel: '“我偏爱 TypeScript 和极简回复”', icon: 'message', tone: 'blue' },
                { id: 'ext', x: 500, y: 170, label: '记忆提取与整理器', sublabel: '提炼事实 / 去重 / 解决冲突', icon: 'sparkles', tone: 'violet', active: true },
                { id: 'db', x: 500, y: 375, label: '长期用户记忆库', sublabel: 'Profile + 情景日志 + 规则', icon: 'database', tone: 'green', size: 'lg' },
                { id: 's2', x: 830, y: 270, label: 'Session #2 (周五)', sublabel: '自动按需召回相关偏好', icon: 'user', tone: 'blue', badge: '连贯体验' },
              ],
              edges: [
                { from: 's1', to: 'ext', label: '异步抽取', packetColor: 'blue', status: 'active' },
                { from: 'ext', to: 'db', label: '合并写入', packetColor: 'violet', status: 'active' },
                { from: 'db', to: 's2', label: '精准召回注入', packetColor: 'green', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 2,
            shortLabel: '记忆三层结构',
            badge: 'MECHANISM',
            title: '临时信息和长期知识该怎么分开？',
            takeaway: '当前任务放在工作记忆中，具体经历按事件保存，稳定事实才提炼为长期知识。',
            paragraphs: [
              '把所有聊天记录一股脑塞进向量库，很快就会被噪声淹没。书中将 Agent 记忆划分为三层：',
              '- **工作记忆（Working）**：当前上下文窗口，高速、容量小；\n- **情景记忆（Episodic）**：按时间记录的“某天发生了某次故障及排查过程”；\n- **语义记忆（Semantic）**：从多次事件中提炼出的稳定事实与用户画像（如“生产库禁止无索引全表扫描”）。',
            ],
            kpis: [
              { label: '工作记忆', value: '当前 Context', status: 'good' },
              { label: '情景记忆', value: '带时间戳事件日志', status: 'neutral' },
              { label: '语义记忆', value: '抽象事实与偏好', status: 'good' },
              { label: '整理方向', value: '情景 → 提炼语义', status: 'good' },
            ],
            legend: [
              { color: P.blue, label: '短期工作区' },
              { color: P.orange, label: '情景事件层' },
              { color: P.violet, label: '语义知识层' },
            ],
            scene: {
              kind: 'tree',
              title: '认知分层记忆树与底层落盘记录对照',
              nodes: [
                { id: 'r', tag: 'MEMORY', x: 300, y: 80, kind: 'root', label: '用户记忆总控', sublabel: 'uid: dev_01', status: 'active' },
                { id: 'w', tag: 'WORKING', x: 120, y: 215, parentId: 'r', kind: 'user', label: '工作记忆', sublabel: '当前任务上下文', status: 'active' },
                { id: 'e', tag: 'EPISODIC', x: 305, y: 215, parentId: 'r', kind: 'tool', label: '情景记忆', sublabel: '历史任务轨迹', status: 'active' },
                { id: 's', tag: 'SEMANTIC', x: 490, y: 215, parentId: 'r', kind: 'memory', label: '语义记忆', sublabel: '稳定偏好/事实', status: 'highlight', badge: '高复用' },
                { id: 'e1', tag: 'LOG', x: 240, y: 375, parentId: 'e', kind: 'tool', label: '11-18 线上排障', sublabel: '定位缓存穿透', status: 'compacted' },
                { id: 's1', tag: 'FACT', x: 470, y: 375, parentId: 's', kind: 'summary', label: '工程偏好沉淀', sublabel: '偏好 pytest + 强类型', status: 'new' },
              ],
              edges: [
                { from: 'e1', to: 's1', kind: 'summary_link', label: '夜间整理提炼', animated: true },
              ],
              terminal: {
                title: 'memory_store.jsonl (分层持久化)',
                lines: [
                  { id: '1', text: '{"tier":"semantic","key":"lang","val":"Python/TS"}' },
                  { id: '2', text: '{"tier":"semantic","key":"style","val":"concise"}' },
                  { id: '3', text: '{"tier":"episodic","date":"2026-11-18",', muted: true },
                  { id: '4', text: '  "event":"fixed kv-cache timestamp bug"}', muted: true },
                  { id: '5', text: '# Consolidation 合并冲突偏好:', highlight: true },
                  { id: '6', text: 'DELETE old("prefers_verbose") -> superseded', highlight: true },
                  { id: '7', text: 'UPSERT new("prefers_concise", conf=0.94)', highlight: true },
                ],
              },
            },
          },
          {
            stepNumber: 3,
            shortLabel: '四种存储形态',
            badge: 'SOLUTION',
            title: '记忆该用文字、结构化数据还是代码保存？',
            takeaway: '按使用方式选择表示形式，让下一次读取、更新或执行都能受到检查。',
            paragraphs: [
              '原书对比了四种主流记忆表示：**① 结构化 KV/Profile**（查偏好最快）、**② Markdown/自然语言笔记**（可读可编辑，适合文件系统范式）、**③ 实体关系图谱**（擅长多跳推理）、**④ 可执行代码**（把验证过的流程固化成脚本函数，零误差复现）。',
              '实践表明，**混合表示**效果最好：用户基础档案用结构化字段，经验教训用 Markdown 笔记，反复执行的数据转换规则直接沉淀成代码。',
            ],
            kpis: [
              { label: 'KV / Profile', value: '低延迟精确读', status: 'good' },
              { label: 'Markdown 笔记', value: '人机皆可读改', status: 'good' },
              { label: '知识图谱', value: '多跳关系推理', status: 'neutral' },
              { label: '可执行代码', value: '100% 确定复用', status: 'good' },
            ],
            legend: [
              { color: P.blue, label: '声明式记忆' },
              { color: P.green, label: '过程式/可执行记忆' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '四种记忆存储形态的能力对比与适用场景',
              nodes: [
                { id: 'src', x: 145, y: 270, label: '提炼出的记忆单元', sublabel: '按形态路由入库', icon: 'sparkles', tone: 'neutral' },
                { id: 'kv', x: 520, y: 105, label: '1. 结构化 KV / 画像', sublabel: '语言、时区、角色权限', icon: 'database', tone: 'blue', size: 'lg' },
                { id: 'md', x: 520, y: 215, label: '2. Markdown 笔记', sublabel: '项目背景、会议结论（可手动改）', icon: 'file', tone: 'violet', size: 'lg' },
                { id: 'kg', x: 520, y: 325, label: '3. 实体关系图谱', sublabel: '服务依赖、组织架构多跳关系', icon: 'git-branch', tone: 'orange', size: 'lg' },
                { id: 'py', x: 520, y: 465, label: '4. 可执行代码/Skill', sublabel: '固化高频校验与处理脚本', icon: 'code', tone: 'green', size: 'lg', active: true, badge: '进阶形态' },
              ],
              edges: [
                { from: 'src', to: 'kv', packetColor: 'blue' },
                { from: 'src', to: 'md', packetColor: 'violet' },
                { from: 'src', to: 'kg', packetColor: 'orange' },
                { from: 'src', to: 'py', label: '高频确定性流程', packetColor: 'green', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 4,
            shortLabel: '整理与日志脱敏',
            badge: 'SOLUTION',
            title: '新记忆与旧记录冲突时怎么办？',
            takeaway: '先排除敏感信息和重复项，再依据来源、时间与适用范围决定是否更新。',
            paragraphs: [
              '用户上周说“我在北京出差”，这周说“我已经回上海了”。如果只追加不整理，两条矛盾记忆会同时被召回让模型错乱。成熟的记忆系统（如 Mem0/Memobase 范式）会在写入时执行 `ADD / UPDATE / DELETE / NOOP` 决策。',
              '同时，原书 `chapter3/log-sanitization` 强调：写入持久记忆或训练日志前，必须经过**正则 + NER 双层脱敏**，剔除 API Key、手机号、身份证与敏感凭证。',
            ],
            sourceDrawer: {
              title: '记忆写入前脱敏与冲突更新（实验 3-3）',
              filePath: 'chapter3/log-sanitization',
              githubUrl: `${GH}/chapter3/log-sanitization`,
              language: 'py',
              code: `PII_PATTERNS = [
    (r"sk-[A-Za-z0-9]{20,}", "[REDACTED_API_KEY]"),
    (r"\\b1[3-9]\\d{9}\\b", "[REDACTED_PHONE]"),
    (r"[\\w.-]+@[\\w.-]+\\.\\w+", "[REDACTED_EMAIL]"),
]

def sanitize_before_store(text: str) -> str:
    for pattern, repl in PII_PATTERNS:
        text = re.sub(pattern, repl, text)
    return ner_redact_entities(text)   # 二阶段实体识别兜底`,
              caption: '对应原书第 3 章隐私保护与 chapter3/log-sanitization 配套实验。',
            },
            kpis: [
              { label: '写入操作', value: 'ADD/UPD/DEL/NOOP', status: 'good' },
              { label: '脱敏关卡', value: '正则 + NER 双层', status: 'good' },
              { label: '密钥泄漏风险', value: '入库前截断', status: 'good' },
              { label: '配套实验', value: 'log-sanitization', status: 'neutral' },
            ],
            legend: [
              { color: P.rose, label: '敏感 PII 清洗层' },
              { color: P.green, label: '冲突合并入库' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '记忆入库安全管道：脱敏清洗 → 相似度检索 → 冲突决策',
              nodes: [
                { id: 'raw', x: 130, y: 270, label: '原始对话轨迹', sublabel: '含潜在密钥/手机号', icon: 'message', tone: 'orange', size: 'sm' },
                { id: 'pii', x: 355, y: 270, label: '日志脱敏网关', sublabel: '正则 + NER 替换占位符', icon: 'shield', tone: 'rose', active: true, badge: '必经关口' },
                { id: 'cmp', x: 610, y: 270, label: '冲突检测器', sublabel: '比对已有相似记忆', icon: 'scale', tone: 'violet' },
                { id: 'db', x: 860, y: 270, label: '更新记忆库', sublabel: 'ADD / UPDATE / DELETE', icon: 'database', tone: 'green' },
              ],
              edges: [
                { from: 'raw', to: 'pii', packetColor: 'orange', status: 'active' },
                { from: 'pii', to: 'cmp', label: '脱敏文本', packetColor: 'rose', status: 'active' },
                { from: 'cmp', to: 'db', label: '原子变更', packetColor: 'green', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 5,
            shortLabel: '记忆决策表',
            badge: 'RECAP',
            title: '如何判断一条记忆值得长期保留？',
            takeaway: '只有未来还能用、来源可信且允许保存的信息才适合跨会话复用。',
            paragraphs: [
              '用户记忆不是越重越好：个人/开发工具优先用可审查的 Markdown + 轻量索引；多用户 SaaS 才需要引入独立记忆抽取与冲突整理服务。',
            ],
            recapTable: [
              {
                question: '新旧偏好矛盾导致回答前后不一',
                decision: '引入记忆整理（UPDATE / DELETE 覆盖旧事实）',
                because: '只增不改会让语义相似的新旧记录同时进入召回 Top-K',
              },
              {
                question: '用户担心对话隐私和密钥被持久化',
                decision: '入库前强制双层脱敏 + 提供可读/可删的记忆面板',
                because: '透明可控与硬脱敏是记忆系统的信任基石',
              },
            ],
            kpis: [
              { label: '核心分层', value: '工作/情景/语义', status: 'good' },
              { label: '隐私底线', value: '落盘前脱敏', status: 'good' },
              { label: '参考实现', value: 'mem0 / memobase', status: 'neutral' },
              { label: '下一课', value: '混合检索与 Agentic RAG', status: 'neutral' },
            ],
            legend: [{ color: P.violet, label: '记忆治理闭环' }],
            scene: {
              kind: 'iso-flow',
              title: '用户记忆全生命周期闭环',
              nodes: [
                { id: 'a', x: 200, y: 265, label: '脱敏抽取', sublabel: '去噪去隐私', icon: 'shield', tone: 'rose' },
                { id: 'b', x: 430, y: 265, label: '冲突整理', sublabel: '合并过时事实', icon: 'layers', tone: 'violet', active: true },
                { id: 'c', x: 660, y: 265, label: '按需召回', sublabel: '低噪声注入', icon: 'search', tone: 'blue' },
                { id: 'd', x: 870, y: 265, label: '反馈校正', sublabel: '用户可审查编辑', icon: 'check', tone: 'green', size: 'sm' },
              ],
              edges: [
                { from: 'a', to: 'b', packetColor: 'rose', status: 'active' },
                { from: 'b', to: 'c', packetColor: 'violet', status: 'active' },
                { from: 'c', to: 'd', packetColor: 'blue', status: 'active' },
                { from: 'd', to: 'b', label: '人工修正', packetColor: 'green', curved: true },
              ],
            },
          },
        ],
      },

      // ----------------------------------------------------------------------
      // LESSON 6: 混合检索与 Agentic RAG 演进
      // ----------------------------------------------------------------------
      {
        id: 'lesson-06-rag',
        slug: 'agentic-rag',
        chapterId: 'mod-03',
        chapterNumber: 3,
        chapterTitle: '记忆、知识库与混合检索',
        bookRef: 'Ch 3 · 3.2–3.3',
        lessonIndexInChapter: 2,
        totalInChapter: 2,
        title: '混合检索与 Agentic RAG 演进',
        subtitle: '为什么单一向量搜索总漏掉关键报错码？拆解 Dense+BM25+RRF、上下文分块与 Agentic RAG',
        durationMin: 6,
        level: '核心',
        objectives: [
          { id: 'r-1', text: '解释稠密向量检索的盲区（专有名词、错误码、精确型号）', completedAtStep: 1 },
          { id: 'r-2', text: '掌握 Dense + Sparse (BM25) + RRF 融合 + Reranker 工业级管道', completedAtStep: 2 },
          { id: 'r-3', text: '理解从“静态单次 RAG”到“Agentic RAG 自主多步检索”的范式升级', completedAtStep: 4 },
        ],
        steps: [
          {
            stepNumber: 1,
            shortLabel: '纯向量盲区',
            badge: 'PROBLEM',
            title: '为什么语义搜索容易漏掉精确错误码？',
            takeaway: '向量偏重语义相似度，关键词检索更适合匹配必须逐字一致的标识符。',
            paragraphs: [
              '稠密向量（Dense Embedding）擅长理解同义改写（“怎么退货”匹配“退款政策”），但对**精确标识符（错误码 `ERR_40912`、函数名 `convertToLlm`、产品型号）**往往表现糟糕——因为这些词在语义空间里缺乏泛化邻域。',
              '反之，稀疏关键词检索（BM25）能一击命中字面精确词，却听不懂口语化的同义表达。两者天生互补。',
            ],
            kpis: [
              { label: 'Dense 强项', value: '语义与同义表达', status: 'good' },
              { label: 'Dense 盲区', value: '报错码/专有名词', status: 'bad' },
              { label: 'Sparse (BM25)', value: '字面精确匹配', status: 'good' },
              { label: '最佳方案', value: '双路混合召回', status: 'good' },
            ],
            legend: [
              { color: P.blue, label: '稠密语义路' },
              { color: P.orange, label: '稀疏词法路 (BM25)' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '语义检索 vs 词法检索的互补边界',
              nodes: [
                { id: 'q', x: 150, y: 270, label: '用户查询', sublabel: '“ERR_40912 退款失败咋办”', icon: 'search', tone: 'neutral', size: 'lg' },
                { id: 'd', x: 500, y: 150, label: 'Dense 向量检索', sublabel: '命中“退款失败流程”，漏掉报错码', icon: 'brain', tone: 'blue', size: 'lg', meter: { value: 62, label: '精确召回', status: 'warn' } },
                { id: 's', x: 500, y: 390, label: 'Sparse BM25 检索', sublabel: '精准锁死 ERR_40912 所在段落', icon: 'file', tone: 'orange', size: 'lg', meter: { value: 94, label: '精确命中', status: 'good' } },
                { id: 'out', x: 845, y: 270, label: '双路互补候选集', sublabel: '语义 + 字面零盲区', icon: 'check', tone: 'green', active: true },
              ],
              edges: [
                { from: 'q', to: 'd', label: '语义向量', packetColor: 'blue', status: 'active' },
                { from: 'q', to: 's', label: '倒排分词', packetColor: 'orange', status: 'active' },
                { from: 'd', to: 'out', packetColor: 'blue' },
                { from: 's', to: 'out', packetColor: 'orange' },
              ],
            },
          },
          {
            stepNumber: 2,
            shortLabel: '混合检索管道',
            badge: 'SOLUTION',
            title: '怎样从两份检索结果中挑出最相关的文档？',
            takeaway: '先用 RRF 合并关键词和向量排名，再对候选文档精排，选出前五条。',
            paragraphs: [
              '两路召回的分数尺度完全不同（余弦相似度 0–1 vs BM25 无上限得分），直接相加会失真。工程上使用 **RRF（Reciprocal Rank Fusion，倒数排名融合）**：只看文档在各路中的排名 `1 / (k + rank)`，稳健地合并候选集。',
              '合并后的 Top-50 再交给 **Cross-Encoder Reranker** 做逐对深度语义交互打分，精选出 Top-5 高信噪比片段送入 LLM。',
            ],
            sourceDrawer: {
              title: 'RRF 倒数排名融合（实验 3-6）',
              filePath: 'chapter3/retrieval-pipeline/fusion.py',
              githubUrl: `${GH}/chapter3/retrieval-pipeline/fusion.py`,
              language: 'py',
              code: `def reciprocal_rank_fusion(
    ranked_lists: list[list[str]], k: int = 60
) -> list[tuple[str, float]]:
    scores: dict[str, float] = {}
    for docs in ranked_lists:
        for rank, doc_id in enumerate(docs, start=1):
            scores[doc_id] = scores.get(doc_id, 0.0) + 1.0 / (k + rank)
    return sorted(scores.items(), key=lambda x: x[1], reverse=True)`,
              caption: '对应 chapter3/retrieval-pipeline/fusion.py 混合检索融合算法。',
            },
            kpis: [
              { label: '第一阶段', value: '双路宽召回 Top-50', status: 'good' },
              { label: '融合公式', value: 'RRF 1/(60+rank)', status: 'good' },
              { label: '第二阶段', value: 'Cross-Encoder 精排', status: 'good' },
              { label: '最终送入', value: 'Top-5 高信噪比', status: 'good' },
            ],
            legend: [
              { color: P.blue, label: '粗排召回' },
              { color: P.violet, label: 'RRF 融合' },
              { color: P.green, label: '精排送入 LLM' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '混合检索四段式流水线（召回 → 融合 → 精排 → 生成）',
              nodes: [
                { id: 'q', x: 105, y: 270, label: 'Query', sublabel: '检索请求', icon: 'search', tone: 'neutral', size: 'sm' },
                { id: 'd', x: 300, y: 175, label: 'Dense 向量库', sublabel: 'Top-30', icon: 'database', tone: 'blue', size: 'sm' },
                { id: 's', x: 300, y: 365, label: 'BM25 检索', sublabel: 'Top-30', icon: 'file', tone: 'orange', size: 'sm' },
                { id: 'rrf', x: 525, y: 270, label: 'RRF 排名融合', sublabel: '消除分数尺度差', icon: 'layers', tone: 'violet', active: true },
                { id: 'rr', x: 745, y: 270, label: '精排', sublabel: '交叉编码器', icon: 'scale', tone: 'green' },
                { id: 'llm', x: 925, y: 270, label: 'LLM', sublabel: '精准作答', icon: 'brain', tone: 'dark', size: 'sm' },
              ],
              edges: [
                { from: 'q', to: 'd', packetColor: 'blue', status: 'active' },
                { from: 'q', to: 's', packetColor: 'orange', status: 'active' },
                { from: 'd', to: 'rrf', packetColor: 'blue', status: 'active' },
                { from: 's', to: 'rrf', packetColor: 'orange', status: 'active' },
                { from: 'rrf', to: 'rr', label: 'Top-50', packetColor: 'violet', status: 'active' },
                { from: 'rr', to: 'llm', label: 'Top-5', packetColor: 'green', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 3,
            shortLabel: '上下文感知分块',
            badge: 'MECHANISM',
            title: '切分文档后如何保留段落的主语？',
            takeaway: '给片段补上简短的文档背景，让检索器能识别它描述的对象。',
            paragraphs: [
              '传统固定长度切块（Chunking）常常把一段文字切得没头没尾——比如切片里写着“本季度同比上涨 18%”，却丢失了它属于**哪家公司、哪一年、哪个业务线**。',
              '原书第 3 章介绍了 **上下文感知检索（Contextual Retrieval）**：入库建索引前，先用轻量模型结合整篇文档给每个 Chunk 补写 1–2 句背景前缀，再同时建 Dense 与 BM25 索引，大幅降低检索错配率。',
            ],
            kpis: [
              { label: '传统分块痛点', value: '丢主语/丢年份', status: 'bad' },
              { label: '改进手段', value: '入库前补背景前缀', status: 'good' },
              { label: '额外成本', value: '一次性离线预处理', status: 'good' },
              { label: '配套实验', value: 'contextual-retrieval', status: 'neutral' },
            ],
            legend: [
              { color: P.rose, label: '孤立无上下文切片' },
              { color: P.green, label: '补全背景后的增强切片' },
            ],
            scene: {
              kind: 'token-slices',
              title: 'Chunk 入库改造：补全 40 Token 背景前缀让孤立片段重获可检索性',
              tracks: [
                {
                  id: 'raw-c',
                  title: '传统切块（缺失文档主语与章节定位）',
                  subtitle: '搜“ACME 2025 Q3 营收”完全匹配不到',
                  totalBudget: 600,
                  usedTokens: 280,
                  segments: [
                    { id: 'rc1', label: '“该业务线本季度营收同比增长 18%，毛利率维持在 42%…”', tokens: 280, tone: 'rose' },
                  ],
                },
                {
                  id: 'ctx-c',
                  title: 'Contextual Chunk（离线补全背景前缀）',
                  subtitle: '同时大幅提升 Dense 语义与 BM25 关键词召回',
                  totalBudget: 600,
                  usedTokens: 350,
                  cacheHitEnd: 70,
                  segments: [
                    { id: 'cc1', label: '上下文前缀: ACME 2025 Q3 云业务财报', tokens: 130, tone: 'green', cached: true },
                    { id: 'cc2', label: '原始 Chunk 正文（同比增长 18%…）', tokens: 220, tone: 'blue' },
                  ],
                },
              ],
            },
          },
          {
            stepNumber: 4,
            shortLabel: 'Agentic RAG',
            badge: 'SOLUTION',
            title: '什么时候需要让 Agent 自己决定怎么查？',
            takeaway: '问题需要多轮补证时，模型可以根据已有结果改写查询或更换检索工具。',
            paragraphs: [
              '传统 RAG 像一条死板传送带：不管问题需不需要查库、查得准不准，都在提问前硬塞 5 段文字给模型。',
              '**Agentic RAG** 把检索能力封装成工具（`search_docs`、`grep_code`、`read_section`、`query_sql`）：Agent 先看目录或试搜一轮，**发现信息不足就换关键词二次检索、或顺着文件目录直接精读原文**，真正像人类研究员一样查资料。',
            ],
            callout: {
              kind: 'idea',
              title: '文件系统范式崛起',
              text: '当知识库按清晰的目录树与 Markdown 组织时，Agent 直接用 `ls / grep / read` 往往比黑盒向量检索更精准、更可解释。',
            },
            kpis: [
              { label: '检索时机', value: 'Agent 按需自主调用', status: 'good' },
              { label: '查询纠偏', value: '查不到自动换词重搜', status: 'good' },
              { label: '多源工具', value: '向量+全文+目录精读', status: 'good' },
              { label: '配套实验', value: 'chapter3/agentic-rag', status: 'neutral' },
            ],
            legend: [
              { color: P.green, label: 'Agent 自主检索闭环' },
              { color: P.violet, label: '多形态知识源' },
            ],
            scene: {
              kind: 'iso-flow',
              title: 'Agentic RAG：把检索引擎降级为 Agent 按需调度的工具集',
              nodes: [
                { id: 'ag', x: 240, y: 270, label: 'Agent 推理主循环', sublabel: '判断信息缺口 → 改写查询', icon: 'brain', tone: 'green', size: 'lg', active: true },
                { id: 't1', x: 635, y: 120, label: 'hybrid_search()', sublabel: '语义 + BM25 模糊定位', icon: 'search', tone: 'blue', size: 'md' },
                { id: 't2', x: 635, y: 270, label: 'browse_tree() / read()', sublabel: '文件系统目录导航与精读', icon: 'file', tone: 'violet', size: 'md' },
                { id: 't3', x: 635, y: 420, label: 'query_structured()', sublabel: 'SQL / 知识图谱精确聚合', icon: 'database', tone: 'orange', size: 'md' },
                { id: 'ans', x: 910, y: 270, label: '证据充分', sublabel: '带引用输出', icon: 'check', tone: 'green', size: 'sm' },
              ],
              edges: [
                { from: 'ag', to: 't1', label: '粗定位', packetColor: 'blue', status: 'active' },
                { from: 'ag', to: 't2', label: '精读上下文', packetColor: 'violet', status: 'active' },
                { from: 'ag', to: 't3', label: '精确统计', packetColor: 'orange' },
                { from: 't1', to: 'ag', label: '缺细节继续查', packetColor: 'blue', curved: true },
                { from: 't2', to: 'ans', packetColor: 'green', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 5,
            shortLabel: '检索决策表',
            badge: 'RECAP',
            title: '怎样判断该改检索流程的哪一环？',
            takeaway: '先看正确证据有没有入选候选集，再检查排序和生成阶段有没有用好它。',
            paragraphs: [
              '第 3 章的核心洞见是：**不要迷信单一向量库**。结合业务数据形态，合理搭配结构化目录、混合检索和 Agent 自主查询工具。',
            ],
            recapTable: [
              {
                question: '知识库包含大量代码、API 参数、错误码',
                decision: '必须开 BM25 混合检索或直接给 `grep + read` 工具',
                because: '纯 Dense 向量对精确标识符召回率低',
              },
              {
                question: '问答常跨多篇文档拼凑证据',
                decision: '升级为 Agentic RAG（支持多轮改写查询与目录翻阅）',
                because: '单次 Top-K 召回很难一次覆盖多跳推理所需全部片段',
              },
              {
                question: '切片孤立导致误召回',
                decision: '启用 Contextual Retrieval 离线补全背景前缀',
                because: '保留文档标题、时间与主体后，粗排与精排精度同步跃升',
              },
            ],
            kpis: [
              { label: '工业基线', value: 'Dense+BM25+RRF+Rerank', status: 'good' },
              { label: '前沿演进', value: 'Agentic RAG', status: 'good' },
              { label: '本模块进度', value: 'Ch 3 完成', status: 'good' },
              { label: '下一章', value: '工具设计与 MCP', status: 'neutral' },
            ],
            legend: [{ color: P.violet, label: '知识获取管道' }],
            scene: {
              kind: 'iso-flow',
              title: 'RAG 演进路线图',
              nodes: [
                { id: 'v1', x: 185, y: 265, label: 'Naive RAG', sublabel: '固定切块 + 单向量', icon: 'file', tone: 'neutral', dimmed: true },
                { id: 'v2', x: 500, y: 265, label: 'Hybrid + Rerank', sublabel: 'RRF 融合 + 上下文前缀', icon: 'layers', tone: 'blue' },
                { id: 'v3', x: 815, y: 265, label: 'Agentic RAG', sublabel: '自主多轮工具化检索', icon: 'loop', tone: 'green', active: true },
              ],
              edges: [
                { from: 'v1', to: 'v2', label: '补齐召回精度', packetColor: 'blue', status: 'active' },
                { from: 'v2', to: 'v3', label: '赋予自主探索权', packetColor: 'green', status: 'active' },
              ],
            },
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // 模块 04 · 工具设计、MCP 与 Coding Agent (原书第 4–5 章)
  // ==========================================================================
  {
    id: 'mod-04',
    number: 4,
    title: '工具设计、MCP 与 Coding Agent',
    bookSpan: '原书第 4–5 章',
    color: 'amber',
    lessons: [
      {
        id: 'lesson-07-tools',
        slug: 'tools-and-mcp',
        chapterId: 'mod-04',
        chapterNumber: 4,
        chapterTitle: '工具设计、MCP 与 Coding Agent',
        bookRef: 'Ch 4 · 4.1–4.7',
        lessonIndexInChapter: 1,
        totalInChapter: 2,
        title: '工具分类、MCP 与主动工具发现',
        subtitle: '当系统接入 100+ MCP 工具时如何不把上下文撑爆？拆解三类工具、描述艺术与按需发现',
        durationMin: 6,
        level: '核心',
        objectives: [
          { id: 't-1', text: '按感知、执行、协作三大维度梳理 Agent 工具体系', completedAtStep: 1 },
          { id: 't-2', text: '权衡专用工具、通用执行器与 Skill 三种能力表达形式', completedAtStep: 2 },
          { id: 't-3', text: '掌握层次化组织与主动工具发现，破解 MCP 工具 Schema 膨胀难题', completedAtStep: 4 },
        ],
        steps: [
          {
            stepNumber: 1,
            shortLabel: '工具三大分类',
            badge: 'MECHANISM',
            title: '工具能为 Agent 提供哪些能力？',
            takeaway: '感知工具读取事实，执行工具改变状态，协作工具把任务或信息交给他人。',
            paragraphs: [
              '第 4 章（v3.0）把 Agent 工具细分为五类：**① 感知工具（只读）**、**② 执行工具（改状态，需强校验与独立审查）**、**③ 协作工具**、**④ 用户沟通工具**与**⑤ 事件触发工具**。',
              '明确分类的最大价值是**分层定权与成本隔离**：只读感知工具可并发放行；高副作用执行工具与后台任务必须受沙盒与调度配额约束（v3.0 特别警示了“复制工作区写满 3 TB 磁盘”“后台任务占满百核服务器”等真实工程坑）。',
            ],
            kpis: [
              { label: '感知工具', value: '只读 · 可安全并发', status: 'good' },
              { label: '执行工具', value: '有副作用 · 强校验', status: 'warn' },
              { label: '协作工具', value: '人机/多体协同', status: 'good' },
              { label: '设计要点', value: '描述清晰 + 保真报错', status: 'good' },
            ],
            legend: [
              { color: P.blue, label: '感知类（无副作用）' },
              { color: P.orange, label: '执行类（改状态）' },
              { color: P.violet, label: '协作类（通信委派）' },
            ],
            scene: {
              kind: 'iso-flow',
              title: 'Agent 工具体系三大类别与权限边界',
              nodes: [
                { id: 'ag', x: 165, y: 270, label: 'Agent 核心', sublabel: '统一 Tool Router', icon: 'cpu', tone: 'green', active: true },
                { id: 'p', x: 525, y: 125, label: '1. 感知工具 (Read-Only)', sublabel: 'Search / Read / OCR / 视觉解析', icon: 'eye', tone: 'blue', size: 'lg', badge: '默认放行' },
                { id: 'e', x: 525, y: 270, label: '2. 执行工具 (State-Mutating)', sublabel: 'Write / Bash / API / 支付修改', icon: 'wrench', tone: 'orange', size: 'lg', badge: '校验+审批' },
                { id: 'c', x: 525, y: 415, label: '3. 协作工具 (Collaboration)', sublabel: 'AskHuman / DelegateSubagent', icon: 'user', tone: 'violet', size: 'lg', badge: '断点交互' },
                { id: 'v', x: 865, y: 270, label: '独立校验与沙箱', sublabel: '返回可操作错误信息', icon: 'shield', tone: 'rose', size: 'sm' },
              ],
              edges: [
                { from: 'ag', to: 'p', packetColor: 'blue', status: 'active' },
                { from: 'ag', to: 'e', packetColor: 'orange', status: 'active' },
                { from: 'ag', to: 'c', packetColor: 'violet', status: 'active' },
                { from: 'e', to: 'v', label: '强制护栏', packetColor: 'rose', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 2,
            shortLabel: '工具表达光谱',
            badge: 'INSIGHT',
            title: '应该把能力做成工具还是 Skill？',
            takeaway: '固定动作适合专用工具，多步操作经验适合 Skill，开放计算需要受限的执行环境。',
            paragraphs: [
              '给模型暴露同一个能力有三种方式：**专用工具**（如 `create_jira_issue`，强 Schema 校验、易审计但数量易爆炸）、**通用执行器**（如 `bash` / `python`，极简灵活但依赖沙箱隔离）、**Skill**（用自然语言 SOP 教模型调用已有 CLI/脚本）。',
              '优秀实践往往做“薄工具 + 厚 Skill”：高频高危动作封装为强类型专用工具，长尾组合任务交给通用执行器 + Skill 手册。',
            ],
            kpis: [
              { label: '专用工具', value: '强校验 · 适合高危', status: 'good' },
              { label: '通用执行器', value: '强组合 · 需强沙箱', status: 'warn' },
              { label: 'Skill 手册', value: '零代码扩展长尾', status: 'good' },
              { label: '参数保真', value: '避免有损摘要丢参', status: 'warn' },
            ],
            legend: [
              { color: P.blue, label: '结构化强约束' },
              { color: P.green, label: '高灵活通用组合' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '三种能力表达形式的适用区间',
              nodes: [
                { id: 'spec', x: 200, y: 265, label: '专用工具', sublabel: '严格 JSON Schema / 易审批', icon: 'shield', tone: 'blue', size: 'lg', meter: { value: 95, label: '可控性', status: 'good' } },
                { id: 'skill', x: 500, y: 265, label: 'Skill + CLI 组合', sublabel: '按需加载 SOP 驱动脚本', icon: 'file', tone: 'violet', size: 'lg', active: true, meter: { value: 86, label: '平衡度', status: 'good' } },
                { id: 'gen', x: 800, y: 265, label: '通用执行器', sublabel: 'Bash / Python 沙箱任意组合', icon: 'terminal', tone: 'green', size: 'lg', meter: { value: 96, label: '上限灵度', status: 'good' } },
              ],
              edges: [
                { from: 'spec', to: 'skill', label: '长尾扩展', packetColor: 'violet', status: 'active' },
                { from: 'skill', to: 'gen', label: '开放编程', packetColor: 'green', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 3,
            shortLabel: 'MCP 膨胀危机',
            badge: 'PROBLEM',
            title: '接入 MCP 后为什么还要筛选工具？',
            takeaway: '协议统一了调用方式，但每项工具定义仍会占用上下文并增加选择难度。',
            paragraphs: [
              'MCP（Model Context Protocol）像 AI 世界的 USB-C，让工具一次开发、到处接入。但当一个 Agent 同时挂载浏览器、数据库、日历、Slack、GitHub 多个 MCP Server 时，**启动首轮就会灌入 80–150 个工具 Schema，吃掉 25k–50k Token！**',
              '更糟的是，名字相近的工具越多，模型选错工具的概率越高（工具选择退化），同时还浪费海量首轮输入费用。',
            ],
            kpis: [
              { label: '全量挂载 MCP', value: '100+ 工具定义', status: 'bad' },
              { label: '首轮 Schema 开销', value: '30k–50k tok', status: 'bad' },
              { label: '选错工具概率', value: '随数量显著上升', status: 'bad' },
              { label: '解决方向', value: '主动按需发现', status: 'good' },
            ],
            legend: [
              { color: P.rose, label: '未用到却常驻的工具 Schema' },
              { color: P.green, label: '按需发现后的精简上下文' },
            ],
            scene: {
              kind: 'token-slices',
              title: 'MCP 全量预载 vs 主动工具发现（Active Tool Discovery）首轮对比',
              tracks: [
                {
                  id: 'mcp-all',
                  title: '❌ 全量预载 5 套 MCP Server（共 112 个工具）',
                  subtitle: '哪怕用户只问一句“查今天日程”，也得先吞下 42k Schema',
                  totalBudget: 128000,
                  usedTokens: 45500,
                  segments: [
                    { id: 'm1', label: 'System', tokens: 2500, tone: 'neutral' },
                    { id: 'm2', label: 'Browser MCP (24)', tokens: 12000, tone: 'rose' },
                    { id: 'm3', label: 'GitHub MCP (36)', tokens: 15000, tone: 'rose' },
                    { id: 'm4', label: 'Slack+DB+Cal MCP (52)', tokens: 15000, tone: 'orange' },
                    { id: 'm5', label: '提问', tokens: 1000, tone: 'blue' },
                  ],
                },
                {
                  id: 'mcp-disc',
                  title: '✅ 主动工具发现（仅常驻 1 个 search_tools + 当前命中 3 个）',
                  subtitle: '上下文立减 92%，模型聚焦度大幅提升',
                  totalBudget: 128000,
                  usedTokens: 4900,
                  cacheHitEnd: 3100,
                  segments: [
                    { id: 'd1', label: 'System + search_tools', tokens: 3100, tone: 'green', cached: true },
                    { id: 'd2', label: '按需加载 Cal(3)', tokens: 800, tone: 'violet' },
                    { id: 'd3', label: '提问', tokens: 1000, tone: 'blue' },
                  ],
                },
              ],
              calloutBadges: [
                { label: '首轮节省 Token', value: '~40,600 tok', tone: 'green' },
                { label: '工具选择准确率', value: '显著提升', tone: 'blue' },
                { label: '配套实验', value: 'active-tool-discovery', tone: 'violet' },
              ],
            },
          },
          {
            stepNumber: 4,
            shortLabel: '主动工具发现',
            badge: 'SOLUTION',
            title: '模型如何按需找到合适的工具？',
            takeaway: '实验 4-1 先检索工具目录，再加载候选工具的定义并发起调用。',
            paragraphs: [
              '原书 `chapter4/active-tool-discovery` 演示了两种优雅解法：**① 层次化目录**（先给一级分类，进入领域再展开子工具）；**② 主动工具搜索（`search_tools(query)`）**——模型只常驻一个极轻量的元工具，遇到需求时先搜索候选工具定义，拿回精确 Schema 后再执行。',
              '再进一步结合 **Code Mode**（让模型写短脚本编排多个工具调用，再经独立审查与沙箱执行），既彻底消除工具 Schema 膨胀，又把多步中间结果留在代码执行环境里，不污染主上下文。',
            ],
            sourceDrawer: {
              title: '两阶段主动工具发现（实验 4-1）',
              filePath: 'chapter4/active-tool-discovery/discovery.py',
              githubUrl: `${GH}/chapter4/active-tool-discovery/discovery.py`,
              language: 'py',
              code: `class ToolRegistry:
    def search_tools(self, query: str, top_k: int = 5) -> list[dict]:
        """用 BM25 + 向量混合检索工具注册表，只返回最相关的 Top-K Schema。"""
        hits = self.hybrid_index.search(query, top_k=top_k)
        return [self.schemas[tool_name] for tool_name in hits]

# Agent 首轮只挂载元工具 search_tools + execute_tool，保持前缀极小且稳定`,
              caption: '对应 chapter4/active-tool-discovery 主动工具发现机制。',
            },
            kpis: [
              { label: '常驻元工具', value: 'search + call', status: 'good' },
              { label: '支持工具池', value: '100 → 10,000+', status: 'good' },
              { label: 'KV Cache 友好', value: '不改头部 tools[]', status: 'good' },
              { label: '召回方式', value: '工具库混合检索', status: 'neutral' },
            ],
            legend: [
              { color: P.green, label: '发现并按需激活' },
              { color: P.blue, label: '静态元工具接口' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '两阶段主动工具发现：检索工具注册表 → 动态调用',
              nodes: [
                { id: 'llm', x: 185, y: 270, label: 'Agent 大脑', sublabel: '仅常驻 2 个元工具', icon: 'brain', tone: 'blue', active: true },
                { id: 'meta', x: 485, y: 175, label: 'search_tools(query)', sublabel: '检索 500+ MCP 注册表', icon: 'search', tone: 'violet', size: 'lg' },
                { id: 'reg', x: 810, y: 175, label: '离线工具索引库', sublabel: '返回 Top-3 精确 Schema', icon: 'database', tone: 'neutral' },
                { id: 'exec', x: 645, y: 380, label: 'call_tool(name, args)', sublabel: '校验参数并路由至对应 MCP', icon: 'plug', tone: 'green', size: 'lg' },
              ],
              edges: [
                { from: 'llm', to: 'meta', label: '1. 搜索相关能力', packetColor: 'violet', status: 'active' },
                { from: 'meta', to: 'reg', packetColor: 'violet', status: 'active' },
                { from: 'reg', to: 'llm', label: '2. 返回轻量 Schema', packetColor: 'blue', curved: true },
                { from: 'llm', to: 'exec', label: '3. 精准调用目标工具', packetColor: 'green', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 5,
            shortLabel: '工具决策表',
            badge: 'RECAP',
            title: '怎样让模型更可靠地使用工具？',
            takeaway: '写清用途、参数约束和返回值，让失败信息能够指导下一次操作。',
            paragraphs: [
              '工具描述是写给大模型看的“API 文档”。把参数说明写清楚、把错误提示写成“可执行的修复建议”，往往比换更贵的模型见效更快。',
            ],
            recapTable: [
              {
                question: '工具超过 20 个后模型经常调错？',
                decision: '合并重叠工具，或升级为主动工具发现 / Skill',
                because: '工具间边界模糊会显著抬高模型选择熵',
              },
              {
                question: '工具执行失败后模型反复传错同一参数',
                decision: '优化工具错误返回：明确指出缺哪个字段及合法枚举',
                because: '高质量报错即最精准的即时上下文纠偏信号',
              },
            ],
            kpis: [
              { label: '三大类别', value: '感知/执行/协作', status: 'good' },
              { label: '防膨胀方案', value: '主动发现 + Skill', status: 'good' },
              { label: '本课进度', value: 'Ch 4 完成', status: 'good' },
              { label: '下一课', value: 'Coding Agent 闭环', status: 'neutral' },
            ],
            legend: [{ color: P.orange, label: '高质量工具契约' }],
            scene: {
              kind: 'iso-flow',
              title: '好工具设计的 4 个特征',
              nodes: [
                { id: 'a', x: 185, y: 265, label: '边界正交', sublabel: '不重叠不歧义', icon: 'layers', tone: 'blue' },
                { id: 'b', x: 400, y: 265, label: '参数保真', sublabel: '显式类型与示例', icon: 'code', tone: 'violet' },
                { id: 'c', x: 615, y: 265, label: '报错可行动', sublabel: '告诉模型怎么改', icon: 'alert', tone: 'orange', active: true },
                { id: 'd', x: 830, y: 265, label: '权限可审批', sublabel: '读写分离硬隔离', icon: 'shield', tone: 'green' },
              ],
              edges: [
                { from: 'a', to: 'b', packetColor: 'blue' },
                { from: 'b', to: 'c', packetColor: 'violet' },
                { from: 'c', to: 'd', packetColor: 'green', status: 'active' },
              ],
            },
          },
        ],
      },

      // ----------------------------------------------------------------------
      // LESSON 8: Coding Agent 闭环与代码元能力
      // ----------------------------------------------------------------------
      {
        id: 'lesson-08-coding',
        slug: 'coding-agent',
        chapterId: 'mod-04',
        chapterNumber: 4,
        chapterTitle: '工具设计、MCP 与 Coding Agent',
        bookRef: 'Ch 5 · 5.1–5.2',
        lessonIndexInChapter: 2,
        totalInChapter: 2,
        title: 'Coding Agent 闭环与代码元能力',
        subtitle: '为什么代码是“能创造新工具的工具”？拆解搜索、精确编辑、沙箱验证自修复与通用 Agent 的代码内核',
        durationMin: 6,
        level: '核心',
        objectives: [
          { id: 'ca-1', text: '理解 Coding Agent 的完整闭环：定位代码 → 局部编辑 → 执行验证 → 报错自修复', completedAtStep: 2 },
          { id: 'ca-2', text: '掌握搜索工具（ripgrep/AST）与文件编辑工具（精确 Patch vs 整文件重写）的工程取舍', completedAtStep: 3 },
          { id: 'ca-3', text: '领会“代码是通用 Agent 元能力”的 5 大应用（算术/逻辑/媒体/适配/自举）', completedAtStep: 4 },
        ],
        steps: [
          {
            stepNumber: 1,
            shortLabel: '代码即元工具',
            badge: 'INSIGHT',
            title: '代码为什么能扩展通用 Agent 的能力？',
            takeaway: '通过编写和运行代码，Agent 可以把多个已有接口组合成新的任务流程。',
            paragraphs: [
              '如果只靠预设的静态工具，遇到“清洗一份非标准 CSV 并画 3 张统计图”这类长尾需求就会束手无策。但只要给 Agent 赋予**写代码并执行**的能力，它就能现场造出一次性专用工具！',
              '原书第 5 章点出核心判断：**代码是“能创造新工具的工具”**。数学计算、逻辑约束、格式转换、调用陌生 API，全部可以通过生成并运行脚本获得 100% 确定性结果。',
            ],
            kpis: [
              { label: '纯自然语言推理', value: '易算错/易漂移', status: 'warn' },
              { label: '代码执行验证', value: '确定性真值反馈', status: 'good' },
              { label: '长尾适应力', value: '现场造工具', status: 'good' },
              { label: '实验数量', value: 'Ch 5 共 16 个实验', status: 'neutral' },
            ],
            legend: [
              { color: P.green, label: '代码驱动确定性闭环' },
              { color: P.violet, label: '衍生通用能力' },
            ],
            scene: {
              kind: 'iso-flow',
              title: 'Coding 内核如何撬动通用 Agent 的五大元能力',
              nodes: [
                { id: 'core', x: 245, y: 270, label: 'Coding Agent 内核', sublabel: 'Read / Search / Edit / Bash', icon: 'terminal', tone: 'green', size: 'platform', active: true },
                { id: 'm1', x: 705, y: 60, label: '1. 代码作为思考工具', sublabel: '精确数学/统计/逻辑求解', icon: 'cpu', tone: 'blue', size: 'lg' },
                { id: 'm2', x: 705, y: 168, label: '2. 固化业务规则', sublabel: '把规则写成检查脚本', icon: 'shield', tone: 'violet', size: 'lg' },
                { id: 'm3', x: 705, y: 276, label: '3. 媒体与文档生成', sublabel: '绘图、排版、剪辑视频', icon: 'sparkles', tone: 'orange', size: 'lg' },
                { id: 'm4', x: 705, y: 384, label: '4. 适配系统与界面', sublabel: '用代码对接不同系统', icon: 'plug', tone: 'blue', size: 'lg' },
                { id: 'm5', x: 705, y: 492, label: '5. Agent 自举', sublabel: '创建、测试并修复工具', icon: 'loop', tone: 'green', size: 'lg' },
              ],
              edges: [
                { from: 'core', to: 'm1', packetColor: 'blue', status: 'active' },
                { from: 'core', to: 'm2', packetColor: 'violet' },
                { from: 'core', to: 'm3', packetColor: 'orange' },
                { from: 'core', to: 'm4', packetColor: 'blue' },
                { from: 'core', to: 'm5', packetColor: 'green', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 2,
            shortLabel: '工程自修复闭环',
            badge: 'MECHANISM',
            title: '怎样确认一次代码修改真的解决了问题？',
            takeaway: '先定位相关代码，做小范围修改，再运行可重复的验证并根据失败信息修正。',
            paragraphs: [
              '写代码本身只占 20%，真正让 Coding Agent 可用的是**区分“代码运行了”与“交付物正确”的验收闭环**：不仅跑编译器与单测，还要校验真实业务语义（v3.0 举例：支付报表里的“元与分”单位错位、幻灯片渲染后的视觉错版，都不会触发 Python 报错，必须靠断言与多模态渲染验收捕获）。',
              '如果遇到连续 3 次修不好同一报错，Harness 会触发**故障升级**：回滚脏改动、重新阅读上下文，或向人类报告当前阻塞假设，避免越改越乱。',
            ],
            sourceDrawer: {
              title: 'Coding Agent 闭环骨架（chapter5/coding-agent）',
              filePath: 'chapter5/coding-agent/agent.py',
              githubUrl: `${GH}/chapter5/coding-agent/agent.py`,
              language: 'py',
              code: `# 典型 Coding Agent 最小工具集 + 验证自修复循环
TOOLS = [
    "glob_files",      # 浏览项目拓扑
    "grep_search",     # ripgrep 快速定位符号与调用点
    "read_file",       # 按行号区间精读，避免撑爆上下文
    "edit_file",       # 精确锚点替换（避免整文件重写丢代码）
    "run_shell",       # 隔离沙箱跑单测 / 编译器获取真实报错
]
# 核心护栏：每次 edit 后要求运行对应测试命令，用确定性 Exit Code 验收`,
              caption: '对应 chapter5/coding-agent 生产级编码代理工具与验收流。',
            },
            kpis: [
              { label: '核心工具数', value: '4–6 把正交工具', status: 'good' },
              { label: '最关键信号', value: '编译器+测试报错', status: 'good' },
              { label: '防越改越乱', value: 'Git 快照 + 重试上限', status: 'good' },
              { label: '配套目录', value: 'chapter5/coding-agent', status: 'neutral' },
            ],
            legend: [
              { color: P.blue, label: '探索与编辑' },
              { color: P.rose, label: '单测暴露缺陷' },
              { color: P.green, label: '自修复验证通过' },
            ],
            scene: {
              kind: 'swimlane',
              title: 'Coding Agent “定位 → 修改 → 失败回流 → 自修复通过” 时序泳道',
              phaseBands: [
                { start: 0, end: 26, label: '阶段 1：只读探索', tone: 'blue' },
                { start: 27, end: 64, label: '阶段 2：首轮修改与测试报错', tone: 'orange' },
                { start: 65, end: 100, label: '阶段 3：根因修复与全绿验收', tone: 'green' },
              ],
              lanes: [
                { id: 'plan', label: 'LLM 规划与写码', sublabel: '推理核心', tone: 'blue' },
                { id: 'fs', label: '搜索与文件编辑', sublabel: 'grep / read / edit', tone: 'violet' },
                { id: 'test', label: '沙箱验证器', sublabel: 'pytest / lint / git', tone: 'green' },
              ],
              ticks: [
                { pos: 0, label: 'Start' },
                { pos: 27, label: 'Edit #1' },
                { pos: 65, label: 'Fix #2' },
                { pos: 100, label: 'Verified' },
              ],
              bars: [
                { id: 'c1', laneId: 'fs', start: 2, end: 13, label: 'grep 定位符号', tone: 'violet', status: 'done', orderBadge: '1' },
                { id: 'c2', laneId: 'fs', start: 14, end: 25, label: 'read 局部行区间', tone: 'violet', status: 'done', orderBadge: '2' },
                { id: 'c3', laneId: 'plan', start: 28, end: 39, label: '生成最小 Patch', tone: 'blue', status: 'done', orderBadge: '3' },
                { id: 'c4', laneId: 'fs', start: 40, end: 49, label: 'edit_file 应用', tone: 'violet', status: 'done' },
                { id: 'c5', laneId: 'test', start: 51, end: 63, label: 'pytest 失败 (AssertionError)', tone: 'rose', status: 'error', orderBadge: '4' },
                { id: 'c6', laneId: 'plan', start: 66, end: 78, label: '读懂 Traceback 修正边界', tone: 'blue', status: 'running', orderBadge: '5' },
                { id: 'c7', laneId: 'fs', start: 79, end: 86, label: 'edit_file 补丁', tone: 'violet', status: 'done' },
                { id: 'c8', laneId: 'test', start: 88, end: 99, label: '全部单测通过 ✓', tone: 'green', status: 'done', orderBadge: '6' },
              ],
              connectors: [
                { fromLaneId: 'test', fromPos: 63, toLaneId: 'plan', toPos: 66, label: '报错回流', dashed: true },
              ],
            },
          },
          {
            stepNumber: 3,
            shortLabel: '搜索与编辑技巧',
            badge: 'SOLUTION',
            title: '编辑工具如何减少改错位置的风险？',
            takeaway: '用唯一上下文定位修改位置，匹配不确定时返回错误并重新读取。',
            paragraphs: [
              '**搜索工具**：大仓库不能一次读全盘，必须组合 `glob`（看目录骨架）、`ripgrep`（毫秒级正则检索）和带行号的**按区间 `read_file`**，只把相关函数放进上下文。',
              '**编辑工具**：整文件重写既费输出 Token 又容易误删注释；行号 Diff 在模型数错行号时容易错位。工程界最稳健的方案是**唯一上下文片段匹配替换（Search-and-Replace Block）**，匹配不唯一时直接报错让模型补充上下文。',
            ],
            diffs: [
              { kind: 'remove', text: '整文件覆写：大文件耗 Token、易遗漏未改动代码块' },
              { kind: 'add', text: '唯一文本锚点局部替换 + 按行区间精读 + 沙箱测试验证' },
            ],
            kpis: [
              { label: '读取策略', value: '先检索再局部精读', status: 'good' },
              { label: '编辑策略', value: '唯一上下文精确替换', status: 'good' },
              { label: '防误删护栏', value: '匹配数≠1 即拒绝', status: 'good' },
              { label: '输出节省', value: '比整写省 80%+ Token', status: 'good' },
            ],
            legend: [
              { color: P.green, label: '精准低耗编辑' },
              { color: P.rose, label: '高风险脆弱做法' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '文件编辑接口设计的三种路径对比',
              nodes: [
                { id: 'r1', x: 205, y: 155, label: '整文件覆写', sublabel: '慢 · 费 Token · 易截断丢代码', icon: 'alert', tone: 'rose', dimmed: true },
                { id: 'r2', x: 205, y: 380, label: '纯行号 Patch', sublabel: '模型常算错行号导致错位', icon: 'alert', tone: 'orange', dimmed: true },
                { id: 'r3', x: 640, y: 270, label: '唯一上下文锚点替换', sublabel: 'Exact Target → Replacement', icon: 'edit', tone: 'green', size: 'platform', active: true, badge: '工程首选' },
                { id: 'ok', x: 905, y: 270, label: '语法+单测校验', sublabel: '即时确认完整性', icon: 'check', tone: 'blue', size: 'sm' },
              ],
              edges: [
                { from: 'r1', to: 'r3', label: '演进', packetColor: 'green', dashed: true },
                { from: 'r2', to: 'r3', label: '演进', packetColor: 'green', dashed: true },
                { from: 'r3', to: 'ok', label: '命中唯一块', packetColor: 'green', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 4,
            shortLabel: '沙箱安全隔离',
            badge: 'SOLUTION',
            title: '怎样限制运行生成代码带来的风险？',
            takeaway: '在隔离环境中执行，只开放任务所需的文件、网络和计算资源。',
            paragraphs: [
              '既然赋予了 Shell/Python 执行能力，安全边界就必须建在**操作系统与容器隔离层**（Docker / Firecracker microVM / 无网络隔离沙箱），而非口头嘱咐模型别运行 `rm -rf`。',
              '同时配合**只读挂载敏感目录、临时副本工作区、CPU/内存/超时配额与外网白名单**，确保哪怕模型写出死循环或中了依赖包投毒，爆炸半径也严格锁死在一次性容器内。',
            ],
            kpis: [
              { label: '执行隔离', value: '容器 / MicroVM 沙箱', status: 'good' },
              { label: '资源配额', value: 'CPU/内存/超时强限', status: 'good' },
              { label: '网络策略', value: '默认断网或白名单', status: 'good' },
              { label: '文件安全', value: 'Git 独立分支/副本', status: 'good' },
            ],
            legend: [
              { color: P.rose, label: '沙箱硬隔离墙' },
              { color: P.green, label: '受保护宿主机' },
            ],
            scene: {
              kind: 'iso-flow',
              title: 'Coding Agent 隔离沙箱的爆炸半径控制',
              zones: [
                { x: 430, y: 75, w: 515, h: 400, label: '一次性隔离沙箱（容器 / MicroVM · 默认断网）', tone: 'rose' },
              ],
              nodes: [
                { id: 'host', x: 185, y: 270, label: '宿主机 & 生产凭证', sublabel: '沙箱内完全不可见', icon: 'shield', tone: 'green', size: 'lg' },
                { id: 'sh', x: 600, y: 195, label: 'Agent 生成代码与命令', sublabel: '独立 Git 工作副本', icon: 'terminal', tone: 'orange', active: true },
                { id: 'lim', x: 600, y: 365, label: 'cgroup 配额 & 限时器', sublabel: '超时/OOM 自动强杀', icon: 'clock', tone: 'rose' },
                { id: 'art', x: 845, y: 275, label: '安全 Diff 产物', sublabel: '人工审查后合并', icon: 'check', tone: 'blue', size: 'sm' },
              ],
              edges: [
                { from: 'host', to: 'sh', label: '只挂必要代码副本', packetColor: 'blue', dashed: true },
                { from: 'sh', to: 'lim', label: '资源监控', packetColor: 'rose' },
                { from: 'sh', to: 'art', label: '仅导出干净补丁', packetColor: 'green', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 5,
            shortLabel: 'Coding 决策表',
            badge: 'RECAP',
            title: '怎样判断一个编程任务已经完成？',
            takeaway: '把任务要求转成可执行检查，核对代码差异和运行结果后再确认完成。',
            paragraphs: [
              '第 5 章标志着“构建单个可用 Agent（第 1–5 章）”闭环完成：具备上下文工程、记忆检索、工具生态与代码执行自修复后，你已经能搭建生产级 Coding / 通用 Agent。',
            ],
            recapTable: [
              {
                question: '业务需要精确数学统计或复杂规则校验',
                decision: '让 Agent 写并跑一段 Python，而不是心算',
                because: '把确定性计算交给解释器，彻底消除大模型算术幻觉',
              },
              {
                question: '大模型改代码时总改错位置或漏代码',
                decision: '采用唯一上下文锚点编辑 + 修改后强制跑测试闭环',
                because: '局部精确替换降低输出熵，测试反馈兜底正确性',
              },
            ],
            kpis: [
              { label: '第一幕完结', value: 'Ch 1–5 构建闭环', status: 'good' },
              { label: '元能力核心', value: 'Code-as-Tool', status: 'good' },
              { label: '安全底线', value: '容器/微虚机隔离', status: 'good' },
              { label: '下一模块', value: '多模态、评估与后训练', status: 'neutral' },
            ],
            legend: [{ color: P.green, label: '完整单 Agent 能力底座' }],
            scene: {
              kind: 'iso-flow',
              title: '第 1–5 章构建完毕：完整生产级单 Agent 底座',
              nodes: [
                { id: 'c1', x: 140, y: 270, label: 'Ch1 Loop', sublabel: 'ReAct + Harness', icon: 'loop', tone: 'green', size: 'sm' },
                { id: 'c2', x: 325, y: 270, label: 'Ch2 上下文', sublabel: 'Cache + 压缩', icon: 'layers', tone: 'blue', size: 'sm' },
                { id: 'c3', x: 510, y: 270, label: 'Ch3 记忆RAG', sublabel: '混合检索', icon: 'database', tone: 'violet', size: 'sm' },
                { id: 'c4', x: 695, y: 270, label: 'Ch4 工具MCP', sublabel: '主动发现', icon: 'wrench', tone: 'orange', size: 'sm' },
                { id: 'c5', x: 880, y: 270, label: 'Ch5 Coding', sublabel: '沙箱自修复', icon: 'terminal', tone: 'dark', size: 'sm', active: true },
              ],
              edges: [
                { from: 'c1', to: 'c2', packetColor: 'green', status: 'active' },
                { from: 'c2', to: 'c3', packetColor: 'blue', status: 'active' },
                { from: 'c3', to: 'c4', packetColor: 'violet', status: 'active' },
                { from: 'c4', to: 'c5', packetColor: 'orange', status: 'active' },
              ],
            },
          },
        ],
      },
    ],
  },
];
