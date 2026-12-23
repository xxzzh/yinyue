import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

// After a deploy, a tab opened earlier may request page files that no longer exist.
// Reload once to pick up the new build; the timestamp guard prevents a reload loop.
window.addEventListener('vite:preloadError', () => {
  const key = 'yinxu-reloaded-for-new-build';
  const last = Number(sessionStorage.getItem(key) ?? 0);
  if (Date.now() - last < 10_000) return;
  sessionStorage.setItem(key, String(Date.now()));
  window.location.reload();
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const isLocal = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
  window.addEventListener('load', () => {
    if (isLocal) {
      // Avoid stale Service Worker cache during local preview or Windows portable sessions.
      void navigator.serviceWorker
        .getRegistrations()
        .then(list => list.forEach(reg => void reg.unregister()))
        .catch(() => undefined);
      return;
    }
    void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
