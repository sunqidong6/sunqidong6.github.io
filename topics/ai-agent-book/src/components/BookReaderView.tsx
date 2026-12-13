import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  FlaskConical,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { BOOK_CHAPTERS_META, BOOK_STATS, LESSON_TO_BOOK_MAP } from '../data/bookManifest';
import { MarkdownArticle } from '../utils/markdownRenderer';
import { renderRichText } from '../utils/richText';

interface LoadedBookChapter {
  id: string;
  num: number;
  short: string;
  title: string;
  headings: { id: string; level: number; text: string }[];
  markdown: string;
}

export interface QuizItem {
  id: string;
  num: number;
  stars: string;
  question: string;
  answer: string;
}

interface BookReaderViewProps {
  chapterId: string;
  headingQuery?: string;
  quizId?: string;
  onSelectChapter: (chapterId: string, headingQuery?: string) => void;
  onJumpToLesson?: (slug: string, step?: number) => void;
  onOpenLabChapter: (chapterNum: number) => void;
}

const STORAGE_QUIZ_DONE = 'agent-book-viz-quiz-done';
const STORAGE_QUIZ_NOTES = 'agent-book-viz-quiz-notes';

function loadJsonSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const arr: unknown = JSON.parse(raw);
    if (Array.isArray(arr)) return new Set(arr.filter((v): v is string => typeof v === 'string'));
  } catch {
    // ignore
  }
  return new Set();
}

function loadJsonMap(key: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const obj: unknown = JSON.parse(raw);
    if (obj && typeof obj === 'object') return obj as Record<string, string>;
  } catch {
    // ignore
  }
  return {};
}

