import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react';
import { X } from 'lucide-react';
import { BOOK_CHAPTERS_META } from './data/bookManifest';
import { CHEATSHEET_SECTIONS } from './data/cheatsheet';
import {
  ALL_LESSONS,
  CHAPTERS,
  getChapterForLesson,
  getLessonBySlug,
  getNextLesson,
} from './data/curriculum';
import { BookReaderView } from './components/BookReaderView';
import { CheatsheetView } from './components/CheatsheetView';
import { InspectorPanel } from './components/InspectorPanel';
import { LabView } from './components/LabView';
import { SearchModal } from './components/SearchModal';
import { Sidebar } from './components/Sidebar';
import { StagePanel } from './components/StagePanel';
import { TopBar, type AppMode } from './components/TopBar';

type Theme = 'light' | 'dark';

interface RouteState {
  mode: AppMode;
  lessonSlug: string;
  stepIndex: number;
  bookChapterId: string;
  bookHeadingQuery?: string;
  labChapterFilter: number;
}

const STORAGE_THEME = 'agent-book-viz-theme';
const STORAGE_DONE = 'agent-book-viz-completed';

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark') {
    return 'dark';
  }
  try {
    if (localStorage.getItem(STORAGE_THEME) === 'dark') return 'dark';
  } catch {
    // ignore
  }
  return 'light';
}

function loadCompleted(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_DONE);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
  } catch {
    // ignore
  }
  return new Set();
}

