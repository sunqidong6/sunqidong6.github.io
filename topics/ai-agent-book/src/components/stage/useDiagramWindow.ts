import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

const STORAGE = 'agent-book:diagram-window:v1';
const GAP = 16;

type Point = { x: number; y: number };
type Preferences = { position?: Point; large: boolean; minimized: boolean };
const defaults: Preferences = { large: false, minimized: false };

function readPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) ?? 'null');
    const point = saved?.position;
    return {
      large: saved?.large === true,
      minimized: saved?.minimized === true,
      position: Number.isFinite(point?.x) && Number.isFinite(point?.y) ? point : undefined,
    };
  } catch {
    return defaults;
  }
}

// Observe the slot, never the moving card. The viewport root accounts for both
// the independently scrolling lesson pane and document scrolling on tablets.
function useDiagramMode(enabled: boolean) {
  const slot = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'inline' | 'floating' | 'shortcut'>('inline');

  useLayoutEffect(() => {
    if (!enabled || !slot.current) return;
    const desktop = window.matchMedia('(min-width: 960px)');
    const target = slot.current;
    const observer = new IntersectionObserver(entries => {
      // One delivery can include both the resize and a subsequent scroll.
      const entry = entries[entries.length - 1];
      const above = entry.boundingClientRect.top < 0;
      if (!desktop.matches) {
        setMode(above && !entry.isIntersecting ? 'shortcut' : 'inline');
        return;
      }
      // Use separate thresholds so a few pixels of reverse scroll cannot toggle the card.
      setMode(previous => {
        const threshold = previous === 'floating' ? 0.25 : 0.18;
        return above && entry.intersectionRatio < threshold ? 'floating' : 'inline';
      });
    }, { threshold: [0, 0.18, 0.25] });

    // Resizing can switch the scroll root even without crossing 960px.
    const observe = () => {
      observer.takeRecords();
      observer.disconnect();
      observer.observe(target);
    };
    observe();
    window.addEventListener('resize', observe);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', observe);
    };
  }, [enabled]);
  return { slot, mode };
}

function getBounds(card: HTMLElement) {
  const top = document.querySelector('.topbar')!.getBoundingClientRect().height;
  const bottom = document.querySelector('.step-rail')!.getBoundingClientRect().top;
  const right = document.documentElement.clientWidth - card.offsetWidth - GAP;
  const lower = bottom - card.offsetHeight - GAP;
  return { left: GAP, right, top: top + GAP, lower };
}

function place(card: HTMLElement, bounds: ReturnType<typeof getBounds>, point?: Point) {
  const { left, right, top, lower } = bounds;
  const x = Math.max(left, Math.min(right, point?.x ?? right));
  const y = Math.max(top, Math.min(lower, point?.y ?? lower));
  card.style.setProperty('--pip-x', x + 'px');
  card.style.setProperty('--pip-y', y + 'px');
  return { x, y };
}

export function useDiagramWindow(enabled: boolean) {
  const { slot, mode } = useDiagramMode(enabled);
  const card = useRef<HTMLDivElement>(null);
  const [prefs, setPrefs] = useState(() => enabled ? readPreferences() : defaults);
  const floating = mode === 'floating' && !prefs.minimized;
  const drag = useRef<{
    id: number;
    offset: Point;
    bounds: ReturnType<typeof getBounds>;
    position: Point;
  } | null>(null);

  function save(change: Partial<Preferences>) {
    const next = { ...prefs, ...change };
    setPrefs(next);
    try {
      localStorage.setItem(STORAGE, JSON.stringify(next));
    } catch { /* Keep the current view usable without storage. */ }
  }

  useLayoutEffect(() => {
    const el = card.current;
    if (!floating || !el) return;
    const fit = () => {
      const bounds = getBounds(el);
      if (drag.current) drag.current.bounds = bounds;
      place(el, bounds, drag.current?.position ?? prefs.position);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => {
      drag.current = null;
      window.removeEventListener('resize', fit);
    };
  }, [floating, prefs.large, prefs.position]);

  const handle = {
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (event.button !== 0 || !event.isPrimary || drag.current) return;
      const el = card.current!;
      const { x, y } = el.getBoundingClientRect();
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = {
        id: event.pointerId,
        offset: { x: event.clientX - x, y: event.clientY - y },
        bounds: getBounds(el),
        position: { x, y },
      };
    },
    onPointerMove(event: PointerEvent<HTMLButtonElement>) {
      const active = drag.current;
      if (active?.id !== event.pointerId) return;
      // Move only the composited window while dragging. Persist once on release.
      active.position = place(card.current!, active.bounds, {
        x: event.clientX - active.offset.x,
        y: event.clientY - active.offset.y,
      });
    },
    onLostPointerCapture(event: PointerEvent<HTMLButtonElement>) {
      if (drag.current?.id !== event.pointerId) return;
      save({ position: drag.current.position });
      drag.current = null;
    },
    onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const el = card.current!;
      const { x, y } = el.getBoundingClientRect();
      const distance = event.shiftKey ? 48 : 12;
      const dx = event.key === 'ArrowLeft' ? -distance : event.key === 'ArrowRight' ? distance : 0;
      const dy = event.key === 'ArrowUp' ? -distance : event.key === 'ArrowDown' ? distance : 0;
      save({ position: place(el, getBounds(el), { x: x + dx, y: y + dy }) });
    },
  };

  const docked = !prefs.minimized;
  return { slot, card, mode, floating, docked, large: prefs.large, save, handle };
}
