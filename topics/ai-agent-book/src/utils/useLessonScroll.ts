import { useLayoutEffect } from 'react';

// Desktop scrolls each column independently. On narrow screens the document scrolls instead.
export function useLessonScroll(onRouteChange: () => void, step?: string) {
  useLayoutEffect(() => {
    if (!step) {
      window.scrollTo(0, 0);
      window.addEventListener('hashchange', onRouteChange);
      return () => window.removeEventListener('hashchange', onRouteChange);
    }
    const key = 'agent-book:position:' + step;
    const columns = () => ['.workbench .sidebar-nav', '.stage-panel', '.inspector-scroll']
      .map(selector => document.querySelector<HTMLElement>(selector));
    const details = Array.from(document.querySelectorAll<HTMLDetailsElement>('.inspector-scroll details'));
    let saved: { page?: number; columns?: number[]; details?: boolean[] } = {};
    try {
      saved = JSON.parse(sessionStorage.getItem(key) || '{}') ?? {};
    } catch { /* Storage may be disabled. */ }
    details.forEach((el, i) => { el.open = saved.details?.[i] ?? el.open; });
    columns().forEach((el, i) => {
      if (el) el.scrollTop = saved.columns?.[i] ?? (i === 0 ? el.scrollTop : 0);
    });
    window.scrollTo(0, saved.page ?? 0);

    const save = () => {
      try {
        sessionStorage.setItem(key, JSON.stringify({
          page: window.scrollY,
          columns: columns().map(el => el?.scrollTop ?? 0),
          details: details.map(el => el.open),
        }));
      } catch { /* The URL still identifies the source step. */ }
    };
    // Read the old columns before React removes them on a mode change.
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
