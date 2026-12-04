import React from 'react';
import {createRoot} from 'react-dom/client';
import {GameApp} from './ui/GameApp';
import './styles.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Missing #root element for the browser game');
}

createRoot(rootElement).render(
  <React.StrictMode>
    <GameApp />
  </React.StrictMode>,
);
