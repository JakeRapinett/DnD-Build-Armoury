import { useEffect, useRef, useState } from 'react';
import { filterBuilds } from './lib/filter';
import { groupBuilds } from './lib/group';
import { pickRandomBuild } from './lib/random';
import { GROUP_MODES, taxonomy } from './lib/taxonomy';
import type { GroupMode } from './lib/taxonomy';
import { actions, useStore } from './store';
import type { Build } from './types/build';
import DetailPanel from './components/detail/DetailPanel';
import SearchBox from './components/search/SearchBox';
import Shelf from './components/shelves/Shelf';
import Sidebar from './components/sidebar/Sidebar';
import HelpOverlay from './components/shell/HelpOverlay';
import RandomButton from './components/shell/RandomButton';
import ThemeToggle from './components/shell/ThemeToggle';
import { useGlobalKeys } from './components/shell/useGlobalKeys';
import './components/shell/shell.css';

export default function App({ builds }: { builds: Build[] }) {
  const { filters, q, group, b, theme } = useStore();
  const [drawer, setDrawer] = useState(false);
  const [help, setHelp] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const drawerWasOpen = useRef(false);

  // Publish the real header height so the sticky detail panel sits under it (R2 S5).
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`);
    set();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Drawer focus: move in on open, back to the toggle on close (R2 S3).
  useEffect(() => {
    if (drawer) {
      document.querySelector<HTMLElement>('#filters button, #filters input, #filters select')?.focus();
    } else if (drawerWasOpen.current) {
      toggleRef.current?.focus();
    }
    drawerWasOpen.current = drawer;
  }, [drawer]);

  const results = filterBuilds(builds, filters, q);
  const shelves = groupBuilds(results, group);
  const selected = builds.find((x) => x.id === b) ?? null;
  const labels = taxonomy.labels as Record<string, string>;

  const pickRandom = () => {
    const pick = pickRandomBuild(results, b);
    if (pick) actions.select(pick.id);
  };

  useGlobalKeys({ helpOpen: help, drawerOpen: drawer, detailOpen: !!selected }, (a) => {
    if (a === 'closeHelp' || a === 'toggleHelp') setHelp(a === 'toggleHelp' ? !help : false);
    else if (a === 'closeDrawer') setDrawer(false);
    else if (a === 'closeDetail') actions.select(null);
    else if (a === 'focusSearch') searchRef.current?.focus();
    else if (a === 'randomBuild') pickRandom();
  });

  return (
    <div className={`app${drawer ? ' drawer-open' : ''}${selected ? ' has-detail' : ''}`}>
      <header className="app-header" ref={headerRef}>
        <button type="button" ref={toggleRef} className="btn drawer-toggle" aria-expanded={drawer} aria-controls="filters" onClick={() => setDrawer(!drawer)}>
          Filters
        </button>
        <h1>Build Armoury</h1>
        <SearchBox value={q} onChange={actions.setQuery} inputRef={searchRef} />
        <label className="group-switch">
          <span className="dim">Group by</span>
          <select className="field" value={group} onChange={(e) => actions.setGroup(e.target.value as GroupMode)}>
            {GROUP_MODES.map((g) => (
              <option key={g} value={g}>{g === 'none' ? 'None (A-Z)' : labels[g]}</option>
            ))}
          </select>
        </label>
        <span className="result-count" role="status">
          {results.length} of {builds.length} builds
        </span>
        <RandomButton disabled={results.length === 0} onPick={pickRandom} />
        <ThemeToggle theme={theme} onChange={actions.setTheme} />
        <button type="button" className="btn" aria-label="Keyboard shortcuts" onClick={() => setHelp(true)}>?</button>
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
      {help && <HelpOverlay onClose={() => setHelp(false)} />}
    </div>
  );
}
