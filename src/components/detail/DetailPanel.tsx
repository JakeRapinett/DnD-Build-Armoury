import type { Build } from '../../types/build';

interface Props {
  build: Build | null;
  onClose(): void;
}

/**
 * EXTENSION POINT (R2b): placeholder only. The real panel (pitch, core loop, milestones,
 * links, markdown, Esc handling) replaces this body. Keep the props. Rendered by App
 * when the hash holds b=<id>; layout hooks are in shell.css (.detail-slot).
 */
export default function DetailPanel({ build, onClose }: Props) {
  if (!build) return null;
  return (
    <aside className="detail-panel" aria-label={`${build.name} details`}>
      <button type="button" className="btn" onClick={onClose}>Close</button>
      <h2>{build.name}</h2>
      <p className="dim">{build.tagline}</p>
    </aside>
  );
}
