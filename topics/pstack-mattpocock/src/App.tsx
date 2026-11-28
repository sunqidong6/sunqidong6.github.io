import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Layers,
  Menu,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sun,
} from 'lucide-react';
import { CATALOG, CHAPTERS, EXCERPTS, FLAT_STEPS, QUIZZES, STATS } from './data/course';
import { CheatsheetView } from './components/CheatsheetView';
import { InspectorPanel } from './components/InspectorPanel';
import { QuizModal } from './components/QuizModal';
import { RichText } from './components/RichText';
import { SearchModal } from './components/SearchModal';
import { Sidebar } from './components/Sidebar';
import { StageCanvas } from './components/svg/StageCanvas';

const STORAGE_PROGRESS = 'pstack-matt-workbench:progress:v1';
const STORAGE_THEME = 'pstack-matt-workbench:theme:v1';

interface RouteState {
  view: 'learn' | 'cheatsheet';
  slug: string;
  stepNum: number;
}

function parseHash(): RouteState {
  const raw = window.location.hash.replace(/^#/, '');
  if (raw === '/cheatsheet') {
    return { view: 'cheatsheet', slug: CHAPTERS[0].slug, stepNum: 1 };
  }
  const match = raw.match(/^\/learn\/([^/]+)\/(\d+)/);
  if (match) {
    const ch = CHAPTERS.find((c) => c.slug === match[1]);
    if (ch) {
      const num = Number(match[2]);
      const st = ch.steps.find((s) => s.stepNum === num);
      if (st) {
        return { view: 'learn', slug: ch.slug, stepNum: st.stepNum };
      }
    }
  }
  return { view: 'learn', slug: CHAPTERS[0].slug, stepNum: 1 };
}

function writeHash(next: RouteState) {
  const target = next.view === 'cheatsheet' ? '#/cheatsheet' : `#/learn/${next.slug}/${next.stepNum}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export function App() {
  const [route, setRoute] = useState<RouteState>(() => parseHash());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_THEME);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  const [completedIds, setCompletedIds] = useState<Set<string>>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_PROGRESS);
      if (raw) return new Set(JSON.parse(raw) as string[]);
    } catch {
      // ignore
    }
    return new Set([CHAPTERS[0].steps[0].id]);
  });

  const [paused, setPaused] = useState(false);
  const [replayCount, setReplayCount] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync theme to document attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(STORAGE_THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Listen to browser hash navigation
  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash) {
      writeHash(route);
    }
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const currentChapter = useMemo(
    () => CHAPTERS.find((c) => c.slug === route.slug) ?? CHAPTERS[0],
    [route.slug]
  );

  const currentStep = useMemo(
    () => currentChapter.steps.find((s) => s.stepNum === route.stepNum) ?? currentChapter.steps[0],
    [currentChapter, route.stepNum]
  );

  const flatIndex = useMemo(
    () => FLAT_STEPS.findIndex((x) => x.step.id === currentStep.id),
    [currentStep.id]
  );

  // Mark visited step complete in localStorage
  useEffect(() => {
    if (route.view !== 'learn') return;
    setCompletedIds((prev) => {
      if (prev.has(currentStep.id)) return prev;
      const next = new Set(prev);
      next.add(currentStep.id);
      try {
        window.localStorage.setItem(STORAGE_PROGRESS, JSON.stringify([...next]));
      } catch {
        // ignore
      }
      return next;
    });
  }, [currentStep.id, route.view]);

  const navigateStep = useCallback((slug: string, stepNum: number) => {
    const next: RouteState = { view: 'learn', slug, stepNum };
    setRoute(next);
    writeHash(next);
    setPaused(false);
  }, []);

  const goPrev = useCallback(() => {
    if (flatIndex > 0) {
      const target = FLAT_STEPS[flatIndex - 1];
      navigateStep(target.chapter.slug, target.step.stepNum);
    }
  }, [flatIndex, navigateStep]);

  const goNext = useCallback(() => {
    if (flatIndex < FLAT_STEPS.length - 1) {
      const target = FLAT_STEPS[flatIndex + 1];
      navigateStep(target.chapter.slug, target.step.stepNum);
    }
  }, [flatIndex, navigateStep]);

  const triggerReplay = useCallback(() => {
    setPaused(false);
    setReplayCount((c) => c + 1);
  }, []);

  // Circular wave theme switch via View Transitions API with silent fallback
  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!doc.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTheme(nextTheme);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    const transition = doc.startViewTransition(() => {
      document.documentElement.setAttribute('data-theme', nextTheme);
      setTheme(nextTheme);
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`],
          },
          {
            duration: 380,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // Fallback already applied
      });
  };

  // Keyboard shortcuts: Left/Right, Space, R, Cmd/Ctrl+K, Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setQuizOpen(false);
        setMobileMenuOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || searchOpen || quizOpen || route.view !== 'learn') {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.code === 'Space') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        triggerReplay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, triggerReplay, searchOpen, quizOpen, route.view]);

  const stepExcerpts = useMemo(
    () => currentStep.excerptIds.map((id) => EXCERPTS[id]).filter(Boolean),
    [currentStep.excerptIds]
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn-icon mobile-menu-btn"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="切换章节目录"
          >
            <Menu size={15} />
          </button>

          <a
            href="../../"
            className="nav-pill"
            title="返回个人站与专题学习馆"
            style={{ textDecoration: 'none', whiteSpace: 'nowrap' }}
          >
            ← 专题馆
          </a>

          <button
            type="button"
            className="brand-mark"
            onClick={() => navigateStep(CHAPTERS[0].slug, 1)}
          >
            <span>pstack × mattpocock/skills</span>
            <span className="brand-chip">工程蓝图</span>
          </button>

          <div className="topbar-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={route.view === 'learn'}
              className={`nav-pill ${route.view === 'learn' ? 'nav-pill--active' : ''}`}
              onClick={() => {
                const next: RouteState = { ...route, view: 'learn' };
                setRoute(next);
                writeHash(next);
              }}
            >
              <Layers size={14} />
              <span>步进工作台</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={route.view === 'cheatsheet'}
              className={`nav-pill ${route.view === 'cheatsheet' ? 'nav-pill--active' : ''}`}
              onClick={() => {
                const next: RouteState = { ...route, view: 'cheatsheet' };
                setRoute(next);
                writeHash(next);
              }}
            >
              <BookOpen size={14} />
              <span>全量速查 ({CATALOG.length})</span>
            </button>
          </div>
        </div>

        <div className="topbar-right">
          <button type="button" className="btn-flat" onClick={() => setSearchOpen(true)}>
            <Search size={13} />
            <span>搜索</span>
            <span className="kbd-hint">⌘K</span>
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={toggleTheme}
            aria-label="切换深浅主题"
            title="切换深浅主题"
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
          </button>
        </div>
      </header>

      {route.view === 'cheatsheet' ? (
        <CheatsheetView
          catalog={CATALOG}
          commits={STATS.commits}
          onBackToLearn={() => {
            const next: RouteState = { ...route, view: 'learn' };
            setRoute(next);
            writeHash(next);
          }}
        />
      ) : (
        <div className="workbench">
          <Sidebar
            chapters={CHAPTERS}
            activeSlug={currentChapter.slug}
            activeStepNum={currentStep.stepNum}
            completedIds={completedIds}
            totalSteps={FLAT_STEPS.length}
            mobileOpen={mobileMenuOpen}
            onSelectStep={navigateStep}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <main className="stage-col">
            <div className="stage-header">
              <div className="stage-title-wrap">
                <div className="stage-kicker">
                  第 {currentChapter.number} 章 · {currentChapter.title} · {currentChapter.tagline}
                </div>
                <h1 className="stage-title">
                  <RichText text={currentStep.title} />
                </h1>
              </div>

              <div className="kpi-strip">
                {currentStep.kpis.map((kpi, i) => (
                  <div key={i} className={`kpi-pill tone-${kpi.tone}`}>
                    <span>{kpi.label}</span>
                    <strong>{kpi.value}</strong>
                  </div>
                ))}
              </div>
            </div>

            <StageCanvas
              scene={currentStep.scene}
              sceneKey={currentStep.id}
              paused={paused}
              replayCount={replayCount}
            />

            <div className="stage-rail" aria-label="步骤与播放控制">
              <div className="rail-controls">
                <button
                  type="button"
                  className="btn-flat"
                  onClick={goPrev}
                  disabled={flatIndex <= 0}
                  style={{ opacity: flatIndex <= 0 ? 0.45 : 1 }}
                  title="上一步 (←)"
                >
                  <ChevronLeft size={14} />
                  <span>上一步</span>
                </button>
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => setPaused((p) => !p)}
                  title={paused ? '继续动效 (Space)' : '暂停动效 (Space)'}
                  aria-label={paused ? '继续动效' : '暂停动效'}
                >
                  {paused ? <Play size={14} /> : <Pause size={14} />}
                </button>
                <button
                  type="button"
                  className="btn-icon"
                  onClick={triggerReplay}
                  title="重放本步 (R)"
                  aria-label="重放本步"
                >
                  <RotateCcw size={14} />
                </button>
              </div>

              <div className="rail-dots" role="navigation" aria-label="全局步骤轨">
                {FLAT_STEPS.map((entry, idx) => {
                  const isActive = idx === flatIndex;
                  const isDone = completedIds.has(entry.step.id);
                  return (
                    <button
                      key={entry.step.id}
                      type="button"
                      className={`rail-dot ${isActive ? 'rail-dot--active' : isDone ? 'rail-dot--done' : ''}`}
                      title={`${entry.chapter.number}.${entry.step.stepNum} ${entry.step.shortTitle}`}
                      onClick={() => navigateStep(entry.chapter.slug, entry.step.stepNum)}
                    />
                  );
                })}
              </div>

              <div className="rail-controls">
                <span className="rail-counter">
                  {flatIndex + 1} / {FLAT_STEPS.length}
                </span>
                <button
                  type="button"
                  className="btn-flat"
                  onClick={goNext}
                  disabled={flatIndex >= FLAT_STEPS.length - 1}
                  style={{ opacity: flatIndex >= FLAT_STEPS.length - 1 ? 0.45 : 1 }}
                  title="下一步 (→)"
                >
                  <span>下一步</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </main>

          <InspectorPanel
            chapter={currentChapter}
            step={currentStep}
            excerpts={stepExcerpts}
            completedIds={completedIds}
            quizCount={QUIZZES.length}
            onOpenQuiz={() => setQuizOpen(true)}
          />
        </div>
      )}

      <SearchModal
        open={searchOpen}
        chapters={CHAPTERS}
        catalog={CATALOG}
        onClose={() => setSearchOpen(false)}
        onJumpStep={navigateStep}
        onJumpCheatsheet={() => {
          const next: RouteState = { ...route, view: 'cheatsheet' };
          setRoute(next);
          writeHash(next);
        }}
      />

      <QuizModal open={quizOpen} questions={QUIZZES} onClose={() => setQuizOpen(false)} />
    </div>
  );
}
