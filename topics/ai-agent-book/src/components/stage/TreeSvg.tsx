import { useId } from 'react';
import type { TreeNodeKind, TreeScene } from '../../types/lesson';
import { ACCENT_FILL, ACCENT_STROKE, measureTextWidth, truncateText } from './svgUtils';

interface TreeSvgProps {
  scene: TreeScene;
  isPlaying: boolean;
  reducedMotion?: boolean;
}

const KIND_TONE: Record<TreeNodeKind, 'neutral' | 'blue' | 'green' | 'orange' | 'violet' | 'rose'> = {
  root: 'neutral',
  user: 'blue',
  agent: 'green',
  tool: 'orange',
  memory: 'violet',
  summary: 'violet',
  eval: 'rose',
  subagent: 'blue',
};

export function TreeSvg({ scene }: TreeSvgProps) {
  const uid = useId().replace(/:/g, '_');
  const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));
  const hasTerminal = Boolean(scene.terminal);

  const implicitEdges = scene.nodes
    .filter((n) => n.parentId && nodeMap.has(n.parentId))
    .map((n) => ({
      from: n.parentId!,
      to: n.id,
      kind: 'parent' as const,
      label: undefined as string | undefined,
      animated: n.status === 'active' || n.status === 'new',
    }));

  const allEdges = [...implicitEdges, ...(scene.edges ?? [])];

  return (
    <svg
      className="stage-svg"
      viewBox="0 0 1000 560"
      role="img"
      aria-label={scene.title ?? '树形与日志视图'}
    >
      <defs>
        <marker
          id={`${uid}-tree-arrow`}
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="var(--edge)" />
        </marker>
      </defs>

      {/* 1. Tree Edges */}
      {allEdges.map((edge, idx) => {
        const a = nodeMap.get(edge.from);
        const b = nodeMap.get(edge.to);
        if (!a || !b) return null;
        const midY = (a.y + b.y) / 2;
        const d = `M ${a.x} ${a.y + 24} C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y - 26}`;
        const stroke =
          edge.kind === 'summary_link'
            ? 'var(--violet-stroke)'
            : edge.kind === 'handoff'
              ? 'var(--blue-stroke)'
              : 'var(--edge)';
        return (
          <g key={idx}>
            <path
              d={d}
              fill="none"
              stroke={stroke}
              strokeWidth={edge.kind === 'parent' ? 1.8 : 2}
              strokeDasharray={edge.kind === 'parent' ? undefined : '6 4'}
              className={edge.animated ? 'stage-dash-flow' : undefined}
              markerEnd={`url(#${uid}-tree-arrow)`}
            />
            {edge.label && (
              <g>
                <rect
                  x={(a.x + b.x) / 2 - 42}
                  y={midY - 9}
                  width={84}
                  height={18}
                  rx={9}
                  fill="var(--stage-frosted)"
                  stroke={stroke}
                  strokeWidth={1.1}
                />
                <text
                  x={(a.x + b.x) / 2}
                  y={midY + 3.5}
                  textAnchor="middle"
                  fontSize={16.5}
                  fontWeight={800}
                  fill="var(--ink)"
                >
                  {truncateText(edge.label, 74, 16.5)}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* 2. Tree Nodes */}
      {scene.nodes.map((node, idx) => {
        const tone = KIND_TONE[node.kind];
        const w = hasTerminal ? 146 : 164;
        const h = 64;
        const left = node.x - w / 2;
        const top = node.y - h / 2;
        const dimmed = node.status === 'abandoned' || node.status === 'compacted';
        const stroke =
          node.status === 'highlight' || node.status === 'new'
            ? 'var(--rust)'
            : tone === 'neutral'
              ? 'var(--edge)'
              : ACCENT_STROKE[tone];

        return (
          <g
            key={node.id}
            opacity={dimmed ? 0.45 : 1}
            className="stage-node-enter"
            style={{ animationDelay: `${idx * 45}ms` }}
          >
            <rect
              x={left + 2}
              y={top + 4}
              width={w}
              height={h}
              rx={10}
              fill="var(--stage-shadow-ambient)"
            />
            <rect
              x={left}
              y={top}
              width={w}
              height={h}
              rx={10}
              fill={ACCENT_FILL[tone]}
              stroke={stroke}
              strokeWidth={node.status === 'highlight' || node.status === 'new' ? 2.2 : 1.5}
              strokeDasharray={node.status === 'compacted' ? '5 3' : undefined}
            />
            {/* Tag pill top-left */}
            <rect
              x={left + 8}
              y={top - 15}
              width={Math.max(44, measureTextWidth(node.tag, 16.5) + 12)}
              height={23}
              rx={8}
              fill="var(--sheet)"
              stroke="var(--edge)"
              strokeWidth={1.1}
            />
            <text x={left + 14} y={top + 2} fontSize={16.5} fontWeight={800} fill="var(--ink)">
              {node.tag}
            </text>

            <text
              x={node.x}
              y={node.sublabel ? node.y + 1 : node.y + 5}
              textAnchor="middle"
              fontSize={16.5}
              fontWeight={800}
              fill="var(--ink)"
            >
              {truncateText(node.label, w - 16, 16.5)}
            </text>
            {node.sublabel && (
              <text
                x={node.x}
                y={node.y + 21}
                textAnchor="middle"
                fontSize={16.5}
                fill="var(--ink-2)"
              >
                {truncateText(node.sublabel, w - 16, 16.5)}
              </text>
            )}
            {node.badge && (
              <g transform={`translate(${left + w - 42}, ${top - 15})`}>
                <rect width={48} height={23} rx={8} fill="var(--green)" stroke="var(--edge)" strokeWidth={1.1} />
                <text x={24} y={17} textAnchor="middle" fontSize={16.5} fontWeight={800} fill="var(--ink)">
                  {node.badge}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* 3. Annotations */}
      {scene.annotations?.map((a, idx) => {
        const w = Math.min(850, measureTextWidth(a.text, 16.5) + 20);
        const ax = Math.max(12, Math.min(988 - w, a.x - w / 2));
        return (
          <g key={idx}>
            <rect
              x={ax}
              y={a.y}
              width={w}
              height={22}
              rx={6}
              fill={ACCENT_FILL[a.tone ?? 'orange']}
              stroke="var(--edge)"
              strokeWidth={1.2}
            />
            <text
              x={ax + w / 2}
              y={a.y + 17}
              textAnchor="middle"
              fontSize={16.5}
              fontWeight={800}
              fill="var(--ink)"
            >
              {a.text}
            </text>
          </g>
        );
      })}

      {/* 4. Optional Right-Side Terminal Preview */}
      {scene.terminal && (() => {
        const tx = 626;
        const ty = 34;
        const tw = 352;
        const th = 492;
        return (
          <g className="stage-node-enter">
            <rect x={tx + 3} y={ty + 4} width={tw} height={th} rx={11} fill="var(--stage-shadow-ambient)" />
            <rect
              x={tx}
              y={ty}
              width={tw}
              height={th}
              rx={11}
              fill="var(--stage-terminal-bg)"
              stroke="var(--edge)"
              strokeWidth={1.6}
            />
            <rect x={tx} y={ty} width={tw} height={32} rx={10} fill="var(--stage-terminal-bar)" />
            <circle cx={tx + 16} cy={ty + 16} r={4.2} fill="#e5534b" />
            <circle cx={tx + 30} cy={ty + 16} r={4.2} fill="#e8a33a" />
            <circle cx={tx + 44} cy={ty + 16} r={4.2} fill="#4caf50" />
            <text
              x={tx + 60}
              y={ty + 20}
              fontSize={16.5}
              fontWeight={700}
              fill="var(--stage-terminal-ink)"
            >
              {truncateText(scene.terminal.title, tw - 72, 16.5)}
            </text>
            {scene.terminal.lines.map((line, lIdx) => {
              const ly = ty + 54 + lIdx * 28;
              if (ly > ty + th - 14) return null;
              return (
                <g key={line.id}>
                  {line.highlight && (
                    <rect
                      x={tx + 8}
                      y={ly - 15}
                      width={tw - 16}
                      height={22}
                      rx={4}
                      fill="rgba(207, 227, 178, 0.16)"
                      stroke="rgba(150, 203, 116, 0.45)"
                    />
                  )}
                  <text
                    x={tx + 16}
                    y={ly}
                    fontSize={16.5}
                    fontWeight={line.highlight ? 700 : 500}
                    fill={
                      line.highlight
                        ? '#cde8a8'
                        : line.muted
                          ? 'var(--stage-terminal-muted)'
                          : 'var(--stage-terminal-ink)'
                    }
                  >
                    {truncateText(line.text, tw - 30, 16.5)}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })()}
    </svg>
  );
}
