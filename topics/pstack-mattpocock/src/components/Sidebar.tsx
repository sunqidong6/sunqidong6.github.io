import { Check, Eye } from 'lucide-react';
import type { ChapterSpec } from '../types/course';

interface Props {
  chapters: ChapterSpec[];
  activeSlug: string;
  activeStepNum: number;
  completedIds: Set<string>;
  seen: Set<string>;
  totalSteps: number;
  mobileOpen: boolean;
  onSelectStep: (slug: string, stepNum: number) => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  chapters,
  activeSlug,
  activeStepNum,
  completedIds,
  seen,
  totalSteps,
  mobileOpen,
  onSelectStep,
  onCloseMobile,
}: Props) {
  const doneCount = completedIds.size;
  const pct = Math.round((doneCount / Math.max(totalSteps, 1)) * 100);

  return (
    <aside className={`sidebar ${mobileOpen ? 'sidebar--open' : ''}`} aria-label="课程章节导航">
      <div className="sidebar-progress">
        <div className="progress-row">
          <span>看过 {seen.size} 步</span>
          <strong>
            已掌握 {doneCount}/{totalSteps} 步
          </strong>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="rail-dots" aria-label="全站进度">
          {chapters.flatMap(ch => ch.steps.map(st => (
            <button key={st.id} type="button"
              className={`rail-dot ${completedIds.has(st.id) ? 'rail-dot--done' : seen.has(st.id) ? 'rail-dot--seen' : ''}`}
              aria-current={ch.slug === activeSlug && st.stepNum === activeStepNum ? 'step' : undefined}
              title={`${ch.number}.${st.stepNum} ${st.shortTitle}`}
              onClick={() => { onSelectStep(ch.slug, st.stepNum); onCloseMobile(); }}
            />
          )))}
        </div>
      </div>

      <nav className="sidebar-tree">
        {chapters.map((chapter) => (
          <div key={chapter.slug} className="chapter-group">
            <div className="chapter-header">
              <span
                className="chapter-dot"
                style={{ background: `var(--tint-${chapter.tone})` }}
              />
              <span>
                {chapter.number} · {chapter.title}
              </span>
            </div>
            {chapter.steps.map((step) => {
              const isActive = chapter.slug === activeSlug && step.stepNum === activeStepNum;
              const isDone = completedIds.has(step.id);
              return (
                <button
                  key={step.id}
                  type="button"
                  className={`step-nav-btn ${isActive ? 'step-nav-btn--active' : ''}`}
                  onClick={() => {
                    onSelectStep(chapter.slug, step.stepNum);
                    onCloseMobile();
                  }}
                >
                  <span className="step-nav-num">
                    {chapter.number}.{step.stepNum}
                  </span>
                  <span>{step.shortTitle}</span>
                  {isDone ? (
                    <span className="step-nav-check" aria-label="已掌握">
                      <Check size={13} strokeWidth={2.5} />
                    </span>
                  ) : seen.has(step.id) && (
                    <span className="step-nav-check" aria-label="看过"><Eye size={13} /></span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
