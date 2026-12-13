import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { StageScene } from '../../types/lesson';
import { IsoFlowSvg } from './IsoFlowSvg';
import { SwimlaneSvg } from './SwimlaneSvg';
import { TokenSlicesSvg } from './TokenSlicesSvg';
import { TreeSvg } from './TreeSvg';

export const STAGE_MIN_ZOOM = 0.7;
export const STAGE_MAX_ZOOM = 1.8;
const MAX_PAN = 260;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return reduced;
}

export interface StageCanvasProps {
  scene: StageScene;
  isPlaying: boolean;
  animKey: string;
  replayKey: number;
  zoom: number;
  pan: { x: number; y: number };
  onZoomChange: (zoom: number) => void;
  onPanChange: (pan: { x: number; y: number }) => void;
  onResetView: () => void;
}

export function StageCanvas({
  scene,
  isPlaying,
  animKey,
  replayKey,
  zoom,
  pan,
  onZoomChange,
  onPanChange,
  onResetView,
}: StageCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;

  const reducedMotion = useReducedMotion();

  // Pause/unpause native SVG SMIL <animateMotion> alongside CSS keyframes
  useEffect(() => {
    const svg = containerRef.current?.querySelector('svg');
    if (!svg) return;
    try {
      if (!isPlaying || reducedMotion) {
        svg.pauseAnimations();
      } else {
        svg.unpauseAnimations();
      }
    } catch {
      // Ignore in headless environments without SMIL control
    }
  }, [isPlaying, reducedMotion, animKey, replayKey, scene.kind]);

  // Smooth cursor-anchored zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey && window.matchMedia('(max-width: 1199px)').matches) return;
      e.preventDefault();
      const currZoom = zoomRef.current;
      const currPan = panRef.current;
      const delta = clamp(e.deltaY, -140, 140);
      const nextZoom = clamp(
        Number((currZoom * Math.exp(-delta * 0.0016)).toFixed(3)),
        STAGE_MIN_ZOOM,
        STAGE_MAX_ZOOM,
      );
      if (Math.abs(nextZoom - currZoom) < 0.001) return;

      const rect = el.getBoundingClientRect();
      const cx = e.clientX - (rect.left + rect.width / 2);
      const cy = e.clientY - (rect.top + rect.height / 2);
      const ratio = nextZoom / currZoom;

      onZoomChange(nextZoom);
      onPanChange({
        x: clamp(cx - (cx - currPan.x) * ratio, -MAX_PAN, MAX_PAN),
        y: clamp(cy - (cy - currPan.y) * ratio, -MAX_PAN, MAX_PAN),
      });
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [onZoomChange, onPanChange]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.pointerType === 'touch') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    setDragging(true);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    onPanChange({
      x: clamp(drag.originX + (e.clientX - drag.startX), -MAX_PAN, MAX_PAN),
      y: clamp(drag.originY + (e.clientY - drag.startY), -MAX_PAN, MAX_PAN),
    });
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setDragging(false);
  };

  const renderScene = () => {
    switch (scene.kind) {
      case 'iso-flow':
        return <IsoFlowSvg scene={scene} isPlaying={isPlaying} reducedMotion={reducedMotion} />;
      case 'token-slices':
        return <TokenSlicesSvg scene={scene} isPlaying={isPlaying} reducedMotion={reducedMotion} />;
      case 'swimlane':
        return <SwimlaneSvg scene={scene} isPlaying={isPlaying} reducedMotion={reducedMotion} />;
      case 'tree':
        return <TreeSvg scene={scene} isPlaying={isPlaying} reducedMotion={reducedMotion} />;
    }
  };

  return (
    <div
      ref={containerRef}
      className={[
        'stage-canvas-root',
        dragging ? 'stage-canvas-root--dragging' : '',
        !isPlaying ? 'stage-canvas--paused' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={onResetView}
      title="Ctrl + 滚轮缩放，拖拽平移，双击重置视图"
    >
      <div
        key={`${animKey}-${replayKey}`}
        className="stage-canvas-transform"
        style={{
          transform: `translate3d(${pan.x.toFixed(1)}px, ${pan.y.toFixed(1)}px, 0) scale(${zoom.toFixed(3)})`,
        }}
      >
        {renderScene()}
      </div>
    </div>
  );
}
