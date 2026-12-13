import { useId, type ReactNode } from 'react';
import type { IsoEdge, IsoFlowScene, IsoMiniChart, IsoNode } from '../../types/lesson';
import {
  ACCENT_FILL,
  ACCENT_STROKE,
  TONE_PALETTE,
  measureTextWidth,
  wrapTextLines,
} from './svgUtils';

interface IsoFlowSvgProps {
  scene: IsoFlowScene;
  isPlaying: boolean;
  reducedMotion?: boolean;
}

interface NodeMetrics {
  w: number;
  h: number;
  depth: number;
  rx: number;
  titleFs: number;
  subFs: number;
  labelLines: string[];
  subLines: string[];
  hasIcon: boolean;
}

function measureNode(node: IsoNode, nodes: IsoNode[]): NodeMetrics {
  const size = node.size ?? 'md';
  // Reserve space for arrowheads between neighbours in the same row.
  const maxWidth = Math.min(2 * Math.min(node.x + 6, 1006 - node.x), ...nodes
    .filter(n => n !== node && Math.abs(n.y - node.y) < 88)
    .map(n => Math.abs(n.x - node.x) - 36));
  const hasIcon = Boolean(node.icon) && maxWidth >= 168;
  const iconPad = hasIcon ? 28 : 0;

  const spec =
    size === 'sm'
      ? { minW: 118, maxW: 178, minH: 50, depth: 6, rx: 9, titleFs: 18, subFs: 16.5 }
      : size === 'lg'
        ? { minW: 174, maxW: 242, minH: 74, depth: 9, rx: 12, titleFs: 18, subFs: 16.5 }
        : size === 'platform'
          ? { minW: 210, maxW: 290, minH: 80, depth: 10, rx: 13, titleFs: 18, subFs: 16.5 }
          : { minW: 148, maxW: 226, minH: 64, depth: 8, rx: 11, titleFs: 18, subFs: 16.5 };

  const titleWidth = measureTextWidth(node.label, spec.titleFs) + 28 + iconPad;
  const subWidth = node.sublabel ? measureTextWidth(node.sublabel, spec.subFs) + 26 + iconPad : 0;
  const desiredWidth = Math.max(spec.minW, Math.min(spec.maxW, Math.max(titleWidth, subWidth)));
  const w = Math.round(Math.min(Math.max(112, maxWidth), desiredWidth));
  const availW = w - 22 - iconPad;

  const labelLines = wrapTextLines(node.label, availW, spec.titleFs, 2);
  const subLines = node.sublabel ? wrapTextLines(node.sublabel, availW, spec.subFs, 2) : [];
  const contentH =
    labelLines.length * (spec.titleFs + 3.5) +
    (subLines.length > 0 ? 4 + subLines.length * (spec.subFs + 2.5) : 0) +
    (node.badge ? 30 : 20);

  return {
    w,
    h: Math.round(Math.max(spec.minH, contentH)),
    depth: spec.depth,
    rx: spec.rx,
    titleFs: spec.titleFs,
    subFs: spec.subFs,
    labelLines,
    subLines,
    hasIcon,
  };
}

function borderIntersection(
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  tx: number,
  ty: number,
  pad: number,
): [number, number] {
  const dx = tx - cx;
  const dy = ty - cy;
  if (Math.hypot(dx, dy) < 0.001) return [cx, cy];
  const sx = Math.abs(dx) > 0.001 ? (hw + pad) / Math.abs(dx) : Infinity;
  const sy = Math.abs(dy) > 0.001 ? (hh + pad) / Math.abs(dy) : Infinity;
  const t = Math.min(sx, sy);
  return [cx + dx * t, cy + dy * t];
}

