import { useRef, useState } from 'react';
import { Maximize2, Minus, Pause, Play, Plus, RotateCcw, X } from 'lucide-react';
import type { Lesson, LessonStep, StageScene, StepLegendItem } from '../types/lesson';
import { SceneOutline } from './stage/SceneOutline';
import { STAGE_MAX_ZOOM, STAGE_MIN_ZOOM, StageCanvas } from './stage/StageCanvas';

interface PlaybackProps {
  isPlaying: boolean;
  replayKey: number;
  onTogglePlay: () => void;
  onReplay: () => void;
}

interface StagePanelProps extends PlaybackProps {
  lesson: Lesson;
  step: LessonStep;
}

export function StagePanel({ lesson, step, ...playback }: StagePanelProps) {
  return (
    <section className="stage-panel" aria-label="本步图解">
      <header className="stage-header">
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
