import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const rootEl = document.getElementById('video-root')

// Home page: no data attribute, plays the curated slides. A public profile points it at that
// person's own channels with data-slides-url.
createRoot(rootEl).render(
  <StrictMode>
    <App slidesUrl={rootEl.dataset.slidesUrl} />
  </StrictMode>,
)
