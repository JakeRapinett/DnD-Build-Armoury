import { useSyncExternalStore } from 'react';
import { decodeHash, encodeHash, emptyState } from '../lib/hash';
import type { ViewState } from '../lib/hash';
import { applyTheme, readTheme } from './theme';
import type { Theme } from './theme';

export interface AppState extends ViewState {
  theme: Theme;
}

let ids: ReadonlySet<string> = new Set();
let state: AppState = { ...emptyState(), theme: 'dark' };
const listeners = new Set<() => void>();

function set(next: AppState): void {
  state = next;
  listeners.forEach((l) => l());
}

function view(s: AppState): ViewState {
  return { filters: s.filters, q: s.q, group: s.group, b: s.b };
}

/** Mirror view state to the hash. Filters/search/group replace; selection pushes. */
function writeHash(mode: 'replace' | 'push'): void {
  const hash = encodeHash(view(state));
  if (hash === window.location.hash || (hash === '#/' && window.location.hash === '')) return;
  const url = window.location.pathname + window.location.search + hash;
  if (mode === 'push') window.history.pushState(null, '', url);
  else window.history.replaceState(null, '', url);
}

/** Call once at startup with the loaded build ids. Reads theme and hash, and listens for hashchange. */
export function initStore(buildIds: Iterable<string>): () => void {
  ids = new Set(buildIds);
  const theme = readTheme();
  applyTheme(theme);
  set({ ...decodeHash(window.location.hash, ids), theme });
  writeHash('replace'); // drop a stale b= from the address bar (R2 N5)
  const onHash = () => set({ ...decodeHash(window.location.hash, ids), theme: state.theme });
  window.addEventListener('hashchange', onHash);
  window.addEventListener('popstate', onHash);
  return () => {
    window.removeEventListener('hashchange', onHash);
    window.removeEventListener('popstate', onHash);
  };
}

export const actions = {
  setFilter(dim: keyof ViewState['filters'], values: string[]): void {
    set({ ...state, filters: { ...state.filters, [dim]: values } });
    writeHash('replace');
  },
  clearFilters(): void {
    set({ ...state, filters: {}, q: '' });
    writeHash('replace');
  },
  setQuery(q: string): void {
    set({ ...state, q });
    writeHash('replace');
  },
  setGroup(group: ViewState['group']): void {
    set({ ...state, group });
    writeHash('replace');
  },
  /** Unknown ids are ignored; null closes the panel. */
  select(id: string | null): void {
    if (id !== null && !ids.has(id)) return;
    set({ ...state, b: id });
    writeHash('push');
  },
  setTheme(theme: Theme): void {
    applyTheme(theme);
    set({ ...state, theme });
  },
};

export function useStore(): AppState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}
