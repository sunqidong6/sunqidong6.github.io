import { useEffect, useState } from 'react';
import { FLAT_STEPS } from '../data/course';

const key = 'pstack-matt-workbench:progress:v2';
const ids = new Set(FLAT_STEPS.map(({ step }) => step.id));

function load() {
  const valid = (items: unknown) => new Set<string>(Array.isArray(items) ? items.filter(id => ids.has(id)) : []);
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (saved) return { seen: valid(saved.seen), mastered: valid(saved.mastered) };
    // v1 seeded the first step and recorded visits as completions.
    const seen = valid(JSON.parse(localStorage.getItem('pstack-matt-workbench:progress:v1') ?? '[]'));
    seen.delete(FLAT_STEPS[0].step.id);
    return { seen, mastered: valid([]) };
  } catch {
    return { seen: valid([]), mastered: valid([]) };
  }
}

export function useProgress(active?: string) {
  const [progress, setProgress] = useState(load);
  useEffect(() => {
    if (!active) return;
    setProgress(p => p.seen.has(active) ? p : { ...p, seen: new Set(p.seen).add(active) });
  }, [active]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify({ seen: [...progress.seen], mastered: [...progress.mastered] }));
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
