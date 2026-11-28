import type { FlowNode, FlowScene } from '../../types/course';
import { estimateTextWidthPx, toneVars, wrapSvgText } from '../../utils/svgText';

interface Props {
  scene: FlowScene;
  selectedNodeId: string | null;
  onSelectNode: (id: string, title: string, detail?: string) => void;
}

interface LabelBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

function getAnchorPoint(from: FlowNode, to: FlowNode) {
  const fc = { x: from.x + from.w / 2, y: from.y + from.h / 2 };
  const tc = { x: to.x + to.w / 2, y: to.y + to.h / 2 };
  const dx = tc.x - fc.x;
  const dy = tc.y - fc.y;

  if (Math.abs(dx) * from.h >= Math.abs(dy) * from.w) {
    // Horizontal side exit/entry
    const sx = dx >= 0 ? from.x + from.w : from.x;
    const sy = fc.y + (dy / Math.max(Math.abs(dx), 1)) * Math.min(from.h * 0.25, 16);
    const ex = dx >= 0 ? to.x : to.x + to.w;
    const ey = tc.y - (dy / Math.max(Math.abs(dx), 1)) * Math.min(to.h * 0.25, 16);
    return { sx, sy, ex, ey };
  }

  // Vertical top/bottom exit/entry
  const sx = fc.x + (dx / Math.max(Math.abs(dy), 1)) * Math.min(from.w * 0.22, 20);
  const sy = dy >= 0 ? from.y + from.h + 5 : from.y;
  const ex = tc.x - (dx / Math.max(Math.abs(dy), 1)) * Math.min(to.w * 0.22, 20);
  const ey = dy >= 0 ? to.y : to.y + to.h + 5;
  return { sx, sy, ex, ey };
}

function overlaps(a: LabelBox, b: LabelBox): boolean {
  return !(a.x + a.w + 4 < b.x || b.x + b.w + 4 < a.x || a.y + a.h + 3 < b.y || b.y + b.h + 3 < a.y);
}

