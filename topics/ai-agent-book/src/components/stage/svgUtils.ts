import type { AccentTone, IsoNodeTone, StageTone } from '../../types/lesson';

export interface PaletteStyle {
  face: string;
  lip: string;
  stroke: string;
  text: string;
  subtext: string;
  badgeBg: string;
}

export const TONE_PALETTE: Record<IsoNodeTone, PaletteStyle> = {
  neutral: {
    face: 'var(--sheet)',
    lip: 'var(--iso-lip-neutral)',
    stroke: 'var(--edge)',
    text: 'var(--ink)',
    subtext: 'var(--muted)',
    badgeBg: 'var(--paper-2)',
  },
  green: {
    face: 'var(--green)',
    lip: 'var(--iso-lip-green)',
    stroke: 'var(--green-stroke)',
    text: 'var(--ink)',
    subtext: 'var(--ink-2)',
    badgeBg: 'var(--mint)',
  },
  violet: {
    face: 'var(--violet)',
    lip: 'var(--iso-lip-violet)',
    stroke: 'var(--violet-stroke)',
    text: 'var(--ink)',
    subtext: 'var(--ink-2)',
    badgeBg: 'var(--sheet)',
  },
  blue: {
    face: 'var(--blue)',
    lip: 'var(--iso-lip-blue)',
    stroke: 'var(--blue-stroke)',
    text: 'var(--ink)',
    subtext: 'var(--ink-2)',
    badgeBg: 'var(--sheet)',
  },
  orange: {
    face: 'var(--orange)',
    lip: 'var(--iso-lip-orange)',
    stroke: 'var(--orange-stroke)',
    text: 'var(--ink)',
    subtext: 'var(--ink-2)',
    badgeBg: 'var(--sheet)',
  },
  rose: {
    face: 'var(--rose)',
    lip: 'var(--iso-lip-rose)',
    stroke: 'var(--rose-stroke)',
    text: 'var(--ink)',
    subtext: 'var(--ink-2)',
    badgeBg: 'var(--sheet)',
  },
  dark: {
    face: 'var(--iso-face-dark)',
    lip: 'var(--iso-lip-dark)',
    stroke: 'var(--edge)',
    text: 'var(--iso-ink-dark)',
    subtext: 'var(--iso-muted-dark)',
    badgeBg: 'var(--green)',
  },
};

export const ACCENT_STROKE: Record<AccentTone | 'neutral', string> = {
  green: 'var(--green-stroke)',
  violet: 'var(--violet-stroke)',
  blue: 'var(--blue-stroke)',
  orange: 'var(--orange-stroke)',
  rose: 'var(--rose-stroke)',
  neutral: 'var(--edge)',
};

export const ACCENT_FILL: Record<StageTone, string> = {
  neutral: 'var(--paper-2)',
  green: 'var(--green)',
  violet: 'var(--violet)',
  blue: 'var(--blue)',
  orange: 'var(--orange)',
  rose: 'var(--rose)',
};

export function measureTextWidth(text: string, fontSize: number): number {
  let units = 0;
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 0x2e80) {
      units += 1.03;
    } else if (ch >= 'A' && ch <= 'Z') {
      units += 0.65;
    } else if (ch === ' ' || ch === '.' || ch === ':' || ch === '/' || ch === '-') {
      units += 0.37;
    } else {
      units += 0.59;
    }
  }
  return units * fontSize;
}

export function truncateText(text: string, maxWidthPx: number, fontSize: number): string {
  if (maxWidthPx <= 8) return '';
  if (measureTextWidth(text, fontSize) <= maxWidthPx) return text;
  let out = '';
  for (const ch of text) {
    if (measureTextWidth(out + ch + '…', fontSize) > maxWidthPx) break;
    out += ch;
  }
  return out ? out.trimEnd() + '…' : '…';
}

export function wrapTextLines(
  text: string,
  maxWidthPx: number,
  fontSize: number,
  maxLines = 2,
): string[] {
  if (measureTextWidth(text, fontSize) <= maxWidthPx) return [text];
  if (maxLines <= 1) return [truncateText(text, maxWidthPx, fontSize)];

  const tokens = text.match(/[A-Za-z0-9_().-]+|\s+|./g) ?? [text];
  const lines: string[] = [];
  let idx = 0;

  while (idx < tokens.length && lines.length < maxLines - 1) {
    let line = '';
    while (idx < tokens.length) {
      const tok = tokens[idx];
      if (!line && /^\s+$/.test(tok)) {
        idx++;
        continue;
      }
      const next = line + tok;
      if (measureTextWidth(next, fontSize) <= maxWidthPx) {
        line = next;
        idx++;
      } else if (!line) {
        let chunk = '';
        let consumed = 0;
        for (const ch of tok) {
          if (measureTextWidth(chunk + ch, fontSize) > maxWidthPx && chunk) break;
          chunk += ch;
          consumed++;
        }
        line = chunk;
        tokens[idx] = tok.slice(consumed);
        break;
      } else {
        break;
      }
    }
    lines.push(line.trimEnd());
  }

  const tail = tokens.slice(idx).join('').trim();
  if (tail) {
    lines.push(truncateText(tail, maxWidthPx, fontSize));
  }
  return lines.slice(0, maxLines);
}
