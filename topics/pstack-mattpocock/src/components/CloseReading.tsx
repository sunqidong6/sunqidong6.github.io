import { useEffect, useRef, useState } from 'react';
import { EXCERPTS } from '../data/course';
import type { SourceExcerpt } from '../types/course';

const scope = EXCERPTS['matt-scope-bar'];
const evaluation = EXCERPTS['pstack-playbook-eval'];
const sections = [
  {
    title: '什么算真实失败？',
    body: '回到出问题的那次会话，写下请求、实际行为和预期结果。别人能从这三项看出偏差，才有值得追查的起点。',
    example: '你要求排查滚动漂移。Agent 直接改了定时器，没给出复现记录。你原本希望先看到能稳定失败的步骤。',
    source: scope, lines: [9], highlight: 'Observed failure.',
    note: '“这段说明可以更好”只有愿望。把实际行为与预期放在一起，才看得见失败。',
  },
  {
    title: '哪些改动应拒绝？',
    body: '有真实失败，还要判断它是否符合仓库范围。Matt 排除了个人偏好、特定工具分支和配置开关，也明确关闭了新技能提案。',
    example: '“把所有诊断报告改成我喜欢的三段式”只改变外观。要解决的是缺少复现记录，先改已有诊断步骤。',
    source: scope, lines: [10, 18], highlight: 'Fits the philosophy.',
    note: '反例 · 只为某个人的工作习惯增加一个选项。此类改动可留在本地配置或个人分支。',
  },
  {
    title: '如何设计盲测？',
    body: '把“先复现，再建议修复”写入候选版本。给两边同一个自然请求，只有裁判能读评分标准，评审时隐去模型与版本身份。',
    example: '观察三个行为：是否记录触发条件、是否留下失败证据、是否在修复后按原条件复测。下方用模拟记录练习这次判断。',
    source: evaluation, lines: [12, 13, 17], highlight: 'sanitized label only',
    note: '同一裁判、同一轮、同一尺度。先检查实验条件，再看哪一份输出更符合要求。',
  },
  {
    title: '如何决定保留？',
    body: 'pstack 要求逐份读完输出，并用过程记录核实实际行为。若自己的判断和裁判不同，先检查评分标准是否含糊，或评审是否带有偏差。',
    example: '如果报告声称“已经复测”，过程里却找不到运行记录，就先保留旧版。修正实验条件，补齐证据后再判断。',
    source: evaluation, lines: [23, 25], highlight: 'Read every candidate output yourself',
    note: '行为对比 · 报告多了一句“已验证”，与实际留下修复前后记录，是两种不同的结果。',
  },
];

function SourceLines({ source, lines, highlight }: {
  source: SourceExcerpt;
  lines: number[];
  highlight?: string;
}) {
  const code = source.code.split('\n');
  return (
    <div className="source-lines">
      {lines.map(number => {
        const line = code[number - source.startLine];
        const start = highlight ? line.indexOf(highlight) : -1;
        return (
          <div key={number}>
            <a href={source.url.split('#')[0] + '#L' + number} target="_blank" rel="noreferrer">
              {source.relPath.split('/').pop()} · L{number} ↗
            </a>
            <code lang="en">{start < 0 || !highlight ? line : (
              <>{line.slice(0, start)}<mark>{highlight}</mark>{line.slice(start + highlight.length)}</>
            )}</code>
          </div>
        );
      })}
    </div>
  );
}

function Evidence({ index }: { index: number }) {
  const section = sections[index];
  return (
    <div className="evidence" data-section={index + 1}>
      <div className="section-label">仓库原文 · {section.source.repo}　0{index + 1} / 04</div>
      <h3>{section.title}</h3>
      <SourceLines {...section} />
      <p>{section.note}</p>
    </div>
  );
}

const constraints = [
  { before: '候选者能读评分标准', after: '只向裁判提供评分标准', reason: '候选者可能迎合评分词，掩盖技能本身的表现。', line: 17 },
  { before: '裁判看得到模型与版本名', after: '裁判只看匿名标签', reason: '版本或模型声誉可能影响判断。', line: 12 },
  { before: '两版交给不同裁判分开评', after: '同一裁判一次按同一尺度评两版', reason: '两位裁判的评分尺度可能不同。', line: 13 },
];

function BlindTrial() {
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
          <SourceLines source={evaluation} lines={constraints.map(c => c.line)} />
        </div>
      )}
    </section>
  );
}

export function CloseReading() {
  const [active, setActive] = useState(0);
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
            <div className="inline-evidence"><Evidence index={i} /></div>
            {i === 2 && <BlindTrial />}
            {i === 3 && <p><b>作者综合建议</b>　把 Matt 的准入条件和 pstack 的盲测串起来。只有解决了原来的失败、且没有引入新问题时，才考虑保留。</p>}
          </section>
        ))}
      </div>
      <aside className="sticky-evidence" aria-label="同步原文证据" aria-live="polite">
        <Evidence index={active} />
      </aside>
    </div>
  );
}
