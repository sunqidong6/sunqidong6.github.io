import { Fragment, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { EXCERPTS } from '../data/course';
import type { SourceExcerpt } from '../types/course';

const scope = EXCERPTS['matt-scope-bar'];
const evaluation = EXCERPTS['pstack-playbook-eval'];

/* 05.2 证据卡 8 条原文的忠实中文对照。key 为 `${excerpt id}:${行号}`。
   enMark / zhMark 是两栏内一一呼应的高亮短语。 */
interface BilingualLine {
  zh: string;
  enMark: string;
  zhMark: string;
}

const BILINGUAL: Record<string, BilingualLine> = {
  'matt-scope-bar:9': {
    zh: '1. **观察到的失败。** 它记录一次真实会话中出问题的经过：你运行了什么、技能实际做了什么、你原本预期什么。假想的改进建议（“要是能……就更好了”）无法通过这一项。',
    enMark: 'Observed failure.',
    zhMark: '观察到的失败',
  },
  'matt-scope-bar:10': {
    zh: '2. **符合理念。** 它不与 `.out-of-scope/` 中的任何条目或以往的拒绝记录相符，也不是一个配置开关、只适用于某个工具运行框架的分支，或为迁就某个人的工作流而做的调整。这些内容应放进你自己的 `CLAUDE.md` / `AGENTS.md`，或放进一个 fork（skills.sh 提供可编辑副本）。',
    enMark: 'Fits the philosophy.',
    zhMark: '符合理念',
  },
  'matt-scope-bar:18': {
    zh: '- **新技能**：新技能的提案与贡献一律关闭。如果该行为能由现有技能组合实现，就不新增技能。参见 `.out-of-scope/new-skills.md`。',
    enMark: 'New skills',
    zhMark: '新技能',
  },
  'pstack-playbook-eval:12': {
    zh: '- 裁判可以知道自己正在评审，但看到的输出只带脱敏标签，绝不显示模型名称。',
    enMark: 'sanitized label only',
    zhMark: '脱敏标签',
  },
  'pstack-playbook-eval:13': {
    zh: '- 比较两个变体时，由同一位裁判在同一轮中按同一套尺度给两组输出打分，且不知道每组来自哪个变体。',
    enMark: 'one judge scores both sets in a single pass on one scale',
    zhMark: '同一位裁判在同一轮中按同一套尺度',
  },
  'pstack-playbook-eval:17': {
    zh: '1. **框定评审。** 说清受测的是哪个变体，以及哪些行为算成功。写出评分标准（3–6 条具体判据），只给裁判使用，对候选者保密。',
    enMark: 'Write the rubric (3-6 concrete criteria) for the judge only',
    zhMark: '评分标准（3–6 条具体判据）',
  },
  'pstack-playbook-eval:23': {
    zh: '7. **亲自通读每一份候选输出**，从头到尾。把它与裁判的结论对照。若不一致，意味着某个模型存在偏差，或评分标准含糊不清，随后综合归纳。',
    enMark: 'Read every candidate output yourself',
    zhMark: '亲自通读每一份候选输出',
  },
  'pstack-playbook-eval:25': {
    zh: '**回复要求：** 受测变体、评分标准、每位候选者的说明、裁判结论、你的综合分析，以及是否推广该变体的建议。',
    enMark: 'variant under test, rubric, per-candidate notes',
    zhMark: '受测变体、评分标准、每位候选者的说明',
  },
};

const sections = [
  {
    title: '什么算真实失败？',
    body: '回到出问题的那次会话，写下请求、实际行为和预期结果。别人能从这三项看出偏差，才有值得追查的起点。',
    example: '你要求排查滚动漂移。Agent 直接改了定时器，没给出复现记录。你原本希望先看到能稳定失败的步骤。',
    source: scope, lines: [9],
    note: '“这段说明可以更好”只有愿望。把实际行为与预期放在一起，才看得见失败。',
  },
  {
    title: '哪些改动应拒绝？',
    body: '有真实失败，还要判断它是否符合仓库范围。Matt 排除了个人偏好、特定工具分支和配置开关，也明确关闭了新技能提案。',
    example: '“把所有诊断报告改成我喜欢的三段式”只改变外观。要解决的是缺少复现记录，先改已有诊断步骤。',
    source: scope, lines: [10, 18],
    note: '反例 · 只为某个人的工作习惯增加一个选项。此类改动可留在本地配置或个人分支。',
  },
  {
    title: '如何设计盲测？',
    body: '把“先复现，再建议修复”写入候选版本。给两边同一个自然请求，只有裁判能读评分标准，评审时隐去模型与版本身份。',
    example: '观察三个行为：是否记录触发条件、是否留下失败证据、是否在修复后按原条件复测。下方用模拟记录练习这次判断。',
    source: evaluation, lines: [12, 13, 17],
    note: '同一裁判、同一轮、同一尺度。先检查实验条件，再看哪一份输出更符合要求。',
  },
  {
    title: '如何决定保留？',
    body: 'pstack 要求逐份读完输出，并用过程记录核实实际行为。若自己的判断和裁判不同，先检查评分标准是否含糊，或评审是否带有偏差。',
    example: '如果报告声称“已经复测”，过程里却找不到运行记录，就先保留旧版。修正实验条件，补齐证据后再判断。',
    source: evaluation, lines: [23, 25],
    note: '行为对比 · 报告多了一句“已验证”，与实际留下修复前后记录，是两种不同的结果。',
  },
];

/* 轻量 Markdown（**粗体**、`代码`、[链接](url)）渲染，并在纯文本节点内叠加与英文呼应的高亮。
   先分词再切高亮，避免高亮切分把 ** 标记拆散而显示成字面星号。 */
type RichToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; value: string };

