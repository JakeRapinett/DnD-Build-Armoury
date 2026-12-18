import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { classSplitText, speciesText } from '../card/format';
import type { Build } from '../../types/build';
import { useImageOk } from '../card/useImageOk';
import Markdown from './Markdown';
import { EXTERNAL_LINK, detailSections, fullImageUrl, pdfHref, portraitAlt, showSheetHint, trapIndex } from './logic';
import type { DetailSection } from './logic';
import './detail.css';

interface Props {
  build: Build | null;
  onClose(): void;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';
const SHEET_QUERY = '(max-width: 900px)'; // matches the shell.css breakpoint where the panel becomes a full-screen sheet

export default function DetailPanel({ build, onClose }: Props) {
  const ref = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const id = build?.id ?? null;
  const img = build ? fullImageUrl(build) : null;
  const art = useImageOk(img);

  // On open remember the focused card and move focus into the panel; on close give focus back.
  useEffect(() => {
    if (id) {
      // Track the latest card the user came from, not only the first (R2 N1).
      const active = document.activeElement as HTMLElement | null;
      if (!opener.current || (active && !ref.current?.contains(active))) opener.current = active;
      ref.current?.focus({ preventScroll: true });
      ref.current?.scrollTo?.({ top: 0 });
    } else if (opener.current) {
      if (opener.current.isConnected) opener.current.focus();
      opener.current = null;
    }
  }, [id]);

  // Live media query, so the role follows a resize across the breakpoint (R2 N2).
  const [modal, setModal] = useState(() => !!window.matchMedia?.(SHEET_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(SHEET_QUERY);
    if (!mq?.addEventListener) return;
    const on = () => setModal(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  if (!build) return null;

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Tab' || !window.matchMedia?.(SHEET_QUERY).matches) return;
    const items = Array.from(ref.current!.querySelectorAll<HTMLElement>(FOCUSABLE));
    const next = trapIndex(items.indexOf(document.activeElement as HTMLElement), items.length, e.shiftKey);
    if (next !== null) {
      e.preventDefault();
      items[next].focus();
    }
  };

  const showArt = !!img && art.ok;
  const sections = detailSections(build);
  const pitch = sections.find((s) => s.key === 'pitch');
  const rest = sections.filter((s) => s.key !== 'pitch');
  const renderSection = (s: DetailSection) => (
    <section key={s.key} className={s.style === 'moment' ? 'detail-moment' : undefined}>
      <h3>{s.title}</h3>
      <Markdown>{s.text}</Markdown>
    </section>
  );

  return (
    <aside
      ref={ref}
      className="detail-panel"
      role={modal ? 'dialog' : 'complementary'}
      aria-modal={modal || undefined}
      aria-labelledby="detail-title"
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <div className="detail-bar">
        <button type="button" className="btn" onClick={onClose} aria-label="Close build details">Close</button>
      </div>
      <div className={showArt ? 'detail-head has-art' : 'detail-head'}>
      {showArt && (
        <img className="detail-art" src={img!} alt={portraitAlt(build)} onError={art.onError} onLoad={art.onLoad} />
      )}
      <div className="detail-head-main">
      <h2 id="detail-title">{build.name}</h2>
      {build.characterName && <p className="detail-charname">{build.characterName}</p>}
      <p className="detail-tagline">{build.tagline}</p>
      <p className="detail-split">{classSplitText(build.classes)} · {speciesText(build)}</p>
      <div className="detail-chips">
        {build.role.map((r) => <span key={r} className="tag tag-role">{r}</span>)}
        {build.range.map((r) => <span key={r} className="tag">{r}</span>)}
        <span className="tag">{build.structure}</span>
        <span className="tag">{build.primaryStat}</span>
        {build.casting !== 'None' && <span className="tag">{build.casting} caster</span>}
        <span className="tag">{build.tier} · online Lv {build.onlineLevel}</span>
      </div>

      <div className="detail-actions">
        {build.dndbeyondUrl && (
          <a className="btn primary" href={build.dndbeyondUrl} {...EXTERNAL_LINK}>Open D&amp;D Beyond</a>
        )}
        {build.pdfs.map((p) => (
          <a key={p.file} className="btn" href={pdfHref(p.file)} {...EXTERNAL_LINK}>{p.label}</a>
        ))}
      </div>
      {showSheetHint(build) && (
        <p className="detail-hint">
          This character sheet is not public, so the D&amp;D Beyond link may ask you to sign in or show nothing.
          Use the PDFs where available.
        </p>
      )}

      {pitch && renderSection(pitch)}
      </div>
      </div>

      {rest.map(renderSection)}
      {build.tableNotes.length > 0 && (
        <section className="detail-table-notes">
          <h3>Table notes (check with your DM)</h3>
          <ul className="detail-notes">
            {build.tableNotes.map((n, i) => <li key={i}>{n}</li>)}
          </ul>
        </section>
      )}
      {build.backstory && build.backstory.trim() !== '' && (
        <details className="detail-backstory">
          <summary><h3>Backstory</h3></summary>
          <Markdown>{build.backstory}</Markdown>
        </details>
      )}
    </aside>
  );
}

