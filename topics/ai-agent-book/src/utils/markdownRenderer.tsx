import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';

function slugifyHeading(text: string, idx: number): string {
  const clean = text
    .replace(/`[^`]*`/g, (m) => m.slice(1, -1))
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return clean ? `sec-${idx}-${clean.slice(0, 36)}` : `sec-${idx}`;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  // Tokenize inline images, links, bold, inline code
  const pattern = /(!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*)/g;
  const parts = text.split(pattern);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (!part) return null;

    if (part.startsWith('![') && part.includes('](') && part.endsWith(')')) {
      const m = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (m) {
        const src = resolveBookAsset(m[2]);
        return (
          <img
            key={key}
            src={src}
            alt={m[1]}
            className="book-inline-img"
            loading="lazy"
          />
        );
      }
    }

    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        const href = m[2].startsWith('http')
          ? m[2]
          : `https://github.com/bojieli/ai-agent-book/blob/main/book/${m[2].replace(/^\.\//, '')}`;
        return (
          <a key={key} href={href} target="_blank" rel="noreferrer" className="book-link">
            {m[1]}
          </a>
        );
      }
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code key={key} className="inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return <strong key={key}>{renderInline(part.slice(2, -2), `${key}-b`)}</strong>;
    }

    return <span key={key}>{part}</span>;
  });
}

function resolveBookAsset(rawPath: string): string {
  const raw = rawPath.trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  // Chapter Markdown uses paths like "images/revised/fig3-2.svg" (sometimes
  // prefixed with "./"). The app serves book data under "book-data/images/",
  // and the optional "revised/" segment is preserved so the revised artwork is
  // never flattened onto the older root-level originals.
  const withoutImagesPrefix = raw.replace(/^(\.\/)?images\//, '');
  const normalized = withoutImagesPrefix.replace(/^book-data\/images\//, '');
  return `./book-data/images/${normalized}`;
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore
    }
  };

  return (
    <div className="book-code-wrap">
      <div className="book-code-bar">
        <span>{lang || 'code'}</span>
        <button type="button" className="source-action-btn" onClick={onCopy}>
          {copied ? <Check size={11} /> : <Copy size={11} />}
          <span>{copied ? '已复制' : '复制'}</span>
        </button>
      </div>
      <pre className="book-code-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

interface MarkdownArticleProps {
  markdown: string;
}

export function MarkdownArticle({ markdown }: MarkdownArticleProps) {
  const lines = markdown.split(/\r?\n/);
  const nodes: ReactNode[] = [];
  let i = 0;
  let secIdx = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Skip empty lines or pandoc/latex fence markers (:::, \newpage, etc.)
    if (!line.trim() || /^:::+/.test(line.trim()) || /^\\(newpage|clearpage)/.test(line.trim())) {
      i++;
      continue;
    }

    // Fenced code block
    const fence = line.match(/^\s*```(\w*)/);
    if (fence) {
      const lang = fence[1] || '';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // consume closing fence
      nodes.push(<CodeBlock key={`code-${i}`} lang={lang} code={codeLines.join('\n')} />);
      continue;
    }

    // Headings
    const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const text = hMatch[2].replace(/\s*\{[^}]*\}\s*$/, '').trim();
      let id: string | undefined;
      if (level === 2 || level === 3) {
        secIdx++;
        id = slugifyHeading(text, secIdx);
      }
      if (level === 1) {
        nodes.push(
          <h1 key={`h-${i}`} className="book-h1">
            {renderInline(text, `h-${i}`)}
          </h1>,
        );
      } else if (level === 2) {
        nodes.push(
          <h2 key={`h-${i}`} id={id} className="book-h2">
            {renderInline(text, `h-${i}`)}
          </h2>,
        );
      } else if (level === 3) {
        nodes.push(
          <h3 key={`h-${i}`} id={id} className="book-h3">
            {renderInline(text, `h-${i}`)}
          </h3>,
        );
      } else {
        nodes.push(
          <h4 key={`h-${i}`} className="book-h4">
            {renderInline(text, `h-${i}`)}
          </h4>,
        );
      }
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line.trim())) {
      nodes.push(<hr key={`hr-${i}`} className="book-hr" />);
      i++;
      continue;
    }

    // Standalone image figure line
    const imgMatch = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)(?:\{[^}]*\})?$/);
    if (imgMatch) {
      nodes.push(
        <figure key={`fig-${i}`} className="book-figure">
          <div className="book-figure-paper">
            <img src={resolveBookAsset(imgMatch[2])} alt={imgMatch[1]} loading="lazy" />
          </div>
          {imgMatch[1] && <figcaption className="book-figcaption">{imgMatch[1]}</figcaption>}
        </figure>,
      );
      i++;
      continue;
    }

    // GFM Table
    if (
      line.trim().startsWith('|') &&
      i + 1 < lines.length &&
      /^\s*\|[\s:-]+\|/.test(lines[i + 1])
    ) {
      const splitRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      nodes.push(
        <div key={`tbl-${i}`} className="book-table-wrap">
          <table className="cs-table">
            <thead>
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx}>{renderInline(h, `th-${i}-${hIdx}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, rIdx) => (
                <tr key={rIdx}>
                  {r.map((cell, cIdx) => (
                    <td key={cIdx}>{renderInline(cell, `td-${i}-${rIdx}-${cIdx}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      nodes.push(
        <blockquote key={`bq-${i}`} className="book-quote">
          {qLines.map((ql, qIdx) => (
            <p key={qIdx}>{renderInline(ql, `bq-${i}-${qIdx}`)}</p>
          ))}
        </blockquote>,
      );
      continue;
    }

    // Unordered or ordered list
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*+]|\d+\.)\s+/, ''));
        i++;
      }
      const Tag = ordered ? 'ol' : 'ul';
      nodes.push(
        <Tag key={`list-${i}`} className="book-list">
          {items.map((item, lIdx) => (
            <li key={lIdx}>{renderInline(item, `li-${i}-${lIdx}`)}</li>
          ))}
        </Tag>,
      );
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|```|>|\s*([-*+]|\d+\.)\s|\||!\[|:::|\\(newpage|clearpage))/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    nodes.push(
      <p key={`p-${i}`} className="book-p">
        {renderInline(paraLines.join(' '), `p-${i}`)}
      </p>,
    );
  }

  return <article className="book-article">{nodes}</article>;
}
