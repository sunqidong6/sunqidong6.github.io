import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Check,
  CheckSquare,
  ChevronDown,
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
import { LESSON_TO_BOOK_MAP } from '../data/bookManifest';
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
  nextLesson?: Lesson;
  canPrev: boolean;
  canNext: boolean;
  onSelectStep: (idx: number) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onGoNextLesson: () => void;
  onOpenOriginalBook: (chapterId: string, headingQuery?: string) => void;
  onOpenLab: (chapterNum?: number) => void;
}

export function InspectorPanel({
  lesson,
  mastered,
  step,
  stepIndex,
  totalSteps,
  nextLesson,
  canPrev,
  canNext,
  onSelectStep,
  onPrevStep,
  onNextStep,
  onGoNextLesson,
  onOpenOriginalBook,
  onOpenLab,
}: InspectorPanelProps) {
  const [sourceOpen, setSourceOpen] = useState(false);
  const [objectivesOpen, setObjectivesOpen] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSourceOpen(false);
    setCopied(false);
  }, [lesson.slug, stepIndex]);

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
        <h2 className="inspector-title">{step.title}</h2>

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

        {/* State Diff Box */}
        {step.diffs && step.diffs.length > 0 && (
          <div className="diff-box">
            <span className="diff-kicker">STATE DIFF · 本步变化</span>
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
          </div>
        )}

        {/* Collapsible Source / Experiment Code Drawer */}
        {step.sourceDrawer && (
          <div className="source-drawer">
            <button
              type="button"
              className="source-drawer-trigger"
              onClick={() => setSourceOpen((o) => !o)}
              aria-expanded={sourceOpen}
            >
              <span className="source-drawer-title">
                <Code2 size={14} />
                <span>源码 / 实验摘录 · {step.sourceDrawer.title}</span>
              </span>
              {sourceOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>

            {sourceOpen && (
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
            )}
          </div>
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
          const bookMap = LESSON_TO_BOOK_MAP[lesson.slug];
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

        <div className="objectives-box">
          <button
            type="button"
            className="objectives-toggle"
            onClick={() => setObjectivesOpen((o) => !o)}
            aria-expanded={objectivesOpen}
          >
            <span>
              本课收获 · YOU&apos;LL LEARN ({completedObjCount}/{lesson.objectives.length})
            </span>
            {objectivesOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          {objectivesOpen && (
            <div className="objectives-list">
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
                    <span>{renderRichText(obj.text)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer Nav & Shortcuts */}
      <div className="inspector-footer">
        <div className="inspector-nav-row">
          <button
            type="button"
            className="nav-action-btn"
            onClick={onPrevStep}
            disabled={!canPrev}
          >
            <ArrowLeft size={14} />
            <span>上一步</span>
          </button>
          {canNext ? (
            <button
              type="button"
              className="nav-action-btn nav-action-btn--primary"
              onClick={onNextStep}
            >
              <span>下一步</span>
              <ArrowRight size={14} />
            </button>
          ) : nextLesson ? (
            <button
              type="button"
              className="nav-action-btn nav-action-btn--primary"
              onClick={onGoNextLesson}
            >
              <span>下一课</span>
              <ArrowRight size={14} />
            </button>
          ) : (
            <button type="button" className="nav-action-btn" disabled>
              <span>已到最后一课</span>
            </button>
          )}
        </div>

        <div className="shortcut-hints">
          <span>
            <kbd className="kbd">←</kbd> <kbd className="kbd">→</kbd> 切步
          </span>
          <span>
            <kbd className="kbd">Space</kbd> 播放
          </span>
          <span>
            <kbd className="kbd">R</kbd> 重放
          </span>
          <span>
            <kbd className="kbd">⌘K</kbd> 搜索
          </span>
        </div>
      </div>
    </aside>
  );
}
