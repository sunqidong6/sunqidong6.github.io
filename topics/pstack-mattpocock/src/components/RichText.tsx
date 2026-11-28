import { Fragment } from 'react';

interface Props {
  text: string;
}

function renderCodeSpans(segment: string, keyPrefix: string) {
  const parts = segment.split(/(`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith('`') && p.endsWith('`') && p.length > 2) {
      return (
        <code key={`${keyPrefix}-${i}`} className="inline-code">
          {p.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={`${keyPrefix}-${i}`}>{p}</Fragment>;
  });
}

export function RichText({ text }: Props) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return <strong key={i}>{renderCodeSpans(part.slice(2, -2), `b-${i}`)}</strong>;
        }
        return <Fragment key={i}>{renderCodeSpans(part, `t-${i}`)}</Fragment>;
      })}
    </>
  );
}
