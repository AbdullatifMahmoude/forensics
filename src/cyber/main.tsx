import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { CyberApp } from './CyberApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CyberApp />
  </StrictMode>
);
