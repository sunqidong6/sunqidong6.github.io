import type { MouseEvent } from 'react';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  ExternalLink,
  FileSpreadsheet,
  FlaskConical,
  Menu,
  Moon,
  Search,
  Sun,
} from 'lucide-react';

export type AppMode = 'learn' | 'lab' | 'read' | 'cheatsheet';

interface TopBarProps {
  mode: AppMode;
  theme: 'light' | 'dark';
  onChangeMode: (mode: AppMode) => void;
  onToggleTheme: (e: MouseEvent<HTMLButtonElement>) => void;
  onOpenSearch: () => void;
  onOpenMobileMenu: () => void;
  onGoHome: () => void;
}

export function TopBar({
  mode,
  theme,
  onChangeMode,
  onToggleTheme,
  onOpenSearch,
  onOpenMobileMenu,
  onGoHome,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="打开课程目录"
        >
          <Menu size={17} />
        </button>

        <a
          className="portal-home-link"
          href="../../"
          title="返回个人站 · 专题学习馆"
          aria-label="返回专题馆"
        >
          <ArrowLeft size={14} />
          <span className="portal-home-label">专题馆</span>
        </a>

        <button type="button" className="brand-link" onClick={onGoHome}>
          <span className="brand-mark" aria-hidden="true">
            A
          </span>
          <span className="brand-text">
            <span className="brand-title">深入理解 AI Agent</span>
            <span className="brand-sub">v3.0 同步 · 精讲 / 实验台 / 原书</span>
          </span>
        </button>

        <span className="topbar-divider" aria-hidden="true" />

        <nav className="mode-tabs" aria-label="视图切换">
          <button
            type="button"
            className={`mode-tab ${mode === 'learn' ? 'mode-tab--active' : ''}`}
            onClick={() => onChangeMode('learn')}
          >
            <BookOpen size={14} />
            <span>Learn 精讲</span>
          </button>
          <button
            type="button"
            className={`mode-tab ${mode === 'lab' ? 'mode-tab--active' : ''}`}
            onClick={() => onChangeMode('lab')}
          >
            <FlaskConical size={14} />
            <span>Lab 实验台</span>
          </button>
          <button
            type="button"
            className={`mode-tab ${mode === 'read' ? 'mode-tab--active' : ''}`}
            onClick={() => onChangeMode('read')}
          >
            <BookMarked size={14} />
            <span>Read 原书</span>
          </button>
          <button
            type="button"
            className={`mode-tab ${mode === 'cheatsheet' ? 'mode-tab--active' : ''}`}
            onClick={() => onChangeMode('cheatsheet')}
          >
            <FileSpreadsheet size={14} />
            <span>速查表</span>
          </button>
        </nav>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="search-trigger"
          onClick={onOpenSearch}
          aria-label="搜索课程与原书章节"
        >
          <Search size={14} />
          <span className="search-trigger-text">搜索课程、原书与实验…</span>
          <kbd className="kbd">⌘K</kbd>
        </button>

        <button
          type="button"
          className="icon-btn icon-btn--square"
          onClick={onToggleTheme}
          title={theme === 'dark' ? '切换为浅色草图纸主题' : '切换为深色浓缩咖啡主题'}
          aria-label={theme === 'dark' ? '切换为浅色草图纸主题' : '切换为深色浓缩咖啡主题'}
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <a
          className="icon-btn topbar-ext-link"
          href="https://github.com/bojieli/ai-agent-book"
          target="_blank"
          rel="noreferrer"
        >
          <span>GitHub</span>
          <ExternalLink size={12} />
        </a>
      </div>
    </header>
  );
}
