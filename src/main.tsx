import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Global tokens and base styles must load before component styles.
import './styles/global.css';
import App from './App';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
