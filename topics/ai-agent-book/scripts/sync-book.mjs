import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// This script lives at <topic>/scripts/sync-book.mjs, so the topic root is one level up.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// The upstream book checkout (github.com/bojieli/ai-agent-book) must be passed
// explicitly via the first CLI argument or the AGENT_BOOK_SRC env var. There is
// intentionally no hard-coded machine-specific path or temporary directory.
const SRC_ARG = process.argv[2] || process.env.AGENT_BOOK_SRC || '';
if (!SRC_ARG) {
  console.error(
    [
      'Usage: node scripts/sync-book.mjs <path-to-ai-agent-book>',
      '       AGENT_BOOK_SRC=<path-to-ai-agent-book> node scripts/sync-book.mjs',
      '',
      'Clone the upstream book first, for example:',
      '  git clone --depth 1 https://github.com/bojieli/ai-agent-book /path/to/ai-agent-book',
    ].join('\n'),
  );
  process.exit(2);
}
const SRC = path.resolve(SRC_ARG);
if (!fs.existsSync(path.join(SRC, 'book'))) {
  console.error(`[sync-book] Invalid book source (missing "book/" directory): ${SRC}`);
  process.exit(2);
}

const OUT_DIR = path.join(ROOT, 'public', 'book-data');
const OUT_CH = path.join(OUT_DIR, 'chapters');
const OUT_IMG = path.join(OUT_DIR, 'images');

fs.mkdirSync(OUT_CH, { recursive: true });
fs.mkdirSync(OUT_IMG, { recursive: true });

// 1. Keep the revised edition together (including figures not yet linked).
const revised = path.join(SRC, 'book', 'images', 'revised');
if (!fs.existsSync(revised)) throw new Error('Missing book/images/revised');
const IMAGE_EXT = /\.(svg|png|jpg|jpeg|webp|gif)$/i;
let imgCount = 0;
function copyImagesRecursive(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name === '.DS_Store') continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyImagesRecursive(srcPath, destPath);
    } else if (entry.isFile() && IMAGE_EXT.test(entry.name)) {
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.copyFileSync(srcPath, destPath);
      imgCount += 1;
    }
  }
}
copyImagesRecursive(revised, path.join(OUT_IMG, 'revised'));

// 2. Parse all 12 book markdown docs (intro + ch1..10 + afterword)
const BOOK_DOCS = [
  { id: 'introduction', file: 'introduction.md', num: 0, short: '引言' },
  { id: 'chapter1', file: 'chapter1.md', num: 1, short: '第 1 章' },
  { id: 'chapter2', file: 'chapter2.md', num: 2, short: '第 2 章' },
  { id: 'chapter3', file: 'chapter3.md', num: 3, short: '第 3 章' },
  { id: 'chapter4', file: 'chapter4.md', num: 4, short: '第 4 章' },
  { id: 'chapter5', file: 'chapter5.md', num: 5, short: '第 5 章' },
  { id: 'chapter6', file: 'chapter6.md', num: 6, short: '第 6 章' },
  { id: 'chapter7', file: 'chapter7.md', num: 7, short: '第 7 章' },
  { id: 'chapter8', file: 'chapter8.md', num: 8, short: '第 8 章' },
  { id: 'chapter9', file: 'chapter9.md', num: 9, short: '第 9 章' },
  { id: 'chapter10', file: 'chapter10.md', num: 10, short: '第 10 章' },
  { id: 'afterword', file: 'afterword.md', num: 11, short: '后记' },
];

