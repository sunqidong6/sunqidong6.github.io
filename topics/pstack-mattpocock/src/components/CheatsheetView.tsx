import { useMemo, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { RichText } from './RichText';
import { lessonForAsset, matchesAsset } from '../data/assetLessons';
import type { CatalogEntry } from '../types/course';

interface Props {
  catalog: CatalogEntry[];
  commits: { mattpocock: string; pstack: string };
  returnLabel: string;
  initialQuery: string;
  asset?: string;
  onBackToLearn: () => void;
}

type RepoFilter = 'all' | 'pstack' | 'mattpocock' | 'core';
type KindFilter = 'all' | 'skill' | 'principle' | 'playbook' | 'router' | 'agent';

const KIND_LABELS: Record<CatalogEntry['kind'], { label: string; tone: string }> = {
  router: { label: '总控路由', tone: 'tone-purple' },
  skill: { label: '技能', tone: 'tone-blue' },
  principle: { label: '原则', tone: 'tone-purple' },
  playbook: { label: 'Playbook', tone: 'tone-orange' },
  agent: { label: '子 Agent', tone: 'tone-green' },
};

const INVOCATION_LABELS: Record<CatalogEntry['invocation'], string> = {
  'user-only': '仅用户调用',
  'model+user': '模型/用户共用',
  'routed-by-mode': 'poteto-mode 路由',
  'subagent-type': 'subagent_type',
};

export function CheatsheetView({ catalog, commits, returnLabel, initialQuery, asset, onBackToLearn }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [repo, setRepo] = useState<RepoFilter>('all');
  const [kind, setKind] = useState<KindFilter>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((item) => {
      if (repo === 'pstack' && item.repo !== 'pstack') return false;
      if (repo === 'mattpocock' && item.repo !== 'mattpocock') return false;
      if (repo === 'core' && !item.recommendedCore) return false;
      if (kind !== 'all' && item.kind !== kind) return false;
      return matchesAsset(item, q);
    }).sort((a, b) => Number(b.id === asset) - Number(a.id === asset));
  }, [catalog, query, repo, kind, asset]);

  return (
    <main className="cheatsheet-page">
      <div className="cheatsheet-inner">
        <div className="stage-header">
          <div className="stage-title-wrap">
            <div className="stage-kicker">
              仓库源码索引 · pstack@{commits.pstack} × mattpocock/skills@{commits.mattpocock}
            </div>
            <h1 className="stage-title">双仓 122 项技能、Playbook 与原子原则速查表</h1>
          </div>
          <button type="button" className="btn-flat" onClick={onBackToLearn}>
            <ArrowLeft size={14} />
            <span>返回当前课程步骤 · {returnLabel}</span>
          </button>
        </div>

        <div className="cheatsheet-filters">
          <input
            type="search"
            className="search-input"
            placeholder="按名称、路径或英文描述检索（如 arena / grill / principle / worktree）"
            value={query}
            onChange={(e) => {
              const value = e.target.value;
              setQuery(value);
              const params = new URLSearchParams();
              if (value) params.set('q', value);
              history.replaceState(null, '', '#/cheatsheet' + (value ? '?' + params : ''));
            }}
          />
          {([
            ['all', `全部 (${catalog.length})`],
            ['pstack', `pstack (${catalog.filter((c) => c.repo === 'pstack').length})`],
            ['mattpocock', `mattpocock (${catalog.filter((c) => c.repo === 'mattpocock').length})`],
            ['core', `推荐基线 (${catalog.filter((c) => c.recommendedCore).length})`],
          ] as [RepoFilter, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`filter-chip ${repo === id ? 'filter-chip--active' : ''}`}
              onClick={() => setRepo(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="cheatsheet-filters">
          {([
            ['all', '全类型'],
            ['skill', '工作流技能'],
            ['playbook', 'Playbooks (22)'],
            ['principle', '24 条原子原则'],
            ['router', '总控门面'],
            ['agent', 'Subagents'],
          ] as [KindFilter, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`filter-chip ${kind === id ? 'filter-chip--active' : ''}`}
              onClick={() => setKind(id)}
            >
              {label}
            </button>
          ))}
          <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--ink-muted)' }}>
            命中 {filtered.length} 项
          </span>
        </div>

        <div className="catalog-grid">
          {filtered.map((item) => {
            const lesson = lessonForAsset(item);
            const kMeta = KIND_LABELS[item.kind];
            return (
              <article key={item.id} className="catalog-card" data-selected={asset === item.id}>
                <div className="catalog-card-top">
                  <span className="catalog-name">{item.name}</span>
                  <div className="catalog-badges">
                    <span className={`mini-tag ${item.repo === 'pstack' ? 'tone-orange' : 'tone-green'}`}>
                      {item.repo}
                    </span>
                    <span className={`mini-tag ${kMeta.tone}`}>{kMeta.label}</span>
                    {item.recommendedCore && <span className="mini-tag tone-green">推荐基线</span>}
                  </div>
                </div>
                <p className="catalog-desc"><RichText text={item.description || item.relPath} /></p>
                <code className="asset-path">{item.relPath}</code>
                <a className="lesson-link" href={lesson.href}>{lesson.label} →</a>
                <div className="catalog-foot">
                  <span>
                    {item.bucket} · {INVOCATION_LABELS[item.invocation]} · {item.lines} 行
                  </span>
                  <a href={item.url} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <span>源码</span>
                    <ExternalLink size={11} />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
