import type { Build } from './types/build';

// Placeholder shell. Cards, shelves, sidebar and detail panel arrive in Round 2.
export default function App({ builds }: { builds: Build[] }) {
  return (
    <main style={{ padding: 24 }}>
      <h1>Build Armoury</h1>
      <p className="dim">{builds.length} builds loaded.</p>
    </main>
  );
}
