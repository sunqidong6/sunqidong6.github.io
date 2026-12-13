import { useEffect, useState } from 'react';

interface BookChapter {
  markdown: string;
  headings: { id: string; level: number; text: string }[];
}

// Read and inline excerpts share in-flight requests as well as completed chapters.
const chapters = new Map<string, Promise<BookChapter>>();

function loadChapter(id: string) {
  let request = chapters.get(id);
  if (!request) {
    request = fetch(`./book-data/chapters/${id}.json`)
      .then(async response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data: BookChapter = await response.json();
        if (!data.markdown || !Array.isArray(data.headings)) throw new Error('章节内容不完整');
        return data;
      })
      .catch(error => {
        chapters.delete(id);
        throw error;
      });
    chapters.set(id, request);
  }
  return request;
}

// Fetch the renderer in parallel with the first chapter. Both views can then
// position the article as soon as the content is ready.
async function loadContent(id: string) {
  const [chapterData, { MarkdownArticle }] = await Promise.all([
    loadChapter(id),
    import('./markdownRenderer'),
  ]);
  return { chapterData, MarkdownArticle };
}

export function useBookChapter(chapterId?: string) {
  const [content, setContent] = useState<Awaited<ReturnType<typeof loadContent>>>();
  const [error, setError] = useState('');
  useEffect(() => {
    if (!chapterId) return;
    let cancelled = false;
    setContent(undefined);
    setError('');
    loadContent(chapterId).then(
      data => { if (!cancelled) setContent(data); },
      () => { if (!cancelled) setError('原书暂时无法加载，请稍后重试。'); },
    );
    return () => { cancelled = true; };
  }, [chapterId]);
  return { ...content, loading: !content && !error, error };
}
