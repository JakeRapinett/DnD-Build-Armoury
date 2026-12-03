import './theme/tokens.css';
import './theme/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { loadBuilds } from './lib/data';
import { initStore } from './store';

const { builds } = loadBuilds();
initStore(builds.map((b) => b.id));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App builds={builds} />
  </StrictMode>,
);
