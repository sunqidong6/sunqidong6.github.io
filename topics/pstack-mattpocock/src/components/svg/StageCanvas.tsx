import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minus, Plus, X } from 'lucide-react';
import type { SceneSpec } from '../../types/course';
import { BarCompareRenderer } from './BarCompareRenderer';
import { FlowRenderer } from './FlowRenderer';
import { SwimlaneRenderer } from './SwimlaneRenderer';
import { TreeTerminalRenderer } from './TreeTerminalRenderer';

interface Props {
  scene: SceneSpec;
  sceneKey: string;
  paused: boolean;
  replayCount: number;
}

export function StageCanvas({ scene, sceneKey, paused, replayCount }: Props) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [selected, setSelected] = useState<{ id: string; title: string; detail?: string } | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Reset pan/zoom & selection when switching steps
  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setSelected(null);
  }, [sceneKey]);

  // Sync native SVG SMIL animation pause/unpause
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    try {
      if (paused) {
        svg.pauseAnimations();
      } else {
        svg.unpauseAnimations();
      }
    } catch {
      // Fallback safely if environment doesn't implement SMIL pauseAnimations
    }
  }, [paused, sceneKey, replayCount]);

  // Leave ordinary scrolling to the page when the inspector is below the canvas.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey && matchMedia('(max-width: 1159px)').matches && !el.closest('dialog')) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left - rect.width / 2;
      const cy = e.clientY - rect.top - rect.height / 2;
      const factor = Math.exp(-e.deltaY * 0.0014);

      setScale((prevScale) => {
        const nextScale = Math.min(4, Math.max(0.7, prevScale * factor));
        const ratio = nextScale / prevScale;
        setOffset((prev) => ({
          x: cx - (cx - prev.x) * ratio,
          y: cy - (cy - prev.y) * ratio,
        }));
        return nextScale;
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' && !e.currentTarget.closest('dialog')) return;
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('.svg-clickable') || target.closest('.stage-node-toast')) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    setOffset({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const resetView = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  const zoomStep = (delta: number) => {
    setScale((prev) => Math.min(4, Math.max(0.7, Number((prev + delta).toFixed(2)))));
  };

  const onSelectNode = (id: string, title: string, detail?: string) => {
    setSelected((prev) => (prev?.id === id ? null : { id, title, detail }));
  };

  return (
    <div ref={frameRef} className={`stage-frame ${paused ? 'stage-canvas--paused' : ''}`}>
      <div className="stage-fig-tag">{scene.figId}</div>

      <div className="stage-secondary-controls" aria-label="画布缩放控件">
        <button type="button" className="canvas-mini-btn" onClick={() => zoomStep(-0.5)} title="缩小">
          <Minus size={13} />
        </button>
        <button type="button" className="canvas-mini-btn" onClick={resetView} title="双击画布亦可复位">
          {Math.round(scale * 100)}%
        </button>
        <button type="button" className="canvas-mini-btn" onClick={() => zoomStep(0.5)} title="放大">
          <Plus size={13} />
        </button>
        <button type="button" className="canvas-mini-btn" onClick={resetView} title="复位视图">
          <Maximize2 size={12} />
        </button>
      </div>

      <div
        className="stage-viewport"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={resetView}
      >
        <svg
          key={`${sceneKey}-${replayCount}`}
          ref={svgRef}
          className="stage-svg"
          viewBox="0 0 1000 560"
          preserveAspectRatio="xMidYMid meet"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: 'center center',
            fontFamily: 'var(--font-mono)',
          }}
        >
          {scene.kind === 'flow' && (
            <FlowRenderer scene={scene} selectedNodeId={selected?.id ?? null} onSelectNode={onSelectNode} />
          )}
          {scene.kind === 'swimlane' && (
            <SwimlaneRenderer scene={scene} selectedNodeId={selected?.id ?? null} onSelectNode={onSelectNode} />
          )}
          {scene.kind === 'bars' && (
            <BarCompareRenderer scene={scene} selectedNodeId={selected?.id ?? null} onSelectNode={onSelectNode} />
          )}
          {scene.kind === 'tree' && (
            <TreeTerminalRenderer scene={scene} selectedNodeId={selected?.id ?? null} onSelectNode={onSelectNode} />
          )}
        </svg>
      </div>

      {selected && (
        <div className="stage-node-toast" role="status">
          <div>
            <strong>{selected.title}</strong>
            {selected.detail ? ` — ${selected.detail}` : ''}
          </div>
          <button type="button" className="canvas-mini-btn" onClick={() => setSelected(null)} aria-label="关闭节点详情">
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  );
}
