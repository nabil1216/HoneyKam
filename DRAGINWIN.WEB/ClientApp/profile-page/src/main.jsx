import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import App from './App.jsx'

const rootEl = document.getElementById('profile-page-root')

if (rootEl) {
  let profile = null
  try {
    profile = JSON.parse(rootEl.dataset.profile)
  } catch {
    // bad data: leave the server-rendered fallback inside the root as it is
  }
  if (profile) {
    // flushSync paints synchronously, so #change-picture-root (rendered inside the app)
    // already exists when the change-picture script, loaded right after this one, looks for it.
    flushSync(() => {
      createRoot(rootEl).render(
        <StrictMode>
          <App profile={profile} />
        </StrictMode>,
      )
    })
  }
}
