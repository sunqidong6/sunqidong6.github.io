import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { StageScene } from '../../types/lesson';
import { IsoFlowSvg } from './IsoFlowSvg';
import { SwimlaneSvg } from './SwimlaneSvg';
import { TokenSlicesSvg } from './TokenSlicesSvg';
import { TreeSvg } from './TreeSvg';

export const STAGE_MIN_ZOOM = 1;
export const STAGE_MAX_ZOOM = 4;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function limitPan(el: HTMLElement, zoom: number, x: number, y: number) {
  const { width, height } = el.getBoundingClientRect();
  const view = el.querySelector('svg')!.viewBox.baseVal;
  const scale = Math.min(width / view.width, height / view.height) * zoom;
  const maxX = Math.max(0, (view.width * scale - width) / 2);
  const maxY = Math.max(0, (view.height * scale - height) / 2);
  return { x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) };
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
  interactive: boolean;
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
  interactive,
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

  // Keep the drawing within reach after a zoom button click or screen rotation.
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || !interactive) return;
    const update = () => {
      const { x, y } = panRef.current;
      const next = limitPan(el, zoom, x, y);
      if (next.x !== x || next.y !== y) onPanChange(next);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [interactive, zoom, onPanChange]);

  // Smooth cursor-anchored zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !interactive) return;
    const onWheel = (e: WheelEvent) => {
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
      onPanChange(limitPan(el, nextZoom, cx - (cx - currPan.x) * ratio, cy - (cy - currPan.y) * ratio));
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [interactive, onZoomChange, onPanChange]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || e.button !== 0 || dragRef.current) return;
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
    onPanChange(limitPan(e.currentTarget, zoom,
      drag.originX + e.clientX - drag.startX,
      drag.originY + e.clientY - drag.startY,
    ));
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

  const drawing = useMemo(() => {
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
  }, [scene, isPlaying, reducedMotion]);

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
      onDoubleClick={interactive ? onResetView : undefined}
    >
      <div
        key={`${animKey}-${replayKey}`}
        className="stage-canvas-transform"
        style={{
          transform: `translate3d(${pan.x.toFixed(1)}px, ${pan.y.toFixed(1)}px, 0) scale(${zoom.toFixed(3)})`,
        }}
      >
        {drawing}
      </div>
    </div>
  );
}
