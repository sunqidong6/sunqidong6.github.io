import type { TreeTerminalScene } from '../../types/course';
import { estimateTextWidthPx, toneVars, wrapSvgText } from '../../utils/svgText';

interface Props {
  scene: TreeTerminalScene;
  selectedNodeId: string | null;
  onSelectNode: (id: string, title: string, detail?: string) => void;
}

export function TreeTerminalRenderer({ scene, selectedNodeId, onSelectNode }: Props) {
  const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));

  const termX = 576;
  const termY = 56;
  const termW = 398;
  const termH = 476;

  return (
    <g>
      <defs>
        {(['green', 'purple', 'blue', 'orange', 'gray'] as const).map((t) => (
          <marker
            key={t}
            id={`tree-arrow-${t}`}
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

      {/* Left Tree Panel Backplate */}
      <rect
        x={26}
        y={56}
        width={534}
        height={476}
        rx={9}
        fill="var(--surface-alt)"
        fillOpacity={0.35}
        stroke="var(--edge-soft)"
        strokeWidth={1.3}
      />
      <text x={42} y={79} fontSize="12" fontWeight="700" fill="var(--ink-muted)">
        {scene.treeTitle}
      </text>

      {/* Orthogonal Tree Edges */}
      {scene.edges.map((edge, idx) => {
        const from = nodeMap.get(edge.from);
        const to = nodeMap.get(edge.to);
        if (!from || !to) return null;

        const goRight = to.x > from.x + from.w - 10;
        const sx = goRight ? from.x + from.w : from.x + from.w / 2;
        const sy = goRight ? from.y + from.h / 2 : from.y + from.h + 4;
        const ex = goRight ? to.x : to.x + to.w / 2;
        const ey = goRight ? to.y + to.h / 2 : to.y;

        const pathD = goRight
          ? `M ${sx} ${sy} L ${(sx + ex) / 2} ${sy} L ${(sx + ex) / 2} ${ey} L ${ex} ${ey}`
          : `M ${sx} ${sy} L ${sx} ${(sy + ey) / 2} L ${ex} ${(sy + ey) / 2} L ${ex} ${ey}`;

        const tone = edge.tone || 'gray';
        const stroke = `var(--stroke-${tone})`;
        const pathId = `tree-path-${scene.figId}-${edge.id}-${idx}`;
        const lx = goRight ? (sx + ex) / 2 : (sx + ex) / 2;
        const ly = goRight ? sy - 11 : (sy + ey) / 2;

        return (
          <g key={edge.id}>
            <path
              id={pathId}
              d={pathD}
              fill="none"
              stroke={stroke}
              strokeWidth={1.7}
              markerEnd={`url(#tree-arrow-${tone})`}
            />
            {edge.animated && (
              <circle r="3.5" fill={stroke} stroke="var(--surface)" strokeWidth="1.2">
                <animateMotion dur="2.2s" repeatCount="indefinite" begin={`${(idx % 4) * 0.35}s`}>
                  <mpath href={`#${pathId}`} />
                </animateMotion>
              </circle>
            )}
            {edge.label && (
              <g>
                <rect
                  x={lx - (estimateTextWidthPx(edge.label, 9.8) + 10) / 2}
                  y={ly - 9}
                  width={Math.ceil(estimateTextWidthPx(edge.label, 9.8) + 10)}
                  height={17}
                  rx={4}
                  fill="var(--surface)"
                  stroke={stroke}
                  strokeWidth={1.1}
                />
                <text x={lx} y={ly + 3} textAnchor="middle" fontSize="9.8" fontWeight="700" fill="var(--ink)">
                  {edge.label}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Tree Nodes */}
      {scene.nodes.map((node, idx) => {
        const tv = toneVars(node.tone);
        const isSelected = selectedNodeId === node.id;
        const titleLines = wrapSvgText(node.title, node.w - 16, 12.2, 2);
        const subLines = node.subtitle ? wrapSvgText(node.subtitle, node.w - 16, 10.6, 2) : [];

        const titleH = titleLines.length * 15.5;
        const subH = subLines.length > 0 ? subLines.length * 13.5 + 3 : 0;
        const startY = node.y + (node.h - titleH - subH) / 2 + 12;

        return (
          <g
            key={node.id}
            className="svg-pop svg-clickable"
            style={{ animationDelay: `${Math.min(idx * 20, 110)}ms`, opacity: node.dimmed ? 0.5 : 1 }}
            onClick={() => onSelectNode(node.id, node.title, node.detail || node.subtitle)}
          >
            <rect
              x={node.x + 2}
              y={node.y + 4}
              width={node.w}
              height={node.h}
              rx={7}
              fill={tv.lip}
              stroke="var(--edge)"
              strokeWidth={1.4}
            />
            <rect
              className="svg-node-body"
              x={node.x}
              y={node.y}
              width={node.w}
              height={node.h}
              rx={7}
              fill={tv.fill}
              stroke={isSelected || node.active ? tv.stroke : 'var(--edge)'}
              strokeWidth={isSelected || node.active ? 2.2 : 1.5}
            />
            {titleLines.map((line, li) => (
              <text
                key={li}
                x={node.x + node.w / 2}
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
                x={node.x + node.w / 2}
                y={startY + titleH + 3 + li * 13.5}
                textAnchor="middle"
                fontSize="10.6"
                fill="var(--ink-muted)"
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}

      {/* Right Engineering Terminal / Manifest Panel */}
      <g className="svg-pop" style={{ animationDelay: '70ms' }}>
        <rect
          x={termX + 2}
          y={termY + 4}
          width={termW}
          height={termH}
          rx={9}
          fill="var(--iso-lip-gray)"
          stroke="var(--edge)"
          strokeWidth={1.6}
        />
        <rect
          x={termX}
          y={termY}
          width={termW}
          height={termH}
          rx={9}
          fill="var(--surface-code)"
          stroke="var(--edge)"
          strokeWidth={1.6}
        />
        {/* Header bar */}
        <path
          d={`M ${termX} ${termY + 34} L ${termX + termW} ${termY + 34}`}
          stroke="var(--edge)"
          strokeWidth={1.25}
        />
        <circle cx={termX + 16} cy={termY + 17} r={4} fill="var(--stroke-orange)" />
        <circle cx={termX + 30} cy={termY + 17} r={4} fill="var(--stroke-blue)" />
        <circle cx={termX + 44} cy={termY + 17} r={4} fill="var(--stroke-green)" />
        <text x={termX + 60} y={termY + 21} fontSize="11.5" fontWeight="700" fill="var(--ink)">
          {scene.terminalTitle}
        </text>
        {scene.terminalTag && (
          <text x={termX + termW - 12} y={termY + 21} textAnchor="end" fontSize="10" fontWeight="600" fill="var(--ink-faint)">
            {scene.terminalTag}
          </text>
        )}

        {/* Terminal lines with safe wrapping */}
        {(() => {
          let lineY = termY + 58;
          const elements: React.ReactNode[] = [];
          scene.terminalLines.forEach((entry, ei) => {
            const wrapped = wrapSvgText(entry.text, termW - 28, 11.4, 3);
            const fill =
              entry.kind === 'cmd'
                ? 'var(--ink-blue)'
                : entry.kind === 'ok'
                  ? 'var(--ink-green)'
                  : entry.kind === 'warn'
                    ? 'var(--ink-orange)'
                    : entry.kind === 'heading'
                      ? 'var(--ink-purple)'
                      : entry.kind === 'dim'
                        ? 'var(--ink-faint)'
                        : 'var(--ink)';
            const weight = entry.kind === 'heading' || entry.kind === 'cmd' ? '700' : '500';
            if (entry.kind === 'heading' && ei > 0) lineY += 7;
            wrapped.forEach((txt, wi) => {
              if (lineY <= termY + termH - 14) {
                elements.push(
                  <text key={`${ei}-${wi}`} x={termX + 14} y={lineY} fontSize="11.4" fontWeight={weight} fill={fill}>
                    {txt}
                  </text>
                );
              }
              lineY += 18;
            });
            lineY += 4;
          });
          return elements;
        })()}
      </g>
    </g>
  );
}
