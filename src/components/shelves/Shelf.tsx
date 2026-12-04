import BuildCard from '../card/BuildCard';
import { NO_GROUP_KEY } from '../../lib/group';
import type { Shelf as ShelfData } from '../../lib/group';
import './shelves.css';

interface Props {
  shelf: ShelfData;
  selectedId: string | null;
  onSelect(id: string): void;
}

export default function Shelf({ shelf, selectedId, onSelect }: Props) {
  return (
    <section className="shelf" aria-label={`${shelf.key}, ${shelf.entries.length} builds`}>
      {shelf.key !== NO_GROUP_KEY && (
        <header className="plank">
          <h2>{shelf.key}</h2>
          <span className="shelf-count">{shelf.entries.length}</span>
        </header>
      )}
      <div className="shelf-row">
        {shelf.entries.map((e) => (
          <BuildCard key={e.build.id} build={e.build} repeated={e.repeated} selected={e.build.id === selectedId} onSelect={onSelect} />
        ))}
      </div>
      <div className="board" />
    </section>
  );
}
