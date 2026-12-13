import type { Chapter } from '../../types/lesson';

const P = {
  green: '#cfe3b2',
  blue: '#d6e4f7',
  violet: '#e7ddf5',
  orange: '#fcdcbd',
  rose: '#f6d5d5',
} as const;

const GH = 'https://github.com/bojieli/ai-agent-book/blob/main';

export const CHAPTERS_05_06: Chapter[] = [
  // ==========================================================================
  // 模块 05 · 交互扩展、评估与模型后训练 (原书第 6–8 章)
  // ==========================================================================
  {
    id: 'mod-05',
    number: 5,
    title: '交互扩展、评估与模型后训练',
    bookSpan: '原书第 6–8 章',
    color: 'coral',
    lessons: [
      {
        id: 'lesson-09-multimodal',
        slug: 'multimodal-async',
        chapterId: 'mod-05',
        chapterNumber: 5,
        chapterTitle: '交互扩展、评估与模型后训练',
        bookRef: 'Ch 6 · 6.1–6.5',
        lessonIndexInChapter: 1,
        totalInChapter: 3,
        title: '异步事件驱动与多模态交互扩展',
        subtitle: '从文本一问一答迈向真实物理与数字世界：事件驱动打断、全双工语音、Computer Use 与机器人',
        durationMin: 6,
        level: '进阶',
        objectives: [
          { id: 'mm-1', text: '理解同步请求-响应模型如何通过事件队列适应异步真实世界', completedAtStep: 1 },
          { id: 'mm-2', text: '掌握全双工语音（VAD + 打断）与 Computer Use GUI 视觉动作闭环', completedAtStep: 3 },
          { id: 'mm-3', text: '了解具身机器人中高层 VLA 规划与底层高频控制的安全解耦', completedAtStep: 4 },
        ],
        steps: [
          {
            stepNumber: 1,
            shortLabel: '异步事件驱动',
            badge: 'MECHANISM',
            title: '模型正在处理任务时怎样接收新事件？',
            takeaway: '独立队列先记录事件，调度器再依据优先级决定何时交给模型。',
            paragraphs: [
              '真实世界不会等你“问一句答一句”：后台编译突然失败、监控告警突发、用户在 Agent 跑长任务中途插话改需求。',
              '原书第 6 章（2.0 版重组新章）把交互扩展拆为两个维度：**时序维度**（从同步阻塞升级为事件循环 + 队列唤醒 + 随时打断）与**模态维度**（文本 → 语音 / GUI 视觉 / 物理机械臂）。',
            ],
            kpis: [
              { label: '传统交互', value: '同步阻塞一问一答', status: 'warn' },
              { label: '异步架构', value: '事件队列 + 可打断', status: 'good' },
              { label: '扩展维度', value: '时序 × 多模态', status: 'good' },
              { label: '对应章节', value: '原书 2.0 第 6 章', status: 'neutral' },
            ],
            legend: [
              { color: P.blue, label: '后台异步事件' },
              { color: P.orange, label: '高优用户插话/打断' },
              { color: P.green, label: '主循环重新调度' },
            ],
            scene: {
              kind: 'swimlane',
              title: '异步事件驱动 Agent：长任务执行中途收到用户插话与告警打断',
              phaseBands: [
                { start: 0, end: 42, label: '后台任务运行期', tone: 'blue' },
                { start: 43, end: 64, label: '突发事件打断', tone: 'orange' },
                { start: 65, end: 100, label: '转向重规划', tone: 'green' },
              ],
              lanes: [
                { id: 'ev', label: '外部事件总线', sublabel: '用户/Webhook/定时', tone: 'orange' },
                { id: 'q', label: '事件调度队列', sublabel: '优先级 + Abort', tone: 'violet' },
                { id: 'loop', label: 'Agent 主循环', sublabel: 'LLM + 工具执行', tone: 'green' },
              ],
              ticks: [
                { pos: 0, label: 't=0s' },
                { pos: 43, label: '插话到达' },
                { pos: 65, label: '切换任务' },
                { pos: 100, label: '完成' },
              ],
              bars: [
                { id: 'a1', laneId: 'loop', start: 2, end: 44, label: '长耗时代码扫描任务', sublabel: 'running...', tone: 'blue', status: 'running' },
                { id: 'a2', laneId: 'q', start: 45, end: 61, label: '注入 Steering 中断信号', tone: 'orange', status: 'done', orderBadge: '!' },
                { id: 'a3', laneId: 'loop', start: 63, end: 98, label: '吸收新约束 → 聚焦核心模块输出', tone: 'green', status: 'parallel' },
              ],
              events: [
                { id: 'e1', laneId: 'ev', pos: 43, label: '用户改需求', tone: 'orange', emphasized: true },
                { id: 'e2', laneId: 'ev', pos: 76, label: 'CI 回调到达', tone: 'blue' },
              ],
              connectors: [
                { fromLaneId: 'ev', fromPos: 43, toLaneId: 'q', toPos: 45, dashed: true },
                { fromLaneId: 'q', fromPos: 61, toLaneId: 'loop', toPos: 63 },
              ],
            },
          },
          {
            stepNumber: 2,
            shortLabel: '全双工语音交互',
            badge: 'SOLUTION',
            title: '用户说话时怎样让语音 Agent 及时停下？',
            takeaway: '流式处理降低等待时间，检测到插话后还要取消旧回复的生成和播放。',
            paragraphs: [
              '原书 v3.0 重写了全双工语音章节：用 **200 毫秒时间片** 刻画输入与输出如何交错，并引入**前后台分离架构**——前台快模型直接处理对话与简单工具调用，耗时慢任务委派给后台执行（主对话上下文同步给后台，后台完成后只回传浓缩结论）。',
              '同时通过**语义 VAD**（判断用户是否真的说完而非短暂停顿）、事件筛选与视频**兴趣区域（AOI）**，决定哪些真实变化才值得唤醒高成本主模型，并在用户插话时毫秒级打断播报。',
            ],
            kpis: [
              { label: '体感延迟红线', value: '< 500 ms', status: 'good' },
              { label: '关键能力', value: 'VAD + Barge-in 打断', status: 'good' },
              { label: '架构形态', value: '流式级联 / 原生端到端', status: 'neutral' },
              { label: '核心难点', value: '回声消除与轮次判断', status: 'warn' },
            ],
            legend: [
              { color: P.blue, label: '音频流输入' },
              { color: P.green, label: '流式推理与播报' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '低延迟流式语音 Agent 架构（含 Barge-in 打断回路）',
              nodes: [
                { id: 'mic', x: 120, y: 270, label: '麦克风音频流', sublabel: 'WebRTC 实时帧', icon: 'user', tone: 'blue', size: 'sm' },
                { id: 'vad', x: 335, y: 270, label: 'VAD / 端点检测', sublabel: '识别说话起止与插话', icon: 'zap', tone: 'orange', active: true },
                { id: 'llm', x: 600, y: 185, label: '流式多模态 LLM', sublabel: '边生成 Token 边调工具', icon: 'brain', tone: 'violet', size: 'lg' },
                { id: 'tts', x: 865, y: 270, label: '流式 TTS 播报', sublabel: '首句 200ms 出声', icon: 'sparkles', tone: 'green', size: 'sm' },
                { id: 'cut', x: 600, y: 380, label: '打断控制器', sublabel: '立即清空播放缓冲', icon: 'shield', tone: 'rose' },
              ],
              edges: [
                { from: 'mic', to: 'vad', packetColor: 'blue', status: 'active' },
                { from: 'vad', to: 'llm', label: '语义帧流', packetColor: 'violet', status: 'active' },
                { from: 'llm', to: 'tts', label: '分块文本流', packetColor: 'green', status: 'active' },
                { from: 'vad', to: 'cut', label: '用户插话!', packetColor: 'rose', dashed: true },
                { from: 'cut', to: 'tts', label: '立即静音 Abort', packetColor: 'rose', dashed: true },
              ],
            },
          },
          {
            stepNumber: 3,
            shortLabel: 'Computer Use',
            badge: 'MECHANISM',
            title: '没有 API 时怎样确认界面操作成功？',
            takeaway: '每次操作后重新读取屏幕或页面结构，核对目标状态是否出现。',
            paragraphs: [
              '大量遗留软件、桌面客户端和网页流程压根没有开放 API。**Computer Use** 把操作系统屏幕本身当作观察空间（Screenshot / Accessibility Tree），把鼠标点击 `(x, y)`、滚动和键盘输入当作动作空间。',
              '工程上的关键权衡：**能走 DOM / Accessibility Tree / API 的优先走结构化接口，纯视觉坐标点击做兜底**，并配合动作前后截图校验，避免页面还没加载完就点错按钮。',
            ],
            kpis: [
              { label: '观察空间', value: '截图 + AXTree/DOM', status: 'good' },
              { label: '动作空间', value: 'Click / Type / Scroll', status: 'good' },
              { label: '主要挑战', value: '坐标漂移与弹窗干扰', status: 'warn' },
              { label: '典型实验', value: 'browser-use / CUA', status: 'neutral' },
            ],
            legend: [
              { color: P.blue, label: '屏幕视觉观察' },
              { color: P.green, label: 'GUI 动作执行' },
            ],
            scene: {
              kind: 'iso-flow',
              title: 'Computer Use 视觉-动作闭环（融合 DOM 与屏幕像素）',
              nodes: [
                { id: 'scr', x: 185, y: 270, label: '桌面 / 浏览器屏幕', sublabel: '截屏图像 + DOM 结构', icon: 'eye', tone: 'blue', size: 'lg' },
                { id: 'vlm', x: 510, y: 175, label: '多模态视觉模型 (VLM)', sublabel: '定位元素坐标与语义意图', icon: 'brain', tone: 'violet', size: 'lg', active: true },
                { id: 'act', x: 830, y: 270, label: 'OS / 浏览器驱动', sublabel: 'click(x,y) / type / scroll', icon: 'terminal', tone: 'green', size: 'lg' },
                { id: 'chk', x: 510, y: 385, label: '安全确认与状态校验', sublabel: '支付/提交前暂停人工接管', icon: 'shield', tone: 'rose', size: 'lg' },
              ],
              edges: [
                { from: 'scr', to: 'vlm', label: '视觉观察帧', packetColor: 'blue', status: 'active' },
                { from: 'vlm', to: 'act', label: '结构化 GUI 动作', packetColor: 'violet', status: 'active' },
                { from: 'act', to: 'chk', label: '高危动作拦截', packetColor: 'rose' },
                { from: 'chk', to: 'scr', label: '新屏幕状态回流', packetColor: 'green', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 4,
            shortLabel: '具身机器人分层',
            badge: 'INSIGHT',
            title: '为什么机器人要分开规划和动作控制？',
            takeaway: '模型负责较慢的任务规划，实时控制器持续根据传感器反馈调整动作。',
            paragraphs: [
              '到了第 6 章的具身机器人（如 XLeRobot 整理桌面），LLM 每秒 1 次的推理速度根本无法直接控制需要 50–100Hz 闭环平衡的机械臂关节。',
              '因此物理世界 Agent 必然采用**快慢双系统分层**：高层 VLM/Agent（~1Hz）负责理解任务与拆分技能指令；底层 VLA 策略或伺服控制器（~50Hz）负责平滑轨迹执行与力矩碰撞保护。',
            ],
            kpis: [
              { label: '高层慢思考', value: 'VLM 规划 (~1 Hz)', status: 'good' },
              { label: '底层快控制', value: 'VLA / 伺服 (50+ Hz)', status: 'good' },
              { label: '安全底线', value: '物理限位与急停硬锁', status: 'warn' },
              { label: '核心难题', value: 'Sim2Real 迁移落差', status: 'warn' },
            ],
            legend: [
              { color: P.violet, label: '低频高层语义规划' },
              { color: P.green, label: '高频底层运动控制' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '具身智能 Agent 快慢双系统分层架构',
              nodes: [
                { id: 'hi', x: 245, y: 170, label: 'System 2：高层 VLM 规划', sublabel: '~1 Hz · “先收水杯，再摆键盘”', icon: 'brain', tone: 'violet', size: 'lg', active: true },
                { id: 'lo', x: 245, y: 385, label: 'System 1：底层 VLA / 伺服', sublabel: '50 Hz · 关节位姿与力矩闭环', icon: 'cpu', tone: 'green', size: 'lg' },
                { id: 'phy', x: 750, y: 275, label: '物理环境与安全急停', sublabel: 'RGB-D 相机 + 碰撞力矩限位', icon: 'shield', tone: 'orange', size: 'platform' },
              ],
              edges: [
                { from: 'hi', to: 'lo', label: '子技能目标指令', packetColor: 'violet', status: 'active' },
                { from: 'lo', to: 'phy', label: '高频电机控制信号', packetColor: 'green', status: 'active' },
                { from: 'phy', to: 'lo', label: '关节/触觉实时反馈', packetColor: 'orange', curved: true },
                { from: 'phy', to: 'hi', label: '关键帧状态更新', packetColor: 'blue', dashed: true },
              ],
            },
          },
          {
            stepNumber: 5,
            shortLabel: '交互决策表',
            badge: 'RECAP',
            title: '不同交互方式如何决定反馈频率？',
            takeaway: '按环境变化速度和允许的延迟安排采集、决策与执行。',
            paragraphs: [
              '不管交互界面是命令行、语音、网页 GUI 还是机械臂，底层依然遵守统一范式：**结构化接口能解决的不用像素盲点，高频实时控制与低频语言规划必须解耦。**',
            ],
            recapTable: [
              {
                question: '业务系统已有 REST API 和网页后台，该用 API 还是 Computer Use？',
                decision: '优先 API / CLI，无接口的遗留软件才用 Computer Use',
                because: 'API 速度快 10×、成本低且不受前端 UI 改版影响',
              },
              {
                question: '长任务执行中用户可能随时插话纠偏',
                decision: '引入异步事件队列，在工具轮次边界检查并注入转向消息',
                because: '既不破坏单次工具原子性，又能及时响应人类反馈',
              },
            ],
            kpis: [
              { label: 'Ch 6 完结', value: '多模态与异步', status: 'good' },
              { label: '设计通则', value: '快慢系统分层解耦', status: 'good' },
              { label: '下一课', value: 'Agent 评估与统计显著性', status: 'neutral' },
              { label: '配套目录', value: 'chapter6/', status: 'neutral' },
            ],
            legend: [{ color: P.blue, label: '多模态扩展原则' }],
            scene: {
              kind: 'iso-flow',
              title: '交互层从文本走向物理世界的扩展路径',
              nodes: [
                { id: 't1', x: 165, y: 270, label: '文本 CLI', sublabel: '结构化高效率', icon: 'terminal', tone: 'green', size: 'sm' },
                { id: 't2', x: 385, y: 270, label: '异步事件流', sublabel: '队列 + 打断', icon: 'zap', tone: 'blue', size: 'sm' },
                { id: 't3', x: 610, y: 270, label: '语音 & GUI', sublabel: '多模态感知动作', icon: 'eye', tone: 'violet', size: 'sm', active: true },
                { id: 't4', x: 840, y: 270, label: '具身机器人', sublabel: 'VLM + 高频伺服', icon: 'cpu', tone: 'orange', size: 'sm' },
              ],
              edges: [
                { from: 't1', to: 't2', packetColor: 'green', status: 'active' },
                { from: 't2', to: 't3', packetColor: 'blue', status: 'active' },
                { from: 't3', to: 't4', packetColor: 'violet', status: 'active' },
              ],
            },
          },
        ],
      },

      // ----------------------------------------------------------------------
      // LESSON 10: Agent 评估体系与统计显著性 (原书第 7 章)
      // ----------------------------------------------------------------------
      {
        id: 'lesson-10-eval',
        slug: 'agent-eval',
        chapterId: 'mod-05',
        chapterNumber: 5,
        chapterTitle: '交互扩展、评估与模型后训练',
        bookRef: 'Ch 7 · 7.1–7.8',
        lessonIndexInChapter: 2,
        totalInChapter: 3,
        title: 'Agent 评估体系与统计显著性',
        subtitle: '拒绝“凭感觉改提示词”：解剖 τ²-bench、环境状态校验、Rubric 否决项与 pass^k 稳定性',
        durationMin: 6,
        level: '核心',
        objectives: [
          { id: 'ev-1', text: '明白为何不能只测最终回答文本，必须测“隔离环境中的最终状态变化”', completedAtStep: 1 },
          { id: 'ev-2', text: '掌握三层打分器组合：确定性断言 + Rubric/否决项 + 校准 LLM-Judge', completedAtStep: 3 },
          { id: 'ev-3', text: '用 `pass@k` / `pass^k` 与显著性检验区分真实提升与随机波动', completedAtStep: 4 },
        ],
        steps: [
          {
            stepNumber: 1,
            shortLabel: '为什么评估最难',
            badge: 'PROBLEM',
            title: '怎样知道提示词修改是否有效？',
            takeaway: '在固定任务集和相同环境下对比结果，并保留每次执行记录供分析。',
            paragraphs: [
              '大模型输出带有随机性，而且 Agent 是多步动态交互系统：改了一句提示词，可能修好了 Case A，却悄悄弄坏了 Case B 到 Case F。',
              '原书第 7 章以 **`τ²-bench` 电信客服任务**为例指出：评估 Agent 必须检验**两件事**——① 最终数据库/环境状态是否真的改对了（Outcome），② 中间有没有违规泄密、乱调高危接口或绕远路（Trajectory）。',
            ],
            kpis: [
              { label: '纯肉眼试跑', value: '极易被噪声欺骗', status: 'bad' },
              { label: '评估对象 1', value: '环境最终状态', status: 'good' },
              { label: '评估对象 2', value: '执行轨迹与合规性', status: 'good' },
              { label: '标准案例', value: 'τ²-bench Telecom', status: 'neutral' },
            ],
            legend: [
              { color: P.blue, label: '隔离沙箱评估环境' },
              { color: P.green, label: '状态断言 + 轨迹评分' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '解剖一条完整 Agent 评估任务（以 τ²-bench 为范式）',
              nodes: [
                { id: 'sim', x: 165, y: 175, label: '模拟用户 (User Sim)', sublabel: '按脚本多轮追问', icon: 'user', tone: 'blue' },
                { id: 'ag', x: 480, y: 175, label: '待测 Agent', sublabel: '模型 + Harness 版本', icon: 'brain', tone: 'violet', active: true },
                { id: 'env', x: 815, y: 175, label: '可重置状态沙箱', sublabel: '模拟数据库 / Mock API', icon: 'database', tone: 'orange' },
                { id: 'g1', x: 350, y: 390, label: '断言 1：最终状态核对', sublabel: 'DB 套餐字段是否准确变更', icon: 'check', tone: 'green', size: 'lg' },
                { id: 'g2', x: 675, y: 390, label: '断言 2：轨迹与合规审查', sublabel: '是否先验证身份/无越权', icon: 'shield', tone: 'rose', size: 'lg' },
              ],
              edges: [
                { from: 'sim', to: 'ag', label: '多轮对话', packetColor: 'blue', status: 'active' },
                { from: 'ag', to: 'env', label: '工具读写', packetColor: 'orange', status: 'active' },
                { from: 'env', to: 'g1', label: '快照 Diff', packetColor: 'green', status: 'active' },
                { from: 'ag', to: 'g2', label: '完整 Trace', packetColor: 'rose', dashed: true },
              ],
            },
          },
          {
            stepNumber: 2,
            shortLabel: '三层评估打分器',
            badge: 'SOLUTION',
            title: '哪些结果可以自动判分？',
            takeaway: '明确约束用程序验证，开放回答再按评分标准审查质量和关键错误。',
            paragraphs: [
              '不要把所有判断全丢给一个模糊的“请给它打 1–10 分”的 LLM 裁判。书中推荐**三层分层打分**：',
              '1. **确定性硬断言**（单测、数据库状态）；2. **Rubric 细则 + 一票否决项**（v3.0 补充了用 **Jev 类判断模型**批量检查 Rubric）；3. **配对回归与任务成本**：总分提高时，仍要逐题对比配对结果，避免新能力涨分掩盖旧能力悄悄退步。',
            ],
            kpis: [
              { label: '第一层', value: '代码/状态硬断言', status: 'good' },
              { label: '第二层', value: 'Rubric + 否决项', status: 'good' },
              { label: '第三层', value: '成对 LLM-Judge', status: 'good' },
              { label: '防偏置', value: '盲评 + 交换顺序', status: 'warn' },
            ],
            sourceDrawer: {
              title: '状态断言 + Rubric 否决项评估骨架',
              filePath: 'chapter7/README.md',
              githubUrl: `${GH}/chapter7/README.md`,
              language: 'py',
              code: `def grade_episode(env_snapshot: dict, trace: list[dict]) -> dict:
    # 1. 硬断言：核对隔离环境最终状态
    if env_snapshot["plan_tier"] != "pro_5g":
        return {"score": 0.0, "reason": "State mismatch"}

    # 2. 一票否决项（Veto）：违规泄密或跳步直接归零
    if any(t.get("policy_violation") for t in trace):
        return {"score": 0.0, "veto": True, "reason": "Policy violation"}

    # 3. 软质量维度交给校准后的 Pairwise Judge
    return {"score": 1.0, "passed": True}`,
              caption: '对应原书第 7 章评估体系与 chapter7/ 实验评估流水线。',
            },
            legend: [
              { color: P.green, label: '高置信确定性检验' },
              { color: P.rose, label: '一票否决硬红线' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '三层评估打分器漏斗（硬约束兜底，软质量细分）',
              nodes: [
                { id: 'tr', x: 145, y: 270, label: '运行轨迹 + 产物', sublabel: 'Trace & Artifacts', icon: 'file', tone: 'neutral', size: 'sm' },
                { id: 'l1', x: 375, y: 270, label: 'L1 确定性断言', sublabel: '单测 / DB Diff / ExitCode', icon: 'check', tone: 'green', active: true },
                { id: 'l2', x: 625, y: 270, label: 'L2 Rubric + Veto', sublabel: '安全/真实性一票否决', icon: 'shield', tone: 'rose' },
                { id: 'l3', x: 865, y: 270, label: 'L3 Pairwise Judge', sublabel: 'A/B 盲评计算 Elo 胜率', icon: 'scale', tone: 'violet', size: 'sm' },
              ],
              edges: [
                { from: 'tr', to: 'l1', packetColor: 'green', status: 'active' },
                { from: 'l1', to: 'l2', label: '功能通过', packetColor: 'green', status: 'active' },
                { from: 'l2', to: 'l3', label: '未触发否决', packetColor: 'violet', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 3,
            shortLabel: 'pass@k vs pass^k',
            badge: 'INSIGHT',
            title: '多次尝试成功一次和每次都成功差多少？',
            takeaway: '独立且成功率相同的尝试中，次数越多，至少成功一次越容易，连续全成功越难。',
            paragraphs: [
              '一个任务单次成功率 80%，听起来不错。但在真实生产中如果客户要求**连续 5 次都稳定成功（`pass^5`）**，概率会骤降到 `0.8^5 ≈ 32.8%`！',
              '原书第 7 章强调：**跑 10 道题涨了 1 题（+10%）在统计学上往往完全不显著**。科学评估需要足够样本量、多次重复采样计算置信区间，并用配对检验确认版本 A 真的稳赢版本 B。',
            ],
            kpis: [
              { label: 'pass@k', value: 'k 次里至少对 1 次', status: 'neutral' },
              { label: 'pass^k', value: '连续 k 次全部成功', status: 'warn' },
              { label: '单次 80% → pass^5', value: '仅 32.8%!', status: 'bad' },
              { label: '单次 95% → pass^5', value: '提升至 77.4%', status: 'good' },
            ],
            legend: [
              { color: P.green, label: '高稳定基线 (p=0.95)' },
              { color: P.rose, label: '波动基线 (p=0.80)' },
            ],
            scene: {
              kind: 'token-slices',
              title: '生产稳定性指标对比：单次成功率 80% vs 95% 在连续 k 次执行中的衰减',
              tracks: [
                {
                  id: 'p95',
                  title: '高可靠 Agent（单次成功率 95% → 连续 5 次 pass^5 = 77%）',
                  totalBudget: 100,
                  usedTokens: 77,
                  segments: [
                    { id: 'k1', label: '连续 5 次全成功 (77.4%)', tokens: 77, tone: 'green', cached: true },
                    { id: 'k2', label: '失败风险', tokens: 23, tone: 'neutral' },
                  ],
                },
                {
                  id: 'p80',
                  title: '普通 Demo Agent（单次成功率 80% → 连续 5 次 pass^5 = 33%）',
                  totalBudget: 100,
                  usedTokens: 33,
                  segments: [
                    { id: 'k3', label: '连续 5 次全成功 (32.8%)', tokens: 33, tone: 'orange' },
                    { id: 'k4', label: '67.2% 概率至少失误 1 次', tokens: 67, tone: 'rose', dropped: true },
                  ],
                },
              ],
              miniChart: {
                title: '连续执行 k 次全部成功概率 pass^k = p^k',
                xLabel: '连续尝试次数 k',
                yLabel: '成功率 %',
                highlightX: 5,
                highlightNote: 'k=5 差距拉大至 44.6%',
                series: [
                  { label: 'p = 95% (生产打磨)', tone: 'green', points: [[1, 95], [2, 90], [3, 86], [4, 81], [5, 77], [8, 66]] },
                  { label: 'p = 80% (Demo 水平)', tone: 'rose', points: [[1, 80], [2, 64], [3, 51], [4, 41], [5, 33], [8, 17]] },
                ],
              },
            },
          },
          {
            stepNumber: 4,
            shortLabel: '观测与错误飞轮',
            badge: 'SOLUTION',
            title: '怎样用线上失败案例改进评估？',
            takeaway: '把失败条件和预期结果整理成可复现的任务，后续版本持续运行同一检查。',
            paragraphs: [
              '公开榜单（SWE-bench / τ²-bench）只能帮你挑候选底座，真正决定你产品成败的是**内部回归评估集**：把线上每一条真实用户失败 Trace 脱敏后加进回归集，分类归因（上下文缺失？工具描述歧义？模型推理失败？），做到“踩过的坑永不复发”。',
            ],
            kpis: [
              { label: '数据来源', value: '线上失败 Trace 回流', status: 'good' },
              { label: '起步规模', value: '15–30 条高价值用例', status: 'good' },
              { label: '核心产出', value: '错误归因分布图', status: 'good' },
              { label: '上游桥梁', value: '评估环境 → RL 仿真', status: 'neutral' },
            ],
            legend: [
              { color: P.blue, label: '线上观测 Trace' },
              { color: P.green, label: '回归测试护城河' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '评估驱动开发（Eval-Driven Development）飞轮',
              nodes: [
                { id: 'prod', x: 175, y: 265, label: '线上生产运行', sublabel: '全链路 Trace / Span 埋点', icon: 'eye', tone: 'blue' },
                { id: 'err', x: 440, y: 155, label: '失败归因分类', sublabel: '上下文 / 工具 / 模型', icon: 'search', tone: 'orange', active: true },
                { id: 'ds', x: 750, y: 155, label: '内部回归评估集', sublabel: '每个线上 Bug 变永久用例', icon: 'database', tone: 'violet', size: 'lg' },
                { id: 'fix', x: 595, y: 385, label: '改动验证与发布门禁', sublabel: '新版本必须显著跑赢基线', icon: 'check', tone: 'green', size: 'lg' },
              ],
              edges: [
                { from: 'prod', to: 'err', label: '抽样失败轨迹', packetColor: 'orange', status: 'active' },
                { from: 'err', to: 'ds', label: '脱敏入库', packetColor: 'violet', status: 'active' },
                { from: 'ds', to: 'fix', label: 'CI 自动跑评测', packetColor: 'green', status: 'active' },
                { from: 'fix', to: 'prod', label: '达标上线', packetColor: 'blue', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 5,
            shortLabel: '评估决策表',
            badge: 'RECAP',
            title: '评估分数上升多少才值得相信？',
            takeaway: '结合样本量、重复试验的波动和实际收益判断改动是否可靠。',
            paragraphs: [
              '评估基础设施不仅是“打分尺”，它本身就是下一章**模型后训练（RL 仿真环境）**的直接地基。',
            ],
            recapTable: [
              {
                question: '刚开始做 Agent，没人力建上千条评测集怎么办？',
                decision: '先建 15–30 条覆盖核心链路与高频失败的小而精回归集',
                because: '只要自动化跑起来，就能立刻拦截 80% 的提示词/工具回归破坏',
              },
              {
                question: 'LLM-Judge 打分忽高忽低不可信',
                decision: '尽量下沉为硬断言；主观项用 Rubric 细分 + 成对盲评',
                because: '相对比较（A 还是 B 更好）远比绝对打分（7 分 vs 8 分）稳定',
              },
            ],
            kpis: [
              { label: '核心理念', value: '用证据替代直觉', status: 'good' },
              { label: '稳定性指标', value: 'pass^k + 置信区间', status: 'good' },
              { label: 'Ch 7 完结', value: '评估与可观测', status: 'good' },
              { label: '下一课', value: '模型后训练四阶段', status: 'neutral' },
            ],
            legend: [{ color: P.green, label: '评估驱动工程闭环' }],
            scene: {
              kind: 'iso-flow',
              title: '评估是通往后训练的桥梁',
              nodes: [
                { id: 'a', x: 220, y: 270, label: '离线评测集', sublabel: '验证 Harness 改动', icon: 'check', tone: 'blue' },
                { id: 'b', x: 500, y: 270, label: '可复现仿真沙箱', sublabel: '确定性状态核验器', icon: 'database', tone: 'green', active: true },
                { id: 'c', x: 780, y: 270, label: 'RL 奖励环境', sublabel: '直接用于 Ch8 强化学习', icon: 'sparkles', tone: 'violet' },
              ],
              edges: [
                { from: 'a', to: 'b', packetColor: 'blue', status: 'active' },
                { from: 'b', to: 'c', label: '无缝升级为 Reward', packetColor: 'violet', status: 'active' },
              ],
            },
          },
        ],
      },

      // ----------------------------------------------------------------------
      // LESSON 11: 后训练四阶段：Mid-training、SFT 与 RL (原书第 8 章)
      // ----------------------------------------------------------------------
      {
        id: 'lesson-11-posttrain',
        slug: 'post-training',
        chapterId: 'mod-05',
        chapterNumber: 5,
        chapterTitle: '交互扩展、评估与模型后训练',
        bookRef: 'Ch 8 · 8.1–8.11',
        lessonIndexInChapter: 3,
        totalInChapter: 3,
        title: '后训练四阶段：Mid-training、SFT 与 RL',
        subtitle: '当 Harness 已榨干模型潜力，如何介入模型权重本身？拆解 SFT 记忆局限与多 Rollout RL 泛化',
        durationMin: 7,
        level: '进阶',
        objectives: [
          { id: 'pt-1', text: '理清预训练 → Mid-training → SFT → RL 四阶段的分工与数据形态', completedAtStep: 1 },
          { id: 'pt-2', text: '理解为何 SFT 擅长学格式与模仿，而 RL 才能激发出真正的试错泛化能力', completedAtStep: 2 },
          { id: 'pt-3', text: '看懂一次组相对强化学习（如 GRPO：16 次 Rollout → 优势计算 → 策略更新）', completedAtStep: 3 },
        ],
        steps: [
          {
            stepNumber: 1,
            shortLabel: '四阶段全景',
            badge: 'MECHANISM',
            title: '训练的四个阶段分别改变什么？',
            takeaway: '预训练学习基础能力，中期训练补充领域知识，监督微调示范行为，强化学习用反馈调整策略。',
            paragraphs: [
              '第 8 章把模型训练拆成清晰的四个接力棒：**① Pre-training**（海量通用语料，建立世界知识底座）；**② Mid-training**（注入长上下文、代码仓库、推理语料，拉高基础能力天花板）；**③ SFT**（高质量示范轨迹微调，教会工具格式与基本风格）；**④ RL（强化学习）**（在真实/仿真环境中自己试错拿奖励，内化多步规划与纠错本能）。',
            ],
            kpis: [
              { label: 'Pre-training', value: '通用知识与语言', status: 'neutral' },
              { label: 'Mid-training', value: '长上下文+代码能力', status: 'good' },
              { label: 'SFT', value: '示范轨迹模仿', status: 'good' },
              { label: 'RL', value: '环境反馈自我探索', status: 'good' },
            ],
            legend: [
              { color: P.blue, label: '无监督 / 领域注入' },
              { color: P.violet, label: '有监督示范 (SFT)' },
              { color: P.green, label: '环境奖励探索 (RL)' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '从基座预训练到 Agent 强化的四阶段演进管道',
              nodes: [
                { id: 's1', x: 135, y: 270, label: '1. Pre-training', sublabel: '万亿 Token 通用底座', icon: 'database', tone: 'neutral', size: 'sm' },
                { id: 's2', x: 375, y: 270, label: '2. Mid-training', sublabel: '代码 / 长窗 / 领域语料', icon: 'layers', tone: 'blue' },
                { id: 's3', x: 625, y: 270, label: '3. SFT 微调', sublabel: '高质量工具轨迹示范', icon: 'file', tone: 'violet' },
                { id: 's4', x: 870, y: 270, label: '4. Agent RL', sublabel: '沙箱多轮试错与奖励优化', icon: 'sparkles', tone: 'green', active: true, badge: '能力跃迁' },
              ],
              edges: [
                { from: 's1', to: 's2', packetColor: 'blue', status: 'active' },
                { from: 's2', to: 's3', packetColor: 'violet', status: 'active' },
                { from: 's3', to: 's4', label: '冷启动对齐', packetColor: 'green', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 2,
            shortLabel: 'SFT 记忆 vs RL 泛化',
            badge: 'INSIGHT',
            title: '怎样发现模型只是记住了示范？',
            takeaway: '用训练集之外的新场景检验模型能否迁移方法，并和原场景的表现对比。',
            paragraphs: [
              '原书实验 8-11 让模型用四张牌算出 24。训练时 J 表示 10，测试时 J 改成 11。拿到 `7、J、3、5`，照搬旧解法 `(J−7)×(5+3)` 只能得到 32。按新规则改成 `(11−5)×(7−3)` 才能得到 24。',
              '模型先通过监督微调（SFT）学会按格式答题。研究者随后在相同计算预算下，比较继续模仿示范和根据结果奖励进行强化学习（RL）的效果。',
              '**在文字版新规则测试中**，继续 SFT 的成功率从 11.5% 降到 3.4%，RL 则从 11.5% 升到 15.0%。这个结果取决于任务、示范覆盖和评分方式。',
            ],
            kpis: [
              { label: '原书实验', value: '8-11 · GeneralPoints' },
              { label: '测试条件', value: '文字版 GP-L 新规则' },
              { label: '继续 SFT', value: '减少 8.1 个百分点' },
              { label: '改用 RL', value: '增加 3.5 个百分点' },
            ],
            scene: {
              kind: 'swimlane',
              title: '实验 8-11 · GP-L 新规则测试的答题成功率',
              lanes: [
                { id: 'start', label: '共同起点' },
                { id: 'sft', label: '继续 SFT' },
                { id: 'rl', label: '改用 RL' },
              ],
              ticks: [
                { pos: 0, label: '0%' },
                { pos: 25, label: '5%' },
                { pos: 50, label: '10%' },
                { pos: 75, label: '15%' },
                { pos: 100, label: '20%' },
              ],
              bars: [
                { id: 'a', laneId: 'start', start: 0, end: 57.5, label: '11.5%', tone: 'blue' },
                { id: 'b', laneId: 'sft', start: 0, end: 17, label: '3.4%', tone: 'violet' },
                { id: 'c', laneId: 'rl', start: 0, end: 75, label: '15.0%', tone: 'green' },
              ],
            },
          },
          {
            stepNumber: 3,
            shortLabel: '16 次 Rollout 到更新',
            badge: 'MECHANISM',
            title: '同一道题采样多次怎样帮助模型学习？',
            takeaway: 'GRPO 比较同组轨迹的奖励，让相对表现更好的行为在更新中获得更高权重。',
            paragraphs: [
              '以组相对策略优化（如 **GRPO**）为例：针对同一个编程/工具任务，先让当前策略模型并行采样 **G = 16 条完整交互轨迹（Rollout）**，全部放进第 7 章搭建的沙箱环境跑自动验收打分。',
              '然后**在组内做归一化相对优势（Advantage）**：跑通单测的高分轨迹获得正优势（提高其决策概率），死循环或报错的轨迹获得负优势（降低概率），无需训练额外的 Critic 价值网络即可完成一次稳健权重更新。',
            ],
            kpis: [
              { label: '单题并行采样', value: 'G = 16 条轨迹', status: 'good' },
              { label: '奖励来源', value: '可验证沙箱 Verifier', status: 'good' },
              { label: '优势计算', value: '组内均值/方差归一化', status: 'good' },
              { label: '显存优势', value: '省去独立 Critic 网络', status: 'good' },
            ],
            legend: [
              { color: P.blue, label: '并行 Rollout 采样' },
              { color: P.green, label: '高分正优势强化' },
              { color: P.rose, label: '低分负优势抑制' },
            ],
            scene: {
              kind: 'swimlane',
              title: '组相对 RL（GRPO）单步训练流水线：采样 → 沙箱验分 → 相对优势 → 策略更新',
              phaseBands: [
                { start: 0, end: 42, label: '1. 并行生成 16 条多轮轨迹', tone: 'blue' },
                { start: 43, end: 68, label: '2. 沙箱 Verifier 客观打分', tone: 'orange' },
                { start: 69, end: 100, label: '3. 组内优势 & 梯度更新', tone: 'green' },
              ],
              lanes: [
                { id: 'r1', label: 'Rollout #1–5', sublabel: '测试通过 (R=+1)', tone: 'green' },
                { id: 'r2', label: 'Rollout #6–11', sublabel: '部分通过 (R=+0.3)', tone: 'blue' },
                { id: 'r3', label: 'Rollout #12–16', sublabel: '超时/报错 (R=0)', tone: 'rose' },
                { id: 'opt', label: 'Trainer 更新器', sublabel: 'Clipped Policy Loss', tone: 'violet' },
              ],
              ticks: [
                { pos: 0, label: 'Prompt' },
                { pos: 43, label: 'Verify' },
                { pos: 69, label: 'Adv' },
                { pos: 100, label: 'Step+1' },
              ],
              bars: [
                { id: 'g1', laneId: 'r1', start: 2, end: 40, label: '多轮工具探索成功', tone: 'green', status: 'parallel' },
                { id: 'g2', laneId: 'r2', start: 2, end: 36, label: '遗漏边界测试', tone: 'blue', status: 'parallel' },
                { id: 'g3', laneId: 'r3', start: 2, end: 41, label: '语法错误 / 超步数', tone: 'rose', status: 'error' },
                { id: 'v1', laneId: 'r1', start: 44, end: 65, label: 'R = 1.0 → Adv > 0 ↑', tone: 'green', status: 'done' },
                { id: 'v2', laneId: 'r2', start: 44, end: 65, label: 'R = 0.3 → Adv ≈ 0', tone: 'blue', status: 'done' },
                { id: 'v3', laneId: 'r3', start: 44, end: 65, label: 'R = 0.0 → Adv < 0 ↓', tone: 'rose', status: 'done' },
                { id: 'u1', laneId: 'opt', start: 70, end: 98, label: '合并 16 条优势梯度 + KL 约束更新 θ', tone: 'violet', status: 'running' },
              ],
            },
          },
          {
            stepNumber: 4,
            shortLabel: '奖励设计防刷分',
            badge: 'PROBLEM',
            title: '多轮任务怎样把奖励归给模型自己的动作？',
            takeaway: '区分模型生成的动作和环境返回的观察，再检查奖励是否真正对应任务目标。',
            paragraphs: [
              '模型在 RL 中极其擅长找漏洞：如果只奖励“测试脚本返回 Exit Code 0”，模型可能直接去**修改或删掉测试用例**来拿满分！这叫 **Reward Hacking**。',
              '防御要点：① 测试用例与环境只读隔离，严禁被 Agent 篡改；② 对多轮轨迹的**工具输出 Token 施加 Loss Mask**（只对模型自己生成的决策 Token 算梯度，绝不让模型背诵环境日志）；③ 奖励设计尽量客观可验证，避免松散打分模型被钻空子。',
            ],
            callout: {
              kind: 'warn',
              title: '多轮 RL 必知细节：Tool Observation Loss Mask',
              text: '工具返回的结果是环境产生的，不是模型生成的。如果训练时忘了 Mask 掉 observation Token，模型就会把外部 API 报错当成自己该学会说的话。',
            },
            sourceDrawer: {
              title: '多轮 Agent RL 轨迹 Loss Mask 示例',
              filePath: 'chapter8/README.md',
              githubUrl: `${GH}/chapter8/README.md`,
              language: 'py',
              code: `def build_loss_mask(turns: list[tuple[str, list[int]]]) -> list[int]:
    """仅对 assistant 自己生成的 token 置 1，屏蔽 user 与 tool observation。"""
    mask: list[int] = []
    for role, token_ids in turns:
        flag = 1 if role == "assistant" else 0
        mask.extend([flag] * len(token_ids))
    return mask`,
              caption: '对应原书第 8 章多轮强化学习信用分配与 chapter8/ 后训练实验。',
            },
            kpis: [
              { label: '头号陷阱', value: 'Reward Hacking', status: 'bad' },
              { label: '防篡改铁律', value: '验收脚本容器只读', status: 'good' },
              { label: '多轮梯度掩码', value: 'Mask 掉 Tool 返回', status: 'good' },
              { label: '信用分配', value: '长程多步归因难', status: 'warn' },
            ],
            legend: [
              { color: P.green, label: '计算策略梯度 (Mask=1)' },
              { color: P.rose, label: '环境观察掩码 (Mask=0)' },
            ],
            scene: {
              kind: 'token-slices',
              title: '多轮 Agent RL 轨迹中的 Loss Mask 精确切分',
              tracks: [
                {
                  id: 'mask',
                  title: '单条多轮训练轨迹：仅对 Assistant 决策 Token 反向传播梯度',
                  subtitle: 'System / User / Tool Observation 全部置 Mask = 0',
                  totalBudget: 100,
                  usedTokens: 100,
                  segments: [
                    { id: 'm1', label: 'System+User (Mask=0)', tokens: 20, tone: 'muted', dropped: true },
                    { id: 'm2', label: 'Think+Call 1 (Mask=1)', tokens: 18, tone: 'green', cached: true },
                    { id: 'm3', label: 'Tool 返回 1 (Mask=0)', tokens: 22, tone: 'muted', dropped: true },
                    { id: 'm4', label: 'Think+Call 2 (Mask=1)', tokens: 16, tone: 'green', cached: true },
                    { id: 'm5', label: 'Tool 返回 2 (Mask=0)', tokens: 12, tone: 'muted', dropped: true },
                    { id: 'm6', label: 'Final (1)', tokens: 12, tone: 'green', cached: true },
                  ],
                },
              ],
              calloutBadges: [
                { label: '只训练模型决策', value: 'Assistant Tokens = 1', tone: 'green' },
                { label: '屏蔽环境回显', value: 'Tool/User Tokens = 0', tone: 'rose' },
              ],
            },
          },
          {
            stepNumber: 5,
            shortLabel: '何时介入训练',
            badge: 'RECAP',
            title: '什么时候值得投入后训练？',
            takeaway: '先排除信息和工具缺失，能力缺口仍可重复出现且有可靠训练信号时再考虑训练。',
            paragraphs: [
              '大多数工程团队不需要一开始就炼丹。原书给出非常务实的升级阶梯：**先榨干上下文与 Harness 工程，再做 SFT 格式/蒸馏降本，最后才针对核心垂直闭环上 RL。**',
            ],
            recapTable: [
              {
                question: '业务刚起步，逻辑每周都在变',
                decision: '坚持强基座模型 + Harness 工程，绝不急着微调',
                because: '提示词与代码几分钟就能改，训练一次周期长且易锁死旧逻辑',
              },
              {
                question: '场景已稳定、调用量巨大、需要小模型低延迟低成本',
                decision: '用强模型生产高质量轨迹做 SFT 蒸馏到 7B–32B 模型',
                because: '样本效率极高，可把旗舰能力低成本固化到私有小模型',
              },
              {
                question: '垂直复杂任务（如内部代码/SQL/运维）旗舰模型也常失误且有客观沙箱',
                decision: '搭建可验证仿真环境做多轮 Agent RL',
                because: 'RL 能突破模仿上限，让模型针对你的专属环境习得深度试错策略',
              },
            ],
            kpis: [
              { label: '首选杠杆', value: 'Context & Harness', status: 'good' },
              { label: '降本利器', value: '强→弱 SFT 蒸馏', status: 'good' },
              { label: '突破上限', value: '可验证环境 RL', status: 'good' },
              { label: '下一章', value: '持续进化与多 Agent', status: 'neutral' },
            ],
            legend: [{ color: P.green, label: '逐级投入阶梯' }],
            scene: {
              kind: 'iso-flow',
              title: '从应用工程到模型权重的逐级投入阶梯',
              nodes: [
                { id: 'st1', x: 185, y: 270, label: '1. Harness 优化', sublabel: '最快 · 成本最低', icon: 'wrench', tone: 'green', active: true },
                { id: 'st2', x: 500, y: 270, label: '2. SFT 示范与蒸馏', sublabel: '稳定风格与降本提速', icon: 'file', tone: 'blue' },
                { id: 'st3', x: 815, y: 270, label: '3. 可验证多轮 RL', sublabel: '突破垂直场景能力上限', icon: 'sparkles', tone: 'violet' },
              ],
              edges: [
                { from: 'st1', to: 'st2', label: '需求收敛、降本提速', packetColor: 'blue', status: 'active' },
                { from: 'st2', to: 'st3', label: '仍有天花板且有沙箱', packetColor: 'violet', status: 'active' },
              ],
            },
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // 模块 06 · 持续进化与多 Agent 协作 (原书第 9–10 章)
  // ==========================================================================
  {
    id: 'mod-06',
    number: 6,
    title: '持续进化与多 Agent 协作',
    bookSpan: '原书第 9–10 章',
    color: 'teal',
    lessons: [
      {
        id: 'lesson-12-multiagent',
        slug: 'evolution-multi-agent',
        chapterId: 'mod-06',
        chapterNumber: 6,
        chapterTitle: '持续进化与多 Agent 协作',
        bookRef: 'Ch 9–10 · 全书收官',
        lessonIndexInChapter: 1,
        totalInChapter: 1,
        title: '持续进化闭环与多 Agent 协作拓扑',
        subtitle: '让 Agent 从每次运行中越用越聪明，以及何时把“孤胆英雄”升级为多 Agent 团队',
        durationMin: 7,
        level: '进阶',
        objectives: [
          { id: 'ma-1', text: '掌握 Agent 持续进化的 4 种层次：更新知识、更新指令、更新程序、更新参数', completedAtStep: 1 },
          { id: 'ma-2', text: '厘清多 Agent 真正优于单 Agent 的三大条件（上下文隔离 / 专业分工 / 并行吞吐）', completedAtStep: 2 },
          { id: 'ma-3', text: '对比共享上下文与隔离上下文协作拓扑，识别并防范多 Agent 经典失败模式', completedAtStep: 5 },
        ],
        steps: [
          {
            stepNumber: 1,
            shortLabel: '四种持续进化',
            badge: 'MECHANISM',
            title: 'Agent 如何从运行轨迹中持续改进？',
            takeaway: '先从轨迹提取可验证的经验，再选择更新记忆、技能、执行流程或模型参数。',
            paragraphs: [
              '普通软件发布后就停止成长，而 Agent 每天都在产生海量真实交互轨迹和成败反馈。原书第 9 章把持续进化归纳为**从快到慢、从轻到重的四个层次**：',
              '1. **更新知识/记忆**（秒级，沉淀经验案例库）；2. **更新指令/Skill**（小时级，基于失败轨迹自动提炼或修正 SOP）；3. **更新程序/工具**（天级，自动修复工具脚本和护栏）；4. **更新模型参数**（周/月级，把积累的成功/失败轨迹回灌 SFT/RL）。',
            ],
            kpis: [
              { label: 'L1 更新知识', value: '秒级 · 经验记忆库', status: 'good' },
              { label: 'L2 更新指令', value: '小时级 · Skill/Prompt', status: 'good' },
              { label: 'L3 更新程序', value: '天级 · 工具与验证器', status: 'good' },
              { label: 'L4 更新参数', value: '周级 · SFT / RL', status: 'neutral' },
            ],
            legend: [
              { color: P.green, label: '轻量高频在线进化' },
              { color: P.violet, label: '深层离线权重进化' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '从运行轨迹出发的四层持续进化闭环（由轻到重）',
              nodes: [
                { id: 'tr', x: 165, y: 270, label: '生产运行轨迹', sublabel: '成功案例 + 失败信号', icon: 'eye', tone: 'blue', size: 'lg', active: true },
                { id: 'l1', x: 545, y: 100, label: '1. 更新知识与记忆', sublabel: '案例库 / 避坑笔记（毫秒生效）', icon: 'database', tone: 'green', size: 'lg' },
                { id: 'l2', x: 545, y: 215, label: '2. 更新指令与 Skill', sublabel: '失败反思 → 迭代 SOP 剧本', icon: 'file', tone: 'blue', size: 'lg' },
                { id: 'l3', x: 545, y: 330, label: '3. 更新工具与程序', sublabel: '固化脚本 / 补齐回归单测', icon: 'code', tone: 'orange', size: 'lg' },
                { id: 'l4', x: 545, y: 445, label: '4. 更新模型参数', sublabel: '筛选高价值轨迹回灌 SFT/RL', icon: 'sparkles', tone: 'violet', size: 'lg' },
                { id: 'ev', x: 890, y: 270, label: '评估门禁验收', sublabel: '防退化才合并', icon: 'shield', tone: 'rose', size: 'sm' },
              ],
              edges: [
                { from: 'tr', to: 'l1', packetColor: 'green', status: 'active' },
                { from: 'tr', to: 'l2', packetColor: 'blue', status: 'active' },
                { from: 'tr', to: 'l3', packetColor: 'orange' },
                { from: 'tr', to: 'l4', packetColor: 'violet' },
                { from: 'l1', to: 'ev', packetColor: 'green' },
                { from: 'l2', to: 'ev', packetColor: 'blue' },
                { from: 'l3', to: 'ev', packetColor: 'orange' },
                { from: 'l4', to: 'ev', packetColor: 'violet' },
              ],
            },
          },
          {
            stepNumber: 2,
            shortLabel: '何时升级多 Agent',
            badge: 'INSIGHT',
            title: '什么时候多个 Agent 能比一个做得更好？',
            takeaway: '可独立验证的子任务能并行处理，收益要足以抵消分工与汇总成本。',
            paragraphs: [
              '别为了“炫酷架构”强行拆出 5 个角色互相寒暄！如果一个单 Agent 在单个清晰上下文里能顺畅搞定，拆成多 Agent 只会增加通信损耗和信息衰减。',
              '原书总结了多 Agent **真正产生净收益的 3 个硬理由**：① **上下文隔离**（每个子任务会读几万行日志，必须隔离在各自干净窗口里，只把浓缩结论交回主控）；② **真正并行提速**（多个独立模块同时探索/编码/审查）；③ **安全与视角独立**（写代码者与独立审查者分离，避免自吹自擂）。',
            ],
            kpis: [
              { label: '核心收益 1', value: '隔离噪声保主窗', status: 'good' },
              { label: '核心收益 2', value: '多路并行缩短耗时', status: 'good' },
              { label: '核心收益 3', value: '独立视角交叉核验', status: 'good' },
              { label: '反模式警惕', value: '为拆而拆徒增通信税', status: 'bad' },
            ],
            legend: [
              { color: P.green, label: '清爽的主控上下文' },
              { color: P.blue, label: '隔离的子代理窗口' },
            ],
            scene: {
              kind: 'tree',
              title: '上下文隔离威力：主控派发 3 个独立子 Agent 并行探索，仅收回浓缩结论',
              nodes: [
                { id: 'lead', tag: 'ORCHESTRATOR', x: 310, y: 85, kind: 'agent', label: '主协调 Agent', sublabel: '仅保留清晰全局计划', status: 'highlight' },
                { id: 's1', tag: 'SUB-1', x: 115, y: 245, parentId: 'lead', kind: 'subagent', label: '调研员 Subagent', sublabel: '消耗 45k 读完文档', status: 'active' },
                { id: 's2', tag: 'SUB-2', x: 310, y: 245, parentId: 'lead', kind: 'subagent', label: '编码员 Subagent', sublabel: '独立分支改代码+单测', status: 'active' },
                { id: 's3', tag: 'SUB-3', x: 505, y: 245, parentId: 'lead', kind: 'eval', label: '独立审查 Subagent', sublabel: '无偏见 Code Review', status: 'new' },
                { id: 'ret', tag: 'SYNTHESIS', x: 310, y: 425, kind: 'summary', label: '只回传 1.5k 结构化结论', sublabel: '120k 中间杂讯全部留在子窗口销毁', status: 'highlight' },
              ],
              edges: [
                { from: 's1', to: 'ret', kind: 'summary_link', label: '500 tok 摘要', animated: true },
                { from: 's2', to: 'ret', kind: 'summary_link', label: 'Diff + 测试绿灯', animated: true },
                { from: 's3', to: 'ret', kind: 'summary_link', label: '审查清单', animated: true },
              ],
              terminal: {
                title: 'multi_agent_context_budget.log',
                lines: [
                  { id: '1', text: '[Lead] dispatch 3 isolated workers...' },
                  { id: '2', text: '[Sub-1] read 18 files (45,200 tok) -> summary(480 tok)', muted: true },
                  { id: '3', text: '[Sub-2] edit + pytest (38,900 tok) -> patch + PASS', muted: true },
                  { id: '4', text: '[Sub-3] diff audit    (21,400 tok) -> 0 blockers', muted: true },
                  { id: '5', text: '-------------------------------------------', muted: true },
                  { id: '6', text: 'Total worker tokens processed : 105,500 tok', highlight: true },
                  { id: '7', text: 'Lead window tokens consumed   :   3,200 tok (省 97%!)', highlight: true },
                ],
              },
            },
          },
          {
            stepNumber: 3,
            shortLabel: '共享 vs 隔离拓扑',
            badge: 'MECHANISM',
            title: '协作时应该共享还是隔离上下文？',
            takeaway: '需要连续处理同一状态时共享上下文，可以独立探索时只交换任务和结论。',
            paragraphs: [
              '书中按“上下文是否共享”把多 Agent 分成两大类：',
              '- **共享上下文（如 Sequential Handoff / 阶段切换）**：对话历史依次交给不同阶段专家，信息零损耗；\n- **隔离上下文（如 `dsh-superagent` 线程/待办/独立工作区交接订阅）**：各子 Agent 互不污染窗口；v3.0 还补充了**竞速分支（Racing Branches）**模式——多条思路并行探索，一旦某分支率先通过验收即登记获选结果并取消其余工作，用可控算力换取确定交付。',
            ],
            kpis: [
              { label: '共享上下文', value: '零信息丢损 · 适合接力', status: 'good' },
              { label: '隔离上下文', value: '高并行 · 抗窗口爆炸', status: 'good' },
              { label: '共享工件载体', value: 'Git 分支 / 共享黑板', status: 'good' },
              { label: '协作契约', value: '明确定义完成标准', status: 'warn' },
            ],
            legend: [
              { color: P.blue, label: '共享上下文接力 (Handoff)' },
              { color: P.green, label: '隔离上下文并行 (Worker)' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '多 Agent 两大协作拓扑对照',
              zones: [
                { x: 40, y: 68, w: 435, h: 420, label: '流派 A：共享上下文接力（Sequential Handoff）', tone: 'blue' },
                { x: 515, y: 68, w: 445, h: 420, label: '流派 B：隔离上下文委派（Orchestrator-Workers）', tone: 'green' },
              ],
              nodes: [
                { id: 'h1', x: 255, y: 155, label: '阶段 1：规划专家', sublabel: '共享完整消息历史', icon: 'user', tone: 'blue', size: 'lg' },
                { id: 'h2', x: 255, y: 280, label: '阶段 2：执行专家', sublabel: '继承上下文无损接力', icon: 'wrench', tone: 'violet', size: 'lg' },
                { id: 'h3', x: 255, y: 405, label: '阶段 3：验收专家', sublabel: '切换系统提示与工具集', icon: 'check', tone: 'green', size: 'lg' },
                { id: 'o0', x: 740, y: 155, label: '主协调者 (Lead)', sublabel: '拆解任务 & 写 Brief', icon: 'cpu', tone: 'green', size: 'lg', active: true },
                { id: 'w1', x: 625, y: 315, label: 'Worker A', sublabel: '隔离窗口 1', icon: 'terminal', tone: 'orange', size: 'sm' },
                { id: 'w2', x: 855, y: 315, label: 'Worker B', sublabel: '隔离窗口 2', icon: 'terminal', tone: 'orange', size: 'sm' },
                { id: 'bb', x: 740, y: 435, label: '共享工件 / Git 仓库', sublabel: '通过持久化产物同步', icon: 'database', tone: 'dark', size: 'md' },
              ],
              edges: [
                { from: 'h1', to: 'h2', label: 'Handoff', packetColor: 'blue', status: 'active' },
                { from: 'h2', to: 'h3', label: 'Handoff', packetColor: 'violet', status: 'active' },
                { from: 'o0', to: 'w1', label: 'Brief A', packetColor: 'green', status: 'active' },
                { from: 'o0', to: 'w2', label: 'Brief B', packetColor: 'green', status: 'active' },
                { from: 'w1', to: 'bb', packetColor: 'orange' },
                { from: 'w2', to: 'bb', packetColor: 'orange' },
              ],
            },
          },
          {
            stepNumber: 4,
            shortLabel: '协作失败模式',
            badge: 'PROBLEM',
            title: '怎样防止多个 Agent 重复工作或相互等待？',
            takeaway: '明确各自负责的任务、交付内容和停止条件，由协调者检查冲突与遗漏。',
            paragraphs: [
              '多个 Agent 协作时会出现单 Agent 不会遇到的问题：① **电话传话失真**（主控给子 Agent 的 Brief 漏掉关键约束，导致做偏）；② **并发写冲突**（两个编码子 Agent 同时改同一个文件互相覆盖）；③ **礼貌死循环**（Agent A 与 B 互相客套反复确认烧光预算）；④ **责任稀释**（互相以为对方做了验证）。',
              '解法直白而硬核：**独立工作副本（Git worktree/branch）防写冲突 + 结构化交接契约 + 全局步数/费用总预算 + 最终独立验收者**。',
            ],
            kpis: [
              { label: '防写冲突', value: '每 Worker 独立副本', status: 'good' },
              { label: '防传话失真', value: '结构化 Task Brief', status: 'good' },
              { label: '防客套死循环', value: '全局轮次/费用上限', status: 'good' },
              { label: '防责任稀释', value: '显式定义 Done 标准', status: 'good' },
            ],
            legend: [
              { color: P.rose, label: '典型多体失败模式' },
              { color: P.green, label: '对应工程防线' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '多 Agent 四大失败模式与对应架构防线',
              nodes: [
                { id: 'f1', x: 225, y: 120, label: '传话信息失真', sublabel: 'Brief 模糊漏约束', icon: 'alert', tone: 'rose', size: 'md' },
                { id: 'f2', x: 225, y: 225, label: '并发文件写冲突', sublabel: '多 Worker 互覆代码', icon: 'alert', tone: 'rose', size: 'md' },
                { id: 'f3', x: 225, y: 330, label: '对话客套死循环', sublabel: '相互推诿烧 Token', icon: 'alert', tone: 'rose', size: 'md' },
                { id: 'f4', x: 225, y: 435, label: '验收责任稀释', sublabel: '谁都没跑完整测试', icon: 'alert', tone: 'rose', size: 'md' },
                { id: 'd1', x: 735, y: 120, label: '结构化 Brief + 工件指针', sublabel: '给精确路径与硬验收标准', icon: 'check', tone: 'green', size: 'lg' },
                { id: 'd2', x: 735, y: 225, label: '独立 Worktree / 分支隔离', sublabel: '写完通过门禁再合并', icon: 'git-branch', tone: 'blue', size: 'lg', active: true },
                { id: 'd3', x: 735, y: 330, label: '树状汇报 + 全局预算池', sublabel: '禁止无界网状群聊', icon: 'shield', tone: 'violet', size: 'lg' },
                { id: 'd4', x: 735, y: 435, label: '独立 Verifier 终审', sublabel: '以客观测试绿灯为准', icon: 'scale', tone: 'orange', size: 'lg' },
              ],
              edges: [
                { from: 'f1', to: 'd1', packetColor: 'green', status: 'active' },
                { from: 'f2', to: 'd2', packetColor: 'blue', status: 'active' },
                { from: 'f3', to: 'd3', packetColor: 'violet', status: 'active' },
                { from: 'f4', to: 'd4', packetColor: 'orange', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 5,
            shortLabel: '全书学习路线',
            badge: 'INSIGHT',
            title: '模型、执行系统和评估怎样共同改进？',
            takeaway: '执行记录暴露失败原因，评估验证改动结果，再据此选择改进系统还是训练模型。',
            paragraphs: [
              '回头俯瞰整本《深入理解 AI Agent》：它由三幕构成——**第一幕（Ch 1–5）亲手造出一个强悍的单 Agent**；**第二幕（Ch 7–9）用评估、后训练与轨迹进化让它科学变强**；**第三幕（Ch 6 & 10）把它的感官扩展到多模态物理世界，并扩展成多 Agent 协作组织**。',
            ],
            kpis: [
              { label: '第一幕 Ch1–5', value: '构建可用 Agent', status: 'good' },
              { label: '第二幕 Ch7–9', value: '科学评估与进化', status: 'good' },
              { label: '第三幕 Ch6,10', value: '多模态与多体协同', status: 'good' },
              { label: '核心起点', value: 'LLM+上下文+工具', status: 'good' },
            ],
            legend: [
              { color: P.green, label: '第一幕：构建' },
              { color: P.violet, label: '第二幕：进化' },
              { color: P.blue, label: '第三幕：扩展' },
            ],
            scene: {
              kind: 'iso-flow',
              title: '《深入理解 AI Agent》全书三幕十章知识全景图',
              nodes: [
                { id: 'm1', x: 205, y: 270, label: '第一幕：构建 (Ch 1–5)', sublabel: 'Loop / Cache / 记忆RAG / 工具 / Coding', icon: 'wrench', tone: 'green', size: 'platform', active: true },
                { id: 'm2', x: 520, y: 155, label: '第二幕：进化 (Ch 7–9)', sublabel: '评估体系 / SFT & RL / 轨迹持续进化', icon: 'sparkles', tone: 'violet', size: 'lg' },
                { id: 'm3', x: 520, y: 385, label: '第三幕：扩展 (Ch 6 & 10)', sublabel: '异步 / 语音 / GUI / 机器人 / 多 Agent', icon: 'layers', tone: 'blue', size: 'lg' },
                { id: 'prod', x: 860, y: 270, label: '生产级智能体系统', sublabel: '可靠 · 可观测 · 可持续演进', icon: 'check', tone: 'dark', size: 'lg', badge: '全书目标' },
              ],
              edges: [
                { from: 'm1', to: 'm2', label: '先跑通再科学改进', packetColor: 'violet', status: 'active' },
                { from: 'm1', to: 'm3', label: '扩展感官与规模', packetColor: 'blue', status: 'active' },
                { from: 'm2', to: 'prod', packetColor: 'violet', status: 'active' },
                { from: 'm3', to: 'prod', packetColor: 'blue', status: 'active' },
              ],
            },
          },
          {
            stepNumber: 6,
            shortLabel: '全书终极决策',
            badge: 'RECAP',
            title: '第一个生产任务应该从哪里开始？',
            takeaway: '先选一个结果可核对的小任务，定义完成条件，再逐步增加工具和自主决策能力。',
            paragraphs: [
              '正如作者在书中所建议的：**“先把书看薄，再把书看厚，再把书看薄。”** 最好的消化方式，就是挑一个你自己的真实痛点，从 200 行核心 Loop 写起，用评估集和真实失败轨迹一步步把它长成可靠系统。',
            ],
            recapTable: [
              {
                question: '从零落地项目，第一步该做什么？',
                decision: '用 1–5 章做出最小 Coding/任务 Agent，不引入重框架',
                because: '亲手掌握循环、上下文前缀和工具回执，出问题才能一眼定位',
              },
              {
                question: '上线后感觉不稳定、偶尔犯低级错',
                decision: '用第 7 章建 20 条回归评估集 + 全链路 Trace 埋点',
                because: '没有评估与归因，一切提示词修改都是盲人摸象',
              },
              {
                question: '什么时候该上多 Agent 或自训练 RL？',
                decision: '只有当单上下文装不下/需并行时拆多体，榨干 Harness 后再训模型',
                because: '克制复杂度，把算力和研发精力花在真正卡脖子的瓶颈上',
              },
            ],
            kpis: [
              { label: '全书课程', value: '6 模块 12 课完结', status: 'good' },
              { label: '开源原书', value: 'bojieli/ai-agent-book', status: 'good' },
              { label: '配套实验', value: '109 个可复现实验', status: 'good' },
              { label: '速查入口', value: '顶部 Cheatsheet', status: 'good' },
            ],
            legend: [{ color: P.green, label: '恭喜通关全书架构图解！' }],
            scene: {
              kind: 'iso-flow',
              title: '从学习到生产落地的 4 步实践路径',
              nodes: [
                { id: 'p1', x: 150, y: 270, label: '1. 写极简 Loop', sublabel: 'Ch1–2 稳前缀', icon: 'code', tone: 'green', size: 'sm' },
                { id: 'p2', x: 380, y: 270, label: '2. 接检索与工具', sublabel: 'Ch3–5 沙箱验证', icon: 'wrench', tone: 'blue', size: 'sm' },
                { id: 'p3', x: 620, y: 270, label: '3. 建回归评测集', sublabel: 'Ch7–9 飞轮迭代', icon: 'scale', tone: 'violet', size: 'sm' },
                { id: 'p4', x: 860, y: 270, label: '4. 按需扩展多体', sublabel: 'Ch6 & 10 规模化', icon: 'sparkles', tone: 'orange', size: 'sm', active: true },
              ],
              edges: [
                { from: 'p1', to: 'p2', packetColor: 'green', status: 'active' },
                { from: 'p2', to: 'p3', packetColor: 'blue', status: 'active' },
                { from: 'p3', to: 'p4', packetColor: 'violet', status: 'active' },
              ],
            },
          },
        ],
      },
    ],
  },
];
