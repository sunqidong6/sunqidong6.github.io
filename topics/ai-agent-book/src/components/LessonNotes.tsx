import { useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  BookText,
  Check,
  ChevronRight,
  Code2,
  Copy,
  ExternalLink,
  FlaskConical,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import { BookExcerpt } from './BookExcerpt';
import { bookForStep } from '../data/bookLinks';
import type { Lesson, LessonStep } from '../types/lesson';
import { renderRichText } from '../utils/richText';

interface LessonNotesProps {
  lesson: Lesson;
  step: LessonStep;
  onOpenOriginalBook: (chapterId: string, headingQuery?: string) => void;
  onOpenLab: (chapterNum?: number) => void;
}

export function LessonNotes({
  lesson,
  step,
  onOpenOriginalBook,
  onOpenLab,
}: LessonNotesProps) {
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

  const book = bookForStep(lesson.slug, step.stepNumber);
  const readChapter = () => onOpenOriginalBook(book.chapterId, book.headingQuery);

  return (
    <section className="lesson-notes" aria-label="本步精讲">
      <div className="lesson-prose">
        <h2><BookText size={17} />本步精讲</h2>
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

      <BookExcerpt {...book} onRead={readChapter} />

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

      {step.stepNumber === lesson.steps.length && (
        <section className="lesson-checklist">
          <h2>本课自检清单</h2>
          <ul>
            {lesson.objectives.map(obj => <li key={obj.id}>{renderRichText(obj.text)}</li>)}
          </ul>
        </section>
      )}

      <div className="lab-pill-row">
        <button type="button" className="stage-ctrl-btn" onClick={() => onOpenLab(book.chapterNumber)}>
          <FlaskConical size={15} /> 打开互动实验台
        </button>
        <button type="button" className="stage-ctrl-btn" onClick={readChapter}>
          <BookMarked size={15} /> 阅读原书第 {book.chapterNumber} 章
        </button>
      </div>
    </section>
  );
}
