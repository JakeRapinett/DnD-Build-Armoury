import { taxonomy, DIMENSIONS, VALUES } from '../../lib/taxonomy';
import type { Filters } from '../../lib/filter';
import './sidebar.css';

interface Props {
  filters: Filters;
  onChange(dim: (typeof DIMENSIONS)[number], values: string[]): void;
  onClear(): void;
}

export default function Sidebar({ filters, onChange, onClear }: Props) {
  const active = DIMENSIONS.some((d) => (filters[d]?.length ?? 0) > 0);
  return (
    <nav className="sidebar" aria-label="Filters">
      {DIMENSIONS.map((dim) => {
        const sel = filters[dim] ?? [];
        return (
          <fieldset key={dim} className="filter-group">
            <legend>{(taxonomy.labels as Record<string, string>)[dim]}</legend>
            {VALUES[dim].map((v) => {
              const on = sel.includes(v);
              return (
                <button
                  key={v}
                  type="button"
                  className={`chip${on ? ' on' : ''}`}
                  aria-pressed={on}
                  onClick={() => onChange(dim, on ? sel.filter((x) => x !== v) : [...sel, v])}
                >
                  {v}
                </button>
              );
            })}
          </fieldset>
        );
      })}
      <button type="button" className="btn clear-all" disabled={!active} onClick={onClear}>
        Clear all
      </button>
    </nav>
  );
}