function slugifyHeading(text, idx) {
  const clean = text
    .replace(/`[^`]*`/g, (m) => m.slice(1, -1))
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return clean ? `sec-${idx}-${clean.slice(0, 36)}` : `sec-${idx}`;
}

function parseBookMarkdown(md) {
  const lines = md.split(/\r?\n/);
  let title = '';
  const headings = [];
  let inCode = false;
  let secIdx = 0;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const h1 = line.match(/^#\s+(.+)$/);
    if (h1 && !title) {
      title = h1[1].replace(/\s*\{[^}]*\}\s*$/, '').trim();
      continue;
    }
    const h = line.match(/^(#{2,3})\s+(.+)$/);
    if (h) {
      secIdx++;
      const text = h[2].replace(/\s*\{[^}]*\}\s*$/, '').trim();
      headings.push({
        id: slugifyHeading(text, secIdx),
        level: h[1].length,
        text,
      });
    }
  }

  return { title, headings, charCount: md.length };
}

const bookChaptersMeta = [];
const referencedFigures = new Set();

for (const doc of BOOK_DOCS) {
  const fullPath = path.join(SRC, 'book', doc.file);
  if (!fs.existsSync(fullPath)) continue;
  const raw = fs.readFileSync(fullPath, 'utf8');
  for (const [, src] of raw.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
    const file = src.replace(/^\.\//, '');
    if (!file.startsWith('images/revised/') || !fs.existsSync(path.join(SRC, 'book', file))) {
      throw new Error('Missing or unexpected figure in ' + doc.file + ' — ' + file);
    }
    referencedFigures.add(file);
  }
  const parsed = parseBookMarkdown(raw);

  fs.writeFileSync(
    path.join(OUT_CH, `${doc.id}.json`),
    JSON.stringify(
      {
        id: doc.id,
        num: doc.num,
        short: doc.short,
        title: parsed.title || doc.short,
        headings: parsed.headings,
        markdown: raw,
      },
      null,
      0,
    ),
  );

  bookChaptersMeta.push({
    id: doc.id,
    num: doc.num,
    short: doc.short,
    title: parsed.title || doc.short,
    charCount: parsed.charCount,
    headingCount: parsed.headings.length,
    topSections: parsed.headings.filter((h) => h.level === 2).map((h) => ({ id: h.id, text: h.text })),
  });
}

// 3. Parse book/reference-answers.md into structured per-chapter quizzes
const ansRaw = fs.readFileSync(path.join(SRC, 'book', 'reference-answers.md'), 'utf8');
const quizzesByChapter = {};
const ansLines = ansRaw.split(/\r?\n/);
let curChNum = 0;
let curQ = null;

const CN_NUM = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
function flushQ() {
  if (curChNum > 0 && curQ) {
    const key = `chapter${curChNum}`;
    quizzesByChapter[key] ??= [];
    quizzesByChapter[key].push({
      id: `${key}-q${curQ.num}`,
      num: curQ.num,
      stars: curQ.stars,
      question: curQ.question.trim(),
      answer: curQ.answerLines.join('\n').trim(),
    });
  }
  curQ = null;
}

for (const line of ansLines) {
  const chMatch = line.match(/^##\s+第([一二三四五六七八九十]+)章/);
  if (chMatch) {
    flushQ();
    curChNum = CN_NUM[chMatch[1]] ?? 0;
    continue;
  }
  const qMatch = line.match(/^\*\*(\d+)\.\s*(?:\((★+)\))?\s*(.+?)\*\*\s*$/);
  if (qMatch && curChNum > 0) {
    flushQ();
    curQ = {
      num: parseInt(qMatch[1], 10),
      stars: qMatch[2] || '★★',
      question: qMatch[3],
      answerLines: [],
    };
    continue;
  }
  if (curQ) {
    const stripped = line.replace(/^>\s?/, '');
    if (stripped.trim() || curQ.answerLines.length > 0) {
      curQ.answerLines.push(stripped);
    }
  }
}
flushQ();

fs.writeFileSync(path.join(OUT_DIR, 'quizzes.json'), JSON.stringify(quizzesByChapter));

// 4. Parse all 10 chapter READMEs to extract the structured companion experiments catalog
const experiments = [];
for (let ch = 1; ch <= 10; ch++) {
  const readmePath = path.join(SRC, `chapter${ch}`, 'README.md');
  if (!fs.existsSync(readmePath)) continue;
  const md = fs.readFileSync(readmePath, 'utf8');
  const lines = md.split(/\r?\n/);

  for (const line of lines) {
    if (!line.trim().startsWith('|')) continue;
    const cols = line
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());
    if (cols.length < 4) continue;
    // Skip header/separator rows
    if (/^[-:]+$/.test(cols[0]) || cols[0] === '编号' || cols[0] === '实验') continue;
    // Match experiment table rows (id like 1-1, 2-3, 6-10, 7-1, 7-2)
    if (!/\d+-\d+/.test(cols[0]) && !/\[.+\]\(.+\)/.test(cols[1])) continue;

    const linkMatch = cols[1].match(/\[([^\]]+)\]\(([^)]+)\)/);
    const name = linkMatch ? linkMatch[1].trim() : cols[1].replace(/`/g, '').trim();
    const relHref = linkMatch ? linkMatch[2].trim() : '';
    const isExternal = /^https?:\/\//.test(relHref);
    const dirSlug = !isExternal ? relHref.replace(/\/README\.md$/i, '').replace(/\/$/, '') : '';
    const statusRaw = cols[2] || '';
    const kind = statusRaw.includes('✅')
      ? 'runnable'
      : statusRaw.includes('📖')
        ? 'repro'
        : statusRaw.includes('🚧')
          ? 'design'
          : 'runnable';
    const desc = cols[3].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

    experiments.push({
      id: `ch${ch}-${experiments.length + 1}`,
      chapter: ch,
      code: cols[0].replace(/`/g, ''),
      name,
      dirPath: dirSlug ? `chapter${ch}/${dirSlug}` : `chapter${ch}`,
      githubUrl: isExternal
        ? relHref
        : `https://github.com/bojieli/ai-agent-book/tree/main/chapter${ch}/${dirSlug}`,
      statusIcon: statusRaw || '✅',
      kind,
      summary: desc,
      runCommand:
        dirSlug && kind === 'runnable'
          ? `uv sync --locked --extra ch${ch} && uv run python chapter${ch}/${dirSlug}/main.py`
          : `uv sync --locked --extra ch${ch}`,
    });
  }
}

