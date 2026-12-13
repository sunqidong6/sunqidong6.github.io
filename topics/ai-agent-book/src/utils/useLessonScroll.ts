import { useLayoutEffect, useRef } from 'react';

interface LessonPosition {
  page: number;
  sidebar: number;
  lesson: number;
  excerpt: number;
  details: boolean[];
}

// Moving between steps starts at the question. Returning from Read/Lab restores
// the same step, its disclosures and either the desktop pane or the narrow page.
export function useLessonScroll(onRouteChange: () => void, step?: string) {
  const previous = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    const switchingSteps = previous.current && previous.current !== step;
    previous.current = step;
    if (!step) {
      window.scrollTo(0, 0);
      window.addEventListener('hashchange', onRouteChange);
      return () => window.removeEventListener('hashchange', onRouteChange);
    }
    const key = 'agent-book:position:v2:' + step;
    const sidebar = () => document.querySelector<HTMLElement>('.workbench .sidebar-nav');
    const lesson = document.querySelector<HTMLElement>('.lesson-scroll')!;
    const excerpt = lesson.querySelector<HTMLElement>('.excerpt-scroll')!;
    const details = Array.from(lesson.querySelectorAll('details'));
    let saved: LessonPosition | null = null;
    try {
      if (!switchingSteps) saved = JSON.parse(sessionStorage.getItem(key) || 'null');
    } catch { /* Storage may be disabled. */ }
    if (saved) {
      const nav = sidebar();
      if (nav) nav.scrollTop = saved.sidebar;
      const open = saved.details;
      details.forEach((el, i) => { el.open = open?.[i] ?? false; });
      // The lazy article can only scroll after its Markdown has rendered.
      excerpt.dataset.restore = String(saved.excerpt);
    }
    lesson.scrollTop = saved?.lesson ?? 0;
    window.scrollTo(0, saved?.page ?? 0);

    const save = () => {
      try {
        const position: LessonPosition = {
          page: window.scrollY,
          sidebar: sidebar()?.scrollTop ?? 0,
          lesson: lesson.scrollTop,
          excerpt: excerpt.scrollTop,
          details: details.map(el => el.open),
        };
        sessionStorage.setItem(key, JSON.stringify(position));
      } catch { /* The URL still identifies the source step. */ }
    };
    const onHash = () => {
      save();
      onRouteChange();
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('pagehide', save);
    };
  }, [step, onRouteChange]);
}