function parseHash(hash: string): RouteState {
  const firstSlug = ALL_LESSONS[0]?.slug ?? '';
  const cleaned = hash.replace(/^#\/?/, '').trim();

  if (/^cheatsheet\/?$/.test(cleaned)) {
    return {
      mode: 'cheatsheet',
      lessonSlug: firstSlug,
      stepIndex: 0,
      bookChapterId: 'chapter1',
      labChapterFilter: 0,
    };
  }

  const labMatch = cleaned.match(/^lab(?:\/(\d+))?\/?$/);
  if (labMatch) {
    return {
      mode: 'lab',
      lessonSlug: firstSlug,
      stepIndex: 0,
      bookChapterId: 'chapter1',
      labChapterFilter: labMatch[1] ? parseInt(labMatch[1], 10) : 0,
    };
  }

  const readMatch = cleaned.match(/^read(?:\/([^/?]+))?\/?$/);
  if (readMatch) {
    const reqCh = readMatch[1] || 'chapter1';
    const valid = BOOK_CHAPTERS_META.some((c) => c.id === reqCh) ? reqCh : 'chapter1';
    return {
      mode: 'read',
      lessonSlug: firstSlug,
      stepIndex: 0,
      bookChapterId: valid,
      labChapterFilter: 0,
    };
  }

  const m = cleaned.match(/^learn\/([^/]+)(?:\/(\d+))?\/?$/);
  if (m) {
    let slug = m[1];
    try {
      slug = decodeURIComponent(m[1]);
    } catch {
      // keep raw
    }
    const lesson = getLessonBySlug(slug) ?? ALL_LESSONS[0];
    if (lesson) {
      const req = m[2] ? parseInt(m[2], 10) : 1;
      const idx = Math.max(0, Math.min(lesson.steps.length - 1, (Number.isNaN(req) ? 1 : req) - 1));
      return {
        mode: 'learn',
        lessonSlug: lesson.slug,
        stepIndex: idx,
        bookChapterId: 'chapter1',
        labChapterFilter: 0,
      };
    }
  }

  return {
    mode: 'learn',
    lessonSlug: firstSlug,
    stepIndex: 0,
    bookChapterId: 'chapter1',
    labChapterFilter: 0,
  };
}

function toHash(r: RouteState): string {
  if (r.mode === 'cheatsheet') return '#/cheatsheet';
  if (r.mode === 'lab') return r.labChapterFilter > 0 ? `#/lab/${r.labChapterFilter}` : '#/lab';
  if (r.mode === 'read') return `#/read/${r.bookChapterId}`;
  return `#/learn/${encodeURIComponent(r.lessonSlug)}/${r.stepIndex + 1}`;
}

export function App() {
  const [route, setRoute] = useState<RouteState>(() =>
    parseHash(typeof window !== 'undefined' ? window.location.hash : ''),
  );
  const [lastLearn, setLastLearn] = useState({
    lessonSlug: route.lessonSlug || ALL_LESSONS[0]?.slug || '',
    stepIndex: route.mode === 'learn' ? route.stepIndex : 0,
  });
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [completed, setCompleted] = useState<Set<string>>(loadCompleted);
  const [isPlaying, setIsPlaying] = useState(true);
  const [replayKey, setReplayKey] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = useCallback((next: RouteState) => {
    setRoute(next);
    if (next.mode === 'learn' && next.lessonSlug) {
      setLastLearn({ lessonSlug: next.lessonSlug, stepIndex: next.stepIndex });
    }
    const h = toHash(next);
    if (window.location.hash !== h) {
      window.location.hash = h;
    }
  }, []);

  useEffect(() => {
    const canonical = toHash(parseHash(window.location.hash));
    if (window.location.hash !== canonical) {
      window.history.replaceState(null, '', canonical);
    }
  }, []);

  useEffect(() => {
    const onHash = () => {
      const parsed = parseHash(window.location.hash);
      setRoute(parsed);
      if (parsed.mode === 'learn' && parsed.lessonSlug) {
        setLastLearn({ lessonSlug: parsed.lessonSlug, stepIndex: parsed.stepIndex });
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const currentLesson = useMemo(
    () => getLessonBySlug(route.lessonSlug) ?? ALL_LESSONS[0],
    [route.lessonSlug],
  );

  const safeStepIdx = useMemo(() => {
    if (!currentLesson) return 0;
    return Math.max(0, Math.min(currentLesson.steps.length - 1, route.stepIndex));
  }, [currentLesson, route.stepIndex]);

  const currentStep = currentLesson?.steps[safeStepIdx];
  const currentChapter = currentLesson ? getChapterForLesson(currentLesson) : undefined;
  const nextLesson = currentLesson ? getNextLesson(currentLesson.slug) : undefined;

  useEffect(() => {
    if (route.mode !== 'learn' || !currentLesson) return;
    if (safeStepIdx === currentLesson.steps.length - 1) {
      setCompleted((prev) => {
        if (prev.has(currentLesson.slug)) return prev;
        const next = new Set(prev);
        next.add(currentLesson.slug);
        try {
          localStorage.setItem(STORAGE_DONE, JSON.stringify([...next]));
        } catch {
          // ignore
        }
        return next;
      });
    }
  }, [route.mode, currentLesson, safeStepIdx]);

  const applyTheme = useCallback((nextTheme: Theme) => {
    if (nextTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem(STORAGE_THEME, nextTheme);
    } catch {
      // ignore
    }
  }, []);

  const handleToggleTheme = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark';
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const startVT = (
        document as Document & {
          startViewTransition?: (cb: () => void) => { ready: Promise<void> };
        }
      ).startViewTransition?.bind(document);

      if (!startVT || reduced) {
        setTheme(nextTheme);
        applyTheme(nextTheme);
        return;
      }

      const rect = e.currentTarget.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const vt = startVT(() => {
        setTheme(nextTheme);
        applyTheme(nextTheme);
      });

      vt.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
            },
            {
              duration: 420,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => {
          // already applied
        });
    },
    [theme, applyTheme],
  );

  const handleSelectLesson = useCallback(
    (slug: string, stepNumber = 1) => {
      const lesson = getLessonBySlug(slug);
      const idx = lesson ? Math.max(0, Math.min(lesson.steps.length - 1, stepNumber - 1)) : 0;
      navigate({
        mode: 'learn',
        lessonSlug: slug,
        stepIndex: idx,
        bookChapterId: route.bookChapterId,
        labChapterFilter: 0,
      });
      setIsPlaying(true);
      setReplayKey((k) => k + 1);
      setMobileMenuOpen(false);
    },
    [navigate, route.bookChapterId],
  );

  const handleSelectStep = useCallback(
    (idx: number) => {
      if (!currentLesson) return;
      const clamped = Math.max(0, Math.min(currentLesson.steps.length - 1, idx));
      navigate({
        mode: 'learn',
        lessonSlug: currentLesson.slug,
        stepIndex: clamped,
        bookChapterId: route.bookChapterId,
        labChapterFilter: 0,
      });
      setIsPlaying(true);
    },
    [currentLesson, navigate, route.bookChapterId],
  );

  const handlePrevStep = useCallback(() => {
    if (safeStepIdx > 0) handleSelectStep(safeStepIdx - 1);
  }, [safeStepIdx, handleSelectStep]);

  const handleNextStep = useCallback(() => {
    if (currentLesson && safeStepIdx < currentLesson.steps.length - 1) {
      handleSelectStep(safeStepIdx + 1);
    }
  }, [currentLesson, safeStepIdx, handleSelectStep]);

  const handleReplay = useCallback(() => {
    setIsPlaying(true);
    setReplayKey((k) => k + 1);
  }, []);

  const handleOpenBook = useCallback(
    (chapterId: string, headingQuery?: string) => {
      navigate({
        mode: 'read',
        lessonSlug: lastLearn.lessonSlug,
        stepIndex: lastLearn.stepIndex,
        bookChapterId: chapterId,
        bookHeadingQuery: headingQuery,
        labChapterFilter: 0,
      });
    },
    [lastLearn, navigate],
  );

  const handleOpenLab = useCallback(
    (chapterNum = 0) => {
      navigate({
        mode: 'lab',
        lessonSlug: lastLearn.lessonSlug,
        stepIndex: lastLearn.stepIndex,
        bookChapterId: route.bookChapterId,
        labChapterFilter: chapterNum,
      });
    },
    [lastLearn, navigate, route.bookChapterId],
  );

  const handleChangeMode = useCallback(
    (mode: AppMode) => {
      navigate({
        mode,
        lessonSlug: lastLearn.lessonSlug,
        stepIndex: lastLearn.stepIndex,
        bookChapterId: route.bookChapterId || 'chapter1',
        labChapterFilter: mode === 'lab' ? 0 : route.labChapterFilter,
      });
    },
    [lastLearn, navigate, route.bookChapterId, route.labChapterFilter],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
        return;
      }
      if (searchOpen || route.mode !== 'learn') return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevStep();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextStep();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleReplay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, route.mode, handlePrevStep, handleNextStep, handleReplay]);

  const handleSelectCheatsheet = useCallback(
    (sectionId: string) => {
      handleChangeMode('cheatsheet');
      window.setTimeout(() => {
        document.getElementById(`cs-${sectionId}`)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    },
    [handleChangeMode],
  );

  return (
    <div className="app-shell">
      <TopBar
        mode={route.mode}
        theme={theme}
        onChangeMode={handleChangeMode}
        onToggleTheme={handleToggleTheme}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onGoHome={() => handleSelectLesson(ALL_LESSONS[0].slug, 1)}
      />

      {route.mode === 'cheatsheet' && (
        <CheatsheetView
          sections={CHEATSHEET_SECTIONS}
          onJumpToLesson={(slug, step) => handleSelectLesson(slug, step ?? 1)}
        />
      )}

      {route.mode === 'lab' && (
        <LabView
          initialChapterFilter={route.labChapterFilter}
          onOpenBookChapter={(chId) => handleOpenBook(chId)}
        />
      )}

      {route.mode === 'read' && (
        <BookReaderView
          chapterId={route.bookChapterId}
          headingQuery={route.bookHeadingQuery}
          onSelectChapter={(chId, q) => handleOpenBook(chId, q)}
          onJumpToLesson={(slug) => handleSelectLesson(slug, 1)}
          onOpenLabChapter={(chNum) => handleOpenLab(chNum)}
        />
      )}

      {route.mode === 'learn' && currentLesson && currentStep && (
        <main
          className={`workbench ${sidebarCollapsed ? 'workbench--sidebar-collapsed' : ''}`}
        >
          <Sidebar
            chapters={CHAPTERS}
            activeLessonSlug={currentLesson.slug}
            completedLessons={completed}
            totalLessons={ALL_LESSONS.length}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
            onSelectLesson={(slug) => handleSelectLesson(slug, 1)}
          />

          <StagePanel
            lesson={currentLesson}
            step={currentStep}
            stepIndex={safeStepIdx}
            totalSteps={currentLesson.steps.length}
            chapterColor={currentChapter?.color ?? 'sage'}
            isPlaying={isPlaying}
            replayKey={replayKey}
            canPrev={safeStepIdx > 0}
            canNext={safeStepIdx < currentLesson.steps.length - 1}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onReplay={handleReplay}
            onSelectStep={handleSelectStep}
            onPrevStep={handlePrevStep}
            onNextStep={handleNextStep}
          />

          <InspectorPanel
            lesson={currentLesson}
            step={currentStep}
            stepIndex={safeStepIdx}
            totalSteps={currentLesson.steps.length}
            nextLesson={nextLesson}
            canPrev={safeStepIdx > 0}
            canNext={safeStepIdx < currentLesson.steps.length - 1}
            onSelectStep={handleSelectStep}
            onPrevStep={handlePrevStep}
            onNextStep={handleNextStep}
            onGoNextLesson={() => nextLesson && handleSelectLesson(nextLesson.slug, 1)}
            onOpenOriginalBook={(chId, q) => handleOpenBook(chId, q)}
            onOpenLab={(chNum) => handleOpenLab(chNum ?? 0)}
          />
        </main>
      )}

      {mobileMenuOpen && (
        <div className="mobile-drawer-backdrop" onClick={() => setMobileMenuOpen(false)}>
          <div className="mobile-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sidebar-header">
              <span className="sidebar-heading">课程目录</span>
              <button
                type="button"
                className="sidebar-collapse-btn"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="关闭目录"
              >
                <X size={14} />
              </button>
            </div>
            <Sidebar
              chapters={CHAPTERS}
              activeLessonSlug={currentLesson?.slug ?? ''}
              completedLessons={completed}
              totalLessons={ALL_LESSONS.length}
              collapsed={false}
              onToggleCollapse={() => setMobileMenuOpen(false)}
              onSelectLesson={(slug) => handleSelectLesson(slug, 1)}
            />
          </div>
        </div>
      )}

      <SearchModal
        open={searchOpen}
        lessons={ALL_LESSONS}
        cheatsheet={CHEATSHEET_SECTIONS}
        onClose={() => setSearchOpen(false)}
        onSelectLessonStep={(slug, step) => handleSelectLesson(slug, step)}
        onSelectCheatsheet={handleSelectCheatsheet}
        onSelectBookChapter={(chId, q) => handleOpenBook(chId, q)}
      />
    </div>
  );
}
