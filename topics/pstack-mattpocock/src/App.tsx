import { useCallback, useEffect, useMemo, useState, useRef, useLayoutEffect } from 'react';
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
import { Diagram } from './components/Diagram';
import { CloseReading } from './components/CloseReading';
import { DecisionMatrix } from './components/DecisionMatrix';
import { useProgress } from './utils/useProgress';

const LAST_LESSON = 'pstack-matt-workbench:last';
const STORAGE_THEME = 'pstack-matt-workbench:theme:v1';

interface RouteState {
  view: 'learn' | 'cheatsheet';
  slug: string;
  stepNum: number;
}

function parseHash(previous?: RouteState): RouteState {
  const path = window.location.hash.split('?')[0];
  const sheet = path === '#/cheatsheet';
  let lesson = path;
  if (sheet) {
    if (previous) return { ...previous, view: 'cheatsheet' };
    try { lesson = sessionStorage.getItem(LAST_LESSON) ?? ''; } catch { /* optional */ }
  }
  const match = FLAT_STEPS.find(({ chapter, step }) => lesson === `#/learn/${chapter.slug}/${step.stepNum}`);
  return {
    view: sheet ? 'cheatsheet' : 'learn',
    slug: match?.chapter.slug ?? CHAPTERS[0].slug,
    stepNum: match?.step.stepNum ?? 1,
  };
}

