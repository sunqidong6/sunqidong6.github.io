import type { ReactNode } from 'react';

function renderCodeSpans(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((segment, index) => {
    if (segment.startsWith('`') && segment.endsWith('`') && segment.length >= 2) {
      return (
        <code key={`${keyPrefix}-c-${index}`} className="inline-code">
          {segment.slice(1, -1)}
        </code>
      );
    }
    return <span key={`${keyPrefix}-t-${index}`}>{segment}</span>;
  });
}

/**
 * Renders lightweight **bold** and inline `code` (including `code` nested inside **bold**)
 * without dangerouslySetInnerHTML.
 */
export function renderRichText(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((segment, index) => {
    if (segment.startsWith('**') && segment.endsWith('**') && segment.length >= 4) {
      return (
        <strong key={`b-${index}`}>{renderCodeSpans(segment.slice(2, -2), `b-${index}`)}</strong>
      );
    }
    return <span key={`s-${index}`}>{renderCodeSpans(segment, `s-${index}`)}</span>;
  });
}
