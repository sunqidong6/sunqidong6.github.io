import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Lesson } from '../types/lesson';

interface LessonNavProps {
  lesson: Lesson;
  number: number;
  nextLesson?: Lesson;
  mastered: boolean;
  onToggleMastered: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
}

export function LessonNav({
  lesson, number, nextLesson, mastered, onToggleMastered, onPrevStep, onNextStep,
}: LessonNavProps) {
  const last = number === lesson.steps.length;
  const goals = lesson.objectives.filter(obj => obj.completedAtStep === number);
  return (
    <nav className="step-rail" aria-label="本课步骤导航">
      <strong>本课 {number}/{lesson.steps.length}</strong>
      <span className="rail-lesson">{last && nextLesson ? '下一课 · ' + nextLesson.title : lesson.title}</span>
      <span className="rail-goals" aria-live="polite">
        {goals.length ? `本步对应 ${goals.length} 项收获` : '本步单独记录掌握状态'}
      </span>
      <button type="button" className="step-nav-btn" aria-pressed={mastered} onClick={onToggleMastered}>
        {mastered ? '✓ 已掌握' : '标记掌握'}
      </button>
      <button type="button" className="step-nav-btn" onClick={onPrevStep} disabled={number === 1}>
        <ChevronLeft size={15} /> 上一步
      </button>
      <button type="button" className="step-nav-btn step-nav-primary" onClick={onNextStep} disabled={last && !nextLesson}>
        {last ? nextLesson ? '下一课' : '已到末步' : '下一步'} <ChevronRight size={15} />
      </button>
    </nav>
  );
}
