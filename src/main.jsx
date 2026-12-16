import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { PreferencesProvider, prefersLowData } from './context/Preferences'
import { DemoAuthProvider } from './context/DemoAuth'
import './styles/tokens.css'
import './index.css'
import ErrorBoundary from './components/ErrorBoundary'
import { preloadLeadPhoto } from './lib/leadPhotos'
import { preloadPage } from './lib/pages'

// Start downloading this page's own code, and its first photo, now instead of after
// the first render. Low-data mode hides photos, so then there is nothing to fetch.
preloadPage(window.location.pathname)
if (!prefersLowData()) preloadLeadPhoto(window.location.pathname)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <PreferencesProvider>
        <DemoAuthProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </DemoAuthProvider>
      </PreferencesProvider>
    </ErrorBoundary>
  </React.StrictMode>,
)
