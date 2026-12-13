import { useEffect, useState } from 'react';
import { ALL_LESSONS } from '../data/curriculum';

export const stepKey = (slug: string, number: number) => slug + '/' + number;
const steps = new Set(ALL_LESSONS.flatMap(l => l.steps.map(s => stepKey(l.slug, s.stepNumber))));
export const stepCount = steps.size;
const storageKey = 'agent-book-viz-progress:v2';

function loadProgress() {
  const valid = (items: unknown) => new Set<string>(Array.isArray(items) ? items.filter(id => steps.has(id)) : []);
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (saved) return { seen: valid(saved.seen), mastered: valid(saved.mastered) };
    // The old per-lesson flag only established that the last step was opened.
    const legacy = JSON.parse(localStorage.getItem('agent-book-viz-completed') ?? '[]');
    if (Array.isArray(legacy)) {
      const seen = ALL_LESSONS.filter(l => legacy.includes(l.slug)).map(l => stepKey(l.slug, l.steps.length));
      return { seen: valid(seen), mastered: valid([]) };
    }
  } catch { /* Storage is optional. */ }
  return { seen: valid([]), mastered: valid([]) };
}

export function useProgress(active?: string) {
  const [progress, setProgress] = useState(loadProgress);
  useEffect(() => {
    if (!active) return;
    setProgress(p => p.seen.has(active) ? p : { ...p, seen: new Set(p.seen).add(active) });
  }, [active]);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ seen: [...progress.seen], mastered: [...progress.mastered] }));
    } catch { /* Keep in memory when storage is disabled. */ }
  }, [progress]);

  function toggleMastered() {
    if (!active) return;
    setProgress(p => {
      const mastered = new Set(p.mastered);
      if (!mastered.delete(active)) mastered.add(active);
      return { ...p, mastered };
    });
  }
  return { ...progress, toggleMastered };
}
