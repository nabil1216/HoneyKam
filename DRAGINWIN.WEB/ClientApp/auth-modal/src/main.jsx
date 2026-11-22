import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

// Fills the inside of the Bootstrap pop-up frame (#loginModal > .modal-dialog > #auth-root) that
// Views/Shared/_Layout.cshtml renders. The frame stays Bootstrap's, so every existing
// `$('#loginModal').modal(...)` call, `window.loginModalShow(tab)` and the hidden/shown events
// keep working.
const rootEl = document.getElementById('auth-root')

if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
