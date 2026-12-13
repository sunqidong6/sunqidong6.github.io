import { useId } from 'react';
import type { SwimlaneScene } from '../../types/lesson';
import { ACCENT_FILL, ACCENT_STROKE, truncateText } from './svgUtils';

interface SwimlaneSvgProps {
  scene: SwimlaneScene;
  isPlaying: boolean;
  reducedMotion?: boolean;
}

export function SwimlaneSvg({ scene, isPlaying, reducedMotion }: SwimlaneSvgProps) {
  const uid = useId().replace(/:/g, '_');
  const leftW = 178;
  const chartX = leftW + 14;
  const chartW = 774;
  const topY = 66;
  const bottomY = 516;
  const laneCount = Math.max(1, scene.lanes.length);
  const laneH = (bottomY - topY) / laneCount;

  const posToX = (pos: number) => chartX + (Math.max(0, Math.min(100, pos)) / 100) * chartW;
  const laneCenterY = new Map<string, number>();
  scene.lanes.forEach((lane, idx) => {
    laneCenterY.set(lane.id, topY + idx * laneH + laneH / 2);
  });

  return (
    <svg
      className="stage-svg"
      viewBox="-6 -4 1016 568"
      role="img"
      aria-label={scene.title ?? '时序泳道图'}
    >
      <defs>
        <pattern
          id={`${uid}-run-stripe`}
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(38)"
        >
          <rect width="6" height="16" fill="var(--stage-bar-stripe)" />
        </pattern>
        <marker
          id={`${uid}-conn-arrow`}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="var(--edge)" />
        </marker>
      </defs>

      {/* 1. Phase Background Bands */}
      {scene.phaseBands?.map((band, idx) => {
        const bx = posToX(band.start);
        const bw = posToX(band.end) - bx;
        const tone = band.tone ?? 'neutral';
        return (
          <g key={idx}>
            <rect
              x={bx}
              y={topY - 26}
              width={bw}
              height={bottomY - topY + 26}
              rx={8}
              fill={ACCENT_FILL[tone]}
              fillOpacity={0.22}
              stroke="var(--line-strong)"
              strokeDasharray="4 4"
            />
            <text
              x={bx + bw / 2}
              y={topY - 10}
              textAnchor="middle"
              fontSize={16.5}
              fontWeight={800}
              fill="var(--ink-2)"
            >
              {band.label}
            </text>
          </g>
        );
      })}

      {/* 2. Vertical Time Grid Ticks */}
      {scene.ticks.map((tick, idx) => {
        const tx = posToX(tick.pos);
        return (
          <g key={idx}>
            <line
              x1={tx}
              y1={topY}
              x2={tx}
              y2={bottomY}
              stroke="var(--line)"
              strokeDasharray="3 4"
            />
            <text
              x={tx}
              y={bottomY + 18}
              textAnchor="middle"
              fontSize={16.5}
              fontWeight={700}
              fill="var(--muted)"
            >
              {tick.label}
            </text>
          </g>
        );
      })}

      {/* 3. Horizontal Lanes */}
      {scene.lanes.map((lane, idx) => {
        const y = topY + idx * laneH;
        const tone = lane.tone ?? 'neutral';
        return (
          <g key={lane.id}>
            <rect
              x={18}
              y={y + 4}
              width={leftW - 14}
              height={laneH - 8}
              rx={9}
              fill={ACCENT_FILL[tone]}
              fillOpacity={tone === 'neutral' ? 0.72 : 0.45}
              stroke="var(--edge)"
              strokeWidth={1.35}
            />
            <text
              x={30}
              y={lane.sublabel ? y + laneH / 2 - 2 : y + laneH / 2 + 4}
              fontSize={16.5}
              fontWeight={800}
              fill="var(--ink)"
            >
              {truncateText(lane.label, leftW - 34, 16.5)}
            </text>
            {lane.sublabel && (
              <text x={30} y={y + laneH / 2 + 18} fontSize={16.5} fill="var(--muted)">
                {truncateText(lane.sublabel, leftW - 34, 16.5)}
              </text>
            )}
            <rect
              x={chartX}
              y={y + 4}
              width={chartW}
              height={laneH - 8}
              rx={8}
              fill={idx % 2 === 0 ? 'var(--sheet)' : 'var(--paper-2)'}
              fillOpacity={0.62}
              stroke="var(--line)"
            />
          </g>
        );
      })}

      {/* 4. Execution Bars */}
      {scene.bars.map((bar, idx) => {
        const cy = laneCenterY.get(bar.laneId);
        if (cy === undefined) return null;
        const bx = posToX(bar.start);
        const bw = Math.max(18, posToX(bar.end) - bx);
        const bh = Math.min(44, laneH - 24);
        const by = cy - bh / 2;
        const stroke =
          bar.status === 'error'
            ? 'var(--rose-stroke)'
            : bar.tone === 'neutral'
              ? 'var(--edge)'
              : ACCENT_STROKE[bar.tone];

        return (
          <g
            key={bar.id}
            className="stage-bar-enter"
            style={{ animationDelay: `${idx * 55}ms` }}
          >
            <rect
              x={bx + 2}
              y={by + 3}
              width={bw}
              height={bh}
              rx={8}
              fill="var(--stage-shadow-ambient)"
            />
            <rect
              x={bx}
              y={by}
              width={bw}
              height={bh}
              rx={8}
              fill={ACCENT_FILL[bar.tone]}
              stroke={stroke}
              strokeWidth={1.65}
              strokeDasharray={bar.status === 'queued' || bar.status === 'blocked' ? '5 3' : undefined}
            />
            {(bar.status === 'running' || bar.status === 'parallel') && (
              <rect
                x={bx + 1}
                y={by + 1}
                width={bw - 2}
                height={bh - 2}
                rx={7}
                fill={`url(#${uid}-run-stripe)`}
                className="stage-running-stripe"
              />
            )}
            <text
              x={bx + bw / 2}
              y={bar.sublabel && bh >= 36 ? by + bh / 2 - 2 : by + bh / 2 + 3.5}
              textAnchor="middle"
              fontSize={16.5}
              fontWeight={800}
              fill="var(--ink)"
            >
              {truncateText(bar.label, bw - 14, 16.5)}
            </text>
            {bar.sublabel && bh >= 36 && (
              <text
                x={bx + bw / 2}
                y={by + bh / 2 + 17}
                textAnchor="middle"
                fontSize={16.5}
                fill="var(--ink-2)"
              >
                {truncateText(bar.sublabel, bw - 14, 16.5)}
              </text>
            )}
            {bar.orderBadge && (
              <g transform={`translate(${bx - 6}, ${by - 8})`}>
                <rect
                  width={22}
                  height={22}
                  rx={8}
                  fill="var(--sheet)"
                  stroke="var(--edge)"
                  strokeWidth={1.2}
                />
                <text x={11} y={16} textAnchor="middle" fontSize={16.5} fontWeight={800} fill="var(--ink)">
                  {bar.orderBadge}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* 5. Cross-Lane Connectors */}
      {scene.connectors?.map((conn, idx) => {
        const y1 = laneCenterY.get(conn.fromLaneId);
        const y2 = laneCenterY.get(conn.toLaneId);
        if (y1 === undefined || y2 === undefined) return null;
        const x1 = posToX(conn.fromPos);
        const x2 = posToX(conn.toPos);
        const midX = (x1 + x2) / 2;
        const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
        return (
          <g key={idx}>
            <path
              d={d}
              fill="none"
              stroke="var(--edge)"
              strokeWidth={1.5}
              strokeDasharray={conn.dashed ? '4 3' : undefined}
              markerEnd={`url(#${uid}-conn-arrow)`}
            />
            {conn.label && (
              <text
                x={midX}
                y={(y1 + y2) / 2 - 4}
                textAnchor="middle"
                fontSize={16.5}
                fontWeight={800}
                fill="var(--ink)"
              >
                {conn.label}
              </text>
            )}
          </g>
        );
      })}

      {/* 6. Event Pins */}
      {scene.events?.map((ev) => {
        const cy = laneCenterY.get(ev.laneId);
        if (cy === undefined) return null;
        const ex = posToX(ev.pos);
        const stroke = ACCENT_STROKE[ev.tone];
        return (
          <g key={ev.id}>
            <circle
              cx={ex}
              cy={cy}
              r={ev.emphasized ? 7 : 5}
              fill={ACCENT_FILL[ev.tone]}
              stroke={stroke}
              strokeWidth={2}
            />
            <rect
              x={ex - 42}
              y={cy - 26}
              width={84}
              height={22}
              rx={8}
              fill="var(--stage-frosted)"
              stroke={stroke}
              strokeWidth={1.1}
            />
            <text
              x={ex}
              y={cy - 10}
              textAnchor="middle"
              fontSize={16.5}
              fontWeight={800}
              fill="var(--ink)"
            >
              {truncateText(ev.label, 76, 16.5)}
            </text>
          </g>
        );
      })}

      {/* 7. Sweeping Playhead */}
      {!reducedMotion && scene.ticks.length > 0 && (
        <line
          x1={chartX}
          y1={topY - 6}
          x2={chartX}
          y2={bottomY + 4}
          stroke="var(--rust)"
          strokeWidth={1.7}
          strokeDasharray="4 3"
          opacity={isPlaying ? 0.85 : 0.25}
          className="stage-playhead-sweep"
        />
      )}
    </svg>
  );
}
