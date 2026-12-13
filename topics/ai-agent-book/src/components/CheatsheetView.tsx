import { ArrowUpRight, BookOpen } from 'lucide-react';
import type { CheatsheetSection } from '../types/lesson';
import { renderRichText } from '../utils/richText';
import { IsoFlowSvg } from './stage/IsoFlowSvg';
import { SwimlaneSvg } from './stage/SwimlaneSvg';
import { TokenSlicesSvg } from './stage/TokenSlicesSvg';
import { TreeSvg } from './stage/TreeSvg';

interface CheatsheetViewProps {
  sections: CheatsheetSection[];
  onJumpToLesson: (slug: string, stepNumber?: number) => void;
}

export function CheatsheetView({ sections, onJumpToLesson }: CheatsheetViewProps) {
  const scrollToSection = (id: string) => {
    document.getElementById(`cs-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="cheatsheet-shell" aria-label="全书架构速查表">
      <div className="cheatsheet-container">
        <div className="cheatsheet-hero">
          <div className="cheatsheet-hero-top">
            <div>
              <div className="cheatsheet-kicker">
                AI AGENTS IN DEPTH · 10 CHAPTERS MASTER REFERENCE
              </div>
              <h1 className="cheatsheet-h1">《深入理解 AI Agent》一页式架构速查表</h1>
              <p className="cheatsheet-lead">
                汇总原书第 1–10 章的核心公式、Harness 工程、KV Cache 铁律、记忆与混合检索、工具/MCP、Coding Agent 闭环、评估、后训练与多 Agent 协作架构。点击任意“交互精讲”按钮可直接跳入对应动态步骤。
              </p>
            </div>
            <button
              type="button"
              className="cs-jump-btn"
              onClick={() => onJumpToLesson('agent-equation', 1)}
            >
              <BookOpen size={13} />
              <span>从第 1 课开始学习</span>
            </button>
          </div>

          <div className="cheatsheet-anchors">
            {sections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                className="anchor-pill"
                onClick={() => scrollToSection(sec.id)}
              >
                {sec.index} · {sec.title}
              </button>
            ))}
          </div>
        </div>

        {sections.map((sec) => (
          <section key={sec.id} id={`cs-${sec.id}`} className="cs-section">
            <div className="cs-section-head">
              <div>
                <div className={`cs-section-index ch-color--${sec.color}`}>{sec.index}</div>
                <h2 className="cs-section-title">{sec.title}</h2>
                <p className="cs-section-sub">{sec.subtitle}</p>
              </div>
              {sec.links && sec.links.length > 0 && (
                <div className="cs-links-row">
                  {sec.links.map((link, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="cs-jump-btn"
                      onClick={() => onJumpToLesson(link.lessonSlug, link.stepNumber ?? 1)}
                    >
                      <span>{link.label}</span>
                      <ArrowUpRight size={12} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {sec.scene && (
              <div className="cs-stage-frame">
                {sec.scene.kind === 'iso-flow' && <IsoFlowSvg scene={sec.scene} isPlaying />}
                {sec.scene.kind === 'token-slices' && <TokenSlicesSvg scene={sec.scene} isPlaying />}
                {sec.scene.kind === 'swimlane' && <SwimlaneSvg scene={sec.scene} isPlaying />}
                {sec.scene.kind === 'tree' && <TreeSvg scene={sec.scene} isPlaying />}
              </div>
            )}

            {sec.cards && sec.cards.length > 0 && (
              <div className="cs-cards-grid">
                {sec.cards.map((card, idx) => (
                  <div
                    key={idx}
                    className={`cs-card ${card.tone && card.tone !== 'neutral' ? `cs-card--${card.tone}` : ''}`}
                  >
                    <div className="cs-card-head">
                      <span className="cs-card-title">{card.title}</span>
                      {card.badge && <span className="cs-card-badge">{card.badge}</span>}
                    </div>
                    <ul className="cs-card-list">
                      {card.points.map((pt, pIdx) => (
                        <li key={pIdx}>{renderRichText(pt)}</li>
                      ))}
                    </ul>
                    {card.link && (
                      <div>
                        <button
                          type="button"
                          className="cs-jump-btn"
                          onClick={() =>
                            onJumpToLesson(card.link!.lessonSlug, card.link!.stepNumber ?? 1)
                          }
                        >
                          <span>{card.link.label}</span>
                          <ArrowUpRight size={11} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {sec.table && (
              <div className="cs-table-wrap">
                <table className="cs-table">
                  <thead>
                    <tr>
                      {sec.table.headers.map((h, idx) => (
                        <th key={idx}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sec.table.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx}>{renderRichText(cell)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