export function BookReaderView({
  chapterId,
  headingQuery,
  quizId,
  onSelectChapter,
  onJumpToLesson,
  onOpenLabChapter,
}: BookReaderViewProps) {
  const [chapterData, setChapterData] = useState<LoadedBookChapter | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [allQuizzes, setAllQuizzes] = useState<Record<string, QuizItem[]>>({});
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => loadJsonSet(STORAGE_QUIZ_DONE));
  const [notes, setNotes] = useState<Record<string, string>>(() => loadJsonMap(STORAGE_QUIZ_NOTES));
  const [activeTab, setActiveTab] = useState<'read' | 'quiz'>(quizId ? 'quiz' : 'read');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Load quizzes manifest once
  useEffect(() => {
    fetch('./book-data/quizzes.json')
      .then((r) => (r.ok ? r.json() : {}))
      .then((data: Record<string, QuizItem[]>) => setAllQuizzes(data))
      .catch(() => {
        // non-blocking
      });
  }, []);

  // Load selected chapter JSON on demand
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`./book-data/chapters/${chapterId}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<LoadedBookChapter>;
      })
      .then((data) => {
        if (cancelled) return;
        setChapterData(data);
        setLoading(false);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setError(`加载原书章节失败：${err.message}`);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [chapterId]);

  // Scroll to target heading when coming from Learn step
  useEffect(() => {
    if (!chapterData || loading || activeTab !== 'read') return;
    if (!headingQuery) {
      scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    const target = chapterData.headings.find((h) =>
      h.text.toLowerCase().includes(headingQuery.toLowerCase()),
    );
    if (target) document.getElementById(target.id)?.scrollIntoView({ block: 'start' });
  }, [chapterData, loading, headingQuery, activeTab]);

  useEffect(() => {
    if (activeTab === 'quiz' && quizId && !loading) {
      document.getElementById(quizId)?.scrollIntoView({ block: 'center' });
    }
  }, [activeTab, quizId, allQuizzes, loading]);

  const chapterIdx = BOOK_CHAPTERS_META.findIndex((c) => c.id === chapterId);
  const currentMeta = BOOK_CHAPTERS_META[chapterIdx] ?? BOOK_CHAPTERS_META[0];
  const prevChapter = chapterIdx > 0 ? BOOK_CHAPTERS_META[chapterIdx - 1] : undefined;
  const nextChapter =
    chapterIdx >= 0 && chapterIdx < BOOK_CHAPTERS_META.length - 1
      ? BOOK_CHAPTERS_META[chapterIdx + 1]
      : undefined;

  const chapterQuizzes = allQuizzes[chapterId] ?? [];

  const linkedLessons = useMemo(() => {
    if (chapterId === 'chapter10') return [{ slug: 'evolution-multi-agent', step: 2 }];
    return Object.entries(LESSON_TO_BOOK_MAP)
      .filter(([, v]) => v.chapterId === chapterId)
      .map(([slug]) => ({ slug, step: 1 }));
  }, [chapterId]);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleMastered = (id: string) => {
    setMasteredIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(STORAGE_QUIZ_DONE, JSON.stringify([...next]));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const updateNote = (id: string, val: string) => {
    setNotes((prev) => {
      const next = { ...prev, [id]: val };
      try {
        localStorage.setItem(STORAGE_QUIZ_NOTES, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const scrollToHeading = (id: string) => {
    setActiveTab('read');
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const masteredInChapter = chapterQuizzes.filter((q) => masteredIds.has(q.id)).length;

  return (
    <main className="reader-workbench" aria-label="原书精读与思考题自测">
      {/* Left Rail: Full 12 Book Chapters */}
      <aside className="reader-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title-wrap">
            <span className="sidebar-kicker">ORIGINAL BOOK · {BOOK_STATS.version}</span>
            <span className="sidebar-heading">
              全书 10 章 · {BOOK_STATS.figures} 张修订配图 · {BOOK_STATS.quizzes} 题
            </span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {BOOK_CHAPTERS_META.map((ch) => {
            const isActive = ch.id === chapterId;
            const qList = allQuizzes[ch.id] ?? [];
            const qDone = qList.filter((q) => masteredIds.has(q.id)).length;
            return (
              <div key={ch.id} className="chapter-group">
                <button
                  type="button"
                  className={`reader-ch-btn ${isActive ? 'reader-ch-btn--active' : ''}`}
                  onClick={() => onSelectChapter(ch.id)}
                >
                  <span className="chapter-num-dot">
                    {ch.num === 0 ? '引' : ch.num === 11 ? '后' : String(ch.num).padStart(2, '0')}
                  </span>
                  <span className="chapter-meta">
                    <div className="chapter-name">{ch.title}</div>
                    <div className="chapter-span">
                      约 {Math.round(ch.charCount / 1000)}k 字
                      {qList.length > 0 ? ` · 自测 ${qDone}/${qList.length}` : ''}
                    </div>
                  </span>
                </button>

                {isActive && ch.topSections.length > 0 && (
                  <div className="reader-toc-list">
                    {ch.topSections.map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        className="reader-toc-link"
                        onClick={() => scrollToHeading(sec.id)}
                      >
                        {sec.text}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="progress-row">
            <span>全书思考题掌握</span>
            <span>
              {masteredIds.size} / {BOOK_STATS.quizzes}
            </span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${Math.round((masteredIds.size / Math.max(1, BOOK_STATS.quizzes)) * 100)}%`,
              }}
            />
          </div>
        </div>
      </aside>

      {/* Main Reading / Quiz Area */}
      <section className="reader-main" ref={scrollRef}>
        <div className="reader-container">
          <div className="reader-banner">
            <div>
              <div className="cheatsheet-kicker">
                {currentMeta.short} · 李博杰《深入理解 AI Agent》原版正本
              </div>
              <h1 className="reader-banner-title">{currentMeta.title}</h1>
            </div>

            <div className="reader-banner-actions">
              <div className="mode-tabs">
                <button
                  type="button"
                  className={`mode-tab ${activeTab === 'read' ? 'mode-tab--active' : ''}`}
                  onClick={() => setActiveTab('read')}
                >
                  <BookOpen size={13} />
                  <span>原书正文</span>
                </button>
                <button
                  type="button"
                  className={`mode-tab ${activeTab === 'quiz' ? 'mode-tab--active' : ''}`}
                  onClick={() => setActiveTab('quiz')}
                  disabled={chapterQuizzes.length === 0}
                >
                  <HelpCircle size={13} />
                  <span>
                    思考题自测 ({masteredInChapter}/{chapterQuizzes.length})
                  </span>
                </button>
              </div>

              {currentMeta.num >= 1 && currentMeta.num <= 10 && (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => onOpenLabChapter(currentMeta.num)}
                >
                  <FlaskConical size={13} />
                  <span>本章实验</span>
                </button>
              )}

              {onJumpToLesson && linkedLessons[0] && (
                <button
                  type="button"
                  className="cs-jump-btn"
                  onClick={() => onJumpToLesson(linkedLessons[0].slug, linkedLessons[0].step)}
                >
                  <Sparkles size={12} />
                  <span>回交互精讲</span>
                </button>
              )}
            </div>
          </div>

          {activeTab === 'read' ? (
            <div className="reader-paper-sheet">
              {loading && <div className="reader-state-msg">正在加载原书章节与配图…</div>}
              {error && <div className="reader-state-msg">{error}</div>}
              {!loading && !error && chapterData && (
                <MarkdownArticle markdown={chapterData.markdown} />
              )}

              <div className="reader-bottom-nav">
                {prevChapter ? (
                  <button
                    type="button"
                    className="nav-action-btn"
                    onClick={() => onSelectChapter(prevChapter.id)}
                  >
                    <ArrowLeft size={14} />
                    <span>
                      {prevChapter.short}：{prevChapter.title}
                    </span>
                  </button>
                ) : (
                  <span />
                )}

                {chapterQuizzes.length > 0 && (
                  <button
                    type="button"
                    className="nav-action-btn nav-action-btn--primary"
                    onClick={() => {
                      setActiveTab('quiz');
                      scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    <HelpCircle size={14} />
                    <span>去做本章 {chapterQuizzes.length} 道思考题</span>
                  </button>
                )}

                {nextChapter ? (
                  <button
                    type="button"
                    className="nav-action-btn"
                    onClick={() => onSelectChapter(nextChapter.id)}
                  >
                    <span>
                      {nextChapter.short}：{nextChapter.title}
                    </span>
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <span />
                )}
              </div>
            </div>
          ) : (
            <div className="quiz-stack">
              <div className="callout-card callout-card--idea">
                <div className="callout-title">
                  <HelpCircle size={14} />
                  <span>
                    主动回忆练习（对应原书 <code className="inline-code">book/reference-answers.md</code>）
                  </span>
                </div>
                <p className="callout-body">
                  先在下方笔记框写下你自己的工程判断（自动保存在本机浏览器），再展开参考答案对照思路盲区。
                </p>
              </div>

              {chapterQuizzes.map((q) => {
                const isRevealed = revealedIds.has(q.id);
                const isDone = masteredIds.has(q.id);
                return (
                  <div
                    key={q.id}
                    id={q.id}
                    data-target={q.id === quizId}
                    className={`quiz-card ${isDone ? 'quiz-card--mastered' : ''}`}
                  >
                    <div className="quiz-card-head">
                      <span className="step-badge step-badge--INSIGHT">
                        Q{q.num} · {q.stars}
                      </span>
                      <button
                        type="button"
                        className={`stage-ctrl-btn ${isDone ? 'stage-ctrl-btn--active' : ''}`}
                        onClick={() => toggleMastered(q.id)}
                      >
                        {isDone ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                        <span>{isDone ? '已掌握' : '标记掌握'}</span>
                      </button>
                    </div>

                    <div className="quiz-question">{renderRichText(q.question)}</div>

                    <textarea
                      className="quiz-textarea"
                      rows={3}
                      value={notes[q.id] ?? ''}
                      onChange={(e) => updateNote(q.id, e.target.value)}
                      placeholder="先写下你的设计权衡或关键要点（本地自动保存）…"
                    />

                    <div className="quiz-actions">
                      <button
                        type="button"
                        className="stage-ctrl-btn"
                        onClick={() => toggleReveal(q.id)}
                      >
                        {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                        <span>{isRevealed ? '收起参考答案' : '揭晓参考答案'}</span>
                      </button>
                    </div>

                    {isRevealed && (
                      <div className="quiz-answer-box">
                        <div className="diff-kicker">REFERENCE OUTLINE · 原书参考答案提纲</div>
                        <p className="quiz-answer-text">{renderRichText(q.answer)}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
