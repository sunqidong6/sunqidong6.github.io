import { useId } from 'react';
import type { TokenMiniChart, TokenSegmentTone, TokenSlicesScene, TokenTrack } from '../../types/lesson';
import { ACCENT_FILL, ACCENT_STROKE, truncateText } from './svgUtils';

interface TokenSlicesSvgProps {
  scene: TokenSlicesScene;
  isPlaying: boolean;
  reducedMotion?: boolean;
}

const SEG_FILL: Record<TokenSegmentTone, string> = {
  neutral: 'var(--sheet)',
  green: 'var(--green)',
  violet: 'var(--violet)',
  blue: 'var(--blue)',
  orange: 'var(--orange)',
  rose: 'var(--rose)',
  muted: 'var(--paper)',
};

const SEG_STROKE: Record<TokenSegmentTone, string> = {
  neutral: 'var(--edge)',
  green: 'var(--green-stroke)',
  violet: 'var(--violet-stroke)',
  blue: 'var(--blue-stroke)',
  orange: 'var(--orange-stroke)',
  rose: 'var(--rose-stroke)',
  muted: 'var(--line-strong)',
};

function formatTok(n: number): string {
  if (n >= 1000) {
    const k = n / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return `${Math.round(n)}`;
}

function renderMiniChart(chart: TokenMiniChart, yTop: number) {
  const x0 = 46;
  const w = 908;
  const h = 152;
  const px = 48;
  const py = 46;
  const pw = w - 310;
  const ph = h - 72;

  const allPts = chart.series.flatMap((s) => s.points);
  const minX = Math.min(...allPts.map((p) => p[0]));
  const maxX = Math.max(...allPts.map((p) => p[0])) || 1;
  const minY = Math.min(0, ...allPts.map((p) => p[1]));
  const maxY = Math.max(...allPts.map((p) => p[1])) || 1;

  const mapPt = ([vx, vy]: [number, number]): [number, number] => [
    x0 + px + ((vx - minX) / Math.max(0.001, maxX - minX)) * pw,
    yTop + py + ph - ((vy - minY) / Math.max(0.001, maxY - minY)) * ph,
  ];

  return (
    <g className="stage-node-enter">
      <rect
        x={x0 + 2}
        y={yTop + 3}
        width={w}
        height={h}
        rx={11}
        fill="var(--stage-shadow-ambient)"
      />
      <rect
        x={x0}
        y={yTop}
        width={w}
        height={h}
        rx={11}
        fill="var(--sheet)"
        stroke="var(--edge)"
        strokeWidth={1.45}
      />
      <text x={x0 + 14} y={yTop + 19} fontSize={16.5} fontWeight={800} fill="var(--ink)">
        {chart.title}
      </text>

      {[0, 0.5, 1].map((frac) => {
        const gy = yTop + py + ph * (1 - frac);
        const val = Math.round(minY + (maxY - minY) * frac);
        return (
          <g key={frac}>
            <line
              x1={x0 + px}
              y1={gy}
              x2={x0 + px + pw}
              y2={gy}
              stroke="var(--line)"
              strokeDasharray={frac === 0 ? undefined : '4 4'}
            />
            <text x={x0 + px - 8} y={gy + 3.5} textAnchor="end" fontSize={16.5} fill="var(--muted)">
              {val}
            </text>
          </g>
        );
      })}

      {chart.highlightX !== undefined && (() => {
        const hx = mapPt([chart.highlightX, minY])[0];
        return (
          <g>
            <line
              x1={hx}
              y1={yTop + py}
              x2={hx}
              y2={yTop + py + ph}
              stroke="var(--rust)"
              strokeWidth={1.4}
              strokeDasharray="4 3"
            />
            {chart.highlightNote && (
              <text x={hx + 5} y={yTop + py + 11} fontSize={16.5} fontWeight={800} fill="var(--rust)">
                {chart.highlightNote}
              </text>
            )}
          </g>
        );
      })()}

      {chart.series.map((s, sIdx) => {
        const pts = s.points.map(mapPt);
        const stroke = ACCENT_STROKE[s.tone];
        return (
          <g key={sIdx}>
            <polyline
              fill="none"
              stroke={stroke}
              strokeWidth={2.4}
              points={pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}
            />
            {pts.map(([mx, my], pIdx) => (
              <circle
                key={pIdx}
                cx={mx}
                cy={my}
                r={3.2}
                fill={stroke}
                stroke="var(--sheet)"
                strokeWidth={1.2}
              />
            ))}
            {/* Legend on right */}
            <g transform={`translate(${x0 + px + pw + 18}, ${yTop + py + 12 + sIdx * 24})`}>
              <rect width={12} height={12} rx={3} fill={ACCENT_FILL[s.tone]} stroke={stroke} strokeWidth={1.4} />
              <text x={18} y={9.5} fontSize={16.5} fontWeight={700} fill="var(--ink)">
                {s.label}
              </text>
            </g>
          </g>
        );
      })}

      <text x={x0 + px + pw} y={yTop + h - 8} textAnchor="end" fontSize={16.5} fill="var(--muted)">
        {chart.xLabel}
      </text>
      <text x={x0 + w - 14} textAnchor="end" y={yTop + 19} fontSize={16.5} fill="var(--muted)">
        {chart.yLabel}
      </text>
    </g>
  );
}

function renderTrack(
  track: TokenTrack,
  barY: number,
  barH: number,
  uid: string,
  idx: number,
) {
  const barX = 46;
  const barW = 908;
  const clipId = `${uid}-clip-${idx}`;
  const sumSeg = track.segments.reduce((acc, s) => acc + Math.max(0, s.tokens), 0);
  const denom = Math.max(track.totalBudget, sumSeg, 1);

  let cursor = barX;
  const placed = track.segments.map((seg) => {
    const rawW = (Math.max(0, seg.tokens) / denom) * barW;
    const remain = Math.max(0, barX + barW - cursor);
    const minW = seg.tokens > 0 ? Math.min(8, remain) : 0;
    const w = Math.max(minW, Math.min(rawW, remain));
    const item = { seg, x: cursor, w };
    cursor += w;
    return item;
  });

  const usedPct = Math.round((track.usedTokens / Math.max(1, track.totalBudget)) * 100);
  const isMeasuredTotal = track.totalIsInput;
  const pctColor = isMeasuredTotal ? 'var(--ink)'
    : usedPct >= 85 ? 'var(--kpi-bad)' : usedPct >= 60 ? 'var(--kpi-warn)' : 'var(--kpi-good)';
  const hasTopMarker = Boolean(track.cacheHitEnd || track.cutPointPos);
  const headerY = hasTopMarker ? barY - 44 : barY - 16;

  const cacheW = track.cacheHitEnd
    ? Math.min(barW, (track.cacheHitEnd / denom) * barW)
    : 0;
  const cutX = track.cutPointPos
    ? barX + Math.min(barW, (track.cutPointPos / denom) * barW)
    : 0;
  const reserveW = track.reserveTokens
    ? Math.min(barW, (track.reserveTokens / denom) * barW)
    : 0;

  return (
    <g key={track.id} className="stage-bar-enter" style={{ animationDelay: `${idx * 75}ms` }}>
      {/* Track header */}
      <text x={barX} y={headerY - 23} fontSize={18} fontWeight={800} fill="var(--ink)">
        {track.title}
      </text>
      {track.subtitle && (
        <text
          x={barX}
          y={headerY}
          fontSize={16.5}
          fill="var(--muted)"
        >
          {track.subtitle}
        </text>
      )}
      <text x={barX + barW} y={headerY - 23} textAnchor="end" fontSize={16.5} fontWeight={800} fill={pctColor}>
        {isMeasuredTotal
          ? `合计 ${track.usedTokens} tok`
          : `${formatTok(track.usedTokens)} / ${formatTok(track.totalBudget)} tok (${usedPct}%)`}
      </text>

      {/* Cache Hit Top Bracket */}
      {cacheW > 10 && (
        <g>
          <path
            d={`M ${barX} ${barY - 6} L ${barX} ${barY - 15} L ${barX + cacheW} ${barY - 15} L ${barX + cacheW} ${barY - 6}`}
            fill="none"
            stroke="var(--green-stroke)"
            strokeWidth={1.6}
          />
          <text
            x={Math.max(barX + 132, barX + cacheW / 2)}
            y={barY - 19}
            textAnchor="middle"
            fontSize={16.5}
            fontWeight={800}
            fill="var(--green-stroke)"
          >
            KV Cache 命中前缀 ({formatTok(track.cacheHitEnd!)})
          </text>
        </g>
      )}

      {/* Track Container Shadow + Background */}
      <rect
        x={barX + 2}
        y={barY + 3.5}
        width={barW}
        height={barH}
        rx={10}
        fill="var(--stage-shadow-ambient)"
      />
      <rect
        x={barX}
        y={barY}
        width={barW}
        height={barH}
        rx={10}
        fill="var(--paper)"
        stroke="var(--edge)"
        strokeWidth={1.6}
      />

      <clipPath id={clipId}>
        <rect x={barX + 1} y={barY + 1} width={barW - 2} height={barH - 2} rx={9} />
      </clipPath>

      {/* Reserve Zone on Right */}
      {reserveW > 4 && (
        <g clipPath={`url(#${clipId})`}>
          <rect
            x={barX + barW - reserveW}
            y={barY}
            width={reserveW}
            height={barH}
            fill={`url(#${uid}-reserve-pat)`}
          />
          <line
            x1={barX + barW - reserveW}
            y1={barY}
            x2={barX + barW - reserveW}
            y2={barY + barH}
            stroke="var(--orange-stroke)"
            strokeDasharray="4 3"
            strokeWidth={1.4}
          />
          <text
            x={barX + barW - reserveW / 2}
            y={barY + barH / 2 + 3.5}
            textAnchor="middle"
            fontSize={16.5}
            fontWeight={700}
            fill="var(--orange-stroke)"
          >
            输出预留 ({formatTok(track.reserveTokens!)})
          </text>
        </g>
      )}

      {/* Token Segments */}
      <g clipPath={`url(#${clipId})`}>
        {placed.map(({ seg, x, w }) => {
          const fill = SEG_FILL[seg.tone];
          const stroke = SEG_STROKE[seg.tone];
          const label = w > 54 ? truncateText(seg.label, w - 10, 16.5) : '';
          const tokStr = w > 72 ? `${formatTok(seg.tokens)}` : '';
          return (
            <g key={seg.id}>
              <rect
                x={x}
                y={barY}
                width={w}
                height={barH}
                fill={fill}
                stroke={stroke}
                strokeWidth={1.2}
                opacity={seg.dropped ? 0.45 : 1}
              />
              {seg.cached && (
                <rect
                  x={x}
                  y={barY}
                  width={w}
                  height={barH}
                  fill={`url(#${uid}-cache-pat)`}
                  className="stage-running-stripe"
                />
              )}
              {(seg.invalidated || seg.dropped) && (
                <rect x={x} y={barY} width={w} height={barH} fill={`url(#${uid}-drop-pat)`} />
              )}
              {label && (
                <text
                  x={x + w / 2}
                  y={tokStr ? barY + barH / 2 - 2 : barY + barH / 2 + 3.5}
                  textAnchor="middle"
                  fontSize={16.5}
                  fontWeight={800}
                  fill="var(--ink)"
                  textDecoration={seg.dropped ? 'line-through' : undefined}
                >
                  {label}
                </text>
              )}
              {tokStr && (
                <text
                  x={x + w / 2}
                  y={barY + barH / 2 + 18}
                  textAnchor="middle"
                  fontSize={16.5}
                  fontWeight={700}
                  fill="var(--ink-2)"
                >
                  {tokStr}
                </text>
              )}
            </g>
          );
        })}
      </g>

      {/* Cut Point Vertical Marker */}
      {cutX > barX && (
        <g>
          <line
            x1={cutX}
            y1={barY - 12}
            x2={cutX}
            y2={barY + barH + 10}
            stroke="var(--rust)"
            strokeWidth={2.2}
            strokeDasharray="5 3"
          />
          <circle cx={cutX} cy={barY - 12} r={4} fill="var(--rust)" />
          {track.cutPointLabel && (
            <text
              x={Math.min(barX + barW - 10, cutX + 8)}
              y={barY - 16}
              fontSize={16.5}
              fontWeight={800}
              fill="var(--rust)"
            >
              {track.cutPointLabel}
            </text>
          )}
        </g>
      )}
    </g>
  );
}

export function TokenSlicesSvg({ scene }: TokenSlicesSvgProps) {
  const uid = useId().replace(/:/g, '_');
  const trackCount = scene.tracks.length;
  const hasChart = Boolean(scene.miniChart);
  const hasBadges = Boolean(scene.calloutBadges?.length);

  const availTop = 44;
  const availBottom = hasChart ? 372 : hasBadges ? 468 : 520;
  const slotH = (availBottom - availTop) / Math.max(1, trackCount);
  const barH = Math.min(64, Math.max(46, slotH - 52));

  return (
    <svg
      className="stage-svg"
      viewBox="0 0 1000 560"
      role="img"
      aria-label={scene.title ?? '上下文与 Token 切片对比'}
    >
      <defs>
        <pattern
          id={`${uid}-cache-pat`}
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(35)"
        >
          <rect width="6" height="16" fill="var(--stage-cache-stripe)" />
        </pattern>
        <pattern
          id={`${uid}-reserve-pat`}
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-45)"
        >
          <rect width="4" height="12" fill="var(--stage-reserve-hatch)" />
        </pattern>
        <pattern
          id={`${uid}-drop-pat`}
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="10" stroke="var(--stage-dropped-hatch)" strokeWidth="4" />
        </pattern>
      </defs>

      {scene.tracks.map((track, idx) => {
        const barY = Math.round(availTop + idx * slotH + (slotH - barH) * 0.62);
        return renderTrack(track, barY, barH, uid, idx);
      })}

      {/* Bottom Summary Callout Badges */}
      {hasBadges && (() => {
        const badges = scene.calloutBadges!;
        const yPos = hasChart ? 336 : 482;
        const gap = 14;
        const totalW = 908;
        const cardW = (totalW - gap * (badges.length - 1)) / badges.length;
        return (
          <g className="stage-node-enter">
            {badges.map((b, idx) => {
              const bx = 46 + idx * (cardW + gap);
              return (
                <g key={idx}>
                  <rect
                    x={bx + 2}
                    y={yPos + 2.5}
                    width={cardW}
                    height={54}
                    rx={9}
                    fill="var(--stage-shadow-ambient)"
                  />
                  <rect
                    x={bx}
                    y={yPos}
                    width={cardW}
                    height={54}
                    rx={9}
                    fill={ACCENT_FILL[b.tone]}
                    stroke="var(--edge)"
                    strokeWidth={1.5}
                  />
                  <rect
                    x={bx}
                    y={yPos}
                    width={7}
                    height={54}
                    rx={3}
                    fill={ACCENT_STROKE[b.tone]}
                  />
                  <text x={bx + 18} y={yPos + 21} fontSize={16.5} fontWeight={700} fill="var(--ink-2)">
                    {b.label}
                  </text>
                  <text x={bx + 18} y={yPos + 42} fontSize={16.5} fontWeight={900} fill="var(--ink)">
                    {b.value}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })()}

      {scene.miniChart && renderMiniChart(scene.miniChart, 396)}
    </svg>
  );
}
