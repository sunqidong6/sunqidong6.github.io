import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, ChevronRight } from 'lucide-react';
import { useBookChapter } from '../utils/bookChapter';
import { bookSection } from '../utils/bookSection';

interface BookExcerptProps {
  chapterId: string;
  chapterNumber: number;
  headingQuery: string;
  onRead: () => void;
}

export function BookExcerpt({ chapterId, chapterNumber, headingQuery, onRead }: BookExcerptProps) {
  const scroll = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const { chapterData, MarkdownArticle, loading, error } = useBookChapter(open ? chapterId : undefined);
  const excerpt = useMemo(() => chapterData && bookSection(chapterData.markdown, headingQuery),
    [chapterData, headingQuery]);

  useLayoutEffect(() => {
    const el = scroll.current;
    if (open && excerpt && el?.dataset.restore) {
      el.scrollTop = Number(el.dataset.restore);
      delete el.dataset.restore;
    }
  }, [open, excerpt]);

  return (
    <details className="book-excerpt" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>
        <BookOpen size={17} />
        <strong>{open ? '收起' : '展开'}原书对应原文</strong>
        <span>第 {chapterNumber} 章 · {headingQuery}</span>
        <ChevronRight size={16} />
      </summary>
      <div ref={scroll} className="excerpt-scroll" tabIndex={0} role="region" aria-label="原书节选">
        {open && excerpt && MarkdownArticle ? <MarkdownArticle markdown={excerpt} /> : (
          <p role="status">{loading ? '正在加载原书…' : error || '未找到对应小节，请打开原书页查看。'}</p>
        )}
      </div>
      <button type="button" className="excerpt-continue" onClick={onRead}>
        去原书页继续通读全章 <ArrowRight size={15} />
      </button>
    </details>
  );
}
