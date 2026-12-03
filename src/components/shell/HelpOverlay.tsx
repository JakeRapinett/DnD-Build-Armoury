import { useEffect, useRef } from 'react';
import { HELP_KEYS } from '../detail/logic';
import './overlay.css';

export default function HelpOverlay({ onClose }: { onClose(): void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => {
      if (prev?.isConnected) prev.focus();
    };
  }, []);
  return (
    <div className="help-scrim" onClick={onClose}>
      <div
        className="help-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Tab' && (e.preventDefault(), closeRef.current?.focus())}
      >
        <h2 id="help-title">Keyboard shortcuts</h2>
        <dl>
          {HELP_KEYS.map((k) => (
            <div key={k.keys} style={{ display: 'contents' }}>
              <dt><kbd>{k.keys}</kbd></dt>
              <dd>{k.does}</dd>
            </div>
          ))}
        </dl>
        <button ref={closeRef} type="button" className="btn" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
