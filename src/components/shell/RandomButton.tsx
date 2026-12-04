export default function RandomButton({ disabled, onPick }: { disabled: boolean; onPick(): void }) {
  return (
    <button
      type="button"
      className="btn random-btn"
      aria-label="Random build"
      aria-keyshortcuts="r"
      title="Random build (r)"
      disabled={disabled}
      onClick={onPick}
    >
      <span aria-hidden="true">{'\u2684'} </span>
      <span className="random-label">Random build</span>
    </button>
  );
}
