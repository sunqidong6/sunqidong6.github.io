import { LESSON_TO_BOOK_MAP } from './bookManifest';

// The final lesson covers both chapters. Keep the step mapping outside the generated manifest.
export function bookForStep(slug: string, number: number) {
  if (slug === 'evolution-multi-agent' && number >= 2) {
    return { chapterId: 'chapter10', headingQuery: '多 Agent', label: '原书第 10 章 · 多 Agent 协作' };
  }
  return LESSON_TO_BOOK_MAP[slug];
}
