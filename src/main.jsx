import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './styles/index.css'
import ErrorBoundary from './lib/components/ErrorBoundary'
import DemoBadge from './lib/components/DemoBadge'

// Surface unhandled promise rejections (for example Supabase or third-party
// script failures) so they don't fail silently on the live site.
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  event.preventDefault();
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
        <DemoBadge />
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
)
