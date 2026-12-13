import { useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  Check,
  CheckSquare,
  ChevronRight,
  Code2,
  Copy,
  ExternalLink,
  FlaskConical,
  Lightbulb,
  Sparkles,
  Square,
} from 'lucide-react';
import { stepKey } from '../utils/useProgress';
import { bookForStep } from '../data/bookLinks';
import type { Lesson, LessonStep, StepBadge } from '../types/lesson';
import { renderRichText } from '../utils/richText';

const BADGE_LABELS: Record<StepBadge, string> = {
  PROBLEM: 'PROBLEM · 核心痛点',
  MECHANISM: 'MECHANISM · 底层机制',
  SOLUTION: 'SOLUTION · 架构解法',
  INSIGHT: 'INSIGHT · 工程洞察',
  RECAP: 'RECAP · 决策速览',
};

interface InspectorPanelProps {
  lesson: Lesson;
  mastered: Set<string>;
  step: LessonStep;
  stepIndex: number;
  totalSteps: number;
  onSelectStep: (idx: number) => void;
  onOpenOriginalBook: (chapterId: string, headingQuery?: string) => void;
  onOpenLab: (chapterNum?: number) => void;
}

export function InspectorPanel({
  lesson,
  mastered,
  step,
  stepIndex,
  totalSteps,
  onSelectStep,
  onOpenOriginalBook,
  onOpenLab,
}: InspectorPanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!step.sourceDrawer) return;
    try {
      await navigator.clipboard.writeText(step.sourceDrawer.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const completedObjCount = lesson.objectives.filter(
    (obj) => mastered.has(stepKey(lesson.slug, obj.completedAtStep)),
  ).length;

  return (
    <aside className="inspector-panel" aria-label="步骤讲解与源码抽屉">
      {/* Top Badge & Step Segment Progress */}
      <div className="inspector-top">
        <div className="inspector-badge-row">
          <span className={`step-badge step-badge--${step.badge}`}>
            {BADGE_LABELS[step.badge]}
          </span>
          <span className="inspector-step-label">
            STEP {stepIndex + 1} / {totalSteps}
          </span>
        </div>

        <div className="step-segment-bar" role="tablist" aria-label="步骤切换">
          {lesson.steps.map((s, idx) => (
            <button
              key={s.stepNumber}
              type="button"
              role="tab"
              aria-selected={idx === stepIndex}
              title={`步骤 ${s.stepNumber}: ${s.shortLabel}`}
              className={[
                'step-segment',
                idx === stepIndex ? 'step-segment--active' : '',
                mastered.has(stepKey(lesson.slug, s.stepNumber)) ? 'step-segment--done' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onSelectStep(idx)}
            />
          ))}
        </div>
      </div>

      {/* Scrollable Explanation Body */}
      <div className="inspector-scroll">
        <div className="inspector-prose">
          {step.paragraphs.map((p, idx) => (
            <p key={idx}>{renderRichText(p)}</p>
          ))}
        </div>

        {/* Callout Card */}
        {step.callout && (
          <div className={`callout-card callout-card--${step.callout.kind}`}>
            <div className="callout-title">
              {step.callout.kind === 'warn' ? (
                <AlertTriangle size={14} />
              ) : step.callout.kind === 'tip' ? (
                <Sparkles size={14} />
              ) : (
                <Lightbulb size={14} />
              )}
              <span>{step.callout.title ?? '工程要点'}</span>
            </div>
            <p className="callout-body">{renderRichText(step.callout.text)}</p>
          </div>
        )}

        <details className="diff-box">
          <summary>查看本步指标</summary>
          <div className="kpi-strip">
            {step.kpis.map(kpi => (
              <div className="kpi-chip" key={kpi.label}>
                <span className="kpi-label">{kpi.label}</span>
                <strong className="kpi-value">{kpi.value}</strong>
              </div>
            ))}
          </div>
        </details>
        {step.diffs && step.diffs.length > 0 && (
          <details className="diff-box">
            <summary>本步变化</summary>
            <div className="diff-list">
              {step.diffs.map((d, idx) => (
                <div key={idx} className="diff-row">
                  <span className={`diff-mark diff-mark--${d.kind}`}>
                    {d.kind === 'add' ? '+' : d.kind === 'remove' ? '−' : '~'}
                  </span>
                  <span>{renderRichText(d.text)}</span>
                </div>
              ))}
            </div>
          </details>
        )}

        {/* Collapsible Source / Experiment Code Drawer */}
        {step.sourceDrawer && (
          <details className="source-drawer">
            <summary className="source-drawer-trigger">
              <span className="source-drawer-title">
                <Code2 size={14} />
                <span>源码 / 实验摘录 · {step.sourceDrawer.title}</span>
              </span>
              <ChevronRight size={14} />
            </summary>
            <div className="source-drawer-body">
              <div className="source-drawer-bar">
                <span>{step.sourceDrawer.filePath}</span>
                <div className="source-drawer-actions">
                  <button type="button" className="source-action-btn" onClick={handleCopy}>
                    {copied ? <Check size={11} /> : <Copy size={11} />}
                    <span>{copied ? '已复制' : '复制'}</span>
                  </button>
                  <a
                    className="source-action-btn"
                    href={step.sourceDrawer.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span>GitHub</span>
                    <ExternalLink size={10} />
                  </a>
                </div>
              </div>
              <pre className="source-code-pre">
                <code>{step.sourceDrawer.code}</code>
              </pre>
              {step.sourceDrawer.caption && (
                <div className="source-caption">{step.sourceDrawer.caption}</div>
              )}
            </div>
          </details>
        )}

        {/* End-of-lesson Recap Decision Table */}
        {step.recapTable && step.recapTable.length > 0 && (
          <div className="recap-table-wrap">
            <table className="recap-table">
              <thead>
                <tr>
                  <th>决策问题</th>
                  <th>工程取舍</th>
                  <th>底层原因</th>
                </tr>
              </thead>
              <tbody>
                {step.recapTable.map((row, idx) => (
                  <tr key={idx}>
                    <td>
                      <strong>{renderRichText(row.question)}</strong>
                    </td>
                    <td>{renderRichText(row.decision)}</td>
                    <td>{renderRichText(row.because)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Learning Objectives Checklist */}
        {(() => {
          const bookMap = bookForStep(lesson.slug, step.stepNumber);
          const chNumMatch = bookMap?.chapterId.match(/chapter(\d+)/);
          const chNum = chNumMatch ? parseInt(chNumMatch[1], 10) : 0;
          return (
            bookMap && (
              <div className="lab-pill-row">
                <button
                  type="button"
                  className="stage-ctrl-btn stage-ctrl-btn--active"
                  onClick={() => onOpenOriginalBook(bookMap.chapterId, bookMap.headingQuery)}
                >
                  <BookMarked size={13} />
                  <span>精读{bookMap.label.split('·')[0].trim()}原文</span>
                </button>
                <button
                  type="button"
                  className="stage-ctrl-btn"
                  onClick={() => onOpenLab(chNum)}
                >
                  <FlaskConical size={13} />
                  <span>打开互动实验台</span>
                </button>
              </div>
            )
          );
        })()}

        <details className="objectives-box" open>
          <summary className="objectives-toggle">
            <span>
              本课收获 · YOU&apos;LL LEARN ({completedObjCount}/{lesson.objectives.length})
            </span>
            <ChevronRight size={14} />
          </summary>
          <div className="objectives-list">
            <p className="objective-help">
              点击底栏「标记掌握」会保存当前步，并勾选步号对应的收获。
              {!lesson.objectives.some(o => o.completedAtStep === step.stepNumber) &&
                `第 ${step.stepNumber} 步没有对应收获，计数保持不变。`}
            </p>
            {lesson.objectives.map((obj) => {
              const done = mastered.has(stepKey(lesson.slug, obj.completedAtStep));
              return (
                <div
                  key={obj.id}
                  className={`objective-row ${done ? 'objective-row--done' : ''}`}
                >
                  <span className="objective-check" aria-hidden="true">
                    {done ? <CheckSquare size={14} /> : <Square size={14} />}
                  </span>
                  <button type="button" className="objective-step" onClick={() => onSelectStep(obj.completedAtStep - 1)}>
                    第 {obj.completedAtStep} 步
                  </button>
                  <span>{renderRichText(obj.text)}</span>
                </div>
              );
            })}
          </div>
        </details>
      </div>
    </aside>
  );
}
