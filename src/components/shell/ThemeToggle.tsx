import type { Theme } from '../../store/theme';

export default function ThemeToggle({ theme, onChange }: { theme: Theme; onChange(t: Theme): void }) {
  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      className="btn theme-toggle"
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      onClick={() => onChange(next)}
    >
      <span aria-hidden="true">{theme === 'dark' ? '\u2600' : '\u263E'}</span>
    </button>
  );
}
