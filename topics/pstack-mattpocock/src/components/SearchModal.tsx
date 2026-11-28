import { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Search, X } from 'lucide-react';
import type { CatalogEntry, ChapterSpec } from '../types/course';

interface Props {
  open: boolean;
  chapters: ChapterSpec[];
  catalog: CatalogEntry[];
  onClose: () => void;
  onJumpStep: (slug: string, stepNum: number) => void;
  onJumpCheatsheet: () => void;
}

export function SearchModal({ open, chapters, catalog, onClose, onJumpStep, onJumpCheatsheet }: Props) {
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    const stepMatches: { slug: string; stepNum: number; label: string; sub: string }[] = [];
    for (const ch of chapters) {
      for (const st of ch.steps) {
        const hay = `${ch.title} ${st.title} ${st.summary} ${st.takeaway} ${st.explanation.join(' ')}`.toLowerCase();
        if (!term || hay.includes(term)) {
          stepMatches.push({
            slug: ch.slug,
            stepNum: st.stepNum,
            label: `${ch.number}.${st.stepNum} ${st.title}`,
            sub: st.summary,
          });
        }
      }
    }

    const catMatches = term
      ? catalog
          .filter(
            (c) =>
              c.name.toLowerCase().includes(term) ||
              c.description.toLowerCase().includes(term) ||
              c.bucket.toLowerCase().includes(term)
          )
          .slice(0, 10)
      : [];

    return { stepMatches: stepMatches.slice(0, 8), catMatches };
  }, [q, chapters, catalog]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="全局检索">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
            <Search size={15} color="var(--ink-muted)" />
            <input
              ref={inputRef}
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="搜索课程步骤、技能名、Playbook 或原则关键词..."
              style={{
                border: 'none',
                background: 'transparent',
                width: '100%',
                fontSize: 13,
                outline: 'none',
              }}
            />
          </div>
          <button type="button" className="canvas-mini-btn" onClick={onClose} aria-label="关闭搜索">
            <X size={14} />
          </button>
        </div>

        <div className="modal-body">
          <div className="section-label">
            <span>课程步骤</span>
            <span>{results.stepMatches.length}</span>
          </div>
          {results.stepMatches.map((m) => (
            <button
              key={`${m.slug}-${m.stepNum}`}
              type="button"
              className="search-result-btn"
              onClick={() => {
                onJumpStep(m.slug, m.stepNum);
                onClose();
              }}
            >
              <strong style={{ fontSize: 12.5 }}>{m.label}</strong>
              <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{m.sub}</span>
            </button>
          ))}

          {results.catMatches.length > 0 && (
            <>
              <div className="section-label" style={{ marginTop: 8 }}>
                <span>源码词条（双仓 122 项）</span>
                <button
                  type="button"
                  className="canvas-mini-btn"
                  onClick={() => {
                    onJumpCheatsheet();
                    onClose();
                  }}
                >
                  打开全量速查表
                </button>
              </div>
              {results.catMatches.map((c) => (
                <a
                  key={c.id}
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  className="search-result-btn"
                  style={{ color: 'inherit', textDecoration: 'none' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: 12.5 }}>
                      {c.name} · <span style={{ color: 'var(--ink-muted)', fontWeight: 500 }}>{c.repo}/{c.bucket}</span>
                    </strong>
                    <ExternalLink size={12} color="var(--ink-faint)" />
                  </div>
                  <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{c.description}</span>
                </a>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
