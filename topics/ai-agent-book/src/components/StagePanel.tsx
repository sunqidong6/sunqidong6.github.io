import { useRef, useState } from 'react';
import { Maximize2, Minus, Pause, Play, Plus, RotateCcw, X } from 'lucide-react';
import { stepKey } from '../utils/useProgress';
import type { Lesson, LessonStep, StepBadge, StageScene, StepLegendItem } from '../types/lesson';
import { SceneOutline } from './stage/SceneOutline';
import { STAGE_MAX_ZOOM, STAGE_MIN_ZOOM, StageCanvas } from './stage/StageCanvas';

interface PlaybackProps {
  isPlaying: boolean;
  replayKey: number;
  onTogglePlay: () => void;
  onReplay: () => void;
}

const BADGE_LABELS: Record<StepBadge, string> = {
  PROBLEM: '问题',
  MECHANISM: '原理',
  SOLUTION: '方案',
  INSIGHT: '分析',
  RECAP: '回顾',
};

interface StagePanelProps extends PlaybackProps {
  lesson: Lesson;
  step: LessonStep;
  mastered: Set<string>;
  onSelectStep: (idx: number) => void;
}

export function StagePanel({ lesson, step, mastered, onSelectStep, ...playback }: StagePanelProps) {
  return (
    <section className="stage-panel" aria-label="本步图解">
      <header className="stage-header">
        <div className="step-position">
          <span>STEP {step.stepNumber} / {lesson.steps.length}</span>
          <span className={`step-badge step-badge--${step.badge}`}>{BADGE_LABELS[step.badge]}</span>
          <nav className="step-segment-bar" aria-label="步骤切换">
            {lesson.steps.map((item, idx) => {
              const done = mastered.has(stepKey(lesson.slug, item.stepNumber));
              const label = `第 ${item.stepNumber} 步 · ${item.shortLabel}${done ? '（已掌握）' : ''}`;
              return (
                <button
                  key={item.stepNumber}
                  type="button"
                  aria-current={step === item ? 'step' : undefined}
                  aria-label={label}
                  title={label}
                  className={`step-segment${done ? ' step-segment--done' : ''}`}
                  onClick={() => onSelectStep(idx)}
                >
                  {item.stepNumber}
                </button>
              );
            })}
          </nav>
        </div>
        <h1 className="stage-title">{step.title}</h1>
        <p className="stage-subtitle">{step.takeaway}</p>
      </header>
      <Diagram scene={step.scene} legend={step.legend} animKey={lesson.slug + step.stepNumber} {...playback} />
    </section>
  );
}

interface DiagramProps extends PlaybackProps {
  scene: StageScene;
  legend?: StepLegendItem[];
  animKey: string;
}

export function Diagram({ scene, legend, animKey, isPlaying, replayKey, onTogglePlay, onReplay }: DiagramProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const playback = (
    <>
      <button type="button" className="stage-ctrl-btn" onClick={onReplay} title="重放本步动画 (R)">
        <RotateCcw size={14} /> 重放
      </button>
      <button type="button" className="stage-ctrl-btn" onClick={onTogglePlay} aria-pressed={isPlaying}>
        {isPlaying ? <Pause size={14} /> : <Play size={14} />}
        {isPlaying ? '暂停' : '播放'}
      </button>
    </>
  );

  const canvas = (
    <StageCanvas
      scene={scene}
      isPlaying={isPlaying}
      animKey={animKey}
      replayKey={replayKey}
      interactive={expanded}
      zoom={zoom}
      pan={pan}
      onZoomChange={setZoom}
      onPanChange={setPan}
      onResetView={resetView}
    />
  );

  return (
    <>
      <div className="stage-card">
        <div className="stage-hud">
          <div className="stage-scene-title">{scene.title}</div>
          <div className="stage-controls">
            {playback}
            <button type="button" className="stage-ctrl-btn stage-ctrl-btn--active" onClick={() => {
              // Open at a readable scale on portrait phones, with the input side in view.
              if (window.innerWidth < 760) {
                const scale = Math.ceil(760 / window.innerWidth * 2) / 2;
                setZoom(scale);
                setPan({ x: (scale - 1) * window.innerWidth / 2, y: 0 });
              }
              setExpanded(true);
              dialog.current?.showModal();
            }}>
              <Maximize2 size={14} /> 全屏看图
            </button>
          </div>
        </div>
        <SceneOutline scene={scene} />
        {!expanded && canvas}
        {legend && (
          <div className="stage-legend" aria-label="图例">
            {legend.map((item, idx) => (
              <span key={idx} className="legend-item">
                <span
                  className={`legend-swatch ${item.dashed ? 'legend-swatch--dashed' : ''}`}
                  style={{ background: item.color }}
                />
                {item.label}
              </span>
            ))}
          </div>
        )}
      </div>
      <dialog ref={dialog} className="diagram-dialog" aria-label="全屏图解" onClose={() => {
        setExpanded(false);
        resetView();
      }}>
        <div className="stage-hud">
          <div className="stage-scene-title">{scene.title}</div>
          <button type="button" className="stage-ctrl-btn" onClick={() => dialog.current?.close()}>
            <X size={16} /> 退出全屏
          </button>
        </div>
        {expanded && canvas}
        <div className="stage-controls">
          {playback}
          <div className="zoom-group" aria-label="画布缩放">
            <button type="button" className="zoom-btn" disabled={zoom <= STAGE_MIN_ZOOM}
              onClick={() => setZoom(Math.max(STAGE_MIN_ZOOM, zoom - 0.5))} aria-label="缩小舞台">
              <Minus size={16} />
            </button>
            <button type="button" className="zoom-btn zoom-btn--reset" onClick={resetView} title="重置缩放与位置">
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" className="zoom-btn" disabled={zoom >= STAGE_MAX_ZOOM}
              onClick={() => setZoom(Math.min(STAGE_MAX_ZOOM, zoom + 0.5))} aria-label="放大舞台">
              <Plus size={16} />
            </button>
          </div>
        </div>
        <p>放大后拖动查看细节，点百分比查看全图</p>
      </dialog>
    </>
  );
}
