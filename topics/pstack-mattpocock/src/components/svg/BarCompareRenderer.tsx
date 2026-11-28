import type { BarCompareScene } from '../../types/course';
import { estimateTextWidthPx, toneVars, wrapSvgText } from '../../utils/svgText';

interface Props {
  scene: BarCompareScene;
  selectedNodeId: string | null;
  onSelectNode: (id: string, title: string, detail?: string) => void;
}

export function BarCompareRenderer({ scene, selectedNodeId, onSelectNode }: Props) {
  const maxRowTotal = Math.max(
    1,
    ...scene.rows.map((r) => r.segments.reduce((sum, seg) => sum + seg.value, 0))
  );

  const labelColX = 32;
  const barStartX = 246;
  const barMaxW = 602;
  const totalColX = 868;

  const rowCount = scene.rows.length;
  const barAreaTop = 98;
  const barAreaHeight = 290;
  const rowPitch = Math.min(86, barAreaHeight / Math.max(rowCount, 1));
  const barHeight = Math.min(46, Math.max(32, rowPitch - 28));

  // Legend horizontal centering
  const legendItems = scene.legend.map((item) => ({
    ...item,
    w: Math.ceil(estimateTextWidthPx(item.label, 11) + 28),
  }));
  const legendTotalW = legendItems.reduce((sum, i) => sum + i.w, 0) + Math.max(0, legendItems.length - 1) * 14;
  let legendX = Math.max(36, (1000 - legendTotalW) / 2);

  // Callout cards at bottom
  const calloutCount = Math.max(1, scene.callouts.length);
  const calloutGap = 16;
  const calloutW = (928 - calloutGap * (calloutCount - 1)) / calloutCount;
  const calloutY = 412;
  const calloutH = 114;

  return (
    <g>
      {scene.subtitle && (
        <text x="500" y="34" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink-muted)">
          {scene.subtitle}
        </text>
      )}

      {/* Legend */}
      {legendItems.map((item) => {
        const tv = toneVars(item.tone);
        const x = legendX;
        legendX += item.w + 14;
        return (
          <g key={item.label}>
            <rect x={x} y={52} width={14} height={14} rx={3} fill={tv.fill} stroke="var(--edge)" strokeWidth={1.3} />
            <text x={x + 20} y={63} fontSize="11" fontWeight="600" fill="var(--ink)">
              {item.label}
            </text>
          </g>
        );
      })}

      {/* Stacked Bars */}
      {scene.rows.map((row, ri) => {
        const y = barAreaTop + ri * rowPitch;
        const rowTotal = row.segments.reduce((s, seg) => s + seg.value, 0);
        const scaledTotalW = Math.max(24, (rowTotal / maxRowTotal) * barMaxW);

        // Enforce >= 4px min visible width per non-zero segment
        const rawWidths = row.segments.map((seg) =>
          seg.value > 0 ? Math.max(4, (seg.value / Math.max(rowTotal, 1)) * scaledTotalW) : 0
        );
        const widthSum = rawWidths.reduce((a, b) => a + b, 0) || 1;
        const normScale = widthSum > barMaxW ? barMaxW / widthSum : 1;

        let cursorX = barStartX;
        const labelLines = wrapSvgText(row.label, 202, 13, 2);
        const subLines = row.sublabel ? wrapSvgText(row.sublabel, 202, 10.5, 1) : [];

        return (
          <g key={row.id} className="svg-pop" style={{ animationDelay: `${ri * 30}ms` }}>
            {labelLines.map((line, li) => (
              <text
                key={li}
                x={labelColX}
                y={y + barHeight / 2 + (li - (labelLines.length - 1) / 2) * 15 - (subLines.length ? 5 : -4)}
                fontSize="13"
                fontWeight="700"
                fill="var(--ink)"
              >
                {line}
              </text>
            ))}
            {subLines.map((line, si) => (
              <text key={si} x={labelColX} y={y + barHeight / 2 + 16} fontSize="10.5" fill="var(--ink-muted)">
                {line}
              </text>
            ))}

            {/* Track background */}
            <rect
              x={barStartX}
              y={y}
              width={barMaxW}
              height={barHeight}
              rx={6}
              fill="var(--surface-alt)"
              stroke="var(--edge-soft)"
              strokeWidth={1}
            />

            {/* Bar segments */}
            {row.segments.map((seg, si) => {
              const segW = Math.max(seg.value > 0 ? 4 : 0, rawWidths[si] * normScale);
              const sx = cursorX;
              cursorX += segW;
              const tv = toneVars(seg.tone);
              const segId = `${row.id}-${si}`;
              const isSelected = selectedNodeId === segId;
              const textCandidate = `${seg.label} ${seg.value}`;
              const fitsFull = estimateTextWidthPx(textCandidate, 10.5) + 12 <= segW;
              const fitsNum = estimateTextWidthPx(String(seg.value), 10.5) + 8 <= segW;

              return (
                <g
                  key={segId}
                  className="svg-clickable"
                  onClick={() =>
                    onSelectNode(
                      segId,
                      `${row.label} · ${seg.label} (${seg.value} ${scene.unit})`,
                      seg.note || `占比 ${Math.round((seg.value / Math.max(rowTotal, 1)) * 100)}%`
                    )
                  }
                >
                  <rect
                    x={sx + 1}
                    y={y + 4}
                    width={Math.max(4, segW - 2)}
                    height={barHeight}
                    rx={4}
                    fill={tv.lip}
                  />
                  <rect
                    className="svg-node-body"
                    x={sx}
                    y={y}
                    width={segW}
                    height={barHeight}
                    rx={4}
                    fill={tv.fill}
                    stroke={isSelected ? tv.stroke : 'var(--edge)'}
                    strokeWidth={isSelected ? 2.2 : 1.4}
                  />
                  {fitsFull ? (
                    <text
                      x={sx + segW / 2}
                      y={y + barHeight / 2 + 4}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill={tv.ink}
                    >
                      {textCandidate}
                    </text>
                  ) : fitsNum ? (
                    <text
                      x={sx + segW / 2}
                      y={y + barHeight / 2 + 4}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill={tv.ink}
                    >
                      {seg.value}
                    </text>
                  ) : null}
                </g>
              );
            })}

            {/* Right total label */}
            <text x={totalColX} y={y + barHeight / 2 + 4} fontSize="12.5" fontWeight="700" fill="var(--ink)">
              {row.totalLabel}
            </text>
          </g>
        );
      })}

      {/* Bottom Insight Callouts */}
      {scene.callouts.map((c, ci) => {
        const cx = 36 + ci * (calloutW + calloutGap);
        const tv = toneVars(c.tone);
        const noteLines = wrapSvgText(c.note, calloutW - 28, 11, 2);

        return (
          <g key={ci} className="svg-pop" style={{ animationDelay: `${90 + ci * 30}ms` }}>
            <rect
              x={cx + 2}
              y={calloutY + 4}
              width={calloutW}
              height={calloutH}
              rx={8}
              fill={tv.lip}
              stroke="var(--edge)"
              strokeWidth={1.5}
            />
            <rect
              x={cx}
              y={calloutY}
              width={calloutW}
              height={calloutH}
              rx={8}
              fill={tv.fill}
              stroke="var(--edge)"
              strokeWidth={1.6}
            />
            <text x={cx + 14} y={calloutY + 24} fontSize="11" fontWeight="700" fill={tv.ink}>
              {c.title}
            </text>
            <text x={cx + 14} y={calloutY + 52} fontSize="20" fontWeight="700" fill="var(--ink)">
              {c.value}
            </text>
            {noteLines.map((line, li) => (
              <text key={li} x={cx + 14} y={calloutY + 76 + li * 16} fontSize="11" fill="var(--ink-muted)">
                {line}
              </text>
            ))}
          </g>
        );
      })}
    </g>
  );
}
