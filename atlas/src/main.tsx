import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { atlasResource, startLive } from './data';
import { readStorage } from './lib/storage';
import { initTheme } from './lib/theme';
import { injectTokens } from './lib/tokens';
import './index.css';

// Colour tokens and the theme before the first render (index.html already set data-theme).
injectTokens();
initTheme();
// Start fetching the bundle (on a phone at first the little of it that the overview and the board need) in parallel with the
// first page module.
void atlasResource.load().catch(() => {});
// Then follow what is new since (src/data/live.ts).
startLive();
// A phone that is told of questions says that it is still there (views/commands/phone.ts, which alone needs the name of the cell besides).
if (readStorage('atlas:phone')) void import('./views/commands/phone').then(p => p.confirm()).catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
