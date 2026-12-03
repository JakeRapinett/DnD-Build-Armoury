import { useEffect, useRef, useState } from 'react';
import { filterBuilds } from './lib/filter';
import { groupBuilds } from './lib/group';
import { GROUP_DIMENSIONS, taxonomy } from './lib/taxonomy';
import type { GroupDimension } from './lib/taxonomy';
import { actions, useStore } from './store';
import type { Build } from './types/build';
import DetailPanel from './components/detail/DetailPanel';
import SearchBox from './components/search/SearchBox';
import Shelf from './components/shelves/Shelf';
import Sidebar from './components/sidebar/Sidebar';
import './components/shell/shell.css';

export default function App({ builds }: { builds: Build[] }) {
  const { filters, q, group, b } = useStore();
  const [drawer, setDrawer] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const results = filterBuilds(builds, filters, q);
  const shelves = groupBuilds(results, group);
  const selected = builds.find((x) => x.id === b) ?? null;
  const labels = taxonomy.labels as Record<string, string>;

  // Close the drawer on Escape while it is open (the detail panel's Esc is owned by R2b).
  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  return (
    <div className={`app${drawer ? ' drawer-open' : ''}${selected ? ' has-detail' : ''}`}>
      <header className="app-header">
        <button type="button" className="btn drawer-toggle" aria-expanded={drawer} aria-controls="filters" onClick={() => setDrawer(!drawer)}>
          Filters
        </button>
        <h1>Build Armoury</h1>
        <SearchBox value={q} onChange={actions.setQuery} inputRef={searchRef} />
        <label className="group-switch">
          <span className="dim">Group by</span>
          <select className="field" value={group} onChange={(e) => actions.setGroup(e.target.value as GroupDimension)}>
            {GROUP_DIMENSIONS.map((g) => (
              <option key={g} value={g}>{labels[g]}</option>
            ))}
          </select>
        </label>
        <span className="result-count" role="status">
          {results.length} of {builds.length} builds
        </span>
      </header>
      <aside id="filters" className="side">
        <Sidebar filters={filters} onChange={actions.setFilter} onClear={actions.clearFilters} />
      </aside>
      {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}
      <main className="main">
        {builds.length === 0 ? (
          <p className="empty">No builds have been published yet.</p>
        ) : shelves.length === 0 ? (
          <div className="empty">
            <p>No builds match these filters.</p>
            <button type="button" className="btn" onClick={actions.clearFilters}>Clear filters and search</button>
          </div>
        ) : (
          shelves.map((s) => <Shelf key={s.key} shelf={s} selectedId={b} onSelect={actions.select} />)
        )}
      </main>
      <div className="detail-slot">
        <DetailPanel build={selected} onClose={() => actions.select(null)} />
      </div>
    </div>
  );
}
