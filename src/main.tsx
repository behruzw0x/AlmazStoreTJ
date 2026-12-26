import './keyboard';
import Splash from './Splash';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Ҳифзи иловагӣ: менюи расм ва кашидани он хомӯш (дар майдонҳои матн менюи муқаррарӣ мемонад)
for (const type of ['contextmenu', 'dragstart']) {
  document.addEventListener(type, (event) => {
    if (!(event.target as Element).closest?.('input, textarea')) event.preventDefault();
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Splash />
  </StrictMode>
);
