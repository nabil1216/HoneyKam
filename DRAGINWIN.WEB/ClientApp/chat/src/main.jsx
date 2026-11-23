import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const rootEl = document.getElementById('chat-root')

// Home page: no data attribute, the site-wide chat. A public profile sets data-room to that
// person's user id, which gives it its own chat room.
createRoot(rootEl).render(
  <StrictMode>
    <App room={Number(rootEl.dataset.room) || 0} />
  </StrictMode>,
)