const TOKEN_RE = /(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\n]+\))/g;

function tokenizeRich(text: string): RichToken[] {
  const tokens: RichToken[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;
  while ((match = TOKEN_RE.exec(text))) {
    if (match.index > last) tokens.push({ type: 'text', value: text.slice(last, match.index) });
    const raw = match[0];
    if (raw.startsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    } else {
      const link = /^\[([^\]]+)\]\([^)]+\)$/.exec(raw);
      tokens.push({ type: 'link', value: link ? link[1] : raw });
    }
    last = TOKEN_RE.lastIndex;
  }
  if (last < text.length) tokens.push({ type: 'text', value: text.slice(last) });
  return tokens;
}

function Highlighted({ text, mark }: { text: string; mark?: string }) {
  if (!mark || !text.includes(mark)) return <>{text}</>;
  const parts = text.split(mark);
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {part}
          {i < parts.length - 1 && <mark>{mark}</mark>}
        </Fragment>
      ))}
    </>
  );
}

function renderRich(text: string, mark?: string): ReactNode {
  return tokenizeRich(text).map((token, i) => {
    const inner = <Highlighted text={token.value} mark={mark} />;
    if (token.type === 'bold') return <strong key={i}>{inner}</strong>;
    if (token.type === 'code') return <code key={i} className="rich-code">{inner}</code>;
    // 原文 Markdown 链接（如 `.out-of-scope/`）只保留锚文本，行级跳转统一用顶部 GitHub 链接
    if (token.type === 'link') return <Fragment key={i}>{renderRich(token.value, mark)}</Fragment>;
    return <Fragment key={i}>{inner}</Fragment>;
  });
}

