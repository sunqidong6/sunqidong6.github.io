import { useState } from 'react';
import { Check, CheckCircle2, ChevronDown, ChevronRight, Circle, Copy, ExternalLink, GraduationCap } from 'lucide-react';
import type { ChapterSpec, SourceExcerpt, StepSpec } from '../types/course';
import { RichText } from './RichText';

interface Props {
  chapter: ChapterSpec;
  step: StepSpec;
  excerpts: SourceExcerpt[];
  completedIds: Set<string>;
  quizCount: number;
  onOpenQuiz: () => void;
}

export function InspectorPanel({ chapter, step, excerpts, completedIds, quizCount, onOpenQuiz }: Props) {
  const [openExcerpts, setOpenExcerpts] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleExcerpt = (id: string) => {
    setOpenExcerpts((prev) => ({ ...prev, [id]: !(prev[id] ?? id === excerpts[0]?.id) }));
  };

  const copyCode = async (ex: SourceExcerpt) => {
    try {
      await navigator.clipboard.writeText(ex.code);
      setCopiedId(ex.id);
      window.setTimeout(() => setCopiedId((curr) => (curr === ex.id ? null : curr)), 1500);
    } catch {
      // Clipboard blocked in non-secure context
    }
  };

  return (
    <aside className="inspector" aria-label="步骤讲解与源码检查器">
      <section className="inspector-section">
        <div className="section-label">
          <span>机制拆解</span>
          <span>
            {chapter.number}.{step.stepNum}
          </span>
        </div>
        <div className="kpi-strip">
          {step.kpis.map(kpi => (
            <span key={kpi.label} className={`kpi-pill tone-${kpi.tone}`}>{kpi.label} · {kpi.value}</span>
          ))}
        </div>
        {step.explanation.map((para, i) => (
          <p key={i} className="step-para">
            <RichText text={para} />
          </p>
        ))}
      </section>

      {step.diffs.length > 0 && (
        <section className="inspector-section">
          <div className="section-label">
            <span>关键对照 / 状态变化</span>
          </div>
          <div className="diff-list">
            {step.diffs.map((d, i) => (
              <div key={i} className="diff-row">
                <div className="diff-key">{d.key}</div>
                {d.before && (
                  <div className="diff-before">
                    <RichText text={d.before} />
                  </div>
                )}
                <div className="diff-after">
                  <RichText text={d.after} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {excerpts.length > 0 && (
        <section className="inspector-section">
          <div className="section-label">
            <span>真实源码抽屉</span>
            <span>{excerpts.length} 份切片</span>
          </div>
          {excerpts.map((ex, idx) => {
            const isOpen = openExcerpts[ex.id] ?? idx === 0;
            return (
              <div key={ex.id} className="excerpt-card">
                <div className="excerpt-head" onClick={() => toggleExcerpt(ex.id)}>
                  <button type="button" className="excerpt-toggle" aria-expanded={isOpen}>
                    {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span className="excerpt-title">{ex.label}</span>
                  </button>
                  <div className="excerpt-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="canvas-mini-btn"
                      onClick={() => copyCode(ex)}
                      title="复制片段"
                    >
                      {copiedId === ex.id ? <Check size={12} /> : <Copy size={12} />}
                    </button>
                    <a
                      href={ex.url}
                      target="_blank"
                      rel="noreferrer"
                      className="canvas-mini-btn"
                      title="打开原仓库对应行"
                    >
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
                {isOpen && (
                  <>
                    <div className="excerpt-meta">
                      {ex.relPath} · L{ex.startLine}–L{ex.endLine}
                    </div>
                    <pre className="excerpt-pre">{ex.code}</pre>
                  </>
                )}
              </div>
            );
          })}
        </section>
      )}

      <section className="inspector-section">
        <div className="section-label">
          <span>本章已掌握</span>
          <span>
            {chapter.steps.filter((s) => completedIds.has(s.id)).length}/{chapter.steps.length}
          </span>
        </div>
        <div className="takeaway-list">
          {chapter.steps.map((s) => {
            const done = completedIds.has(s.id);
            return (
              <div key={s.id} className={`takeaway-item ${done ? 'takeaway-item--done' : ''}`}>
                <span className="takeaway-check">
                  {done ? <CheckCircle2 size={14} /> : <Circle size={14} color="var(--ink-faint)" />}
                </span>
                <span>{s.takeaway}</span>
              </div>
            );
          })}
        </div>
      </section>

      {quizCount > 0 && (
        <section className="inspector-section">
          <button type="button" className="btn-flat" onClick={onOpenQuiz} style={{ justifyContent: 'center', height: 34 }}>
            <GraduationCap size={15} />
            <span>场景应用自测（{quizCount} 题）</span>
          </button>
        </section>
      )}
    </aside>
  );
}
