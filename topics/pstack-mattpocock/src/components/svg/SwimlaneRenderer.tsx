import type { SwimlaneScene } from '../../types/course';
import { estimateTextWidthPx, toneVars, wrapSvgText } from '../../utils/svgText';

interface Props {
  scene: SwimlaneScene;
  selectedNodeId: string | null;
  onSelectNode: (id: string, title: string, detail?: string) => void;
}

export function SwimlaneRenderer({ scene, selectedNodeId, onSelectNode }: Props) {
  const leftMargin = 28;
  const headerW = 148;
  const gridLeft = leftMargin + headerW + 10;
  const gridRight = 972;
  const gridW = gridRight - gridLeft;

  const colCount = Math.max(scene.columns.length, 1);
  const colW = gridW / colCount;

  const topY = 76;
  const bottomY = 532;
  const laneGap = 14;
  const laneCount = Math.max(scene.lanes.length, 1);
  const laneH = (bottomY - topY - laneGap * (laneCount - 1)) / laneCount;

  const laneIndex = new Map(scene.lanes.map((l, i) => [l.id, i]));

  // Compute block rects for link routing
  const blockRects = new Map<string, { x: number; y: number; w: number; h: number }>();
  for (const b of scene.blocks) {
    const li = laneIndex.get(b.laneId) ?? 0;
    const span = b.span ?? 1;
    const x = gridLeft + b.col * colW + 8;
    const w = span * colW - 16;
    const padY = Math.min(18, Math.max(10, (laneH - 72) / 2));
    const y = topY + li * (laneH + laneGap) + padY;
    const h = Math.min(92, Math.max(58, laneH - padY * 2));
    blockRects.set(b.id, { x, y, w, h });
  }

  return (
    <g>
      <defs>
        {(['green', 'purple', 'blue', 'orange', 'gray'] as const).map((t) => (
          <marker
            key={t}
            id={`swim-arrow-${t}`}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={`var(--stroke-${t})`} />
          </marker>
        ))}
      </defs>

      {scene.subtitle && (
        <text x="500" y="30" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink-muted)">
          {scene.subtitle}
        </text>
      )}

      {/* Column headers & vertical guides */}
      {scene.columns.map((col, ci) => {
        const cx = gridLeft + ci * colW;
        return (
          <g key={ci}>
            <rect
              x={cx + 6}
              y={44}
              width={colW - 12}
              height={24}
              rx={5}
              fill="var(--surface-alt)"
              stroke="var(--edge)"
              strokeWidth={1.25}
            />
            <text
              x={cx + colW / 2}
              y={60}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="var(--ink)"
            >
              {col}
            </text>
            {ci > 0 && (
              <line
                x1={cx}
                y1={topY}
                x2={cx}
                y2={bottomY}
                stroke="var(--edge-faint)"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            )}
          </g>
        );
      })}

      {/* Swimlanes */}
      {scene.lanes.map((lane, li) => {
        const ly = topY + li * (laneH + laneGap);
        const tv = toneVars(lane.tone);
        const titleLines = wrapSvgText(lane.title, headerW - 20, 12.5, 2);

        return (
          <g key={lane.id}>
            {/* Lane background track */}
            <rect
              x={gridLeft}
              y={ly}
              width={gridW}
              height={laneH}
              rx={8}
              fill={tv.fill}
              fillOpacity={0.22}
              stroke="var(--edge-soft)"
              strokeWidth={1.2}
            />

            {/* Lane header pill */}
            <rect
              x={leftMargin + 2}
              y={ly + 4}
              width={headerW}
              height={laneH - 4}
              rx={8}
              fill={tv.lip}
              stroke="var(--edge)"
              strokeWidth={1.5}
            />
            <rect
              x={leftMargin}
              y={ly}
              width={headerW}
              height={laneH - 4}
              rx={8}
              fill={tv.fill}
              stroke="var(--edge)"
              strokeWidth={1.6}
            />
            {titleLines.map((line, ti) => (
              <text
                key={ti}
                x={leftMargin + headerW / 2}
                y={ly + (laneH - 4) / 2 - (titleLines.length - 1) * 8 + ti * 16 + (lane.tag ? -4 : 4)}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill={tv.ink}
              >
                {line}
              </text>
            ))}
            {lane.tag && (
              <text
                x={leftMargin + headerW / 2}
                y={ly + (laneH - 4) / 2 + titleLines.length * 9 + 8}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="var(--ink-muted)"
              >
                {lane.tag}
              </text>
            )}
          </g>
        );
      })}

      {/* Cross-lane & sequential links */}
      {(scene.links || []).map((link, idx) => {
        const from = blockRects.get(link.fromBlock);
        const to = blockRects.get(link.toBlock);
        if (!from || !to) return null;

        const sameRow = Math.abs(from.y - to.y) < 12;
        const sx = sameRow ? from.x + from.w : from.x + from.w / 2;
        const sy = sameRow ? from.y + from.h / 2 : from.y < to.y ? from.y + from.h + 4 : from.y;
        const ex = sameRow ? to.x : to.x + to.w / 2;
        const ey = sameRow ? to.y + to.h / 2 : from.y < to.y ? to.y : to.y + to.h + 4;

        const midX = (sx + ex) / 2;
        const midY = (sy + ey) / 2;
        const pathD = sameRow
          ? `M ${sx} ${sy} L ${ex} ${ey}`
          : `M ${sx} ${sy} C ${sx} ${midY}, ${ex} ${midY}, ${ex} ${ey}`;

        const tone = link.tone || 'blue';
        const stroke = `var(--stroke-${tone})`;
        const pathId = `swim-path-${scene.figId}-${link.id}-${idx}`;

        return (
          <g key={link.id}>
            <path
              id={pathId}
              d={pathD}
              fill="none"
              stroke={stroke}
              strokeWidth={1.8}
              className={link.dashed ? 'svg-dash-flow' : undefined}
              markerEnd={`url(#swim-arrow-${tone})`}
            />
            {link.animated && (
              <circle r="3.6" fill={stroke} stroke="var(--surface)" strokeWidth="1.2">
                <animateMotion dur="2.4s" repeatCount="indefinite" begin={`${(idx % 4) * 0.4}s`}>
                  <mpath href={`#${pathId}`} />
                </animateMotion>
              </circle>
            )}
            {link.label && (
              <g>
                <rect
                  x={midX - (estimateTextWidthPx(link.label, 10) + 12) / 2}
                  y={midY - 9}
                  width={Math.ceil(estimateTextWidthPx(link.label, 10) + 12)}
                  height={18}
                  rx={4}
                  fill="var(--surface)"
                  stroke={stroke}
                  strokeWidth={1.1}
                />
                <text x={midX} y={midY + 3.5} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--ink)">
                  {link.label}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Task blocks */}
      {scene.blocks.map((block, idx) => {
        const rect = blockRects.get(block.id);
        if (!rect) return null;
        const tv = toneVars(block.tone);
        const isSelected = selectedNodeId === block.id;
        const titleLines = wrapSvgText(block.title, rect.w - 14, 12.2, 2);
        const subLines = block.subtitle ? wrapSvgText(block.subtitle, rect.w - 14, 10.8, 2) : [];

        const titleH = titleLines.length * 15.5;
        const subH = subLines.length > 0 ? subLines.length * 13.5 + 3 : 0;
        const startY = rect.y + (rect.h - titleH - subH) / 2 + 12;

        return (
          <g
            key={block.id}
            className="svg-pop svg-clickable"
            style={{ animationDelay: `${Math.min(idx * 22, 120)}ms`, opacity: block.dimmed ? 0.5 : 1 }}
            onClick={() => onSelectNode(block.id, block.title, block.detail || block.subtitle)}
          >
            <rect
              x={rect.x + 2}
              y={rect.y + 4}
              width={rect.w}
              height={rect.h}
              rx={7}
              fill={tv.lip}
              stroke="var(--edge)"
              strokeWidth={1.4}
            />
            <rect
              className="svg-node-body"
              x={rect.x}
              y={rect.y}
              width={rect.w}
              height={rect.h}
              rx={7}
              fill={tv.fill}
              stroke={isSelected || block.active ? tv.stroke : 'var(--edge)'}
              strokeWidth={isSelected || block.active ? 2.2 : 1.5}
            />
            {block.badge && (
              <g>
                <rect
                  x={rect.x + rect.w - Math.ceil(estimateTextWidthPx(block.badge, 9.5) + 10) - 6}
                  y={rect.y - 9}
                  width={Math.ceil(estimateTextWidthPx(block.badge, 9.5) + 10)}
                  height={17}
                  rx={4}
                  fill="var(--surface)"
                  stroke="var(--edge)"
                  strokeWidth={1.1}
                />
                <text
                  x={rect.x + rect.w - Math.ceil(estimateTextWidthPx(block.badge, 9.5) + 10) / 2 - 6}
                  y={rect.y + 2.5}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill={tv.ink}
                >
                  {block.badge}
                </text>
              </g>
            )}
            {titleLines.map((line, li) => (
              <text
                key={li}
                x={rect.x + rect.w / 2}
                y={startY + li * 15.5}
                textAnchor="middle"
                fontSize="12.2"
                fontWeight="700"
                fill={tv.ink}
              >
                {line}
              </text>
            ))}
            {subLines.map((line, li) => (
              <text
                key={li}
                x={rect.x + rect.w / 2}
                y={startY + titleH + 3 + li * 13.5}
                textAnchor="middle"
                fontSize="10.8"
                fill="var(--ink-muted)"
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}
    </g>
  );
}
