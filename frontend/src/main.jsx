import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Root from './Root';
import { applyThemeMode, getStoredThemeMode } from './utils/workConfig';

applyThemeMode(getStoredThemeMode());

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
