import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress benign Vite WebSocket / HMR errors in environments where HMR is disabled
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const msg = event.reason?.message || String(event.reason);
    if (
      msg.includes('WebSocket closed without opened') ||
      msg.includes('failed to connect to websocket') ||
      msg.includes('vite')
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  });

  const filterViteWS = (args: any[]) => {
    const msg = args.map(arg => {
      try {
        return typeof arg === 'object' ? JSON.stringify(arg) : String(arg);
      } catch {
        return String(arg);
      }
    }).join(' ');

    return (
      msg.includes('failed to connect to websocket') ||
      msg.includes('WebSocket closed without opened') ||
      msg.includes('[vite]') ||
      msg.includes('websocket')
    );
  };

  const originalError = console.error;
  console.error = (...args: any[]) => {
    if (filterViteWS(args)) return;
    originalError.apply(console, args);
  };

  const originalWarn = console.warn;
  console.warn = (...args: any[]) => {
    if (filterViteWS(args)) return;
    originalWarn.apply(console, args);
  };
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

