import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

const rootEl = document.getElementById('session-timeout-root')

// Only meaningful for a logged-in session - a guest has no session to expire.
if (rootEl && rootEl.dataset.loggedIn === 'true') {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
