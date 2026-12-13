import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react';
import { stepKey, useProgress } from './utils/useProgress';
import { X } from 'lucide-react';
import { BOOK_CHAPTERS_META } from './data/bookManifest';
import { bookForStep } from './data/bookLinks';
import { LessonNav } from './components/LessonNav';
import { useLessonScroll } from './utils/useLessonScroll';
import { CHEATSHEET_SECTIONS } from './data/cheatsheet';
import {
  ALL_LESSONS,
  CHAPTERS,
  getLessonBySlug,
  getNextLesson,
} from './data/curriculum';
import { BookReaderView } from './components/BookReaderView';
import { CheatsheetView } from './components/CheatsheetView';
import { LessonNotes } from './components/LessonNotes';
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
  query?: string;
  target?: string;
  fromLesson?: boolean;
}

const STORAGE_THEME = 'agent-book-viz-theme';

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

function parseHash(hash: string): RouteState {
  const [path, params] = hash.replace(/^#\/?/, '').split('?');
  const search = new URLSearchParams(params);
  const [view, part, number] = path.split('/');
  const mode = view === 'lab' || view === 'read' || view === 'cheatsheet' ? view : 'learn';
  const [slug, requested] = mode === 'learn'
    ? [part, number]
    : (search.get('from') ?? '').split('/');
  const source = getLessonBySlug(slug);
  const lesson = source ?? ALL_LESSONS[0];
  const step = Number(requested);
  return {
    mode,
    lessonSlug: lesson.slug,
    stepIndex: Number.isInteger(step) ? Math.max(0, Math.min(lesson.steps.length - 1, step - 1)) : 0,
    bookChapterId: BOOK_CHAPTERS_META.some(c => c.id === part) ? part : 'chapter1',
    bookHeadingQuery: search.get('heading') ?? undefined,
    labChapterFilter: mode === 'lab' && /^([1-9]|10)$/.test(part) ? Number(part) : 0,
    query: search.get('q') ?? undefined,
    target: search.get('target') ?? undefined,
    fromLesson: mode === 'learn' || Boolean(source),
  };
}

function toHash(r: RouteState): string {
  const step = stepKey(r.lessonSlug, r.stepIndex + 1);
  const params = new URLSearchParams();
  if (r.mode !== 'learn' && r.fromLesson) params.set('from', step);
  if (r.query) params.set('q', r.query);
  if (r.target) params.set('target', r.target);
  if (r.mode === 'read' && r.bookHeadingQuery) params.set('heading', r.bookHeadingQuery);
  let path: string = r.mode;
  if (r.mode === 'learn') path += '/' + step;
  if (r.mode === 'lab' && r.labChapterFilter) path += '/' + r.labChapterFilter;
  if (r.mode === 'read') path += '/' + r.bookChapterId;
  return '#/' + path + (params.size ? '?' + params : '');
}

export function App() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [isPlaying, setIsPlaying] = useState(true);
  const [replayKey, setReplayKey] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = useCallback((next: RouteState) => {
    const hash = toHash(next);
    if (window.location.hash !== hash) window.location.hash = hash;
  }, []);

  const onRouteChange = useCallback(() => setRoute(parseHash(window.location.hash)), []);
  useEffect(() => {
    if (!window.location.hash) window.history.replaceState(null, '', toHash(route));
  }, [route]);

  const currentLesson = useMemo(
    () => getLessonBySlug(route.lessonSlug) ?? ALL_LESSONS[0],
    [route.lessonSlug],
  );

  const safeStepIdx = useMemo(() => {
    if (!currentLesson) return 0;
    return Math.max(0, Math.min(currentLesson.steps.length - 1, route.stepIndex));
  }, [currentLesson, route.stepIndex]);

  const currentStep = currentLesson?.steps[safeStepIdx];
  const nextLesson = currentLesson ? getNextLesson(currentLesson.slug) : undefined;

  const id = stepKey(currentLesson.slug, currentStep.stepNumber);
  const { seen, mastered, toggleMastered } = useProgress(route.mode === 'learn' ? id : undefined);

  useLessonScroll(onRouteChange, route.mode === 'learn' ? id : undefined);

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
    (slug: string, stepNumber = 1, query?: string) => {
      navigate({
        mode: 'learn', lessonSlug: slug, stepIndex: stepNumber - 1,
        bookChapterId: 'chapter1', labChapterFilter: 0, query,
      });
      setIsPlaying(true);
      setReplayKey(k => k + 1);
      setMobileMenuOpen(false);
    },
    [navigate],
  );

  const handleSelectStep = useCallback(
    (idx: number) => handleSelectLesson(currentLesson.slug, idx + 1, route.query),
    [currentLesson, handleSelectLesson, route.query],
  );

  const handlePrevStep = useCallback(() => {
    if (safeStepIdx > 0) handleSelectStep(safeStepIdx - 1);
  }, [safeStepIdx, handleSelectStep]);

  const handleNextStep = useCallback(() => {
    if (currentLesson && safeStepIdx < currentLesson.steps.length - 1) {
      handleSelectStep(safeStepIdx + 1);
    } else if (nextLesson) {
      handleSelectLesson(nextLesson.slug);
    }
  }, [currentLesson, safeStepIdx, handleSelectStep, nextLesson, handleSelectLesson]);

  const handleReplay = useCallback(() => {
    setIsPlaying(true);
    setReplayKey((k) => k + 1);
  }, []);

  const handleOpenBook = useCallback(
    (chapterId: string, headingQuery?: string, target?: string, query?: string) => {
      navigate({ ...route, mode: 'read', bookChapterId: chapterId, bookHeadingQuery: headingQuery, target, query: query ?? route.query });
    },
    [route, navigate],
  );

  const handleOpenLab = useCallback(
    (chapterNum = 0, target?: string, query?: string) => {
      navigate({ ...route, mode: 'lab', labChapterFilter: chapterNum, target, query: query ?? route.query });
    },
    [route, navigate],
  );

  const handleSelectCheatsheet = useCallback(
    (target?: string, query?: string) => navigate({ ...route, mode: 'cheatsheet', target, query }),
    [route, navigate],
  );

  const handleChangeMode = (mode: AppMode) => {
    if (mode === route.mode) return;
    const book = bookForStep(currentLesson.slug, currentStep.stepNumber);
    switch (mode) {
      case 'learn': return handleSelectLesson(currentLesson.slug, currentStep.stepNumber, route.query);
      case 'read': return handleOpenBook(book.chapterId, book.headingQuery);
      case 'lab': return handleOpenLab();
      case 'cheatsheet': return handleSelectCheatsheet();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
        return;
      }
      if (searchOpen || route.mode !== 'learn') return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === ' ' && (tag === 'button' || tag === 'summary')) return;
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

      {route.mode !== 'learn' && route.fromLesson && (
        <div className="return-bar">
          <button type="button" className="icon-btn" onClick={() => handleChangeMode('learn')}>
            ← 回到第 {currentStep.stepNumber} 步
          </button>
          <span>{currentLesson.title} · {currentStep.shortLabel}</span>
        </div>
      )}

      {route.mode === 'cheatsheet' && (
        <CheatsheetView
          sections={CHEATSHEET_SECTIONS}
          query={route.query}
          target={route.target}
          onQueryChange={q => handleSelectCheatsheet(undefined, q)}
          onJumpToLesson={(slug, step) => handleSelectLesson(slug, step ?? 1)}
        />
      )}

      {route.mode === 'lab' && (
        <LabView
          key={toHash(route)}
          initialChapterFilter={route.labChapterFilter}
          target={route.target}
          onOpenBookChapter={(chId) => handleOpenBook(chId)}
        />
      )}

      {route.mode === 'read' && (
        <BookReaderView
          key={toHash(route)}
          chapterId={route.bookChapterId}
          quizId={route.target}
          headingQuery={route.bookHeadingQuery}
          onSelectChapter={(chId, q) => handleOpenBook(chId, q)}
          onJumpToLesson={route.fromLesson ? undefined : handleSelectLesson}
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
            seen={seen}
            mastered={mastered}
            totalLessons={ALL_LESSONS.length}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
            onSelectLesson={(slug) => handleSelectLesson(slug, 1)}
          />

          <div className="lesson-scroll">
            <article className="lesson-content" key={id}>
              <StagePanel
                mastered={mastered}
                onSelectStep={handleSelectStep}
                lesson={currentLesson}
                step={currentStep}
                isPlaying={isPlaying}
                replayKey={replayKey}
                onTogglePlay={() => setIsPlaying(p => !p)}
                onReplay={handleReplay}
              />

              <LessonNotes
                mastered={mastered}
                lesson={currentLesson}
                step={currentStep}
                onSelectStep={handleSelectStep}
                onOpenOriginalBook={handleOpenBook}
                onOpenLab={handleOpenLab}
              />
            </article>
          </div>

          <LessonNav
            lesson={currentLesson}
            number={currentStep.stepNumber}
            nextLesson={nextLesson}
            mastered={mastered.has(id)}
            onToggleMastered={toggleMastered}
            onPrevStep={handlePrevStep}
            onNextStep={handleNextStep}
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
              seen={seen}
              mastered={mastered}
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
        initialQuery={route.query}
        onSelectLessonStep={handleSelectLesson}
        onSelectExperiment={handleOpenLab}
        onSelectCheatsheet={handleSelectCheatsheet}
        onSelectBookChapter={handleOpenBook}
      />
    </div>
  );
}
