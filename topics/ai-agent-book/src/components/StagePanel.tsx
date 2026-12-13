import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { ChapterColor, Lesson, LessonStep } from '../types/lesson';
import { STAGE_MAX_ZOOM, STAGE_MIN_ZOOM, StageCanvas } from './stage/StageCanvas';

interface StagePanelProps {
  lesson: Lesson;
  step: LessonStep;
  stepIndex: number;
  totalSteps: number;
  chapterColor: ChapterColor;
  isPlaying: boolean;
  replayKey: number;
  canPrev: boolean;
  canNext: boolean;
  onTogglePlay: () => void;
  onReplay: () => void;
  onSelectStep: (idx: number) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
}

export function StagePanel({
  lesson,
  step,
  stepIndex,
  totalSteps,
  chapterColor,
  isPlaying,
  replayKey,
  canPrev,
  canNext,
  onTogglePlay,
  onReplay,
  onSelectStep,
  onPrevStep,
  onNextStep,
}: StagePanelProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [lesson.slug, stepIndex]);

  const animKey = `${lesson.slug}-${stepIndex}`;
  const figCode = `FIG.${lesson.chapterNumber}.${lesson.lessonIndexInChapter}-${step.stepNumber}`;

  const adjustZoom = (delta: number) => {
    setZoom((z) => Math.max(STAGE_MIN_ZOOM, Math.min(STAGE_MAX_ZOOM, Number((z + delta).toFixed(2)))));
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <section className="stage-panel" aria-label="架构演示舞台">
      {/* 1. Lesson Header */}
      <div className="stage-header">
        <div className="stage-header-main">
          <div className={`stage-breadcrumb ch-color--${chapterColor}`}>
            <span className="stage-breadcrumb-dot" />
            <span>
              {String(lesson.chapterNumber).padStart(2, '0')}. {lesson.chapterTitle}
            </span>
            <span>/</span>
            <span>{lesson.bookRef}</span>
          </div>
          <h1 className="stage-title">{lesson.title}</h1>
          <p className="stage-subtitle">{lesson.subtitle}</p>
        </div>

        <div className="stage-meta-pills">
          <span className="meta-pill meta-pill--amber">
            <Clock size={12} />
            {lesson.durationMin} 分钟
          </span>
          <span className="meta-pill meta-pill--blue">
            <Sparkles size={12} />
            {lesson.level}
          </span>
          <span className="meta-pill">
            <Layers size={12} />
            {totalSteps} 步
          </span>
        </div>
      </div>

      {/* 2. KPI Chips */}
      <div className="kpi-strip" aria-label="关键指标">
        {step.kpis.slice(0, 4).map((kpi, idx) => (
          <div key={`${animKey}-${idx}`} className="kpi-chip kpi-chip--flash">
            <div className="kpi-label">
              <span className={`kpi-dot ${kpi.status ? `kpi-dot--${kpi.status}` : ''}`} />
              <span>{kpi.label}</span>
            </div>
            <div className="kpi-value kpi-value--in">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* 3. Main Interactive Blueprint Card */}
      <div className="stage-card">
        <div className="stage-hud">
          <div className="stage-scene-title">
            <span>{step.scene.title ?? step.title}</span>
          </div>

          <div className="stage-controls">
            <button
              type="button"
              className="stage-ctrl-btn"
              onClick={onReplay}
              title="重放本步动画 (R)"
            >
              <RotateCcw size={13} />
              <span>重放</span>
            </button>
            <button
              type="button"
              className={`stage-ctrl-btn ${isPlaying ? 'stage-ctrl-btn--active' : ''}`}
              onClick={onTogglePlay}
              aria-pressed={isPlaying}
              title="暂停或播放动画 (Space)"
            >
              {isPlaying ? <Pause size={13} /> : <Play size={13} />}
              <span>{isPlaying ? '暂停' : '播放'}</span>
            </button>
            <div className="zoom-group" aria-label="画布缩放">
              <button
                type="button"
                className="zoom-btn"
                onClick={() => adjustZoom(-0.15)}
                aria-label="缩小舞台"
              >
                <Minus size={12} />
              </button>
              <button
                type="button"
                className="zoom-btn zoom-btn--reset"
                onClick={resetView}
                title="重置缩放与位置"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                className="zoom-btn"
                onClick={() => adjustZoom(0.15)}
                aria-label="放大舞台"
              >
                <Plus size={12} />
              </button>
            </div>
          </div>
        </div>

        <StageCanvas
          scene={step.scene}
          isPlaying={isPlaying}
          animKey={animKey}
          replayKey={replayKey}
          zoom={zoom}
          pan={pan}
          onZoomChange={setZoom}
          onPanChange={setPan}
          onResetView={resetView}
        />

        <div className="stage-footer">
          <div className="stage-legend" aria-label="图例">
            {step.legend?.map((item, idx) => (
              <span key={idx} className="legend-item">
                <span
                  className={`legend-swatch ${item.dashed ? 'legend-swatch--dashed' : ''}`}
                  style={{ background: item.color }}
                />
                <span>{item.label}</span>
              </span>
            ))}
          </div>
          <span className="stage-blueprint-stamp">{figCode} · AI-AGENT-BOOK</span>
        </div>
      </div>

      {/* 4. Bottom Step Timeline Rail */}
      <nav className="step-rail" aria-label="本课步骤导航">
        <div className="step-rail-top">
          <span className="step-rail-kicker">本课步骤 · IN THIS LESSON</span>
          <div className="step-rail-nav">
            <button
              type="button"
              className="step-nav-btn"
              onClick={onPrevStep}
              disabled={!canPrev}
              aria-label="上一步"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="step-counter-pill">
              步骤 {stepIndex + 1} / {totalSteps}
            </span>
            <button
              type="button"
              className="step-nav-btn"
              onClick={onNextStep}
              disabled={!canNext}
              aria-label="下一步"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

        <div className="timeline-track">
          {lesson.steps.map((s, idx) => {
            const isActive = idx === stepIndex;
            const isDone = idx < stepIndex;
            return (
              <button
                key={s.stepNumber}
                type="button"
                className={[
                  'timeline-node',
                  isActive ? 'timeline-node--active' : '',
                  isDone ? 'timeline-node--done' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => onSelectStep(idx)}
                aria-current={isActive ? 'step' : undefined}
              >
                <span className="timeline-circle">{s.stepNumber}</span>
                <span className="timeline-label">{s.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </section>
  );
}
