import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { matchesAsset } from '../data/assetLessons';
import { EXCERPTS } from '../data/course';
import type { CatalogEntry, ChapterSpec } from '../types/course';

interface Props {
  open: boolean;
  chapters: ChapterSpec[];
  catalog: CatalogEntry[];
  onClose: () => void;
  onJumpStep: (slug: string, stepNum: number) => void;
  onJumpCheatsheet: (query: string, asset?: string) => void;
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
        const paths = st.excerptIds.map(id => EXCERPTS[id]?.relPath).join(' ');
        const hay = `${ch.title} ${st.shortTitle} ${st.title} ${paths} ${st.summary} ${st.takeaway} ${st.explanation.join(' ')}`.toLowerCase();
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
          .filter(c => matchesAsset(c, term))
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
              placeholder="搜索课程、文件路径或技能…"
              style={{
                border: 'none',
                background: 'transparent',
                width: '100%',
                fontSize: 16,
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
              <strong style={{ fontSize: 14 }}>{m.label}</strong>
              <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>{m.sub}</span>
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
                    onJumpCheatsheet(q.trim());
                    onClose();
                  }}
                >
                  打开全量速查表
                </button>
              </div>
              {results.catMatches.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => { onJumpCheatsheet(q.trim(), c.id); onClose(); }}
                  className="search-result-btn"
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: 14 }}>
                      {c.name} · <span style={{ color: 'var(--ink-muted)', fontWeight: 500 }}>{c.repo}/{c.bucket}</span>
                    </strong>
                    <ArrowRight size={12} color="var(--ink-faint)" />
                  </div>
                  <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>{c.relPath}</span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
