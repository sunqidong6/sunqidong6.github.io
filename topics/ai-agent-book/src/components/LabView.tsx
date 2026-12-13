import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FlaskConical,
  Search,
  Sliders,
  Terminal,
} from 'lucide-react';
import { REAL_KV_BENCHMARKS } from '../data/bookManifest';

export interface ExperimentItem {
  id: string;
  chapter: number;
  code: string;
  name: string;
  dirPath: string;
  githubUrl: string;
  statusIcon: string;
  kind: 'runnable' | 'repro' | 'design';
  summary: string;
  runCommand: string;
}

interface FeaturedSource {
  id: string;
  chapter: number;
  title: string;
  path: string;
  githubUrl: string;
  code: string;
}

interface LabViewProps {
  initialChapterFilter?: number;
  target?: string;
  onOpenBookChapter: (chapterId: string) => void;
}

// ----------------------------------------------------------------------------
// Playground 1: KV Cache Interactive Simulator + Real Kimi K2.6 Benchmarks
// ----------------------------------------------------------------------------
function KvCachePlayground() {
  const [turns, setTurns] = useState(16);
  const [tokensPerTurn, setTokensPerTurn] = useState(1800);
  const [dynamicTs, setDynamicTs] = useState(false);
  const [shuffleTools, setShuffleTools] = useState(false);
  const [tailStatusDelta, setTailStatusDelta] = useState(true);

  const systemTokens = 3200;
  const toolsTokens = 4000;
  const brokenPrefix = dynamicTs || shuffleTools;

  const stats = useMemo(() => {
    let totalPrompt = 0;
    let totalCached = 0;
    let totalFresh = 0;
    const deltaExtra = tailStatusDelta ? 140 : 0;

    for (let t = 1; t <= turns; t++) {
      const historyBefore = (t - 1) * (tokensPerTurn + deltaExtra);
      const currPrompt = systemTokens + toolsTokens + historyBefore + tokensPerTurn + deltaExtra;
      totalPrompt += currPrompt;

      if (t === 1) {
        totalFresh += currPrompt;
      } else if (brokenPrefix) {
        // Prefix mutates near position 0 -> only tiny system header before mutation survives
        const survived = dynamicTs ? 0 : systemTokens;
        totalCached += survived;
        totalFresh += currPrompt - survived;
      } else {
        const cached = systemTokens + toolsTokens + historyBefore;
        totalCached += cached;
        totalFresh += currPrompt - cached;
      }
    }

    const hitRate = totalPrompt > 0 ? Math.round((totalCached / totalPrompt) * 100) : 0;
    // Assume cached input costs 0.1x of fresh input ($2/1M fresh, $0.2/1M cached)
    const costDollars = (totalFresh * 2 + totalCached * 0.2) / 1_000_000;
    const noCacheDollars = (totalPrompt * 2) / 1_000_000;
    const savedPct = noCacheDollars > 0 ? Math.round((1 - costDollars / noCacheDollars) * 100) : 0;

    return { totalPrompt, totalCached, totalFresh, hitRate, costDollars, savedPct };
  }, [turns, tokensPerTurn, brokenPrefix, dynamicTs, tailStatusDelta]);

  return (
    <div className="lab-card">
      <div className="lab-card-head">
        <div>
          <span className="step-badge step-badge--MECHANISM">模拟数据 · 第 2 章</span>
          <h3 className="lab-card-title">KV Cache 与多轮费用</h3>
          <p className="lab-card-sub">
            这里假设稳定前缀全部复用，时间戳变化时全部重算，缓存输入按原价一折计费。下表单列原书{' '}
            <code className="inline-code">kimi-k2.6</code> 实测结果。
          </p>
        </div>
      </div>

      <div className="lab-controls-grid">
        <div className="lab-control-box">
          <label className="lab-slider-label">
            <span>对话轮次 (Turns)</span>
            <strong>{turns} 轮</strong>
          </label>
          <input
            type="range"
            min={2}
            max={40}
            value={turns}
            onChange={(e) => setTurns(Number(e.target.value))}
          />

          <label className="lab-slider-label">
            <span>每轮新增 Token（工具返回 + 回复）</span>
            <strong>{tokensPerTurn} tok</strong>
          </label>
          <input
            type="range"
            min={600}
            max={4000}
            step={200}
            value={tokensPerTurn}
            onChange={(e) => setTokensPerTurn(Number(e.target.value))}
          />

          <div className="lab-toggle-list">
            <label className="lab-checkbox">
              <input
                type="checkbox"
                checked={dynamicTs}
                onChange={(e) => setDynamicTs(e.target.checked)}
              />
              <span>❌ 在 System 头部写入秒级时间戳（击穿位置 0）</span>
            </label>
            <label className="lab-checkbox">
              <input
                type="checkbox"
                checked={shuffleTools}
                onChange={(e) => setShuffleTools(e.target.checked)}
              />
              <span>
                ❌ 每轮随机打乱 <code className="inline-code">tools[]</code> 定义顺序
              </span>
            </label>
            <label className="lab-checkbox">
              <input
                type="checkbox"
                checked={tailStatusDelta}
                onChange={(e) => setTailStatusDelta(e.target.checked)}
              />
              <span>✅ 状态栏以尾部 Delta 追加（不破坏前缀）</span>
            </label>
          </div>
        </div>

        <div className="lab-output-box">
          <div className="lab-kpi-mini-grid">
            <div className="kpi-chip">
              <span className="kpi-label">缓存 Token 占比</span>
              <strong
                className="kpi-value"
                style={{ color: stats.hitRate >= 70 ? 'var(--kpi-good)' : 'var(--kpi-bad)' }}
              >
                {stats.hitRate}%
              </strong>
            </div>
            <div className="kpi-chip">
              <span className="kpi-label">被迫重算 Fresh Input</span>
              <strong className="kpi-value">{(stats.totalFresh / 1000).toFixed(1)}k tok</strong>
            </div>
            <div className="kpi-chip">
              <span className="kpi-label">估算输入费用</span>
              <strong className="kpi-value">${stats.costDollars.toFixed(3)}</strong>
            </div>
            <div className="kpi-chip">
              <span className="kpi-label">相对无缓存节省</span>
              <strong className="kpi-value">{stats.savedPct}%</strong>
            </div>
          </div>

          <div className="lab-bar-meter">
            <div
              className="lab-bar-hit"
              style={{ width: `${stats.hitRate}%` }}
              title="缓存命中部分"
            >
              {stats.hitRate > 16 ? `命中 ${stats.hitRate}%` : ''}
            </div>
            <div
              className="lab-bar-miss"
              style={{ width: `${100 - stats.hitRate}%` }}
              title="重算部分"
            >
              {100 - stats.hitRate > 16 ? `重算 ${100 - stats.hitRate}%` : ''}
            </div>
          </div>

          <div className="lab-real-table-wrap">
            <div className="diff-kicker">
              原书实测对照（chapter2/kv-cache · kimi-k2.6 · 真实 JSON 日志）
            </div>
            <table className="recap-table">
              <thead>
                <tr>
                  <th>对照组</th>
                  <th>缓存 / 输入 Token</th>
                  <th>命中请求 / 轮次</th>
                  <th>总耗时</th>
                  <th>每轮 TTFT (s)</th>
                </tr>
              </thead>
              <tbody>
                {REAL_KV_BENCHMARKS.map((b) => (
                  <tr key={b.key}>
                    <td>
                      <strong>{b.label}</strong>
                    </td>
                    <td>{b.cachedTokens}/{b.promptTokens} ({(100 * b.cachedTokens / b.promptTokens).toFixed(1)}%)</td>
                    <td>{b.cacheHits}/{b.iterations}</td>
                    <td>{b.totalTimeSec}s</td>
                    <td>{b.ttftPerIteration.join(' / ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Playground 2: Hybrid RAG + RRF Interactive Ranking Lab
// ----------------------------------------------------------------------------
const RRF_SCENARIOS = [
  {
    id: 'err',
    query: 'ERR_40912 退款接口幂等失败怎么排查？',
    docs: [
      { id: 'D1', title: '订单错误码字典：ERR_40912 幂等键冲突排查步骤', denseRank: 5, bm25Rank: 1 },
      { id: 'D2', title: '电商退款政策 FAQ：签收 7 天内无理由全额退', denseRank: 1, bm25Rank: 6 },
      { id: 'D3', title: '支付网关重试与 Idempotency-Key 设计规范', denseRank: 2, bm25Rank: 2 },
      { id: 'D4', title: '客服退款工单审批流转 SOP', denseRank: 3, bm25Rank: 5 },
      { id: 'D5', title: '历史故障复盘：2025-11 退款超时与 ERR_40912 根因', denseRank: 4, bm25Rank: 3 },
    ],
  },
  {
    id: 'kv',
    query: '为什么在 system prompt 加时间戳会让 Agent 变慢？',
    docs: [
      { id: 'K1', title: 'Ch2: Chat Template 序列化与 KV Cache 严格前缀匹配', denseRank: 1, bm25Rank: 2 },
      { id: 'K2', title: 'chapter2/kv-cache 实验日志：dynamic_system 耗时分析', denseRank: 3, bm25Rank: 1 },
      { id: 'K3', title: 'Transformer 因果注意力矩阵与显存优化入门', denseRank: 2, bm25Rank: 5 },
      { id: 'K4', title: 'Agent 状态栏尾部 Delta 追加与系统时间注入技巧', denseRank: 4, bm25Rank: 3 },
      { id: 'K5', title: '多供应商 API 限流与重试退避策略', denseRank: 5, bm25Rank: 4 },
    ],
  },
];

function RrfFusionPlayground() {
  const [scenarioId, setScenarioId] = useState('err');
  const [rrfK, setRrfK] = useState(60);
  const [denseWeight, setDenseWeight] = useState(50);

  const scenario = RRF_SCENARIOS.find((s) => s.id === scenarioId) ?? RRF_SCENARIOS[0];
  const bm25Weight = 100 - denseWeight;

  const ranked = useMemo(() => {
    const wD = denseWeight / 100;
    const wB = bm25Weight / 100;
    return scenario.docs
      .map((d) => {
        const score = wD / (rrfK + d.denseRank) + wB / (rrfK + d.bm25Rank);
        return { ...d, score };
      })
      .sort((a, b) => b.score - a.score);
  }, [scenario, rrfK, denseWeight, bm25Weight]);

  return (
    <div className="lab-card">
      <div className="lab-card-head">
        <div>
          <span className="step-badge step-badge--SOLUTION">模拟数据 · 第 3 章</span>
          <h3 className="lab-card-title">混合检索 RRF 倒数排名融合实验台</h3>
          <p className="lab-card-sub">
            调节 Dense（语义）与 BM25（词法）权重和平滑常数 <code className="inline-code">k</code>，实时观察纯向量搜索漏掉的精确错误码如何通过 RRF 翻盘升至前列。
          </p>
        </div>
      </div>

      <div className="lab-controls-grid">
        <div className="lab-control-box">
          <div className="diff-kicker">选择测试查询</div>
          <div className="lab-pill-row">
            {RRF_SCENARIOS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`stage-ctrl-btn ${scenarioId === s.id ? 'stage-ctrl-btn--active' : ''}`}
                onClick={() => setScenarioId(s.id)}
              >
                {s.query}
              </button>
            ))}
          </div>

          <label className="lab-slider-label">
            <span>
              权重配比：Dense {denseWeight}% / BM25 {bm25Weight}%
            </span>
          </label>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={denseWeight}
            onChange={(e) => setDenseWeight(Number(e.target.value))}
          />

          <label className="lab-slider-label">
            <span>RRF 平滑常数 k（默认 60）</span>
            <strong>k = {rrfK}</strong>
          </label>
          <input
            type="range"
            min={5}
            max={120}
            step={5}
            value={rrfK}
            onChange={(e) => setRrfK(Number(e.target.value))}
          />
        </div>

        <div className="lab-output-box">
          <div className="lab-rank-list">
            {ranked.map((doc, idx) => (
              <div
                key={doc.id}
                className={`lab-rank-row ${idx === 0 ? 'lab-rank-row--top' : ''}`}
              >
                <span className="lab-rank-num">#{idx + 1}</span>
                <div className="lab-rank-body">
                  <div className="lab-rank-title">{doc.title}</div>
                  <div className="lab-rank-meta">
                    Dense #{doc.denseRank} · BM25 #{doc.bm25Rank} · RRF = {(doc.score * 1000).toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Playground 3: Context Compression Cut-Point Safety Lab
// ----------------------------------------------------------------------------
const SAMPLE_MSGS = [
  { idx: 0, role: 'system', label: 'System Prompt', tokens: 1800, pair: 0 },
  { idx: 1, role: 'user', label: 'U1: 帮我排查线上 502', tokens: 300, pair: 0 },
  { idx: 2, role: 'assistant', label: 'A1: call grep_logs()', tokens: 450, pair: 1 },
  { idx: 3, role: 'tool', label: 'T1: 3,200 行报错日志', tokens: 6400, pair: 1 },
  { idx: 4, role: 'assistant', label: 'A2: call read_nginx()', tokens: 350, pair: 2 },
  { idx: 5, role: 'tool', label: 'T2: nginx.conf 内容', tokens: 2900, pair: 2 },
  { idx: 6, role: 'assistant', label: 'A3: 定位超时并建议改配置', tokens: 600, pair: 0 },
  { idx: 7, role: 'user', label: 'U2: 顺便帮我改掉并跑测试', tokens: 260, pair: 0 },
  { idx: 8, role: 'assistant', label: 'A4: call edit_file()', tokens: 420, pair: 3 },
  { idx: 9, role: 'tool', label: 'T4: patch applied ✓', tokens: 380, pair: 3 },
];

function CutPointPlayground() {
  const [keepRecent, setKeepRecent] = useState(5);
  const [safeMode, setSafeMode] = useState(true);

  const rawCut = Math.max(1, SAMPLE_MSGS.length - keepRecent);
  let actualCut = rawCut;
  if (safeMode) {
    while (actualCut > 1 && SAMPLE_MSGS[actualCut].role === 'tool') {
      actualCut -= 1;
    }
  }

  const brokenPair = SAMPLE_MSGS[actualCut]?.role === 'tool';
  const freedTokens = SAMPLE_MSGS.slice(1, actualCut).reduce((s, m) => s + m.tokens, 0);

  return (
    <div className="lab-card">
      <div className="lab-card-head">
        <div>
          <span className="step-badge step-badge--PROBLEM">模拟数据 · 第 2 章</span>
          <h3 className="lab-card-title">上下文压缩：安全截断点（防拆散 Tool 配对）实验台</h3>
          <p className="lab-card-sub">
            拖动保留窗口滑块并切换“安全逆向回退”开关，观察硬截断落在 <code className="inline-code">tool</code> 结果上时为何会直接触发 API 400 报错。
          </p>
        </div>
      </div>

      <div className="lab-cut-controls">
        <label className="lab-slider-label" style={{ flex: 1 }}>
          <span>保留最近消息条数 (keep_recent)</span>
          <strong>{keepRecent} 条</strong>
        </label>
        <input
          type="range"
          min={1}
          max={8}
          value={keepRecent}
          onChange={(e) => setKeepRecent(Number(e.target.value))}
          style={{ width: 220 }}
        />
        <label className="lab-checkbox">
          <input
            type="checkbox"
            checked={safeMode}
            onChange={(e) => setSafeMode(e.target.checked)}
          />
          <span>
            启用 <code className="inline-code">find_safe_cut_index</code> 逆向保护
          </span>
        </label>
      </div>

      <div className="lab-msg-strip">
        {SAMPLE_MSGS.map((m) => {
          const isSystem = m.idx === 0;
          const isDropped = !isSystem && m.idx < actualCut;
          const isCutHere = m.idx === actualCut;
          return (
            <div
              key={m.idx}
              className={[
                'lab-msg-chip',
                isSystem ? 'lab-msg-chip--sys' : '',
                isDropped ? 'lab-msg-chip--drop' : 'lab-msg-chip--keep',
                isCutHere ? 'lab-msg-chip--cut' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <div className="lab-msg-role">
                #{m.idx} · {m.role}
                {m.pair > 0 ? ` [pair#${m.pair}]` : ''}
              </div>
              <div className="lab-msg-text">{m.label}</div>
              <div className="lab-msg-tok">{m.tokens} tok</div>
            </div>
          );
        })}
      </div>

      <div className={`callout-card ${brokenPair ? 'callout-card--warn' : 'callout-card--tip'}`}>
        <div className="callout-title">
          {brokenPair ? <AlertTriangle size={14} /> : <Check size={14} />}
          <span>
            {brokenPair
              ? `API 400 报错！截断点 #${actualCut} 切在了孤立的 tool_result 上（对应的 assistant tool_call 被丢弃）`
              : `截断安全 ✓：在 #${actualCut} 处切分，所有 tool_call + tool_result 成对完整，预计折叠释放 ${(freedTokens / 1000).toFixed(1)}k Token`}
          </span>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Playground 4: Eval pass^k & Statistical Significance Calculator
// ----------------------------------------------------------------------------
function EvalSignificancePlayground() {
  const [pPct, setPPct] = useState(85);
  const [kTrials, setKTrials] = useState(5);
  const [sampleN, setSampleN] = useState(30);
  const [deltaPct, setDeltaPct] = useState(8);

  const p = pPct / 100;
  const passHatK = Math.pow(p, kTrials) * 100;
  const passAtK = (1 - Math.pow(1 - p, kTrials)) * 100;

  // Approximate 2-proportion z-test for paired/independent intuition
  const p2 = Math.min(0.999, (pPct + deltaPct) / 100);
  const se = Math.sqrt((p * (1 - p) + p2 * (1 - p2)) / Math.max(1, sampleN));
  const zScore = se > 0 ? (p2 - p) / se : 0;
  const significant = zScore >= 1.96;
  const ci95 = Math.round(1.96 * Math.sqrt((p * (1 - p)) / Math.max(1, sampleN)) * 1000) / 10;

  return (
    <div className="lab-card">
      <div className="lab-card-head">
        <div>
          <span className="step-badge step-badge--INSIGHT">模拟数据 · 第 7 章</span>
          <h3 className="lab-card-title">
            评估稳定性 <code className="inline-code">pass^k</code> 与统计显著性检验台
          </h3>
          <p className="lab-card-sub">
            体验原书第 7 章核心警钟：为什么单次 85% 成功率连跑 5 次只剩 44%，以及“小评测集涨了 8%”何时只是随机噪声。
          </p>
        </div>
      </div>

      <div className="lab-controls-grid">
        <div className="lab-control-box">
          <label className="lab-slider-label">
            <span>单次成功率 p</span>
            <strong>{pPct}%</strong>
          </label>
          <input type="range" min={50} max={99} value={pPct} onChange={(e) => setPPct(Number(e.target.value))} />

          <label className="lab-slider-label">
            <span>连续执行次数 k</span>
            <strong>k = {kTrials}</strong>
          </label>
          <input type="range" min={1} max={10} value={kTrials} onChange={(e) => setKTrials(Number(e.target.value))} />

          <label className="lab-slider-label">
            <span>评测集样本量 N</span>
            <strong>N = {sampleN} 题</strong>
          </label>
          <input type="range" min={10} max={300} step={10} value={sampleN} onChange={(e) => setSampleN(Number(e.target.value))} />

          <label className="lab-slider-label">
            <span>新版本宣称涨分 +Δ</span>
            <strong>+{deltaPct}%</strong>
          </label>
          <input type="range" min={1} max={25} value={deltaPct} onChange={(e) => setDeltaPct(Number(e.target.value))} />
        </div>

        <div className="lab-output-box">
          <div className="lab-kpi-mini-grid">
            <div className="kpi-chip">
              <span className="kpi-label">pass@{kTrials}（至少成 1 次）</span>
              <strong className="kpi-value">{passAtK.toFixed(1)}%</strong>
            </div>
            <div className="kpi-chip">
              <span className="kpi-label">pass^{kTrials}（连成 {kTrials} 次）</span>
              <strong
                className="kpi-value"
                style={{ color: passHatK >= 70 ? 'var(--kpi-good)' : 'var(--kpi-bad)' }}
              >
                {passHatK.toFixed(1)}%
              </strong>
            </div>
            <div className="kpi-chip">
              <span className="kpi-label">95% 置信误差区间</span>
              <strong className="kpi-value">±{ci95}%</strong>
            </div>
            <div className="kpi-chip">
              <span className="kpi-label">Z 统计量（阈值 1.96）</span>
              <strong className="kpi-value">{zScore.toFixed(2)}</strong>
            </div>
          </div>

          <div className={`callout-card ${significant ? 'callout-card--tip' : 'callout-card--warn'}`}>
            <div className="callout-title">
              <span>
                {significant
                  ? `统计显著（p < 0.05）：在 N=${sampleN} 题上提升 +${deltaPct}% 大概率是真实改进`
                  : `不显著（Z=${zScore.toFixed(2)} < 1.96）：样本量 N=${sampleN} 下 +${deltaPct}% 很可能只是随机波动！`}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Main LabView Container
// ----------------------------------------------------------------------------
const simulators = [
  { id: 'kv', name: 'KV Cache', Component: KvCachePlayground },
  { id: 'rrf', name: 'RRF 融合', Component: RrfFusionPlayground },
  { id: 'cut', name: '压缩截断点', Component: CutPointPlayground },
  { id: 'eval', name: '评估显著性', Component: EvalSignificancePlayground },
];

export function LabView({ initialChapterFilter = 0, target, onOpenBookChapter }: LabViewProps) {
  const [subTab, setSubTab] = useState<'playgrounds' | 'catalog' | 'code'>(
    initialChapterFilter > 0 ? 'catalog' : 'playgrounds',
  );
  const [experiments, setExperiments] = useState<ExperimentItem[]>([]);
  const [featuredCode, setFeaturedCode] = useState<FeaturedSource[]>([]);
  const [chapterFilter, setChapterFilter] = useState(initialChapterFilter);
  const [kindFilter, setKindFilter] = useState<'all' | 'runnable' | 'repro' | 'design'>('all');
  const [search, setSearch] = useState('');
  const [activeCodeId, setActiveCodeId] = useState('ch2-kv');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (target && experiments.some(exp => exp.id === target)) {
      document.getElementById(target)?.scrollIntoView({ block: 'center' });
    }
  }, [target, experiments]);

  useEffect(() => {
    fetch('./book-data/experiments.json')
      .then((r) => (r.ok ? r.json() : { experiments: [], featuredCode: [] }))
      .then((data: { experiments: ExperimentItem[]; featuredCode: FeaturedSource[] }) => {
        setExperiments(data.experiments ?? []);
        setFeaturedCode(data.featuredCode ?? []);
      })
      .catch(() => {
        // ignore
      });
  }, []);

  const filteredExperiments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return experiments.filter((e) => {
      if (chapterFilter > 0 && e.chapter !== chapterFilter) return false;
      if (kindFilter !== 'all' && e.kind !== kindFilter) return false;
      if (q && !`${e.code} ${e.name} ${e.summary} ${e.dirPath}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [experiments, chapterFilter, kindFilter, search]);

  const activeSource =
    featuredCode.find((f) => f.id === activeCodeId) ?? featuredCode[0];

  const copyCmd = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <main className="cheatsheet-shell" aria-label="互动参数实验台与全书实验档案">
      <div className="cheatsheet-container">
        <div className="cheatsheet-hero">
          <div className="cheatsheet-hero-top">
            <div>
              <div className="cheatsheet-kicker">
                INTERACTIVE PLAYGROUNDS &amp; {experiments.length || '…'} COMPANION EXPERIMENTS
              </div>
              <h1 className="cheatsheet-h1">互动机制实验台 &amp; 原书配套实验档案</h1>
              <p className="cheatsheet-lead">
                在浏览器里直接拨动 KV Cache、RRF 融合、截断点保护与 <code className="inline-code">pass^k</code> 参数观察模拟结果，或检索原书全 10 章配套实验命令与核心 Python 源码。
              </p>
            </div>
          </div>

          <nav className="lab-shortcuts" aria-label="模拟器直达">
            {simulators.map(({ id, name }) => (
              <button type="button" className="icon-btn" key={id} onClick={() => {
                setSubTab('playgrounds');
                requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
              }}>
                <Sliders size={14} /> {name}
              </button>
            ))}
          </nav>
          <div className="mode-tabs" style={{ alignSelf: 'flex-start' }}>
            <button
              type="button"
              className={`mode-tab ${subTab === 'playgrounds' ? 'mode-tab--active' : ''}`}
              onClick={() => setSubTab('playgrounds')}
            >
              <Sliders size={13} />
              <span>互动模拟器</span>
            </button>
            <button
              type="button"
              className={`mode-tab ${subTab === 'catalog' ? 'mode-tab--active' : ''}`}
              onClick={() => setSubTab('catalog')}
            >
              <FlaskConical size={13} />
              <span>实验目录 ({experiments.length})</span>
            </button>
            <button
              type="button"
              className={`mode-tab ${subTab === 'code' ? 'mode-tab--active' : ''}`}
              onClick={() => setSubTab('code')}
            >
              <Code2 size={13} />
              <span>实验源码 ({featuredCode.length})</span>
            </button>
          </div>
        </div>

        {subTab === 'playgrounds' && (
          <div className="lab-stack">
            {simulators.map(({ id, Component }) => (
              <section id={id} key={id}><Component /></section>
            ))}
          </div>
        )}

        {subTab === 'catalog' && (
          <div className="cs-section">
            <div className="lab-filter-bar">
              <div className="lab-chapter-pills">
                <button
                  type="button"
                  className={`anchor-pill ${chapterFilter === 0 ? 'anchor-pill--active' : ''}`}
                  onClick={() => setChapterFilter(0)}
                >
                  全部 10 章
                </button>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`anchor-pill ${chapterFilter === n ? 'anchor-pill--active' : ''}`}
                    onClick={() => setChapterFilter(n)}
                  >
                    Ch {n}
                  </button>
                ))}
              </div>

              <div className="lab-search-row">
                <div className="lab-search-box">
                  <Search size={14} />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="过滤实验编号、目录名或关键词…"
                  />
                </div>
                <select
                  className="lab-select"
                  value={kindFilter}
                  onChange={(e) => setKindFilter(e.target.value as typeof kindFilter)}
                >
                  <option value="all">全部类型</option>
                  <option value="runnable">✅ 本地可运行</option>
                  <option value="repro">📖 外部复现轨道</option>
                  <option value="design">🚧 架构设计参照</option>
                </select>
              </div>
            </div>

            <div className="lab-exp-grid">
              {filteredExperiments.map((exp) => (
                <div key={exp.id} id={exp.id} data-target={exp.id === target} className="lab-exp-card">
                  <div className="cs-card-head">
                    <span className="step-badge step-badge--MECHANISM">
                      Ch {exp.chapter} · {exp.code}
                    </span>
                    <span className="cs-card-badge">{exp.statusIcon}</span>
                  </div>
                  <div className="lab-exp-name">{exp.name}</div>
                  <p className="lab-exp-desc">{exp.summary}</p>
                  <div className="lab-exp-cmd">
                    <Terminal size={12} />
                    <code>{exp.runCommand}</code>
                  </div>
                  <div className="lab-exp-actions">
                    <button
                      type="button"
                      className="stage-ctrl-btn"
                      onClick={() => copyCmd(exp.id, exp.runCommand)}
                    >
                      {copiedId === exp.id ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedId === exp.id ? '已复制命令' : '复制运行命令'}</span>
                    </button>
                    <button
                      type="button"
                      className="stage-ctrl-btn"
                      onClick={() => onOpenBookChapter(`chapter${exp.chapter}`)}
                    >
                      <span>读第 {exp.chapter} 章</span>
                    </button>
                    <a
                      className="stage-ctrl-btn"
                      href={exp.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span>GitHub</span>
                      <ExternalLink size={11} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {subTab === 'code' && (
          <div className="cs-section">
            <div className="lab-pill-row">
              {featuredCode.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`stage-ctrl-btn ${activeSource?.id === item.id ? 'stage-ctrl-btn--active' : ''}`}
                  onClick={() => setActiveCodeId(item.id)}
                >
                  {item.title}
                </button>
              ))}
            </div>

            {activeSource && (
              <div className="book-code-wrap">
                <div className="book-code-bar">
                  <span>{activeSource.path}</span>
                  <div className="source-drawer-actions">
                    <button
                      type="button"
                      className="source-action-btn"
                      onClick={() => copyCmd(activeSource.id, activeSource.code)}
                    >
                      {copiedId === activeSource.id ? <Check size={11} /> : <Copy size={11} />}
                      <span>{copiedId === activeSource.id ? '已复制' : '复制源码'}</span>
                    </button>
                    <a
                      className="source-action-btn"
                      href={activeSource.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span>在 GitHub 查看完整文件</span>
                      <ExternalLink size={10} />
                    </a>
                  </div>
                </div>
                <pre className="book-code-pre" style={{ maxHeight: 560 }}>
                  <code>{activeSource.code}</code>
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
