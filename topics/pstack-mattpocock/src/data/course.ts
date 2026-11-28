import catalogJson from './generated/catalog.json';
import excerptsJson from './generated/excerpts.json';
import statsJson from './generated/stats.json';
import type { CatalogEntry, ChapterSpec, SourceExcerpt, StepSpec } from '../types/course';
import { CHAPTERS_PART_1 } from './chapters-part1';
import { CHAPTERS_PART_2 } from './chapters-part2';
import { QUIZZES } from './quizzes';

export const CHAPTERS: ChapterSpec[] = [...CHAPTERS_PART_1, ...CHAPTERS_PART_2];

export const FLAT_STEPS: { chapter: ChapterSpec; step: StepSpec }[] = CHAPTERS.flatMap((chapter) =>
  chapter.steps.map((step) => ({ chapter, step }))
);

export const CATALOG: CatalogEntry[] = catalogJson as CatalogEntry[];

export const EXCERPTS: Record<string, SourceExcerpt> = excerptsJson as Record<string, SourceExcerpt>;

export const STATS = statsJson;

export { QUIZZES };
