/**
 * Lightweight CJK + ASCII monospace width estimation and safe SVG line wrapping.
 * CJK/full-width chars are estimated at ~2.05x half-width glyph width, with a 10% safety margin.
 */

const FULLWIDTH_RE = /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF\u3000-\u303F]/;

export function estimateGlyphUnits(ch: string): number {
  if (FULLWIDTH_RE.test(ch)) return 2.05;
  if (ch === ' ') return 0.95;
  if (/[A-ZMW@]/.test(ch)) return 1.08;
  return 1.0;
}

export function estimateTextWidthPx(text: string, fontSize: number): number {
  const unitPx = fontSize * 0.62;
  let units = 0;
  for (const ch of text) {
    units += estimateGlyphUnits(ch);
  }
  return units * unitPx;
}

export function wrapSvgText(
  text: string,
  maxWidthPx: number,
  fontSize: number,
  maxLines = 3
): string[] {
  const safeWidth = Math.max(24, maxWidthPx * 0.9);
  const unitPx = fontSize * 0.62;
  const maxUnits = safeWidth / unitPx;

  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    let current = '';
    let currentUnits = 0;

    // Split keeping spaces and CJK chars breakable while keeping ASCII words together when possible
    const tokens = para.match(/[A-Za-z0-9_./:-]+|\s+|./gu) || [];
    for (const token of tokens) {
      let tokenUnits = 0;
      for (const ch of token) tokenUnits += estimateGlyphUnits(ch);

      if (current && currentUnits + tokenUnits > maxUnits) {
        lines.push(current.trimEnd());
        current = token.trimStart();
        currentUnits = 0;
        for (const ch of current) currentUnits += estimateGlyphUnits(ch);
      } else if (!current && tokenUnits > maxUnits) {
        // Hard-break an overly long identifier
        let part = '';
        let partUnits = 0;
        for (const ch of token) {
          const u = estimateGlyphUnits(ch);
          if (part && partUnits + u > maxUnits) {
            lines.push(part);
            part = ch;
            partUnits = u;
          } else {
            part += ch;
            partUnits += u;
          }
        }
        current = part;
        currentUnits = partUnits;
      } else {
        current += token;
        currentUnits += tokenUnits;
      }
    }

    if (current.trim().length > 0) {
      lines.push(current.trimEnd());
    }
  }

  if (lines.length <= maxLines) {
    return lines;
  }

  const trimmed = lines.slice(0, maxLines);
  const last = trimmed[maxLines - 1];
  trimmed[maxLines - 1] = last.length > 2 ? `${last.slice(0, -1)}…` : `${last}…`;
  return trimmed;
}

export function toneVars(tone: 'green' | 'purple' | 'blue' | 'orange' | 'gray') {
  return {
    fill: `var(--tint-${tone})`,
    ink: `var(--ink-${tone})`,
    stroke: `var(--stroke-${tone})`,
    lip: `var(--iso-lip-${tone})`,
  };
}
