import { cardImageUrl, classSpeciesText, crestColour, crestGlyph, footerText, notesLabel, plainText, tierBadgeText } from './format';
import { useImageOk } from './useImageOk';
import type { Build } from '../../types/build';
import './card.css';

interface Props {
  build: Build;
  selected: boolean;
  /** Build also sits on another shelf of this grouping. */
  repeated: boolean;
  onSelect(id: string): void;
}

export default function BuildCard({ build: b, selected, repeated, onSelect }: Props) {
  const img = cardImageUrl(b);
  const { ok, onError, onLoad } = useImageOk(img);
  return (
    <button
      type="button"
      className={`build-card${selected ? ' selected' : ''}`}
      aria-pressed={selected}
      onClick={() => onSelect(b.id)}
    >
      <span className={`crest crest-${crestColour(b.primaryStat)}`}>
        {img && ok ? (
          <img className="crest-img" src={img} alt="" loading="lazy" onError={onError} onLoad={onLoad} />
        ) : (
          <span className="crest-glyph" aria-hidden="true">
            {crestGlyph(b.primaryStat)}
          </span>
        )}
        {repeated && (
          <span className="repeat-mark" title="Also appears on other shelves">
            <span aria-hidden="true">{'\u21BB'}</span>
            <span className="sr-only">Also appears on other shelves</span>
          </span>
        )}
        <span className="tier-badge">{tierBadgeText(b)}</span>
      </span>
      <span className="card-body">
        <span className="card-name">{b.name}</span>
        {b.characterName && <span className="card-charname">{b.characterName}</span>}
        <span className="card-sub">{classSpeciesText(b)}</span>
        <span className="card-tags">
          {b.role.map((r) => (
            <span key={r} className="tag tag-role">{r}</span>
          ))}
          {b.range.map((r) => (
            <span key={r} className="tag">{r}</span>
          ))}
        </span>
        <span className="card-pitch">{plainText(b.pitch)}</span>
        <span className="card-foot">
          <span>{footerText(b)}</span>
          {b.tableNotes.length > 0 && <span className="note-badge">{notesLabel(b.tableNotes.length)}</span>}
        </span>
      </span>
    </button>
  );
}
