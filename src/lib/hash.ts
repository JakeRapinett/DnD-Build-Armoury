import type { Filters } from './filter';
import { DIMENSIONS, GROUP_DIMENSIONS, VALUES } from './taxonomy';
import type { GroupDimension } from './taxonomy';

export interface ViewState {
  filters: Filters;
  q: string;
  group: GroupDimension;
  /** Selected build id, or null. */
  b: string | null;
}

export const DEFAULT_GROUP: GroupDimension = 'role';

export const emptyState = (): ViewState => ({ filters: {}, q: '', group: DEFAULT_GROUP, b: null });

/** Encode to `#/?role=Striker,Support&q=lock&group=range&b=id`. Default group is omitted. */
export function encodeHash(s: ViewState): string {
  const parts: string[] = [];
  for (const dim of DIMENSIONS) {
    const sel = s.filters[dim];
    if (sel && sel.length > 0) parts.push(`${dim}=${sel.map(encodeURIComponent).join(',')}`);
  }
  if (s.q) parts.push(`q=${encodeURIComponent(s.q)}`);
  if (s.group !== DEFAULT_GROUP) parts.push(`group=${s.group}`);
  if (s.b) parts.push(`b=${encodeURIComponent(s.b)}`);
  return parts.length ? `#/?${parts.join('&')}` : '#/';
}

const dec = (v: string): string => {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
};

/**
 * Decode a hash. Values outside the taxonomy are dropped. `b` is kept only when it is
 * in knownIds (when knownIds is given), so a stale link is ignored.
 */
export function decodeHash(hash: string, knownIds?: ReadonlySet<string>): ViewState {
  const state = emptyState();
  const qs = hash.replace(/^#\/?\??/, '');
  for (const pair of qs.split('&')) {
    if (!pair) continue;
    const i = pair.indexOf('=');
    const key = i < 0 ? pair : pair.slice(0, i);
    const raw = i < 0 ? '' : pair.slice(i + 1);
    if ((DIMENSIONS as readonly string[]).includes(key)) {
      const dim = key as (typeof DIMENSIONS)[number];
      const allowed = VALUES[dim];
      const vals = raw.split(',').map(dec).filter((v) => allowed.includes(v));
      if (vals.length) state.filters[dim] = vals;
    } else if (key === 'q') {
      state.q = dec(raw);
    } else if (key === 'group') {
      if ((GROUP_DIMENSIONS as readonly string[]).includes(raw)) state.group = raw as GroupDimension;
    } else if (key === 'b') {
      const id = dec(raw);
      if (id && (!knownIds || knownIds.has(id))) state.b = id;
    }
  }
  return state;
}
