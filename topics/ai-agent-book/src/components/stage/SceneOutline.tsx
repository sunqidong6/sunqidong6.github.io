import type { StageScene } from '../../types/lesson';

export function SceneOutline({ scene }: { scene: StageScene }) {
  // For a numbered trace, keep the execution order across lanes on narrow screens.
  if (scene.kind === 'swimlane' && scene.bars.every(bar => bar.orderBadge)) {
    return (
      <ol className="scene-outline" aria-label="按时间排列的执行步骤">
        {scene.bars.map(bar => (
          <li key={bar.id}>
            <strong>{bar.orderBadge} · {scene.lanes.find(lane => lane.id === bar.laneId)?.label}</strong>
            <span className="node-description">{bar.label} {bar.sublabel}</span>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <ol className="scene-outline" aria-label="图解节点与关系">
      {(scene.kind === 'iso-flow' || scene.kind === 'tree') && scene.nodes.map(node => (
        <li key={node.id}>
          <strong>{node.label}</strong>
          {node.badge && <span className="node-badge">{node.badge}</span>}
          {node.sublabel && <span className="node-description">{node.sublabel}</span>}
          {scene.kind === 'tree' && scene.nodes.filter(child => child.parentId === node.id).map(child => (
            <div className="node-relation" key={child.id}>→ {child.label}</div>
          ))}
          {scene.edges?.filter(edge => edge.from === node.id).map((edge, idx) => (
            <div className="node-relation" key={idx}>
              {edge.label} → {scene.nodes.find(target => target.id === edge.to)?.label}
            </div>
          ))}
        </li>
      ))}
      {scene.kind === 'iso-flow' && scene.callouts?.map((note, i) => <li key={i}>{note.text}</li>)}
      {scene.kind === 'tree' && scene.terminal && (
        <li><strong>{scene.terminal.title}</strong>{scene.terminal.lines.map(line => <div key={line.id}>{line.text}</div>)}</li>
      )}
      {scene.kind === 'swimlane' && scene.lanes.map(lane => (
        <li key={lane.id}>
          <strong>{lane.label}</strong>
          {scene.bars.filter(bar => bar.laneId === lane.id).map(bar => (
            <div key={bar.id}>{bar.orderBadge} {bar.label} {bar.sublabel}</div>
          ))}
          {scene.connectors?.filter(c => c.fromLaneId === lane.id).map((c, i) => (
            <div className="node-relation" key={i}>
              {c.label} → {scene.lanes.find(l => l.id === c.toLaneId)?.label}
            </div>
          ))}
        </li>
      ))}
      {scene.kind === 'token-slices' && scene.tracks.map(track => (
        <li key={track.id}>
          <strong>{track.title}</strong>
          <div>{track.subtitle}</div>
          {track.segments.map(s => <div className="node-relation" key={s.id}>{s.label} · {s.tokens}</div>)}
        </li>
      ))}
    </ol>
  );
}
