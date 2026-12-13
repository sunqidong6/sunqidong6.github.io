import type { Chapter, Lesson } from '../types/lesson';
import { CHAPTERS_01_02 } from './chapters/mod01_02';
import { CHAPTERS_03_04 } from './chapters/mod03_04';
import { CHAPTERS_05_06 } from './chapters/mod05_06';

export const CHAPTERS: Chapter[] = [
  ...CHAPTERS_01_02,
  ...CHAPTERS_03_04,
  ...CHAPTERS_05_06,
];

export const ALL_LESSONS: Lesson[] = CHAPTERS.flatMap((c) => c.lessons);

export function getLessonBySlug(slug: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.slug === slug);
}

export function getChapterForLesson(lesson: Lesson): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === lesson.chapterId);
}

export function getNextLesson(currentSlug: string): Lesson | undefined {
  const idx = ALL_LESSONS.findIndex((l) => l.slug === currentSlug);
  if (idx === -1 || idx + 1 >= ALL_LESSONS.length) return undefined;
  return ALL_LESSONS[idx + 1];
}
