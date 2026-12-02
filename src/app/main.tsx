import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import { setupOffline } from './core/offline';
import { capturarInstalacao } from './core/lembrete';

setupOffline();
capturarInstalacao();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