function openSheet(query = '', asset?: string) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (asset) params.set('asset', asset);
  window.location.hash = '#/cheatsheet' + (params.size ? '?' + params : '');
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

  const [diagramStep, setDiagramStep] = useState('');
  const sheetParams = new URLSearchParams(window.location.hash.split('?')[1]);
  const scroll = useRef({ step: '', y: 0 });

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
    const onHash = () => {
      setRoute(previous => parseHash(previous));
      setMobileMenuOpen(false);
    };
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash) {
      window.location.hash = '#/learn/' + route.slug + '/' + route.stepNum;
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

  const learning = route.view === 'learn';
  const { seen, mastered, toggleMastered } = useProgress(learning ? currentStep.id : undefined);
  const nextChapter = CHAPTERS[CHAPTERS.indexOf(currentChapter) + 1];
  const mode = currentStep.id === 'meta-2' ? '精读模式' : currentStep.id === 'h2h-1' ? '决策练习' : null;
  const studying = !!mode && diagramStep !== currentStep.id;
  const isMastered = mastered.has(currentStep.id);

  useLayoutEffect(() => {
    if (!learning) {
      window.scrollTo(0, 0);
      return;
    }
    try { sessionStorage.setItem(LAST_LESSON, window.location.hash); } catch { /* optional */ }
    window.scrollTo(0, scroll.current.step === currentStep.id ? scroll.current.y : 0);
    return () => {
      scroll.current = { step: currentStep.id, y: window.scrollY };
    };
  }, [learning, currentStep.id]);

  // A late hashchange for the same step must not undo a subsequent pause.
  useLayoutEffect(() => {
    setDiagramStep('');
    setPaused(false);
  }, [currentStep.id]);

  const navigateStep = useCallback((slug: string, stepNum: number) => {
    setRoute({ view: 'learn', slug, stepNum });
    window.location.hash = `#/learn/${slug}/${stepNum}`;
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

  // Update shortcuts in the same commit as the step, before the next key repeat.
  useLayoutEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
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
      if (e.code === 'Space' && (tag === 'BUTTON' || studying)) return;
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
  }, [goNext, goPrev, triggerReplay, searchOpen, quizOpen, route.view, studying]);

  const stepExcerpts = useMemo(
    () => currentStep.excerptIds.map((id) => EXCERPTS[id]).filter(Boolean),
    [currentStep.excerptIds]
  );

  return (
    <div className={`app-shell ${learning && studying ? 'study-shell' : ''}`}>
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn-icon mobile-menu-btn"
            hidden={!learning}
            aria-expanded={mobileMenuOpen}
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
              onClick={() => navigateStep(route.slug, route.stepNum)}
            >
              <Layers size={14} />
              <span>步进工作台</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={route.view === 'cheatsheet'}
              className={`nav-pill ${route.view === 'cheatsheet' ? 'nav-pill--active' : ''}`}
              onClick={() => openSheet()}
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

      {!learning && (
        <CheatsheetView
          key={window.location.hash}
          catalog={CATALOG}
          commits={STATS.commits}
          initialQuery={sheetParams.get('q') ?? ''}
          asset={sheetParams.get('asset') ?? undefined}
          returnLabel={`${currentChapter.number}.${currentStep.stepNum} ${currentStep.shortTitle}`}
          onBackToLearn={() => navigateStep(route.slug, route.stepNum)}
        />
      )}
      <div className="workbench" hidden={!learning}>
        {mobileMenuOpen && <button className="drawer-shade" aria-label="关闭目录" onClick={() => setMobileMenuOpen(false)} />}
        <Sidebar
          chapters={CHAPTERS}
          activeSlug={currentChapter.slug}
          activeStepNum={currentStep.stepNum}
          completedIds={mastered}
          seen={seen}
          totalSteps={FLAT_STEPS.length}
          mobileOpen={mobileMenuOpen}
          onSelectStep={navigateStep}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <main key={currentStep.id} className="stage-col">
          <div className="stage-header">
            <div className="stage-title-wrap">
              <div className="stage-kicker">
                {currentChapter.number}.{currentStep.stepNum} · {currentChapter.title}
              </div>
              <h1 className="stage-title">
                <RichText text={currentStep.title} />
              </h1>
              <p className="stage-answer"><RichText text={currentStep.summary} /></p>
            </div>

            {mode && (
              <div className="mode-switch" role="group" aria-label="呈现方式">
                <button type="button" aria-pressed={studying} onClick={() => setDiagramStep('')}>{mode}</button>
                <button type="button" aria-pressed={!studying} onClick={() => setDiagramStep(currentStep.id)}>
                  {currentStep.id === 'meta-2' ? '全貌图解' : '双轨图解'}
                </button>
              </div>
            )}
          </div>

          {mode && (
            <div hidden={!studying}>
              {currentStep.id === 'meta-2' ? <CloseReading /> : <DecisionMatrix />}
            </div>
          )}
          {!studying && (
            <Diagram scene={currentStep.scene} sceneKey={currentStep.id}
              paused={paused || !learning} replayCount={replayCount} />
          )}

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
              {!studying && (
                <>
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
                </>
              )}
            </div>

            <div className="rail-position">
              本章 {currentStep.stepNum}/{currentChapter.steps.length} · {nextChapter ? (
                <button type="button" onClick={() => navigateStep(nextChapter.slug, 1)}>下一章：{nextChapter.title}</button>
              ) : '最后一章'}
            </div>
            <div className="rail-controls">
              <button className="btn-flat mastery" type="button" aria-pressed={isMastered} onClick={toggleMastered}>
                {isMastered ? '✓ 已掌握' : '标记掌握'}
              </button>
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

        {studying ? (
          <button className="btn-flat study-quiz" type="button" onClick={() => setQuizOpen(true)}>
            场景应用自测（{QUIZZES.length} 题）
          </button>
        ) : (
          <InspectorPanel
            key={`inspector-${currentStep.id}`}
            chapter={currentChapter}
            step={currentStep}
            excerpts={stepExcerpts}
            completedIds={mastered}
            quizCount={QUIZZES.length}
            onOpenQuiz={() => setQuizOpen(true)}
          />
        )}
      </div>

      <SearchModal
        open={searchOpen}
        chapters={CHAPTERS}
        catalog={CATALOG}
        onClose={() => setSearchOpen(false)}
        onJumpStep={navigateStep}
        onJumpCheatsheet={openSheet}
      />

      <QuizModal open={quizOpen} questions={QUIZZES} onClose={() => setQuizOpen(false)} />
    </div>
  );
}
