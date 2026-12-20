import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { PreferencesProvider, prefersLowData } from './context/Preferences'
import { AuthProvider } from './context/Auth'
import './styles/tokens.css'
import './index.css'
import ErrorBoundary from './components/ErrorBoundary'
import { preloadLeadPhoto } from './lib/leadPhotos'
import { preloadPage } from './lib/pages'
import { loadPublished } from './lib/published'

// Start downloading this page's own code, and its first photo, now instead of after
// the first render. Low-data mode hides photos, so then there is nothing to fetch.
preloadPage(window.location.pathname)
if (!prefersLowData()) preloadLeadPhoto(window.location.pathname)
loadPublished()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <PreferencesProvider>
        <AuthProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </AuthProvider>
      </PreferencesProvider>
    </ErrorBoundary>
  </React.StrictMode>,
)