export function FlowRenderer({ scene, selectedNodeId, onSelectNode }: Props) {
  const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));

  // Detect bidirectional edge pairs for normal-offset bending
  const pairSet = new Set(scene.edges.map((e) => `${e.from}::${e.to}`));
  const placedLabels: LabelBox[] = [];

  const computedEdges = scene.edges
    .map((edge, idx) => {
      const from = nodeMap.get(edge.from);
      const to = nodeMap.get(edge.to);
      if (!from || !to) return null;

      const { sx, sy, ex, ey } = getAnchorPoint(from, to);
      const dx = ex - sx;
      const dy = ey - sy;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = -dy / dist;
      const ny = dx / dist;

      const hasReverse = pairSet.has(`${edge.to}::${edge.from}`);
      const curve = edge.curveOffset ?? (hasReverse ? 28 : Math.abs(dx) > 40 && Math.abs(dy) > 40 ? 12 : 0);

      const mx = (sx + ex) / 2 + nx * curve;
      const my = (sy + ey) / 2 + ny * curve;
      const pathD = curve === 0 ? `M ${sx} ${sy} L ${ex} ${ey}` : `M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`;

      // Label placement with single-pass collision offset
      let labelPos: { x: number; y: number; w: number; h: number } | null = null;
      if (edge.label) {
        const w = Math.ceil(estimateTextWidthPx(edge.label, 11) + 14);
        const h = 20;
        const lx = 0.25 * sx + 0.5 * mx + 0.25 * ex;
        let ly = 0.25 * sy + 0.5 * my + 0.25 * ey;
        let box: LabelBox = { x: lx - w / 2, y: ly - h / 2, w, h };

        for (let attempt = 0; attempt < 5; attempt++) {
          const hit = placedLabels.some((p) => overlaps(box, p));
          if (!hit) break;
          const dir = attempt % 2 === 0 ? -1 : 1;
          ly += dir * (Math.floor(attempt / 2) + 1) * 21;
          box = { x: lx - w / 2, y: ly - h / 2, w, h };
        }
        placedLabels.push(box);
        labelPos = box;
      }

      return { edge, idx, pathD, labelPos };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  return (
    <g>
      <defs>
        {(['green', 'purple', 'blue', 'orange', 'gray'] as const).map((t) => (
          <marker
            key={t}
            id={`arrow-${t}`}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={`var(--stroke-${t})`} />
          </marker>
        ))}
        <marker
          id="arrow-edge"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--edge)" />
        </marker>
      </defs>

      {scene.subtitle && (
        <text x="500" y="34" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink-muted)">
          {scene.subtitle}
        </text>
      )}

      {/* Group backplates */}
      {(scene.groups || []).map((g) => {
        const tv = toneVars(g.tone);
        return (
          <g key={g.id}>
            <rect
              x={g.x}
              y={g.y}
              width={g.w}
              height={g.h}
              rx={10}
              fill={tv.fill}
              fillOpacity={0.28}
              stroke={tv.stroke}
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <rect
              x={g.x + 12}
              y={g.y - 11}
              width={Math.ceil(estimateTextWidthPx(g.label, 11) + 18)}
              height={22}
              rx={4}
              fill="var(--surface)"
              stroke={tv.stroke}
              strokeWidth={1.25}
            />
            <text x={g.x + 21} y={g.y + 4} fontSize="11" fontWeight="700" fill={tv.ink}>
              {g.label}
            </text>
          </g>
        );
      })}

      {/* Edges + native animateMotion data packets */}
      {computedEdges.map(({ edge, idx, pathD, labelPos }) => {
        const stroke = edge.tone ? `var(--stroke-${edge.tone})` : 'var(--edge)';
        const marker = edge.tone ? `url(#arrow-${edge.tone})` : 'url(#arrow-edge)';
        const pathId = `flow-path-${scene.figId}-${edge.id}-${idx}`;

        return (
          <g key={edge.id}>
            <path
              id={pathId}
              d={pathD}
              fill="none"
              stroke={stroke}
              strokeWidth={edge.animated ? 2.2 : 1.7}
              className={edge.dashed ? 'svg-dash-flow' : undefined}
              markerEnd={marker}
            />
            {edge.animated && (
              <circle r="4.2" fill={stroke} stroke="var(--surface)" strokeWidth="1.5">
                <animateMotion dur="2.6s" repeatCount="indefinite" begin={`${(idx % 4) * 0.45}s`}>
                  <mpath href={`#${pathId}`} />
                </animateMotion>
              </circle>
            )}
            {labelPos && edge.label && (
              <g>
                <rect
                  x={labelPos.x}
                  y={labelPos.y}
                  width={labelPos.w}
                  height={labelPos.h}
                  rx={4}
                  fill="var(--surface)"
                  stroke={stroke}
                  strokeWidth={1.1}
                />
                <text
                  x={labelPos.x + labelPos.w / 2}
                  y={labelPos.y + 13.5}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="600"
                  fill="var(--ink)"
                >
                  {edge.label}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* 2.5D Isometric-lip Nodes */}
      {scene.nodes.map((node, idx) => {
        const tv = toneVars(node.tone);
        const isSelected = selectedNodeId === node.id;
        const titleLines = wrapSvgText(node.title, node.w - 20, 13.5, 2);
        const subLines = node.subtitle ? wrapSvgText(node.subtitle, node.w - 20, 11.5, 2) : [];

        const titleBlockH = titleLines.length * 17;
        const subBlockH = subLines.length > 0 ? subLines.length * 15 + 4 : 0;
        const totalTextH = titleBlockH + subBlockH;
        const startY = node.y + (node.h - totalTextH) / 2 + 13;

        return (
          <g
            key={node.id}
            className="svg-pop svg-clickable"
            style={{ animationDelay: `${Math.min(idx * 22, 120)}ms`, opacity: node.dimmed ? 0.52 : 1 }}
            onClick={() => onSelectNode(node.id, node.title, node.detail || node.subtitle)}
          >
            {node.active && (
              <rect
                x={node.x - 4}
                y={node.y - 4}
                width={node.w + 10}
                height={node.h + 13}
                rx={11}
                fill="none"
                stroke={tv.stroke}
                strokeWidth={2}
                strokeDasharray="5 4"
                className="svg-active-halo"
              />
            )}

            {/* 2.5D Bottom-Right Thickness Lip */}
            <rect
              x={node.x + 2}
              y={node.y + 5}
              width={node.w}
              height={node.h}
              rx={8}
              fill={tv.lip}
              stroke="var(--edge)"
              strokeWidth={1.6}
            />

            {/* Main Node Face */}
            <rect
              className="svg-node-body"
              x={node.x}
              y={node.y}
              width={node.w}
              height={node.h}
              rx={8}
              fill={tv.fill}
              stroke={isSelected ? tv.stroke : 'var(--edge)'}
              strokeWidth={isSelected ? 2.4 : 1.7}
            />

            {/* Badge */}
            {node.badge && (
              <g>
                <rect
                  x={node.x + node.w - Math.ceil(estimateTextWidthPx(node.badge, 10) + 12) - 8}
                  y={node.y - 10}
                  width={Math.ceil(estimateTextWidthPx(node.badge, 10) + 12)}
                  height={19}
                  rx={4}
                  fill="var(--surface)"
                  stroke="var(--edge)"
                  strokeWidth={1.25}
                />
                <text
                  x={node.x + node.w - Math.ceil(estimateTextWidthPx(node.badge, 10) + 12) / 2 - 8}
                  y={node.y + 3}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill={tv.ink}
                >
                  {node.badge}
                </text>
              </g>
            )}

            {/* Title */}
            {titleLines.map((line, li) => (
              <text
                key={li}
                x={node.x + node.w / 2}
                y={startY + li * 17}
                textAnchor="middle"
                fontSize="13.5"
                fontWeight="700"
                fill={tv.ink}
              >
                {line}
              </text>
            ))}

            {/* Subtitle */}
            {subLines.map((line, li) => (
              <text
                key={li}
                x={node.x + node.w / 2}
                y={startY + titleBlockH + 4 + li * 15}
                textAnchor="middle"
                fontSize="11.3"
                fontWeight="500"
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
