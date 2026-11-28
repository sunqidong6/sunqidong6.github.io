import { useState } from 'react';
import { CheckCircle2, RotateCcw, X } from 'lucide-react';
import type { QuizQuestion } from '../types/course';

interface Props {
  open: boolean;
  questions: QuizQuestion[];
  onClose: () => void;
}

export function QuizModal({ open, questions, onClose }: Props) {
  const [answers, setAnswers] = useState<Record<string, string>>({});

  if (!open) return null;

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q) => answers[q.id] === q.correctId).length;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="场景应用自测">
        <div className="modal-header">
          <div>
            <strong style={{ fontSize: 13.5 }}>实战迁移自测</strong>
            <span style={{ marginLeft: 10, fontSize: 11.5, color: 'var(--ink-muted)' }}>
              已答 {answeredCount}/{questions.length} · 正确 {correctCount}
            </span>
          </div>
          <div style={{ display: 'inline-flex', gap: 6 }}>
            <button type="button" className="canvas-mini-btn" onClick={() => setAnswers({})} title="重置作答">
              <RotateCcw size={13} />
            </button>
            <button type="button" className="canvas-mini-btn" onClick={onClose} aria-label="关闭自测">
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {questions.map((q, qi) => {
            const picked = answers[q.id];
            const isCorrect = picked === q.correctId;
            return (
              <div
                key={q.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: 7,
                  border: '1.5px solid var(--edge)',
                  background: 'var(--bg)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-purple)' }}>
                  场景 {qi + 1} · {q.scenario}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)' }}>{q.question}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {q.options.map((opt) => {
                    const selected = picked === opt.id;
                    let cls = 'quiz-option';
                    if (picked) {
                      if (opt.id === q.correctId) cls += ' quiz-option--correct';
                      else if (selected) cls += ' quiz-option--wrong';
                    }
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={cls}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                      >
                        <strong>{opt.id}. </strong>
                        {opt.text}
                      </button>
                    );
                  })}
                </div>
                {picked && (
                  <div
                    style={{
                      fontSize: 12,
                      color: isCorrect ? 'var(--ink-green)' : 'var(--ink-orange)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 6,
                      marginTop: 2,
                    }}
                  >
                    <CheckCircle2 size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{q.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