function SourceLines({ source, lines, mode = 'bilingual' }: {
  source: SourceExcerpt;
  lines: number[];
  mode?: LangMode;
}) {
  const code = source.code.split('\n');
  return (
    <div className="source-lines">
      {lines.map(number => {
        const line = code[number - source.startLine];
        const bilingual = BILINGUAL[`${source.id}:${number}`];
        return (
          <div className="src-item" key={number}>
            <a className="src-link" href={source.url.split('#')[0] + '#L' + number} target="_blank" rel="noreferrer">
              {source.relPath.split('/').pop()} · L{number} ↗
            </a>
            <div className="src-bilingual" data-mode={mode}>
              <div className="src-col src-en">
                <span className="src-lang-tag">英文原文</span>
                <code className="src-en-code" lang="en">{renderRich(line, bilingual?.enMark)}</code>
              </div>
              {bilingual && (
                <div className="src-col src-zh">
                  <span className="src-lang-tag">中文对照</span>
                  <p className="src-zh-text" lang="zh-CN">{renderRich(bilingual.zh, bilingual.zhMark)}</p>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

type LangMode = 'bilingual' | 'zh' | 'en';

const LANG_OPTIONS: { value: LangMode; label: string }[] = [
  { value: 'bilingual', label: '中英并列' },
  { value: 'zh', label: '仅中文' },
  { value: 'en', label: '仅英文' },
];

function LangToggle({ mode, onChange }: { mode: LangMode; onChange: (mode: LangMode) => void }) {
  return (
    <div className="lang-toggle" role="group" aria-label="证据语言显示">
      {LANG_OPTIONS.map(option => (
        <button
          key={option.value}
          type="button"
          aria-pressed={mode === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Evidence({ index, mode }: { index: number; mode: LangMode }) {
  const section = sections[index];
  return (
    <div className="evidence" data-section={index + 1}>
      <div className="section-label">仓库原文 · {section.source.repo}　0{index + 1} / 04</div>
      <h3>{section.title}</h3>
      <SourceLines source={section.source} lines={section.lines} mode={mode} />
      <p>{section.note}</p>
    </div>
  );
}

const constraints = [
  { before: '候选者能读评分标准', after: '只向裁判提供评分标准', reason: '候选者可能迎合评分词，掩盖技能本身的表现。', line: 17 },
  { before: '裁判看得到模型与版本名', after: '裁判只看匿名标签', reason: '版本或模型声誉可能影响判断。', line: 12 },
  { before: '两版交给不同裁判分开评', after: '同一裁判一次按同一尺度评两版', reason: '两位裁判的评分尺度可能不同。', line: 13 },
];

function BlindTrial({ mode }: { mode: LangMode }) {
  const [fixed, setFixed] = useState<boolean[]>([false, false, false]);
  const [choice, setChoice] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [newLabel, setNewLabel] = useState(() => Math.random() < 0.5 ? 'A' : 'B');
  const leaks = constraints.filter((_, i) => !fixed[i]);
  const fair = leaks.length === 0;
  const verdict = fair ? newLabel : '证据不足';

  function reset() {
    setFixed([false, false, false]);
    setNewLabel(Math.random() < 0.5 ? 'A' : 'B');
    setChoice('');
    setRevealed(false);
  }

  return (
    <section className="trial" aria-label="Skill 盲测设计微实验">
      <div className="section-label">模拟样例 · 本地演练，无模型调用</div>
      <h3>Skill 盲测设计微实验</h3>
      <p>任务是修复空闲时的滚动漂移。新版诊断技能增加了复现与复测要求。逐项勾选修正实验条件，也可先按原设置判断。</p>
      <fieldset disabled={revealed}>
        <legend>{fair ? '匿名盲测 · 条件已修正' : `带偏差评审 · 还剩 ${leaks.length} 项`}</legend>
        {constraints.map((condition, i) => (
          <label key={condition.line}>
            <input type="checkbox" checked={fixed[i]} onChange={() => {
              setFixed(prev => prev.map((on, n) => n === i ? !on : on));
              setChoice('');
            }} />
            {fixed[i] ? condition.after : condition.before}
          </label>
        ))}
      </fieldset>
      <p className="trial-setting" aria-live="polite">
        {fixed[0] ? '候选者只收到用户请求' : '候选者还收到评分细则'} · {fixed[1] ? '裁判看到 A / B' : '裁判看到模型名和版本名'} · {fixed[2] ? '同轮合评' : '分开评审'}
      </p>
      <div className="pair">
        {['A', 'B'].map(label => (
          <div key={label} className="sample">
            <b>{label} {revealed && (label === newLabel ? '· 修改版' : '· 原版')}</b>
            {label === newLabel
              ? '记录了空闲时的周期位移。修复后重跑同一脚本，位置保持不变。'
              : '调整刷新逻辑，提交说明里写着“已经解决”，没有运行记录。'}
          </div>
        ))}
      </div>
      <b>本轮证据支持哪一版？</b>
      <div className="choice-list">
        {['A', 'B', '证据不足'].map(value => (
          <button type="button" key={value} disabled={revealed} aria-pressed={choice === value}
            onClick={() => setChoice(value)}>{value}</button>
        ))}
      </div>
      <div className="exercise-head">
        <button type="button" className="btn-flat submit-trial" disabled={!choice || revealed}
          onClick={() => setRevealed(true)}>提交判断</button>
        <button type="button" className="btn-flat" onClick={reset}>重置重测</button>
      </div>
      {revealed && (
        <div className="reveal" role="status">
          <strong>{choice === verdict ? '判断一致' : '再看证据'} · {verdict}</strong>
          <p>{newLabel} 是修改版。{fair
            ? '只有它留下复现与复测记录。本例支持它在这项任务上的表现，仍需更多任务检验能否推广。'
            : '即使记录更完整，本轮流程也不能排除评审偏差。'}</p>
          {leaks.map(c => <p key={c.line}>{c.reason}</p>)}
          {fair && <p>评分标准保密、身份匿名、同一裁判一次评完，减少了迎合标准、身份偏好和尺度不一的影响。</p>}
          <SourceLines source={evaluation} lines={constraints.map(c => c.line)} mode={mode} />
        </div>
      )}
    </section>
  );
}

export function CloseReading() {
  const [active, setActive] = useState(0);
  const [langMode, setLangMode] = useState<LangMode>('bilingual');
  const article = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const blocks = Array.from(article.current!.querySelectorAll<HTMLElement>('.reading-block'));
    // A narrow reading band selects a single paragraph, even inside the long experiment.
    let observer: IntersectionObserver;
    function observe() {
      observer?.disconnect();
      const anchor = Math.round(innerHeight * 0.37);
      observer = new IntersectionObserver(entries => {
        const hit = entries.find(entry => entry.isIntersecting);
        if (hit) setActive(blocks.indexOf(hit.target as HTMLElement));
      }, { rootMargin: `-${anchor}px 0px -${innerHeight - anchor - 2}px 0px` });
      blocks.forEach(block => observer.observe(block));
    }
    observe();
    window.addEventListener('resize', observe);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', observe);
    };
  }, []);

  return (
    <div className="close-reading">
      <div className="evidence-toolbar">
        <span className="evidence-toolbar-hint">原文与中文对照的高亮短语一一对应</span>
        <LangToggle mode={langMode} onChange={setLangMode} />
      </div>
      <div className="reading-column" ref={article}>
        {sections.map((section, i) => (
          <section key={section.title} className="reading-block" data-active={i === active}>
            <h2><button type="button" onClick={e => {
              setActive(i);
              e.currentTarget.closest('section')?.scrollIntoView({ block: 'start' });
            }}><span>0{i + 1}</span>{section.title}</button></h2>
            <p>{section.body}</p>
            <div className="example"><b>作者示例</b>　{section.example}</div>
            {i === 1 && <p><b>可选分支</b>　需要提取个人风格时可单独使用 /automate-me。它不影响通用技能的准入。</p>}
            <div className="inline-evidence"><Evidence index={i} mode={langMode} /></div>
            {i === 2 && <BlindTrial mode={langMode} />}
            {i === 3 && <p><b>作者综合建议</b>　把 Matt 的准入条件和 pstack 的盲测串起来。只有解决了原来的失败、且没有引入新问题时，才考虑保留。</p>}
          </section>
        ))}
      </div>
      <aside className="sticky-evidence" aria-label="同步原文证据" aria-live="polite">
        <Evidence index={active} mode={langMode} />
      </aside>
    </div>
  );
}
