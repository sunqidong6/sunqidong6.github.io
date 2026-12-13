import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Maximize2, X } from 'lucide-react';
import type { SceneSpec } from '../types/course';
import { StageCanvas } from './svg/StageCanvas';

function NodeList({ scene }: { scene: SceneSpec }) {
  if (scene.kind === 'bars') return (
    <>
      {scene.rows.map(row => (
        <article key={row.id}>
          <strong>{row.label} · {row.totalLabel}</strong>
          <div>{row.sublabel}</div>
          {row.segments.map(seg => <p key={seg.label}>{seg.label} · {seg.value}{scene.unit} {seg.note}</p>)}
        </article>
      ))}
      {scene.callouts.map(c => <article key={c.title}><strong>{c.title} · {c.value}</strong><div>{c.note}</div></article>)}
    </>
  );
  if (scene.kind === 'swimlane') return (
    <>
      {scene.lanes.map(lane => (
        <article key={lane.id}>
          <strong className={`tone-${lane.tone}`}>{lane.title}</strong>
          {scene.blocks.filter(b => b.laneId === lane.id).map(b => (
            <p key={b.id}><small>{scene.columns[b.col]}</small><b>{b.title}</b> {b.subtitle} {b.detail}</p>
          ))}
        </article>
      ))}
    </>
  );
  return (
    <>
      {scene.nodes.map(node => (
        <article key={node.id}>
          <strong className={`tone-${node.tone}`}>{node.title}</strong>
          <div>{node.subtitle}</div>
          {node.detail && <p>{node.detail}</p>}
          {scene.edges.filter(e => e.from === node.id).map(e => (
            <small key={e.id}>{e.label} → {scene.nodes.find(n => n.id === e.to)?.title}</small>
          ))}
        </article>
      ))}
      {scene.kind === 'tree' && (
        <article><b>{scene.terminalTitle}</b><pre>{scene.terminalLines.map(l => l.text).join('\n')}</pre></article>
      )}
    </>
  );
}

export function Diagram(props: ComponentProps<typeof StageCanvas>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 791px)').matches);
  useEffect(() => {
    const media = matchMedia('(max-width: 791px)');
    const update = () => setNarrow(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  if (!narrow) return <StageCanvas {...props} />;
  return (
    <section className="node-list" aria-label="图解节点">
      <button type="button" className="btn-flat" onClick={() => dialog.current?.showModal()}>
        <Maximize2 size={16} /> 全屏看图
      </button>
      <NodeList scene={props.scene} />
      <dialog ref={dialog} className="diagram-dialog" aria-label="全屏图解">
        <button type="button" className="btn-flat" onClick={() => dialog.current?.close()}>
          <X size={16} /> 退出全屏
        </button>
        <StageCanvas {...props} />
      </dialog>
    </section>
  );
}
