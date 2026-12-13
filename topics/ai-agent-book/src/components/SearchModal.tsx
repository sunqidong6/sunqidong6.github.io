import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { BOOK_CHAPTERS_META } from '../data/bookManifest';
import type { CheatsheetSection, Lesson } from '../types/lesson';

interface SearchEntry {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  searchable: string;
  action: () => void;
}

interface SearchModalProps {
  open: boolean;
  lessons: Lesson[];
  cheatsheet: CheatsheetSection[];
  onClose: () => void;
  onSelectLessonStep: (slug: string, stepNumber: number) => void;
  onSelectCheatsheet: (sectionId: string) => void;
  onSelectBookChapter: (chapterId: string, headingQuery?: string) => void;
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
  onSelectLessonStep,
  onSelectCheatsheet,
  onSelectBookChapter,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const entries = useMemo<SearchEntry[]>(() => {
    const out: SearchEntry[] = [];
    for (const lesson of lessons) {
      out.push({
        id: `lesson-${lesson.slug}`,
        title: lesson.title,
        subtitle: `${lesson.bookRef} · ${lesson.subtitle}`,
        tag: '课程',
        searchable: `${lesson.title} ${lesson.subtitle} ${lesson.bookRef} ${lesson.chapterTitle}`.toLowerCase(),
        action: () => onSelectLessonStep(lesson.slug, 1),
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
            step.paragraphs.join(' '),
            step.sourceDrawer?.filePath ?? '',
            step.sourceDrawer?.code ?? '',
          ]
            .join(' ')
            .toLowerCase(),
          action: () => onSelectLessonStep(lesson.slug, step.stepNumber),
        });
      }
    }
    for (const sec of cheatsheet) {
      out.push({
        id: `cs-${sec.id}`,
        title: `${sec.index} ${sec.title}`,
        subtitle: sec.subtitle,
        tag: '速查表',
        searchable: `${sec.index} ${sec.title} ${sec.subtitle}`.toLowerCase(),
        action: () => onSelectCheatsheet(sec.id),
      });
    }
    for (const ch of BOOK_CHAPTERS_META) {
      out.push({
        id: `book-${ch.id}`,
        title: `${ch.short} · ${ch.title}`,
        subtitle: `原书正本 · 约 ${Math.round(ch.charCount / 1000)}k 字`,
        tag: '原书',
        searchable: `${ch.short} ${ch.title} ${ch.topSections.map((s) => s.text).join(' ')}`.toLowerCase(),
        action: () => onSelectBookChapter(ch.id),
      });
      for (const s of ch.topSections) {
        out.push({
          id: `book-${ch.id}-${s.id}`,
          title: s.text,
          subtitle: `原书精读 · ${ch.short} ${ch.title}`,
          tag: '原书节',
          searchable: `${ch.short} ${ch.title} ${s.text}`.toLowerCase(),
          action: () => onSelectBookChapter(ch.id, s.text),
        });
      }
    }
    return out;
  }, [lessons, cheatsheet, onSelectLessonStep, onSelectCheatsheet, onSelectBookChapter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 14);
    return entries.filter((e) => e.searchable.includes(q)).slice(0, 24);
  }, [entries, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      filtered[selectedIdx].action();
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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="输入关键词搜索：KV Cache、RAG、MCP、ReAct、GRPO、Harness…"
          />
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onClose}
            aria-label="关闭搜索"
          >
            <X size={14} />
          </button>
        </div>

        <div className="search-results">
          {filtered.length === 0 ? (
            <div className="search-empty">没有找到与 “{query}” 匹配的课程或步骤。</div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`search-hit ${idx === selectedIdx ? 'search-hit--selected' : ''}`}
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => {
                  item.action();
                  onClose();
                }}
              >
                <div>
                  <div className="search-hit-title">{highlightMatch(item.title, query)}</div>
                  <div className="search-hit-sub">{item.subtitle}</div>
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
