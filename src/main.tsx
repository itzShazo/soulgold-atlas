import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { NuzlockeProvider } from './lib/nuzlocke';
import { UiProvider } from './lib/ui-state';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UiProvider>
      <NuzlockeProvider>
        <App />
      </NuzlockeProvider>
    </UiProvider>
  </StrictMode>
);
