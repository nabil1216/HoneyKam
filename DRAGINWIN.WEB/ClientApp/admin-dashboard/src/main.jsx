import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import PlayHistory from './PlayHistory.jsx'
import './App.css'

const rootEl = document.getElementById('admin-dashboard-root')

if (rootEl) {
  let data = null
  try {
    data = JSON.parse(rootEl.dataset.dash)
  } catch {
    // bad data: leave the server-rendered fallback inside the root as it is
  }
  if (data && data.videos) {
    createRoot(rootEl).render(
      <StrictMode>
        <App initial={data} />
      </StrictMode>,
    )
  }
}

const playEl = document.getElementById('play-history-root')

if (playEl) {
  let data = null
  try {
    data = JSON.parse(playEl.dataset.plays)
  } catch {
    // bad data: leave the server-rendered fallback inside the root as it is
  }
  if (data && data.plays) {
    createRoot(playEl).render(
      <StrictMode>
        <PlayHistory initial={data} />
      </StrictMode>,
    )
  }
}
