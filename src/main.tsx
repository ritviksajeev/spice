import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './app/App';
import './styles/index.css';
import './styles/globals.css';

// In the overlay window the body must be transparent so the OS desktop
// shows through. The hash is set by the Electron main process when it
// loads the renderer for the overlay window.
if (typeof window !== 'undefined' && window.location.hash === '#overlay') {
  document.documentElement.style.background = 'transparent';
  document.body.style.background = 'transparent';
  document.body.style.overflow = 'hidden';
  // Belt-and-braces: even though the BrowserWindow is set to ignore mouse
  // events at the OS level, mark the DOM as non-interactive too so any stray
  // event that does reach the renderer doesn't get captured by a widget.
  document.documentElement.style.pointerEvents = 'none';
  document.body.style.pointerEvents = 'none';
  document.body.style.userSelect = 'none';
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
