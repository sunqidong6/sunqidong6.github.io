import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  PanelLeftClose,
  PanelLeftOpen,
  PlayCircle,
} from 'lucide-react';
import { stepKey, stepCount } from '../utils/useProgress';
import type { Chapter } from '../types/lesson';

interface SidebarProps {
  chapters: Chapter[];
  activeLessonSlug: string;
  seen: Set<string>;
  mastered: Set<string>;
  totalLessons: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectLesson: (slug: string) => void;
}

export function Sidebar({
  chapters,
  activeLessonSlug,
  seen,
  mastered,
  totalLessons,
  collapsed,
  onToggleCollapse,
  onSelectLesson,
}: SidebarProps) {
  const [openChapters, setOpenChapters] = useState<Set<string>>(
    () => new Set(chapters.map((c) => c.id)),
  );

  const toggleChapter = (id: string) => {
    setOpenChapters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (collapsed) {
    return (
      <aside className="sidebar sidebar--collapsed" aria-label="课程目录（已折叠）">
        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={onToggleCollapse}
          title="展开课程目录"
          aria-label="展开课程目录"
        >
          <PanelLeftOpen size={15} />
        </button>
      </aside>
    );
  }

  const pct = Math.round((mastered.size / stepCount) * 100);

  return (
    <aside className="sidebar" aria-label="课程目录">
      <div className="sidebar-header">
        <div className="sidebar-title-wrap">
          <span className="sidebar-kicker">CURRICULUM · 全书 10 章精讲</span>
          <span className="sidebar-heading">
            {chapters.length} 模块 · {totalLessons} 课
          </span>
        </div>
        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={onToggleCollapse}
          title="折叠课程目录"
          aria-label="折叠课程目录"
        >
          <PanelLeftClose size={15} />
        </button>
      </div>

      <nav className="sidebar-nav">
        {chapters.map((chapter) => {
          const isOpen = openChapters.has(chapter.id);
          return (
            <div key={chapter.id} className="chapter-group">
              <button
                type="button"
                className="chapter-toggle"
                onClick={() => toggleChapter(chapter.id)}
                aria-expanded={isOpen}
              >
                <span className={`chapter-num-dot ch-color--${chapter.color}`}>
                  {String(chapter.number).padStart(2, '0')}
                </span>
                <span className="chapter-meta">
                  <div className="chapter-name">{chapter.title}</div>
                  <div className="chapter-span">
                    {chapter.bookSpan} · {chapter.lessons.length} 课
                  </div>
                </span>
                {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>

              {isOpen && (
                <div className="chapter-lessons">
                  {chapter.lessons.map((lesson) => {
                    const isActive = lesson.slug === activeLessonSlug;
                    const ids = lesson.steps.map(s => stepKey(lesson.slug, s.stepNumber));
                    const isDone = ids.every(id => mastered.has(id));
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        className={[
                          'lesson-item',
                          isActive ? 'lesson-item--active' : '',
                          isDone ? 'lesson-item--done' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => onSelectLesson(lesson.slug)}
                      >
                        <span className="lesson-status-icon" aria-hidden="true">
                          {isActive ? (
                            <PlayCircle size={14} />
                          ) : isDone ? (
                            <CheckCircle2 size={14} />
                          ) : (
                            <Circle size={13} />
                          )}
                        </span>
                        <span className="lesson-item-body">
                          <div className="lesson-item-title">{lesson.title}</div>
                          <div className="lesson-item-meta">
                            <span>{lesson.bookRef}</span>
                            <span>·</span>
                            <span>看过 {ids.filter(id => seen.has(id)).length}/{ids.length}</span>
                            <span>·</span>
                            <span>{lesson.level}</span>
                          </div>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="progress-row">
          <span>看过 {seen.size} 步</span>
          <span>
            已掌握 {mastered.size}/{stepCount} 步
          </span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </aside>
  );
}
