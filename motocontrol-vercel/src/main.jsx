import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// Limpia cualquier ruta hash residual de versiones anteriores (ej. #/owner/login)
if (window.location.hash && window.location.hash.startsWith('#/')) {
  window.history.replaceState(null, '', window.location.pathname);
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
