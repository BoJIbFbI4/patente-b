import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AppProvider } from './app/state';
import { loadContent } from './lib/content';
import './index.css';

const root = createRoot(document.getElementById('root')!);
loadContent().then((content) =>
  root.render(
    <StrictMode>
      <AppProvider content={content}><App /></AppProvider>
    </StrictMode>,
  ),
);
