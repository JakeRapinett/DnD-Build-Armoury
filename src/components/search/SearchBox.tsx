import type { Ref } from 'react';
import './search.css';

interface Props {
  value: string;
  onChange(q: string): void;
  inputRef?: Ref<HTMLInputElement>;
}

export default function SearchBox({ value, onChange, inputRef }: Props) {
  return (
    <div className="search">
      <label className="sr-only" htmlFor="build-search">Search builds</label>
      <input
        id="build-search"
        ref={inputRef}
        type="search"
        className="field"
        placeholder="Search name, class, species, pitch"
        value={value}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