function buildEdgePath(
  fromNode: IsoNode,
  fromBox: NodeMetrics,
  toNode: IsoNode,
  toBox: NodeMetrics,
  edge: IsoEdge,
  isBidirectional: boolean,
) {
  const via = edge.via ?? [];
  const firstTarget = via.length > 0 ? via[0] : [toNode.x, toNode.y];
  const lastOrigin = via.length > 0 ? via[via.length - 1] : [fromNode.x, fromNode.y];

  const [sx, sy] = borderIntersection(
    fromNode.x,
    fromNode.y,
    fromBox.w / 2,
    fromBox.h / 2 + (firstTarget[1] > fromNode.y ? fromBox.depth : 0),
    firstTarget[0],
    firstTarget[1],
    3,
  );
  const [ex, ey] = borderIntersection(
    toNode.x,
    toNode.y,
    toBox.w / 2,
    toBox.h / 2 + (lastOrigin[1] > toNode.y ? toBox.depth : 0),
    lastOrigin[0],
    lastOrigin[1],
    7,
  );

  if (via.length > 0) {
    const pts: [number, number][] = [[sx, sy], ...via, [ex, ey]];
    const segLens: number[] = [];
    let totalLen = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      segLens.push(len);
      totalLen += len;
    }

    let d = `M ${sx.toFixed(1)} ${sy.toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const next = pts[i + 1];
      const d1 = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]) || 1;
      const d2 = Math.hypot(next[0] - curr[0], next[1] - curr[1]) || 1;
      const r = Math.min(14, d1 * 0.38, d2 * 0.38);
      const p1x = curr[0] - ((curr[0] - prev[0]) / d1) * r;
      const p1y = curr[1] - ((curr[1] - prev[1]) / d1) * r;
      const p2x = curr[0] + ((next[0] - curr[0]) / d2) * r;
      const p2y = curr[1] + ((next[1] - curr[1]) / d2) * r;
      d += ` L ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`;
    }
    d += ` L ${ex.toFixed(1)} ${ey.toFixed(1)}`;

    let half = totalLen * 0.5;
    let midX = (sx + ex) / 2;
    let midY = (sy + ey) / 2;
    for (let i = 0; i < segLens.length; i++) {
      if (half <= segLens[i] || i === segLens.length - 1) {
        const frac = segLens[i] > 0 ? half / segLens[i] : 0.5;
        midX = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * frac;
        midY = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * frac;
        break;
      }
      half -= segLens[i];
    }
    return { d, midX, midY, ex, ey, length: Math.max(40, totalLen) };
  }

  const dx = ex - sx;
  const dy = ey - sy;
  const dist = Math.hypot(dx, dy);

  if (fromNode.id === toNode.id || dist < 1) {
    const x1 = fromNode.x + fromBox.w * 0.28;
    const y1 = fromNode.y - fromBox.h / 2 - 2;
    const x2 = fromNode.x - fromBox.w * 0.28;
    const y2 = fromNode.y - fromBox.h / 2 - 6;
    const topY = Math.max(18, y1 - 44);
    return {
      d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + 24).toFixed(1)} ${topY.toFixed(1)}, ${(x2 - 24).toFixed(1)} ${topY.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      ex: x2, ey: y2,
      midX: fromNode.x,
      midY: topY + 6,
      length: 120,
    };
  }

  if (edge.curved || isBidirectional) {
    const nx = -dy / dist;
    const ny = dx / dist;
    const shift = isBidirectional ? 7 : 0;
    const csx = sx + nx * shift;
    const csy = sy + ny * shift;
    const cex = ex + nx * shift;
    const cey = ey + ny * shift;
    const bend = isBidirectional
      ? Math.min(48, Math.max(26, dist * 0.22))
      : Math.min(40, Math.max(20, dist * 0.16));
    const cx = (csx + cex) / 2 + nx * bend;
    const cy = (csy + cey) / 2 + ny * bend;
    return {
      d: `M ${csx.toFixed(1)} ${csy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${cex.toFixed(1)} ${cey.toFixed(1)}`,
      ex: cex, ey: cey,
      midX: 0.25 * csx + 0.5 * cx + 0.25 * cex,
      midY: 0.25 * csy + 0.5 * cy + 0.25 * cey,
      length: Math.max(40, dist * 1.1),
    };
  }

  return {
    d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    ex, ey,
    midX: (sx + ex) / 2,
    midY: (sy + ey) / 2,
    length: Math.max(40, dist),
  };
}

interface Box { x: number; y: number; w: number; h: number }

function calloutBox(x: number, y: number, text: string): Box {
  const w = Math.min(964, measureTextWidth(text, 16.5) + 28);
  return { x: Math.max(12, Math.min(988 - w, x - w / 2)), y, w, h: 30 };
}

function labelPosition(midX: number, midY: number, dx: number, dy: number, w: number, occupied: Box[]) {
  const h = 28;
  const angle = Math.atan2(dy, dx);
  const tx = Math.cos(angle);
  const ty = Math.sin(angle);
  // Try both normals, then move along the edge. Prefer the nearest unobstructed position.
  for (let radius = 0; radius < 560; radius += 6) {
    for (let shift = 0; shift <= radius; shift += 6) {
      for (const side of [-1, 1]) {
        for (const offset of shift ? [shift, -shift] : [0]) {
          const distance = side * (20 + radius - shift);
          const x = midX + tx * offset - ty * distance - w / 2;
          const y = midY + ty * offset + tx * distance - h / 2;
          if (x < 5 || y < 5 || x + w > 995 || y + h > 555) continue;
          if (!occupied.some(b => x < b.x + b.w + 5 && b.x < x + w + 5 &&
            y < b.y + b.h + 5 && b.y < y + h + 5)) return { x, y, w, h };
        }
      }
    }
  }
  return { x: midX - w / 2, y: midY - h / 2, w, h };
}

function renderGlyph(icon: IsoNode['icon'], x: number, y: number, stroke: string): ReactNode {
  if (!icon) return null;
  const p = {
    fill: 'none',
    stroke,
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  let inner: ReactNode;
  switch (icon) {
    case 'brain':
    case 'sparkles':
      inner = (
        <>
          <path d="M7 1.5l1.3 3.4 3.4 1.3-3.4 1.3L7 11l-1.3-3.5L2.3 6.2l3.4-1.3z" {...p} />
          <circle cx="11.5" cy="2.4" r="0.9" fill={stroke} />
        </>
      );
      break;
    case 'terminal':
    case 'code':
      inner = (
        <>
          <rect x="1.5" y="2.2" width="11" height="9.6" rx="1.6" {...p} />
          <path d="M4.2 5.4L6.3 7 4.2 8.6M7.6 8.6h2.4" {...p} />
        </>
      );
      break;
    case 'database':
    case 'layers':
      inner = (
        <>
          <ellipse cx="7" cy="3.6" rx="4.6" ry="1.8" {...p} />
          <path d="M2.4 3.6v6.8c0 1 2.1 1.8 4.6 1.8s4.6-.8 4.6-1.8V3.6" {...p} />
          <path d="M2.4 7c0 1 2.1 1.8 4.6 1.8s4.6-.8 4.6-1.8" {...p} />
        </>
      );
      break;
    case 'shield':
      inner = <path d="M7 1.6L11.8 3.6v3.4c0 2.9-2 4.7-4.8 5.6-2.8-.9-4.8-2.7-4.8-5.6V3.6z" {...p} />;
      break;
    case 'wrench':
    case 'plug':
      inner = (
        <>
          <path d="M9.8 2.4a2.7 2.7 0 0 0-3.3 3.3L2.6 9.6a1.2 1.2 0 1 0 1.7 1.7l3.9-3.9a2.7 2.7 0 0 0 3.3-3.3L9.9 5.7 8.3 4.1z" {...p} />
        </>
      );
      break;
    case 'search':
    case 'eye':
      inner = (
        <>
          <circle cx="6.2" cy="6.2" r="3.7" {...p} />
          <path d="M9 9l3.1 3.1" {...p} />
        </>
      );
      break;
    case 'loop':
      inner = (
        <>
          <path d="M10.8 5.2A4.2 4.2 0 0 0 3.4 4.5" {...p} />
          <path d="M3.2 8.8a4.2 4.2 0 0 0 7.4.7" {...p} />
          <path d="M9.6 2.8l1.4 2.4-2.6.2M4.4 11.2L3 8.8l2.6-.2" {...p} />
        </>
      );
      break;
    case 'user':
      inner = (
        <>
          <circle cx="7" cy="4.4" r="2.3" {...p} />
          <path d="M2.6 12c.5-2.3 2.2-3.5 4.4-3.5s3.9 1.2 4.4 3.5" {...p} />
        </>
      );
      break;
    case 'file':
    case 'edit':
      inner = (
        <>
          <path d="M3.2 1.8h5l2.6 2.6v7.8a1 1 0 0 1-1 1H3.2a1 1 0 0 1-1-1V2.8a1 1 0 0 1 1-1z" {...p} />
          <path d="M8 1.8v2.6h2.6M4.6 7.5h4.8M4.6 9.8h3.2" {...p} />
        </>
      );
      break;
    case 'scale':
      inner = (
        <>
          <path d="M7 2.2v9.6M3.4 11.8h7.2M2.5 4.8h9" {...p} />
          <path d="M3.2 4.8l-1.3 3h2.6zM10.8 4.8l-1.3 3h2.6z" {...p} />
        </>
      );
      break;
    case 'check':
      inner = (
        <>
          <circle cx="7" cy="7" r="5" {...p} />
          <path d="M4.6 7.1l1.7 1.7 3.2-3.4" {...p} />
        </>
      );
      break;
    default:
      inner = (
        <>
          <rect x="2.4" y="2.4" width="9.2" height="9.2" rx="2" {...p} />
          <circle cx="7" cy="7" r="1.6" fill={stroke} />
        </>
      );
  }

  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle
        cx="7"
        cy="7"
        r="10.5"
        fill="var(--stage-frosted)"
        stroke="var(--line-strong)"
        strokeWidth="1"
      />
      {inner}
    </g>
  );
}

function renderMiniChart(chart: IsoMiniChart) {
  const cw = 228;
  const ch = 122;
  const x0 = 752;
  const y0 = 420;
  const px = 28;
  const py = 26;
  const pw = cw - 42;
  const ph = ch - 52;

  const xs = chart.points.map((p) => p[0]);
  const ys = chart.points.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs) || 1;
  const minY = Math.min(0, ...ys);
  const maxY = Math.max(...ys) || 1;

  const mapPt = ([vx, vy]: [number, number]): [number, number] => [
    x0 + px + ((vx - minX) / Math.max(0.001, maxX - minX)) * pw,
    y0 + py + ph - ((vy - minY) / Math.max(0.001, maxY - minY)) * ph,
  ];

  const mapped = chart.points.map(mapPt);
  const poly = mapped.map(([mx, my]) => `${mx.toFixed(1)},${my.toFixed(1)}`).join(' ');
  const stroke = ACCENT_STROKE[chart.tone ?? 'blue'];

  return (
    <g className="stage-node-enter">
      <rect
        x={x0 + 2}
        y={y0 + 3}
        width={cw}
        height={ch}
        rx={9}
        fill="var(--stage-shadow-ambient)"
      />
      <rect
        x={x0}
        y={y0}
        width={cw}
        height={ch}
        rx={9}
        fill="var(--stage-frosted)"
        stroke="var(--edge)"
        strokeWidth={1.3}
      />
      <text x={x0 + 10} y={y0 + 16} fontSize={16.5} fontWeight={800} fill="var(--ink)">
        {chart.title}
      </text>
      <line
        x1={x0 + px}
        y1={y0 + py + ph}
        x2={x0 + px + pw}
        y2={y0 + py + ph}
        stroke="var(--line-strong)"
        strokeWidth={1}
      />
      <line
        x1={x0 + px}
        y1={y0 + py}
        x2={x0 + px}
        y2={y0 + py + ph}
        stroke="var(--line-strong)"
        strokeWidth={1}
      />
      <polyline fill="none" stroke={stroke} strokeWidth={2.2} points={poly} />
      {mapped.map(([mx, my], idx) => (
        <circle
          key={idx}
          cx={mx}
          cy={my}
          r={idx === chart.highlightIndex ? 4.2 : 2.6}
          fill={idx === chart.highlightIndex ? 'var(--rust)' : stroke}
          stroke="var(--sheet)"
          strokeWidth={1.2}
        />
      ))}
      {chart.highlightIndex !== undefined && mapped[chart.highlightIndex] && chart.highlightLabel && (
        <text
          x={Math.min(x0 + cw - 8, mapped[chart.highlightIndex][0] + 6)}
          y={mapped[chart.highlightIndex][1] - 6}
          fontSize={16.5}
          fontWeight={800}
          fill="var(--rust)"
          textAnchor={mapped[chart.highlightIndex][0] > x0 + cw - 70 ? 'end' : 'start'}
        >
          {chart.highlightLabel}
        </text>
      )}
      <text x={x0 + px + pw} y={y0 + ch - 7} fontSize={16.5} fill="var(--muted)" textAnchor="end">
        {chart.xLabel}
      </text>
      <text x={x0 + 8} y={y0 + py + 4} fontSize={16.5} fill="var(--muted)">
        {chart.yLabel}
      </text>
    </g>
  );
}

export function IsoFlowSvg({ scene, isPlaying, reducedMotion }: IsoFlowSvgProps) {
  const uid = useId().replace(/:/g, '_');

  const nodeMap = new Map<string, IsoNode>();
  const boxMap = new Map<string, NodeMetrics>();
  for (const node of scene.nodes) {
    nodeMap.set(node.id, node);
    boxMap.set(node.id, measureNode(node, scene.nodes));
  }

  const edgeKeys = new Set(scene.edges.map((e) => `${e.from}->${e.to}`));
  const resolvedEdges = scene.edges
    .map((edge, idx) => {
      const fromNode = nodeMap.get(edge.from);
      const toNode = nodeMap.get(edge.to);
      if (!fromNode || !toNode) return null;
      const fromBox = boxMap.get(edge.from)!;
      const toBox = boxMap.get(edge.to)!;
      const isBidi = edge.from !== edge.to && edgeKeys.has(`${edge.to}->${edge.from}`);
      const geom = buildEdgePath(fromNode, fromBox, toNode, toBox, edge, isBidi);
      const stroke =
        edge.status === 'error'
          ? 'var(--rose-stroke)'
          : edge.packetColor
            ? ACCENT_STROKE[edge.packetColor]
            : 'var(--edge)';
      return { edge, idx, geom, stroke, dx: toNode.x - fromNode.x, dy: toNode.y - fromNode.y };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const occupied: Box[] = scene.nodes.map(node => {
    const box = boxMap.get(node.id)!;
    const above = node.meter ? (node.badge ? 50 : 32) : node.badge ? 18 : 6;
    return {
      x: node.x - box.w / 2 - 6, y: node.y - box.h / 2 - above,
      w: box.w + 12, h: above + box.h + box.depth + 6,
    };
  });
  for (const { geom } of resolvedEdges) {
    occupied.push({ x: geom.ex - 16, y: geom.ey - 16, w: 32, h: 32 });
  }
  for (const zone of scene.zones ?? []) {
    occupied.push({ x: zone.x + 12, y: zone.y - 14, w: measureTextWidth(zone.label, 16.5) + 28, h: 28 });
  }
  for (const note of scene.callouts ?? []) occupied.push(calloutBox(note.x, note.y, note.text));
  if (scene.miniChart) occupied.push({ x: 752, y: 420, w: 228, h: 122 });

  const labelPills = resolvedEdges.flatMap(({ edge, idx, geom, stroke, dx, dy }) => {
    if (!edge.label) return [];
    const w = measureTextWidth(edge.label, 16.5) + 20;
    const box = labelPosition(geom.midX, geom.midY, dx, dy, w, occupied);
    occupied.push(box);
    return [{ ...box, idx, text: edge.label, stroke }];
  });

  return (
    <svg
      className="stage-svg"
      viewBox="-14 -8 1028 576"
      role="img"
      aria-label={scene.title ?? '架构流图'}
    >
      <defs>
        <pattern
          id={`${uid}-iso-grid`}
          width="36"
          height="20.8"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 18 0 L 36 10.4 L 18 20.8 L 0 10.4 Z"
            fill="none"
            stroke="var(--grid-dot)"
            strokeWidth="0.7"
            opacity="0.55"
          />
        </pattern>
        {(['neutral', 'green', 'blue', 'violet', 'orange', 'rose'] as const).map((tone) => (
          <marker
            key={tone}
            id={`${uid}-arrow-${tone}`}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill={ACCENT_STROKE[tone]} />
          </marker>
        ))}
      </defs>

      {/* Subtle Isometric Grid Layer */}
      <rect x={-14} y={-8} width={1028} height={576} fill={`url(#${uid}-iso-grid)`} />

      {/* 1. Enclosing Zones */}
      {scene.zones?.map((zone, idx) => {
        const tone = zone.tone ?? 'neutral';
        const stroke = tone === 'neutral' ? 'var(--edge)' : ACCENT_STROKE[tone];
        const labelW = measureTextWidth(zone.label, 16.5) + 30;
        return (
          <g key={zone.id ?? idx} className="stage-edge-enter">
            <rect
              x={zone.x}
              y={zone.y}
              width={zone.w}
              height={zone.h}
              rx={14}
              fill={ACCENT_FILL[tone]}
              fillOpacity={tone === 'neutral' ? 0.32 : 0.22}
              stroke={stroke}
              strokeWidth={1.45}
              strokeDasharray={zone.dashed === false ? undefined : '6 4'}
            />
            <rect
              x={zone.x + 12}
              y={zone.y - 14}
              width={labelW}
              height={28}
              rx={12}
              fill="var(--sheet)"
              stroke={stroke}
              strokeWidth={1.25}
            />
            <circle cx={zone.x + 22} cy={zone.y} r={3.2} fill={stroke} />
            <text
              x={zone.x + 30}
              y={zone.y + 5.5}
              fontSize={16.5}
              fontWeight={800}
              fill="var(--ink)"
            >
              {zone.label}
            </text>
          </g>
        );
      })}

      {/* 2. Edges + Animated SMIL Packets */}
      {resolvedEdges.map(({ edge, idx, geom, stroke }) => {
        const pathId = `${uid}-edge-${idx}`;
        const markerTone =
          edge.status === 'error' ? 'rose' : (edge.packetColor ?? 'neutral');
        const dimmed = edge.status === 'dimmed';
        const packetCount = dimmed || reducedMotion ? 0 : (edge.packetCount ?? (edge.status === 'active' ? 2 : 1));
        const speed = edge.packetSpeed ?? 1;
        const dur = Math.max(1.5, Math.min(4.8, geom.length / (115 * speed)));

        return (
          <g
            key={edge.id ?? idx}
            opacity={dimmed ? 0.34 : 1}
            className="stage-edge-enter"
            style={{ animationDelay: `${idx * 35}ms` }}
          >
            <path
              id={pathId}
              d={geom.d}
              fill="none"
              stroke={stroke}
              strokeWidth={edge.status === 'active' ? 2.4 : 1.75}
              strokeDasharray={edge.dashed ? '6 5' : undefined}
              className={edge.dashed && !dimmed ? 'stage-dash-flow' : undefined}
              markerEnd={`url(#${uid}-arrow-${markerTone})`}
            />
            {packetCount > 0 &&
              Array.from({ length: packetCount }).map((_, pIdx) => {
                const begin = -((pIdx / packetCount) * dur);
                return (
                  <g key={pIdx} opacity={isPlaying ? 1 : 0.7}>
                    <circle r={6.5} fill={stroke} fillOpacity={0.22}>
                      <animateMotion
                        dur={`${dur.toFixed(2)}s`}
                        begin={`${begin.toFixed(2)}s`}
                        repeatCount="indefinite"
                      >
                        <mpath href={`#${pathId}`} />
                      </animateMotion>
                    </circle>
                    <circle r={3.2} fill={stroke} stroke="var(--stage-bg)" strokeWidth={1.1}>
                      <animateMotion
                        dur={`${dur.toFixed(2)}s`}
                        begin={`${begin.toFixed(2)}s`}
                        repeatCount="indefinite"
                      >
                        <mpath href={`#${pathId}`} />
                      </animateMotion>
                    </circle>
                  </g>
                );
              })}
          </g>
        );
      })}

      {/* 3. 2.5D Nodes */}
      {scene.nodes.map((node, idx) => {
        const box = boxMap.get(node.id)!;
        const palette = TONE_PALETTE[node.tone];
        const left = node.x - box.w / 2;
        const top = node.y - box.h / 2;
        const textCenterX = box.hasIcon ? left + 36 + (box.w - 44) / 2 : node.x;
        const totalTextH =
          box.labelLines.length * (box.titleFs + 3.5) +
          (box.subLines.length > 0 ? 4 + box.subLines.length * (box.subFs + 2.5) : 0);
        const startTextY = top + (box.h - totalTextH) / 2 + box.titleFs + (node.badge ? 5 : 0);

        return (
          <g
            key={node.id}
            data-node={node.id}
            className="stage-node-enter"
            style={{ animationDelay: `${idx * 45}ms` }}
          >
            <title>{[node.label, node.sublabel].filter(Boolean).join(' · ')}</title>
            {/* Active halo */}
            {node.active && (
              <rect
                x={left - 5}
                y={top - 5}
                width={box.w + 10}
                height={box.h + box.depth + 10}
                rx={box.rx + 4}
                fill="none"
                stroke={palette.stroke}
                strokeWidth={2.2}
                strokeDasharray="6 4"
                className="stage-active-pulse"
              />
            )}

            {/* Ambient drop shadow */}
            <rect
              x={left + 3}
              y={top + box.depth + 4}
              width={box.w}
              height={box.h}
              rx={box.rx}
              fill="var(--stage-shadow-ambient)"
            />

            {/* 2.5D Extrusion Lip */}
            <rect
              x={left}
              y={top + box.depth}
              width={box.w}
              height={box.h}
              rx={box.rx}
              fill={palette.lip}
              stroke="var(--edge)"
              strokeWidth={1.55}
            />

            {/* Main Top Face */}
            <rect
              x={left}
              y={top}
              width={box.w}
              height={box.h}
              rx={box.rx}
              fill={palette.face}
              stroke="var(--edge)"
              strokeWidth={1.65}
            />

            {/* Subtle top bevel highlight */}
            <line
              x1={left + box.rx}
              y1={top + 2}
              x2={left + box.w - box.rx}
              y2={top + 2}
              stroke="var(--stage-highlight-top)"
              strokeWidth={1.6}
              strokeLinecap="round"
            />

            {/* Icon Badge */}
            {box.hasIcon && renderGlyph(node.icon, left + 14, node.y - 7, palette.stroke)}

            {/* Title & Sublabel */}
            {box.labelLines.map((line, lIdx) => (
              <text
                key={lIdx}
                x={textCenterX}
                y={startTextY + lIdx * (box.titleFs + 3.5)}
                textAnchor="middle"
                fontSize={box.titleFs}
                fontWeight={800}
                fill={palette.text}
              >
                {line}
              </text>
            ))}
            {box.subLines.map((line, sIdx) => (
              <text
                key={sIdx}
                x={textCenterX}
                y={
                  startTextY +
                  box.labelLines.length * (box.titleFs + 3.5) +
                  sIdx * (box.subFs + 2.5) +
                  1
                }
                textAnchor="middle"
                fontSize={box.subFs}
                fontWeight={500}
                fill={palette.subtext}
              >
                {line}
              </text>
            ))}

            {/* Corner Badge */}
            {node.badge && (() => {
              const bw = Math.max(40, measureTextWidth(node.badge, 16.5) + 14);
              const bx = left + box.w - bw + 6;
              const by = top - 16;
              return (
                <g transform={`translate(${bx}, ${by})`}>
                  <rect
                    width={bw}
                    height={26}
                    rx={12}
                    fill={palette.badgeBg}
                    stroke="var(--edge)"
                    strokeWidth={1.2}
                  />
                  <text
                    x={bw / 2}
                    y={18}
                    textAnchor="middle"
                    fontSize={16.5}
                    fontWeight={800}
                    fill="var(--ink)"
                  >
                    {node.badge}
                  </text>
                </g>
              );
            })()}

            {/* Floating Meter */}
            {node.meter && (() => {
              const pct = Math.max(0, Math.min(100, node.meter.value));
              const mColor =
                node.meter.status === 'bad'
                  ? 'var(--kpi-bad)'
                  : node.meter.status === 'warn'
                    ? 'var(--kpi-warn)'
                    : 'var(--kpi-good)';
              const barW = 46;
              const pillW = Math.round(barW + measureTextWidth(node.meter.label, 16.5) + 20);
              const mx = Math.max(10, Math.min(990 - pillW, node.x - pillW / 2));
              const my = Math.max(8, top - (node.badge ? 48 : 31));
              return (
                <g transform={`translate(${mx}, ${my})`}>
                  <rect
                    width={pillW}
                    height={26}
                    rx={9.5}
                    fill="var(--sheet)"
                    stroke="var(--edge)"
                    strokeWidth={1.2}
                  />
                  <rect
                    x={7}
                    y={10}
                    width={barW}
                    height={6}
                    rx={3}
                    fill="var(--paper)"
                    stroke="var(--line-strong)"
                    strokeWidth={0.8}
                  />
                  <rect x={7} y={10} width={(barW * pct) / 100} height={6} rx={3} fill={mColor} />
                  <text x={barW + 13} y={18} fontSize={16.5} fontWeight={800} fill="var(--ink)">
                    {node.meter.label}
                  </text>
                </g>
              );
            })()}
          </g>
        );
      })}

      {/* 4. Floating Edge Labels */}
      {labelPills.map((pill) => (
        <g key={pill.idx} data-edge-label={pill.idx}>
          <rect
            x={pill.x}
            y={pill.y}
            width={pill.w}
            height={pill.h}
            rx={9.5}
            fill="var(--stage-frosted)"
            stroke={pill.stroke}
            strokeWidth={1.25}
          />
          <text
            x={pill.x + pill.w / 2}
            y={pill.y + 19.5}
            textAnchor="middle"
            fontSize={16.5}
            fontWeight={800}
            fill="var(--ink)"
          >
            {pill.text}
          </text>
        </g>
      ))}

      {/* 5. Stage Callout Notes */}
      {scene.callouts?.map((c, idx) => {
        const tone = c.tone ?? 'orange';
        const { x: cx, w: cw } = calloutBox(c.x, c.y, c.text);
        return (
          <g key={idx} className="stage-node-enter">
            <rect
              x={cx + 1.5}
              y={c.y + 2}
              width={cw}
              height={30}
              rx={6}
              fill="var(--stage-shadow-ambient)"
            />
            <rect
              x={cx}
              y={c.y}
              width={cw}
              height={30}
              rx={6}
              fill={ACCENT_FILL[tone]}
              stroke="var(--edge)"
              strokeWidth={1.25}
            />
            <text
              x={cx + cw / 2}
              y={c.y + 20.5}
              textAnchor="middle"
              fontSize={16.5}
              fontWeight={800}
              fill="var(--ink)"
            >
              {c.text}
            </text>
          </g>
        );
      })}

      {/* 6. Optional Embedded Mini Chart */}
      {scene.miniChart && renderMiniChart(scene.miniChart)}
    </svg>
  );
}
