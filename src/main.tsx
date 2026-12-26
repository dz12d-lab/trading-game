import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './components/ErrorBoundary';
import { App } from './App';
import './index.css';

// Capture uncaught asynchronous errors so the app never silently crashes or freezes
window.addEventListener('error', (event) => {
  console.error('[TradingGame Global Error]', event.error ?? event.message);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[TradingGame Unhandled Promise]', event.reason);
  event.preventDefault();
});

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('لم يتم العثور على عنصر الجذر #root');
}

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary scope="app" fallbackTitleAr="حدث عطل غير متوقع في لعبة التداول">
      <App />
    </ErrorBoundary>
  </StrictMode>
);
