import { Check } from 'lucide-react';
import type { ChapterSpec } from '../types/course';

interface Props {
  chapters: ChapterSpec[];
  activeSlug: string;
  activeStepNum: number;
  completedIds: Set<string>;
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
          <span>学习进度</span>
          <strong>
            {doneCount} / {totalSteps} · {pct}%
          </strong>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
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
                  {isDone && (
                    <span className="step-nav-check" aria-label="已完成">
                      <Check size={13} strokeWidth={2.5} />
                    </span>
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