// 5. Extract REAL Kimi K2.6 KV Cache benchmark metrics from chapter2/kv-cache/result_*.json
const kvDir = path.join(SRC, 'chapter2', 'kv-cache');
const kvBenchmarks = [];
const KV_FILES = [
  { file: 'result_correct_20260718_kimi_k2_6.json', key: 'correct', label: '✅ 静态稳定前缀 (correct)' },
  { file: 'result_dynamic_system_20260718_kimi_k2_6.json', key: 'dynamic_system', label: '❌ 动态 System 时间戳' },
  { file: 'result_dynamic_profile_20260718_kimi_k2_6.json', key: 'dynamic_profile', label: '❌ 动态用户画像前置' },
  { file: 'result_shuffled_tools_20260718_kimi_k2_6.json', key: 'shuffled_tools', label: '❌ 每轮随机打乱 Tools 顺序' },
];

for (const item of KV_FILES) {
  const p = path.join(kvDir, item.file);
  if (!fs.existsSync(p)) continue;
  const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
  const m = raw.metrics || {};
  kvBenchmarks.push({
    key: item.key,
    label: item.label,
    model: raw.model || 'kimi-k2.6',
    iterations: m.iterations ?? 0,
    toolCalls: m.tool_calls ?? 0,
    promptTokens: m.prompt_tokens ?? 0,
    cachedTokens: m.cached_tokens ?? 0,
    completionTokens: m.completion_tokens ?? 0,
    cacheHits: m.cache_hits ?? 0,
    cacheMisses: m.cache_misses ?? 0,
    totalTimeSec: Number((m.total_time ?? 0).toFixed(2)),
    ttftPerIteration: (m.ttft_per_iteration ?? []).map((v) => Number(v.toFixed(2))),
  });
}

// 6. Embed 5 real companion Python source files for in-browser code preview
const FEATURED_SOURCES = [
  { id: 'ch1-context', chapter: 1, title: '实验 1-1 · 上下文消融 Agent', path: 'chapter1/context/agent.py' },
  { id: 'ch2-kv', chapter: 2, title: '实验 2-2 · KV Cache 对照实验', path: 'chapter2/kv-cache/agent.py' },
  { id: 'ch2-comp', chapter: 2, title: '实验 2-8 · 上下文压缩策略', path: 'chapter2/context-compression/compression_strategies.py' },
  { id: 'ch3-rrf', chapter: 3, title: '实验 3-6 · RRF 混合检索融合', path: 'chapter3/retrieval-pipeline/fusion.py' },
  { id: 'ch4-disc', chapter: 4, title: '实验 4-6 · 主动工具发现引擎', path: 'chapter4/active-tool-discovery/discovery.py' },
  { id: 'ch5-coding', chapter: 5, title: '实验 5-1 · Coding Agent 主循环', path: 'chapter5/coding-agent/agent.py' },
];

