import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { BOOK_CHAPTERS_META } from '../data/bookManifest';
import type { QuizItem } from './BookReaderView';
import type { ExperimentItem } from './LabView';
import { sectionText } from './CheatsheetView';
import type { CheatsheetSection, Lesson } from '../types/lesson';

interface SearchEntry {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  searchable: string;
  action: (query: string) => void;
}

interface SearchModalProps {
  open: boolean;
  lessons: Lesson[];
  cheatsheet: CheatsheetSection[];
  onClose: () => void;
  initialQuery?: string;
  onSelectLessonStep: (slug: string, stepNumber: number, query: string) => void;
  onSelectCheatsheet: (sectionId: string, query: string) => void;
  onSelectBookChapter: (chapterId: string, heading?: string, target?: string, query?: string) => void;
  onSelectExperiment: (chapter: number, target: string, query: string) => void;
}

function highlightMatch(text: string, query: string) {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="search-highlight">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export function SearchModal({
  open,
  lessons,
  cheatsheet,
  onClose,
  initialQuery,
  onSelectExperiment,
  onSelectLessonStep,
  onSelectCheatsheet,
  onSelectBookChapter,
}: SearchModalProps) {
  const [query, setQuery] = useState(() => {
    try { return initialQuery ?? sessionStorage.getItem('agent-book:search') ?? ''; }
    catch { return initialQuery ?? ''; }
  });
  const [experiments, setExperiments] = useState<ExperimentItem[]>([]);
  const [quizzes, setQuizzes] = useState<Record<string, QuizItem[]>>({});
  const [loadError, setLoadError] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    inputRef.current?.select();
    if (experiments.length) return;
    const controller = new AbortController();
    const getData = async (file: string) => {
      const response = await fetch('./book-data/' + file, { signal: controller.signal });
      if (!response.ok) throw new Error('加载失败');
      return response.json();
    };
    setLoadError(false);
    Promise.all([getData('experiments.json'), getData('quizzes.json')])
      .then(([data, questions]) => {
        setExperiments(data.experiments);
        setQuizzes(questions);
      })
      .catch(() => { if (!controller.signal.aborted) setLoadError(true); });
    return () => controller.abort();
  }, [open, experiments.length]);

  useEffect(() => {
    try {
      sessionStorage.setItem('agent-book:search', query);
      if (open && resultsRef.current && experiments.length) {
        resultsRef.current.scrollTop = Number(sessionStorage.getItem('agent-book:search-scroll'));
      }
    } catch { /* Keep the query in React state. */ }
  }, [open, query, experiments]);

  const entries = useMemo<SearchEntry[]>(() => {
    if (!open) return [];
    const out: SearchEntry[] = [];
    for (const exp of experiments) {
      out.push({
        id: exp.id,
        title: `实验 ${exp.code} · ${exp.name}`,
        subtitle: exp.summary,
        tag: '实验',
        searchable: `实验 ${exp.code} ${exp.name} ${exp.dirPath} ${exp.summary}`.toLowerCase(),
        action: query => onSelectExperiment(exp.chapter, exp.id, query),
      });
    }
    for (const [chapter, questions] of Object.entries(quizzes)) {
      for (const q of questions) {
        out.push({
          id: q.id, title: q.question, subtitle: `第 ${chapter.slice(7)} 章 · 第 ${q.num} 题`, tag: '思考题',
          searchable: `思考题 ${q.question}`.toLowerCase(),
          action: query => onSelectBookChapter(chapter, undefined, q.id, query),
        });
      }
    }
    for (const lesson of lessons) {
      out.push({
        id: `lesson-${lesson.slug}`,
        title: lesson.title,
        subtitle: `${lesson.bookRef} · ${lesson.subtitle}`,
        tag: '课程',
        searchable: `${lesson.title} ${lesson.subtitle} ${lesson.bookRef} ${lesson.chapterTitle}`.toLowerCase(),
        action: query => onSelectLessonStep(lesson.slug, 1, query),
      });
      for (const step of lesson.steps) {
        out.push({
          id: `step-${lesson.slug}-${step.stepNumber}`,
          title: `${step.shortLabel} — ${step.title}`,
          subtitle: `${lesson.title} · 步骤 ${step.stepNumber}/${lesson.steps.length}`,
          tag: `STEP ${step.stepNumber}`,
          searchable: [
            step.shortLabel,
            step.title,
            step.takeaway,
            step.callout?.title,
            step.callout?.text,
            step.sourceDrawer?.title,
            step.sourceDrawer?.caption,
            step.kpis.map(kpi => kpi.label + ' ' + kpi.value).join(' '),
            step.scene.title,
            step.diffs?.map(d => d.text).join(' '),
            step.recapTable?.map(row => Object.values(row).join(' ')).join(' '),
            step.paragraphs.join(' '),
            step.sourceDrawer?.filePath ?? '',
            step.sourceDrawer?.code ?? '',
          ]
            .join(' ')
            .toLowerCase(),
          action: query => onSelectLessonStep(lesson.slug, step.stepNumber, query),
        });
      }
    }
    for (const sec of cheatsheet) {
      out.push({
        id: `cs-${sec.id}`,
        title: `${sec.index} ${sec.title}`,
        subtitle: sec.subtitle,
        tag: '速查表',
        searchable: sectionText(sec),
        action: query => onSelectCheatsheet(sec.id, query),
      });
    }
    for (const ch of BOOK_CHAPTERS_META) {
      out.push({
        id: `book-${ch.id}`,
        title: `${ch.short} · ${ch.title}`,
        subtitle: `原书正本 · 约 ${Math.round(ch.charCount / 1000)}k 字`,
        tag: '原书',
        searchable: `${ch.short} ${ch.title} ${ch.topSections.map((s) => s.text).join(' ')}`.toLowerCase(),
        action: query => onSelectBookChapter(ch.id, undefined, undefined, query),
      });
      for (const s of ch.topSections) {
        out.push({
          id: `book-${ch.id}-${s.id}`,
          title: s.text,
          subtitle: `原书精读 · ${ch.short} ${ch.title}`,
          tag: '原书节',
          searchable: `${ch.short} ${ch.title} ${s.text}`.toLowerCase(),
          action: query => onSelectBookChapter(ch.id, s.text, undefined, query),
        });
      }
    }
    return out;
  }, [open, experiments, quizzes, lessons, cheatsheet, onSelectExperiment, onSelectLessonStep, onSelectCheatsheet, onSelectBookChapter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.filter(e => e.tag === '课程');
    return entries.filter((e) => e.searchable.includes(q));
  }, [entries, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.max(0, Math.min(filtered.length - 1, selectedIdx + 1));
      setSelectedIdx(next);
      resultsRef.current?.children[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = Math.max(0, selectedIdx - 1);
      setSelectedIdx(prev);
      resultsRef.current?.children[prev]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && e.target === inputRef.current && filtered[selectedIdx]) {
      e.preventDefault();
      filtered[selectedIdx].action(query);
      onClose();
    }
  };

  return (
    <div
      className="search-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="全局搜索"
      onClick={onClose}
    >
      <div className="search-dialog" onClick={(e) => e.stopPropagation()} onKeyDown={handleKeyDown}>
        <div className="search-input-row">
          <Search size={16} />
          <input
            ref={inputRef}
            type="text"
            className="search-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              try { sessionStorage.removeItem('agent-book:search-scroll'); } catch { /* optional */ }
            }}
            placeholder="搜索精讲、实验、思考题、速查表和原书"
          />
          {query && <button type="button" className="icon-btn" onClick={() => {
            setQuery('');
            try { sessionStorage.removeItem('agent-book:search-scroll'); } catch { /* optional */ }
            inputRef.current?.focus();
          }}>清空</button>}
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onClose}
            aria-label="关闭搜索"
          >
            <X size={14} />
          </button>
        </div>

        {loadError && <div role="alert">实验与思考题加载失败，请重新打开搜索。</div>}
        <div className="search-results" ref={resultsRef} onScroll={event => {
          try { sessionStorage.setItem('agent-book:search-scroll', String(event.currentTarget.scrollTop)); }
          catch { /* optional */ }
        }}>
          {filtered.length === 0 ? (
            <div className="search-empty">没有找到与 “{query}” 匹配的内容。</div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`search-hit ${idx === selectedIdx ? 'search-hit--selected' : ''}`}
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => {
                  item.action(query);
                  onClose();
                }}
              >
                <div>
                  <div className="search-hit-title">{highlightMatch(item.title, query)}</div>
                  <div className="search-hit-sub">{highlightMatch(item.subtitle, query)}</div>
                </div>
                <span className="search-hit-tag">{item.tag}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
