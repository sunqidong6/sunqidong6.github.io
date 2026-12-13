import type { StageScene } from '../../types/lesson';

export function SceneOutline({ scene }: { scene: StageScene }) {
  const items = (() => {
    switch (scene.kind) {
      case 'iso-flow':
      case 'tree':
        return scene.nodes.map(node => [node.label, node.sublabel, node.badge]);
      case 'swimlane':
        return scene.bars.map(bar => [scene.lanes.find(l => l.id === bar.laneId)?.label, bar.label, bar.sublabel]);
      case 'token-slices':
        return scene.tracks.map(track => [
          track.title, track.subtitle,
          track.segments.map(s => s.label + ' · ' + s.tokens).join(' / '),
        ]);
    }
  })();
  return (
    <ol className="scene-outline">
      {items.map(([title, ...info], index) => (
        <li key={index}><strong>{title}</strong> {info.filter(Boolean).join(' · ')}</li>
      ))}
    </ol>
  );
}