const featuredCode = FEATURED_SOURCES.map((f) => {
  const full = path.join(SRC, f.path);
  const code = fs.existsSync(full) ? fs.readFileSync(full, 'utf8').slice(0, 7500) : '';
  return {
    ...f,
    githubUrl: `https://github.com/bojieli/ai-agent-book/blob/main/${f.path}`,
    code,
  };
});

fs.writeFileSync(
  path.join(OUT_DIR, 'experiments.json'),
  JSON.stringify({ experiments, kvBenchmarks, featuredCode }),
);

// 7. Write lightweight static TypeScript manifest for instant UI rendering
const totalQuizCount = Object.values(quizzesByChapter).reduce((s, a) => s + a.length, 0);
const manifestTs = `// Auto-generated by scripts/sync-book.mjs from bojieli/ai-agent-book (Apache-2.0)

export interface BookChapterMeta {
  id: string;
  num: number;
  short: string;
  title: string;
  charCount: number;
  headingCount: number;
  topSections: { id: string; text: string }[];
}

export interface RealKvBenchmark {
  key: string;
  label: string;
  model: string;
  iterations: number;
  toolCalls: number;
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
  cacheHits: number;
  cacheMisses: number;
  totalTimeSec: number;
  ttftPerIteration: number[];
}

export const BOOK_STATS = {
  version: 'v3.0 中文教学修订版',
  chapters: 10,
  figures: ${referencedFigures.size},
  quizzes: ${totalQuizCount},
  experiments: ${experiments.length},
} as const;

export const BOOK_CHAPTERS_META: BookChapterMeta[] = ${JSON.stringify(bookChaptersMeta, null, 2)};

export const REAL_KV_BENCHMARKS: RealKvBenchmark[] = ${JSON.stringify(kvBenchmarks, null, 2)};

/** Maps each interactive Learn lesson slug to its primary chapter & section hint in the original book */
export const LESSON_TO_BOOK_MAP: Record<string, { chapterId: string; headingQuery: string; label: string }> = {
  'agent-equation': { chapterId: 'chapter1', headingQuery: '现代 Agent', label: '原书第 1 章 · 核心公式与 ReAct' },
  'harness-engineering': { chapterId: 'chapter1', headingQuery: 'Harness 工程', label: '原书第 1 章 · Harness 与护栏' },
  'kv-cache-loop': { chapterId: 'chapter2', headingQuery: 'KV Cache 友好', label: '原书第 2 章 · KV Cache 缓存设计' },
  'context-compression': { chapterId: 'chapter2', headingQuery: '上下文压缩', label: '原书第 2 章 · Skills 与上下文压缩' },
  'user-memory': { chapterId: 'chapter3', headingQuery: '用户记忆系统', label: '原书第 3 章 · 用户记忆与脱敏' },
  'agentic-rag': { chapterId: 'chapter3', headingQuery: 'RAG 基础', label: '原书第 3 章 · 混合检索与 Agentic RAG' },
  'tools-and-mcp': { chapterId: 'chapter4', headingQuery: '工具太多怎么办', label: '原书第 4 章 · 工具生态与主动发现' },
  'coding-agent': { chapterId: 'chapter5', headingQuery: 'Coding Agent', label: '原书第 5 章 · Coding Agent 与代码元能力' },
  'multimodal-async': { chapterId: 'chapter6', headingQuery: '异步与事件驱动', label: '原书第 6 章 · 异步与多模态扩展' },
  'agent-eval': { chapterId: 'chapter7', headingQuery: '评估指标', label: '原书第 7 章 · Agent 评估与显著性' },
  'post-training': { chapterId: 'chapter8', headingQuery: '四阶段全景', label: '原书第 8 章 · 模型后训练 SFT & RL' },
  'evolution-multi-agent': { chapterId: 'chapter10', headingQuery: '多 Agent', label: '原书第 9–10 章 · 持续进化与多 Agent' },
};
`;

fs.writeFileSync(path.join(ROOT, 'src', 'data', 'bookManifest.ts'), manifestTs);

console.log(
  JSON.stringify(
    {
      imagesCopied: imgCount,
      bookChapters: bookChaptersMeta.length,
      quizzes: totalQuizCount,
      experimentsParsed: experiments.length,
      kvBenchmarks: kvBenchmarks.length,
      featuredCode: featuredCode.length,
    },
    null,
    2,
  ),
);
